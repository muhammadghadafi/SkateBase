const { generateTrainingPlan, buildPrompt, parseResponse } = require('../src/services/geminiService');

jest.mock('../src/config/gemini', () => ({
  generateContent: jest.fn()
}));

const geminiModel = require('../src/config/gemini');

describe('geminiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateTrainingPlan', () => {
    it('should generate training plan and parse JSON response', async () => {
      const mockPlan = {
        weeklyPlan: [
          {
            day: 'Monday',
            focus: 'Ollie fundamentals',
            warmUp: ['5 min stretching'],
            mainSession: [{ exercise: 'Stationary Ollies', sets: 3, reps: '10 attempts' }],
            coolDown: ['5 min stretching'],
            safetyTips: ['Wear helmet']
          }
        ],
        progressionNotes: 'Week 2: increase height',
        generalAdvice: 'Consistency over intensity'
      };

      geminiModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify(mockPlan)
        }
      });

      const user = {
        id: 1,
        skillLevel: 'beginner',
        preferredTricks: ['Ollie', 'Kickflip']
      };

      const result = await generateTrainingPlan(user, {
        goals: 'Learn Ollie',
        daysPerWeek: 3,
        sessionMinutes: 60
      });

      expect(result).toEqual(mockPlan);
      expect(geminiModel.generateContent).toHaveBeenCalled();
    });

    it('should parse JSON from markdown code block', async () => {
      const mockPlan = { weeklyPlan: [], progressionNotes: '', generalAdvice: '' };
      const markdownResponse = `\`\`\`json\n${JSON.stringify(mockPlan)}\n\`\`\``;

      geminiModel.generateContent.mockResolvedValue({
        response: {
          text: () => markdownResponse
        }
      });

      const user = { id: 1, skillLevel: 'beginner', preferredTricks: [] };
      const result = await generateTrainingPlan(user, { goals: 'Test' });

      expect(result).toEqual(mockPlan);
    });

    it('should throw error for invalid JSON response', async () => {
      geminiModel.generateContent.mockResolvedValue({
        response: {
          text: () => 'This is not JSON'
        }
      });

      const user = { id: 1, skillLevel: 'beginner', preferredTricks: [] };

      await expect(generateTrainingPlan(user, { goals: 'Test' }))
        .rejects.toThrow('Failed to parse Gemini response as JSON');
    });

    it('should handle Gemini API errors', async () => {
      geminiModel.generateContent.mockRejectedValue(new Error('API Error'));

      const user = { id: 1, skillLevel: 'beginner', preferredTricks: [] };

      await expect(generateTrainingPlan(user, { goals: 'Test' }))
        .rejects.toThrow('API Error');
    });

    it('should build prompt with user skill level and preferred tricks', async () => {
      geminiModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify({ weeklyPlan: [], progressionNotes: '', generalAdvice: '' })
        }
      });

      const user = {
        id: 1,
        skillLevel: 'advanced',
        preferredTricks: ['360 Flip', 'Hardflip']
      };

      await generateTrainingPlan(user, {
        goals: 'Master advanced tricks',
        daysPerWeek: 5,
        sessionMinutes: 90
      });

      const callArgs = geminiModel.generateContent.mock.calls[0][0];
      expect(callArgs).toContain('advanced');
      expect(callArgs).toContain('360 Flip, Hardflip');
      expect(callArgs).toContain('Master advanced tricks');
      expect(callArgs).toContain('5');
      expect(callArgs).toContain('90');
    });

    it('should use default values when not provided', async () => {
      geminiModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify({ weeklyPlan: [], progressionNotes: '', generalAdvice: '' })
        }
      });

      const user = { id: 1, skillLevel: 'beginner', preferredTricks: [] };
      await generateTrainingPlan(user, { goals: 'Test' });

      const callArgs = geminiModel.generateContent.mock.calls[0][0];
      expect(callArgs).toContain('Available Days per Week: 3');
      expect(callArgs).toContain('Session Duration: 60');
    });
  });

  describe('buildPrompt', () => {
    it('should build prompt with all user details', () => {
      const user = {
        skillLevel: 'intermediate',
        preferredTricks: ['Ollie', 'Kickflip', 'Heelflip']
      };

      const prompt = buildPrompt(user, 'Learn new tricks', 4, 75);

      expect(prompt).toContain('intermediate');
      expect(prompt).toContain('Ollie, Kickflip, Heelflip');
      expect(prompt).toContain('Learn new tricks');
      expect(prompt).toContain('4');
      expect(prompt).toContain('75');
      expect(prompt).toContain('weeklyPlan');
      expect(prompt).toContain('progressionNotes');
      expect(prompt).toContain('generalAdvice');
    });

    it('should handle missing skillLevel (default to beginner)', () => {
      const user = {
        preferredTricks: ['Ollie']
      };

      const prompt = buildPrompt(user, 'Test goals');

      expect(prompt).toContain('beginner');
      expect(prompt).toContain('Ollie');
    });

    it('should handle missing preferredTricks', () => {
      const user = {
        skillLevel: 'advanced'
      };

      const prompt = buildPrompt(user, 'Test goals');

      expect(prompt).toContain('advanced');
      expect(prompt).toContain('not specified');
    });

    it('should handle empty preferredTricks array', () => {
      const user = {
        skillLevel: 'beginner',
        preferredTricks: []
      };

      const prompt = buildPrompt(user, 'Test goals');

      // Empty array joins to empty string
      expect(prompt).toContain('Preferred Tricks: ');
    });

    it('should use default daysPerWeek and sessionMinutes', () => {
      const user = {
        skillLevel: 'beginner',
        preferredTricks: []
      };

      const prompt = buildPrompt(user, 'Test goals');

      expect(prompt).toContain('3'); // default daysPerWeek
      expect(prompt).toContain('60'); // default sessionMinutes
    });
  });

  describe('parseResponse', () => {
    it('should parse valid JSON', () => {
      const json = JSON.stringify({ test: 'value' });
      const result = parseResponse(json);
      expect(result).toEqual({ test: 'value' });
    });

    it('should parse JSON from markdown code block', () => {
      const json = JSON.stringify({ test: 'value' });
      const markdown = `\`\`\`json\n${json}\n\`\`\``;
      const result = parseResponse(markdown);
      expect(result).toEqual({ test: 'value' });
    });

    it('should parse JSON from markdown without language specifier', () => {
      const json = JSON.stringify({ test: 'value' });
      const markdown = `\`\`\`\n${json}\n\`\`\``;
      const result = parseResponse(markdown);
      expect(result).toEqual({ test: 'value' });
    });

    it('should throw error for invalid JSON', () => {
      expect(() => parseResponse('not json')).toThrow('Failed to parse Gemini response as JSON');
    });

    it('should throw error for empty string', () => {
      expect(() => parseResponse('')).toThrow('Failed to parse Gemini response as JSON');
    });

    it('should throw error for null-like response', () => {
      // 'null' is actually valid JSON, so test with something that's not valid
      expect(() => parseResponse('undefined')).toThrow('Failed to parse Gemini response as JSON');
    });
  });
});