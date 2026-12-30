jest.mock('../src/models', () => ({
  Vehicle: {
    findOne: jest.fn(),
    findAll: jest.fn(),
  },
  VehicleImage: {},
}));

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn(),
}));

const { Vehicle } = require('../src/models');
const { GoogleGenAI } = require('@google/genai');
const { analyzeVehicle } = require('../src/services/vehicle-analysis.service');

describe('Vehicle Analysis Service', () => {
  let generateContent;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GEMINI_API_KEY = 'test-api-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    generateContent = jest.fn();

    GoogleGenAI.mockImplementation(() => ({
      models: { generateContent },
    }));

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      headers: {
        get: () => 'image/jpeg',
      },
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    });
  });

  afterEach(() => {
    delete global.fetch;
  });

  test('menolak analisis jika API key belum tersedia', async () => {
    delete process.env.GEMINI_API_KEY;

    await expect(analyzeVehicle('user-1', 'vehicle-1'))
      .rejects.toMatchObject({ statusCode: 503 });
  });

  test('menolak kendaraan yang bukan milik pengguna', async () => {
    Vehicle.findOne.mockResolvedValue(null);

    await expect(analyzeVehicle('user-1', 'vehicle-1'))
      .rejects.toMatchObject({ statusCode: 404 });
  });

  test('menolak kendaraan tanpa foto', async () => {
    Vehicle.findOne.mockResolvedValue({
      images: [],
    });

    await expect(analyzeVehicle('user-1', 'vehicle-1'))
      .rejects.toMatchObject({ statusCode: 400 });
  });

  test('berhasil menganalisis kendaraan dan mengembalikan referensi harga', async () => {
    Vehicle.findOne.mockResolvedValue({
      id: 'vehicle-1',
      userId: 'user-1',
      vehicleType: 'car',
      brand: 'Toyota',
      model: 'Avanza',
      year: 2022,
      variant: 'Veloz',
      mileage: 25000,
      condition: 'Baik',
      defects: null,
      damages: null,
      modifications: null,
      images: [{ imageUrl: 'https://example.com/car.jpg' }],
    });

    Vehicle.findAll.mockResolvedValue([
      { price: '180000000' },
      { price: '190000000' },
      { price: '200000000' },
    ]);

    generateContent.mockResolvedValue({
      text: JSON.stringify({
        identification: {
          brand: 'Toyota',
          model: 'Avanza',
          vehicleType: 'car',
          year: '2022',
          variant: 'Veloz',
        },
        visualCondition: 'Baik',
        visibleIssues: [],
        positiveObservations: [],
        confidence: 'high',
        correctionsNeeded: [],
        limitations: [],
      }),
    });

    const result = await analyzeVehicle('user-1', 'vehicle-1');

    expect(result.analysis.identification.brand).toBe('Toyota');
    expect(result.canEstimatePrice).toBe(true);
    expect(result.marketReference.comparableCount).toBe(3);
    expect(result.requiresUserReview).toBe(true);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});