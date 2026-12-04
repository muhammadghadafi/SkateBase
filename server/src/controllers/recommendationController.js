const { User, ChatConversation, ChatMessage } = require('../models');
const { generateTrainingPlan, generateChatResponse } = require('../services/geminiService');
const { makeTitle, findOwnedConversation } = require('./conversationController');

function mapGeminiError(err) {
  if (err.message?.includes('GEMINI_API_KEY')) {
    return { name: 'ConfigError', message: 'AI service is not configured. Please contact the administrator.' };
  }
  if (err.message?.includes('parse') || err.message?.includes('JSON')) {
    return { name: 'BadRequest', message: 'Failed to generate valid recommendation. Please try again.' };
  }
  if (err.status === 429 || err.message?.includes('quota') || err.message?.includes('RESOURCE_EXHAUSTED')) {
    return { name: 'ServiceUnavailable', message: 'AI service is busy. Please try again later.' };
  }
  if (err.status === 401 || err.status === 403 || err.message?.includes('API key')) {
    return { name: 'ConfigError', message: 'AI service authentication failed. Please contact the administrator.' };
  }
  if (err.status === 404 || err.message?.includes('404') || err.message?.includes('no longer available')) {
    return { name: 'ConfigError', message: 'AI model is not available. Please contact the administrator.' };
  }
  return null;
}

async function ensureConversation(conversationId, userId, title) {
  if (conversationId !== undefined && conversationId !== null && conversationId !== '') {
    return findOwnedConversation(conversationId, userId);
  }
  return ChatConversation.create({ userId, title: makeTitle(title) });
}

class RecommendationController {
  static async getTrainingPlan(req, res, next) {
    console.log('[AI Coach] Request received');
    let conversation = null;
    try {
      const user = await User.findByPk(req.loginInfo.userId);
      if (!user) {
        throw { name: 'NotFound', message: 'User not found' };
      }

      const { goals, daysPerWeek, sessionMinutes, conversationId } = req.body;

      if (!goals || !goals.trim()) {
        throw { name: 'BadRequest', message: 'Training goals are required' };
      }
      if (daysPerWeek !== undefined && (isNaN(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7)) {
        throw { name: 'BadRequest', message: 'Days per week must be between 1 and 7' };
      }
      if (sessionMinutes !== undefined && (isNaN(sessionMinutes) || sessionMinutes < 15)) {
        throw { name: 'BadRequest', message: 'Session minutes must be at least 15' };
      }

      conversation = await ensureConversation(conversationId, req.loginInfo.userId, goals);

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
      const mapped = mapGeminiError(err);
      if (mapped) {
        console.error('[AI Coach] Plan error:', mapped.name);
        return next(mapped);
      }
      console.error('[AI Coach] Unhandled plan error:', err.status || 'n/a', String(err.message).slice(0, 200));
      next(err);
    }
  }

  static async chat(req, res, next) {
    console.log('[AI Coach] Chat request received');
    let conversation = null;
    let userMessage = null;
    try {
      const user = await User.findByPk(req.loginInfo.userId);
      if (!user) {
        throw { name: 'NotFound', message: 'User not found' };
      }

      const { message, history, goals, plan, conversationId } = req.body;

      if (!message || typeof message !== 'string' || !message.trim()) {
        throw { name: 'BadRequest', message: 'Message is required' };
      }
      if (message.length > 2000) {
        throw { name: 'BadRequest', message: 'Message is too long' };
      }
      if (history !== undefined && !Array.isArray(history)) {
        throw { name: 'BadRequest', message: 'History must be an array' };
      }
      if (Array.isArray(history) && history.length > 20) {
        throw { name: 'BadRequest', message: 'Conversation history is too long' };
      }
      if (Array.isArray(history)) {
        for (const m of history) {
          if (!m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string') {
            throw { name: 'BadRequest', message: 'Invalid conversation history' };
          }
        }
      }

      conversation = await ensureConversation(conversationId, req.loginInfo.userId, message);
      userMessage = await ChatMessage.create({ conversationId: conversation.id, role: 'user', content: message });

      const reply = await generateChatResponse(user, history || [], goals, plan);

      await ChatMessage.create({ conversationId: conversation.id, role: 'assistant', content: reply });
      await conversation.update({ updatedAt: new Date() });

      res.status(200).json({ reply, conversationId: conversation.id });
    } catch (err) {
      if (userMessage && conversation) {
        await conversation.update({ updatedAt: new Date() }).catch(() => {});
      }
      const mapped = mapGeminiError(err);
      if (mapped) {
        console.error('[AI Coach] Chat error:', mapped.name);
        return next(mapped);
      }
      console.error('[AI Coach] Unhandled chat error:', err.status || 'n/a', String(err.message).slice(0, 200));
      next(err);
    }
  }
}

module.exports = RecommendationController;