'use strict';

const { Vehicle, VehicleImage } = require('../models');
const cloudinary = require('../config/cloudinary');

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'vehix/listings' },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(file.buffer);
  });
};

const uploadListingImages = async (userId, listingId, files) => {
  const listing = await Vehicle.findOne({
    where: {
      id: listingId,
      userId,
      listingStatus: ['active', 'inactive', 'sold'],
    },
  });

  if (!listing) {
    const error = new Error('Listing kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (!files || files.length === 0) {
    const error = new Error('Minimal satu foto wajib diunggah');
    error.statusCode = 400;
    throw error;
  }

  const uploadedFiles = [];

  try {
    // Upload satu per satu agar hasil upload dapat dilacak untuk rollback.
    for (const file of files) {
      const result = await uploadToCloudinary(file);
      uploadedFiles.push(result);
    }

    const images = await VehicleImage.bulkCreate(
      uploadedFiles.map((result) => ({
        vehicleId: listingId,
        imageUrl: result.secure_url,
        publicId: result.public_id,
      }))
    );

    return images;
  } catch (error) {
    // Hapus seluruh file yang sudah berhasil diunggah jika proses gagal.
    await Promise.allSettled(
      uploadedFiles.map((file) =>
        cloudinary.uploader.destroy(file.public_id)
      )
    );

    throw error;
  }
};
const getListingImages = async (userId, listingId) => {
  const listing = await Vehicle.findOne({
    where: { id: listingId, userId },
  });

  if (!listing) {
    const error = new Error('Listing kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return VehicleImage.findAll({
    where: { vehicleId: listingId },
    order: [['createdAt', 'DESC']],
  });
};

const deleteListingImage = async (userId, imageId) => {
  const image = await VehicleImage.findOne({
    where: { id: imageId },
    include: [
      {
        model: Vehicle,
        as: 'vehicle',
        where: { userId },
      },
    ],
  });

  if (!image) {
    const error = new Error('Foto listing tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (image.publicId) {
    await cloudinary.uploader.destroy(image.publicId);
  }

  await image.destroy();
};

module.exports = {
  uploadListingImages,
  getListingImages,
  deleteListingImage,
};
