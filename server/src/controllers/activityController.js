const { Activity, Category } = require('../models');
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

const withCategory = (attributes = ['id', 'name']) => [{ model: Category, attributes }];

async function ensureCategory(categoryId) {
  if (categoryId && !(await Category.findByPk(categoryId))) {
    throw { name: 'NotFound', message: 'Category not found' };
  }
}

class ActivityController {
  static async list(req, res, next) {
    try {
      const { dateFrom, dateTo, trick, page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);

      const where = { userId: req.loginInfo.userId };
      if (dateFrom || dateTo) {
        where.date = {};
        if (dateFrom) where.date[Op.gte] = dateFrom;
        if (dateTo) where.date[Op.lte] = dateTo;
      }
      if (trick) {
        where.trickName = { [Op.iLike]: `%${trick}%` };
      }

      const { count, rows: activities } = await Activity.findAndCountAll({
        where,
        include: withCategory(),
        order: [['date', 'DESC'], ['createdAt', 'DESC']],
        limit: pageSize,
        offset
      });

      res.status(200).json({
        totalActivities: count,
        totalPages: Math.ceil(count / pageSize),
        currentPage,
        activities
      });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const activity = await Activity.findOne({
        where: { id: req.params.id, userId: req.loginInfo.userId },
        include: withCategory(['id', 'name', 'description'])
      });

      if (!activity) {
        throw { name: 'NotFound', message: 'Activity not found' };
      }

      res.status(200).json({ activity });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const { date, trickName, categoryId, durationMinutes, notes, rating, videoUrl } = req.body;

      await ensureCategory(categoryId);

      const activity = await Activity.create({
        date,
        trickName,
        categoryId,
        durationMinutes,
        notes,
        rating,
        videoUrl,
        userId: req.loginInfo.userId
      });

      res.status(201).json({
        message: 'Activity created successfully',
        activity: await Activity.findByPk(activity.id, { include: withCategory() })
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { date, trickName, categoryId, durationMinutes, notes, rating, videoUrl } = req.body;
      const activity = req.resource;

      await ensureCategory(categoryId);

      await activity.update({
        date: date ?? activity.date,
        trickName: trickName ?? activity.trickName,
        categoryId: categoryId ?? activity.categoryId,
        durationMinutes: durationMinutes ?? activity.durationMinutes,
        notes: notes ?? activity.notes,
        rating: rating ?? activity.rating,
        videoUrl: videoUrl ?? activity.videoUrl
      });

      res.status(200).json({
        message: 'Activity updated successfully',
        activity: await Activity.findByPk(activity.id, { include: withCategory() })
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      await req.resource.destroy();
      res.status(200).json({ message: 'Activity deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ActivityController;
