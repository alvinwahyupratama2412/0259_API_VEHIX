'use strict';

require('dotenv').config();

const http = require('http');
const crypto = require('crypto');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');

const app = require('../src/app');
const { initSocket, closeSocket } = require('../src/config/socket');
const {
  sequelize,
  User,
  UserProfile,
  RefreshToken,
  Vehicle,
  Conversation,
  ConversationParticipant,
  Message,
  DealOffer,
  OfferHistory,
} = require('../src/models');

const waitForEvent = (socket, eventName, timeoutMs = 8000) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for socket event: ${eventName}`));
    }, timeoutMs);

    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
};

describe('Realtime Chat (Socket.IO), DealHarga Card Metadata, and OSRM Maps API', () => {
  const password = 'Password123!';
  let server;
  let serverUrl;
  let seller;
  let buyer;
  let outsider;
  let vehicleId;
  let conversationId;
  let offerId;
  let buyerSocket;
  let sellerSocket;
  let outsiderSocket;

  const createUser = async (name, tag) => {
    const email = `rt-${tag}-${crypto.randomUUID()}@example.com`;
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name, email, password });
    expect(reg.statusCode).toBe(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    expect(login.statusCode).toBe(200);

    return {
      id: reg.body.data.id,
      token: login.body.data.accessToken,
    };
  };

  beforeAll(async () => {
    server = http.createServer(app);
    initSocket(server);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    serverUrl = `http://127.0.0.1:${port}`;

    seller = await createUser('RT Seller', 'seller');
    buyer = await createUser('RT Buyer', 'buyer');
    outsider = await createUser('RT Outsider', 'outsider');

    const listing = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${seller.token}`)
      .send({
        vehicleType: 'car',
        brand: 'Daihatsu',
        model: 'Xenia',
        year: 2022,
        price: 175000000,
        description: 'Unit untuk uji realtime',
        location: 'Surakarta',
        latitude: -7.5666,
        longitude: 110.8167,
      });
    expect(listing.statusCode).toBe(201);
    vehicleId = listing.body.data.id;

    const conv = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${buyer.token}`)
      .send({ vehicleId });
    expect(conv.statusCode).toBe(201);
    conversationId = conv.body.data.id;
  }, 45000);

  afterAll(async () => {
    if (buyerSocket) buyerSocket.disconnect();
    if (sellerSocket) sellerSocket.disconnect();
    if (outsiderSocket) outsiderSocket.disconnect();
    await closeSocket();
    if (server) await new Promise((resolve) => server.close(resolve));

    const userIds = [seller?.id, buyer?.id, outsider?.id].filter(Boolean);
    if (userIds.length) {
      if (conversationId) {
        const offers = await DealOffer.findAll({
          where: { conversationId },
          attributes: ['id'],
        });
        const offerIds = offers.map((o) => o.id);
        if (offerIds.length) {
          await OfferHistory.destroy({ where: { offerId: offerIds } });
          await DealOffer.destroy({ where: { id: offerIds } });
        }
        await Message.destroy({ where: { conversationId } });
        await ConversationParticipant.destroy({ where: { conversationId } });
        await Conversation.destroy({ where: { id: conversationId } });
      }
      await Vehicle.destroy({ where: { userId: userIds } });
      await RefreshToken.destroy({ where: { userId: userIds } });
      await UserProfile.destroy({ where: { userId: userIds } });
      await User.destroy({ where: { id: userIds } });
    }

    await sequelize.close();
  }, 45000);

  describe('Maps Endpoint (/api/maps/distance via unified distance.service.js)', () => {
    const originalFetch = global.fetch;

    afterEach(() => {
      global.fetch = originalFetch;
    });

    test('menolak request tanpa token (401)', async () => {
      const res = await request(app)
        .post('/api/maps/distance')
        .send({
          origin: { latitude: -7.5666, longitude: 110.8167 },
          destination: { latitude: -7.5755, longitude: 110.8243 },
        });
      expect(res.statusCode).toBe(401);
    });

    test('menolak koordinat di luar batas (400)', async () => {
      const res = await request(app)
        .post('/api/maps/distance')
        .set('Authorization', `Bearer ${buyer.token}`)
        .send({
          origin: { latitude: 100, longitude: 110.8167 },
          destination: { latitude: -7.5755, longitude: 110.8243 },
        });
      expect(res.statusCode).toBe(400);
    });

    test('menggunakan OSRM untuk jarak rute jalan saat tersedia', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          code: 'Ok',
          routes: [{ distance: 4520, duration: 480 }],
        }),
      });

      const res = await request(app)
        .post('/api/maps/distance')
        .set('Authorization', `Bearer ${buyer.token}`)
        .send({
          origin: { latitude: -7.5666, longitude: 110.8167 },
          destination: { latitude: -7.5755, longitude: 110.8243 },
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.distanceSource).toBe('osrm');
      expect(res.body.data.distanceMeters).toBe(4520);
      expect(res.body.data.distanceKilometers).toBe(4.52);
      expect(res.body.data.durationSeconds).toBe(480);
    });

    test('fallback ke Haversine saat OSRM gagal', async () => {
      global.fetch = jest.fn().mockRejectedValue(new Error('network error'));

      const res = await request(app)
        .post('/api/maps/distance')
        .set('Authorization', `Bearer ${buyer.token}`)
        .send({
          origin: { latitude: -7.5666, longitude: 110.8167 },
          destination: { latitude: -7.5755, longitude: 110.8243 },
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.distanceSource).toBe('haversine_fallback');
      expect(res.body.data.distanceMeters).toBeGreaterThan(0);
      expect(res.body.data.durationSeconds).toBeNull();
    });
  });

  describe('Socket.IO Realtime Auth, Room Access, Typing, Messages & DealHarga Cards', () => {
    test('menolak koneksi Socket.IO tanpa token atau token invalid', async () => {
      const noTokenErr = await new Promise((resolve) => {
        const s = ioClient(serverUrl, { transports: ['websocket'], reconnection: false });
        s.on('connect_error', (err) => {
          s.disconnect();
          resolve(err);
        });
      });
      expect(noTokenErr.message).toMatch(/token/i);

      const badTokenErr = await new Promise((resolve) => {
        const s = ioClient(serverUrl, {
          transports: ['websocket'],
          reconnection: false,
          auth: { token: 'invalid.jwt.token' },
        });
        s.on('connect_error', (err) => {
          s.disconnect();
          resolve(err);
        });
      });
      expect(badTokenErr.message).toMatch(/token/i);
    }, 15000);

    test('hanya partisipan yang dapat bergabung ke room percakapan', async () => {
      const connectWithToken = (token) =>
        new Promise((resolve, reject) => {
          const s = ioClient(serverUrl, {
            transports: ['websocket'],
            reconnection: false,
            auth: { token },
          });
          s.once('connect', () => resolve(s));
          s.once('connect_error', reject);
        });

      buyerSocket = await connectWithToken(buyer.token);
      sellerSocket = await connectWithToken(seller.token);
      outsiderSocket = await connectWithToken(outsider.token);

      const joinAck = (socket) =>
        new Promise((resolve) => socket.emit('conversation:join', conversationId, resolve));

      const buyerJoin = await joinAck(buyerSocket);
      const sellerJoin = await joinAck(sellerSocket);
      const outsiderJoin = await joinAck(outsiderSocket);

      expect(buyerJoin.ok).toBe(true);
      expect(sellerJoin.ok).toBe(true);
      expect(outsiderJoin.ok).toBe(false);
    }, 15000);

    test('indikator sedang mengetik dan pesan teks terkirim realtime', async () => {
      const typingPromise = waitForEvent(sellerSocket, 'typing:start');
      buyerSocket.emit('typing:start', conversationId);
      const typingPayload = await typingPromise;
      expect(typingPayload.conversationId).toBe(conversationId);
      expect(typingPayload.userId).toBe(buyer.id);

      const stopPromise = waitForEvent(sellerSocket, 'typing:stop');
      buyerSocket.emit('typing:stop', conversationId);
      const stopPayload = await stopPromise;
      expect(stopPayload.userId).toBe(buyer.id);

      const msgPromise = waitForEvent(sellerSocket, 'message:new');
      const res = await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${buyer.token}`)
        .send({ content: 'Halo, apakah bisa DealHarga 165jt?' });
      expect(res.statusCode).toBe(201);

      const liveMsg = await msgPromise;
      expect(liveMsg.content).toBe('Halo, apakah bisa DealHarga 165jt?');
      expect(liveMsg.senderId).toBe(buyer.id);
    }, 20000);

    test('DealHarga menyimpan metadata terstruktur, mengirim event realtime, dan menampilkan dealActions sesuai role', async () => {
      const createdMsgPromise = waitForEvent(buyerSocket, 'message:new');
      const createdOfferPromise = waitForEvent(buyerSocket, 'offer:created');

      const offerRes = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${seller.token}`)
        .send({
          conversationId,
          offeredPrice: 168000000,
          purchaseMethod: 'cod',
          notes: 'Siap ketemu minggu ini',
        });
      expect(offerRes.statusCode).toBe(201);
      offerId = offerRes.body.data.id;

      const [liveOfferMsg, liveOffer] = await Promise.all([
        createdMsgPromise,
        createdOfferPromise,
      ]);

      expect(liveOffer.id).toBe(offerId);
      expect(liveOffer.status).toBe('pending');
      expect(liveOfferMsg.messageType).toBe('offer_event');
      expect(liveOfferMsg.metadata).toMatchObject({
        offerId,
        vehicleId,
        sellerId: seller.id,
        buyerId: buyer.id,
        offeredPrice: 168000000,
        purchaseMethod: 'cod',
        status: 'pending',
        version: 1,
        action: 'created',
      });

      // Check viewer-specific dealActions via REST GET messages
      const buyerMessages = await request(app)
        .get(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${buyer.token}`);
      const buyerCard = buyerMessages.body.data.find((m) => m.messageType === 'offer_event');
      expect(buyerCard.dealActions).toEqual({
        canAccept: true,
        canReject: true,
        canEdit: false,
        canCancel: false,
      });

      const sellerMessages = await request(app)
        .get(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${seller.token}`);
      const sellerCard = sellerMessages.body.data.find((m) => m.messageType === 'offer_event');
      expect(sellerCard.dealActions).toEqual({
        canAccept: false,
        canReject: false,
        canEdit: true,
        canCancel: true,
      });

      // Buyer accepts -> realtime offer:updated + message:new with updated metadata
      const updatedOfferPromise = waitForEvent(sellerSocket, 'offer:updated');
      const updatedMsgPromise = waitForEvent(sellerSocket, 'message:new');

      const acceptRes = await request(app)
        .patch(`/api/offers/${offerId}/accept`)
        .set('Authorization', `Bearer ${buyer.token}`);
      expect(acceptRes.statusCode).toBe(200);

      const [updatedOffer, updatedMsg] = await Promise.all([
        updatedOfferPromise,
        updatedMsgPromise,
      ]);

      expect(updatedOffer.id).toBe(offerId);
      expect(updatedOffer.status).toBe('accepted');
      expect(updatedMsg.metadata).toMatchObject({
        offerId,
        status: 'accepted',
        action: 'accepted',
      });
    }, 30000);
  });
});
