'use strict';

const listingImageService = require('../services/listing-image.service');

const uploadImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      const error = new Error('Minimal satu foto wajib diunggah');
      error.statusCode = 400;
      throw error;
    }

    const images = await listingImageService.uploadListingImages(
      req.user.id,
      req.params.listingId,
      req.files
    );

    res.status(201).json({
      message: 'Foto listing berhasil diunggah',
      data: images,
    });
  } catch (error) {
    next(error);
  }
};

const getImages = async (req, res, next) => {
  try {
    const images = await listingImageService.getListingImages(
      req.user.id,
      req.params.listingId
    );

    res.status(200).json({
      message: 'Foto listing berhasil diambil',
      data: images,
    });
  } catch (error) {
    next(error);
  }
};

const deleteImage = async (req, res, next) => {
  try {
    await listingImageService.deleteListingImage(
      req.user.id,
      req.params.imageId
    );

    res.status(200).json({
      message: 'Foto listing berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadImages,
  getImages,
  deleteImage,
};