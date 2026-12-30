
'use strict';

const { body, validationResult } = require('express-validator');

const validateUpdateProfile = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nama tidak boleh kosong')
    .isLength({ max: 100 })
    .withMessage('Nama maksimal 100 karakter'),

  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 8, max: 20 })
    .withMessage('Nomor telepon harus 8-20 karakter'),

  body('bio')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio maksimal 500 karakter'),

  body('city')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Nama kota maksimal 100 karakter'),

  body('avatarUrl')
    .optional({ checkFalsy: true, nullable: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Avatar harus berupa URL HTTP/HTTPS yang valid'),

  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: errors.array().map((error) => ({
          field: error.path,
          message: error.msg,
        })),
      });
    }

    next();
  },
];

module.exports = { validateUpdateProfile };
