'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const transactionController = require('../controllers/transaction.controller');
const {
  validateTransactionId,
  validateCodEligibility,
  validateCheckout,
  validateSimulatePayment,
  validateUpdateTransactionStatus,
} = require('../validators/transaction.validator');
const { checkValidation } = require('../validators/auth.validator');

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Checkout transaksi online (simulasi pembayaran) dan pengecekan kelayakan COD
 */

/**
 * @swagger
 * /api/transactions/cod/check-eligibility:
 *   post:
 *     summary: Mengecek jarak dan kelayakan metode COD berdasarkan lokasi penjual di DB dan lokasi pembeli
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               vehicleId:
 *                 type: string
 *                 format: uuid
 *               offerId:
 *                 type: string
 *                 format: uuid
 *               buyerAddressId:
 *                 type: string
 *                 format: uuid
 *               buyerLatitude:
 *                 type: number
 *                 example: -7.801389
 *               buyerLongitude:
 *                 type: number
 *                 example: 110.364722
 *     responses:
 *       200:
 *         description: Hasil perhitungan jarak dan kelayakan COD
 *       400:
 *         description: Input tidak valid
 *       404:
 *         description: Kendaraan/penawaran/alamat tidak ditemukan
 *
 * /api/transactions/checkout:
 *   post:
 *     summary: Membuat transaksi dari penawaran DealHarga yang sudah diterima (Online atau COD)
 *     description: Harga final selalu diambil dari penawaran yang diterima, bukan dari input klien. Untuk Online wajib memilih shippingAddressId milik pembeli. Untuk COD jarak dihitung di server dan wajib memenuhi batas COD_MAX_DISTANCE_KM.
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         schema:
 *           type: string
 *         required: false
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [offerId]
 *             properties:
 *               offerId:
 *                 type: string
 *                 format: uuid
 *               shippingAddressId:
 *                 type: string
 *                 format: uuid
 *               buyerAddressId:
 *                 type: string
 *                 format: uuid
 *               buyerLatitude:
 *                 type: number
 *               buyerLongitude:
 *                 type: number
 *               notes:
 *                 type: string
 *               idempotencyKey:
 *                 type: string
 *     responses:
 *       201:
 *         description: Transaksi berhasil dibuat
 *       403:
 *         description: Bukan pembeli pada penawaran
 *       409:
 *         description: Penawaran belum accepted atau transaksi duplikat
 *       422:
 *         description: COD tidak memenuhi batas jarak atau koordinat tidak lengkap
 *
 * /api/transactions:
 *   get:
 *     summary: Menampilkan daftar transaksi pengguna (sebagai pembeli atau penjual)
 *     tags: [Transactions]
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
 *           enum: [pending_payment, paid_simulated, awaiting_cod, completed, cancelled]
 *       - in: query
 *         name: method
 *         schema:
 *           type: string
 *           enum: [online, cod]
 *     responses:
 *       200:
 *         description: Daftar transaksi berhasil diambil
 *
 * /api/transactions/{id}:
 *   get:
 *     summary: Melihat detail transaksi beserta pembayaran dan riwayat status
 *     tags: [Transactions]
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
 *         description: Detail transaksi berhasil diambil
 *       403:
 *         description: Bukan pembeli atau penjual transaksi
 *       404:
 *         description: Transaksi tidak ditemukan
 *
 * /api/transactions/{id}/pay:
 *   post:
 *     summary: Melakukan simulasi pembayaran untuk transaksi online (BUKAN pembayaran sungguhan)
 *     tags: [Transactions]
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
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               simulateOutcome:
 *                 type: string
 *                 enum: [success, failure]
 *                 default: success
 *               method:
 *                 type: string
 *                 example: virtual_account_sim
 *     responses:
 *       200:
 *         description: Hasil simulasi pembayaran
 *       403:
 *         description: Hanya pembeli yang dapat membayar
 *       409:
 *         description: Status transaksi tidak mengizinkan pembayaran
 *
 * /api/transactions/{id}/status:
 *   patch:
 *     summary: Memperbarui status transaksi (completed oleh pembeli, atau cancelled)
 *     tags: [Transactions]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [completed, cancelled]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status transaksi berhasil diperbarui
 *       403:
 *         description: Tidak memiliki izin melakukan transisi status
 *       409:
 *         description: Transisi status tidak valid
 */

router.post(
  '/cod/check-eligibility',
  validateCodEligibility,
  checkValidation,
  transactionController.checkCodEligibility
);
router.post(
  '/checkout',
  validateCheckout,
  checkValidation,
  transactionController.checkout
);
router.get('/', transactionController.getTransactions);
router.get('/:id', validateTransactionId, checkValidation, transactionController.getTransactionById);
router.post(
  '/:id/pay',
  validateSimulatePayment,
  checkValidation,
  transactionController.simulatePayment
);
router.patch(
  '/:id/status',
  validateUpdateTransactionStatus,
  checkValidation,
  transactionController.updateTransactionStatus
);

module.exports = router;
