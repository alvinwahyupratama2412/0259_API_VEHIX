'use strict';

require('dotenv').config();

jest.mock('../src/config/cloudinary', () => ({
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
}));

const request = require('supertest');
const crypto = require('crypto');

const app = require('../src/app');
const cloudinary = require('../src/config/cloudinary');
const {
  sequelize,
  User,
  UserProfile,
  RefreshToken,
  Vehicle,
  VehicleImage,
} = require('../src/models');

describe('Marketplace & Listing Hardening API (Modules D & E)', () => {
  const password = 'Password123!';
  const sellerEmail = `mkt-seller-${crypto.randomUUID()}@example.com`;
  const uniqueModel = `TestModel-${crypto.randomBytes(3).toString('hex')}`;

  let sellerToken;
  let sellerId;
  let activeListingId;
  let inactiveListingId;

  beforeAll(async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Market Seller', email: sellerEmail, password });
    sellerId = reg.body.data.id;

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: sellerEmail, password });
    sellerToken = login.body.data.accessToken;

    const active = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        vehicleType: 'car',
        brand: 'Toyota',
        model: uniqueModel,
        year: 2023,
        price: 250000000,
        description: 'Unit aktif terawat',
        location: 'Yogyakarta',
        latitude: -7.7956,
        longitude: 110.3695,
      });
    expect(active.statusCode).toBe(201);
    activeListingId = active.body.data.id;

    const inactive = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        vehicleType: 'motorcycle',
        brand: 'Yamaha',
        model: uniqueModel,
        year: 2022,
        price: 30000000,
        description: 'Unit tidak aktif',
        location: 'Bandung',
      });
    expect(inactive.statusCode).toBe(201);
    inactiveListingId = inactive.body.data.id;

    await request(app)
      .patch(`/api/listings/${inactiveListingId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ listingStatus: 'inactive' });
  }, 30000);

  afterAll(async () => {
    if (sellerId) {
      await VehicleImage.destroy({ where: { vehicleId: [activeListingId, inactiveListingId].filter(Boolean) } });
      await Vehicle.destroy({ where: { userId: sellerId } });
      await RefreshToken.destroy({ where: { userId: sellerId } });
      await UserProfile.destroy({ where: { userId: sellerId } });
      await User.destroy({ where: { id: sellerId } });
    }
    await sequelize.close();
  }, 30000);

  test('GET /api/marketplace - hanya menampilkan listing aktif dan menyembunyikan data privat penjual', async () => {
    const res = await request(app).get(
      `/api/marketplace?search=${uniqueModel}&vehicleType=car&location=Yogyakarta&minPrice=200000000&maxPrice=300000000&minYear=2020&maxYear=2024&sortBy=price&sortOrder=ASC`
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].id).toBe(activeListingId);
    expect(res.body.data[0].availabilityStatus).toBe('available');
    expect(res.body.data[0].chatAction.endpoint).toBe('/api/conversations');
    expect(res.body.data[0].seller.name).toBe('Market Seller');
    expect(res.body.data[0].seller.email).toBeUndefined();
    expect(res.body.data[0].seller.password).toBeUndefined();
    expect(res.body.data[0].seller.phone).toBeUndefined();
  });

  test('GET /api/marketplace/:id - listing nonaktif mengembalikan 404', async () => {
    const res = await request(app).get(`/api/marketplace/${inactiveListingId}`);
    expect(res.statusCode).toBe(404);
  });

  test('GET /api/marketplace/:id - invalid UUID mengembalikan 400', async () => {
    const res = await request(app).get('/api/marketplace/invalid-uuid');
    expect(res.statusCode).toBe(400);
  });

  test('POST /api/listings/:id/images - menolak tipe file bukan gambar dengan 400', async () => {
    const res = await request(app)
      .post(`/api/listings/${activeListingId}/images`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .attach('images', Buffer.from('not-an-image'), {
        filename: 'doc.txt',
        contentType: 'text/plain',
      });
    expect(res.statusCode).toBe(400);
  });

  test('PATCH /api/listings/:id/status - menolak perubahan dari sold ke active (409)', async () => {
    const toSold = await request(app)
      .patch(`/api/listings/${inactiveListingId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ listingStatus: 'sold' });
    expect(toSold.statusCode).toBe(200);

    const backToActive = await request(app)
      .patch(`/api/listings/${inactiveListingId}/status`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ listingStatus: 'active' });
    expect(backToActive.statusCode).toBe(409);
  });

  test('DELETE /api/listings/:id - membersihkan aset Cloudinary', async () => {
    await VehicleImage.create({
      vehicleId: inactiveListingId,
      imageUrl: 'https://res.cloudinary.com/test/sample.png',
      publicId: 'vehix/listings/cleanup-test',
    });

    const del = await request(app)
      .delete(`/api/listings/${inactiveListingId}`)
      .set('Authorization', `Bearer ${sellerToken}`);
    expect(del.statusCode).toBe(200);
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('vehix/listings/cleanup-test');
    inactiveListingId = null;
  });
});
