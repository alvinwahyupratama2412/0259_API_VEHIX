'use strict';

const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const listingController = require('../controllers/listing.controller');
const upload = require('../middlewares/upload.middleware');
const listingImageController = require('../controllers/listing-image.controller');

const {
  validateCreateListing,
  validateUpdateListing,
  validateListingId,
  validateListingStatus,
} = require('../validators/listing.validator');

const { checkValidation } = require('../validators/auth.validator');

// Semua endpoint listing penjual wajib menggunakan JWT.
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Listings
 *   description: Manajemen listing kendaraan milik penjual
 */

/**
 * @swagger
 * /api/listings:
 *   post:
 *     summary: Membuat listing kendaraan
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vehicleType
 *               - brand
 *               - model
 *               - price
 *               - description
 *               - location
 *             properties:
 *               vehicleType:
 *                 type: string
 *                 enum: [car, motorcycle]
 *               brand:
 *                 type: string
 *               model:
 *                 type: string
 *               year:
 *                 type: integer
 *               variant:
 *                 type: string
 *               mileage:
 *                 type: integer
 *               condition:
 *                 type: string
 *               defects:
 *                 type: string
 *               damages:
 *                 type: string
 *               modifications:
 *                 type: string
 *               price:
 *                 type: number
 *               description:
 *                 type: string
 *               location:
 *                 type: string
 *     responses:
 *       201:
 *         description: Listing berhasil dibuat
 *       400:
 *         description: Validasi gagal
 *       401:
 *         description: Belum terautentikasi
 */
router.post(
  '/',
  validateCreateListing,
  checkValidation,
  listingController.createListing
);

/**
 * @swagger
 * /api/listings:
 *   get:
 *     summary: Menampilkan listing milik penjual
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Cari berdasarkan merek, model, atau deskripsi
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, sold]
 *     responses:
 *       200:
 *         description: Daftar listing berhasil diambil
 */
router.get('/', listingController.getListings);

/**
 * @swagger
 * /api/listings/{id}:
 *   get:
 *     summary: Melihat detail listing milik penjual
 *     tags: [Listings]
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
 *         description: Detail listing berhasil diambil
 *       404:
 *         description: Listing tidak ditemukan
 */
router.get(
  '/:id',
  validateListingId,
  checkValidation,
  listingController.getListingById
);

/**
 * @swagger
 * /api/listings/{id}:
 *   put:
 *     summary: Mengedit listing milik penjual
 *     tags: [Listings]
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
 *         description: Listing berhasil diperbarui
 */
router.put(
  '/:id',
  validateUpdateListing,
  checkValidation,
  listingController.updateListing
);

/**
 * @swagger
 * /api/listings/{id}/status:
 *   patch:
 *     summary: Mengubah status listing
 *     tags: [Listings]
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
 *             required: [listingStatus]
 *             properties:
 *               listingStatus:
 *                 type: string
 *                 enum: [active, inactive, sold]
 *     responses:
 *       200:
 *         description: Status listing berhasil diperbarui
 */
router.patch(
  '/:id/status',
  validateListingStatus,
  checkValidation,
  listingController.updateListingStatus
);

/**
 * @swagger
 * /api/listings/{id}:
 *   delete:
 *     summary: Menghapus listing milik penjual
 *     tags: [Listings]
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
 *         description: Listing berhasil dihapus
 */

/**
 * @swagger
 * /api/listings/{listingId}/images:
 *   post:
 *     summary: Upload beberapa foto listing kendaraan
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listingId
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
 *             required: [images]
 *             properties:
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Foto listing berhasil diunggah
 *       400:
 *         description: File tidak valid
 *       404:
 *         description: Listing tidak ditemukan
 */
const { param } = require('express-validator');

const validateListingIdParam = [
  param('listingId').isUUID().withMessage('ID listing tidak valid'),
];
const validateImageIdParam = [
  param('imageId').isUUID().withMessage('ID foto tidak valid'),
];

router.post(
  '/:listingId/images',
  validateListingIdParam,
  checkValidation,
  upload.array('images', 10),
  listingImageController.uploadImages
);

router.delete(
  '/:id',
  validateListingId,
  checkValidation,
  listingController.deleteListing
);

/**
 * @swagger
 * /api/listings/{listingId}/images:
 *   get:
 *     summary: Mendapatkan semua foto listing kendaraan milik penjual
 *     tags: [Listings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: listingId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Daftar foto listing berhasil diambil
 *       404:
 *         description: Listing tidak ditemukan
 */
router.get(
  '/:listingId/images',
  validateListingIdParam,
  checkValidation,
  listingImageController.getImages
);

/**
 * @swagger
 * /api/listings/images/{imageId}:
 *   delete:
 *     summary: Menghapus satu foto listing kendaraan dari database dan Cloudinary
 *     tags: [Listings]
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
 *         description: Foto listing berhasil dihapus
 *       404:
 *         description: Foto listing tidak ditemukan
 */
router.delete(
  '/images/:imageId',
  validateImageIdParam,
  checkValidation,
  listingImageController.deleteImage
);

module.exports = router;