const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

jest.mock('../src/services/geminiService', () => ({
  generateTrainingPlan: jest.fn(),
  generateChatResponse: jest.fn()
}));

const { generateChatResponse } = require('../src/services/geminiService');

let userToken;
let otherToken;
let userId;
let otherId;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  const user = await sequelize.models.User.create({
    email: 'conv@example.com', username: 'conv', password: hash('password123'), role: 'user'
  });
  userId = user.id;
  userToken = signToken({ id: user.id, email: user.email, role: user.role });
  const other = await sequelize.models.User.create({
    email: 'otherconv@example.com', username: 'otherconv', password: hash('password123'), role: 'user'
  });
  otherId = other.id;
  otherToken = signToken({ id: other.id, email: other.email, role: other.role });
});

afterAll(async () => {
  await sequelize.close();
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Conversations', () => {
  let conversationId;

  it('should create a conversation', async () => {
    const res = await request(app).post('/api/conversations').set('Authorization', `Bearer ${userToken}`).send({ title: 'My Plan' });
    expect(res.status).toBe(201);
    expect(res.body.conversation).toHaveProperty('id');
    conversationId = res.body.conversation.id;
  });

  it('should list own conversations', async () => {
    const res = await request(app).get('/api/conversations').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.conversations)).toBe(true);
  });

  it('should get conversation with messages', async () => {
    const res = await request(app).get(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('messages');
  });

  it('should reject invalid conversation id', async () => {
    const res = await request(app).get('/api/conversations/abc').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
  });

  it('should not access another user conversation', async () => {
    const res = await request(app).get(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(404);
  });

  it('should not delete another user conversation', async () => {
    const res = await request(app).delete(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(404);
  });

  it('should persist chat messages via chat endpoint', async () => {
    generateChatResponse.mockResolvedValue('Reply');
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Hi', conversationId });
    expect(res.status).toBe(200);
    const detail = await request(app).get(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${userToken}`);
    expect(detail.body.messages.length).toBe(2);
    expect(detail.body.messages[0].role).toBe('user');
    expect(detail.body.messages[1].role).toBe('assistant');
  });

  it('should not create fake assistant message on Gemini failure', async () => {
    generateChatResponse.mockRejectedValue(new Error('API Error'));
    const res = await request(app).post('/api/recommendations/chat').set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Fail', conversationId });
    expect(res.status).toBe(500);
    const detail = await request(app).get(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${userToken}`);
    const last = detail.body.messages[detail.body.messages.length - 1];
    expect(last.role).toBe('user');
    expect(last.content).toBe('Fail');
  });

  it('should delete own conversation', async () => {
    const res = await request(app).delete(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    const detail = await request(app).get(`/api/conversations/${conversationId}`).set('Authorization', `Bearer ${userToken}`);
    expect(detail.status).toBe(404);
  });

  it('should require auth', async () => {
    const res = await request(app).get('/api/conversations');
    expect(res.status).toBe(401);
  });
});