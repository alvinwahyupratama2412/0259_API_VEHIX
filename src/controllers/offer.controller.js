'use strict';

const offerService = require('../services/offer.service');

const createOffer = async (req, res, next) => {
  try {
    const offer = await offerService.createOffer(req.user.id, req.body);

    res.status(201).json({
      success: true,
      message: 'Penawaran DealHarga berhasil dibuat',
      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

const getOffers = async (req, res, next) => {
  try {
    const result = await offerService.getOffers(req.user.id, req.query);

    res.status(200).json({
      success: true,
      message: 'Daftar penawaran DealHarga berhasil diambil',
      data: result.offers,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getOfferById = async (req, res, next) => {
  try {
    const offer = await offerService.getOfferById(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: 'Detail penawaran DealHarga berhasil diambil',
      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

const getOfferHistory = async (req, res, next) => {
  try {
    const history = await offerService.getOfferHistory(req.user.id, req.params.id);

    res.status(200).json({
      success: true,
      message: 'Riwayat penawaran DealHarga berhasil diambil',
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

const updateOffer = async (req, res, next) => {
  try {
    const offer = await offerService.updateOffer(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Penawaran DealHarga berhasil diperbarui',
      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

const cancelOffer = async (req, res, next) => {
  try {
    const offer = await offerService.cancelOffer(
      req.user.id,
      req.params.id,
      req.body?.notes
    );

    res.status(200).json({
      success: true,
      message: 'Penawaran DealHarga berhasil dibatalkan',
      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

const acceptOffer = async (req, res, next) => {
  try {
    const offer = await offerService.acceptOffer(
      req.user.id,
      req.params.id,
      req.body?.notes
    );

    res.status(200).json({
      success: true,
      message: 'Penawaran DealHarga berhasil diterima',
      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

const rejectOffer = async (req, res, next) => {
  try {
    const offer = await offerService.rejectOffer(
      req.user.id,
      req.params.id,
      req.body?.notes
    );

    res.status(200).json({
      success: true,
      message: 'Penawaran DealHarga berhasil ditolak',
      data: offer,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOffer,
  getOffers,
  getOfferById,
  getOfferHistory,
  updateOffer,
  cancelOffer,
  acceptOffer,
  rejectOffer,
};
