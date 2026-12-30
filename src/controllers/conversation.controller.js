'use strict';

const conversationService = require('../services/conversation.service');

const startConversation = async (req, res, next) => {
  try {
    const conversation = await conversationService.startConversation(
      req.user.id,
      req.body.vehicleId
    );

    res.status(201).json({
      success: true,
      message: 'Percakapan berhasil dibuat atau dibuka kembali',
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

const getConversations = async (req, res, next) => {
  try {
    const result = await conversationService.getConversations(
      req.user.id,
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Daftar percakapan berhasil diambil',
      data: result.conversations,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getConversationById = async (req, res, next) => {
  try {
    const conversation = await conversationService.getConversationById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: 'Detail percakapan berhasil diambil',
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const message = await conversationService.sendMessage(
      req.user.id,
      req.params.id,
      req.body.content
    );

    res.status(201).json({
      success: true,
      message: 'Pesan berhasil dikirim',
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

const getMessages = async (req, res, next) => {
  try {
    const result = await conversationService.getMessages(
      req.user.id,
      req.params.id,
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Riwayat pesan berhasil diambil',
      data: result.messages,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const hideConversation = async (req, res, next) => {
  try {
    const result = await conversationService.hideConversation(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  startConversation,
  getConversations,
  getConversationById,
  sendMessage,
  getMessages,
  hideConversation,
};
