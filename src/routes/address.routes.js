'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const addressController = require('../controllers/address.controller');
const {
  validateAddressId,
  validateCreateAddress,
  validateUpdateAddress,
} = require('../validators/address.validator');
const { checkValidation } = require('../validators/auth.validator');

/**
 * @swagger
 * tags:
 *   name: Addresses
 *   description: Pengelolaan alamat pengguna termasuk alamat utama dan koordinat COD
 */

/**
 * @swagger
 * /api/addresses:
 *   post:
 *     summary: Menambahkan alamat baru
 *     tags: [Addresses]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - label
 *               - recipientName
 *               - phone
 *               - province
 *               - city
 *               - district
 *               - postalCode
 *               - fullAddress
 *             properties:
 *               label:
 *                 type: string
 *                 example: Rumah
 *               recipientName:
 *                 type: string
 *                 example: Budi
 *               phone:
 *                 type: string
 *                 example: "081234567890"
 *               province:
 *                 type: string
 *                 example: DI Yogyakarta
 *               city:
 *                 type: string
 *                 example: Yogyakarta
 *               district:
 *                 type: string
 *                 example: Kasihan
 *               postalCode:
 *                 type: string
 *                 example: "55184"
 *               fullAddress:
 *                 type: string
 *                 example: Jl. Contoh No. 10
 *               latitude:
 *                 type: number
 *                 example: -7.801389
 *               longitude:
 *                 type: number
 *                 example: 110.364722
 *               isDefault:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       201:
 *         description: Alamat berhasil ditambahkan
 *       400:
 *         description: Data tidak valid
 *
 *   get:
 *     summary: Mendapatkan dan mencari daftar alamat pengguna
 *     tags: [Addresses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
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
 *         description: Daftar alamat berhasil diambil
 *
 * /api/addresses/{id}:
 *   get:
 *     summary: Mendapatkan detail alamat pengguna
 *     tags: [Addresses]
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
 *         description: Detail alamat berhasil diambil
 *       404:
 *         description: Alamat tidak ditemukan
 *
 *   put:
 *     summary: Memperbarui alamat
 *     tags: [Addresses]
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
 *               label:
 *                 type: string
 *               recipientName:
 *                 type: string
 *               phone:
 *                 type: string
 *               province:
 *                 type: string
 *               city:
 *                 type: string
 *               district:
 *                 type: string
 *               postalCode:
 *                 type: string
 *               fullAddress:
 *                 type: string
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *               isDefault:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Alamat berhasil diperbarui
 *       404:
 *         description: Alamat tidak ditemukan
 *
 *   delete:
 *     summary: Menghapus alamat (jika alamat utama dihapus, alamat terbaru lain dipromosikan otomatis)
 *     tags: [Addresses]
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
 *         description: Alamat berhasil dihapus
 *       404:
 *         description: Alamat tidak ditemukan
 *
 * /api/addresses/{id}/default:
 *   patch:
 *     summary: Menetapkan alamat sebagai alamat utama/default
 *     tags: [Addresses]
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
 *         description: Alamat utama berhasil ditetapkan
 *       404:
 *         description: Alamat tidak ditemukan
 */

router.use(authenticate);

router.post('/', validateCreateAddress, checkValidation, addressController.createAddress);
router.get('/', addressController.getAddresses);
router.get('/:id', validateAddressId, checkValidation, addressController.getAddressById);
router.put('/:id', validateUpdateAddress, checkValidation, addressController.updateAddress);
router.patch('/:id/default', validateAddressId, checkValidation, addressController.setDefaultAddress);
router.delete('/:id', validateAddressId, checkValidation, addressController.deleteAddress);

module.exports = router;
