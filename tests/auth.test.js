'use strict';

require('dotenv').config();

const request = require('supertest');
const crypto = require('crypto');

const app = require('../src/app');
const { sequelize, User, RefreshToken } = require('../src/models');

describe('VEHIX Authentication API', () => {
  const email = `test-${crypto.randomUUID()}@example.com`;
  const password = 'Password123!';

  let accessToken;
  let refreshToken;
  let userId;

  afterAll(async () => {
    if (userId) {
      await RefreshToken.destroy({ where: { userId } });
      await User.destroy({ where: { id: userId } });
    }

    await sequelize.close();
  });

  test('POST /api/auth/register - berhasil mendaftarkan user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Automated Test',
        email,
        password,
        phone: '081234567890',
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.email).toBe(email);

    userId = response.body.data.id;
  },15000);

  test('POST /api/auth/login - berhasil login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toBeDefined();
    expect(response.body.data.refreshToken).toBeDefined();

    accessToken = response.body.data.accessToken;
    refreshToken = response.body.data.refreshToken;
  });

  test('GET /api/auth/me - berhasil mengambil profil', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.data.id).toBe(userId);
  });

  test('POST /api/auth/refresh - berhasil memperbarui token', async () => {
    const response = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.accessToken).toBeDefined();
    expect(response.body.data.refreshToken).toBeDefined();

    refreshToken = response.body.data.refreshToken;
  });

  test('POST /api/auth/logout - berhasil logout', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
  });
});