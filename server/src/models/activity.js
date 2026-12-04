'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Activity extends Model {
    static associate(models) {
      Activity.belongsTo(models.User, { foreignKey: 'userId' });
      Activity.belongsTo(models.Category, { foreignKey: 'categoryId' });
    }
  }

  Activity.init({
    date: {
      type: DataTypes.DATE,
      allowNull: false,
      validate: {
        notNull: { msg: 'Date is required' },
        isDate: { msg: 'Invalid date format' }
      }
    },
    trickName: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Trick name is required' },
        notEmpty: { msg: 'Trick name is required' }
      }
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: { msg: 'Invalid category' }
      }
    },
    durationMinutes: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: { msg: 'Duration must be an integer' },
        min: { args: [1], msg: 'Duration must be at least 1 minute' }
      }
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: { msg: 'Rating must be an integer' },
        min: { args: [1], msg: 'Rating must be at least 1' },
        max: { args: [5], msg: 'Rating must be at most 5' }
      }
    },
    videoUrl: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isUrl: { msg: 'Invalid URL format' }
      }
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'User is required' },
        isInt: { msg: 'Invalid user' }
      }
    }
  }, {
    sequelize,
    modelName: 'Activity',
    timestamps: true
  });

  return Activity;
};