const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let userToken;
let testUserId;
let categoryId;
let spotId;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const user = await sequelize.models.User.create({
    email: 'test@example.com',
    username: 'testuser',
    password: hash('password123'),
    role: 'user',
    skillLevel: 'beginner'
  });
  testUserId = user.id;

  userToken = signToken({
    id: user.id,
    email: user.email,
    role: user.role
  });

  const category = await sequelize.models.Category.create({
    name: 'street',
    description: 'Street skating'
  });
  categoryId = category.id;

  const spot = await sequelize.models.Spot.create({
    name: 'Favorite Spot',
    latitude: 40.7128,
    longitude: -74.0060,
    categoryId,
    createdBy: testUserId
  });
  spotId = spot.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('GET /api/favorites', () => {
  it('should return empty favorites initially', async () => {
    const response = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('spots');
    expect(response.body.spots.length).toBe(0);
  });

  it('should return 401 without authentication', async () => {
    const response = await request(app)
      .get('/api/favorites');

    expect(response.status).toBe(401);
  });
});

describe('POST /api/favorites', () => {
  it('should add spot to favorites', async () => {
    const response = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ spotId });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('message', 'Spot added to favorites');
    expect(response.body).toHaveProperty('spotId', spotId);
  });

  it('should return 400 for duplicate favorite', async () => {
    const response = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ spotId });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Spot already in favorites');
  });

  it('should return 400 for missing spotId', async () => {
    const response = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it('should return 404 for non-existent spot', async () => {
    const response = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ spotId: 99999 });

    expect(response.status).toBe(404);
  });
});

describe('GET /api/favorites (after adding)', () => {
  it('should list favorited spots', async () => {
    const response = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.spots.length).toBe(1);
    expect(response.body.spots[0]).toHaveProperty('id', spotId);
    expect(response.body.spots[0]).toHaveProperty('isFavorited', true);
  });
});

describe('DELETE /api/favorites/:spotId', () => {
  it('should remove spot from favorites', async () => {
    const response = await request(app)
      .delete(`/api/favorites/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message', 'Spot removed from favorites');
  });

  it('should return 404 for non-favorited spot', async () => {
    const response = await request(app)
      .delete(`/api/favorites/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });
});