'use strict';

require('dotenv').config();

const request = require('supertest');
const crypto = require('crypto');

const app = require('../src/app');
const distanceService = require('../src/services/distance.service');
const { isSafeImageUrl, normalizeAnalysisOutput } = require('../src/services/vehicle-analysis.service');
const { sequelize, User, UserProfile, RefreshToken } = require('../src/models');

describe('Auth Security & Helper Unit Tests', () => {
  const email = `sec-${crypto.randomUUID()}@example.com`;
  const password = 'Password123!';
  let userId;
  let refreshToken;

  afterAll(async () => {
    if (userId) {
      await RefreshToken.destroy({ where: { userId } });
      await UserProfile.destroy({ where: { userId } });
      await User.destroy({ where: { id: userId } });
    }
    await sequelize.close();
  }, 20000);

  test('POST /api/auth/register menolak email duplikat (409)', async () => {
    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sec User', email, password });
    expect(first.statusCode).toBe(201);
    userId = first.body.data.id;

    const dup = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sec User Dup', email: email.toUpperCase(), password });
    expect(dup.statusCode).toBe(409);
  }, 20000);

  test('POST /api/auth/login menolak password salah (401)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'WrongPassword!' });
    expect(res.statusCode).toBe(401);
  });

  test('refresh token rotation menolak replay token lama (401)', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    refreshToken = login.body.data.refreshToken;

    const rotated = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });
    expect(rotated.statusCode).toBe(200);
    const newRefresh = rotated.body.data.refreshToken;
    expect(newRefresh).not.toBe(refreshToken);

    // Replay old refresh token MUST fail
    const replay = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken });
    expect(replay.statusCode).toBe(401);

    // Logout invalidates new refresh token
    const logout = await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken: newRefresh });
    expect(logout.statusCode).toBe(200);

    const afterLogout = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: newRefresh });
    expect(afterLogout.statusCode).toBe(401);
  }, 20000);

  test('GET /api/auth/me menolak token invalid (401)', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(res.statusCode).toBe(401);
  });

  test('SSRF guard isSafeImageUrl memblokir localhost & private IP', () => {
    expect(isSafeImageUrl('https://res.cloudinary.com/demo/image/upload/car.jpg')).toBe(true);
    expect(isSafeImageUrl('http://localhost:3000/secret')).toBe(false);
    expect(isSafeImageUrl('http://127.0.0.1/admin')).toBe(false);
    expect(isSafeImageUrl('http://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isSafeImageUrl('http://192.168.1.1/config')).toBe(false);
    expect(isSafeImageUrl('file:///etc/passwd')).toBe(false);
  });

  test('normalizeAnalysisOutput menambahkan disclaimer mesin/inspeksi', () => {
    const out = normalizeAnalysisOutput({
      identification: { brand: 'Toyota', model: 'Yaris', vehicleType: 'car' },
      visualCondition: 'Baik',
      confidence: 'invalid-confidence',
      limitations: [],
    });
    expect(out.confidence).toBe('low');
    expect(out.limitations.length).toBeGreaterThan(0);
    expect(out.limitations.join(' ').toLowerCase()).toContain('mesin');
  });

  test('distanceService menggunakan OSRM saat tersedia dan fallback Haversine saat gagal', async () => {
    const originalDisabled = process.env.OSRM_DISABLED;
    const originalFetch = global.fetch;

    try {
      delete process.env.OSRM_DISABLED;
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          code: 'Ok',
          routes: [{ distance: 12340, duration: 960 }],
        }),
      });

      const osrmResult = await distanceService.calculateDistance(
        { lat: -7.7956, lng: 110.3695 },
        { lat: -7.7829, lng: 110.3750 }
      );
      expect(osrmResult.distanceSource).toBe('osrm');
      expect(osrmResult.distanceMeters).toBe(12340);
      expect(osrmResult.distanceKm).toBe(12.34);
      expect(osrmResult.durationSeconds).toBe(960);

      // Simulate OSRM unavailable -> fallback to Haversine
      global.fetch = jest.fn().mockRejectedValue(new Error('OSRM timeout'));
      const hv = await distanceService.calculateDistance(
        { lat: -7.7956, lng: 110.3695 },
        { lat: -7.7829, lng: 110.3750 }
      );
      expect(hv.distanceSource).toBe('haversine_fallback');
      expect(hv.durationSeconds).toBeNull();
      expect(hv.distanceKm).toBeGreaterThan(1);
      expect(hv.distanceKm).toBeLessThan(3);
    } finally {
      if (originalDisabled === undefined) delete process.env.OSRM_DISABLED;
      else process.env.OSRM_DISABLED = originalDisabled;
      global.fetch = originalFetch;
    }
  });
});
