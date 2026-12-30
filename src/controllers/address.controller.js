'use strict';

const addressService = require('../services/address.service');

const createAddress = async (req, res, next) => {
  try {
    const address = await addressService.createAddress(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Alamat berhasil ditambahkan',
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

const getAddresses = async (req, res, next) => {
  try {
    const result = await addressService.getAddresses(req.user.id, req.query);

    res.status(200).json({
      success: true,
      message: 'Daftar alamat berhasil diambil',
      data: result.addresses,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getAddressById = async (req, res, next) => {
  try {
    const address = await addressService.getAddressById(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: 'Detail alamat berhasil diambil',
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

const updateAddress = async (req, res, next) => {
  try {
    const address = await addressService.updateAddress(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Alamat berhasil diperbarui',
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

const setDefaultAddress = async (req, res, next) => {
  try {
    const address = await addressService.setDefaultAddress(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Alamat utama berhasil ditetapkan',
      data: address,
    });
  } catch (error) {
    next(error);
  }
};

const deleteAddress = async (req, res, next) => {
  try {
    const result = await addressService.deleteAddress(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: result.message,
      promotedDefaultId: result.promotedDefaultId,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAddress,
  getAddresses,
  getAddressById,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
};
