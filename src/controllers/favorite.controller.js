'use strict';

const favoriteService = require('../services/favorite.service');

const addFavorite = async (req, res, next) => {
  try {
    const favorite = await favoriteService.addFavorite(
      req.user.id,
      req.body.vehicleId
    );

    res.status(201).json({
      success: true,
      message: 'Kendaraan berhasil ditambahkan ke favorit',
      data: favorite,
    });
  } catch (error) {
    next(error);
  }
};

const getFavorites = async (req, res, next) => {
  try {
    const result = await favoriteService.getFavorites(req.user.id, req.query);

    res.status(200).json({
      success: true,
      message: 'Daftar favorit berhasil diambil',
      data: result.favorites,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const removeFavorite = async (req, res, next) => {
  try {
    const result = await favoriteService.removeFavorite(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
};
