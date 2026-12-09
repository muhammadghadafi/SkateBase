const { Spot, Category, Favorite, User, sequelize } = require('../models');
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

const withRelations = (categoryAttrs = ['id', 'name'], creatorAttrs = ['id', 'username']) => [
  { model: Category, attributes: categoryAttrs },
  { model: User, as: 'creator', attributes: creatorAttrs }
];

async function ensureCategory(categoryId) {
  if (!(await Category.findByPk(categoryId))) {
    throw { name: 'NotFound', message: 'Category not found' };
  }
}

class SpotController {
  static async list(req, res, next) {
    try {
      const { search, categoryId, page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);
      const userId = req.loginInfo?.userId;

      const where = { isPublic: true };
      if (search) {
        where[Op.or] = ['name', 'description', 'address'].map((field) => ({
          [field]: { [Op.iLike]: `%${search}%` }
        }));
      }
      if (categoryId && !isNaN(categoryId)) {
        where.categoryId = parseInt(categoryId);
      }

      const { count, rows: spots } = await Spot.findAndCountAll({
        where,
        include: withRelations(),
        order: [['createdAt', 'DESC']],
        limit: pageSize,
        offset
      });

      const spotIds = spots.map((s) => s.id);
      const [counts, mine] = await Promise.all([
        Favorite.findAll({
          where: { spotId: spotIds },
          attributes: ['spotId', [sequelize.fn('COUNT', sequelize.col('userId')), 'total']],
          group: ['spotId'],
          raw: true
        }),
        userId ? Favorite.findAll({ where: { userId, spotId: spotIds }, attributes: ['spotId'] }) : []
      ]);

      const countBySpot = new Map(counts.map((c) => [c.spotId, Number(c.total)]));
      const favoritedIds = new Set(mine.map((f) => f.spotId));

      res.status(200).json({
        totalSpots: count,
        totalPages: Math.ceil(count / pageSize),
        currentPage,
        spots: spots.map((spot) => ({
          ...spot.toJSON(),
          isFavorited: favoritedIds.has(spot.id),
          favoriteCount: countBySpot.get(spot.id) || 0
        }))
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.loginInfo?.userId;

      const spot = await Spot.findByPk(id, {
        include: withRelations(['id', 'name', 'description'], ['id', 'username', 'avatarUrl'])
      });

      if (!spot) {
        throw { name: 'NotFound', message: 'Spot not found' };
      }

      const [favorite, favoriteCount] = await Promise.all([
        userId ? Favorite.findOne({ where: { userId, spotId: id } }) : null,
        Favorite.count({ where: { spotId: id } })
      ]);

      res.status(200).json({
        spot: { ...spot.toJSON(), isFavorited: !!favorite, favoriteCount }
      });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const { name, description, latitude, longitude, address, categoryId, imageUrl } = req.body;

      await ensureCategory(categoryId);

      const spot = await Spot.create({
        name,
        description,
        latitude,
        longitude,
        address,
        categoryId,
        imageUrl,
        createdBy: req.loginInfo.userId,
        isPublic: true
      });

      const newSpot = await Spot.findByPk(spot.id, { include: withRelations() });

      // realtime: kabari semua client kalau ada spot baru
      req.app.get('io')?.emit('spot:created', { id: newSpot.id, name: newSpot.name, createdBy: newSpot.createdBy });

      res.status(201).json({
        message: 'Spot created successfully',
        spot: newSpot
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { name, description, latitude, longitude, address, categoryId, imageUrl } = req.body;
      const spot = req.resource;

      if (categoryId) await ensureCategory(categoryId);

      await spot.update({
        name: name ?? spot.name,
        description: description ?? spot.description,
        latitude: latitude ?? spot.latitude,
        longitude: longitude ?? spot.longitude,
        address: address ?? spot.address,
        categoryId: categoryId ?? spot.categoryId,
        imageUrl: imageUrl ?? spot.imageUrl
      });

      res.status(200).json({
        message: 'Spot updated successfully',
        spot: await Spot.findByPk(spot.id, { include: withRelations() })
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      await req.resource.destroy();
      res.status(200).json({ message: 'Spot deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = SpotController;
