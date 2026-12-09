require('dotenv').config();

const express = require('express');
const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Dipakai juga oleh Socket.IO (lihat server.js)
app.set('allowedOrigins', allowedOrigins);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const { AVATAR_DIR, AVATAR_URL_PREFIX } = require('./middlewares/upload');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(AVATAR_URL_PREFIX, express.static(AVATAR_DIR));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

app.use(errorHandler);

module.exports = app;