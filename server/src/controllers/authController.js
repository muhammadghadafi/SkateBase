const { User } = require('../models');
const googleClient = require('../config/googleOAuth');
const { signToken } = require('../utils/jwt');
const { compare } = require('../utils/bcrypt');
const { generateError } = require('../utils/helpers');
const { saveAvatar, deleteManagedAvatar } = require('../middlewares/upload');

const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'];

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

// Token + public user payload returned by every login flow.
function authPayload(user) {
  return {
    access_token: signToken({ id: user.id, email: user.email, role: user.role }),
    user: buildUserResponse(user)
  };
}

// Derives a unique username from the email's local part (alex, alex1, alex2…).
async function uniqueUsername(email) {
  const base = email.split('@')[0];
  let username = base;
  for (let counter = 1; await User.findOne({ where: { username } }); counter++) {
    username = `${base}${counter}`;
  }
  return username;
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

      const cleanEmail = email.trim();
      if (await User.findOne({ where: { email: cleanEmail } })) {
        throw generateError('BadRequest', 'Email already registered');
      }

      // Password is hashed by the User.beforeCreate hook.
      const user = await User.create({
        email: cleanEmail,
        username: await uniqueUsername(cleanEmail),
        displayName: fullName?.trim() || null,
        password,
        role: 'user',
        skillLevel: 'beginner'
      });

      res.status(201).json(authPayload(user));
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

      res.status(200).json(authPayload(user));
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

      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID
      });
      const { sub: googleId, email, picture } = ticket.getPayload();

      let user = await User.findOne({ where: { googleId } });

      if (!user) {
        // Never auto-link a Google identity to an existing password account.
        if (email && (await User.findOne({ where: { email } }))) {
          throw generateError(
            'BadRequest',
            'This email is already registered. Please sign in with your password.'
          );
        }

        user = await User.create({
          email,
          username: await uniqueUsername(email),
          googleId,
          avatarUrl: picture,
          role: 'user',
          skillLevel: 'beginner'
        });
      }

      res.status(200).json(authPayload(user));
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
        if (!SKILL_LEVELS.includes(skillLevel)) {
          throw generateError('BadRequest', 'Invalid skill level');
        }
        user.skillLevel = skillLevel;
      }

      if (preferredTricks !== undefined) {
        const isValid =
          preferredTricks === null ||
          (Array.isArray(preferredTricks) && preferredTricks.every((t) => typeof t === 'string'));
        if (!isValid) {
          throw generateError('BadRequest', 'Preferred tricks must be an array of strings');
        }
        user.preferredTricks = preferredTricks;
      }

      if (avatarUrl !== undefined) {
        if (avatarUrl === null || avatarUrl === '') {
          user.avatarUrl = null;
        } else if (typeof avatarUrl !== 'string' || !/^https:\/\/.+/.test(avatarUrl)) {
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
      if (saved) deleteManagedAvatar(saved.url);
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
