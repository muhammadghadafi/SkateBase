'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Favorite extends Model {
    static associate(models) {
      Favorite.belongsTo(models.User, { foreignKey: 'userId' });
      Favorite.belongsTo(models.Spot, { foreignKey: 'spotId', as: 'spot' });
    }
  }

  Favorite.init({
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'User is required' },
        isInt: { msg: 'Invalid user' }
      }
    },
    spotId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'Spot is required' },
        isInt: { msg: 'Invalid spot' }
      }
    }
  }, {
    sequelize,
    modelName: 'Favorite',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['userId', 'spotId']
      }
    ]
  });

  return Favorite;
};