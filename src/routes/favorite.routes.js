'use strict';

const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const favoriteController = require('../controllers/favorite.controller');
const { checkValidation } = require('../validators/auth.validator');

const validateAddFavorite = [
  body('vehicleId')
    .notEmpty().withMessage('vehicleId wajib diisi')
    .isUUID().withMessage('vehicleId tidak valid'),
];

const validateFavoriteId = [
  param('id').isUUID().withMessage('ID favorit tidak valid'),
];

/**
 * @swagger
 * tags:
 *   name: Favorites
 *   description: Pengelolaan kendaraan favorit pengguna
 */

/**
 * @swagger
 * /api/favorites:
 *   post:
 *     summary: Menambahkan kendaraan ke favorit
 *     tags: [Favorites]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vehicleId
 *             properties:
 *               vehicleId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Kendaraan berhasil ditambahkan ke favorit
 *       404:
 *         description: Kendaraan tidak ditemukan
 *       409:
 *         description: Kendaraan sudah ada di favorit
 *
 *   get:
 *     summary: Mendapatkan dan mencari daftar kendaraan favorit pengguna
 *     tags: [Favorites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan merek, model, varian, atau lokasi kendaraan
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Daftar favorit berhasil diambil
 *
 * /api/favorites/{id}:
 *   delete:
 *     summary: Menghapus kendaraan dari favorit (tidak menghapus kendaraan)
 *     tags: [Favorites]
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
 *         description: Favorit berhasil dihapus
 *       404:
 *         description: Favorit tidak ditemukan
 */

router.use(authenticate);

router.post('/', validateAddFavorite, checkValidation, favoriteController.addFavorite);
router.get('/', favoriteController.getFavorites);
router.delete('/:id', validateFavoriteId, checkValidation, favoriteController.removeFavorite);

module.exports = router;
