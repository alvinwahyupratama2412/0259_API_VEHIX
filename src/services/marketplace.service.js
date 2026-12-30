'use strict';

const { Op } = require('sequelize');
const { Vehicle, VehicleImage, User, UserProfile } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const formatMarketplaceListing = (vehicle) => {
  const plain = vehicle.toJSON ? vehicle.toJSON() : vehicle;
  const owner = plain.owner
    ? {
        id: plain.owner.id,
        name: plain.owner.name,
        city: plain.owner.profile?.city || null,
        avatarUrl: plain.owner.profile?.avatarUrl || null,
      }
    : null;

  return {
    id: plain.id,
    userId: plain.userId,
    vehicleType: plain.vehicleType,
    brand: plain.brand,
    model: plain.model,
    year: plain.year,
    variant: plain.variant,
    mileage: plain.mileage,
    condition: plain.condition,
    defects: plain.defects,
    damages: plain.damages,
    modifications: plain.modifications,
    price: plain.price,
    description: plain.description,
    location: plain.location,
    latitude: plain.latitude,
    longitude: plain.longitude,
    listingStatus: plain.listingStatus,
    availabilityStatus: plain.listingStatus === 'active' ? 'available' : plain.listingStatus,
    isAvailable: plain.listingStatus === 'active',
    images: plain.images || [],
    seller: owner,
    chatAction: {
      sellerId: plain.userId,
      vehicleId: plain.id,
      endpoint: '/api/conversations',
      method: 'POST',
    },
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

const getMarketplaceListings = async (filters = {}) => {
  const { page, limit, offset } = parsePagination(filters, 10, 50);

  const where = {
    listingStatus: 'active',
  };

  if (filters.search && filters.search.trim()) {
    const search = filters.search.trim();

    where[Op.or] = [
      { brand: { [Op.iLike]: `%${search}%` } },
      { model: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
      { variant: { [Op.iLike]: `%${search}%` } },
      { location: { [Op.iLike]: `%${search}%` } },
    ];
  }

  if (filters.vehicleType) {
    if (!['car', 'motorcycle'].includes(filters.vehicleType)) {
      const error = new Error('Tipe kendaraan tidak valid');
      error.statusCode = 400;
      throw error;
    }

    where.vehicleType = filters.vehicleType;
  }

  if (filters.brand) {
    where.brand = { [Op.iLike]: `%${filters.brand.trim()}%` };
  }

  if (filters.model) {
    where.model = { [Op.iLike]: `%${filters.model.trim()}%` };
  }

  if (filters.location) {
    where.location = { [Op.iLike]: `%${filters.location.trim()}%` };
  }

  const minPrice = filters.minPrice !== undefined
    ? Number(filters.minPrice)
    : undefined;
  const maxPrice = filters.maxPrice !== undefined
    ? Number(filters.maxPrice)
    : undefined;

  if (
    (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
    (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
    (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
  ) {
    const error = new Error('Rentang harga tidak valid');
    error.statusCode = 400;
    throw error;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};

    if (minPrice !== undefined) where.price[Op.gte] = minPrice;
    if (maxPrice !== undefined) where.price[Op.lte] = maxPrice;
  }

  const minYear = filters.minYear !== undefined
    ? Number(filters.minYear)
    : undefined;
  const maxYear = filters.maxYear !== undefined
    ? Number(filters.maxYear)
    : undefined;

  if (
    (minYear !== undefined && (!Number.isInteger(minYear) || minYear < 1900)) ||
    (maxYear !== undefined && (!Number.isInteger(maxYear) || maxYear > 2100)) ||
    (minYear !== undefined && maxYear !== undefined && minYear > maxYear)
  ) {
    const error = new Error('Rentang tahun tidak valid');
    error.statusCode = 400;
    throw error;
  }

  if (minYear !== undefined || maxYear !== undefined) {
    where.year = {};

    if (minYear !== undefined) where.year[Op.gte] = minYear;
    if (maxYear !== undefined) where.year[Op.lte] = maxYear;
  }

  const allowedSortFields = ['createdAt', 'price', 'year'];
  const sortBy = filters.sortBy || 'createdAt';
  const sortOrder = (filters.sortOrder || 'DESC').toUpperCase();

  if (!allowedSortFields.includes(sortBy)) {
    const error = new Error('Kolom pengurutan tidak valid');
    error.statusCode = 400;
    throw error;
  }

  if (!['ASC', 'DESC'].includes(sortOrder)) {
    const error = new Error('Urutan pengurutan tidak valid');
    error.statusCode = 400;
    throw error;
  }

  const result = await Vehicle.findAndCountAll({
    where,
    include: [
      {
        model: VehicleImage,
        as: 'images',
        required: false,
      },
      {
        model: User,
        as: 'owner',
        attributes: ['id', 'name'],
        include: [
          {
            model: UserProfile,
            as: 'profile',
            attributes: ['city', 'avatarUrl'],
            required: false,
          },
        ],
      },
    ],
    distinct: true,
    limit,
    offset,
    order: [[sortBy, sortOrder]],
  });

  return {
    listings: result.rows.map(formatMarketplaceListing),
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getMarketplaceListingById = async (id) => {
  const listing = await Vehicle.findOne({
    where: {
      id,
      listingStatus: 'active',
    },
    include: [
      {
        model: VehicleImage,
        as: 'images',
        required: false,
      },
      {
        model: User,
        as: 'owner',
        attributes: ['id', 'name'],
        include: [
          {
            model: UserProfile,
            as: 'profile',
            attributes: ['city', 'avatarUrl'],
            required: false,
          },
        ],
      },
    ],
  });

  if (!listing) {
    const error = new Error('Kendaraan tidak ditemukan atau tidak tersedia');
    error.statusCode = 404;
    throw error;
  }

  return formatMarketplaceListing(listing);
};

module.exports = {
  getMarketplaceListings,
  getMarketplaceListingById,
};
