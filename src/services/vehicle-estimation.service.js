'use strict';

const { Op } = require('sequelize');
const { Vehicle, VehicleImage, VehicleEstimation, AnalysisDraft } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const createEstimation = async (userId, vehicleId, payload) => {
  const vehicle = await Vehicle.findOne({
    where: { id: vehicleId, userId },
  });

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  const min = Number(payload.estimatedMinPrice);
  const max = Number(payload.estimatedMaxPrice);

  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min) {
    const error = new Error('Rentang harga tidak valid');
    error.statusCode = 400;
    throw error;
  }

  let source = 'client_submitted';
  let isUserEdited = false;
  let draftId = null;
  let finalAnalysisResult = payload.analysisResult || null;

  // Verify provenance if a server-side draftId is provided
  if (payload.draftId) {
    const draft = await AnalysisDraft.findOne({
      where: {
        id: payload.draftId,
        userId,
        vehicleId,
      },
    });

    if (!draft) {
      const error = new Error('Draft analisis tidak ditemukan atau bukan milik pengguna');
      error.statusCode = 404;
      throw error;
    }

    if (new Date(draft.expiresAt) <= new Date()) {
      const error = new Error('Draft analisis sudah kedaluwarsa, silakan analisis ulang');
      error.statusCode = 409;
      throw error;
    }

    draftId = draft.id;

    const draftAnalysisStr = JSON.stringify(draft.analysisResult);
    const submittedAnalysisStr = payload.analysisResult
      ? JSON.stringify(payload.analysisResult)
      : draftAnalysisStr;

    const priceMatchesDraft =
      draft.marketReference &&
      Number(draft.marketReference.estimatedMinPrice) === min &&
      Number(draft.marketReference.estimatedMaxPrice) === max;

    if (submittedAnalysisStr === draftAnalysisStr && priceMatchesDraft) {
      source = 'ai_verified';
      isUserEdited = false;
    } else {
      source = 'ai_user_corrected';
      isUserEdited = true;
    }

    finalAnalysisResult = payload.analysisResult || draft.analysisResult;

    await draft.update({ usedAt: new Date() });
  } else if (!payload.analysisResult) {
    source = 'user_manual';
  }

  const estimation = await VehicleEstimation.create({
    userId,
    vehicleId,
    estimatedMinPrice: min,
    estimatedMaxPrice: max,
    analysisResult: finalAnalysisResult,
    notes: payload.notes ?? null,
    source,
    isUserEdited,
    draftId,
  });

  return estimation;
};

const getEstimations = async (userId, filters = {}) => {
  const { page, limit, offset } = parsePagination(filters);

  const where = { userId };
  const vehicleWhere = {};

  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    where[Op.or] = [
      { notes: { [Op.iLike]: term } },
      { '$vehicle.brand$': { [Op.iLike]: term } },
      { '$vehicle.model$': { [Op.iLike]: term } },
      { '$vehicle.variant$': { [Op.iLike]: term } },
    ];
  }

  if (filters.vehicleId) {
    where.vehicleId = filters.vehicleId;
  }

  const result = await VehicleEstimation.findAndCountAll({
    where,
    include: [
      {
        model: Vehicle,
        as: 'vehicle',
        where: Object.keys(vehicleWhere).length ? vehicleWhere : undefined,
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
    estimations: result.rows,
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getEstimationById = async (userId, id) => {
  const estimation = await VehicleEstimation.findOne({
    where: { id, userId },
    include: [
      {
        model: Vehicle,
        as: 'vehicle',
        include: [
          {
            model: VehicleImage,
            as: 'images',
            required: false,
          },
        ],
      },
    ],
  });

  if (!estimation) {
    const error = new Error('Riwayat estimasi tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return estimation;
};

const updateEstimation = async (userId, id, payload) => {
  const estimation = await VehicleEstimation.findOne({
    where: { id, userId },
  });

  if (!estimation) {
    const error = new Error('Riwayat estimasi tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  const nextMin = payload.estimatedMinPrice !== undefined
    ? Number(payload.estimatedMinPrice)
    : Number(estimation.estimatedMinPrice);
  const nextMax = payload.estimatedMaxPrice !== undefined
    ? Number(payload.estimatedMaxPrice)
    : Number(estimation.estimatedMaxPrice);

  if (!Number.isFinite(nextMin) || !Number.isFinite(nextMax) || nextMin <= 0 || nextMax < nextMin) {
    const error = new Error('Rentang harga tidak valid');
    error.statusCode = 400;
    throw error;
  }

  const updateData = {
    isUserEdited: true,
  };

  if (payload.estimatedMinPrice !== undefined) {
    updateData.estimatedMinPrice = nextMin;
  }
  if (payload.estimatedMaxPrice !== undefined) {
    updateData.estimatedMaxPrice = nextMax;
  }
  if (payload.notes !== undefined) {
    updateData.notes = payload.notes;
  }
  if (payload.analysisResult !== undefined) {
    updateData.analysisResult = payload.analysisResult;
  }
  if (estimation.source === 'ai_verified') {
    updateData.source = 'ai_user_corrected';
  }

  await estimation.update(updateData);

  return getEstimationById(userId, id);
};

const deleteEstimation = async (userId, id) => {
  const estimation = await VehicleEstimation.findOne({
    where: { id, userId },
  });

  if (!estimation) {
    const error = new Error('Riwayat estimasi tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  await estimation.destroy();

  return { message: 'Riwayat estimasi berhasil dihapus' };
};

module.exports = {
  createEstimation,
  getEstimations,
  getEstimationById,
  updateEstimation,
  deleteEstimation,
};
