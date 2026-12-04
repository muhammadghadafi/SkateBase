'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class FavoriteTutorial extends Model {
    static associate(models) {
      FavoriteTutorial.belongsTo(models.User, { foreignKey: 'userId' });
    }
  }

  FavoriteTutorial.init({
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'User is required' },
        isInt: { msg: 'Invalid user' }
      }
    },
    videoId: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Video is required' },
        notEmpty: { msg: 'Video is required' }
      }
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    thumbnailUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    channelTitle: {
      type: DataTypes.STRING,
      allowNull: true
    },
    videoUrl: {
      type: DataTypes.STRING,
      allowNull: false
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'FavoriteTutorial',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['userId', 'videoId']
      }
    ]
  });

  return FavoriteTutorial;
};