
'use strict';

require('dotenv').config();

const request = require('supertest');
const crypto = require('crypto');

const app = require('../src/app');
const { sequelize, User, RefreshToken, Vehicle } = require('../src/models');

describe('VEHIX Vehicle API', () => {
  const email = `vehicle-test-${crypto.randomUUID()}@example.com`;
  const password = 'Password123!';

  let accessToken;
  let userId;
  let vehicleId;

  beforeAll(async () => {
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Vehicle Test',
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
  }, 15000);

  afterAll(async () => {
    if (userId) {
      await Vehicle.destroy({ where: { userId } });
      await RefreshToken.destroy({ where: { userId } });
      await User.destroy({ where: { id: userId } });
    }

    await sequelize.close();
  });

  test('POST /api/vehicles - berhasil membuat kendaraan', async () => {
    const response = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        vehicleType: 'car',
        brand: 'Toyota',
        model: 'Avanza',
        year: 2022,
        mileage: 25000,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.data).toBeDefined();
    expect(response.body.data.id).toBeDefined();

    vehicleId = response.body.data.id;
  });

  test('GET /api/vehicles - berhasil mengambil daftar kendaraan', async () => {
    const response = await request(app)
      .get('/api/vehicles')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test('GET /api/vehicles/:id - berhasil mengambil detail kendaraan', async () => {
    const response = await request(app)
      .get(`/api/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.data.id).toBe(vehicleId);
  });

  test('PUT /api/vehicles/:id - berhasil memperbarui kendaraan', async () => {
    const response = await request(app)
      .put(`/api/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        mileage: 30000,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.mileage).toBe(30000);
  });

  test('DELETE /api/vehicles/:id - berhasil menghapus kendaraan', async () => {
    const response = await request(app)
      .delete(`/api/vehicles/${vehicleId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe('Kendaraan berhasil dihapus');
  });
});
