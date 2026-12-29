'use strict';

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { ConversationParticipant } = require('../models');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let ioInstance = null;

const getRoomName = (conversationId) => `conversation:${conversationId}`;
const getUserRoomName = (userId) => `user:${userId}`;

const extractToken = (socket) => {
  const authToken = socket.handshake?.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.startsWith('Bearer ')
      ? authToken.slice(7).trim()
      : authToken.trim();
  }

  const headerAuth = socket.handshake?.headers?.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    return headerAuth.slice(7).trim();
  }

  return null;
};

const isParticipant = async (conversationId, userId) => {
  if (!UUID_REGEX.test(conversationId || '')) {
    return false;
  }

  const participant = await ConversationParticipant.findOne({
    where: { conversationId, userId },
    attributes: ['id'],
  });

  return Boolean(participant);
};

const initSocket = (httpServer) => {
  const corsOrigin = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
    : '*';

  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
      credentials: false,
    },
  });

  // JWT authentication middleware for all Socket.IO connections
  io.use((socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) {
        return next(new Error('Access token diperlukan'));
      }

      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.user = {
        id: decoded.id,
        email: decoded.email,
      };
      return next();
    } catch {
      return next(new Error('Access token tidak valid atau sudah kedaluwarsa'));
    }
  });

  io.on('connection', (socket) => {
    // Personal room for cross-screen / list realtime notifications
    socket.join(getUserRoomName(socket.user.id));

    socket.on('conversation:join', async (conversationId, ack) => {
      try {
        const allowed = await isParticipant(conversationId, socket.user.id);
        if (!allowed) {
          if (typeof ack === 'function') {
            ack({ ok: false, message: 'Anda tidak memiliki akses ke percakapan ini' });
          }
          return;
        }

        const room = getRoomName(conversationId);
        await socket.join(room);

        if (typeof ack === 'function') {
          ack({ ok: true, conversationId });
        }
      } catch {
        if (typeof ack === 'function') {
          ack({ ok: false, message: 'Gagal bergabung ke percakapan' });
        }
      }
    });

    socket.on('conversation:leave', async (conversationId, ack) => {
      if (UUID_REGEX.test(conversationId || '')) {
        await socket.leave(getRoomName(conversationId));
      }
      if (typeof ack === 'function') {
        ack({ ok: true, conversationId });
      }
    });

    socket.on('typing:start', (payload) => {
      const conversationId = typeof payload === 'string' ? payload : payload?.conversationId;
      if (!UUID_REGEX.test(conversationId || '')) return;

      const room = getRoomName(conversationId);
      if (!socket.rooms.has(room)) return;

      socket.to(room).emit('typing:start', {
        conversationId,
        userId: socket.user.id,
      });
    });

    socket.on('typing:stop', (payload) => {
      const conversationId = typeof payload === 'string' ? payload : payload?.conversationId;
      if (!UUID_REGEX.test(conversationId || '')) return;

      const room = getRoomName(conversationId);
      if (!socket.rooms.has(room)) return;

      socket.to(room).emit('typing:stop', {
        conversationId,
        userId: socket.user.id,
      });
    });
  });

  ioInstance = io;
  return io;
};

const getIO = () => ioInstance;

const emitConversationEvent = (conversationId, userIds = [], event, payload) => {
  if (!ioInstance) return;

  const rooms = [getRoomName(conversationId)];
  for (const uid of userIds) {
    if (uid) rooms.push(getUserRoomName(uid));
  }

  // Socket.IO deduplicates recipients automatically across multiple rooms
  ioInstance.to(rooms).emit(event, payload);
};

const closeSocket = async () => {
  if (!ioInstance) return;
  const io = ioInstance;
  ioInstance = null;
  await new Promise((resolve) => io.close(resolve));
};

module.exports = {
  initSocket,
  getIO,
  emitConversationEvent,
  closeSocket,
  getRoomName,
  getUserRoomName,
};
