const express = require('express');
const request = require('supertest');

jest.mock('../src/middlewares/auth.middleware', () =>
  (req, res, next) => {
    req.user = { id: 'user-1' };
    next();
  }
);

jest.mock('../src/services/vehicle-analysis.service', () => ({
  analyzeVehicle: jest.fn(),
}));

jest.mock('../src/services/vehicle-estimation.service', () => ({
  createEstimation: jest.fn(),
}));

const analysisService = require('../src/services/vehicle-analysis.service');
const estimationService = require('../src/services/vehicle-estimation.service');
const analysisRoutes = require('../src/routes/vehicle-analysis.routes');

const app = express();
app.use(express.json());
app.use('/api/vehicle-analysis', analysisRoutes);
app.use((err, req, res, next) => {
  res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
  });
});

describe('Vehicle Analysis API', () => {
  beforeEach(() => jest.clearAllMocks());

  test('analisis kendaraan berhasil', async () => {
    analysisService.analyzeVehicle.mockResolvedValue({
      analysis: { identification: { brand: 'Toyota' } },
      requiresUserReview: true,
    });

    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/analyze');

    expect(response.status).toBe(200);
    expect(response.body.data.analysis.identification.brand).toBe('Toyota');
    expect(analysisService.analyzeVehicle)
      .toHaveBeenCalledWith('user-1', 'vehicle-1');
  });

  test('analisis meneruskan error dari service', async () => {
    analysisService.analyzeVehicle.mockRejectedValue(
      Object.assign(new Error('Kendaraan tidak ditemukan'), {
        statusCode: 404,
      })
    );

    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/analyze');

    expect(response.status).toBe(404);
  });

  test('hasil estimasi yang dikoreksi berhasil disimpan', async () => {
    estimationService.createEstimation.mockResolvedValue({
      id: 'estimation-1',
      estimatedMinPrice: 180000000,
      estimatedMaxPrice: 200000000,
    });

    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/estimations')
      .send({
        estimatedMinPrice: 180000000,
        estimatedMaxPrice: 200000000,
        analysisResult: { visualCondition: 'Baik' },
        notes: 'Harga dikoreksi setelah pemeriksaan',
      });

    expect(response.status).toBe(201);
    expect(estimationService.createEstimation).toHaveBeenCalledWith(
      'user-1',
      'vehicle-1',
      {
        estimatedMinPrice: 180000000,
        estimatedMaxPrice: 200000000,
        analysisResult: { visualCondition: 'Baik' },
        notes: 'Harga dikoreksi setelah pemeriksaan',
      }
    );
  });

  test('menolak rentang harga tidak valid', async () => {
    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/estimations')
      .send({
        estimatedMinPrice: 200000000,
        estimatedMaxPrice: 180000000,
        analysisResult: {},
      });

    expect(response.status).toBe(400);
    expect(estimationService.createEstimation).not.toHaveBeenCalled();
  });

  test('menolak analysisResult yang tidak dikirim', async () => {
    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/estimations')
      .send({
        estimatedMinPrice: 180000000,
        estimatedMaxPrice: 200000000,
      });

    expect(response.status).toBe(400);
    expect(estimationService.createEstimation).not.toHaveBeenCalled();
  });

  test('menolak analysisResult berupa array', async () => {
    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/estimations')
      .send({
        estimatedMinPrice: 180000000,
        estimatedMaxPrice: 200000000,
        analysisResult: [],
      });

    expect(response.status).toBe(400);
  });

  test('menolak notes yang bukan teks atau terlalu panjang', async () => {
    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/estimations')
      .send({
        estimatedMinPrice: 180000000,
        estimatedMaxPrice: 200000000,
        analysisResult: {},
        notes: 123,
      });

    expect(response.status).toBe(400);
  });

  test('meneruskan error saat kendaraan tidak dimiliki pengguna', async () => {
    estimationService.createEstimation.mockRejectedValue(
      Object.assign(new Error('Kendaraan bukan milik pengguna'), {
        statusCode: 404,
      })
    );

    const response = await request(app)
      .post('/api/vehicle-analysis/vehicle-1/estimations')
      .send({
        estimatedMinPrice: 180000000,
        estimatedMaxPrice: 200000000,
        analysisResult: { visualCondition: 'Baik' },
      });

    expect(response.status).toBe(404);
  });
});
