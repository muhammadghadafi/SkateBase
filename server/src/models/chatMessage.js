'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ChatMessage extends Model {
    static associate(models) {
      ChatMessage.belongsTo(models.ChatConversation, { foreignKey: 'conversationId' });
    }
  }

  ChatMessage.init({
    conversationId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'Conversation is required' },
        isInt: { msg: 'Invalid conversation' }
      }
    },
    role: {
      type: DataTypes.ENUM('user', 'assistant'),
      allowNull: false,
      validate: {
        notNull: { msg: 'Role is required' },
        isIn: { args: [['user', 'assistant']], msg: 'Invalid role' }
      }
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notNull: { msg: 'Content is required' },
        notEmpty: { msg: 'Content is required' }
      }
    }
  }, {
    sequelize,
    modelName: 'ChatMessage',
    timestamps: true
  });

  return ChatMessage;
};