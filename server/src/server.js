const { createServer } = require('node:http');
const app = require('./app');
const sequelize = require('./config/database');
const initSocket = require('./socket');

const PORT = process.env.PORT || 3000;

// Express + Socket.IO jalan di HTTP server yang sama
const server = createServer(app);
const io = initSocket(server, app.get('allowedOrigins'));

// Simpan io di app supaya controller bisa emit event (req.app.get('io'))
app.set('io', io);

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully');

    if (process.env.NODE_ENV !== 'test') {
      await sequelize.sync();
      console.log('Database synchronized');
    }

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
