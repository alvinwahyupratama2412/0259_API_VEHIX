const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');
const imageController = require('../controllers/vehicle-image.controller');


/**
 * @swagger
 * tags:
 *   name: Vehicle Images
 *   description: Pengelolaan foto kendaraan
 */

/**
 * @swagger
 * /api/vehicle-images/{vehicleId}:
 *   post:
 *     summary: Upload gambar kendaraan
 *     tags: [Vehicle Images]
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - image
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Gambar berhasil diupload
 *       400:
 *         description: File tidak valid
 *       404:
 *         description: Kendaraan tidak ditemukan
 *
 *   get:
 *     summary: Mendapatkan semua gambar kendaraan
 *     tags: [Vehicle Images]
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
 *         description: Daftar gambar berhasil diambil
 *
 * /api/vehicle-images/{imageId}:
 *   delete:
 *     summary: Menghapus gambar kendaraan
 *     tags: [Vehicle Images]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: imageId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Gambar berhasil dihapus
 *       404:
 *         description: Gambar tidak ditemukan
 */


router.use(authenticate);

router.post(
  '/:vehicleId',
  upload.single('image'),
  imageController.uploadImage
);

router.get(
  '/:vehicleId',
  imageController.getImages
);

router.delete(
  '/:imageId',
  imageController.deleteImage
);

module.exports = router;