'use strict';

const { Vehicle } = require('../models');

const ALLOWED_VEHICLE_FIELDS = [
  'vehicleType',
  'brand',
  'model',
  'year',
  'variant',
  'mileage',
  'condition',
  'defects',
  'damages',
  'modifications',
  'latitude',
  'longitude',
];

const pickAllowedFields = (data = {}) => {
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => ALLOWED_VEHICLE_FIELDS.includes(key))
  );
};

const createVehicle = async (userId, data) => {
  const safeData = pickAllowedFields(data);

  return Vehicle.create({
    ...safeData,
    userId,
  });
};

const getVehicles = async (userId) => {
  return Vehicle.findAll({
    where: { userId },
    order: [['createdAt', 'DESC']],
  });
};

const getVehicleById = async (userId, id) => {
  const vehicle = await Vehicle.findOne({
    where: { id, userId },
  });

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return vehicle;
};

const updateVehicle = async (userId, id, data) => {
  const vehicle = await getVehicleById(userId, id);
  const safeData = pickAllowedFields(data);
  return vehicle.update(safeData);
};

const deleteVehicle = async (userId, id) => {
  const vehicle = await getVehicleById(userId, id);
  await vehicle.destroy();
};

module.exports = {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
};
