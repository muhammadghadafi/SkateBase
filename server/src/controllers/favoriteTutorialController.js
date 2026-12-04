const { FavoriteTutorial } = require('../models');
const { generateError } = require('../utils/helpers');

class FavoriteTutorialController {
  static async list(req, res, next) {
    try {
      const tutorials = await FavoriteTutorial.findAll({
        where: { userId: req.loginInfo.userId },
        order: [['createdAt', 'DESC']]
      });
      res.status(200).json({ tutorials });
    } catch (err) {
      next(err);
    }
  }

  static async add(req, res, next) {
    try {
      const { videoId, title, thumbnailUrl, channelTitle, videoUrl, duration } = req.body;
      if (!videoId || !title || !videoUrl) {
        throw generateError('BadRequest', 'Video details are required');
      }
      const existing = await FavoriteTutorial.findOne({
        where: { userId: req.loginInfo.userId, videoId }
      });
      if (existing) {
        throw generateError('BadRequest', 'Tutorial already in favorites');
      }
      const tutorial = await FavoriteTutorial.create({
        userId: req.loginInfo.userId,
        videoId,
        title,
        thumbnailUrl: thumbnailUrl || null,
        channelTitle: channelTitle || null,
        videoUrl,
        duration: Number.isInteger(duration) ? duration : null
      });
      res.status(201).json({ tutorial });
    } catch (err) {
      next(err);
    }
  }

  static async remove(req, res, next) {
    try {
      const tutorial = await FavoriteTutorial.findOne({
        where: { userId: req.loginInfo.userId, videoId: req.params.videoId }
      });
      if (!tutorial) {
        throw generateError('NotFound', 'Tutorial favorite not found');
      }
      await tutorial.destroy();
      res.status(200).json({ message: 'Tutorial removed from favorites', videoId: tutorial.videoId });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = FavoriteTutorialController;