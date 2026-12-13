const EventEmitter = require('events');

class AppEventEmitter extends EventEmitter {}

const EVENTS = Object.freeze({
  USER_REGISTERED: 'user:registered',
  USER_LOGGED_IN: 'user:loggedIn',
  NOTE_CREATED: 'note:created',
  NOTE_UPDATED: 'note:updated',
  NOTE_DELETED: 'note:deleted',
  CHAT_CONNECTED: 'chat:connected',
  CHAT_ROOM_JOINED: 'chat:roomJoined',
  CHAT_MESSAGE_SENT: 'chat:messageSent',
  CHAT_DISCONNECTED: 'chat:disconnected',
});

const appEvents = new AppEventEmitter();

appEvents.on(EVENTS.USER_REGISTERED, ({ id, username, role }) => {
  console.log(`[event] ${EVENTS.USER_REGISTERED}: ${username} (${id}, role=${role})`);
});

appEvents.on(EVENTS.USER_LOGGED_IN, ({ id, username, role }) => {
  console.log(`[event] ${EVENTS.USER_LOGGED_IN}: ${username} (${id}, role=${role})`);
});

appEvents.on(EVENTS.NOTE_CREATED, ({ noteId, title, owner }) => {
  console.log(`[event] ${EVENTS.NOTE_CREATED}: "${title}" (${noteId}) by ${owner}`);
});

appEvents.on(EVENTS.NOTE_UPDATED, ({ noteId, updatedBy }) => {
  console.log(`[event] ${EVENTS.NOTE_UPDATED}: ${noteId} by ${updatedBy}`);
});

appEvents.on(EVENTS.NOTE_DELETED, ({ noteId, deletedBy }) => {
  console.log(`[event] ${EVENTS.NOTE_DELETED}: ${noteId} by ${deletedBy}`);
});

appEvents.on(EVENTS.CHAT_CONNECTED, ({ socketId, username }) => {
  const actor = username ? ` (${username})` : '';
  console.log(`[event] ${EVENTS.CHAT_CONNECTED}: ${socketId}${actor}`);
});

appEvents.on(EVENTS.CHAT_ROOM_JOINED, ({ socketId, room }) => {
  console.log(`[event] ${EVENTS.CHAT_ROOM_JOINED}: ${socketId} -> ${room}`);
});

appEvents.on(EVENTS.CHAT_MESSAGE_SENT, ({ room, username }) => {
  console.log(`[event] ${EVENTS.CHAT_MESSAGE_SENT}: [${room}] from ${username}`);
});

appEvents.on(EVENTS.CHAT_DISCONNECTED, ({ socketId }) => {
  console.log(`[event] ${EVENTS.CHAT_DISCONNECTED}: ${socketId}`);
});

appEvents.on('error', (err) => {
  console.error('[event] EventEmitter error:', err.message);
});

module.exports = {
  appEvents,
  EVENTS,
};
