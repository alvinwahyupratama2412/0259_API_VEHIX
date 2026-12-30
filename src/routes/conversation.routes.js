'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const conversationController = require('../controllers/conversation.controller');
const {
  validateStartConversation,
  validateConversationId,
  validateSendMessage,
} = require('../validators/conversation.validator');
const { checkValidation } = require('../validators/auth.validator');

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Conversations
 *   description: Chat dan negosiasi antara pembeli dan penjual
 */

/**
 * @swagger
 * /api/conversations:
 *   post:
 *     summary: Memulai atau membuka kembali percakapan dengan penjual kendaraan
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vehicleId]
 *             properties:
 *               vehicleId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Percakapan berhasil dibuat atau dibuka
 *       400:
 *         description: Tidak dapat chat diri sendiri atau kendaraan tidak aktif
 *       404:
 *         description: Kendaraan tidak ditemukan
 *
 *   get:
 *     summary: Menampilkan daftar percakapan pengguna yang belum disembunyikan
 *     tags: [Conversations]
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
 *         description: Daftar percakapan berhasil diambil
 *
 * /api/conversations/{id}:
 *   get:
 *     summary: Mendapatkan detail percakapan (khusus partisipan)
 *     tags: [Conversations]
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
 *         description: Detail percakapan berhasil diambil
 *       403:
 *         description: Bukan partisipan percakapan
 *       404:
 *         description: Percakapan tidak ditemukan
 *
 *   delete:
 *     summary: Menghapus percakapan dari daftar chat pengguna saja (data partisipan lain tetap aman)
 *     tags: [Conversations]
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
 *         description: Percakapan disembunyikan dari daftar chat pengguna
 *
 * /api/conversations/{id}/messages:
 *   post:
 *     summary: Mengirim pesan teks dalam percakapan
 *     tags: [Conversations]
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
 *             required: [content]
 *             properties:
 *               content:
 *                 type: string
 *                 maxLength: 2000
 *                 example: Apakah harga masih bisa nego?
 *     responses:
 *       201:
 *         description: Pesan berhasil dikirim
 *       403:
 *         description: Bukan partisipan percakapan
 *
 *   get:
 *     summary: Menampilkan riwayat pesan dalam percakapan (urut kronologis)
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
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
 *           default: 50
 *     responses:
 *       200:
 *         description: Riwayat pesan berhasil diambil
 */

router.post('/', validateStartConversation, checkValidation, conversationController.startConversation);
router.get('/', conversationController.getConversations);
router.get('/:id', validateConversationId, checkValidation, conversationController.getConversationById);
router.post('/:id/messages', validateSendMessage, checkValidation, conversationController.sendMessage);
router.get('/:id/messages', validateConversationId, checkValidation, conversationController.getMessages);
router.delete('/:id', validateConversationId, checkValidation, conversationController.hideConversation);

module.exports = router;
