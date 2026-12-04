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

  await sequelize.models.Spot.bulkCreate([
    {
      name: 'Test Spot 1',
      description: 'A great street spot',
      latitude: 40.7128,
      longitude: -74.0060,
      address: '123 Main St',
      categoryId,
      createdBy: testUserId,
      isPublic: true
    },
    {
      name: 'Test Spot 2',
      description: 'Another spot',
      latitude: 34.0522,
      longitude: -118.2437,
      address: '456 Oak Ave',
      categoryId,
      createdBy: adminId,
      isPublic: true
    }
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

describe('GET /api/spots', () => {
  it('should list spots publicly', async () => {
    const response = await request(app)
      .get('/api/spots');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('spots');
    expect(response.body.spots.length).toBeGreaterThanOrEqual(2);
  });

  it('should filter by search', async () => {
    const response = await request(app)
      .get('/api/spots')
      .query({ search: 'Test Spot 1' });

    expect(response.status).toBe(200);
    expect(response.body.spots.length).toBe(1);
    expect(response.body.spots[0].name).toBe('Test Spot 1');
  });

  it('should filter by categoryId', async () => {
    const response = await request(app)
      .get('/api/spots')
      .query({ categoryId });

    expect(response.status).toBe(200);
    expect(response.body.spots.every(s => s.categoryId === categoryId)).toBe(true);
  });

  it('should paginate results', async () => {
    const response = await request(app)
      .get('/api/spots')
      .query({ page: 1, limit: 1 });

    expect(response.status).toBe(200);
    expect(response.body.spots.length).toBe(1);
    expect(response.body.currentPage).toBe(1);
  });
});

describe('GET /api/spots/:id', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.findOne({ where: { name: 'Test Spot 1' } });
    spotId = spot.id;
  });

  it('should return spot detail', async () => {
    const response = await request(app)
      .get(`/api/spots/${spotId}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('spot');
    expect(response.body.spot).toHaveProperty('id', spotId);
    expect(response.body.spot).toHaveProperty('name', 'Test Spot 1');
    expect(response.body.spot).toHaveProperty('isFavorited', false);
  });

  it('should return 404 for non-existent spot', async () => {
    const response = await request(app)
      .get('/api/spots/99999');

    expect(response.status).toBe(404);
  });
});

describe('POST /api/spots', () => {
  it('should create spot when authenticated', async () => {
    const response = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'New Spot',
        description: 'Created via API',
        latitude: 51.5074,
        longitude: -0.1278,
        address: 'London, UK',
        categoryId
      });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('spot');
    expect(response.body.spot).toHaveProperty('name', 'New Spot');
    expect(response.body.spot).toHaveProperty('createdBy', testUserId);
  });

  it('should return 401 without authentication', async () => {
    const response = await request(app)
      .post('/api/spots')
      .send({
        name: 'Unauthorized Spot',
        latitude: 0,
        longitude: 0,
        categoryId
      });

    expect(response.status).toBe(401);
  });

  it('should return 400 for invalid input', async () => {
    const response = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: '',
        latitude: 'invalid',
        categoryId
      });

    expect(response.status).toBe(400);
  });
});

describe('PUT /api/spots/:id', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Updatable Spot',
      latitude: 48.8566,
      longitude: 2.3522,
      categoryId,
      createdBy: testUserId
    });
    spotId = spot.id;
  });

  it('should update own spot', async () => {
    const response = await request(app)
      .put(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Updated Spot Name',
        description: 'Updated description'
      });

    expect(response.status).toBe(200);
    expect(response.body.spot).toHaveProperty('name', 'Updated Spot Name');
  });

  it('should return 404 for other user spot', async () => {
    const adminSpot = await sequelize.models.Spot.create({
      name: 'Admin Spot',
      latitude: 35.6762,
      longitude: 139.6503,
      categoryId,
      createdBy: adminId
    });

    const response = await request(app)
      .put(`/api/spots/${adminSpot.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });

    expect(response.status).toBe(404);
  });

  it('should return 404 for non-existent spot', async () => {
    const response = await request(app)
      .put('/api/spots/99999')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Test' });

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/spots/:id', () => {
  it('should delete own spot', async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Deletable Spot',
      latitude: 55.7558,
      longitude: 37.6173,
      categoryId,
      createdBy: testUserId
    });

    const response = await request(app)
      .delete(`/api/spots/${spot.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message', 'Spot deleted successfully');
  });

  it('should return 404 for other user spot', async () => {
    const adminSpot = await sequelize.models.Spot.create({
      name: 'Admin Spot 2',
      latitude: -33.8688,
      longitude: 151.2093,
      categoryId,
      createdBy: adminId
    });

    const response = await request(app)
      .delete(`/api/spots/${adminSpot.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });
});

describe('GET /api/spots - authenticated', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Auth Test Spot',
      latitude: 40.7128,
      longitude: -74.0060,
      categoryId,
      createdBy: testUserId
    });
    spotId = spot.id;
  });

  it('should list spots with isFavorited when authenticated', async () => {
    // Create favorite in the test to ensure it's committed
    const fav = await sequelize.models.Favorite.create({ userId: testUserId, spotId });
    console.log('Created favorite:', fav.toJSON());
    
    // Verify favorite exists
    const favorites = await sequelize.models.Favorite.findAll({ where: { userId: testUserId } });
    console.log('User favorites:', favorites.map(f => f.toJSON()));
    
    // Decode token to verify userId
    const { verifyToken } = require('../src/utils/jwt');
    const payload = verifyToken(userToken);
    console.log('Token payload:', payload);
    
    // Test direct controller call
    const SpotController = require('../src/controllers/spotController');
    const mockReq = {
      query: {},
      loginInfo: { userId: testUserId, email: 'test@example.com', role: 'user' }
    };
    const mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    const mockNext = jest.fn();
    
    await SpotController.list(mockReq, mockRes, mockNext);
    console.log('Controller response:', mockRes.json.mock.calls[0]?.[0]);
    
    // Test HTTP request with debug
    const response = await request(app)
      .get('/api/spots')
      .set('Authorization', `Bearer ${userToken}`);
    
    console.log('HTTP response spots:', response.body.spots.map(s => ({ id: s.id, isFavorited: s.isFavorited })));
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('spots');
    const spot = response.body.spots.find(s => s.id === spotId);
    expect(spot).toBeDefined();
    expect(spot.isFavorited).toBe(true);
  });
});

describe('GET /api/spots/:id - authenticated', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Auth Detail Spot',
      latitude: 34.0522,
      longitude: -118.2437,
      categoryId,
      createdBy: testUserId
    });
    spotId = spot.id;
  });

  afterEach(async () => {
    await sequelize.models.Favorite.destroy({ where: { spotId, userId: testUserId } });
  });

  it('should return spot detail with isFavorited when authenticated', async () => {
    await sequelize.models.Favorite.create({ userId: testUserId, spotId });

    const response = await request(app)
      .get(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.spot).toHaveProperty('isFavorited', true);
    expect(response.body.spot).toHaveProperty('favoriteCount', 1);
  });

  it('should return spot detail with isFavorited false when not favorited', async () => {
    const response = await request(app)
      .get(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.spot).toHaveProperty('isFavorited', false);
  });
});

describe('GET /api/spots - error handling', () => {
  it('should handle database error on list', async () => {
    const originalFindAndCountAll = sequelize.models.Spot.findAndCountAll;
    sequelize.models.Spot.findAndCountAll = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get('/api/spots');

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.findAndCountAll = originalFindAndCountAll;
  });
});

describe('GET /api/spots/:id - error handling', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.findOne({ where: { name: 'Test Spot 1' } });
    spotId = spot.id;
  });

  it('should handle database error on getById', async () => {
    const originalFindByPk = sequelize.models.Spot.findByPk;
    sequelize.models.Spot.findByPk = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get(`/api/spots/${spotId}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.findByPk = originalFindByPk;
  });
});

describe('POST /api/spots - error handling', () => {
  it('should handle database error on create', async () => {
    const originalCreate = sequelize.models.Spot.create;
    sequelize.models.Spot.create = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .post('/api/spots')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'New Spot',
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId
      });

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.create = originalCreate;
  });
});

describe('PUT /api/spots/:id - error handling', () => {
  let spotId;

  beforeAll(async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Updatable Spot 2',
      latitude: 48.8566,
      longitude: 2.3522,
      categoryId,
      createdBy: testUserId
    });
    spotId = spot.id;
  });

  it('should handle database error on update', async () => {
    const originalUpdate = sequelize.models.Spot.prototype.update;
    sequelize.models.Spot.prototype.update = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .put(`/api/spots/${spotId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Updated' });

    expect(response.status).toBe(500);
    
    sequelize.models.Spot.prototype.update = originalUpdate;
  });
});

describe('DELETE /api/spots/:id - error handling', () => {
  it('should handle database error on delete', async () => {
    const spot = await sequelize.models.Spot.create({
      name: 'Deletable Spot 2',
      latitude: 55.7558,
      longitude: 37.6173,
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
});