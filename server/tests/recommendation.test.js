const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

jest.mock('../src/services/geminiService', () => ({
  generateTrainingPlan: jest.fn(),
  generateChatResponse: jest.fn()
}));

const { generateTrainingPlan, generateChatResponse } = require('../src/services/geminiService');

let userToken;
let testUserId;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const user = await sequelize.models.User.create({
    email: 'test@example.com',
    username: 'testuser',
    password: hash('password123'),
    role: 'user',
    skillLevel: 'beginner',
    preferredTricks: ['Ollie', 'Kickflip']
  });
  testUserId = user.id;

  userToken = signToken({
    id: user.id,
    email: user.email,
    role: user.role
  });
});

afterAll(async () => {
  await sequelize.close();
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('POST /api/recommendations/training', () => {
  it('should return training plan from Gemini', async () => {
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

    generateTrainingPlan.mockResolvedValue(mockPlan);

    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        goals: 'Learn Ollie and Kickflip',
        daysPerWeek: 3,
        sessionMinutes: 60
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('plan');
    expect(response.body.plan).toEqual(mockPlan);
    expect(generateTrainingPlan).toHaveBeenCalledWith(
      expect.objectContaining({ id: testUserId, skillLevel: 'beginner' }),
      expect.objectContaining({ goals: 'Learn Ollie and Kickflip', daysPerWeek: 3, sessionMinutes: 60 })
    );
  });

  it('should return 400 for missing goals', async () => {
    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        daysPerWeek: 3
      });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Validation error');
  });

  it('should return 400 for invalid daysPerWeek', async () => {
    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ goals: 'Test', daysPerWeek: 9 });

    expect(response.status).toBe(400);
  });

  it('should return 400 for invalid sessionMinutes', async () => {
    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ goals: 'Test', sessionMinutes: 5 });

    expect(response.status).toBe(400);
  });

  it('should return 500 config error when API key missing', async () => {
    generateTrainingPlan.mockRejectedValue(new Error('GEMINI_API_KEY is not configured'));

    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ goals: 'Test' });

    expect(response.status).toBe(500);
    expect(response.body).toHaveProperty('message', 'AI service is not configured. Please contact the administrator.');
  });

  it('should return 503 on quota error', async () => {
    const err = new Error('RESOURCE_EXHAUSTED');
    err.status = 429;
    generateTrainingPlan.mockRejectedValue(err);

    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ goals: 'Test' });

    expect(response.status).toBe(503);
  });

  it('should return 401 without authentication', async () => {
    const response = await request(app)
      .post('/api/recommendations/training')
      .send({
        goals: 'Test goals'
      });

    expect(response.status).toBe(401);
  });

  it('should handle Gemini API errors', async () => {
    generateTrainingPlan.mockRejectedValue(new Error('Gemini API error'));

    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        goals: 'Test goals'
      });

    expect(response.status).toBe(500);
  });

  it('should handle invalid JSON response from Gemini', async () => {
    generateTrainingPlan.mockRejectedValue(new Error('Failed to parse Gemini response as JSON'));

    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        goals: 'Test goals'
      });

    expect(response.status).toBe(400);
  });

  it('should handle database error on user lookup', async () => {
    const originalFindByPk = sequelize.models.User.findByPk;
    sequelize.models.User.findByPk = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .post('/api/recommendations/training')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        goals: 'Test goals'
      });

    expect(response.status).toBe(500);
    
    sequelize.models.User.findByPk = originalFindByPk;
  });
});

describe('POST /api/recommendations/chat', () => {
  it('should return assistant reply', async () => {
    generateChatResponse.mockResolvedValue('Mari fokus pada ollie dulu.');

    const response = await request(app)
      .post('/api/recommendations/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Bagaimana cara ollie?', history: [], goals: 'Belajar ollie' });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('reply', 'Mari fokus pada ollie dulu.');
  });

  it('should return 400 for empty message', async () => {
    const response = await request(app)
      .post('/api/recommendations/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: '   ' });

    expect(response.status).toBe(400);
  });

  it('should return 400 for invalid history', async () => {
    const response = await request(app)
      .post('/api/recommendations/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Hi', history: [{ role: 'system', content: 'x' }] });

    expect(response.status).toBe(400);
  });

  it('should return 400 for oversized history', async () => {
    const history = Array.from({ length: 21 }, () => ({ role: 'user', content: 'x' }));
    const response = await request(app)
      .post('/api/recommendations/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Hi', history });

    expect(response.status).toBe(400);
  });

  it('should return 401 without auth', async () => {
    const response = await request(app)
      .post('/api/recommendations/chat')
      .send({ message: 'Hi' });

    expect(response.status).toBe(401);
  });

  it('should handle provider error safely', async () => {
    generateChatResponse.mockRejectedValue(new Error('API Error'));

    const response = await request(app)
      .post('/api/recommendations/chat')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Hi' });

    expect(response.status).toBe(500);
  });
});