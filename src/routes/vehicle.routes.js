const express = require('express');
const router = express.Router();

const authenticate = require('../middlewares/auth.middleware');
const vehicleController = require('../controllers/vehicle.controller');
const {
  validateVehicleId,
  validateCreateVehicle,
  validateUpdateVehicle,
} = require('../validators/vehicle.validator');
const { checkValidation } = require('../validators/auth.validator');

/**
 * @swagger
 * tags:
 *   name: Vehicles
 *   description: Pengelolaan kendaraan
 */

/**
 * @swagger
 * /api/vehicles:
 *   post:
 *     summary: Menambahkan kendaraan
 *     tags: [Vehicles]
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
 *             properties:
 *               vehicleType:
 *                 type: string
 *                 enum: [car, motorcycle]
 *                 example: car
 *               brand:
 *                 type: string
 *                 example: Toyota
 *               model:
 *                 type: string
 *                 example: Avanza
 *               year:
 *                 type: integer
 *                 example: 2022
 *               variant:
 *                 type: string
 *                 example: Veloz
 *               mileage:
 *                 type: integer
 *                 example: 25000
 *               condition:
 *                 type: string
 *                 example: Sangat baik
 *               defects:
 *                 type: string
 *               damages:
 *                 type: string
 *               modifications:
 *                 type: string
 *     responses:
 *       201:
 *         description: Kendaraan berhasil ditambahkan
 *       400:
 *         description: Data tidak valid
 *       401:
 *         description: Token tidak valid
 *
 *   get:
 *     summary: Mendapatkan daftar kendaraan milik pengguna
 *     tags: [Vehicles]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daftar kendaraan berhasil diambil
 *
 * /api/vehicles/{id}:
 *   get:
 *     summary: Mendapatkan detail kendaraan
 *     tags: [Vehicles]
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
 *         description: Detail kendaraan berhasil diambil
 *       404:
 *         description: Kendaraan tidak ditemukan
 *
 *   put:
 *     summary: Memperbarui kendaraan
 *     tags: [Vehicles]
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
 *               brand:
 *                 type: string
 *               model:
 *                 type: string
 *               year:
 *                 type: integer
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
 *     responses:
 *       200:
 *         description: Kendaraan berhasil diperbarui
 *       404:
 *         description: Kendaraan tidak ditemukan
 *
 *   delete:
 *     summary: Menghapus kendaraan
 *     tags: [Vehicles]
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
 *         description: Kendaraan berhasil dihapus
 *       404:
 *         description: Kendaraan tidak ditemukan
 */


router.use(authenticate);

router.post(
  '/',
  validateCreateVehicle,
  checkValidation,
  vehicleController.createVehicle
);

router.get('/', vehicleController.getVehicles);

router.get('/:id', validateVehicleId, checkValidation, vehicleController.getVehicleById);

router.put(
  '/:id',
  validateUpdateVehicle,
  checkValidation,
  vehicleController.updateVehicle
);

router.delete('/:id', validateVehicleId, checkValidation, vehicleController.deleteVehicle);

module.exports = router;