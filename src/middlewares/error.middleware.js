'use strict';

const multer = require('multer');

const errorHandler = (err, req, res, next) => {
  // Handle Multer upload errors cleanly with 400
  if (err instanceof multer.MulterError) {
    let message = 'Gagal mengunggah file';
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Ukuran file melebihi batas maksimal 5MB';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Jumlah file melebihi batas maksimal';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Field file tidak sesuai';
    }

    return res.status(400).json({
      success: false,
      message,
    });
  }

  // Handle invalid UUID errors from PostgreSQL/Sequelize
  if (
    err.name === 'SequelizeDatabaseError' &&
    err.parent &&
    err.parent.code === '22P02'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Format identifier tidak valid',
    });
  }

  // Handle malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Format JSON tidak valid',
    });
  }

  const statusCode = err.statusCode || 500;

  if (statusCode === 500) {
    console.error(err);
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500
      ? 'Terjadi kesalahan pada server'
      : err.message,
  });
};

module.exports = errorHandler;