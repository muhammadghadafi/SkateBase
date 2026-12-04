const { Category } = require('../models');

class CategoryController {
  static async list(req, res, next) {
    try {
      const categories = await Category.findAll({
        order: [['name', 'ASC']]
      });

      res.status(200).json({ categories });
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const category = await Category.findByPk(id);

      if (!category) {
        throw { name: 'NotFound', message: 'Category not found' };
      }

      res.status(200).json({ category });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = CategoryController;