'use strict';

const distanceService = require('../services/distance.service');

const calculateDistance = async (req, res, next) => {
  try {
    const { origin, destination } = req.body || {};

    const originLat = origin?.latitude ?? origin?.lat;
    const originLng = origin?.longitude ?? origin?.lng;
    const destLat = destination?.latitude ?? destination?.lat;
    const destLng = destination?.longitude ?? destination?.lng;

    if (
      !distanceService.isValidCoordinate(originLat, originLng) ||
      !distanceService.isValidCoordinate(destLat, destLng)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Koordinat lokasi tidak valid',
      });
    }

    const result = await distanceService.calculateDistance(
      { lat: Number(originLat), lng: Number(originLng) },
      { lat: Number(destLat), lng: Number(destLng) }
    );

    return res.status(200).json({
      success: true,
      message: 'Jarak berhasil dihitung',
      data: {
        distanceMeters: result.distanceMeters,
        distanceKilometers: result.distanceKm,
        distanceKm: result.distanceKm,
        durationSeconds: result.durationSeconds,
        distanceSource: result.distanceSource,
        disclaimer: result.disclaimer,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { calculateDistance };
