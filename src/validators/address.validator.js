'use strict';

const { body, param } = require('express-validator');

const validateAddressId = [
  param('id').isUUID().withMessage('ID alamat tidak valid'),
];

const validateCreateAddress = [
  body('label').trim().notEmpty().withMessage('Label alamat wajib diisi').isLength({ max: 100 }),
  body('recipientName').trim().notEmpty().withMessage('Nama penerima wajib diisi').isLength({ max: 100 }),
  body('phone').trim().notEmpty().withMessage('Nomor telepon wajib diisi').isLength({ min: 8, max: 20 }),
  body('province').trim().notEmpty().withMessage('Provinsi wajib diisi').isLength({ max: 100 }),
  body('city').trim().notEmpty().withMessage('Kota wajib diisi').isLength({ max: 100 }),
  body('district').trim().notEmpty().withMessage('Kecamatan wajib diisi').isLength({ max: 100 }),
  body('postalCode').trim().notEmpty().withMessage('Kode pos wajib diisi').isLength({ min: 4, max: 10 }),
  body('fullAddress').trim().notEmpty().withMessage('Alamat lengkap wajib diisi').isLength({ max: 1000 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }).withMessage('Latitude tidak valid'),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }).withMessage('Longitude tidak valid'),
  body('isDefault').optional().isBoolean().withMessage('isDefault harus boolean'),
];

const validateUpdateAddress = [
  param('id').isUUID().withMessage('ID alamat tidak valid'),
  body('label').optional().trim().notEmpty().isLength({ max: 100 }),
  body('recipientName').optional().trim().notEmpty().isLength({ max: 100 }),
  body('phone').optional().trim().isLength({ min: 8, max: 20 }),
  body('province').optional().trim().notEmpty().isLength({ max: 100 }),
  body('city').optional().trim().notEmpty().isLength({ max: 100 }),
  body('district').optional().trim().notEmpty().isLength({ max: 100 }),
  body('postalCode').optional().trim().isLength({ min: 4, max: 10 }),
  body('fullAddress').optional().trim().notEmpty().isLength({ max: 1000 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  body('isDefault').optional().isBoolean(),
];

module.exports = {
  validateAddressId,
  validateCreateAddress,
  validateUpdateAddress,
};
