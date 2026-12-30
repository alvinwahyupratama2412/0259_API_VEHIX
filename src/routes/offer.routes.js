'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const offerController = require('../controllers/offer.controller');
const {
  validateOfferId,
  validateCreateOffer,
  validateUpdateOffer,
  validateRespondOffer,
} = require('../validators/offer.validator');
const { checkValidation } = require('../validators/auth.validator');

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: DealHarga Offers
 *   description: Fitur DealHarga dan pemilihan metode pembelian (Online/COD)
 */

/**
 * @swagger
 * /api/offers:
 *   post:
 *     summary: Penjual membuat penawaran DealHarga dalam percakapan
 *     tags: [DealHarga Offers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [conversationId, offeredPrice, purchaseMethod]
 *             properties:
 *               conversationId:
 *                 type: string
 *                 format: uuid
 *               offeredPrice:
 *                 type: number
 *                 example: 170000000
 *               purchaseMethod:
 *                 type: string
 *                 enum: [online, cod]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Penawaran berhasil dibuat
 *       403:
 *         description: Hanya penjual/pemilik listing yang diizinkan
 *       409:
 *         description: Sudah ada penawaran aktif atau diterima
 *
 *   get:
 *     summary: Menampilkan daftar penawaran milik pengguna (sebagai penjual atau pembeli)
 *     tags: [DealHarga Offers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [buyer, seller]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, accepted, rejected, cancelled]
 *       - in: query
 *         name: conversationId
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Daftar penawaran berhasil diambil
 *
 * /api/offers/{id}:
 *   get:
 *     summary: Melihat detail penawaran beserta riwayat perubahannya
 *     tags: [DealHarga Offers]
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
 *         description: Detail penawaran berhasil diambil
 *       403:
 *         description: Bukan partisipan penawaran
 *       404:
 *         description: Penawaran tidak ditemukan
 *
 *   put:
 *     summary: Penjual memperbarui penawaran sebelum diterima pembeli
 *     tags: [DealHarga Offers]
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
 *               offeredPrice:
 *                 type: number
 *               purchaseMethod:
 *                 type: string
 *                 enum: [online, cod]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Penawaran berhasil diperbarui
 *       409:
 *         description: Penawaran sudah tidak pending
 *
 * /api/offers/{id}/history:
 *   get:
 *     summary: Melihat riwayat perubahan penawaran DealHarga
 *     tags: [DealHarga Offers]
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
 *         description: Riwayat penawaran berhasil diambil
 *
 * /api/offers/{id}/cancel:
 *   patch:
 *     summary: Penjual membatalkan penawaran sebelum diterima
 *     tags: [DealHarga Offers]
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
 *         description: Penawaran berhasil dibatalkan
 *
 * /api/offers/{id}/accept:
 *   patch:
 *     summary: Pembeli menerima penawaran DealHarga
 *     tags: [DealHarga Offers]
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
 *         description: Penawaran berhasil diterima
 *       409:
 *         description: Penawaran sudah diproses sebelumnya
 *
 * /api/offers/{id}/reject:
 *   patch:
 *     summary: Pembeli menolak penawaran DealHarga
 *     tags: [DealHarga Offers]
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
 *         description: Penawaran berhasil ditolak
 */

router.post('/', validateCreateOffer, checkValidation, offerController.createOffer);
router.get('/', offerController.getOffers);
router.get('/:id', validateOfferId, checkValidation, offerController.getOfferById);
router.get('/:id/history', validateOfferId, checkValidation, offerController.getOfferHistory);
router.put('/:id', validateUpdateOffer, checkValidation, offerController.updateOffer);
router.patch('/:id/cancel', validateRespondOffer, checkValidation, offerController.cancelOffer);
router.patch('/:id/accept', validateRespondOffer, checkValidation, offerController.acceptOffer);
router.patch('/:id/reject', validateRespondOffer, checkValidation, offerController.rejectOffer);

module.exports = router;
