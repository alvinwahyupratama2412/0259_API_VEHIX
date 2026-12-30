const vehicleService = require('../services/vehicle.service');

const createVehicle = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.createVehicle(req.user.id, req.body);

    res.status(201).json({
      message: 'Kendaraan berhasil ditambahkan',
      data: vehicle,
    });
  } catch (error) {
    next(error);
  }
};

const getVehicles = async (req, res, next) => {
  try {
    const vehicles = await vehicleService.getVehicles(req.user.id);

    res.status(200).json({
      message: 'Daftar kendaraan berhasil diambil',
      data: vehicles,
    });
  } catch (error) {
    next(error);
  }
};

const getVehicleById = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.getVehicleById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      message: 'Detail kendaraan berhasil diambil',
      data: vehicle,
    });
  } catch (error) {
    next(error);
  }
};

const updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await vehicleService.updateVehicle(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      message: 'Kendaraan berhasil diperbarui',
      data: vehicle,
    });
  } catch (error) {
    next(error);
  }
};

const deleteVehicle = async (req, res, next) => {
  try {
    await vehicleService.deleteVehicle(req.user.id, req.params.id);

    res.status(200).json({
      message: 'Kendaraan berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
};