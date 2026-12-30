const { Vehicle, VehicleImage } = require('../models');
const cloudinary = require('../config/cloudinary');

const uploadVehicleImage = async (userId, vehicleId, file) => {
  const vehicle = await Vehicle.findOne({
    where: { id: vehicleId, userId },
  });

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'vehix/vehicles' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );

    stream.end(file.buffer);
  });

  try {
    return await VehicleImage.create({
      vehicleId,
      imageUrl: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    await cloudinary.uploader.destroy(result.public_id);
    throw error;
  }
};

const getVehicleImages = async (userId, vehicleId) => {
  const vehicle = await Vehicle.findOne({
    where: { id: vehicleId, userId },
  });

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return VehicleImage.findAll({
    where: { vehicleId },
    order: [['createdAt', 'DESC']],
  });
};

const deleteVehicleImage = async (userId, imageId) => {
  const image = await VehicleImage.findOne({
    where: { id: imageId },
    include: [{
      model: Vehicle,
      as: 'vehicle',
      where: { userId },
    }],
  });

  if (!image) {
    const error = new Error('Foto kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (image.publicId) {
    await cloudinary.uploader.destroy(image.publicId);
  }

  await image.destroy();
};

module.exports = {
  uploadVehicleImage,
  getVehicleImages,
  deleteVehicleImage,
};