'use strict';

require('dotenv').config();

const request = require('supertest');
const crypto = require('crypto');

const app = require('../src/app');
const {
  sequelize,
  User,
  UserProfile,
  RefreshToken,
  Vehicle,
  Address,
  Conversation,
  ConversationParticipant,
  Message,
  DealOffer,
  OfferHistory,
  Transaction,
  Payment,
  TransactionStatusHistory,
} = require('../src/models');

describe('Chat, DealHarga, Online & COD Transaction Flows (Modules G, H, I, J)', () => {
  const password = 'Password123!';
  let sellerToken;
  let buyerToken;
  let outsiderToken;
  let sellerId;
  let buyerId;
  let outsiderId;
  let onlineVehicleId;
  let codVehicleId;
  let buyerAddressNearId;
  let buyerAddressFarId;
  let convOnlineId;
  let convCodId;
  let offerOnlineId;
  let offerCodId;
  let txOnlineId;
  let txCodId;

  const createUser = async (name, tag) => {
    const email = `flow-${tag}-${crypto.randomUUID()}@example.com`;
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name, email, password });
    expect(reg.statusCode).toBe(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    expect(login.statusCode).toBe(200);

    return { id: reg.body.data.id, token: login.body.data.accessToken };
  };

  beforeAll(async () => {
    const seller = await createUser('Seller Flow', 'seller');
    const buyer = await createUser('Buyer Flow', 'buyer');
    const outsider = await createUser('Outsider Flow', 'outsider');

    sellerId = seller.id;
    sellerToken = seller.token;
    buyerId = buyer.id;
    buyerToken = buyer.token;
    outsiderId = outsider.id;
    outsiderToken = outsider.token;

    // Listing 1: Online
    const v1 = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        vehicleType: 'car',
        brand: 'Suzuki',
        model: 'Ertiga',
        year: 2021,
        price: 190000000,
        description: 'Ertiga untuk transaksi online',
        location: 'Yogyakarta',
      });
    expect(v1.statusCode).toBe(201);
    onlineVehicleId = v1.body.data.id;

    // Listing 2: COD (with coordinates in Yogyakarta)
    const v2 = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        vehicleType: 'motorcycle',
        brand: 'Honda',
        model: 'Vario',
        year: 2023,
        price: 22000000,
        description: 'Vario untuk transaksi COD',
        location: 'Yogyakarta',
        latitude: -7.7956,
        longitude: 110.3695,
      });
    expect(v2.statusCode).toBe(201);
    codVehicleId = v2.body.data.id;

    // Buyer near address (~2 km from seller)
    const addrNear = await request(app)
      .post('/api/addresses')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        label: 'Rumah Dekat',
        recipientName: 'Buyer Flow',
        phone: '081200000001',
        province: 'DI Yogyakarta',
        city: 'Yogyakarta',
        district: 'Gondokusuman',
        postalCode: '55221',
        fullAddress: 'Jl. Jenderal Sudirman No. 1',
        latitude: -7.7829,
        longitude: 110.3750,
      });
    expect(addrNear.statusCode).toBe(201);
    buyerAddressNearId = addrNear.body.data.id;

    // Buyer far address (Jakarta ~430 km from Yogyakarta)
    const addrFar = await request(app)
      .post('/api/addresses')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        label: 'Rumah Jauh',
        recipientName: 'Buyer Flow',
        phone: '081200000002',
        province: 'DKI Jakarta',
        city: 'Jakarta Pusat',
        district: 'Menteng',
        postalCode: '10310',
        fullAddress: 'Jl. Thamrin No. 1',
        latitude: -6.1944,
        longitude: 106.8229,
      });
    expect(addrFar.statusCode).toBe(201);
    buyerAddressFarId = addrFar.body.data.id;
  }, 40000);

  afterAll(async () => {
    const userIds = [sellerId, buyerId, outsiderId].filter(Boolean);
    if (userIds.length) {
      const txs = await Transaction.findAll({
        where: { buyerId: userIds },
        attributes: ['id'],
      });
      const txIds = txs.map((t) => t.id);
      if (txIds.length) {
        await TransactionStatusHistory.destroy({ where: { transactionId: txIds } });
        await Payment.destroy({ where: { transactionId: txIds } });
        await Transaction.destroy({ where: { id: txIds } });
      }

      const offers = await DealOffer.findAll({
        where: { sellerId: userIds },
        attributes: ['id'],
      });
      const offerIds = offers.map((o) => o.id);
      if (offerIds.length) {
        await OfferHistory.destroy({ where: { offerId: offerIds } });
        await DealOffer.destroy({ where: { id: offerIds } });
      }

      const convs = await Conversation.findAll({
        where: { buyerId: userIds },
        attributes: ['id'],
      });
      const convIds = convs.map((c) => c.id);
      if (convIds.length) {
        await Message.destroy({ where: { conversationId: convIds } });
        await ConversationParticipant.destroy({ where: { conversationId: convIds } });
        await Conversation.destroy({ where: { id: convIds } });
      }

      await Address.destroy({ where: { userId: userIds } });
      await Vehicle.destroy({ where: { userId: userIds } });
      await RefreshToken.destroy({ where: { userId: userIds } });
      await UserProfile.destroy({ where: { userId: userIds } });
      await User.destroy({ where: { id: userIds } });
    }
    await sequelize.close();
  }, 40000);

  describe('Module G — Chat & Negotiation (REQ-44..50)', () => {
    test('penjual tidak dapat memulai percakapan dengan dirinya sendiri (400)', async () => {
      const res = await request(app)
        .post('/api/conversations')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ vehicleId: onlineVehicleId });
      expect(res.statusCode).toBe(400);
    });

    test('pembeli berhasil memulai percakapan dan mengirim pesan', async () => {
      const start = await request(app)
        .post('/api/conversations')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ vehicleId: onlineVehicleId });
      expect(start.statusCode).toBe(201);
      convOnlineId = start.body.data.id;

      const msg1 = await request(app)
        .post(`/api/conversations/${convOnlineId}/messages`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ content: 'Halo, apakah Ertiga masih tersedia?' });
      expect(msg1.statusCode).toBe(201);

      const msg2 = await request(app)
        .post(`/api/conversations/${convOnlineId}/messages`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ content: 'Masih tersedia kak, silakan nego.' });
      expect(msg2.statusCode).toBe(201);
    }, 30000);

    test('pengguna lain (bukan partisipan) ditolak membaca pesan (403)', async () => {
      const res = await request(app)
        .get(`/api/conversations/${convOnlineId}/messages`)
        .set('Authorization', `Bearer ${outsiderToken}`);
      expect(res.statusCode).toBe(403);
    });

    test('pembeli dapat menghapus percakapan dari daftarnya tanpa menghapus data penjual', async () => {
      const hide = await request(app)
        .delete(`/api/conversations/${convOnlineId}`)
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(hide.statusCode).toBe(200);

      const buyerList = await request(app)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(buyerList.body.data.some((c) => c.id === convOnlineId)).toBe(false);

      const sellerList = await request(app)
        .get('/api/conversations?search=Ertiga')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(sellerList.body.data.some((c) => c.id === convOnlineId)).toBe(true);

      // Sending a new message unhides conversation for buyer
      const reply = await request(app)
        .post(`/api/conversations/${convOnlineId}/messages`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ content: 'Bisa 175jt ya kak' });
      expect(reply.statusCode).toBe(201);

      const buyerListAfter = await request(app)
        .get('/api/conversations')
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(buyerListAfter.body.data.some((c) => c.id === convOnlineId)).toBe(true);
    }, 30000);
  });

  describe('Module H — DealHarga & Purchase Method (REQ-51..57)', () => {
    test('pembeli tidak boleh membuat penawaran DealHarga (403)', async () => {
      const res = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          conversationId: convOnlineId,
          offeredPrice: 150000000,
          purchaseMethod: 'online',
        });
      expect(res.statusCode).toBe(403);
    });

    test('siklus penuh offer online: create -> update -> cancel -> reject -> accept', async () => {
      // Create & cancel
      const created1 = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          conversationId: convOnlineId,
          offeredPrice: 180000000,
          purchaseMethod: 'online',
          notes: 'Penawaran pertama',
        });
      expect(created1.statusCode).toBe(201);
      const tempId = created1.body.data.id;

      // Duplicate pending rejected
      const dup = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          conversationId: convOnlineId,
          offeredPrice: 175000000,
          purchaseMethod: 'online',
        });
      expect(dup.statusCode).toBe(409);

      // Update before acceptance
      const updated = await request(app)
        .put(`/api/offers/${tempId}`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ offeredPrice: 175000000, notes: 'Turun harga' });
      expect(updated.statusCode).toBe(200);
      expect(updated.body.data.version).toBe(2);

      // Cancel
      const cancelled = await request(app)
        .patch(`/api/offers/${tempId}/cancel`)
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(cancelled.statusCode).toBe(200);
      expect(cancelled.body.data.status).toBe('cancelled');

      // Cannot accept cancelled offer
      const acceptCancelled = await request(app)
        .patch(`/api/offers/${tempId}/accept`)
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(acceptCancelled.statusCode).toBe(409);

      // Create & accept final Online offer
      const created2 = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          conversationId: convOnlineId,
          offeredPrice: 172000000,
          purchaseMethod: 'online',
          notes: 'Harga deal final',
        });
      expect(created2.statusCode).toBe(201);
      offerOnlineId = created2.body.data.id;

      const accepted = await request(app)
        .patch(`/api/offers/${offerOnlineId}/accept`)
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(accepted.statusCode).toBe(200);
      expect(accepted.body.data.status).toBe('accepted');

      // Duplicate accept rejected
      const dupAccept = await request(app)
        .patch(`/api/offers/${offerOnlineId}/accept`)
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(dupAccept.statusCode).toBe(409);

      // Modifying accepted offer rejected
      const modifyAccepted = await request(app)
        .put(`/api/offers/${offerOnlineId}`)
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({ offeredPrice: 199000000 });
      expect(modifyAccepted.statusCode).toBe(409);

      // Check history recorded
      const hist = await request(app)
        .get(`/api/offers/${tempId}/history`)
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(hist.statusCode).toBe(200);
      expect(hist.body.data.length).toBe(3); // created, updated, cancelled
    }, 45000);
  });

  describe('Module I — Online Transaction (REQ-58..64)', () => {
    test('checkout online menggunakan harga dari offer, bukan klien, dan mendukung idempotency', async () => {
      const idemKey = `idem-${crypto.randomUUID()}`;
      const res = await request(app)
        .post('/api/transactions/checkout')
        .set('Authorization', `Bearer ${buyerToken}`)
        .set('Idempotency-Key', idemKey)
        .send({
          offerId: offerOnlineId,
          shippingAddressId: buyerAddressNearId,
          finalPrice: 1000, // should be ignored!
        });
      expect(res.statusCode).toBe(201);
      expect(Number(res.body.data.finalPrice)).toBe(172000000);
      expect(res.body.data.status).toBe('pending_payment');
      expect(res.body.data.payment.isSimulation).toBe(true);
      txOnlineId = res.body.data.id;

      // Retry with same idempotency key returns same tx
      const retry = await request(app)
        .post('/api/transactions/checkout')
        .set('Authorization', `Bearer ${buyerToken}`)
        .set('Idempotency-Key', idemKey)
        .send({
          offerId: offerOnlineId,
          shippingAddressId: buyerAddressNearId,
        });
      expect(retry.statusCode).toBe(201);
      expect(retry.body.data.id).toBe(txOnlineId);

      // Duplicate without key rejected (409)
      const dup = await request(app)
        .post('/api/transactions/checkout')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({
          offerId: offerOnlineId,
          shippingAddressId: buyerAddressNearId,
        });
      expect(dup.statusCode).toBe(409);
    }, 30000);

    test('simulasi pembayaran failure lalu success dan selesaikan transaksi', async () => {
      const failPay = await request(app)
        .post(`/api/transactions/${txOnlineId}/pay`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ simulateOutcome: 'failure' });
      expect(failPay.statusCode).toBe(200);
      expect(failPay.body.data.status).toBe('pending_payment');
      expect(failPay.body.data.payment.status).toBe('failed');

      const successPay = await request(app)
        .post(`/api/transactions/${txOnlineId}/pay`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ simulateOutcome: 'success', method: 'virtual_account_sim' });
      expect(successPay.statusCode).toBe(200);
      expect(successPay.body.isSimulation).toBe(true);
      expect(successPay.body.data.status).toBe('paid_simulated');

      // Outsider denied access
      const outsiderView = await request(app)
        .get(`/api/transactions/${txOnlineId}`)
        .set('Authorization', `Bearer ${outsiderToken}`);
      expect(outsiderView.statusCode).toBe(403);

      // Buyer confirms completion -> vehicle becomes sold
      const completed = await request(app)
        .patch(`/api/transactions/${txOnlineId}/status`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ status: 'completed', notes: 'Kendaraan diterima dengan baik' });
      expect(completed.statusCode).toBe(200);
      expect(completed.body.data.status).toBe('completed');

      const vehicle = await Vehicle.findByPk(onlineVehicleId);
      expect(vehicle.listingStatus).toBe('sold');
    }, 30000);
  });

  describe('Module J — COD Transaction (REQ-65..70)', () => {
    test('mengecek kelayakan COD (terlalu jauh vs dalam batas)', async () => {
      const far = await request(app)
        .post('/api/transactions/cod/check-eligibility')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ vehicleId: codVehicleId, buyerAddressId: buyerAddressFarId });
      expect(far.statusCode).toBe(200);
      expect(far.body.data.eligible).toBe(false);
      expect(far.body.data.distanceKm).toBeGreaterThan(50);
      expect(['osrm', 'haversine_fallback']).toContain(far.body.data.distanceSource);

      const near = await request(app)
        .post('/api/transactions/cod/check-eligibility')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ vehicleId: codVehicleId, buyerAddressId: buyerAddressNearId });
      expect(near.statusCode).toBe(200);
      expect(near.body.data.eligible).toBe(true);
      expect(near.body.data.distanceKm).toBeLessThan(10);
    }, 20000);

    test('checkout COD menolak alamat melebihi batas (422) dan menerima alamat dalam batas', async () => {
      const conv = await request(app)
        .post('/api/conversations')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ vehicleId: codVehicleId });
      expect(conv.statusCode).toBe(201);
      convCodId = conv.body.data.id;

      const offer = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          conversationId: convCodId,
          offeredPrice: 20500000,
          purchaseMethod: 'cod',
        });
      expect(offer.statusCode).toBe(201);
      offerCodId = offer.body.data.id;

      await request(app)
        .patch(`/api/offers/${offerCodId}/accept`)
        .set('Authorization', `Bearer ${buyerToken}`);

      // Too far -> 422
      const rejectFar = await request(app)
        .post('/api/transactions/checkout')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ offerId: offerCodId, buyerAddressId: buyerAddressFarId });
      expect(rejectFar.statusCode).toBe(422);

      // Within limit -> 201
      const okNear = await request(app)
        .post('/api/transactions/checkout')
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ offerId: offerCodId, buyerAddressId: buyerAddressNearId });
      expect(okNear.statusCode).toBe(201);
      expect(okNear.body.data.purchaseMethod).toBe('cod');
      expect(okNear.body.data.status).toBe('awaiting_cod');
      expect(okNear.body.data.codEligible).toBe(true);
      txCodId = okNear.body.data.id;

      // Completing COD marks vehicle sold
      const done = await request(app)
        .patch(`/api/transactions/${txCodId}/status`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ status: 'completed' });
      expect(done.statusCode).toBe(200);

      const v = await Vehicle.findByPk(codVehicleId);
      expect(v.listingStatus).toBe('sold');
    }, 45000);
  });
});
