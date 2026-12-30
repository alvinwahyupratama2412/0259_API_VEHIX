'use strict';

const { Op } = require('sequelize');
const { Vehicle, VehicleImage } = require('../models');
const cloudinary = require('../config/cloudinary');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const LISTING_STATUSES = ['active', 'inactive', 'sold'];

const ALLOWED_TRANSITIONS = {
  active: ['active', 'inactive', 'sold'],
  inactive: ['inactive', 'active', 'sold'],
  sold: ['sold'],
};

const ALLOWED_LISTING_FIELDS = [
  'vehicleType',
  'brand',
  'model',
  'year',
  'variant',
  'mileage',
  'condition',
  'defects',
  'damages',
  'modifications',
  'price',
  'description',
  'location',
  'latitude',
  'longitude',
];

const pickAllowedFields = (data) => {
  return Object.fromEntries(
    Object.entries(data).filter(([key]) =>
      ALLOWED_LISTING_FIELDS.includes(key)
    )
  );
};

const createListing = async (userId, data) => {
  const listingData = pickAllowedFields(data);

  return Vehicle.create({
    ...listingData,
    userId,
    listingStatus: 'active',
  });
};

const getListings = async (userId, filters = {}) => {
  const { page, limit, offset } = parsePagination(filters, 20, 50);
  const where = { userId };

  if (filters.status) {
    if (!LISTING_STATUSES.includes(filters.status)) {
      const error = new Error('Status listing tidak valid');
      error.statusCode = 400;
      throw error;
    }

    where.listingStatus = filters.status;
  }

  if (filters.search && filters.search.trim()) {
    const search = filters.search.trim();

    where[Op.or] = [
      { brand: { [Op.iLike]: `%${search}%` } },
      { model: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
      { location: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const result = await Vehicle.findAndCountAll({
    where,
    include: [{ model: VehicleImage, as: 'images' }],
    distinct: true,
    limit,
    offset,
    order: [['createdAt', 'DESC']],
  });

  return {
    listings: result.rows,
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getListingById = async (userId, id) => {
  const listing = await Vehicle.findOne({
    where: { id, userId },
    include: [{ model: VehicleImage, as: 'images' }],
  });

  if (!listing) {
    const error = new Error('Listing kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return listing;
};

const updateListing = async (userId, id, data) => {
  const listing = await getListingById(userId, id);
  const updateData = pickAllowedFields(data);

  await listing.update(updateData);

  return getListingById(userId, id);
};

const updateListingStatus = async (userId, id, status) => {
  if (!LISTING_STATUSES.includes(status)) {
    const error = new Error('Status listing tidak valid');
    error.statusCode = 400;
    throw error;
  }

  const listing = await getListingById(userId, id);

  const allowedNext = ALLOWED_TRANSITIONS[listing.listingStatus] || LISTING_STATUSES;
  if (!allowedNext.includes(status)) {
    const error = new Error(
      `Transisi status dari '${listing.listingStatus}' ke '${status}' tidak diizinkan`
    );
    error.statusCode = 409;
    throw error;
  }

  await listing.update({ listingStatus: status });

  return getListingById(userId, id);
};

const deleteListing = async (userId, id) => {
  const listing = await getListingById(userId, id);
  const publicIds = (listing.images || [])
    .map((img) => img.publicId)
    .filter(Boolean);

  await listing.destroy();

  // Best-effort cleanup of Cloudinary assets to avoid orphaned files
  if (publicIds.length > 0) {
    await Promise.allSettled(
      publicIds.map((publicId) => cloudinary.uploader.destroy(publicId))
    );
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
