const youtubeClient = require('../config/youtube');

const transformVideo = (item) => ({
  videoId: item.id.videoId,
  title: item.snippet.title,
  channelName: item.snippet.channelTitle,
  thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
  url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
  publishedAt: item.snippet.publishedAt
});

const parseDurationSeconds = (iso) => {
  if (!iso || typeof iso !== 'string') return null;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return null;
  const h = parseInt(match[1] || '0', 10);
  const m = parseInt(match[2] || '0', 10);
  const s = parseInt(match[3] || '0', 10);
  return h * 3600 + m * 60 + s;
};

const fetchDurations = async (videoIds) => {
  if (!videoIds.length) return new Map();
  const response = await youtubeClient.get('/videos', {
    params: {
      part: 'contentDetails',
      id: videoIds.join(',')
    }
  });
  const map = new Map();
  for (const item of response.data.items || []) {
    map.set(item.id, parseDurationSeconds(item.contentDetails?.duration));
  }
  return map;
};

const searchTutorials = async (query, { maxResults = 10, pageToken = null } = {}) => {
  const params = {
    part: 'snippet',
    type: 'video',
    videoCategoryId: '17',
    q: `${query} skateboard tutorial`,
    maxResults: Math.min(50, Math.max(1, maxResults)),
    order: 'relevance'
  };

  if (pageToken) {
    params.pageToken = pageToken;
  }

  const response = await youtubeClient.get('/search', { params });
  const items = response.data.items || [];

  const durations = await fetchDurations(items.map((i) => i.id.videoId));

  const videos = items
    .map(transformVideo)
    .map((v) => ({ ...v, durationSeconds: durations.get(v.videoId) ?? null }))
    .filter((v) => v.durationSeconds === null || v.durationSeconds > 180);

  return {
    videos,
    nextPageToken: response.data.nextPageToken || null,
    prevPageToken: response.data.prevPageToken || null,
    totalResults: response.data.pageInfo?.totalResults || 0
  };
};

const getVideoDetails = async (videoId) => {
  const response = await youtubeClient.get('/videos', {
    params: {
      part: 'snippet,contentDetails,statistics',
      id: videoId
    }
  });

  if (!response.data.items.length) {
    return null;
  }

  const item = response.data.items[0];
  return {
    videoId: item.id,
    title: item.snippet.title,
    channelName: item.snippet.channelTitle,
    thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
    url: `https://www.youtube.com/watch?v=${item.id}`,
    duration: item.contentDetails?.duration,
    viewCount: item.statistics?.viewCount,
    publishedAt: item.snippet.publishedAt
  };
};

module.exports = { searchTutorials, getVideoDetails };