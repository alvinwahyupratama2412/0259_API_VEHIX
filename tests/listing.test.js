
'use strict';

require('dotenv').config();

const request = require('supertest');
const crypto = require('crypto');

const app = require('../src/app');
const {
  sequelize,
  User,
  RefreshToken,
  Vehicle,
} = require('../src/models');

describe('VEHIX Listing API', () => {
  const password = 'Password123!';
  const email = `listing-test-${crypto.randomUUID()}@example.com`;
  const otherEmail = `listing-other-${crypto.randomUUID()}@example.com`;

  let accessToken;
  let otherAccessToken;
  let userId;
  let otherUserId;
  let listingId;

  beforeAll(async () => {
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Listing Test',
        email,
        password,
      });

    expect(registerResponse.statusCode).toBe(201);
    userId = registerResponse.body.data.id;

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    expect(loginResponse.statusCode).toBe(200);
    accessToken = loginResponse.body.data.accessToken;

    const otherRegisterResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Other Listing Test',
        email: otherEmail,
        password,
      });

    expect(otherRegisterResponse.statusCode).toBe(201);
    otherUserId = otherRegisterResponse.body.data.id;

    const otherLoginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: otherEmail,
        password,
      });

    expect(otherLoginResponse.statusCode).toBe(200);
    otherAccessToken = otherLoginResponse.body.data.accessToken;
  }, 30000);

  afterAll(async () => {
    if (userId || otherUserId) {
      const userIds = [userId, otherUserId].filter(Boolean);

      await Vehicle.destroy({
        where: { userId: userIds },
      });

      await RefreshToken.destroy({
        where: { userId: userIds },
      });

      await User.destroy({
        where: { id: userIds },
      });
    }

    await sequelize.close();
  });

  test('POST /api/listings - berhasil membuat listing', async () => {
    const response = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        vehicleType: 'car',
        brand: 'Toyota',
        model: 'Avanza',
        year: 2022,
        mileage: 25000,
        price: 180000000,
        description: 'Toyota Avanza kondisi terawat',
        location: 'Surakarta',
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.data.id).toBeDefined();
    expect(response.body.data.listingStatus).toBe('active');
    expect(response.body.data.userId).toBe(userId);

    listingId = response.body.data.id;
  });

  test('GET /api/listings - menampilkan listing milik penjual', async () => {
    const response = await request(app)
      .get('/api/listings')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(
      response.body.data.some((item) => item.id === listingId)
    ).toBe(true);
  });

  test('GET /api/listings?search=Toyota - mencari listing', async () => {
    const response = await request(app)
      .get('/api/listings?search=Toyota')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(
      response.body.data.some((item) => item.id === listingId)
    ).toBe(true);
  });

  test('GET /api/listings/:id - mengambil detail listing', async () => {
    const response = await request(app)
      .get(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.data.id).toBe(listingId);
  });

  test('PUT /api/listings/:id - memperbarui listing', async () => {
    const response = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        mileage: 30000,
        price: 175000000,
        description: 'Harga diperbarui',
      });

    expect(response.statusCode).toBe(200);
    expect(Number(response.body.data.price)).toBe(175000000);
    expect(response.body.data.mileage).toBe(30000);
  });

  test('PUT /api/listings/:id - tidak mengizinkan manipulasi userId dan status', async () => {
    const response = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        userId: otherUserId,
        listingStatus: 'sold',
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.userId).toBe(userId);
    expect(response.body.data.listingStatus).toBe('active');
  });

  test('PATCH /api/listings/:id/status - mengubah status listing', async () => {
    const response = await request(app)
      .patch(`/api/listings/${listingId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        listingStatus: 'inactive',
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.listingStatus).toBe('inactive');
  });

  test('GET /api/listings?status=inactive - memfilter status listing', async () => {
    const response = await request(app)
      .get('/api/listings?status=inactive')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(
      response.body.data.some((item) => item.id === listingId)
    ).toBe(true);
  });

  test('Pengguna lain tidak dapat melihat listing penjual', async () => {
    const response = await request(app)
      .get(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${otherAccessToken}`);

    expect(response.statusCode).toBe(404);
  });

  test('Pengguna lain tidak dapat mengubah listing penjual', async () => {
    const response = await request(app)
      .put(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${otherAccessToken}`)
      .send({
        price: 100000000,
      });

    expect(response.statusCode).toBe(404);
  });

  test('DELETE /api/listings/:id - menghapus listing', async () => {
    const response = await request(app)
      .delete(`/api/listings/${listingId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Listing berhasil dihapus');
  });
});
