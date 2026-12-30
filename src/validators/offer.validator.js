'use strict';

const { body, param } = require('express-validator');

const validateOfferId = [
  param('id').isUUID().withMessage('ID penawaran tidak valid'),
];

const validateCreateOffer = [
  body('conversationId')
    .notEmpty().withMessage('conversationId wajib diisi')
    .isUUID().withMessage('conversationId tidak valid'),
  body('offeredPrice')
    .notEmpty().withMessage('offeredPrice wajib diisi')
    .isFloat({ gt: 0 }).withMessage('offeredPrice harus lebih dari 0'),
  body('purchaseMethod')
    .notEmpty().withMessage('purchaseMethod wajib diisi')
    .isIn(['online', 'cod']).withMessage('purchaseMethod harus online atau cod'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 1000 }).withMessage('notes maksimal 1000 karakter'),
];

const validateUpdateOffer = [
  param('id').isUUID().withMessage('ID penawaran tidak valid'),
  body('offeredPrice')
    .optional()
    .isFloat({ gt: 0 }).withMessage('offeredPrice harus lebih dari 0'),
  body('purchaseMethod')
    .optional()
    .isIn(['online', 'cod']).withMessage('purchaseMethod harus online atau cod'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 1000 }).withMessage('notes maksimal 1000 karakter'),
];

const validateRespondOffer = [
  param('id').isUUID().withMessage('ID penawaran tidak valid'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 1000 }).withMessage('notes maksimal 1000 karakter'),
];

module.exports = {
  validateOfferId,
  validateCreateOffer,
  validateUpdateOffer,
  validateRespondOffer,
};
