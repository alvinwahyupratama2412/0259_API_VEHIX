'use strict';

const express = require('express');
const router = express.Router();

const { param } = require('express-validator');
const { checkValidation } = require('../validators/auth.validator');
const marketplaceController = require('../controllers/marketplace.controller');

const validateMarketplaceId = [
  param('id').isUUID().withMessage('ID kendaraan tidak valid'),
];

/**
 * @swagger
 * tags:
 *   name: Marketplace
 *   description: Marketplace publik untuk mencari kendaraan
 */

/**
 * @swagger
 * /api/marketplace:
 *   get:
 *     summary: Melihat daftar kendaraan aktif
 *     tags: [Marketplace]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: vehicleType
 *         schema:
 *           type: string
 *           enum: [car, motorcycle]
 *       - in: query
 *         name: brand
 *         schema:
 *           type: string
 *       - in: query
 *         name: model
 *         schema:
 *           type: string
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: minYear
 *         schema:
 *           type: integer
 *       - in: query
 *         name: maxYear
 *         schema:
 *           type: integer
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, price, year]
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [ASC, DESC]
 *     responses:
 *       200:
 *         description: Daftar kendaraan berhasil diambil
 *       400:
 *         description: Parameter filter tidak valid
 */
router.get('/', marketplaceController.getListings);

/**
 * @swagger
 * /api/marketplace/{id}:
 *   get:
 *     summary: Melihat detail kendaraan aktif
 *     tags: [Marketplace]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Detail kendaraan berhasil diambil
 *       404:
 *         description: Kendaraan tidak ditemukan atau tidak tersedia
 */
router.get('/:id', validateMarketplaceId, checkValidation, marketplaceController.getListingById);

module.exports = router;