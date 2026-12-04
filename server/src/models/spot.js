'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Spot extends Model {
    static associate(models) {
      Spot.belongsTo(models.User, { foreignKey: 'createdBy', as: 'creator' });
      Spot.belongsTo(models.Category, { foreignKey: 'categoryId' });
      Spot.belongsToMany(models.User, { 
        through: models.Favorite, 
        foreignKey: 'spotId', 
        as: 'favoritedBy' 
      });
    }
  }

  Spot.init({
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Name is required' },
        notEmpty: { msg: 'Name is required' }
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 8),
      allowNull: false,
      validate: {
        notNull: { msg: 'Latitude is required' },
        isDecimal: { msg: 'Invalid latitude' },
        min: { args: [-90], msg: 'Latitude must be between -90 and 90' },
        max: { args: [90], msg: 'Latitude must be between -90 and 90' }
      }
    },
    longitude: {
      type: DataTypes.DECIMAL(11, 8),
      allowNull: false,
      validate: {
        notNull: { msg: 'Longitude is required' },
        isDecimal: { msg: 'Invalid longitude' },
        min: { args: [-180], msg: 'Longitude must be between -180 and 180' },
        max: { args: [180], msg: 'Longitude must be between -180 and 180' }
      }
    },
    address: {
      type: DataTypes.STRING,
      allowNull: true
    },
    imageUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'Category is required' },
        isInt: { msg: 'Invalid category' }
      }
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'Creator is required' },
        isInt: { msg: 'Invalid creator' }
      }
    },
    isPublic: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    sequelize,
    modelName: 'Spot',
    timestamps: true
  });

  return Spot;
};