
jest.mock('../src/config/cloudinary', () => ({
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
}));

const request = require('supertest');
const { Writable } = require('stream');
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

describe('Vehicle Images API', () => {
  let accessToken;
  let userId;
  let vehicleId;
  let imageId;

  beforeAll(async () => {
    const email = `vehicle-image-${Date.now()}@test.com`;

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Vehicle Image Tester',
        email,
        password: 'Password123!',
      });

    expect(registerResponse.statusCode).toBe(201);

    userId = registerResponse.body.data.id;

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email,
        password: 'Password123!',
      });

    expect(loginResponse.statusCode).toBe(200);

    accessToken = loginResponse.body.data.accessToken;

    const vehicle = await Vehicle.create({
      userId,
      vehicleType: 'car',
      brand: 'Toyota',
      model: 'Avanza',
      year: 2022,
      mileage: 20000,
      condition: 'good',
    });

    vehicleId = vehicle.id;
  }, 30000);

  afterAll(async () => {
    try {
      if (vehicleId) {
        await VehicleImage.destroy({
          where: { vehicleId },
        });

        await Vehicle.destroy({
          where: { id: vehicleId },
        });
      }

      if (userId) {
        await RefreshToken.destroy({
          where: { userId },
        });

        await UserProfile.destroy({
          where: { userId },
        });

        await User.destroy({
          where: { id: userId },
        });
      }
    } finally {
      await sequelize.close();
    }
  }, 30000);

  beforeEach(() => {
    jest.clearAllMocks();

    cloudinary.uploader.destroy.mockResolvedValue({
      result: 'ok',
    });
  });

  test('POST /api/vehicle-images/:vehicleId - upload gambar berhasil', async () => {
    cloudinary.uploader.upload_stream.mockImplementation(
      (options, callback) => {
        const stream = new Writable({
          write(chunk, encoding, callbackWrite) {
            callbackWrite();
          },
        });

        stream.on('finish', () => {
          callback(null, {
            secure_url: 'https://res.cloudinary.com/test/vehicle.png',
            public_id: 'vehix/vehicles/test-image',
          });
        });

        return stream;
      }
    );

    const response = await request(app)
      .post(`/api/vehicle-images/${vehicleId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('image', Buffer.from('fake-image-content'), {
        filename: 'vehicle.png',
        contentType: 'image/png',
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.data).toBeDefined();

    expect(response.body.data.imageUrl).toBe(
      'https://res.cloudinary.com/test/vehicle.png'
    );

    expect(response.body.data.publicId).toBe(
      'vehix/vehicles/test-image'
    );

    imageId = response.body.data.id;

    expect(imageId).toBeDefined();
    expect(cloudinary.uploader.upload_stream).toHaveBeenCalled();
  });

  test('GET /api/vehicle-images/:vehicleId - daftar gambar berhasil diambil', async () => {
    const response = await request(app)
      .get(`/api/vehicle-images/${vehicleId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.data).toBeDefined();
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

  test('DELETE /api/vehicle-images/:imageId - gambar berhasil dihapus', async () => {
    expect(imageId).toBeDefined();

    const response = await request(app)
      .delete(`/api/vehicle-images/${imageId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith(
      'vehix/vehicles/test-image'
    );

    const deletedImage = await VehicleImage.findByPk(imageId);

    expect(deletedImage).toBeNull();
  });

  test('GET /api/vehicle-images/:vehicleId - tanpa token ditolak', async () => {
    const response = await request(app)
      .get(`/api/vehicle-images/${vehicleId}`);

    expect(response.statusCode).toBe(401);
  });
});
