const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');

beforeAll(async () => {
  await sequelize.sync({ force: true });

  await sequelize.models.Category.bulkCreate([
    { name: 'street', description: 'Street skating' },
    { name: 'park', description: 'Skatepark' },
    { name: 'vert', description: 'Vertical skating' }
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

describe('GET /api/categories', () => {
  it('should list all categories', async () => {
    const response = await request(app)
      .get('/api/categories');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('categories');
    expect(response.body.categories.length).toBe(3);
    expect(response.body.categories[0]).toHaveProperty('name');
    expect(response.body.categories[0]).toHaveProperty('description');
  });

  it('should return categories ordered by name', async () => {
    const response = await request(app)
      .get('/api/categories');

    const names = response.body.categories.map(c => c.name);
    expect(names).toEqual(['park', 'street', 'vert']);
  });
});

describe('GET /api/categories/:id', () => {
  let categoryId;

  beforeAll(async () => {
    const category = await sequelize.models.Category.findOne({ where: { name: 'street' } });
    categoryId = category.id;
  });

  it('should return category detail', async () => {
    const response = await request(app)
      .get(`/api/categories/${categoryId}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('category');
    expect(response.body.category).toHaveProperty('id', categoryId);
    expect(response.body.category).toHaveProperty('name', 'street');
  });

  it('should return 404 for non-existent category', async () => {
    const response = await request(app)
      .get('/api/categories/99999');

    expect(response.status).toBe(404);
  });
});

describe('GET /api/categories - error handling', () => {
  it('should handle database error on list', async () => {
    const originalFindAll = sequelize.models.Category.findAll;
    sequelize.models.Category.findAll = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get('/api/categories');

    expect(response.status).toBe(500);
    
    sequelize.models.Category.findAll = originalFindAll;
  });
});

describe('GET /api/categories/:id - error handling', () => {
  let categoryId;

  beforeAll(async () => {
    const category = await sequelize.models.Category.findOne({ where: { name: 'street' } });
    categoryId = category.id;
  });

  it('should handle database error on getById', async () => {
    const originalFindByPk = sequelize.models.Category.findByPk;
    sequelize.models.Category.findByPk = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get(`/api/categories/${categoryId}`);

    expect(response.status).toBe(500);
    
    sequelize.models.Category.findByPk = originalFindByPk;
  });
});