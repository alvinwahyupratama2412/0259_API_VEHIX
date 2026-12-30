'use strict';

const estimationService = require('../services/vehicle-estimation.service');

const createEstimation = async (req, res, next) => {
  try {
    const estimation = await estimationService.createEstimation(
      req.user.id,
      req.body.vehicleId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: 'Riwayat estimasi berhasil disimpan',
      data: estimation,
    });
  } catch (error) {
    next(error);
  }
};

const getEstimations = async (req, res, next) => {
  try {
    const result = await estimationService.getEstimations(
      req.user.id,
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Riwayat estimasi berhasil diambil',
      data: result.estimations,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getEstimationById = async (req, res, next) => {
  try {
    const estimation = await estimationService.getEstimationById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Detail estimasi berhasil diambil',
      data: estimation,
    });
  } catch (error) {
    next(error);
  }
};

const updateEstimation = async (req, res, next) => {
  try {
    const estimation = await estimationService.updateEstimation(
      req.user.id,
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: 'Riwayat estimasi berhasil diperbarui',
      data: estimation,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEstimation = async (req, res, next) => {
  try {
    const result = await estimationService.deleteEstimation(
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
  createEstimation,
  getEstimations,
  getEstimationById,
  updateEstimation,
  deleteEstimation,
};
