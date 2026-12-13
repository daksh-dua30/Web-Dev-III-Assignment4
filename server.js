const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const env = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const app = require('./src/app');
const { registerChatSocket } = require('./src/sockets/chatSocket');

async function startServer() {
  try {
    env.validateEnv();
    await connectDB(env.mongodbUri);

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: env.corsOrigin,
        credentials: true,
      },
    });

    registerChatSocket(io);

    server.listen(env.port, () => {
      console.log(`[server] listening on http://localhost:${env.port}`);
    });

    let isShuttingDown = false;
    const shutdown = async (signal) => {
      if (isShuttingDown) return;
      isShuttingDown = true;

      console.log(`[server] ${signal} received, shutting down...`);
      io.close(async () => {
        try {
          await mongoose.connection.close();
        } finally {
          process.exit(0);
        }
      });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[server] Startup failed:', err.message);
    process.exit(1);
  }
}

startServer();
