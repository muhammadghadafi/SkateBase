const { Spot, Activity, Favorite } = require('../models');

// How to load each protected resource and who owns it.
const RESOURCES = {
  spot: {
    label: 'Spot',
    find: ({ id }) => Spot.findByPk(id),
    ownerId: (spot) => spot.createdBy
  },
  activity: {
    label: 'Activity',
    find: ({ id }) => Activity.findByPk(id),
    ownerId: (activity) => activity.userId
  },
  favorite: {
    label: 'Favorite',
    find: ({ spotId }, userId) => Favorite.findOne({ where: { userId, spotId } }),
    ownerId: (favorite) => favorite.userId
  }
};

// Loads the resource into req.resource when the user owns it (or is admin).
// Responds 404 rather than 403 so other users' ids are not revealed.
const authorization = (resourceType) => async (req, res, next) => {
  try {
    const config = RESOURCES[resourceType];
    if (!config) throw { name: 'BadRequest', message: 'Invalid resource type' };

    const { userId, role } = req.loginInfo;
    const resource = await config.find(req.params, userId);

    if (!resource || (config.ownerId(resource) !== userId && role !== 'admin')) {
      throw { name: 'NotFound', message: `${config.label} not found` };
    }

    req.resource = resource;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = authorization;
