const { Favorite, Spot, Category, User } = require('../models');
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

class FavoriteController {
  static async list(req, res, next) {
    try {
      const { page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);
      const userId = req.loginInfo.userId;

      const { count, rows: favorites } = await Favorite.findAndCountAll({
        where: { userId },
        include: [
          {
            model: Spot,
            as: 'spot',
            include: [
              { model: Category, attributes: ['id', 'name'] },
              { model: User, as: 'creator', attributes: ['id', 'username'] }
            ]
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: pageSize,
        offset
      });

      const spots = favorites.map(f => ({
        ...f.spot.toJSON(),
        isFavorited: true
      }));

      res.status(200).json({
        totalFavorites: count,
        totalPages: Math.ceil(count / pageSize),
        currentPage,
        spots
      });
    } catch (err) {
      next(err);
    }
  }

  static async add(req, res, next) {
    try {
      const { spotId } = req.body;
      const userId = req.loginInfo.userId;

      const spot = await Spot.findByPk(spotId);
      if (!spot) {
        throw { name: 'NotFound', message: 'Spot not found' };
      }

      const existing = await Favorite.findOne({ where: { userId, spotId } });
      if (existing) {
        throw { name: 'BadRequest', message: 'Spot already in favorites' };
      }

      await Favorite.create({ userId, spotId });

      res.status(201).json({
        message: 'Spot added to favorites',
        spotId
      });
    } catch (err) {
      next(err);
    }
  }

  static async remove(req, res, next) {
    try {
      const { spotId } = req.params;
      const userId = req.loginInfo.userId;

      const favorite = await Favorite.findOne({ where: { userId, spotId } });
      if (!favorite) {
        throw { name: 'NotFound', message: 'Favorite not found' };
      }

      await favorite.destroy();

      res.status(200).json({
        message: 'Spot removed from favorites',
        spotId
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = FavoriteController;