'use strict';

const { body, validationResult } = require('express-validator');

const validateRegister = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi'),

  body('email')
    .trim()
    .isEmail()
    .withMessage('Format email tidak valid'),

  body('password')
    .isLength({ min: 8 })
    .withMessage('Password minimal 8 karakter'),

  body('phone')
    .optional({ checkFalsy: true })
    .trim(),
];

const validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Format email tidak valid'),

  body('password')
    .notEmpty()
    .withMessage('Password wajib diisi'),
];

const validateRefreshToken = [
  body('refreshToken')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Refresh token wajib diisi'),
];

const checkValidation = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validasi input gagal',
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    });
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateRefreshToken,
  checkValidation,
};