const { User, ChatConversation, ChatMessage } = require('../models');
const { generateTrainingPlan, generateChatResponse } = require('../services/geminiService');
const { makeTitle, findOwnedConversation } = require('./conversationController');

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY = 20;

// Turns a Gemini SDK failure into a user-friendly API error (or null if unknown).
function mapGeminiError(err) {
  const msg = err.message || '';
  if (msg.includes('GEMINI_API_KEY')) {
    return { name: 'ConfigError', message: 'AI service is not configured. Please contact the administrator.' };
  }
  if (msg.includes('parse') || msg.includes('JSON')) {
    return { name: 'BadRequest', message: 'Failed to generate valid recommendation. Please try again.' };
  }
  if (err.status === 429 || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { name: 'ServiceUnavailable', message: 'AI service is busy. Please try again later.' };
  }
  if (err.status === 401 || err.status === 403 || msg.includes('API key')) {
    return { name: 'ConfigError', message: 'AI service authentication failed. Please contact the administrator.' };
  }
  if (err.status === 404 || msg.includes('404') || msg.includes('no longer available')) {
    return { name: 'ConfigError', message: 'AI model is not available. Please contact the administrator.' };
  }
  return null;
}

function handleAiError(err, next) {
  const mapped = mapGeminiError(err);
  if (!mapped) {
    console.error('[AI Coach] Unhandled error:', err.status || 'n/a', String(err.message).slice(0, 200));
  }
  next(mapped || err);
}

async function findUser(userId) {
  const user = await User.findByPk(userId);
  if (!user) throw { name: 'NotFound', message: 'User not found' };
  return user;
}

async function ensureConversation(conversationId, userId, title) {
  if (conversationId !== undefined && conversationId !== null && conversationId !== '') {
    return findOwnedConversation(conversationId, userId);
  }
  return ChatConversation.create({ userId, title: makeTitle(title) });
}

function validateChat({ message, history }) {
  if (!message || typeof message !== 'string' || !message.trim()) {
    throw { name: 'BadRequest', message: 'Message is required' };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw { name: 'BadRequest', message: 'Message is too long' };
  }
  if (history === undefined) return;
  if (!Array.isArray(history)) {
    throw { name: 'BadRequest', message: 'History must be an array' };
  }
  if (history.length > MAX_HISTORY) {
    throw { name: 'BadRequest', message: 'Conversation history is too long' };
  }
  const isValid = history.every(
    (m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string'
  );
  if (!isValid) {
    throw { name: 'BadRequest', message: 'Invalid conversation history' };
  }
}

class RecommendationController {
  // Body is validated by validateRecommendation middleware.
  static async getTrainingPlan(req, res, next) {
    try {
      const { userId } = req.loginInfo;
      const user = await findUser(userId);
      const { goals, daysPerWeek, sessionMinutes, conversationId } = req.body;

      const conversation = await ensureConversation(conversationId, userId, goals);
      const plan = await generateTrainingPlan(user, { goals, daysPerWeek, sessionMinutes });

      await ChatMessage.create({ conversationId: conversation.id, role: 'user', content: goals });
      await ChatMessage.create({
        conversationId: conversation.id,
        role: 'assistant',
        content: JSON.stringify(plan, null, 2)
      });
      await conversation.update({ updatedAt: new Date() });

      res.status(200).json({ plan, conversationId: conversation.id });
    } catch (err) {
      handleAiError(err, next);
    }
  }

  static async chat(req, res, next) {
    let conversation = null;
    try {
      const { userId } = req.loginInfo;
      const user = await findUser(userId);
      const { message, history, goals, plan, conversationId } = req.body;

      validateChat({ message, history });

      conversation = await ensureConversation(conversationId, userId, message);
      await ChatMessage.create({ conversationId: conversation.id, role: 'user', content: message });

      // The prompt is built from the history, so it must end with the new message.
      const conversationSoFar = [...(history || []), { role: 'user', content: message }];
      const reply = await generateChatResponse(user, conversationSoFar, goals, plan);

      await ChatMessage.create({ conversationId: conversation.id, role: 'assistant', content: reply });
      await conversation.update({ updatedAt: new Date() });

      res.status(200).json({ reply, conversationId: conversation.id });
    } catch (err) {
      // Keep the conversation (with the user's message) at the top of the history list.
      if (conversation) await conversation.update({ updatedAt: new Date() }).catch(() => {});
      handleAiError(err, next);
    }
  }
}

module.exports = RecommendationController;
