'use strict';

const { Op } = require('sequelize');
const { Address, sequelize } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const ALLOWED_ADDRESS_FIELDS = [
  'label',
  'recipientName',
  'phone',
  'province',
  'city',
  'district',
  'postalCode',
  'fullAddress',
  'latitude',
  'longitude',
  'isDefault',
];

const pickAllowedFields = (data = {}) => {
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => ALLOWED_ADDRESS_FIELDS.includes(key))
  );
};

const createAddress = async (userId, data) => {
  const safeData = pickAllowedFields(data);

  return sequelize.transaction(async (transaction) => {
    const existingCount = await Address.count({
      where: { userId },
      transaction,
    });

    const shouldBeDefault = Boolean(safeData.isDefault) || existingCount === 0;

    if (shouldBeDefault) {
      await Address.update(
        { isDefault: false },
        { where: { userId }, transaction }
      );
    }

    return Address.create(
      {
        ...safeData,
        userId,
        isDefault: shouldBeDefault,
      },
      { transaction }
    );
  });
};

const getAddresses = async (userId, filters = {}) => {
  const { page, limit, offset } = parsePagination(filters, 20, 50);
  const where = { userId };

  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    where[Op.or] = [
      { label: { [Op.iLike]: term } },
      { recipientName: { [Op.iLike]: term } },
      { province: { [Op.iLike]: term } },
      { city: { [Op.iLike]: term } },
      { district: { [Op.iLike]: term } },
      { fullAddress: { [Op.iLike]: term } },
    ];
  }

  const result = await Address.findAndCountAll({
    where,
    limit,
    offset,
    order: [
      ['isDefault', 'DESC'],
      ['createdAt', 'DESC'],
    ],
  });

  return {
    addresses: result.rows,
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getAddressById = async (userId, id) => {
  const address = await Address.findOne({
    where: { id, userId },
  });

  if (!address) {
    const error = new Error('Alamat tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return address;
};

const updateAddress = async (userId, id, data) => {
  const safeData = pickAllowedFields(data);

  return sequelize.transaction(async (transaction) => {
    const address = await Address.findOne({
      where: { id, userId },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!address) {
      const error = new Error('Alamat tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (safeData.isDefault === true) {
      await Address.update(
        { isDefault: false },
        { where: { userId }, transaction }
      );
    }

    await address.update(safeData, { transaction });

    // Ensure if user turned off default on their only default address, check consistency
    if (safeData.isDefault === false) {
      const remainingDefault = await Address.count({
        where: { userId, isDefault: true },
        transaction,
      });
      if (remainingDefault === 0) {
        const nextAddress = await Address.findOne({
          where: { userId },
          order: [['updatedAt', 'DESC']],
          transaction,
        });
        if (nextAddress) {
          await nextAddress.update({ isDefault: true }, { transaction });
        }
      }
    }

    return address.reload({ transaction });
  });
};

const setDefaultAddress = async (userId, id) => {
  return sequelize.transaction(async (transaction) => {
    const address = await Address.findOne({
      where: { id, userId },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!address) {
      const error = new Error('Alamat tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    await Address.update(
      { isDefault: false },
      { where: { userId }, transaction }
    );

    await address.update({ isDefault: true }, { transaction });

    return address;
  });
};

const deleteAddress = async (userId, id) => {
  return sequelize.transaction(async (transaction) => {
    const address = await Address.findOne({
      where: { id, userId },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!address) {
      const error = new Error('Alamat tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const wasDefault = address.isDefault;
    await address.destroy({ transaction });

    // Safe deterministic behavior: promote most recent remaining address as default
    let promotedDefaultId = null;
    if (wasDefault) {
      const nextAddress = await Address.findOne({
        where: { userId },
        order: [['createdAt', 'DESC']],
        transaction,
      });
      if (nextAddress) {
        await nextAddress.update({ isDefault: true }, { transaction });
        promotedDefaultId = nextAddress.id;
      }
    }

    return {
      message: 'Alamat berhasil dihapus',
      promotedDefaultId,
    };
  });
};

module.exports = {
  createAddress,
  getAddresses,
  getAddressById,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
};
