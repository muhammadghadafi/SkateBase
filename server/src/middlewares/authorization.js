const { Spot, Activity, Favorite } = require('../models');

const authorization = (resourceType) => {
  return async (req, res, next) => {
    try {
      const { userId, role } = req.loginInfo;
      const { id, spotId } = req.params;

      let resource;

      switch (resourceType) {
        case 'spot':
          resource = await Spot.findByPk(id);
          if (!resource) {
            throw { name: 'NotFound', message: 'Spot not found' };
          }
          if (resource.createdBy !== userId && role !== 'admin') {
            throw { name: 'NotFound', message: 'Spot not found' };
          }
          break;

        case 'activity':
          resource = await Activity.findByPk(id);
          if (!resource) {
            throw { name: 'NotFound', message: 'Activity not found' };
          }
          if (resource.userId !== userId && role !== 'admin') {
            throw { name: 'NotFound', message: 'Activity not found' };
          }
          break;

        case 'favorite':
          resource = await Favorite.findOne({ where: { userId, spotId } });
          if (!resource) {
            throw { name: 'NotFound', message: 'Favorite not found' };
          }
          break;

        default:
          throw { name: 'BadRequest', message: 'Invalid resource type' };
      }

      req.resource = resource;
      next();
    } catch (err) {
      next(err);
    }
  };
};

module.exports = authorization;