const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let userToken;
let otherToken;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  const user = await sequelize.models.User.create({ email: 'ft@example.com', username: 'ft', password: hash('password123'), role: 'user' });
  userToken = signToken({ id: user.id, email: user.email, role: user.role });
  const other = await sequelize.models.User.create({ email: 'ft2@example.com', username: 'ft2', password: hash('password123'), role: 'user' });
  otherToken = signToken({ id: other.id, email: other.email, role: other.role });
});

afterAll(async () => {
  await sequelize.close();
});

const payload = { videoId: 'vid1', title: 'Ollie', thumbnailUrl: 'https://i.ytimg.com/x.jpg', channelTitle: 'Chan', videoUrl: 'https://youtube.com/watch?v=vid1', duration: 300 };

describe('Favorite Tutorials', () => {
  it('should require auth', async () => {
    const res = await request(app).get('/api/favorite-tutorials');
    expect(res.status).toBe(401);
  });

  it('should add favorite', async () => {
    const res = await request(app).post('/api/favorite-tutorials').set('Authorization', `Bearer ${userToken}`).send(payload);
    expect(res.status).toBe(201);
  });

  it('should reject duplicate', async () => {
    const res = await request(app).post('/api/favorite-tutorials').set('Authorization', `Bearer ${userToken}`).send(payload);
    expect(res.status).toBe(400);
  });

  it('should list own', async () => {
    const res = await request(app).get('/api/favorite-tutorials').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.tutorials.length).toBe(1);
  });

  it('should not see others', async () => {
    const res = await request(app).get('/api/favorite-tutorials').set('Authorization', `Bearer ${otherToken}`);
    expect(res.body.tutorials.length).toBe(0);
  });

  it('should remove own', async () => {
    const res = await request(app).delete('/api/favorite-tutorials/vid1').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
  });

  it('should not remove others', async () => {
    const res = await request(app).delete('/api/favorite-tutorials/vid1').set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(404);
  });
});