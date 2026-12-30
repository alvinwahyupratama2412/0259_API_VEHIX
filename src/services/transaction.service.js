'use strict';

const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  Transaction,
  Payment,
  TransactionStatusHistory,
  DealOffer,
  Vehicle,
  Address,
  User,
  sequelize,
} = require('../models');
const distanceService = require('./distance.service');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const ALLOWED_STATUS_TRANSITIONS = {
  pending_payment: ['cancelled'],
  paid_simulated: ['completed', 'cancelled'],
  awaiting_cod: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const TRANSACTION_STATUSES = [
  'pending_payment',
  'paid_simulated',
  'awaiting_cod',
  'completed',
  'cancelled',
];

const buildTransactionIncludes = () => [
  {
    model: DealOffer,
    as: 'offer',
    attributes: ['id', 'offeredPrice', 'purchaseMethod', 'status', 'version'],
  },
  {
    model: Vehicle,
    as: 'vehicle',
    attributes: ['id', 'brand', 'model', 'year', 'variant', 'location', 'listingStatus'],
    required: false,
  },
  {
    model: User,
    as: 'buyer',
    attributes: ['id', 'name'],
  },
  {
    model: User,
    as: 'seller',
    attributes: ['id', 'name'],
  },
  {
    model: Payment,
    as: 'payment',
    required: false,
  },
  {
    model: TransactionStatusHistory,
    as: 'statusHistory',
    include: [
      {
        model: User,
        as: 'actor',
        attributes: ['id', 'name'],
        required: false,
      },
    ],
    required: false,
  },
];

const resolveSellerCoordinates = async (vehicle, sellerId, transaction) => {
  if (distanceService.isValidCoordinate(vehicle?.latitude, vehicle?.longitude)) {
    return {
      lat: Number(vehicle.latitude),
      lng: Number(vehicle.longitude),
      source: 'vehicle_listing',
    };
  }

  const defaultAddress = await Address.findOne({
    where: {
      userId: sellerId,
      latitude: { [Op.not]: null },
      longitude: { [Op.not]: null },
    },
    order: [
      ['isDefault', 'DESC'],
      ['createdAt', 'DESC'],
    ],
    transaction,
  });

  if (defaultAddress && distanceService.isValidCoordinate(defaultAddress.latitude, defaultAddress.longitude)) {
    return {
      lat: Number(defaultAddress.latitude),
      lng: Number(defaultAddress.longitude),
      source: 'seller_address',
    };
  }

  return null;
};

const resolveBuyerCoordinates = async (buyerId, payload, transaction) => {
  const addressId = payload.buyerAddressId || payload.shippingAddressId;

  if (addressId) {
    const address = await Address.findOne({
      where: { id: addressId, userId: buyerId },
      transaction,
    });

    if (!address) {
      const error = new Error('Alamat pembeli tidak ditemukan atau bukan milik Anda');
      error.statusCode = 404;
      throw error;
    }

    if (distanceService.isValidCoordinate(address.latitude, address.longitude)) {
      return {
        lat: Number(address.latitude),
        lng: Number(address.longitude),
        address,
        source: 'buyer_address',
      };
    }

    // If address exists without coords, fall back to validated explicit coords if provided
    if (distanceService.isValidCoordinate(payload.buyerLatitude, payload.buyerLongitude)) {
      return {
        lat: Number(payload.buyerLatitude),
        lng: Number(payload.buyerLongitude),
        address,
        source: 'buyer_coordinates',
      };
    }

    return { lat: null, lng: null, address, source: null };
  }

  if (distanceService.isValidCoordinate(payload.buyerLatitude, payload.buyerLongitude)) {
    return {
      lat: Number(payload.buyerLatitude),
      lng: Number(payload.buyerLongitude),
      address: null,
      source: 'buyer_coordinates',
    };
  }

  return null;
};

const checkCodEligibility = async (buyerId, payload) => {
  let vehicle = null;
  let sellerId = null;

  if (payload.offerId) {
    const offer = await DealOffer.findByPk(payload.offerId);
    if (!offer) {
      const error = new Error('Penawaran DealHarga tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }
    if (offer.buyerId !== buyerId && offer.sellerId !== buyerId) {
      const error = new Error('Anda tidak memiliki akses ke penawaran ini');
      error.statusCode = 403;
      throw error;
    }
    sellerId = offer.sellerId;
    vehicle = offer.vehicleId ? await Vehicle.findByPk(offer.vehicleId) : null;
  } else if (payload.vehicleId) {
    vehicle = await Vehicle.findByPk(payload.vehicleId);
    if (!vehicle) {
      const error = new Error('Kendaraan tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }
    sellerId = vehicle.userId;
  }

  const maxDistanceKm = distanceService.getCodMaxDistanceKm();
  const sellerCoords = await resolveSellerCoordinates(vehicle, sellerId);
  const buyerCoords = await resolveBuyerCoordinates(buyerId, payload);

  if (!sellerCoords) {
    return {
      eligible: false,
      reason: 'Lokasi koordinat penjual belum tersedia pada listing maupun alamat penjual.',
      distanceKm: null,
      maxDistanceKm,
      distanceSource: null,
      buyerLocation: buyerCoords && buyerCoords.lat !== null
        ? { lat: buyerCoords.lat, lng: buyerCoords.lng, source: buyerCoords.source }
        : null,
      sellerLocation: null,
      disclaimer: 'COD tidak dapat dinyatakan memenuhi syarat tanpa data koordinat penjual dan pembeli yang lengkap.',
    };
  }

  if (!buyerCoords || buyerCoords.lat === null || buyerCoords.lng === null) {
    return {
      eligible: false,
      reason: 'Lokasi koordinat pembeli belum tersedia. Pilih alamat berkoordinat atau kirim buyerLatitude & buyerLongitude.',
      distanceKm: null,
      maxDistanceKm,
      distanceSource: null,
      buyerLocation: null,
      sellerLocation: { lat: sellerCoords.lat, lng: sellerCoords.lng, source: sellerCoords.source },
      disclaimer: 'COD tidak dapat dinyatakan memenuhi syarat tanpa data koordinat penjual dan pembeli yang lengkap.',
    };
  }

  const dist = await distanceService.calculateDistance(buyerCoords, sellerCoords);
  const eligible = dist.distanceKm <= maxDistanceKm;

  return {
    eligible,
    reason: eligible
      ? `Jarak berada dalam batas COD (${maxDistanceKm} km).`
      : `Jarak ${dist.distanceKm} km melebihi batas maksimal COD (${maxDistanceKm} km).`,
    distanceKm: dist.distanceKm,
    maxDistanceKm,
    distanceSource: dist.distanceSource,
    buyerLocation: { lat: buyerCoords.lat, lng: buyerCoords.lng, source: buyerCoords.source },
    sellerLocation: { lat: sellerCoords.lat, lng: sellerCoords.lng, source: sellerCoords.source },
    disclaimer: dist.disclaimer,
  };
};

const checkout = async (buyerId, payload, headerIdempotencyKey = null) => {
  const idempotencyKey = payload.idempotencyKey || headerIdempotencyKey || null;

  if (idempotencyKey) {
    const existingByKey = await Transaction.findOne({
      where: { idempotencyKey },
    });
    if (existingByKey) {
      if (existingByKey.buyerId !== buyerId) {
        const error = new Error('Idempotency key sudah digunakan');
        error.statusCode = 409;
        throw error;
      }
      return getTransactionById(buyerId, existingByKey.id);
    }
  }

  const transactionId = await sequelize.transaction(async (t) => {
    const offer = await DealOffer.findByPk(payload.offerId, {
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!offer) {
      const error = new Error('Penawaran DealHarga tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (offer.buyerId !== buyerId) {
      const error = new Error('Hanya pembeli pada penawaran ini yang dapat melakukan checkout');
      error.statusCode = 403;
      throw error;
    }

    if (offer.status !== 'accepted') {
      const error = new Error('Checkout hanya dapat dilakukan dari penawaran DealHarga yang sudah diterima (accepted)');
      error.statusCode = 409;
      throw error;
    }

    const existingTx = await Transaction.findOne({
      where: { offerId: offer.id },
      transaction: t,
    });

    if (existingTx) {
      const error = new Error('Transaksi untuk penawaran ini sudah pernah dibuat');
      error.statusCode = 409;
      throw error;
    }

    const vehicle = offer.vehicleId
      ? await Vehicle.findByPk(offer.vehicleId, { lock: t.LOCK.UPDATE, transaction: t })
      : null;

    if (!vehicle || vehicle.listingStatus !== 'active') {
      const error = new Error('Kendaraan sudah tidak tersedia untuk transaksi');
      error.statusCode = 409;
      throw error;
    }

    // Final price ALWAYS comes from accepted offer, never client input
    const finalPrice = Number(offer.offeredPrice);
    const purchaseMethod = offer.purchaseMethod;

    let shippingAddressId = null;
    let shippingAddressSnapshot = null;
    let buyerLatitude = null;
    let buyerLongitude = null;
    let sellerLatitude = null;
    let sellerLongitude = null;
    let distanceKm = null;
    let distanceSource = null;
    let codEligible = null;
    let initialStatus;

    if (purchaseMethod === 'online') {
      if (!payload.shippingAddressId) {
        const error = new Error('shippingAddressId wajib dipilih untuk transaksi online');
        error.statusCode = 400;
        throw error;
      }

      const address = await Address.findOne({
        where: { id: payload.shippingAddressId, userId: buyerId },
        transaction: t,
      });

      if (!address) {
        const error = new Error('Alamat pengiriman tidak ditemukan atau bukan milik Anda');
        error.statusCode = 404;
        throw error;
      }

      shippingAddressId = address.id;
      shippingAddressSnapshot = {
        label: address.label,
        recipientName: address.recipientName,
        phone: address.phone,
        province: address.province,
        city: address.city,
        district: address.district,
        postalCode: address.postalCode,
        fullAddress: address.fullAddress,
      };
      initialStatus = 'pending_payment';
    } else {
      // COD method: enforce server-side seller coords & distance limit
      const sellerCoords = await resolveSellerCoordinates(vehicle, offer.sellerId, t);
      const buyerCoords = await resolveBuyerCoordinates(buyerId, payload, t);

      if (!sellerCoords) {
        const error = new Error('Lokasi penjual belum tersedia untuk transaksi COD');
        error.statusCode = 422;
        throw error;
      }

      if (!buyerCoords || buyerCoords.lat === null || buyerCoords.lng === null) {
        const error = new Error('Lokasi pembeli (buyerAddressId berkoordinat atau buyerLatitude/buyerLongitude) wajib disediakan untuk COD');
        error.statusCode = 422;
        throw error;
      }

      const dist = await distanceService.calculateDistance(buyerCoords, sellerCoords);
      const maxDistanceKm = distanceService.getCodMaxDistanceKm();

      if (dist.distanceKm > maxDistanceKm) {
        const error = new Error(
          `Jarak ${dist.distanceKm} km melebihi batas maksimal COD (${maxDistanceKm} km)`
        );
        error.statusCode = 422;
        throw error;
      }

      buyerLatitude = buyerCoords.lat;
      buyerLongitude = buyerCoords.lng;
      sellerLatitude = sellerCoords.lat;
      sellerLongitude = sellerCoords.lng;
      distanceKm = dist.distanceKm;
      distanceSource = dist.distanceSource;
      codEligible = true;
      shippingAddressId = buyerCoords.address ? buyerCoords.address.id : null;
      if (buyerCoords.address) {
        shippingAddressSnapshot = {
          label: buyerCoords.address.label,
          recipientName: buyerCoords.address.recipientName,
          phone: buyerCoords.address.phone,
          province: buyerCoords.address.province,
          city: buyerCoords.address.city,
          district: buyerCoords.address.district,
          postalCode: buyerCoords.address.postalCode,
          fullAddress: buyerCoords.address.fullAddress,
        };
      }
      initialStatus = 'awaiting_cod';
    }

    const tx = await Transaction.create(
      {
        offerId: offer.id,
        vehicleId: vehicle.id,
        buyerId,
        sellerId: offer.sellerId,
        finalPrice,
        purchaseMethod,
        shippingAddressId,
        shippingAddressSnapshot,
        buyerLatitude,
        buyerLongitude,
        sellerLatitude,
        sellerLongitude,
        distanceKm,
        distanceSource,
        codEligible,
        status: initialStatus,
        notes: payload.notes ?? null,
        idempotencyKey,
        confirmedAt: new Date(),
      },
      { transaction: t }
    );

    if (purchaseMethod === 'online') {
      const refCode = `SIM-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      await Payment.create(
        {
          transactionId: tx.id,
          amount: finalPrice,
          method: 'simulation',
          status: 'pending',
          isSimulation: true,
          referenceCode: refCode,
          metadata: {
            disclaimer: 'Simulasi pembayaran untuk keperluan akademik/testing. Tidak ada tagihan uang sungguhan.',
          },
        },
        { transaction: t }
      );
    }

    await TransactionStatusHistory.create(
      {
        transactionId: tx.id,
        actorId: buyerId,
        previousStatus: null,
        newStatus: initialStatus,
        notes: purchaseMethod === 'cod'
          ? `Checkout COD dibuat (jarak ${distanceKm} km via ${distanceSource})`
          : 'Checkout online dibuat, menunggu simulasi pembayaran',
      },
      { transaction: t }
    );

    return tx.id;
  });

  return getTransactionById(buyerId, transactionId);
};

const getTransactions = async (userId, filters = {}) => {
  const { page, limit, offset } = parsePagination(filters, 20, 50);

  let where = {
    [Op.or]: [{ buyerId: userId }, { sellerId: userId }],
  };

  if (filters.role === 'buyer') {
    where = { buyerId: userId };
  } else if (filters.role === 'seller') {
    where = { sellerId: userId };
  }

  if (filters.status) {
    if (!TRANSACTION_STATUSES.includes(filters.status)) {
      const error = new Error('Status transaksi tidak valid');
      error.statusCode = 400;
      throw error;
    }
    where.status = filters.status;
  }

  if (filters.method) {
    if (!['online', 'cod'].includes(filters.method)) {
      const error = new Error('Metode pembelian tidak valid');
      error.statusCode = 400;
      throw error;
    }
    where.purchaseMethod = filters.method;
  }

  const result = await Transaction.findAndCountAll({
    where,
    include: buildTransactionIncludes(),
    distinct: true,
    limit,
    offset,
    order: [['createdAt', 'DESC']],
  });

  return {
    transactions: result.rows,
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getTransactionById = async (userId, id) => {
  const tx = await Transaction.findByPk(id, {
    include: buildTransactionIncludes(),
    order: [[{ model: TransactionStatusHistory, as: 'statusHistory' }, 'createdAt', 'ASC']],
  });

  if (!tx) {
    const error = new Error('Transaksi tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (tx.buyerId !== userId && tx.sellerId !== userId) {
    const error = new Error('Anda tidak memiliki akses ke transaksi ini');
    error.statusCode = 403;
    throw error;
  }

  return tx;
};

const simulatePayment = async (buyerId, transactionId, payload = {}) => {
  const outcome = payload.simulateOutcome || 'success';
  const method = payload.method || 'simulation';

  await sequelize.transaction(async (t) => {
    const tx = await Transaction.findByPk(transactionId, {
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!tx) {
      const error = new Error('Transaksi tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (tx.buyerId !== buyerId) {
      const error = new Error('Hanya pembeli yang dapat melakukan pembayaran transaksi ini');
      error.statusCode = 403;
      throw error;
    }

    if (tx.purchaseMethod !== 'online') {
      const error = new Error('Simulasi pembayaran hanya berlaku untuk transaksi online');
      error.statusCode = 400;
      throw error;
    }

    if (tx.status !== 'pending_payment') {
      const error = new Error(`Transaksi dengan status '${tx.status}' tidak dapat dibayar`);
      error.statusCode = 409;
      throw error;
    }

    const payment = await Payment.findOne({
      where: { transactionId: tx.id },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!payment) {
      const error = new Error('Data pembayaran tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (outcome === 'failure') {
      await payment.update(
        {
          method,
          status: 'failed',
          failureReason: 'Simulasi pembayaran gagal',
          isSimulation: true,
        },
        { transaction: t }
      );

      await TransactionStatusHistory.create(
        {
          transactionId: tx.id,
          actorId: buyerId,
          previousStatus: 'pending_payment',
          newStatus: 'pending_payment',
          notes: 'Simulasi pembayaran gagal. Pembeli dapat mencoba kembali.',
        },
        { transaction: t }
      );
      return;
    }

    await payment.update(
      {
        method,
        status: 'paid_simulated',
        paidAt: new Date(),
        failureReason: null,
        isSimulation: true,
      },
      { transaction: t }
    );

    await tx.update(
      {
        status: 'paid_simulated',
      },
      { transaction: t }
    );

    await TransactionStatusHistory.create(
      {
        transactionId: tx.id,
        actorId: buyerId,
        previousStatus: 'pending_payment',
        newStatus: 'paid_simulated',
        notes: 'Simulasi pembayaran berhasil (BUKAN pembayaran sungguhan).',
      },
      { transaction: t }
    );
  });

  return getTransactionById(buyerId, transactionId);
};

const updateTransactionStatus = async (userId, transactionId, targetStatus, notes = null) => {
  await sequelize.transaction(async (t) => {
    const tx = await Transaction.findByPk(transactionId, {
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!tx) {
      const error = new Error('Transaksi tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (tx.buyerId !== userId && tx.sellerId !== userId) {
      const error = new Error('Anda tidak memiliki akses ke transaksi ini');
      error.statusCode = 403;
      throw error;
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[tx.status] || [];
    if (!allowedNext.includes(targetStatus)) {
      const error = new Error(
        `Transisi status transaksi dari '${tx.status}' ke '${targetStatus}' tidak valid`
      );
      error.statusCode = 409;
      throw error;
    }

    // Only buyer may confirm completion
    if (targetStatus === 'completed' && tx.buyerId !== userId) {
      const error = new Error('Hanya pembeli yang dapat mengonfirmasi penyelesaian transaksi');
      error.statusCode = 403;
      throw error;
    }

    const previousStatus = tx.status;
    const updateData = { status: targetStatus };

    if (targetStatus === 'completed') {
      updateData.completedAt = new Date();
      if (tx.vehicleId) {
        await Vehicle.update(
          { listingStatus: 'sold' },
          { where: { id: tx.vehicleId }, transaction: t }
        );
      }
    }

    if (targetStatus === 'cancelled') {
      updateData.cancelledAt = new Date();
      if (tx.purchaseMethod === 'online') {
        const payment = await Payment.findOne({
          where: { transactionId: tx.id },
          lock: t.LOCK.UPDATE,
          transaction: t,
        });
        if (payment) {
          await payment.update(
            {
              status: payment.status === 'paid_simulated' ? 'refunded_simulated' : 'failed',
              failureReason: payment.status === 'paid_simulated' ? null : 'Transaksi dibatalkan',
            },
            { transaction: t }
          );
        }
      }
    }

    await tx.update(updateData, { transaction: t });

    await TransactionStatusHistory.create(
      {
        transactionId: tx.id,
        actorId: userId,
        previousStatus,
        newStatus: targetStatus,
        notes: notes ?? `Status transaksi diubah ke ${targetStatus}`,
      },
      { transaction: t }
    );
  });

  return getTransactionById(userId, transactionId);
};

module.exports = {
  checkCodEligibility,
  checkout,
  getTransactions,
  getTransactionById,
  simulatePayment,
  updateTransactionStatus,
};
