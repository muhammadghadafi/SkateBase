const { Spot, Category, Favorite, User } = require('../models');
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

class SpotController {
  static async list(req, res, next) {
    try {
      const { search, categoryId, lat, lng, radius, page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);

      const where = { isPublic: true };

      if (search) {
        where[Op.or] = [
          { name: { [Op.iLike]: `%${search}%` } },
          { description: { [Op.iLike]: `%${search}%` } },
          { address: { [Op.iLike]: `%${search}%` } }
        ];
      }

      if (categoryId && !isNaN(categoryId)) {
        where.categoryId = parseInt(categoryId);
      }

      let userId = null;
      if (req.loginInfo) {
        userId = req.loginInfo.userId;
      }

      const { count, rows: spots } = await Spot.findAndCountAll({
        where,
        include: [
          {
            model: Category,
            attributes: ['id', 'name']
          },
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'username']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: pageSize,
        offset
      });

      let favoriteSpotIds = new Set();
      if (userId) {
        const favorites = await Favorite.findAll({
          where: { userId },
          attributes: ['spotId']
        });
        favoriteSpotIds = new Set(favorites.map(f => f.spotId));
      }

      const spotsWithFavorites = spots.map(spot => ({
        ...spot.toJSON(),
        isFavorited: favoriteSpotIds.has(spot.id),
        favoriteCount: spot.Favorites ? spot.Favorites.length : 0
      }));

      res.status(200).json({
        totalSpots: count,
        totalPages: Math.ceil(count / pageSize),
        currentPage,
        spots: spotsWithFavorites
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      let userId = null;
      if (req.loginInfo) {
        userId = req.loginInfo.userId;
      }

      const spot = await Spot.findByPk(id, {
        include: [
          {
            model: Category,
            attributes: ['id', 'name', 'description']
          },
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'username', 'avatarUrl']
          }
        ]
      });

      if (!spot) {
        throw { name: 'NotFound', message: 'Spot not found' };
      }

      let isFavorited = false;
      if (userId) {
        const favorite = await Favorite.findOne({ where: { userId, spotId: id } });
        isFavorited = !!favorite;
      }

      const favoriteCount = await Favorite.count({ where: { spotId: id } });

      res.status(200).json({
        spot: {
          ...spot.toJSON(),
          isFavorited,
          favoriteCount
        }
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const { name, description, latitude, longitude, address, categoryId, imageUrl } = req.body;
      const userId = req.loginInfo.userId;

      const category = await Category.findByPk(categoryId);
      if (!category) {
        throw { name: 'NotFound', message: 'Category not found' };
      }

      const spot = await Spot.create({
        name,
        description,
        latitude,
        longitude,
        address,
        categoryId,
        imageUrl,
        createdBy: userId,
        isPublic: true
      });

      const createdSpot = await Spot.findByPk(spot.id, {
        include: [
          { model: Category, attributes: ['id', 'name'] },
          { model: User, as: 'creator', attributes: ['id', 'username'] }
        ]
      });

      res.status(201).json({
        message: 'Spot created successfully',
        spot: createdSpot
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, latitude, longitude, address, categoryId, imageUrl } = req.body;

      const spot = req.resource;

      if (categoryId) {
        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw { name: 'NotFound', message: 'Category not found' };
        }
      }

      await spot.update({
        name: name ?? spot.name,
        description: description ?? spot.description,
        latitude: latitude ?? spot.latitude,
        longitude: longitude ?? spot.longitude,
        address: address ?? spot.address,
        categoryId: categoryId ?? spot.categoryId,
        imageUrl: imageUrl ?? spot.imageUrl
      });

      const updatedSpot = await Spot.findByPk(spot.id, {
        include: [
          { model: Category, attributes: ['id', 'name'] },
          { model: User, as: 'creator', attributes: ['id', 'username'] }
        ]
      });

      res.status(200).json({
        message: 'Spot updated successfully',
        spot: updatedSpot
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const spot = req.resource;
      await spot.destroy();

      res.status(200).json({
        message: 'Spot deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = SpotController;