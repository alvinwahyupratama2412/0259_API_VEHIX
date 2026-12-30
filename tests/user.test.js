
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
} = require('../src/models');

describe('VEHIX User Profile API', () => {
  const email = `user-test-${crypto.randomUUID()}@example.com`;
  const password = 'Password123!';

  let accessToken;
  let userId;

  beforeAll(async () => {
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User Profile Test',
        email,
        password,
        phone: '081234567890',
      });

    expect(registerResponse.statusCode).toBe(201);
    userId = registerResponse.body.data.id;

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email, password });

    expect(loginResponse.statusCode).toBe(200);
    accessToken = loginResponse.body.data.accessToken;
  }, 15000);

  afterAll(async () => {
    if (userId) {
      await UserProfile.destroy({ where: { userId } });
      await RefreshToken.destroy({ where: { userId } });
      await User.destroy({ where: { id: userId } });
    }

    await sequelize.close();
  });

  test('GET /api/users/profile - berhasil mengambil profil', async () => {
    const response = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Profil berhasil diambil');
    expect(response.body.data.id).toBe(userId);
    expect(response.body.data.email).toBe(email);
    expect(response.body.data.profile).toBeDefined();
  });

  test('PUT /api/users/profile - berhasil memperbarui profil', async () => {
    const response = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'User Profile Updated',
        phone: '081234567891',
        bio: 'Penggemar otomotif',
        city: 'Yogyakarta',
        avatarUrl: 'https://example.com/avatar.jpg',
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Profil berhasil diperbarui');
    expect(response.body.data.name).toBe('User Profile Updated');
    expect(response.body.data.phone).toBe('081234567891');
    expect(response.body.data.profile.bio).toBe('Penggemar otomotif');
    expect(response.body.data.profile.city).toBe('Yogyakarta');
    expect(response.body.data.profile.avatarUrl).toBe(
      'https://example.com/avatar.jpg'
    );
  });

  test('GET /api/users/profile - ditolak jika tanpa token', async () => {
    const response = await request(app)
      .get('/api/users/profile');

    expect(response.statusCode).toBe(401);
  });
});
