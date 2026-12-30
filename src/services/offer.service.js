'use strict';

const { Op } = require('sequelize');
const {
  DealOffer,
  OfferHistory,
  Conversation,
  ConversationParticipant,
  Message,
  Vehicle,
  User,
  sequelize,
} = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { emitConversationEvent } = require('../config/socket');

const OFFER_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled'];
const PURCHASE_METHODS = ['online', 'cod'];

const buildOfferMetadata = (offer, action, previousPrice = null, previousMethod = null) => ({
  offerId: offer.id,
  vehicleId: offer.vehicleId,
  sellerId: offer.sellerId,
  buyerId: offer.buyerId,
  offeredPrice: Number(offer.offeredPrice),
  purchaseMethod: offer.purchaseMethod,
  status: offer.status,
  version: offer.version,
  notes: offer.notes ?? null,
  action,
  previousPrice: previousPrice !== null ? Number(previousPrice) : null,
  previousMethod: previousMethod ?? null,
});

const postOfferEventMessage = async (conversationId, senderId, content, metadata, transaction) => {
  const msg = await Message.create(
    {
      conversationId,
      senderId,
      content,
      messageType: 'offer_event',
      metadata,
    },
    { transaction }
  );

  await Conversation.update(
    {
      lastMessageAt: msg.createdAt,
      lastMessagePreview: content.slice(0, 250),
    },
    { where: { id: conversationId }, transaction }
  );

  await ConversationParticipant.update(
    { hiddenAt: null },
    { where: { conversationId }, transaction }
  );

  return msg;
};

const emitOfferRealtimeUpdates = async (offer, eventMessageId, offerEventName) => {
  const userIds = [offer.buyerId, offer.sellerId];

  if (eventMessageId) {
    const fullMessage = await Message.findByPk(eventMessageId, {
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name'],
        },
      ],
    });
    if (fullMessage) {
      emitConversationEvent(
        offer.conversationId,
        userIds,
        'message:new',
        fullMessage.toJSON ? fullMessage.toJSON() : fullMessage
      );
    }
  }

  emitConversationEvent(
    offer.conversationId,
    userIds,
    offerEventName,
    offer.toJSON ? offer.toJSON() : offer
  );
};

const formatOfferInclude = (includeHistory = false) => {
  const includes = [
    {
      model: Vehicle,
      as: 'vehicle',
      attributes: ['id', 'brand', 'model', 'year', 'price', 'location', 'listingStatus'],
      required: false,
    },
    {
      model: User,
      as: 'seller',
      attributes: ['id', 'name'],
    },
    {
      model: User,
      as: 'buyer',
      attributes: ['id', 'name'],
    },
  ];

  if (includeHistory) {
    includes.push({
      model: OfferHistory,
      as: 'history',
      include: [
        {
          model: User,
          as: 'actor',
          attributes: ['id', 'name'],
          required: false,
        },
      ],
    });
  }

  return includes;
};

const createOffer = async (userId, payload) => {
  const { conversationId, offeredPrice, purchaseMethod, notes } = payload;

  if (!PURCHASE_METHODS.includes(purchaseMethod)) {
    const error = new Error('Metode pembelian tidak valid (harus online atau cod)');
    error.statusCode = 400;
    throw error;
  }

  const price = Number(offeredPrice);
  if (!Number.isFinite(price) || price <= 0) {
    const error = new Error('Harga DealHarga harus lebih dari 0');
    error.statusCode = 400;
    throw error;
  }

  const { offerId, eventMessageId } = await sequelize.transaction(async (transaction) => {
    const conversation = await Conversation.findByPk(conversationId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!conversation) {
      const error = new Error('Percakapan tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (conversation.sellerId !== userId) {
      const error = new Error('Hanya penjual/pemilik listing yang dapat membuat penawaran DealHarga');
      error.statusCode = 403;
      throw error;
    }

    if (!conversation.vehicleId) {
      const error = new Error('Kendaraan pada percakapan ini sudah tidak tersedia');
      error.statusCode = 400;
      throw error;
    }

    const vehicle = await Vehicle.findByPk(conversation.vehicleId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!vehicle || vehicle.userId !== userId) {
      const error = new Error('Hanya pemilik listing yang dapat membuat penawaran');
      error.statusCode = 403;
      throw error;
    }

    if (vehicle.listingStatus !== 'active') {
      const error = new Error('Listing kendaraan sedang tidak aktif');
      error.statusCode = 409;
      throw error;
    }

    const existingActiveOffer = await DealOffer.findOne({
      where: {
        conversationId,
        status: { [Op.in]: ['pending', 'accepted'] },
      },
      transaction,
    });

    if (existingActiveOffer) {
      const error = new Error(
        existingActiveOffer.status === 'accepted'
          ? 'Sudah ada penawaran yang diterima pada percakapan ini'
          : 'Masih ada penawaran aktif (pending). Perbarui atau batalkan penawaran sebelumnya terlebih dahulu'
      );
      error.statusCode = 409;
      throw error;
    }

    const offer = await DealOffer.create(
      {
        conversationId,
        vehicleId: vehicle.id,
        sellerId: conversation.sellerId,
        buyerId: conversation.buyerId,
        offeredPrice: price,
        purchaseMethod,
        status: 'pending',
        notes: notes ?? null,
        version: 1,
      },
      { transaction }
    );

    await OfferHistory.create(
      {
        offerId: offer.id,
        actorId: userId,
        action: 'created',
        previousPrice: null,
        newPrice: price,
        previousMethod: null,
        newMethod: purchaseMethod,
        previousStatus: null,
        newStatus: 'pending',
        notes: notes ?? null,
      },
      { transaction }
    );

    const eventMsg = await postOfferEventMessage(
      conversationId,
      userId,
      `DealHarga dibuat: Rp ${price.toLocaleString('id-ID')} (${purchaseMethod.toUpperCase()})`,
      buildOfferMetadata(offer, 'created'),
      transaction
    );

    return { offerId: offer.id, eventMessageId: eventMsg.id };
  });

  const fullOffer = await getOfferById(userId, offerId);
  await emitOfferRealtimeUpdates(fullOffer, eventMessageId, 'offer:created');
  return fullOffer;
};

const getOffers = async (userId, filters = {}) => {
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
    if (!OFFER_STATUSES.includes(filters.status)) {
      const error = new Error('Status penawaran tidak valid');
      error.statusCode = 400;
      throw error;
    }
    where.status = filters.status;
  }

  if (filters.conversationId) {
    where.conversationId = filters.conversationId;
  }

  const result = await DealOffer.findAndCountAll({
    where,
    include: formatOfferInclude(false),
    distinct: true,
    limit,
    offset,
    order: [['createdAt', 'DESC']],
  });

  return {
    offers: result.rows,
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getOfferById = async (userId, offerId) => {
  const offer = await DealOffer.findByPk(offerId, {
    include: formatOfferInclude(true),
    order: [[{ model: OfferHistory, as: 'history' }, 'createdAt', 'ASC']],
  });

  if (!offer) {
    const error = new Error('Penawaran DealHarga tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (offer.buyerId !== userId && offer.sellerId !== userId) {
    const error = new Error('Anda tidak memiliki akses ke penawaran ini');
    error.statusCode = 403;
    throw error;
  }

  return offer;
};

const getOfferHistory = async (userId, offerId) => {
  const offer = await getOfferById(userId, offerId);
  return offer.history || [];
};

const updateOffer = async (userId, offerId, payload) => {
  const eventMessageId = await sequelize.transaction(async (transaction) => {
    const offer = await DealOffer.findByPk(offerId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!offer) {
      const error = new Error('Penawaran DealHarga tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (offer.sellerId !== userId) {
      const error = new Error('Hanya penjual yang dapat mengubah penawaran');
      error.statusCode = 403;
      throw error;
    }

    if (offer.status !== 'pending') {
      const error = new Error(
        `Penawaran dengan status '${offer.status}' tidak dapat diubah`
      );
      error.statusCode = 409;
      throw error;
    }

    const previousPrice = Number(offer.offeredPrice);
    const previousMethod = offer.purchaseMethod;

    const newPrice = payload.offeredPrice !== undefined
      ? Number(payload.offeredPrice)
      : previousPrice;
    const newMethod = payload.purchaseMethod !== undefined
      ? payload.purchaseMethod
      : previousMethod;
    const newNotes = payload.notes !== undefined ? payload.notes : offer.notes;

    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      const error = new Error('Harga DealHarga harus lebih dari 0');
      error.statusCode = 400;
      throw error;
    }

    if (!PURCHASE_METHODS.includes(newMethod)) {
      const error = new Error('Metode pembelian tidak valid');
      error.statusCode = 400;
      throw error;
    }

    await offer.update(
      {
        offeredPrice: newPrice,
        purchaseMethod: newMethod,
        notes: newNotes,
        version: offer.version + 1,
      },
      { transaction }
    );

    await OfferHistory.create(
      {
        offerId: offer.id,
        actorId: userId,
        action: 'updated',
        previousPrice,
        newPrice,
        previousMethod,
        newMethod,
        previousStatus: 'pending',
        newStatus: 'pending',
        notes: payload.notes ?? null,
      },
      { transaction }
    );

    const eventMsg = await postOfferEventMessage(
      offer.conversationId,
      userId,
      `DealHarga diperbarui: Rp ${newPrice.toLocaleString('id-ID')} (${newMethod.toUpperCase()})`,
      buildOfferMetadata(offer, 'updated', previousPrice, previousMethod),
      transaction
    );

    return eventMsg.id;
  });

  const fullOffer = await getOfferById(userId, offerId);
  await emitOfferRealtimeUpdates(fullOffer, eventMessageId, 'offer:updated');
  return fullOffer;
};

const cancelOffer = async (userId, offerId, notes = null) => {
  const eventMessageId = await sequelize.transaction(async (transaction) => {
    const offer = await DealOffer.findByPk(offerId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!offer) {
      const error = new Error('Penawaran DealHarga tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (offer.sellerId !== userId) {
      const error = new Error('Hanya penjual yang dapat membatalkan penawaran');
      error.statusCode = 403;
      throw error;
    }

    if (offer.status !== 'pending') {
      const error = new Error(
        `Penawaran dengan status '${offer.status}' tidak dapat dibatalkan`
      );
      error.statusCode = 409;
      throw error;
    }

    await offer.update(
      {
        status: 'cancelled',
        cancelledAt: new Date(),
      },
      { transaction }
    );

    await OfferHistory.create(
      {
        offerId: offer.id,
        actorId: userId,
        action: 'cancelled',
        previousPrice: Number(offer.offeredPrice),
        newPrice: Number(offer.offeredPrice),
        previousMethod: offer.purchaseMethod,
        newMethod: offer.purchaseMethod,
        previousStatus: 'pending',
        newStatus: 'cancelled',
        notes: notes ?? null,
      },
      { transaction }
    );

    const eventMsg = await postOfferEventMessage(
      offer.conversationId,
      userId,
      'DealHarga dibatalkan oleh penjual.',
      buildOfferMetadata(offer, 'cancelled', Number(offer.offeredPrice), offer.purchaseMethod),
      transaction
    );

    return eventMsg.id;
  });

  const fullOffer = await getOfferById(userId, offerId);
  await emitOfferRealtimeUpdates(fullOffer, eventMessageId, 'offer:updated');
  return fullOffer;
};

const acceptOffer = async (userId, offerId, notes = null) => {
  const eventMessageId = await sequelize.transaction(async (transaction) => {
    const offer = await DealOffer.findByPk(offerId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!offer) {
      const error = new Error('Penawaran DealHarga tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (offer.buyerId !== userId) {
      const error = new Error('Hanya pembeli yang dituju yang dapat menerima penawaran');
      error.statusCode = 403;
      throw error;
    }

    if (offer.status !== 'pending') {
      const error = new Error(
        `Penawaran dengan status '${offer.status}' tidak dapat diterima`
      );
      error.statusCode = 409;
      throw error;
    }

    if (offer.vehicleId) {
      const vehicle = await Vehicle.findByPk(offer.vehicleId, {
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      if (!vehicle || vehicle.listingStatus !== 'active') {
        const error = new Error('Kendaraan sudah tidak tersedia untuk dibeli');
        error.statusCode = 409;
        throw error;
      }
    }

    await offer.update(
      {
        status: 'accepted',
        respondedAt: new Date(),
      },
      { transaction }
    );

    await OfferHistory.create(
      {
        offerId: offer.id,
        actorId: userId,
        action: 'accepted',
        previousPrice: Number(offer.offeredPrice),
        newPrice: Number(offer.offeredPrice),
        previousMethod: offer.purchaseMethod,
        newMethod: offer.purchaseMethod,
        previousStatus: 'pending',
        newStatus: 'accepted',
        notes: notes ?? null,
      },
      { transaction }
    );

    const eventMsg = await postOfferEventMessage(
      offer.conversationId,
      userId,
      `DealHarga diterima: Rp ${Number(offer.offeredPrice).toLocaleString('id-ID')} (${offer.purchaseMethod.toUpperCase()})`,
      buildOfferMetadata(offer, 'accepted', Number(offer.offeredPrice), offer.purchaseMethod),
      transaction
    );

    return eventMsg.id;
  });

  const fullOffer = await getOfferById(userId, offerId);
  await emitOfferRealtimeUpdates(fullOffer, eventMessageId, 'offer:updated');
  return fullOffer;
};

const rejectOffer = async (userId, offerId, notes = null) => {
  const eventMessageId = await sequelize.transaction(async (transaction) => {
    const offer = await DealOffer.findByPk(offerId, {
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    if (!offer) {
      const error = new Error('Penawaran DealHarga tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    if (offer.buyerId !== userId) {
      const error = new Error('Hanya pembeli yang dituju yang dapat menolak penawaran');
      error.statusCode = 403;
      throw error;
    }

    if (offer.status !== 'pending') {
      const error = new Error(
        `Penawaran dengan status '${offer.status}' tidak dapat ditolak`
      );
      error.statusCode = 409;
      throw error;
    }

    await offer.update(
      {
        status: 'rejected',
        respondedAt: new Date(),
      },
      { transaction }
    );

    await OfferHistory.create(
      {
        offerId: offer.id,
        actorId: userId,
        action: 'rejected',
        previousPrice: Number(offer.offeredPrice),
        newPrice: Number(offer.offeredPrice),
        previousMethod: offer.purchaseMethod,
        newMethod: offer.purchaseMethod,
        previousStatus: 'pending',
        newStatus: 'rejected',
        notes: notes ?? null,
      },
      { transaction }
    );

    const eventMsg = await postOfferEventMessage(
      offer.conversationId,
      userId,
      'DealHarga ditolak oleh pembeli.',
      buildOfferMetadata(offer, 'rejected', Number(offer.offeredPrice), offer.purchaseMethod),
      transaction
    );

    return eventMsg.id;
  });

  const fullOffer = await getOfferById(userId, offerId);
  await emitOfferRealtimeUpdates(fullOffer, eventMessageId, 'offer:updated');
  return fullOffer;
};

module.exports = {
  createOffer,
  getOffers,
  getOfferById,
  getOfferHistory,
  updateOffer,
  cancelOffer,
  acceptOffer,
  rejectOffer,
};
