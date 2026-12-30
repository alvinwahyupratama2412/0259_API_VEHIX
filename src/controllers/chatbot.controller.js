'use strict';

const chatbotService = require('../services/chatbot.service');

const createSession = async (req, res, next) => {
  try {
    const session = await chatbotService.createSession(
      req.user.id,
      req.body?.title
    );

    res.status(201).json({
      success: true,
      message: 'Sesi chatbot berhasil dibuat',
      data: session,
    });
  } catch (error) {
    next(error);
  }
};

const getSessions = async (req, res, next) => {
  try {
    const result = await chatbotService.getSessions(req.user.id, req.query);

    res.status(200).json({
      success: true,
      message: 'Daftar sesi chatbot berhasil diambil',
      data: result.sessions,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getSessionMessages = async (req, res, next) => {
  try {
    const result = await chatbotService.getSessionMessages(
      req.user.id,
      req.params.id,
      req.query
    );

    res.status(200).json({
      success: true,
      message: 'Riwayat percakapan chatbot berhasil diambil',
      session: result.session,
      data: result.messages,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const result = await chatbotService.sendMessage(
      req.user.id,
      req.params.id,
      req.body.message
    );

    res.status(201).json({
      success: true,
      message: result.assistantMessage.metadata?.offTopicRefused
        ? 'Pertanyaan di luar topik aplikasi VEHIX ditolak dengan sopan'
        : 'Balasan chatbot berhasil dibuat',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteSession = async (req, res, next) => {
  try {
    const result = await chatbotService.deleteSession(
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
  createSession,
  getSessions,
  getSessionMessages,
  sendMessage,
  deleteSession,
};
