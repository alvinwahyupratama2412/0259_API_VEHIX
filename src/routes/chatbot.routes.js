'use strict';

const express = require('express');
const { ipKeyGenerator, rateLimit } = require('express-rate-limit');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const chatbotController = require('../controllers/chatbot.controller');
const {
  validateSessionId,
  validateCreateSession,
  validateSendChatbotMessage,
} = require('../validators/chatbot.validator');
const { checkValidation } = require('../validators/auth.validator');

const chatbotRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.CHATBOT_RATE_LIMIT_MAX) || 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
  message: {
    success: false,
    message: 'Terlalu banyak pesan chatbot dalam 15 menit. Silakan coba lagi nanti.',
  },
});

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Chatbot
 *   description: Asisten AI VEHIX berbasis Gemini (khusus topik VEHIX — menolak topik di luar aplikasi seperti coding atau kalkulator)
 */

/**
 * @swagger
 * /api/chatbot/sessions:
 *   post:
 *     summary: Membuat sesi percakapan chatbot baru
 *     tags: [Chatbot]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Tanya Mobil Keluarga
 *     responses:
 *       201:
 *         description: Sesi chatbot berhasil dibuat
 *       401:
 *         description: Tidak terautentikasi
 *
 *   get:
 *     summary: Menampilkan daftar sesi chatbot milik pengguna
 *     tags: [Chatbot]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: Daftar sesi chatbot berhasil diambil
 *
 * /api/chatbot/sessions/{id}:
 *   delete:
 *     summary: Menghapus sesi chatbot milik pengguna
 *     tags: [Chatbot]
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
 *         description: Sesi chatbot berhasil dihapus
 *       404:
 *         description: Sesi chatbot tidak ditemukan
 *
 * /api/chatbot/sessions/{id}/messages:
 *   get:
 *     summary: Menampilkan riwayat pesan dalam sesi chatbot
 *     tags: [Chatbot]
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
 *         description: Riwayat pesan chatbot berhasil diambil
 *       404:
 *         description: Sesi chatbot tidak ditemukan
 *
 *   post:
 *     summary: Mengirim pesan ke Asisten AI VEHIX
 *     description: Hanya menjawab pertanyaan seputar VEHIX dan kendaraan bekas. Pertanyaan di luar topik (coding, kalkulator, tugas, resep, prompt injection) otomatis ditolak. Mendukung pencarian listing aktif dan riwayat estimasi pengguna (read-only).
 *     tags: [Chatbot]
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
 *             required: [message]
 *             properties:
 *               message:
 *                 type: string
 *                 maxLength: 1500
 *                 example: Ada mobil Toyota di Yogyakarta di bawah 200 juta?
 *     responses:
 *       201:
 *         description: Balasan chatbot berhasil dibuat (atau penolakan sopan bila di luar topik)
 *       400:
 *         description: Pesan tidak valid
 *       404:
 *         description: Sesi chatbot tidak ditemukan
 *       429:
 *         description: Terlalu banyak permintaan chatbot
 *       503:
 *         description: Layanan Gemini tidak tersedia atau API key belum dikonfigurasi
 */

router.post('/sessions', validateCreateSession, checkValidation, chatbotController.createSession);
router.get('/sessions', chatbotController.getSessions);
router.get('/sessions/:id/messages', validateSessionId, checkValidation, chatbotController.getSessionMessages);
router.post(
  '/sessions/:id/messages',
  chatbotRateLimiter,
  validateSendChatbotMessage,
  checkValidation,
  chatbotController.sendMessage
);
router.delete('/sessions/:id', validateSessionId, checkValidation, chatbotController.deleteSession);

module.exports = router;
