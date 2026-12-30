'use strict';

const { body, param } = require('express-validator');

const validateSessionId = [
  param('id').isUUID().withMessage('ID sesi chatbot tidak valid'),
];

const validateCreateSession = [
  body('title')
    .optional({ nullable: true })
    .isString().withMessage('title harus berupa teks')
    .trim()
    .isLength({ min: 1, max: 150 }).withMessage('title maksimal 150 karakter'),
];

const validateSendChatbotMessage = [
  param('id').isUUID().withMessage('ID sesi chatbot tidak valid'),
  body('message')
    .isString().withMessage('Pesan harus berupa teks')
    .trim()
    .notEmpty().withMessage('Pesan tidak boleh kosong')
    .isLength({ max: 1500 }).withMessage('Pesan maksimal 1500 karakter'),
];

module.exports = {
  validateSessionId,
  validateCreateSession,
  validateSendChatbotMessage,
};
