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
    email: 'rec@example.com',
    username: 'recuser',
    password: hash('password123'),
    role: 'user',
    skillLevel: 'beginner'
  });
  testUserId = user.id;
  userToken = signToken({ id: user.id, email: user.email, role: user.role });
});

afterAll(async () => {
  await sequelize.close();
});

beforeEach(() => jest.clearAllMocks());

describe('recommendation branches', () => {
  it('training missing goals', async () => {
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({});
    expect(res.status).toBe(400);
  });
  it('training invalid days', async () => {
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g', daysPerWeek: 10 });
    expect(res.status).toBe(400);
  });
  it('training invalid minutes', async () => {
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g', sessionMinutes: 10 });
    expect(res.status).toBe(400);
  });
  it('training gemini 429', async () => {
    const err = new Error('quota'); err.status = 429;
    generateTrainingPlan.mockRejectedValue(err);
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g' });
    expect(res.status).toBe(503);
  });
  it('training gemini 401', async () => {
    const err = new Error('api key'); err.status = 401;
    generateTrainingPlan.mockRejectedValue(err);
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g' });
    expect(res.status).toBe(500);
  });
  it('training gemini 404', async () => {
    const err = new Error('404 no longer available'); err.status = 404;
    generateTrainingPlan.mockRejectedValue(err);
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g' });
    expect(res.status).toBe(500);
  });
  it('training gemini parse', async () => {
    const err = new Error('Failed to parse JSON');
    generateTrainingPlan.mockRejectedValue(err);
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g' });
    expect(res.status).toBe(400);
  });
  it('training gemini config', async () => {
    const err = new Error('GEMINI_API_KEY missing');
    generateTrainingPlan.mockRejectedValue(err);
    const res = await request(app).post('/api/recommendations/training').set('Authorization', `Bearer ${userToken}`).send({ goals: 'g' });
    expect(res.status).toBe(500);
  });

  it('chat missing message', async () => {
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({});
    expect(res.status).toBe(400);
  });
  it('chat message too long', async () => {
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({ message: 'a'.repeat(2001) });
    expect(res.status).toBe(400);
  });
  it('chat invalid history', async () => {
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({ message: 'hi', history: 'bad' });
    expect(res.status).toBe(400);
  });
  it('chat history too long', async () => {
    const hist = Array.from({ length: 21 }, () => ({ role: 'user', content: 'hi' }));
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({ message: 'hi', history: hist });
    expect(res.status).toBe(400);
  });
  it('chat invalid history item', async () => {
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({ message: 'hi', history: [{ role: 'x', content: 'hi' }] });
    expect(res.status).toBe(400);
  });
  it('chat gemini success', async () => {
    generateChatResponse.mockResolvedValue('reply');
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({ message: 'hi' });
    expect(res.status).toBe(200);
    expect(res.body.reply).toBe('reply');
  });
  it('chat gemini error', async () => {
    const err = new Error('boom');
    generateChatResponse.mockRejectedValue(err);
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`).send({ message: 'hi' });
    expect(res.status).toBe(500);
  });
});