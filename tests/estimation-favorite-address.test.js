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
  VehicleEstimation,
  AnalysisDraft,
  Favorite,
  Address,
} = require('../src/models');

describe('Estimation History, Favorites, and Address APIs (Modules C, F, K)', () => {
  const password = 'Password123!';
  const emailA = `efc-a-${crypto.randomUUID()}@example.com`;
  const emailB = `efc-b-${crypto.randomUUID()}@example.com`;

  let tokenA;
  let tokenB;
  let userIdA;
  let userIdB;
  let vehicleIdA;
  let estimationIdA;
  let favoriteIdA;
  let address1Id;
  let address2Id;

  const registerAndLogin = async (name, email) => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name, email, password });
    expect(reg.statusCode).toBe(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    expect(login.statusCode).toBe(200);

    return {
      userId: reg.body.data.id,
      token: login.body.data.accessToken,
    };
  };

  beforeAll(async () => {
    const a = await registerAndLogin('User A', emailA);
    userIdA = a.userId;
    tokenA = a.token;

    const b = await registerAndLogin('User B', emailB);
    userIdB = b.userId;
    tokenB = b.token;

    const veh = await request(app)
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        vehicleType: 'car',
        brand: 'Honda',
        model: 'Civic',
        year: 2021,
        variant: 'Turbo',
        mileage: 18000,
        condition: 'Baik',
      });
    expect(veh.statusCode).toBe(201);
    vehicleIdA = veh.body.data.id;
  }, 30000);

  afterAll(async () => {
    const userIds = [userIdA, userIdB].filter(Boolean);
    if (userIds.length) {
      await Favorite.destroy({ where: { userId: userIds } });
      await VehicleEstimation.destroy({ where: { userId: userIds } });
      await AnalysisDraft.destroy({ where: { userId: userIds } });
      await Address.destroy({ where: { userId: userIds } });
      await Vehicle.destroy({ where: { userId: userIds } });
      await RefreshToken.destroy({ where: { userId: userIds } });
      await UserProfile.destroy({ where: { userId: userIds } });
      await User.destroy({ where: { id: userIds } });
    }
    await sequelize.close();
  }, 30000);

  describe('Module C — Vehicle Estimation History (REQ-17..22)', () => {
    test('POST /api/vehicle-estimations - menolak rentang harga terbalik', async () => {
      const res = await request(app)
        .post('/api/vehicle-estimations')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          vehicleId: vehicleIdA,
          estimatedMinPrice: 400000000,
          estimatedMaxPrice: 300000000,
        });
      expect(res.statusCode).toBe(400);
    });

    test('POST /api/vehicle-estimations - berhasil menyimpan estimasi manual', async () => {
      const res = await request(app)
        .post('/api/vehicle-estimations')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          vehicleId: vehicleIdA,
          estimatedMinPrice: 320000000,
          estimatedMaxPrice: 360000000,
          notes: 'Estimasi awal Civic Turbo',
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.data.source).toBe('user_manual');
      estimationIdA = res.body.data.id;
    });

    test('POST /api/vehicle-estimations - verifikasi provenance draft AI', async () => {
      const draft = await AnalysisDraft.create({
        userId: userIdA,
        vehicleId: vehicleIdA,
        analysisResult: { visualCondition: 'Baik' },
        marketReference: { estimatedMinPrice: 310000000, estimatedMaxPrice: 350000000 },
        canEstimatePrice: true,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });

      const resVerified = await request(app)
        .post('/api/vehicle-estimations')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          vehicleId: vehicleIdA,
          estimatedMinPrice: 310000000,
          estimatedMaxPrice: 350000000,
          analysisResult: { visualCondition: 'Baik' },
          draftId: draft.id,
        });
      expect(resVerified.statusCode).toBe(201);
      expect(resVerified.body.data.source).toBe('ai_verified');
      expect(resVerified.body.data.isUserEdited).toBe(false);

      const resCorrected = await request(app)
        .post('/api/vehicle-estimations')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          vehicleId: vehicleIdA,
          estimatedMinPrice: 300000000,
          estimatedMaxPrice: 340000000,
          analysisResult: { visualCondition: 'Baret ringan' },
          draftId: draft.id,
        });
      expect(resCorrected.statusCode).toBe(201);
      expect(resCorrected.body.data.source).toBe('ai_user_corrected');
      expect(resCorrected.body.data.isUserEdited).toBe(true);
    });

    test('GET /api/vehicle-estimations - mendukung search dan pagination', async () => {
      const res = await request(app)
        .get('/api/vehicle-estimations?search=Civic&page=1&limit=5')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.pagination).toBeDefined();
    });

    test('GET /api/vehicle-estimations/:id - user lain ditolak (404)', async () => {
      const res = await request(app)
        .get(`/api/vehicle-estimations/${estimationIdA}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(res.statusCode).toBe(404);
    });

    test('PUT /api/vehicle-estimations/:id - berhasil mengedit catatan dan harga', async () => {
      const res = await request(app)
        .put(`/api/vehicle-estimations/${estimationIdA}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          estimatedMinPrice: 315000000,
          estimatedMaxPrice: 355000000,
          notes: 'Catatan diperbarui',
        });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.notes).toBe('Catatan diperbarui');
      expect(res.body.data.isUserEdited).toBe(true);
    });

    test('DELETE /api/vehicle-estimations/:id - menghapus estimasi tanpa menghapus kendaraan', async () => {
      const del = await request(app)
        .delete(`/api/vehicle-estimations/${estimationIdA}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(del.statusCode).toBe(200);

      const vehicleCheck = await Vehicle.findByPk(vehicleIdA);
      expect(vehicleCheck).not.toBeNull();
    });

    test('GET /api/vehicle-estimations/:id - invalid UUID ditolak (400)', async () => {
      const res = await request(app)
        .get('/api/vehicle-estimations/not-a-uuid')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.statusCode).toBe(400);
    });
  });

  describe('Module F — Favorite Vehicles (REQ-39..43)', () => {
    test('POST /api/favorites - menambahkan favorit berhasil', async () => {
      const res = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ vehicleId: vehicleIdA });
      expect(res.statusCode).toBe(201);
      favoriteIdA = res.body.data.id;
    });

    test('POST /api/favorites - duplikat favorit ditolak (409)', async () => {
      const res = await request(app)
        .post('/api/favorites')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ vehicleId: vehicleIdA });
      expect(res.statusCode).toBe(409);
    });

    test('GET /api/favorites?search=Civic - mencari favorit berdasarkan info kendaraan', async () => {
      const res = await request(app)
        .get('/api/favorites?search=Civic')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].vehicleId).toBe(vehicleIdA);
    });

    test('DELETE /api/favorites/:id - user lain tidak dapat menghapus favorit', async () => {
      const res = await request(app)
        .delete(`/api/favorites/${favoriteIdA}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.statusCode).toBe(404);
    });

    test('DELETE /api/favorites/:id - menghapus favorit tanpa menghapus kendaraan', async () => {
      const del = await request(app)
        .delete(`/api/favorites/${favoriteIdA}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(del.statusCode).toBe(200);

      const vehicleCheck = await Vehicle.findByPk(vehicleIdA);
      expect(vehicleCheck).not.toBeNull();
    });
  });

  describe('Module K — Address Management (REQ-71..76)', () => {
    test('POST /api/addresses - alamat pertama otomatis menjadi default', async () => {
      const res = await request(app)
        .post('/api/addresses')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          label: 'Rumah Utama',
          recipientName: 'User A',
          phone: '081234567890',
          province: 'DI Yogyakarta',
          city: 'Yogyakarta',
          district: 'Kasihan',
          postalCode: '55184',
          fullAddress: 'Jl. Melati No. 1',
          latitude: -7.8014,
          longitude: 110.3647,
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.data.isDefault).toBe(true);
      address1Id = res.body.data.id;
    });

    test('POST /api/addresses - alamat baru isDefault=true menggantikan default lama', async () => {
      const res = await request(app)
        .post('/api/addresses')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          label: 'Kantor',
          recipientName: 'User A',
          phone: '081234567891',
          province: 'DI Yogyakarta',
          city: 'Sleman',
          district: 'Depok',
          postalCode: '55281',
          fullAddress: 'Jl. Kaliurang KM 5',
          isDefault: true,
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.data.isDefault).toBe(true);
      address2Id = res.body.data.id;

      const oldAddr = await Address.findByPk(address1Id);
      expect(oldAddr.isDefault).toBe(false);
    });

    test('GET /api/addresses?search=Sleman - mencari alamat', async () => {
      const res = await request(app)
        .get('/api/addresses?search=Sleman')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe(address2Id);
    });

    test('PATCH /api/addresses/:id/default - menetapkan alamat utama', async () => {
      const res = await request(app)
        .patch(`/api/addresses/${address1Id}/default`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.isDefault).toBe(true);

      const defaultsCount = await Address.count({
        where: { userId: userIdA, isDefault: true },
      });
      expect(defaultsCount).toBe(1);
    });

    test('User lain tidak dapat mengakses atau mengubah alamat (404)', async () => {
      const res = await request(app)
        .put(`/api/addresses/${address1Id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ label: 'Hacked' });
      expect(res.statusCode).toBe(404);
    });

    test('DELETE /api/addresses/:id - menghapus alamat default mempromosikan alamat lain', async () => {
      const del = await request(app)
        .delete(`/api/addresses/${address1Id}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(del.statusCode).toBe(200);
      expect(del.body.promotedDefaultId).toBe(address2Id);

      const remaining = await Address.findByPk(address2Id);
      expect(remaining.isDefault).toBe(true);
    });

    test('POST /api/addresses - menolak koordinat tidak valid (400)', async () => {
      const res = await request(app)
        .post('/api/addresses')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          label: 'Invalid',
          recipientName: 'A',
          phone: '081234567890',
          province: 'DIY',
          city: 'Yogyakarta',
          district: 'Kota',
          postalCode: '55111',
          fullAddress: 'Jl. Invalid',
          latitude: 120,
          longitude: 110,
        });
      expect(res.statusCode).toBe(400);
    });
  });
});
