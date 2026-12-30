'use strict';

const { body, param } = require('express-validator');

const validateVehicleId = [
  param('id').isUUID().withMessage('ID kendaraan tidak valid'),
];

const validateCreateVehicle = [
  body('vehicleType')
    .notEmpty().withMessage('Tipe kendaraan wajib diisi')
    .isIn(['car', 'motorcycle']).withMessage('Tipe kendaraan tidak valid'),
  body('brand').trim().notEmpty().withMessage('Merek wajib diisi').isLength({ max: 100 }),
  body('model').trim().notEmpty().withMessage('Model wajib diisi').isLength({ max: 100 }),
  body('year').optional({ nullable: true }).isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('Tahun kendaraan tidak valid'),
  body('variant').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('mileage').optional({ nullable: true }).isInt({ min: 0 })
    .withMessage('Kilometer tidak boleh negatif'),
  body('condition').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('defects').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('damages').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('modifications').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 })
    .withMessage('Latitude tidak valid'),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 })
    .withMessage('Longitude tidak valid'),
];

const validateUpdateVehicle = [
  param('id').isUUID().withMessage('ID kendaraan tidak valid'),
  body('vehicleType').optional().isIn(['car', 'motorcycle']),
  body('brand').optional().trim().notEmpty().isLength({ max: 100 }),
  body('model').optional().trim().notEmpty().isLength({ max: 100 }),
  body('year').optional({ nullable: true }).isInt({ min: 1900, max: new Date().getFullYear() + 1 }),
  body('variant').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('mileage').optional({ nullable: true }).isInt({ min: 0 }),
  body('condition').optional({ nullable: true }).trim().isLength({ max: 100 }),
  body('defects').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('damages').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('modifications').optional({ nullable: true }).trim().isLength({ max: 2000 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
];

module.exports = {
  validateVehicleId,
  validateCreateVehicle,
  validateUpdateVehicle,
};
