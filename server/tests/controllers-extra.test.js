const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let userToken;
let adminToken;
let testUserId;
let adminId;
let categoryId;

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

  const admin = await sequelize.models.User.create({
    email: 'admin@example.com',
    username: 'admin',
    password: hash('admin123'),
    role: 'admin',
    skillLevel: 'advanced'
  });
  adminId = admin.id;

  adminToken = signToken({
    id: admin.id,
    email: admin.email,
    role: admin.role
  });

  const category = await sequelize.models.Category.create({
    name: 'street',
    description: 'Street skating'
  });
  categoryId = category.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('Spot Controller - Additional Error Paths', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Test Spot',
      latitude: 40.7128,
      longitude: -74.0060,
      categoryId,
      createdBy: testUserId
    });
    spotId = spot.id;
  });

  it('GET /api/spots/:id - should handle database error', async () => {
    // Mock findByPk to throw error
    const originalFindByPk = sequelize.models.Spot.findByPk;
    sequelize.models.Spot.findByPk = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.findByPk = originalFindByPk;
  });

  it('POST /api/spots - should handle category not found', async () => {
    const response = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'New Spot',
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId: 99999
      });

    expect(response.status).toBe(404);
  });

  it('PUT /api/spots/:id - should handle category not found on update', async () => {
    const response = await request(app)
      .put(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        categoryId: 99999
      });

    expect(response.status).toBe(404);
  });

  it('PUT /api/spots/:id - should handle database error on update', async () => {
    const originalUpdate = sequelize.models.Spot.prototype.update;
    sequelize.models.Spot.prototype.update = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .put(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Updated' });

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.prototype.update = originalUpdate;
  });

  it('DELETE /api/spots/:id - should handle database error on delete', async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Deletable Spot',
      latitude: 40.7128,
      longitude: -74.0060,
      categoryId,
      createdBy: testUserId
    });

    const originalDestroy = sequelize.models.Spot.prototype.destroy;
    sequelize.models.Spot.prototype.destroy = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .delete(`/api/spots/${spot.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.prototype.destroy = originalDestroy;
  });

  it('GET /api/spots - should handle search with special characters', async () => {
    const response = await request(app)
      .get('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ search: 'test%spot' });

    expect(response.status).toBe(200);
  });

  it('GET /api/spots - should handle invalid page parameter', async () => {
    const response = await request(app)
      .get('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ page: 'invalid' });

    expect(response.status).toBe(200);
    expect(response.body.currentPage).toBe(1);
  });

  it('GET /api/spots - should handle invalid limit parameter', async () => {
    const response = await request(app)
      .get('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ limit: 'invalid' });

    expect(response.status).toBe(200);
  });

  it('GET /api/spots - should handle lat/lng/radius search', async () => {
    const response = await request(app)
      .get('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ lat: 40.7128, lng: -74.0060, radius: 10 });

    expect(response.status).toBe(200);
  });
});

describe('Activity Controller - Additional Error Paths', () => {
  let activityId;

  beforeAll(async () => {
    const activity = await sequelize.models.Activity.create({
      date: '2024-01-15',
      trickName: 'Ollie',
      categoryId,
      userId: testUserId
    });
    activityId = activity.id;
  });

  it('GET /api/activities - should handle database error', async () => {
    const originalFindAndCountAll = sequelize.models.Activity.findAndCountAll;
    sequelize.models.Activity.findAndCountAll = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Activity.findAndCountAll = originalFindAndCountAll;
  });

  it('POST /api/activities - should handle category not found', async () => {
    const response = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        date: '2024-01-20',
        trickName: 'Kickflip',
        categoryId: 99999
      });

    expect(response.status).toBe(404);
  });

  it('PUT /api/activities/:id - should handle category not found on update', async () => {
    const response = await request(app)
      .put(`/api/activities/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ categoryId: 99999 });

    expect(response.status).toBe(404);
  });

  it('PUT /api/activities/:id - should handle database error on update', async () => {
    const originalUpdate = sequelize.models.Activity.prototype.update;
    sequelize.models.Activity.prototype.update = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .put(`/api/activities/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ notes: 'Updated' });

    expect(response.status).toBe(500);
    
    sequelize.models.Activity.prototype.update = originalUpdate;
  });

  it('DELETE /api/activities/:id - should handle database error on delete', async () => {
    const activity = await sequelize.models.Activity.create({
      date: '2024-02-01',
      trickName: 'Deletable',
      userId: testUserId
    });

    const originalDestroy = sequelize.models.Activity.prototype.destroy;
    sequelize.models.Activity.prototype.destroy = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .delete(`/api/activities/${activity.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Activity.prototype.destroy = originalDestroy;
  });
});

describe('Favorite Controller - Additional Error Paths', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Favorite Spot',
      latitude: 40.7128,
      longitude: -74.0060,
      categoryId,
      createdBy: testUserId
    });
    spotId = spot.id;
  });

  it('GET /api/favorites - should handle database error', async () => {
    const originalFindAndCountAll = sequelize.models.Favorite.findAndCountAll;
    sequelize.models.Favorite.findAndCountAll = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Favorite.findAndCountAll = originalFindAndCountAll;
  });

  it('POST /api/favorites - should handle database error on create', async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'New Spot for Fav',
      latitude: 40.7128,
      longitude: -74.0060,
      categoryId,
      createdBy: testUserId
    });

    const originalCreate = sequelize.models.Favorite.create;
    sequelize.models.Favorite.create = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .post('/api/favorites')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ spotId: spot.id });

    expect(response.status).toBe(500);
    
    sequelize.models.Favorite.create = originalCreate;
  });

  it('DELETE /api/favorites/:spotId - should handle database error on delete', async () => {
    await sequelize.models.Favorite.create({ userId: testUserId, spotId });

    const originalDestroy = sequelize.models.Favorite.prototype.destroy;
    sequelize.models.Favorite.prototype.destroy = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .delete(`/api/favorites/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Favorite.prototype.destroy = originalDestroy;
  });
});