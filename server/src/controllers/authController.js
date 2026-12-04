const { OAuth2Client } = require('google-auth-library');
const { User } = require('../models');
const { signToken } = require('../utils/jwt');
const { compare } = require('../utils/bcrypt');
const { generateError } = require('../utils/helpers');
const { saveAvatar, deleteManagedAvatar } = require('../middlewares/upload');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function buildUserResponse(user) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName || user.username,
    avatarUrl: user.avatarUrl,
    role: user.role,
    skillLevel: user.skillLevel,
    preferredTricks: user.preferredTricks,
    googleId: user.googleId,
    createdAt: user.createdAt
  };
}

class AuthController {
  static async register(req, res, next) {
    try {
      const { fullName, email, password } = req.body;

      if (!email || !email.trim()) {
        throw generateError('BadRequest', 'Email is required');
      }
      if (!password || password.length < 5) {
        throw generateError('BadRequest', 'Password must be at least 5 characters');
      }

      const existing = await User.findOne({ where: { email: email.trim() } });
      if (existing) {
        throw generateError('BadRequest', 'Email already registered');
      }

      const baseUsername = email.trim().split('@')[0];
      let username = baseUsername;
      let counter = 1;
      while (await User.findOne({ where: { username } })) {
        username = `${baseUsername}${counter}`;
        counter++;
      }

      // Password is hashed by the User.beforeCreate hook (bcrypt).
      const user = await User.create({
        email: email.trim(),
        username,
        password,
        role: 'user',
        skillLevel: 'beginner'
      });

      const access_token = signToken({
        id: user.id,
        email: user.email,
        role: user.role
      });

      res.status(201).json({
        access_token,
        user: buildUserResponse(user)
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw generateError('BadRequest', 'Email and password are required');
      }

      const user = await User.findOne({ where: { email: email.trim() } });

      if (!user || !user.password || !compare(password, user.password)) {
        throw generateError('Unauthorized', 'Invalid email or password');
      }

      const access_token = signToken({
        id: user.id,
        email: user.email,
        role: user.role
      });

      res.status(200).json({
        access_token,
        user: buildUserResponse(user)
      });
    } catch (err) {
      next(err);
    }
  }

  static async googleLogin(req, res, next) {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        throw generateError('BadRequest', 'ID token is required');
      }

      const ticket = await client.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });

      const payload = ticket.getPayload();
      const { sub: googleId, email, picture } = payload;

      let user = await User.findOne({ where: { googleId } });

      if (!user) {
        const existingByEmail = email
          ? await User.findOne({ where: { email } })
          : null;

        if (existingByEmail) {
          // NO-LINK policy: never auto-link a Google identity to an existing
          // email/password account. Require an explicit, verified link flow.
          throw generateError(
            'BadRequest',
            'This email is already registered. Please sign in with your password.'
          );
        }

        const baseUsername = email.split('@')[0];
        let username = baseUsername;
        let counter = 1;

        while (await User.findOne({ where: { username } })) {
          username = `${baseUsername}${counter}`;
          counter++;
        }

        user = await User.create({
          email,
          username,
          googleId,
          avatarUrl: picture,
          role: 'user',
          skillLevel: 'beginner'
        });
      }

      const token = signToken({
        id: user.id,
        email: user.email,
        role: user.role
      });

      res.status(200).json({
        access_token: token,
        user: buildUserResponse(user)
      });
    } catch (err) {
      if (
        err.message?.includes('invalid') ||
        err.message?.includes('Invalid') ||
        err.name === 'TokenInvalidError'
      ) {
        return next(generateError('Unauthorized', 'Invalid Google token'));
      }
      next(err);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const user = await User.findByPk(req.loginInfo.userId);
      if (!user) {
        throw generateError('NotFound', 'User not found');
      }

      const { displayName, skillLevel, preferredTricks, avatarUrl } = req.body;

      if (displayName !== undefined) {
        if (typeof displayName !== 'string' || !displayName.trim()) {
          throw generateError('BadRequest', 'Display name is required');
        }
        user.displayName = displayName.trim();
      }

      if (skillLevel !== undefined) {
        const allowedLevels = ['beginner', 'intermediate', 'advanced'];
        if (!allowedLevels.includes(skillLevel)) {
          throw generateError('BadRequest', 'Invalid skill level');
        }
        user.skillLevel = skillLevel;
      }

      if (preferredTricks !== undefined) {
        if (
          preferredTricks !== null &&
          (!Array.isArray(preferredTricks) ||
            preferredTricks.some((t) => typeof t !== 'string'))
        ) {
          throw generateError('BadRequest', 'Preferred tricks must be an array of strings');
        }
        user.preferredTricks = preferredTricks;
      }

      if (avatarUrl !== undefined) {
        if (avatarUrl === null || avatarUrl === '') {
          user.avatarUrl = null;
        } else if (
          typeof avatarUrl !== 'string' ||
          !/^https:\/\/.+/.test(avatarUrl)
        ) {
          throw generateError('BadRequest', 'Invalid avatar URL. Must be a valid HTTPS URL.');
        } else {
          user.avatarUrl = avatarUrl;
        }
      }

      await user.save();

      res.status(200).json({ user: buildUserResponse(user) });
    } catch (err) {
      next(err);
    }
  }

  static async uploadAvatar(req, res, next) {
    let saved = null;
    try {
      const user = await User.findByPk(req.loginInfo.userId);
      if (!user) {
        throw generateError('NotFound', 'User not found');
      }

      const previousAvatar = user.avatarUrl;
      saved = saveAvatar(req.file.buffer, req.avatarMime);
      user.avatarUrl = saved.url;
      await user.save();

      if (previousAvatar && previousAvatar !== saved.url) {
        deleteManagedAvatar(previousAvatar);
      }

      res.status(200).json({ user: buildUserResponse(user) });
    } catch (err) {
      if (saved) {
        deleteManagedAvatar(saved.url);
      }
      next(err);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const user = await User.findByPk(req.loginInfo.userId, {
        attributes: { exclude: ['password', 'googleId'] }
      });

      if (!user) {
        throw generateError('NotFound', 'User not found');
      }

      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;