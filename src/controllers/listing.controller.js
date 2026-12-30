'use strict';

const listingService = require('../services/listing.service');

const createListing = async (req, res, next) => {
  try {
    const listing = await listingService.createListing(req.user.id, req.body);

    res.status(201).json({
      message: 'Listing kendaraan berhasil dibuat',
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

const getListings = async (req, res, next) => {
  try {
    const result = await listingService.getListings(req.user.id, req.query);

    res.status(200).json({
      success: true,
      message: 'Daftar listing berhasil diambil',
      data: result.listings,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getListingById = async (req, res, next) => {
  try {
    const listing = await listingService.getListingById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      message: 'Detail listing berhasil diambil',
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

const updateListing = async (req, res, next) => {
  try {
    const listing = await listingService.updateListing(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      message: 'Listing berhasil diperbarui',
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

const updateListingStatus = async (req, res, next) => {
  try {
    const listing = await listingService.updateListingStatus(
      req.user.id,
      req.params.id,
      req.body.listingStatus
    );

    res.status(200).json({
      message: 'Status listing berhasil diperbarui',
      data: listing,
    });
  } catch (error) {
    next(error);
  }
};

const deleteListing = async (req, res, next) => {
  try {
    await listingService.deleteListing(req.user.id, req.params.id);

    res.status(200).json({
      message: 'Listing berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createListing,
  getListings,
  getListingById,
  updateListing,
  updateListingStatus,
  deleteListing,
};