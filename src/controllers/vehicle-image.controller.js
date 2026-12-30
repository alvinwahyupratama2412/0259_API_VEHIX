const imageService = require('../services/vehicle-image.service');

const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error('File gambar wajib diunggah');
      error.statusCode = 400;
      throw error;
    }

    const image = await imageService.uploadVehicleImage(
      req.user.id,
      req.params.vehicleId,
      req.file
    );

    res.status(201).json({
      message: 'Foto kendaraan berhasil diunggah',
      data: image,
    });
  } catch (error) {
    next(error);
  }
};

const getImages = async (req, res, next) => {
  try {
    const images = await imageService.getVehicleImages(
      req.user.id,
      req.params.vehicleId
    );

    res.status(200).json({
      message: 'Foto kendaraan berhasil diambil',
      data: images,
    });
  } catch (error) {
    next(error);
  }
};

const deleteImage = async (req, res, next) => {
  try {
    await imageService.deleteVehicleImage(
      req.user.id,
      req.params.imageId
    );

    res.status(200).json({
      message: 'Foto kendaraan berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadImage,
  getImages,
  deleteImage,
};