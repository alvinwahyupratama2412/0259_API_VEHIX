
const express = require('express');
const router = express.Router();
const { validateUpdateProfile } = require('../validators/user.validator');

const {
  getProfile,
  updateProfile,
} = require('../controllers/user.controller');

const  authenticate  = require('../middlewares/auth.middleware');


/**
 * @swagger
 * tags:
 *   name: User Profile
 *   description: Pengelolaan profil pengguna
 */

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Mendapatkan profil pengguna
 *     tags: [User Profile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil berhasil diambil
 *       401:
 *         description: Token tidak valid
 *
 *   put:
 *     summary: Memperbarui profil pengguna
 *     tags: [User Profile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Budi
 *               phone:
 *                 type: string
 *                 example: "081234567890"
 *               bio:
 *                 type: string
 *                 example: Penggemar otomotif
 *               city:
 *                 type: string
 *                 example: Yogyakarta
 *               avatarUrl:
 *                 type: string
 *                 format: uri
 *                 example: https://example.com/avatar.jpg
 *     responses:
 *       200:
 *         description: Profil berhasil diperbarui
 *       400:
 *         description: Data tidak valid
 *       401:
 *         description: Token tidak valid
 */


router.get('/profile', authenticate, getProfile);
router.put(
  '/profile',
  authenticate,
  validateUpdateProfile,
  updateProfile
);


module.exports = router;
