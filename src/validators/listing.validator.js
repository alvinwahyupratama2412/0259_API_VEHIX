'use strict';

const { body, param } = require('express-validator');

const validateCreateListing = [
  body('vehicleType')
    .trim()
    .notEmpty().withMessage('Tipe kendaraan wajib diisi')
    .isIn(['car', 'motorcycle']).withMessage('Tipe kendaraan tidak valid'),

  body('brand')
    .trim()
    .notEmpty().withMessage('Merek wajib diisi'),

  body('model')
    .trim()
    .notEmpty().withMessage('Model wajib diisi'),

  body('year')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
    .withMessage('Tahun kendaraan tidak valid'),

  body('variant').optional().trim(),

  body('mileage')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Kilometer tidak boleh negatif'),

  body('condition').optional().trim(),
  body('defects').optional().trim(),
  body('damages').optional().trim(),
  body('modifications').optional().trim(),

  body('price')
    .notEmpty().withMessage('Harga jual wajib diisi')
    .isFloat({ gt: 0 }).withMessage('Harga jual harus lebih dari 0'),

  body('description')
    .trim()
    .notEmpty().withMessage('Deskripsi kendaraan wajib diisi'),

  body('location')
    .trim()
    .notEmpty().withMessage('Lokasi kendaraan wajib diisi'),

  body('latitude')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 }).withMessage('Latitude tidak valid'),

  body('longitude')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 }).withMessage('Longitude tidak valid'),
];

const validateUpdateListing = [
  param('id').isUUID().withMessage('ID listing tidak valid'),

  body('vehicleType')
    .optional()
    .isIn(['car', 'motorcycle'])
    .withMessage('Tipe kendaraan tidak valid'),

  body('brand').optional().trim().notEmpty(),
  body('model').optional().trim().notEmpty(),

  body('year')
    .optional()
    .isInt({ min: 1900, max: new Date().getFullYear() + 1 }),

  body('variant').optional().trim(),

  body('mileage')
    .optional()
    .isInt({ min: 0 }),

  body('condition').optional().trim(),
  body('defects').optional().trim(),
  body('damages').optional().trim(),
  body('modifications').optional().trim(),

  body('price')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Harga jual harus lebih dari 0'),

  body('description').optional().trim().notEmpty(),
  body('location').optional().trim().notEmpty(),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
];

const validateListingId = [
  param('id').isUUID().withMessage('ID listing tidak valid'),
];

const validateListingStatus = [
  param('id').isUUID().withMessage('ID listing tidak valid'),

  body('listingStatus')
    .notEmpty()
    .withMessage('Status listing wajib diisi')
    .isIn(['active', 'inactive', 'sold'])
    .withMessage('Status listing tidak valid'),
];

module.exports = {
  validateCreateListing,
  validateUpdateListing,
  validateListingId,
  validateListingStatus,
};