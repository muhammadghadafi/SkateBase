const { Activity, Category, User } = require('../models');
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

class ActivityController {
  static async list(req, res, next) {
    try {
      const { dateFrom, dateTo, trick, page, limit } = req.query;
      const { currentPage, pageSize, offset } = paginate(page, limit);
      const userId = req.loginInfo.userId;

      const where = { userId };

      if (dateFrom) {
        where.date = { ...where.date, [Op.gte]: dateFrom };
      }
      if (dateTo) {
        where.date = { ...where.date, [Op.lte]: dateTo };
      }
      if (trick) {
        where.trickName = { [Op.iLike]: `%${trick}%` };
      }

      const { count, rows: activities } = await Activity.findAndCountAll({
        where,
        include: [
          {
            model: Category,
            attributes: ['id', 'name']
          }
        ],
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
      const { id } = req.params;
      const userId = req.loginInfo.userId;

      const activity = await Activity.findOne({
        where: { id, userId },
        include: [
          {
            model: Category,
            attributes: ['id', 'name', 'description']
          }
        ]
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
      const userId = req.loginInfo.userId;

      if (categoryId) {
        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw { name: 'NotFound', message: 'Category not found' };
        }
      }

      const activity = await Activity.create({
        date,
        trickName,
        categoryId,
        durationMinutes,
        notes,
        rating,
        videoUrl,
        userId
      });

      const createdActivity = await Activity.findByPk(activity.id, {
        include: [
          { model: Category, attributes: ['id', 'name'] }
        ]
      });

      res.status(201).json({
        message: 'Activity created successfully',
        activity: createdActivity
      });
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const { date, trickName, categoryId, durationMinutes, notes, rating, videoUrl } = req.body;

      const activity = req.resource;

      if (categoryId) {
        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw { name: 'NotFound', message: 'Category not found' };
        }
      }

      await activity.update({
        date: date ?? activity.date,
        trickName: trickName ?? activity.trickName,
        categoryId: categoryId ?? activity.categoryId,
        durationMinutes: durationMinutes ?? activity.durationMinutes,
        notes: notes ?? activity.notes,
        rating: rating ?? activity.rating,
        videoUrl: videoUrl ?? activity.videoUrl
      });

      const updatedActivity = await Activity.findByPk(activity.id, {
        include: [
          { model: Category, attributes: ['id', 'name'] }
        ]
      });

      res.status(200).json({
        message: 'Activity updated successfully',
        activity: updatedActivity
      });
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const activity = req.resource;
      await activity.destroy();

      res.status(200).json({
        message: 'Activity deleted successfully'
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ActivityController;