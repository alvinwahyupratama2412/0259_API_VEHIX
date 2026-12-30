'use strict';

const { body, param } = require('express-validator');

const validateEstimationId = [
  param('id').isUUID().withMessage('ID estimasi tidak valid'),
];

const validateCreateEstimation = [
  body('vehicleId')
    .notEmpty().withMessage('vehicleId wajib diisi')
    .isUUID().withMessage('vehicleId tidak valid'),
  body('estimatedMinPrice')
    .notEmpty().withMessage('estimatedMinPrice wajib diisi')
    .isFloat({ gt: 0 }).withMessage('estimatedMinPrice harus lebih dari 0'),
  body('estimatedMaxPrice')
    .notEmpty().withMessage('estimatedMaxPrice wajib diisi')
    .isFloat({ gt: 0 }).withMessage('estimatedMaxPrice harus lebih dari 0'),
  body('analysisResult')
    .optional({ nullable: true })
    .custom((val) => val === null || (typeof val === 'object' && !Array.isArray(val)))
    .withMessage('analysisResult harus berupa objek JSON'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 2000 }).withMessage('notes maksimal 2000 karakter'),
  body('draftId')
    .optional({ nullable: true })
    .isUUID().withMessage('draftId tidak valid'),
];

const validateUpdateEstimation = [
  param('id').isUUID().withMessage('ID estimasi tidak valid'),
  body('estimatedMinPrice')
    .optional()
    .isFloat({ gt: 0 }).withMessage('estimatedMinPrice harus lebih dari 0'),
  body('estimatedMaxPrice')
    .optional()
    .isFloat({ gt: 0 }).withMessage('estimatedMaxPrice harus lebih dari 0'),
  body('analysisResult')
    .optional({ nullable: true })
    .custom((val) => val === null || (typeof val === 'object' && !Array.isArray(val)))
    .withMessage('analysisResult harus berupa objek JSON'),
  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('notes harus berupa teks')
    .isLength({ max: 2000 }).withMessage('notes maksimal 2000 karakter'),
];

module.exports = {
  validateEstimationId,
  validateCreateEstimation,
  validateUpdateEstimation,
};
