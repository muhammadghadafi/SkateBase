const { searchTutorials, getVideoDetails } = require('../services/youtubeService');

class TutorialController {
  static async search(req, res, next) {
    try {
      const { q, maxResults, pageToken } = req.query;

      if (!q || !q.trim()) {
        throw { name: 'BadRequest', message: 'Search query is required' };
      }

      const results = await searchTutorials(q.trim(), { 
        maxResults: maxResults ? parseInt(maxResults) : 10,
        pageToken 
      });

      res.status(200).json(results);
    } catch (err) {
      const status = err.response?.status;
      if (status === 403) {
        return next({ name: 'Forbidden', message: 'YouTube API quota exceeded or invalid key' });
      }
      if (status === 429) {
        return next({ name: 'TooManyRequests', message: 'YouTube API rate limit exceeded. Please try again later.' });
      }
      if (status === 400) {
        return next({ name: 'BadRequest', message: 'Invalid YouTube API request' });
      }
      next(err);
    }
  }

  static async getVideo(req, res, next) {
    try {
      const { videoId } = req.params;

      if (!videoId) {
        throw { name: 'BadRequest', message: 'Video ID is required' };
      }

      const video = await getVideoDetails(videoId);

      if (!video) {
        throw { name: 'NotFound', message: 'Video not found' };
      }

      res.status(200).json({ video });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = TutorialController;