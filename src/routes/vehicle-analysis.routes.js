'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const controller = require('../controllers/vehicle-analysis.controller');

/**
 * @swagger
 * tags:
 *   name: Vehicle Analysis
 *   description: Analisis kendaraan berbasis AI Gemini dan penyimpanan estimasi harga
 */

/**
 * @swagger
 * /api/vehicle-analysis/{vehicleId}/analyze:
 *   post:
 *     summary: Menganalisis foto dan data kendaraan menggunakan Google Gemini
 *     description: Mengembalikan hasil identifikasi visual, referensi harga dari listing aktif VEHIX (jika pembanding >= 3), draftId untuk verifikasi penyimpanan, dan disclaimer keamanan. Foto tidak dapat membuktikan kesehatan mesin.
 *     tags: [Vehicle Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Analisis berhasil dilakukan (perlu tinjauan pengguna sebelum disimpan)
 *       400:
 *         description: Foto kendaraan belum tersedia atau format tidak didukung
 *       401:
 *         description: Tidak terautentikasi
 *       404:
 *         description: Kendaraan tidak ditemukan
 *       502:
 *         description: Gagal mengunduh foto atau respons AI tidak valid
 *       503:
 *         description: GEMINI_API_KEY belum dikonfigurasi atau layanan AI tidak tersedia
 *
 * /api/vehicle-analysis/{vehicleId}/estimations:
 *   post:
 *     summary: Menyimpan hasil estimasi setelah ditinjau atau dikoreksi pengguna
 *     tags: [Vehicle Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vehicleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [estimatedMinPrice, estimatedMaxPrice, analysisResult]
 *             properties:
 *               estimatedMinPrice:
 *                 type: number
 *                 example: 180000000
 *               estimatedMaxPrice:
 *                 type: number
 *                 example: 200000000
 *               analysisResult:
 *                 type: object
 *               notes:
 *                 type: string
 *                 maxLength: 2000
 *               draftId:
 *                 type: string
 *                 format: uuid
 *                 description: Opsional draftId dari response /analyze untuk melacak asal data AI
 *     responses:
 *       201:
 *         description: Hasil estimasi berhasil disimpan
 *       400:
 *         description: Validasi rentang harga, analysisResult, atau notes gagal
 *       404:
 *         description: Kendaraan atau draft tidak ditemukan
 *       409:
 *         description: Draft analisis sudah kedaluwarsa
 */

router.use(authenticate);

router.post('/:vehicleId/analyze', controller.analyze);
router.post('/:vehicleId/estimations', controller.saveEstimation);

module.exports = router;
