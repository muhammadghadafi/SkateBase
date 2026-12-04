'use strict';
const { Model } = require('sequelize');
const { hash } = require('../utils/bcrypt');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Spot, { foreignKey: 'createdBy', as: 'spots' });
      User.hasMany(models.Activity, { foreignKey: 'userId' });
      User.hasMany(models.ChatConversation, { foreignKey: 'userId' });
      User.hasMany(models.FavoriteTutorial, { foreignKey: 'userId' });
      User.belongsToMany(models.Spot, { 
        through: models.Favorite, 
        foreignKey: 'userId', 
        as: 'favoriteSpots' 
      });
    }
  }

  User.init({
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: { msg: 'Email already registered' },
      validate: {
        notNull: { msg: 'Email is required' },
        notEmpty: { msg: 'Email is required' },
        isEmail: { msg: 'Invalid email format' }
      }
    },
    username: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: { msg: 'Username already taken' }
    },
    displayName: {
      type: DataTypes.STRING,
      allowNull: true
    },
    password: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        len: { args: [5, 255], msg: 'Password must be at least 5 characters' }
      }
    },
    googleId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: { msg: 'Google account already linked' }
    },
    avatarUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    role: {
      type: DataTypes.ENUM('user', 'admin'),
      allowNull: false,
      defaultValue: 'user'
    },
    skillLevel: {
      type: DataTypes.ENUM('beginner', 'intermediate', 'advanced'),
      allowNull: false,
      defaultValue: 'beginner'
    },
    preferredTricks: {
      type: DataTypes.JSON,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'User',
    timestamps: true
  });

  User.beforeCreate(async (user) => {
    if (user.password) {
      user.password = hash(user.password);
    }
  });

  User.beforeUpdate(async (user) => {
    if (user.changed('password') && user.password) {
      user.password = hash(user.password);
    }
  });

  return User;
};