'use strict';

const analysisService = require('../services/vehicle-analysis.service');
const estimationService = require('../services/vehicle-estimation.service');

const analyze = async (req, res, next) => {
  try {
    const result = await analysisService.analyzeVehicle(
      req.user.id,
      req.params.vehicleId
    );

    res.status(200).json({
      message: 'Analisis kendaraan berhasil dilakukan. Periksa hasil sebelum menyimpan.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const saveEstimation = async (req, res, next) => {
  try {
    const {
      estimatedMinPrice,
      estimatedMaxPrice,
      analysisResult,
      notes,
      draftId,
    } = req.body;

    const min = Number(estimatedMinPrice);
    const max = Number(estimatedMaxPrice);

    if (
      estimatedMinPrice === undefined ||
      estimatedMaxPrice === undefined ||
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min <= 0 ||
      max < min
    ) {
      return res.status(400).json({
        message: 'Rentang harga tidak valid',
      });
    }

    if (
      analysisResult === null ||
      typeof analysisResult !== 'object' ||
      Array.isArray(analysisResult)
    ) {
      return res.status(400).json({
        message: 'Hasil analisis wajib berupa objek JSON',
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== 'string' || notes.length > 2000)
    ) {
      return res.status(400).json({
        message: 'Catatan harus berupa teks maksimal 2000 karakter',
      });
    }

    if (draftId !== undefined && typeof draftId !== 'string') {
      return res.status(400).json({
        message: 'draftId harus berupa string UUID yang valid',
      });
    }

    const payload = {
      estimatedMinPrice: min,
      estimatedMaxPrice: max,
      analysisResult,
      notes,
    };

    if (draftId !== undefined) {
      payload.draftId = draftId;
    }

    const estimation = await estimationService.createEstimation(
      req.user.id,
      req.params.vehicleId,
      payload
    );

    res.status(201).json({
      message: 'Hasil estimasi berhasil disimpan',
      data: estimation,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { analyze, saveEstimation };
