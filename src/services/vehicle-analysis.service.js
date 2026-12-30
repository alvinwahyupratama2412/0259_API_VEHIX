'use strict';

const { GoogleGenAI } = require('@google/genai');
const { Vehicle, VehicleImage, AnalysisDraft } = require('../models');
const { Op } = require('sequelize');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

const isSafeImageUrl = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    if (!['https:', 'http:'].includes(parsed.protocol)) {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    // Block localhost and obvious private/link-local targets (SSRF mitigation)
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname.endsWith('.local') ||
      /^10\./.test(hostname) ||
      /^192\.168\./.test(hostname) ||
      /^169\.254\./.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
    ) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
};

const normalizeMimeType = (headerValue) => {
  if (!headerValue) return 'image/jpeg';
  return headerValue.split(';')[0].trim().toLowerCase();
};

const normalizeAnalysisOutput = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    const error = new Error('Gemini menghasilkan format analisis yang tidak valid');
    error.statusCode = 502;
    throw error;
  }

  const identification = raw.identification && typeof raw.identification === 'object'
    ? {
        brand: typeof raw.identification.brand === 'string' ? raw.identification.brand : null,
        model: typeof raw.identification.model === 'string' ? raw.identification.model : null,
        vehicleType: typeof raw.identification.vehicleType === 'string' ? raw.identification.vehicleType : null,
        year: raw.identification.year !== undefined ? raw.identification.year : null,
        variant: raw.identification.variant !== undefined ? raw.identification.variant : null,
      }
    : null;

  const toStringArray = (val) =>
    Array.isArray(val) ? val.filter((item) => typeof item === 'string') : [];

  const allowedConfidence = ['low', 'medium', 'high'];
  const confidence = allowedConfidence.includes(raw.confidence)
    ? raw.confidence
    : 'low';

  const limitations = toStringArray(raw.limitations);
  const mandatoryLimitation =
    'Foto tidak dapat memastikan kondisi mesin, transmisi, atau kerusakan mekanis tersembunyi. Lakukan inspeksi fisik sebelum transaksi.';
  if (!limitations.some((l) => l.toLowerCase().includes('mesin') || l.toLowerCase().includes('inspeksi'))) {
    limitations.push(mandatoryLimitation);
  }

  return {
    identification,
    visualCondition: typeof raw.visualCondition === 'string'
      ? raw.visualCondition
      : 'Tidak dapat ditentukan secara pasti dari foto',
    visibleIssues: toStringArray(raw.visibleIssues),
    positiveObservations: toStringArray(raw.positiveObservations),
    confidence,
    correctionsNeeded: toStringArray(raw.correctionsNeeded),
    limitations,
  };
};

const analyzeVehicle = async (userId, vehicleId) => {
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error('GEMINI_API_KEY belum dikonfigurasi');
    error.statusCode = 503;
    throw error;
  }

  const vehicle = await Vehicle.findOne({
    where: { id: vehicleId, userId },
    include: [{ model: VehicleImage, as: 'images' }],
  });

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (!vehicle.images || vehicle.images.length === 0) {
    const error = new Error('Unggah minimal satu foto kendaraan sebelum analisis');
    error.statusCode = 400;
    throw error;
  }

  const images = [];

  for (const image of vehicle.images.slice(0, 3)) {
    if (!image.imageUrl || !isSafeImageUrl(image.imageUrl)) {
      continue;
    }

    let response;
    try {
      response = await fetch(image.imageUrl, {
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      const error = new Error('Gagal mengunduh foto kendaraan (timeout atau koneksi gagal)');
      error.statusCode = 502;
      throw error;
    }

    if (!response.ok) {
      const error = new Error('Gagal mengambil foto kendaraan dari penyimpanan gambar');
      error.statusCode = 502;
      throw error;
    }

    const mimeType = normalizeMimeType(response.headers.get('content-type'));

    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      continue;
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_IMAGE_BYTES) {
      continue;
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      continue;
    }

    images.push({
      inlineData: {
        mimeType,
        data: buffer.toString('base64'),
      },
    });
  }

  if (images.length === 0) {
    const error = new Error('Tidak ada foto kendaraan dengan format yang didukung (JPEG, PNG, WebP maks 5MB)');
    error.statusCode = 400;
    throw error;
  }

  const referenceYear = Number(vehicle.year) || new Date().getFullYear();

  const comparables = await Vehicle.findAll({
    where: {
      id: { [Op.ne]: vehicleId },
      listingStatus: 'active',
      vehicleType: vehicle.vehicleType,
      brand: { [Op.iLike]: vehicle.brand },
      model: { [Op.iLike]: vehicle.model },
      price: { [Op.not]: null },
      year: {
        [Op.between]: [referenceYear - 3, referenceYear + 3],
      },
    },
    attributes: ['brand', 'model', 'year', 'variant', 'price', 'location'],
    limit: 30,
  });

  const prices = comparables
    .map((item) => Number(item.price))
    .filter((price) => Number.isFinite(price) && price > 0)
    .sort((a, b) => a - b);

  let marketReference = null;

  if (prices.length >= 3) {
    const middle = Math.floor(prices.length / 2);
    const median = prices.length % 2
      ? prices[middle]
      : (prices[middle - 1] + prices[middle]) / 2;

    marketReference = {
      comparableCount: prices.length,
      medianPrice: Math.round(median),
      estimatedMinPrice: Math.round(median * 0.85),
      estimatedMaxPrice: Math.round(median * 1.15),
      source: 'Listing aktif VEHIX dengan merek, model, dan tahun sebanding (±3 tahun)',
    };
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  const prompt = `
Analisis foto kendaraan berikut berdasarkan informasi kendaraan.

Data kendaraan:
- Tipe: ${vehicle.vehicleType}
- Merek: ${vehicle.brand}
- Model: ${vehicle.model}
- Tahun: ${vehicle.year || 'Tidak diketahui'}
- Varian: ${vehicle.variant || 'Tidak diketahui'}
- Kilometer: ${vehicle.mileage ?? 'Tidak diketahui'}
- Kondisi menurut pemilik: ${vehicle.condition || 'Tidak diketahui'}
- Cacat: ${vehicle.defects || 'Tidak disebutkan'}
- Kerusakan: ${vehicle.damages || 'Tidak disebutkan'}
- Modifikasi: ${vehicle.modifications || 'Tidak disebutkan'}

Berikan JSON valid dengan struktur:
{
  "identification": {
    "brand": "string",
    "model": "string",
    "vehicleType": "string",
    "year": "string atau null",
    "variant": "string atau null"
  },
  "visualCondition": "string",
  "visibleIssues": ["string"],
  "positiveObservations": ["string"],
  "confidence": "low, medium, atau high",
  "correctionsNeeded": ["string"],
  "limitations": ["string"]
}

Jangan mengarang informasi yang tidak terlihat.
Bedakan kerusakan yang terlihat dari dugaan.
Jangan menyatakan kondisi mesin sehat atau rusak hanya dari foto.
Jika identifikasi tidak pasti, nyatakan ketidakpastian.
Jangan membuat estimasi harga.
`;

  let result;
  try {
    result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          ...images,
        ],
      }],
      config: {
        responseMimeType: 'application/json',
      },
    });
  } catch (err) {
    const error = new Error('Layanan AI Gemini sedang tidak tersedia');
    error.statusCode = 503;
    throw error;
  }

  let parsed;
  try {
    parsed = JSON.parse(result.text);
  } catch {
    const error = new Error('Gemini menghasilkan format analisis yang tidak valid');
    error.statusCode = 502;
    throw error;
  }

  const analysis = normalizeAnalysisOutput(parsed);

  // Store a server-side draft so saving later can verify genuine AI provenance
  let draftId = null;
  if (AnalysisDraft && typeof AnalysisDraft.create === 'function') {
    const draft = await AnalysisDraft.create({
      userId,
      vehicleId: vehicle.id,
      analysisResult: analysis,
      marketReference,
      canEstimatePrice: Boolean(marketReference),
      expiresAt: new Date(Date.now() + DRAFT_TTL_MS),
    });
    draftId = draft.id;
  }

  return {
    draftId,
    vehicle: {
      id: vehicle.id,
      vehicleType: vehicle.vehicleType,
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      variant: vehicle.variant,
      mileage: vehicle.mileage,
    },
    analysis,
    marketReference,
    priceDisclaimer:
      marketReference
        ? 'Rentang harga merupakan estimasi berdasarkan harga listing aktif VEHIX, bukan harga jual yang dijamin. Lakukan inspeksi fisik kendaraan sebelum membeli.'
        : 'Data pembanding minimal tiga listing aktif belum tersedia. Rentang harga belum dapat dihitung secara bertanggung jawab. Lakukan inspeksi fisik dan riset harga pasar secara mandiri.',
    safetyDisclaimer:
      'Analisis berbasis foto tidak dapat membuktikan kesehatan mesin atau kondisi mekanis tersembunyi. Selalu lakukan inspeksi fisik sebelum transaksi.',
    canEstimatePrice: Boolean(marketReference),
    requiresUserReview: true,
    isAiGenerated: true,
  };
};

module.exports = { analyzeVehicle, isSafeImageUrl, normalizeAnalysisOutput };
