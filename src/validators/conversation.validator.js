'use strict';

const { body, param } = require('express-validator');

const validateStartConversation = [
  body('vehicleId')
    .notEmpty().withMessage('vehicleId wajib diisi')
    .isUUID().withMessage('vehicleId tidak valid'),
];

const validateConversationId = [
  param('id').isUUID().withMessage('ID percakapan tidak valid'),
];

const validateSendMessage = [
  param('id').isUUID().withMessage('ID percakapan tidak valid'),
  body('content')
    .isString().withMessage('Pesan harus berupa teks')
    .trim()
    .notEmpty().withMessage('Isi pesan tidak boleh kosong')
    .isLength({ max: 2000 }).withMessage('Pesan maksimal 2000 karakter'),
];

module.exports = {
  validateStartConversation,
  validateConversationId,
  validateSendMessage,
};
