const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let userToken;
let testUserId;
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

  const category = await sequelize.models.Category.create({
    name: 'flatground',
    description: 'Flatground tricks'
  });
  categoryId = category.id;

  await sequelize.models.Activity.bulkCreate([
    {
      date: '2024-01-15',
      trickName: 'Ollie',
      categoryId,
      durationMinutes: 60,
      notes: 'First session',
      rating: 3,
      userId: testUserId
    },
    {
      date: '2024-01-20',
      trickName: 'Kickflip',
      categoryId,
      durationMinutes: 90,
      notes: 'Getting closer',
      rating: 4,
      userId: testUserId
    }
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

describe('GET /api/activities', () => {
  it('should list user activities', async () => {
    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('activities');
    expect(response.body.activities.length).toBeGreaterThanOrEqual(2);
  });

  it('should filter by dateFrom', async () => {
    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ dateFrom: '2024-01-18' });

    expect(response.status).toBe(200);
    expect(response.body.activities.every(a => a.date >= '2024-01-18')).toBe(true);
  });

  it('should filter by dateTo', async () => {
    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ dateTo: '2024-01-18' });

    expect(response.status).toBe(200);
    expect(response.body.activities.every(a => a.date <= '2024-01-18')).toBe(true);
  });

  it('should filter by dateFrom and dateTo', async () => {
    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ dateFrom: '2024-01-10', dateTo: '2024-01-20' });

    expect(response.status).toBe(200);
    expect(response.body.activities.every(a => a.date >= '2024-01-10' && a.date <= '2024-01-20')).toBe(true);
  });

  it('should filter by trick', async () => {
    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ trick: 'Ollie' });

    expect(response.status).toBe(200);
    expect(response.body.activities.every(a => a.trickName.includes('Ollie'))).toBe(true);
  });

  it('should paginate results', async () => {
    const response = await request(app)
      .get('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .query({ page: 1, limit: 1 });

    expect(response.status).toBe(200);
    expect(response.body.activities.length).toBe(1);
  });

  it('should return 401 without authentication', async () => {
    const response = await request(app)
      .get('/api/activities');

    expect(response.status).toBe(401);
  });
});

describe('GET /api/activities/:id', () => {
  let activityId;

  beforeAll(async () => {
    const activity = await sequelize.models.Activity.findOne({ where: { trickName: 'Ollie' } });
    activityId = activity.id;
  });

  it('should return activity detail', async () => {
    const response = await request(app)
      .get(`/api/activities/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('activity');
    expect(response.body.activity).toHaveProperty('id', activityId);
    expect(response.body.activity).toHaveProperty('trickName', 'Ollie');
  });

  it('should return 404 for other user activity', async () => {
    const otherUser = await sequelize.models.User.create({
      email: 'other@example.com',
      username: 'otheruser',
      password: hash('password123'),
      role: 'user'
    });

    const otherActivity = await sequelize.models.Activity.create({
      date: '2024-02-01',
      trickName: 'Heelflip',
      userId: otherUser.id
    });

    const response = await request(app)
      .get(`/api/activities/${otherActivity.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });
});

describe('POST /api/activities', () => {
  it('should create activity', async () => {
    const response = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        date: '2024-02-15',
        trickName: 'Pop Shove-It',
        categoryId,
        durationMinutes: 45,
        notes: 'Learning the scoop',
        rating: 2
      });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('activity');
    expect(response.body.activity).toHaveProperty('trickName', 'Pop Shove-It');
    expect(response.body.activity).toHaveProperty('userId', testUserId);
  });

  it('should return 400 for missing required fields', async () => {
    const response = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        date: '2024-02-15'
      });

    expect(response.status).toBe(400);
  });
});

describe('PUT /api/activities/:id', () => {
  let activityId;

  beforeAll(async () => {
    const activity = await sequelize.models.Activity.create({
      date: '2024-03-01',
      trickName: 'Manual',
      userId: testUserId
    });
    activityId = activity.id;
  });

  it('should update own activity', async () => {
    const response = await request(app)
      .put(`/api/activities/${activityId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        notes: 'Updated notes',
        rating: 5
      });

    expect(response.status).toBe(200);
    expect(response.body.activity).toHaveProperty('notes', 'Updated notes');
    expect(response.body.activity).toHaveProperty('rating', 5);
  });

  it('should return 404 for other user activity', async () => {
    const otherUser = await sequelize.models.User.create({
      email: 'other2@example.com',
      username: 'otheruser2',
      password: hash('password123'),
      role: 'user'
    });

    const otherActivity = await sequelize.models.Activity.create({
      date: '2024-03-01',
      trickName: '360 Flip',
      userId: otherUser.id
    });

    const response = await request(app)
      .put(`/api/activities/${otherActivity.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ notes: 'Hacked' });

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/activities/:id', () => {
  it('should delete own activity', async () => {
    const activity = await sequelize.models.Activity.create({
      date: '2024-04-01',
      trickName: 'Deletable Trick',
      userId: testUserId
    });

    const response = await request(app)
      .delete(`/api/activities/${activity.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message', 'Activity deleted successfully');
  });

  it('should return 404 for other user activity', async () => {
    const otherUser = await sequelize.models.User.create({
      email: 'other3@example.com',
      username: 'otheruser3',
      password: hash('password123'),
      role: 'user'
    });

    const otherActivity = await sequelize.models.Activity.create({
      date: '2024-04-01',
      trickName: 'Admin Trick',
      userId: otherUser.id
    });

    const response = await request(app)
      .delete(`/api/activities/${otherActivity.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(404);
  });
});