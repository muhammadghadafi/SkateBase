const { searchTutorials, getVideoDetails } = require('../src/services/youtubeService');

jest.mock('../src/config/youtube', () => ({
  get: jest.fn()
}));

const youtubeClient = require('../src/config/youtube');

describe('youtubeService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('searchTutorials', () => {
    it('should search tutorials and transform response', async () => {
const mockResponse = {
      data: {
        items: [
          {
            id: { videoId: 'abc123' },
            snippet: {
              title: 'How to Ollie',
              channelTitle: 'Skate Channel',
              thumbnails: {
                high: { url: 'https://example.com/high.jpg' },
                medium: { url: 'https://example.com/medium.jpg' },
                default: { url: 'https://example.com/default.jpg' }
              },
              publishedAt: '2024-01-01T00:00:00Z'
            }
          },
          {
            id: { videoId: 'def456' },
            snippet: {
              title: 'Kickflip Tutorial',
              channelTitle: 'Pro Skater',
              thumbnails: {
                default: { url: 'https://example.com/default2.jpg' }
              },
              publishedAt: '2024-01-02T00:00:00Z'
            }
          }
        ],
        nextPageToken: 'nextToken123',
        prevPageToken: 'prevToken123',
        pageInfo: { totalResults: 100 }
      }
    };

    const durationsResponse = {
      data: {
        items: [
          { id: 'abc123', contentDetails: { duration: 'PT5M30S' } },
          { id: 'def456', contentDetails: { duration: 'PT2M0S' } }
        ]
      }
    };

    youtubeClient.get
      .mockResolvedValueOnce(mockResponse)
      .mockResolvedValueOnce(durationsResponse);

    const result = await searchTutorials('ollie', { maxResults: 10, pageToken: 'token123' });

    expect(result.videos).toHaveLength(1);
    expect(result.videos[0]).toEqual({
      videoId: 'abc123',
      title: 'How to Ollie',
      channelName: 'Skate Channel',
      thumbnail: 'https://example.com/high.jpg',
      url: 'https://www.youtube.com/watch?v=abc123',
      publishedAt: '2024-01-01T00:00:00Z',
      durationSeconds: 330
    });
    expect(result.nextPageToken).toBe('nextToken123');
    expect(result.prevPageToken).toBe('prevToken123');
    expect(result.totalResults).toBe(100);

    expect(youtubeClient.get).toHaveBeenCalledWith('/search', {
      params: {
        part: 'snippet',
        type: 'video',
        videoCategoryId: '17',
        q: 'ollie skateboard tutorial',
        maxResults: 10,
        pageToken: 'token123',
        order: 'relevance'
      }
    });
    expect(youtubeClient.get).toHaveBeenCalledWith('/videos', {
      params: { part: 'contentDetails', id: 'abc123,def456' }
    });
  });

    it('should use default maxResults when not provided', async () => {
      youtubeClient.get.mockResolvedValue({
        data: { items: [], nextPageToken: null, prevPageToken: null, pageInfo: { totalResults: 0 } }
      });

      await searchTutorials('kickflip');

      expect(youtubeClient.get).toHaveBeenCalledWith('/search', {
        params: expect.objectContaining({ maxResults: 10 })
      });
    });

    it('should cap maxResults at 50', async () => {
      youtubeClient.get.mockResolvedValue({
        data: { items: [], nextPageToken: null, prevPageToken: null, pageInfo: { totalResults: 0 } }
      });

      await searchTutorials('heelflip', { maxResults: 100 });

      expect(youtubeClient.get).toHaveBeenCalledWith('/search', {
        params: expect.objectContaining({ maxResults: 50 })
      });
    });

    it('should handle missing thumbnails', async () => {
      youtubeClient.get.mockResolvedValue({
        data: {
          items: [
            {
              id: { videoId: 'abc123' },
              snippet: {
                title: 'No Thumbnail Video',
                channelTitle: 'Test Channel',
                thumbnails: {},
                publishedAt: '2024-01-01T00:00:00Z'
              }
            }
          ],
          nextPageToken: null,
          prevPageToken: null,
          pageInfo: { totalResults: 1 }
        }
      });

      const result = await searchTutorials('test');

      expect(result.videos[0].thumbnail).toBeUndefined();
    });

    it('should handle YouTube API errors', async () => {
      const error = new Error('API Error');
      error.response = { status: 403 };
      youtubeClient.get.mockRejectedValue(error);

      await expect(searchTutorials('ollie')).rejects.toThrow('API Error');
    });

    it('should handle network errors', async () => {
      youtubeClient.get.mockRejectedValue(new Error('Network Error'));

      await expect(searchTutorials('ollie')).rejects.toThrow('Network Error');
    });

    it('should handle empty response', async () => {
      youtubeClient.get.mockResolvedValue({
        data: { items: [], nextPageToken: null, prevPageToken: null, pageInfo: { totalResults: 0 } }
      });

      const result = await searchTutorials('nonexistenttrick');

      expect(result.videos).toHaveLength(0);
      expect(result.totalResults).toBe(0);
    });
  });

  describe('getVideoDetails', () => {
    it('should get video details and transform response', async () => {
      const mockResponse = {
        data: {
          items: [
            {
              id: 'abc123',
              snippet: {
                title: 'How to Ollie',
                channelTitle: 'Skate Channel',
                thumbnails: {
                  medium: { url: 'https://example.com/medium.jpg' }
                },
                publishedAt: '2024-01-01T00:00:00Z'
              },
              contentDetails: { duration: 'PT5M30S' },
              statistics: { viewCount: '10000' }
            }
          ]
        }
      };

      youtubeClient.get.mockResolvedValue(mockResponse);

      const result = await getVideoDetails('abc123');

      expect(result).toEqual({
        videoId: 'abc123',
        title: 'How to Ollie',
        channelName: 'Skate Channel',
        thumbnail: 'https://example.com/medium.jpg',
        url: 'https://www.youtube.com/watch?v=abc123',
        duration: 'PT5M30S',
        viewCount: '10000',
        publishedAt: '2024-01-01T00:00:00Z'
      });

      expect(youtubeClient.get).toHaveBeenCalledWith('/videos', {
        params: {
          part: 'snippet,contentDetails,statistics',
          id: 'abc123'
        }
      });
    });

    it('should return null for non-existent video', async () => {
      youtubeClient.get.mockResolvedValue({ data: { items: [] } });

      const result = await getVideoDetails('nonexistent');

      expect(result).toBeNull();
    });

    it('should handle missing optional fields', async () => {
      youtubeClient.get.mockResolvedValue({
        data: {
          items: [
            {
              id: 'abc123',
              snippet: {
                title: 'Minimal Video',
                channelTitle: 'Test',
                thumbnails: {},
                publishedAt: '2024-01-01T00:00:00Z'
              }
            }
          ]
        }
      });

      const result = await getVideoDetails('abc123');

      expect(result.duration).toBeUndefined();
      expect(result.viewCount).toBeUndefined();
      expect(result.thumbnail).toBeUndefined();
    });

    it('should handle API errors', async () => {
      const error = new Error('API Error');
      error.response = { status: 404 };
      youtubeClient.get.mockRejectedValue(error);

      await expect(getVideoDetails('abc123')).rejects.toThrow('API Error');
    });
  });
});