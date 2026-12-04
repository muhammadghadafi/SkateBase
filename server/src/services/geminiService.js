const geminiModel = require('../config/gemini');

const buildPrompt = (user, goals, daysPerWeek, sessionMinutes) => {
  const skillLevel = user.skillLevel || 'beginner';
  const preferredTricks = user.preferredTricks ? user.preferredTricks.join(', ') : 'not specified';

  return `You are an expert skateboard coach. Create a personalized weekly training plan.

User Profile:
- Skill Level: ${skillLevel}
- Preferred Tricks: ${preferredTricks}
- Training Goals: ${goals}
- Available Days per Week: ${daysPerWeek || 3}
- Session Duration: ${sessionMinutes || 60} minutes

Requirements:
1. Return ONLY valid JSON
2. Write ALL textual content (day, focus, warm-up, main session, cool-down, safety tips, progression notes, general advice) in the SAME language as the Training Goals text. Never default to English.
3. Include warm-up, main session, cool-down for each day
4. Progressive difficulty appropriate for skill level
5. Safety tips for each session
6. Rest days included

JSON Structure:
{
  "weeklyPlan": [
    {
      "day": "Monday",
      "focus": "Ollie fundamentals",
      "warmUp": ["5 min stretching", "2 min balance exercises"],
      "mainSession": [
        {"exercise": "Stationary Ollies", "sets": 3, "reps": "10 attempts", "notes": "Focus on pop and level out"},
        {"exercise": "Moving Ollies", "sets": 3, "reps": "10 attempts", "notes": "Start slow, increase speed"}
      ],
      "coolDown": ["5 min stretching", "Review what felt good"],
      "safetyTips": ["Wear helmet", "Practice on smooth surface"]
    }
  ],
  "progressionNotes": "Week 2: increase height/distance",
  "generalAdvice": "Consistency over intensity"
}`;
};

const parseResponse = (text) => {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(text);
  } catch (e) {
    throw new Error('Failed to parse Gemini response as JSON');
  }
};

const generateTrainingPlan = async (user, { goals, daysPerWeek, sessionMinutes }) => {
  const prompt = buildPrompt(user, goals, daysPerWeek || 3, sessionMinutes || 60);
  console.log('[AI Coach] Gemini request started');
  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    const parsed = parseResponse(text);
    console.log('[AI Coach] Gemini request succeeded');
    return parsed;
  } catch (err) {
    console.error('[AI Coach] Gemini request failed:', err.status || err.code || 'n/a', String(err.message).slice(0, 200));
    throw err;
  }
};

const MAX_HISTORY = 20;

const buildChatPrompt = (user, history, goals, plan) => {
  const skillLevel = user.skillLevel || 'beginner';
  const preferredTricks = user.preferredTricks ? user.preferredTricks.join(', ') : 'not specified';
  const planSummary = plan ? JSON.stringify(plan).slice(0, 1500) : 'not generated yet';

  const historyText = (history || [])
    .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.content}`)
    .join('\n');

  return `You are SkateBase AI Coach, a friendly, knowledgeable personal skateboarding coach. Chat naturally like a helpful human coach.

Language rule (CRITICAL): Detect the language of the LATEST user message and respond ENTIRELY in that same language. Never default to English. Do not translate the user's question unless explicitly requested. Use natural, fluent, conversational language. Do not mix Indonesian and English unnecessarily. Keep skateboard terms (ollie, kickflip, pop, flick, grind, stance, board control, landing, push, manual) understandable in context. Preserve conversation context when the user changes languages; only the response language changes to match the latest message.

Behavior:
- Adapt to skill level and goals.
- Give gradual, practical progressions and safety reminders.
- Ask useful follow-up questions when needed.
- Never guarantee mastery within a fixed time.
- Never recommend dangerous practice.
- If the user asks unrelated topics, politely steer back to skateboarding.

User Profile:
- Skill Level: ${skillLevel}
- Preferred Tricks: ${preferredTricks}
- Training Goals: ${goals || 'not specified'}
- Plan Summary: ${planSummary}

Conversation so far:
${historyText}

Respond ONLY as the coach to the latest user message.`;
};

const generateChatResponse = async (user, history, goals, plan) => {
  const prompt = buildChatPrompt(user, history, goals, plan);
  console.log('[AI Coach] Chat request started');
  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    console.log('[AI Coach] Chat request succeeded');
    return text;
  } catch (err) {
    console.error('[AI Coach] Chat request failed:', err.status || err.code || 'n/a', String(err.message).slice(0, 200));
    throw err;
  }
};

module.exports = { generateTrainingPlan, generateChatResponse, buildPrompt, parseResponse };