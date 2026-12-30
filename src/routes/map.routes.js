'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const controller = require('../controllers/map.controller');

/**
 * @swagger
 * tags:
 *   name: Maps
 *   description: Perhitungan jarak rute jalan (OSRM) dengan fallback Haversine untuk transaksi COD tanpa API Key berbayar
 */

/**
 * @swagger
 * /api/maps/distance:
 *   post:
 *     summary: Menghitung jarak antara dua koordinat GPS
 *     description: Menggunakan distance.service.js (OSRM untuk jarak jalan, fallback Haversine jika OSRM tidak tersedia). Tidak memerlukan Google API Key.
 *     tags: [Maps]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - origin
 *               - destination
 *             properties:
 *               origin:
 *                 type: object
 *                 required:
 *                   - latitude
 *                   - longitude
 *                 properties:
 *                   latitude:
 *                     type: number
 *                     example: -7.5666
 *                   longitude:
 *                     type: number
 *                     example: 110.8167
 *               destination:
 *                 type: object
 *                 required:
 *                   - latitude
 *                   - longitude
 *                 properties:
 *                   latitude:
 *                     type: number
 *                     example: -7.5755
 *                   longitude:
 *                     type: number
 *                     example: 110.8243
 *     responses:
 *       200:
 *         description: Jarak berhasil dihitung (OSRM atau fallback Haversine)
 *       400:
 *         description: Koordinat lokasi tidak valid
 *       401:
 *         description: Token tidak valid atau tidak tersedia
 */
router.use(authenticate);
router.post('/distance', controller.calculateDistance);

module.exports = router;
