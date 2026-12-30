'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const estimationController = require('../controllers/vehicle-estimation.controller');
const {
  validateEstimationId,
  validateCreateEstimation,
  validateUpdateEstimation,
} = require('../validators/vehicle-estimation.validator');
const { checkValidation } = require('../validators/auth.validator');

/**
 * @swagger
 * tags:
 *   name: Vehicle Estimations
 *   description: Riwayat rekomendasi estimasi harga kendaraan (CRUDS)
 */

/**
 * @swagger
 * /api/vehicle-estimations:
 *   post:
 *     summary: Menyimpan riwayat estimasi harga kendaraan
 *     tags: [Vehicle Estimations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vehicleId, estimatedMinPrice, estimatedMaxPrice]
 *             properties:
 *               vehicleId:
 *                 type: string
 *                 format: uuid
 *               estimatedMinPrice:
 *                 type: number
 *                 example: 170000000
 *               estimatedMaxPrice:
 *                 type: number
 *                 example: 200000000
 *               analysisResult:
 *                 type: object
 *               notes:
 *                 type: string
 *               draftId:
 *                 type: string
 *                 format: uuid
 *                 description: Opsional draftId dari hasil endpoint analyze untuk verifikasi asal AI
 *     responses:
 *       201:
 *         description: Riwayat estimasi berhasil disimpan
 *       400:
 *         description: Data tidak valid
 *       404:
 *         description: Kendaraan atau draft tidak ditemukan
 *
 *   get:
 *     summary: Mendapatkan riwayat estimasi harga milik pengguna
 *     tags: [Vehicle Estimations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan merek, model, varian, atau catatan
 *       - in: query
 *         name: vehicleId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Riwayat estimasi berhasil diambil
 *
 * /api/vehicle-estimations/{id}:
 *   get:
 *     summary: Mendapatkan detail estimasi harga
 *     tags: [Vehicle Estimations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Detail estimasi berhasil diambil
 *       404:
 *         description: Estimasi tidak ditemukan
 *
 *   put:
 *     summary: Mengedit informasi atau catatan estimasi harga
 *     tags: [Vehicle Estimations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *             properties:
 *               estimatedMinPrice:
 *                 type: number
 *               estimatedMaxPrice:
 *                 type: number
 *               analysisResult:
 *                 type: object
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Riwayat estimasi berhasil diperbarui
 *       400:
 *         description: Data tidak valid
 *       404:
 *         description: Estimasi tidak ditemukan
 *
 *   delete:
 *     summary: Menghapus riwayat estimasi harga (tidak menghapus kendaraan)
 *     tags: [Vehicle Estimations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Riwayat estimasi berhasil dihapus
 *       404:
 *         description: Estimasi tidak ditemukan
 */

router.use(authenticate);

router.post(
  '/',
  validateCreateEstimation,
  checkValidation,
  estimationController.createEstimation
);
router.get('/', estimationController.getEstimations);
router.get('/:id', validateEstimationId, checkValidation, estimationController.getEstimationById);
router.put(
  '/:id',
  validateUpdateEstimation,
  checkValidation,
  estimationController.updateEstimation
);
router.delete('/:id', validateEstimationId, checkValidation, estimationController.deleteEstimation);

module.exports = router;
