const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let userToken;

beforeAll(async () => {
  await sequelize.sync({ force: true });
  const user = await sequelize.models.User.create({
    email: 'fav@example.com',
    username: 'favuser',
    password: hash('password123'),
    role: 'user',
    skillLevel: 'beginner'
  });
  userToken = signToken({ id: user.id, email: user.email, role: user.role });

  const category = await sequelize.models.Category.create({ name: 'street', description: 'Street' });
  const spot = await sequelize.models.Spot.create({
    name: 'Fav Spot',
    latitude: 1,
    longitude: 2,
    categoryId: category.id,
    createdBy: user.id
  });
  await sequelize.models.Favorite.create({ userId: user.id, spotId: spot.id });
});

afterAll(async () => {
  await sequelize.close();
});

describe('favorite branches', () => {
  it('remove existing favorite', async () => {
    const res = await request(app).delete('/api/favorites/1').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
  });

  it('remove non-existent favorite', async () => {
    const res = await request(app).delete('/api/favorites/999').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Favorite not found');
  });
});