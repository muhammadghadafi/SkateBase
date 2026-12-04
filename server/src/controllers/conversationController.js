const { ChatConversation, ChatMessage } = require('../models');
const { generateError } = require('../utils/helpers');

const MAX_TITLE_LENGTH = 60;

function makeTitle(text) {
  const base = (text || 'New Chat').trim() || 'New Chat';
  return base.length > MAX_TITLE_LENGTH ? `${base.slice(0, MAX_TITLE_LENGTH)}...` : base;
}

async function findOwnedConversation(id, userId) {
  const conversationId = Number(id);
  if (!Number.isInteger(conversationId) || conversationId < 1) {
    throw generateError('BadRequest', 'Invalid conversation id');
  }
  const conversation = await ChatConversation.findOne({
    where: { id: conversationId, userId }
  });
  if (!conversation) {
    throw generateError('NotFound', 'Conversation not found');
  }
  return conversation;
}

class ConversationController {
  static async list(req, res, next) {
    try {
      const conversations = await ChatConversation.findAll({
        where: { userId: req.loginInfo.userId },
        attributes: ['id', 'title', 'createdAt', 'updatedAt'],
        order: [['updatedAt', 'DESC']]
      });
      res.status(200).json({ conversations });
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const { title } = req.body;
      const conversation = await ChatConversation.create({
        userId: req.loginInfo.userId,
        title: makeTitle(title)
      });
      res.status(201).json({ conversation });
    } catch (err) {
      next(err);
    }
  }

  static async detail(req, res, next) {
    try {
      const conversation = await findOwnedConversation(req.params.id, req.loginInfo.userId);
      const messages = await ChatMessage.findAll({
        where: { conversationId: conversation.id },
        attributes: ['id', 'role', 'content', 'createdAt'],
        order: [['createdAt', 'ASC']]
      });
      res.status(200).json({ conversation, messages });
    } catch (err) {
      next(err);
    }
  }

  static async remove(req, res, next) {
    try {
      const conversation = await findOwnedConversation(req.params.id, req.loginInfo.userId);
      await conversation.destroy();
      res.status(200).json({ message: 'Conversation deleted', id: conversation.id });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = { ConversationController, makeTitle, findOwnedConversation };