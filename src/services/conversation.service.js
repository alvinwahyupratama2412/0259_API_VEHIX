'use strict';

const { Op } = require('sequelize');
const {
  Conversation,
  ConversationParticipant,
  Message,
  Vehicle,
  VehicleImage,
  User,
  UserProfile,
  sequelize,
} = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { emitConversationEvent } = require('../config/socket');

const buildDealActions = (message, currentUserId) => {
  if (message.messageType !== 'offer_event' || !message.metadata) {
    return null;
  }

  const meta = message.metadata;
  const isPending = meta.status === 'pending';
  const isBuyer = meta.buyerId === currentUserId;
  const isSeller = meta.sellerId === currentUserId;

  return {
    canAccept: Boolean(isPending && isBuyer),
    canReject: Boolean(isPending && isBuyer),
    canEdit: Boolean(isPending && isSeller),
    canCancel: Boolean(isPending && isSeller),
  };
};

const formatMessage = (message, currentUserId) => {
  const plain = message.toJSON ? message.toJSON() : message;
  return {
    ...plain,
    metadata: plain.metadata ?? null,
    dealActions: currentUserId ? buildDealActions(plain, currentUserId) : null,
  };
};

const userSafeAttributes = ['id', 'name'];

const buildConversationInclude = () => [
  {
    model: Vehicle,
    as: 'vehicle',
    attributes: ['id', 'brand', 'model', 'year', 'price', 'location', 'listingStatus'],
    include: [
      {
        model: VehicleImage,
        as: 'images',
        attributes: ['id', 'imageUrl'],
        required: false,
      },
    ],
    required: false,
  },
  {
    model: User,
    as: 'buyer',
    attributes: userSafeAttributes,
    include: [{ model: UserProfile, as: 'profile', attributes: ['avatarUrl', 'city'], required: false }],
  },
  {
    model: User,
    as: 'seller',
    attributes: userSafeAttributes,
    include: [{ model: UserProfile, as: 'profile', attributes: ['avatarUrl', 'city'], required: false }],
  },
];

const formatConversation = (conversation, currentUserId) => {
  const plain = conversation.toJSON ? conversation.toJSON() : conversation;
  const counterpart = plain.buyerId === currentUserId ? plain.seller : plain.buyer;

  return {
    id: plain.id,
    vehicleId: plain.vehicleId,
    buyerId: plain.buyerId,
    sellerId: plain.sellerId,
    role: plain.buyerId === currentUserId ? 'buyer' : 'seller',
    counterpart: counterpart
      ? {
          id: counterpart.id,
          name: counterpart.name,
          avatarUrl: counterpart.profile?.avatarUrl || null,
          city: counterpart.profile?.city || null,
        }
      : null,
    vehicle: plain.vehicle || null,
    lastMessageAt: plain.lastMessageAt,
    lastMessagePreview: plain.lastMessagePreview,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

const assertParticipant = async (conversationId, userId, options = {}) => {
  const participant = await ConversationParticipant.findOne({
    where: { conversationId, userId },
    transaction: options.transaction,
  });

  if (!participant) {
    const conversation = await Conversation.findByPk(conversationId, {
      attributes: ['id'],
      transaction: options.transaction,
    });

    if (!conversation) {
      const error = new Error('Percakapan tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const error = new Error('Anda tidak memiliki akses ke percakapan ini');
    error.statusCode = 403;
    throw error;
  }

  return participant;
};

const startConversation = async (buyerId, vehicleId) => {
  const vehicle = await Vehicle.findByPk(vehicleId);

  if (!vehicle) {
    const error = new Error('Kendaraan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  if (vehicle.listingStatus !== 'active') {
    const error = new Error('Kendaraan tidak tersedia untuk negosiasi');
    error.statusCode = 400;
    throw error;
  }

  const sellerId = vehicle.userId;

  if (sellerId === buyerId) {
    const error = new Error('Anda tidak dapat memulai percakapan dengan diri sendiri');
    error.statusCode = 400;
    throw error;
  }

  const conversationId = await sequelize.transaction(async (transaction) => {
    let conversation = await Conversation.findOne({
      where: {
        vehicleId: vehicle.id,
        buyerId,
        sellerId,
      },
      transaction,
    });

    const created = !conversation;
    if (!conversation) {
      conversation = await Conversation.create(
        {
          vehicleId: vehicle.id,
          buyerId,
          sellerId,
        },
        { transaction }
      );
    }

    const ensureParticipant = async (uid, role) => {
      const existing = await ConversationParticipant.findOne({
        where: { conversationId: conversation.id, userId: uid },
        transaction,
      });
      if (!existing) {
        await ConversationParticipant.create(
          {
            conversationId: conversation.id,
            userId: uid,
            role,
            hiddenAt: null,
          },
          { transaction }
        );
      }
      return existing;
    };

    const buyerParticipant = await ensureParticipant(buyerId, 'buyer');
    await ensureParticipant(sellerId, 'seller');

    // If buyer previously hid this conversation, unhide it when restarting
    if (!created && buyerParticipant && buyerParticipant.hiddenAt) {
      await buyerParticipant.update({ hiddenAt: null }, { transaction });
    }

    return conversation.id;
  });

  const fullConversation = await Conversation.findByPk(conversationId, {
    include: buildConversationInclude(),
  });

  return formatConversation(fullConversation, buyerId);
};

const getConversations = async (userId, filters = {}) => {
  const { page, limit, offset } = parsePagination(filters, 20, 50);

  const participantRows = await ConversationParticipant.findAll({
    where: {
      userId,
      hiddenAt: null,
    },
    attributes: ['conversationId'],
  });

  const visibleIds = participantRows.map((row) => row.conversationId);

  if (visibleIds.length === 0) {
    return {
      conversations: [],
      pagination: buildPaginationMeta(0, page, limit),
    };
  }

  const where = {
    id: { [Op.in]: visibleIds },
  };

  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    where[Op.or] = [
      { lastMessagePreview: { [Op.iLike]: term } },
      { '$vehicle.brand$': { [Op.iLike]: term } },
      { '$vehicle.model$': { [Op.iLike]: term } },
      { '$buyer.name$': { [Op.iLike]: term } },
      { '$seller.name$': { [Op.iLike]: term } },
    ];
  }

  const result = await Conversation.findAndCountAll({
    where,
    include: buildConversationInclude(),
    distinct: true,
    subQuery: false,
    limit,
    offset,
    order: [
      ['lastMessageAt', 'DESC NULLS LAST'],
      ['updatedAt', 'DESC'],
    ],
  });

  return {
    conversations: result.rows.map((conv) => formatConversation(conv, userId)),
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const getConversationById = async (userId, conversationId) => {
  await assertParticipant(conversationId, userId);

  const conversation = await Conversation.findByPk(conversationId, {
    include: buildConversationInclude(),
  });

  if (!conversation) {
    const error = new Error('Percakapan tidak ditemukan');
    error.statusCode = 404;
    throw error;
  }

  return formatConversation(conversation, userId);
};

const sendMessage = async (userId, conversationId, content, messageType = 'text', metadata = null) => {
  const trimmed = content.trim();
  if (!trimmed) {
    const error = new Error('Isi pesan tidak boleh kosong');
    error.statusCode = 400;
    throw error;
  }

  const { createdMessage, conversation } = await sequelize.transaction(async (transaction) => {
    await assertParticipant(conversationId, userId, { transaction });

    const conv = await Conversation.findByPk(conversationId, {
      attributes: ['id', 'buyerId', 'sellerId'],
      transaction,
    });

    const msg = await Message.create(
      {
        conversationId,
        senderId: userId,
        content: trimmed,
        messageType,
        metadata: metadata || null,
      },
      { transaction }
    );

    await Conversation.update(
      {
        lastMessageAt: msg.createdAt,
        lastMessagePreview: trimmed.slice(0, 250),
      },
      { where: { id: conversationId }, transaction }
    );

    // Unhide conversation for all participants so recipient sees new message
    await ConversationParticipant.update(
      { hiddenAt: null },
      { where: { conversationId }, transaction }
    );

    return { createdMessage: msg, conversation: conv };
  });

  const fullMessage = await Message.findByPk(createdMessage.id, {
    include: [
      {
        model: User,
        as: 'sender',
        attributes: ['id', 'name'],
      },
    ],
  });

  const plainMessage = formatMessage(fullMessage, null);

  if (conversation) {
    emitConversationEvent(
      conversationId,
      [conversation.buyerId, conversation.sellerId],
      'message:new',
      plainMessage
    );
  }

  return formatMessage(fullMessage, userId);
};

const getMessages = async (userId, conversationId, filters = {}) => {
  await assertParticipant(conversationId, userId);

  const { page, limit, offset } = parsePagination(filters, 50, 100);

  const result = await Message.findAndCountAll({
    where: { conversationId },
    include: [
      {
        model: User,
        as: 'sender',
        attributes: ['id', 'name'],
      },
    ],
    limit,
    offset,
    order: [['createdAt', 'ASC']],
  });

  // Update reader's lastReadAt timestamp
  await ConversationParticipant.update(
    { lastReadAt: new Date() },
    { where: { conversationId, userId } }
  );

  return {
    messages: result.rows.map((msg) => formatMessage(msg, userId)),
    pagination: buildPaginationMeta(result.count, page, limit),
  };
};

const hideConversation = async (userId, conversationId) => {
  const participant = await assertParticipant(conversationId, userId);

  await participant.update({ hiddenAt: new Date() });

  return { message: 'Percakapan berhasil dihapus dari daftar chat Anda' };
};

module.exports = {
  startConversation,
  getConversations,
  getConversationById,
  sendMessage,
  getMessages,
  hideConversation,
  assertParticipant,
  buildDealActions,
};
