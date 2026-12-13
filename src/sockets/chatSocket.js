const { extractTokenFromHeaders, verifyAccessToken } = require('../middleware/authMiddleware');
const { appEvents, EVENTS } = require('../events/appEvents');

const DEFAULT_ROOM = 'general';

function normalizeRoom(room) {
  return typeof room === 'string' && room.trim() ? room.trim() : DEFAULT_ROOM;
}

/**
 * Registers Socket.IO authentication and real-time chat room handlers.
 * @param {import('socket.io').Server} io
 */
function registerChatSocket(io) {
  io.use((socket, next) => {
    const authToken = socket.handshake.auth && socket.handshake.auth.token;
    const token =
      (typeof authToken === 'string' && authToken.trim()) ||
      extractTokenFromHeaders(socket.handshake.headers);

    if (!token) {
      socket.user = null;
      return next();
    }

    try {
      socket.user = verifyAccessToken(token);
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    appEvents.emit(EVENTS.CHAT_CONNECTED, {
      socketId: socket.id,
      username: socket.user ? socket.user.username : null,
    });

    function joinRoom(roomName) {
      const room = normalizeRoom(roomName);
      if (socket.rooms.has(room)) {
        return room;
      }

      socket.join(room);
      console.log(`${socket.id} joined room ${room}`);
      appEvents.emit(EVENTS.CHAT_ROOM_JOINED, { socketId: socket.id, room });

      socket.to(room).emit('roomNotification', {
        room,
        message: `${(socket.user && socket.user.username) || socket.id} joined room ${room}`,
      });

      return room;
    }

    joinRoom(DEFAULT_ROOM);

    socket.on('joinRoom', (payload) => {
      const targetRoom = typeof payload === 'string' ? payload : payload && payload.room;
      const room = joinRoom(targetRoom);
      socket.emit('joinedRoom', { room });
    });

    socket.on('leaveRoom', (payload) => {
      const targetRoom = typeof payload === 'string' ? payload : payload && payload.room;
      const room = normalizeRoom(targetRoom);
      if (socket.rooms.has(room)) {
        socket.leave(room);
        console.log(`${socket.id} left room ${room}`);
      }
    });

    socket.on('chatMessage', (payload) => {
      const isStringPayload = typeof payload === 'string';
      const room = joinRoom(isStringPayload ? DEFAULT_ROOM : payload && payload.room);
      const rawMessage = isStringPayload ? payload : payload && payload.message;
      const text = typeof rawMessage === 'string' ? rawMessage.trim() : '';

      if (!text) {
        socket.emit('chatError', { message: 'Message text is required' });
        return;
      }

      const providedName =
        !isStringPayload && typeof payload?.username === 'string' ? payload.username.trim() : '';
      const sender = (socket.user && socket.user.username) || providedName || 'Anonymous';

      console.log(`[${room}] ${sender}: ${text}`);

      io.to(room).emit('chatMessage', {
        room,
        username: sender,
        message: text,
        socketId: socket.id,
        timestamp: new Date().toISOString(),
      });

      appEvents.emit(EVENTS.CHAT_MESSAGE_SENT, {
        room,
        username: sender,
        socketId: socket.id,
      });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      appEvents.emit(EVENTS.CHAT_DISCONNECTED, { socketId: socket.id });
    });
  });
}

module.exports = { registerChatSocket };
