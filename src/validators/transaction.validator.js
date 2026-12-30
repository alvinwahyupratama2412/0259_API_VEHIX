'use strict';

const { body, param } = require('express-validator');

const validateTransactionId = [
  param('id').isUUID().withMessage('ID transaksi tidak valid'),
];

const validateCodEligibility = [
  body('vehicleId')
    .optional({ nullable: true })
    .isUUID().withMessage('vehicleId tidak valid'),
  body('offerId')
    .optional({ nullable: true })
    .isUUID().withMessage('offerId tidak valid'),
  body('buyerAddressId')
    .optional({ nullable: true })
    .isUUID().withMessage('buyerAddressId tidak valid'),
  body('buyerLatitude')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 }).withMessage('buyerLatitude tidak valid'),
  body('buyerLongitude')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 }).withMessage('buyerLongitude tidak valid'),
  body().custom((value) => {
    if (!value.vehicleId && !value.offerId) {
      throw new Error('vehicleId atau offerId wajib diisi');
    }
    return true;
  }),
];

const validateCheckout = [
  body('offerId')
    .notEmpty().withMessage('offerId wajib diisi')
    .isUUID().withMessage('offerId tidak valid'),
  body('shippingAddressId')
    .optional({ nullable: true })
    .isUUID().withMessage('shippingAddressId tidak valid'),
  body('buyerAddressId')
    .optional({ nullable: true })
    .isUUID().withMessage('buyerAddressId tidak valid'),
  body('buyerLatitude')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 }).withMessage('buyerLatitude tidak valid'),
  body('buyerLongitude')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 }).withMessage('buyerLongitude tidak valid'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 1000 }).withMessage('notes maksimal 1000 karakter'),
  body('idempotencyKey')
    .optional({ nullable: true })
    .isString().trim()
    .isLength({ min: 8, max: 100 }).withMessage('idempotencyKey harus 8-100 karakter'),
];

const validateSimulatePayment = [
  param('id').isUUID().withMessage('ID transaksi tidak valid'),
  body('simulateOutcome')
    .optional()
    .isIn(['success', 'failure']).withMessage('simulateOutcome harus success atau failure'),
  body('method')
    .optional()
    .isString().trim()
    .isLength({ min: 2, max: 40 }),
];

const validateUpdateTransactionStatus = [
  param('id').isUUID().withMessage('ID transaksi tidak valid'),
  body('status')
    .notEmpty().withMessage('status wajib diisi')
    .isIn(['completed', 'cancelled']).withMessage('Status target harus completed atau cancelled'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 1000 }).withMessage('notes maksimal 1000 karakter'),
];

module.exports = {
  validateTransactionId,
  validateCodEligibility,
  validateCheckout,
  validateSimulatePayment,
  validateUpdateTransactionStatus,
};
