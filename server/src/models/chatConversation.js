'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ChatConversation extends Model {
    static associate(models) {
      ChatConversation.belongsTo(models.User, { foreignKey: 'userId' });
      ChatConversation.hasMany(models.ChatMessage, {
        foreignKey: 'conversationId',
        as: 'messages',
        onDelete: 'CASCADE'
      });
    }
  }

  ChatConversation.init({
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'User is required' },
        isInt: { msg: 'Invalid user' }
      }
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Title is required' },
        notEmpty: { msg: 'Title is required' }
      }
    }
  }, {
    sequelize,
    modelName: 'ChatConversation',
    timestamps: true
  });

  return ChatConversation;
};