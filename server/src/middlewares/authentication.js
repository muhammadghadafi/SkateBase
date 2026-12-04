const { verifyToken } = require('../utils/jwt');
const { User } = require('../models');

const authentication = async (req, res, next) => {
  try {
    const { authorization } = req.headers;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw { name: 'Unauthorized', message: 'Please login first' };
    }

    const access_token = authorization.split(' ')[1];

    if (!access_token) {
      throw { name: 'Unauthorized', message: 'Please login first' };
    }

    const payload = verifyToken(access_token);

    const user = await User.findByPk(payload.id, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      throw { name: 'Unauthorized', message: 'User not found' };
    }

    req.loginInfo = {
      userId: user.id,
      email: user.email,
      role: user.role
    };

    next();
  } catch (err) {
    next(err);
  }
};

const optionalAuthentication = async (req, res, next) => {
  try {
    const { authorization } = req.headers;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return next();
    }

    const access_token = authorization.split(' ')[1];

    if (!access_token) {
      return next();
    }

    const payload = verifyToken(access_token);

    const user = await User.findByPk(payload.id, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return next();
    }

    req.loginInfo = {
      userId: user.id,
      email: user.email,
      role: user.role
    };

    next();
  } catch (err) {
    next();
  }
};

module.exports = { authentication, optionalAuthentication };