const { verifyToken } = require('../utils/jwt');
const { User } = require('../models');

function readToken(req) {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.split(' ')[1] : null;
}

function findUser(token) {
  const { id } = verifyToken(token);
  return User.findByPk(id, { attributes: { exclude: ['password'] } });
}

function setLoginInfo(req, user) {
  req.loginInfo = { userId: user.id, email: user.email, role: user.role };
}

const authentication = async (req, res, next) => {
  try {
    const token = readToken(req);
    if (!token) throw { name: 'Unauthorized', message: 'Please login first' };

    const user = await findUser(token);
    if (!user) throw { name: 'Unauthorized', message: 'User not found' };

    setLoginInfo(req, user);
    next();
  } catch (err) {
    next(err);
  }
};

// Like authentication, but anonymous requests (or bad tokens) pass through.
const optionalAuthentication = async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      const user = await findUser(token);
      if (user) setLoginInfo(req, user);
    } catch {
      // Invalid token: treat the request as anonymous.
    }
  }
  next();
};

module.exports = { authentication, optionalAuthentication };
