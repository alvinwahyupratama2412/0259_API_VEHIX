'use strict';

const DEFAULT_COD_MAX_DISTANCE_KM = 50;
const DEFAULT_OSRM_BASE_URL = 'https://router.project-osrm.org';
const OSRM_TIMEOUT_MS = 8000;

const getCodMaxDistanceKm = () => {
  const configured = Number(process.env.COD_MAX_DISTANCE_KM);
  if (Number.isFinite(configured) && configured > 0) {
    return configured;
  }
  return DEFAULT_COD_MAX_DISTANCE_KM;
};

const getOsrmBaseUrl = () => {
  return (process.env.OSRM_BASE_URL || DEFAULT_OSRM_BASE_URL).replace(/\/+$/, '');
};

const isValidCoordinate = (lat, lng) => {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return false;
  }
  const latNum = Number(lat);
  const lngNum = Number(lng);
  return (
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180
  );
};

const calculateHaversineKm = (origin, destination) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(destination.lat - origin.lat);
  const dLng = toRad(destination.lng - origin.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(origin.lat)) *
      Math.cos(toRad(destination.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Number((R * c).toFixed(2));
};

/**
 * Hitung jarak antara dua titik koordinat.
 * Prioritas: OSRM (jarak rute jalan, tanpa API key / billing).
 * Fallback: Haversine (jarak garis lurus) ketika OSRM tidak tersedia atau timeout.
 */
const calculateDistance = async (origin, destination) => {
  if (
    !isValidCoordinate(origin?.lat, origin?.lng) ||
    !isValidCoordinate(destination?.lat, destination?.lng)
  ) {
    const error = new Error('Koordinat lokasi tidak valid atau tidak lengkap');
    error.statusCode = 400;
    throw error;
  }

  const normalizedOrigin = { lat: Number(origin.lat), lng: Number(origin.lng) };
  const normalizedDest = { lat: Number(destination.lat), lng: Number(destination.lng) };

  // OSRM format: {longitude},{latitude};{longitude},{latitude}
  const osrmEnabled = process.env.OSRM_DISABLED !== 'true';
  if (osrmEnabled) {
    try {
      const url = `${getOsrmBaseUrl()}/route/v1/driving/${normalizedOrigin.lng},${normalizedOrigin.lat};${normalizedDest.lng},${normalizedDest.lat}?overview=false`;

      const response = await fetch(url, {
        signal: AbortSignal.timeout(OSRM_TIMEOUT_MS),
      });

      if (response.ok) {
        const data = await response.json();
        const route = data?.routes?.[0];
        if (
          data?.code === 'Ok' &&
          route &&
          Number.isFinite(Number(route.distance))
        ) {
          const distanceMeters = Math.round(Number(route.distance));
          const distanceKm = Number((distanceMeters / 1000).toFixed(2));
          const durationSeconds = Number.isFinite(Number(route.duration))
            ? Math.round(Number(route.duration))
            : null;

          return {
            distanceMeters,
            distanceKm,
            durationSeconds,
            distanceSource: 'osrm',
            disclaimer: 'Jarak dihitung berdasarkan rute jalan menggunakan OSRM.',
          };
        }
      }
    } catch {
      // Fall through cleanly to Haversine fallback
    }
  }

  const distanceKm = calculateHaversineKm(normalizedOrigin, normalizedDest);
  return {
    distanceMeters: Math.round(distanceKm * 1000),
    distanceKm,
    durationSeconds: null,
    distanceSource: 'haversine_fallback',
    disclaimer:
      'OSRM sedang tidak tersedia atau timeout. Jarak dihitung menggunakan perkiraan garis lurus (Haversine), bukan rute jalan.',
  };
};

module.exports = {
  getCodMaxDistanceKm,
  getOsrmBaseUrl,
  isValidCoordinate,
  calculateHaversineKm,
  calculateDistance,
};
