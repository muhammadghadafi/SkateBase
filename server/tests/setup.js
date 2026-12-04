process.env.NODE_ENV = 'test';
process.env.SECRET_KEY = 'test-secret-key-for-testing-only';
process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
process.env.GEMINI_API_KEY = 'test-gemini-api-key';
process.env.YOUTUBE_API_KEY = 'test-youtube-api-key';

const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');

let adminToken;
let userToken;
let testUserId;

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

  adminToken = signToken({
    id: admin.id,
    email: admin.email,
    role: admin.role
  });

  await sequelize.models.Category.bulkCreate([
    { name: 'street', description: 'Street skating' },
    { name: 'park', description: 'Skatepark' },
    { name: 'vert', description: 'Vertical skating' },
    { name: 'flatground', description: 'Flatground tricks' },
    { name: 'transition', description: 'Transition skating' }
  ]);
});

afterAll(async () => {
  await sequelize.close();
});

module.exports = { adminToken, userToken, testUserId };