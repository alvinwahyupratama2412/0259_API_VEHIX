'use strict';

const marketplaceService = require('../services/marketplace.service');

const getListings = async (req, res, next) => {
  try {
    const result = await marketplaceService.getMarketplaceListings(
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Daftar Marketplace berhasil diambil',
      data: result.listings,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getListingById = async (req, res, next) => {
  try {
    const listing = await marketplaceService.getMarketplaceListingById(
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Detail kendaraan berhasil diambil',
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getListings,
  getListingById,
};