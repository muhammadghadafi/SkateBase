const { generateTrainingPlan, generateChatResponse, buildPrompt, parseResponse } = require('../src/services/geminiService');

jest.mock('../src/config/gemini', () => ({
  generateContent: jest.fn()
}));

const geminiModel = require('../src/config/gemini');

describe('geminiService focused', () => {
  describe('parseResponse', () => {
    it('parses valid json string', () => {
      const text = '{"a":1}';
      expect(parseResponse(text)).toEqual({ a: 1 });
    });

    it('parses json surrounded by text', () => {
      const text = 'here is json: {"a":2} thanks';
      expect(parseResponse(text)).toEqual({ a: 2 });
    });

    it('throws on malformed json', () => {
      expect(() => parseResponse('{bad json}')).toThrow('Failed to parse Gemini response as JSON');
    });

    it('throws on plain text', () => {
      expect(() => parseResponse('no json here')).toThrow('Failed to parse Gemini response as JSON');
    });
  });

  describe('buildPrompt', () => {
    it('includes all fields', () => {
      const user = { skillLevel: 'intermediate', preferredTricks: ['Ollie', 'Kickflip'] };
      const prompt = buildPrompt(user, 'goals', 4, 45);
      expect(prompt).toContain('Skill Level: intermediate');
      expect(prompt).toContain('Preferred Tricks: Ollie, Kickflip');
      expect(prompt).toContain('Training Goals: goals');
      expect(prompt).toContain('Available Days per Week: 4');
      expect(prompt).toContain('Session Duration: 45 minutes');
    });

    it('defaults skill level', () => {
      const user = { preferredTricks: ['Ollie'] };
      const prompt = buildPrompt(user, 'goals', 3, 60);
      expect(prompt).toContain('Skill Level: beginner');
    });

    it('defaults preferred tricks', () => {
      const user = { skillLevel: 'beginner' };
      const prompt = buildPrompt(user, 'goals', 3, 60);
      expect(prompt).toContain('Preferred Tricks: not specified');
    });

    it('defaults days and duration', () => {
      const user = { skillLevel: 'beginner', preferredTricks: [] };
      const prompt = buildPrompt(user, 'goals', null, null);
      expect(prompt).toContain('Available Days per Week: 3');
      expect(prompt).toContain('Session Duration: 60 minutes');
    });
  });
});
describe('generateTrainingPlan', () => {
  beforeEach(() => { jest.clearAllMocks(); jest.restoreAllMocks(); });
  it('success', async () => {
    const plan = { weeklyPlan: [], progressionNotes: 'n', generalAdvice: 'a' };
    geminiModel.generateContent.mockResolvedValue({ response: { text: () => JSON.stringify(plan) } });
    const user = { skillLevel: 'beginner', preferredTricks: [] };
    const res = await generateTrainingPlan(user, { goals: 'ollie', daysPerWeek: 3, sessionMinutes: 60 });
    expect(res).toEqual(plan);
  });
  it('rejects with status', async () => {
    const err = new Error('boom'); err.status = 429;
    geminiModel.generateContent.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateTrainingPlan({ skillLevel: 'beginner' }, { goals: 'g', daysPerWeek: 3, sessionMinutes: 60 })).rejects.toBe(err);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
  it('rejects with code only', async () => {
    const err = new Error('boom'); err.code = 500;
    geminiModel.generateContent.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateTrainingPlan({ skillLevel: 'beginner' }, { goals: 'g', daysPerWeek: 3, sessionMinutes: 60 })).rejects.toBe(err);
    spy.mockRestore();
  });
  it('rejects without status/code', async () => {
    const err = new Error('boom');
    geminiModel.generateContent.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateTrainingPlan({ skillLevel: 'beginner' }, { goals: 'g', daysPerWeek: 3, sessionMinutes: 60 })).rejects.toBe(err);
    spy.mockRestore();
  });
  it('fails resolving response', async () => {
    geminiModel.generateContent.mockResolvedValue({ response: Promise.reject(new Error('resp fail')) });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateTrainingPlan({ skillLevel: 'beginner' }, { goals: 'g', daysPerWeek: 3, sessionMinutes: 60 })).rejects.toThrow('resp fail');
    spy.mockRestore();
  });
  it('fails calling text', async () => {
    geminiModel.generateContent.mockResolvedValue({ response: { text: () => { throw new Error('text fail'); } } });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateTrainingPlan({ skillLevel: 'beginner' }, { goals: 'g', daysPerWeek: 3, sessionMinutes: 60 })).rejects.toThrow('text fail');
    spy.mockRestore();
  });
  it('invalid json', async () => {
    geminiModel.generateContent.mockResolvedValue({ response: { text: () => 'not json' } });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateTrainingPlan({ skillLevel: 'beginner' }, { goals: 'g', daysPerWeek: 3, sessionMinutes: 60 })).rejects.toThrow('Failed to parse Gemini response as JSON');
    spy.mockRestore();
  });
});

describe('generateChatResponse', () => {
  beforeEach(() => { jest.clearAllMocks(); jest.restoreAllMocks(); });
  it('success', async () => {
    geminiModel.generateContent.mockResolvedValue({ response: { text: () => 'hello coach' } });
    const res = await generateChatResponse({ skillLevel: 'beginner' }, [], 'goals', null);
    expect(res).toBe('hello coach');
  });
  it('rejects propagates', async () => {
    const err = new Error('boom'); err.status = 400;
    geminiModel.generateContent.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateChatResponse({ skillLevel: 'beginner' }, [], 'goals', null)).rejects.toBe(err);
    spy.mockRestore();
  });
  it('fails resolving response', async () => {
    geminiModel.generateContent.mockResolvedValue({ response: Promise.reject(new Error('resp fail')) });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateChatResponse({ skillLevel: 'beginner' }, [], 'goals', null)).rejects.toThrow('resp fail');
    spy.mockRestore();
  });
  it('fails calling text', async () => {
    geminiModel.generateContent.mockResolvedValue({ response: { text: () => { throw new Error('text fail'); } } });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateChatResponse({ skillLevel: 'beginner' }, [], 'goals', null)).rejects.toThrow('text fail');
    spy.mockRestore();
  });
  it('logs code and neither', async () => {
    const err = new Error('boom'); err.code = 500;
    geminiModel.generateContent.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateChatResponse({ skillLevel: 'beginner' }, [], 'goals', null)).rejects.toBe(err);
    spy.mockRestore();

    const err2 = new Error('boom2');
    geminiModel.generateContent.mockRejectedValue(err2);
    const spy2 = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(generateChatResponse({ skillLevel: 'beginner' }, [], 'goals', null)).rejects.toBe(err2);
    spy2.mockRestore();
  });
});
