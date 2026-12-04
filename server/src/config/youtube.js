require('dotenv').config();
const axios = require('axios');

const youtubeClient = axios.create({
  baseURL: 'https://www.googleapis.com/youtube/v3',
  params: {
    key: process.env.YOUTUBE_API_KEY
  }
});

module.exports = youtubeClient;