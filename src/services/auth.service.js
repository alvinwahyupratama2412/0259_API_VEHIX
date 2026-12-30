'use strict';

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const {
  User,
  UserProfile,
  RefreshToken,
  sequelize,
} = require('../models');

const SALT_ROUNDS = 12;

const register = async ({ name, email, password, phone }) => {
  try {
    return await sequelize.transaction(async (transaction) => {
      // Normalisasi email agar konsisten
      const normalizedEmail = email.trim().toLowerCase();

      // Periksa apakah email sudah digunakan
      const existingUser = await User.findOne({
        where: { email: normalizedEmail },
        transaction,
      });

      if (existingUser) {
        const error = new Error('Email sudah terdaftar');
        error.statusCode = 409;
        throw error;
      }

      // Hash password sebelum disimpan
      const hashedPassword = await bcrypt.hash(
        password,
        SALT_ROUNDS
      );

      // Buat akun pengguna
      const user = await User.create(
        {
          name: name.trim(),
          email: normalizedEmail,
          password: hashedPassword,
          phone: phone || null,
        },
        { transaction }
      );

      // Buat profil awal pengguna
      await UserProfile.create(
        {
          userId: user.id,
        },
        { transaction }
      );

      // Kembalikan data aman tanpa password
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      };
    });
  } catch (error) {
    // Tangani kemungkinan email duplikat
    if (error.name === 'SequelizeUniqueConstraintError') {
      const duplicateError = new Error('Email sudah terdaftar');
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};


const login = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    where: { email: normalizedEmail },
  });

  if (!user) {
    const error = new Error('Email atau password salah');
    error.statusCode = 401;
    throw error;
  }

  // Bandingkan password dengan hash di database
  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    const error = new Error('Email atau password salah');
    error.statusCode = 401;
    throw error;
  }

  // Buat access token
  const accessToken = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRES || '15m' }
  );

  // Buat refresh token (sertakan jti agar token unik walau dibuat pada detik yang sama)
  const refreshToken = jwt.sign(
    { id: user.id, email: user.email, jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRES || '7d' }
  );

  const decodedToken = jwt.decode(refreshToken);

    const tokenHash = crypto
    .createHash('sha256')
    .update(refreshToken)
    .digest('hex');

    await RefreshToken.create({
    token: tokenHash,
    userId: user.id,
    expiresAt: new Date(decodedToken.exp * 1000),
    });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
    },
    accessToken,
    refreshToken,
  };
};

const refresh = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    const error = new Error('Refresh token diperlukan');
    error.statusCode = 401;
    throw error;
  }

  let decoded;

  try {
    decoded = jwt.verify(
      rawRefreshToken,
      process.env.JWT_REFRESH_SECRET
    );
  } catch {
    const error = new Error('Refresh token tidak valid atau kedaluwarsa');
    error.statusCode = 401;
    throw error;
  }

  const tokenHash = crypto
    .createHash('sha256')
    .update(rawRefreshToken)
    .digest('hex');

  return sequelize.transaction(async (transaction) => {
    const storedToken = await RefreshToken.findOne({
      where: {
        token: tokenHash,
        userId: decoded.id,
      },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!storedToken || new Date(storedToken.expiresAt) <= new Date()) {
      const error = new Error('Refresh token sudah tidak berlaku');
      error.statusCode = 401;
      throw error;
    }

    const user = await User.findByPk(decoded.id, { transaction });

    if (!user) {
      const error = new Error('Pengguna tidak ditemukan');
      error.statusCode = 401;
      throw error;
    }

    const accessToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: process.env.ACCESS_TOKEN_EXPIRES || '15m' }
    );

    const newRefreshToken = jwt.sign(
      { id: user.id, email: user.email, jti: crypto.randomUUID() },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRES || '7d' }
    );

    const newDecoded = jwt.decode(newRefreshToken);

    const newTokenHash = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');

    await storedToken.destroy({ transaction });

    await RefreshToken.create({
      token: newTokenHash,
      userId: user.id,
      expiresAt: new Date(newDecoded.exp * 1000),
    }, { transaction });

    return { accessToken, refreshToken: newRefreshToken };
  });
};

const logout = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    const error = new Error('Refresh token diperlukan');
    error.statusCode = 400;
    throw error;
  }

  const tokenHash = crypto
    .createHash('sha256')
    .update(rawRefreshToken)
    .digest('hex');

  await RefreshToken.destroy({
    where: { token: tokenHash },
  });

  return true;
};


const getMe = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'name', 'email', 'phone', 'createdAt'],
  });

  if (!user) {
    const error = new Error('Pengguna tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return user;
};


module.exports = {
    register,
    login,
    getMe,
    refresh,
    logout,
};
