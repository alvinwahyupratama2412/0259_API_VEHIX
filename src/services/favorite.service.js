'use strict';

const { Op } = require('sequelize');
const { Favorite, Vehicle, VehicleImage } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const addFavorite = async (userId, vehicleId) => {
  const vehicle = await Vehicle.findByPk(vehicleId);

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  const [favorite, created] = await Favorite.findOrCreate({
    where: { userId, vehicleId },
    defaults: { userId, vehicleId },
  });

  if (!created) {
    const error = new Error('Kendaraan sudah ada di favorit');
    error.statusCode = 409;
    throw error;
  }

  return favorite;
};

const getFavorites = async (userId, filters = {}) => {
  const { page, limit, offset } = parsePagination(filters, 20, 50);

  const where = { userId };

  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    where[Op.or] = [
      { '$vehicle.brand$': { [Op.iLike]: term } },
      { '$vehicle.model$': { [Op.iLike]: term } },
      { '$vehicle.variant$': { [Op.iLike]: term } },
      { '$vehicle.location$': { [Op.iLike]: term } },
    ];
  }

  const result = await Favorite.findAndCountAll({
    where,
    include: [
      {
        model: Vehicle,
        as: 'vehicle',
        required: Boolean(filters.search && filters.search.trim()),
        include: [
          {
            model: VehicleImage,
            as: 'images',
            required: false,
          },
        ],
      },
    ],
    distinct: true,
    subQuery: false,
    limit,
    offset,
    order: [['createdAt', 'DESC']],
  });

  return {
    favorites: result.rows,
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const removeFavorite = async (userId, favoriteId) => {
  const favorite = await Favorite.findOne({
    where: { id: favoriteId, userId },
  });

  if (!favorite) {
    const error = new Error('Favorit tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  await favorite.destroy();

  return { message: 'Favorit berhasil dihapus' };
};

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
};
