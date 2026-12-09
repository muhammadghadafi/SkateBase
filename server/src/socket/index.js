const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const { User } = require('../models');

const MAX_MESSAGES = 50;

// Pesan crew chat disimpan di memory (hilang kalau server restart)
const messages = [];

// Cari user dari token yang dikirim client lewat socket.auth
async function findSocketUser(token) {
  try {
    if (!token) return null;
    const { id } = verifyToken(token);
    const user = await User.findByPk(id, { attributes: ['id', 'username', 'displayName', 'avatarUrl'] });
    return user ? user.toJSON() : null;
  } catch (error) {
    return null;
  }
}

function initSocket(server, allowedOrigins) {
  // Setup socket server
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins
    }
  });

  io.on('connection', async (socket) => {
    // socket.handshake.auth -> data yang di-set client sebelum socket.connect()
    socket.data.user = await findSocketUser(socket.handshake.auth.token);

    // online counter: kirim ke semua yang connect, termasuk diri sendiri
    io.emit('online:update', io.engine.clientsCount);

    // chat: kirim history ke user yang baru connect saja
    socket.emit('message:history', messages);

    // halaman chat bisa minta history lagi (misal dibuka setelah socket connect)
    socket.on('message:load', () => {
      socket.emit('message:history', messages);
    });

    socket.on('message:new', (text) => {
      const user = socket.data.user;
      const message = String(text || '').trim().slice(0, 500);
      if (!user || !message) return;

      const newMessage = {
        id: `${Date.now()}-${socket.id}`,
        from: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl
        },
        message,
        createdAt: new Date().toISOString()
      };

      messages.push(newMessage);
      if (messages.length > MAX_MESSAGES) messages.shift();

      // kirim ke semua yang connect, termasuk pengirim
      io.emit('message:update', newMessage);
    });

    socket.on('disconnect', () => {
      io.emit('online:update', io.engine.clientsCount);
    });
  });

  return io;
}

module.exports = initSocket;
