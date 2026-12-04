const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');

jest.mock('../src/services/youtubeService', () => ({
  searchTutorials: jest.fn(),
  getVideoDetails: jest.fn()
}));

const { searchTutorials, getVideoDetails } = require('../src/services/youtubeService');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/tutorials/search', () => {
  it('should return search results from YouTube', async () => {
    const mockResults = {
      videos: [
        {
          videoId: 'abc123',
          title: 'How to Ollie',
          channelName: 'Skate Channel',
          thumbnail: 'https://example.com/thumb.jpg',
          url: 'https://www.youtube.com/watch?v=abc123',
          publishedAt: '2024-01-01T00:00:00Z'
        }
      ],
      nextPageToken: 'nextToken',
      prevPageToken: null,
      totalResults: 100
    };

    searchTutorials.mockResolvedValue(mockResults);

    const response = await request(app)
      .get('/api/tutorials/search')
      .query({ q: 'ollie' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(mockResults);
    expect(searchTutorials).toHaveBeenCalledWith('ollie', { maxResults: 10, pageToken: undefined });
  });

  it('should return 400 for missing query', async () => {
    const response = await request(app)
      .get('/api/tutorials/search')
      .query({});

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Search query is required');
  });

  it('should handle maxResults and pageToken', async () => {
    searchTutorials.mockResolvedValue({ videos: [], nextPageToken: null, totalResults: 0 });

    await request(app)
      .get('/api/tutorials/search')
      .query({ q: 'kickflip', maxResults: '5', pageToken: 'someToken' });

    expect(searchTutorials).toHaveBeenCalledWith('kickflip', { maxResults: 5, pageToken: 'someToken' });
  });

  it('should handle YouTube API errors', async () => {
    const error = new Error('API Error');
    error.response = { status: 403 };
    searchTutorials.mockRejectedValue(error);

    const response = await request(app)
      .get('/api/tutorials/search')
      .query({ q: 'ollie' });

    expect(response.status).toBe(403);
  });
});

describe('GET /api/tutorials/:videoId', () => {
  it('should return video details', async () => {
    const mockVideo = {
      videoId: 'abc123',
      title: 'How to Ollie',
      channelName: 'Skate Channel',
      thumbnail: 'https://example.com/thumb.jpg',
      url: 'https://www.youtube.com/watch?v=abc123',
      duration: 'PT5M30S',
      viewCount: '10000',
      publishedAt: '2024-01-01T00:00:00Z'
    };

    getVideoDetails.mockResolvedValue(mockVideo);

    const response = await request(app)
      .get('/api/tutorials/abc123');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('video', mockVideo);
  });

  it('should return 404 for non-existent video', async () => {
    getVideoDetails.mockResolvedValue(null);

    const response = await request(app)
      .get('/api/tutorials/nonexistent');

    expect(response.status).toBe(404);
  });

  it('should handle YouTube API 400 error on search', async () => {
    const error = new Error('API Error');
    error.response = { status: 400 };
    searchTutorials.mockRejectedValue(error);

    const response = await request(app)
      .get('/api/tutorials/search')
      .query({ q: 'ollie' });

    expect(response.status).toBe(400);
  });
});