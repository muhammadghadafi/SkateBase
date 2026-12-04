jest.mock('google-auth-library', () => {
  const mockVerifyIdToken = jest.fn();
  return {
    OAuth2Client: jest.fn().mockImplementation(() => ({
      verifyIdToken: mockVerifyIdToken
    })),
    __mockVerifyIdToken: mockVerifyIdToken
  };
});

const request = require('supertest');
const fs = require('fs');
const path = require('path');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken } = require('../src/utils/jwt');
const { OAuth2Client, __mockVerifyIdToken: mockVerifyIdToken } = require('google-auth-library');
const { AVATAR_DIR } = require('../src/middlewares/upload');

const app = require('../src/app');

let userToken;
let testUserId;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const user = await sequelize.models.User.create({
    email: 'test@example.com',
    username: 'testuser',
    password: 'password123',
    role: 'user',
    skillLevel: 'beginner'
  });
  testUserId = user.id;

  userToken = signToken({
    id: user.id,
    email: user.email,
    role: user.role
  });
});

afterAll(async () => {
  await sequelize.close();
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('POST /api/auth/google', () => {
  it('should return 400 when idToken is missing', async () => {
    const response = await request(app)
      .post('/api/auth/google')
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'ID token is required');
  });

  it('should login with valid Google ID token (new user)', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        sub: 'google123',
        email: 'newuser@gmail.com',
        name: 'New User',
        picture: 'https://example.com/avatar.jpg'
      })
    });

    const response = await request(app)
      .post('/api/auth/google')
      .send({ idToken: 'valid-google-token' });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('access_token');
    expect(response.body).toHaveProperty('user');
    expect(response.body.user).toHaveProperty('email', 'newuser@gmail.com');
    expect(response.body.user).toHaveProperty('googleId', 'google123');
  });

  it('should login with valid Google ID token (existing user by googleId)', async () => {
    const existingUser = await sequelize.models.User.create({
      email: 'existing@gmail.com',
      username: 'existinguser',
      password: hash('password123'),
      googleId: 'google456',
      role: 'user'
    });

    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        sub: 'google456',
        email: 'existing@gmail.com',
        name: 'Existing User',
        picture: 'https://example.com/avatar2.jpg'
      })
    });

    const response = await request(app)
      .post('/api/auth/google')
      .send({ idToken: 'valid-google-token' });

    expect(response.status).toBe(200);
    expect(response.body.user).toHaveProperty('id', existingUser.id);
    expect(response.body.user).toHaveProperty('email', 'existing@gmail.com');
  });

  it('should link Google account to existing user by email', async () => {
    const existingUser = await sequelize.models.User.create({
      email: 'linkme@gmail.com',
      username: 'linkme',
      password: hash('password123'),
      role: 'user'
    });

    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        sub: 'google789',
        email: 'linkme@gmail.com',
        name: 'Link Me',
        picture: 'https://example.com/avatar3.jpg'
      })
    });

    const response = await request(app)
      .post('/api/auth/google')
      .send({ idToken: 'valid-google-token' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'This email is already registered. Please sign in with your password.');
  });

  it('should return 401 for invalid Google token', async () => {
    mockVerifyIdToken.mockRejectedValue(new Error('Invalid token'));

    const response = await request(app)
      .post('/api/auth/google')
      .send({ idToken: 'invalid-token' });

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message', 'Invalid Google token');
  });
});

describe('POST /api/auth/register', () => {
  it('should register a new user and return a token', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'New User', email: 'register@example.com', password: 'password123' });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('access_token');
    expect(response.body.user).toHaveProperty('email', 'register@example.com');
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('should reject duplicate email', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Dup User', email: 'register@example.com', password: 'password123' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Email already registered');
  });

  it('should reject short password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'Short Pass', email: 'short@example.com', password: '123' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Password must be at least 5 characters');
  });
});

describe('POST /api/auth/login', () => {
  it('should login with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('access_token');
    expect(response.body.user).toHaveProperty('email', 'test@example.com');
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('should return 401 with wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message', 'Invalid email or password');
  });

  it('should return 401 for non-existent email', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'password123' });

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message', 'Invalid email or password');
  });

  it('should return 401 for a Google-only account (no password)', async () => {
    await sequelize.models.User.create({
      email: 'googleonly@example.com',
      username: 'googleonly',
      googleId: 'googleonlyid',
      role: 'user'
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'googleonly@example.com', password: 'password123' });

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message', 'Invalid email or password');
  });
});

describe('PUT /api/auth/profile', () => {
  it('should update own profile fields', async () => {
    const response = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ displayName: 'Skater One', skillLevel: 'intermediate', preferredTricks: ['ollie', 'kickflip'], avatarUrl: 'https://example.com/me.png' });

    expect(response.status).toBe(200);
    expect(response.body.user).toHaveProperty('displayName', 'Skater One');
    expect(response.body.user).toHaveProperty('skillLevel', 'intermediate');
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).toHaveProperty('email', 'test@example.com');
  });

  it('should reject invalid skill level', async () => {
    const response = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ skillLevel: 'expert' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Invalid skill level');
  });

  it('should reject non-HTTPS avatar URL', async () => {
    const response = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ avatarUrl: 'http://example.com/me.png' });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Invalid avatar URL. Must be a valid HTTPS URL.');
  });

  it('should require authentication', async () => {
    const response = await request(app)
      .put('/api/auth/profile')
      .send({ displayName: 'No Auth' });

    expect(response.status).toBe(401);
  });
});

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

function managedAvatarFiles() {
  try {
    return fs.readdirSync(AVATAR_DIR);
  } catch {
    return [];
  }
}

describe('POST /api/auth/profile/avatar', () => {
  const createdFiles = [];

  afterEach(() => {
    for (const name of managedAvatarFiles()) {
      if (!createdFiles.includes(name)) createdFiles.push(name);
    }
  });

  afterAll(() => {
    for (const name of createdFiles) {
      try {
        fs.unlinkSync(path.join(AVATAR_DIR, name));
      } catch {
        /* ignore */
      }
    }
  });

  it('should upload avatar for authenticated user', async () => {
    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'test.png');

    expect(response.status).toBe(200);
    expect(response.body.user.avatarUrl).toMatch(/^\/uploads\/avatars\/.+\.png$/);
    const stored = path.join(AVATAR_DIR, path.basename(response.body.user.avatarUrl));
    expect(fs.existsSync(stored)).toBe(true);
    createdFiles.push(path.basename(response.body.user.avatarUrl));
  });

  it('should return 401 without authentication', async () => {
    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .attach('avatar', PNG_1X1, 'test.png');

    expect(response.status).toBe(401);
  });

  it('should reject missing file', async () => {
    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'Image file is required');
  });

  it('should reject invalid file type', async () => {
    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', Buffer.from('not an image'), 'test.txt');

    expect(response.status).toBe(400);
  });

  it('should reject file exceeding 2 MB', async () => {
    const big = Buffer.alloc(2 * 1024 * 1024 + 1, 0);
    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', big, 'big.png');

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('message', 'File too large. Maximum size is 2 MB');
  });

  it('should allow replacing own avatar and remove old managed file', async () => {
    const first = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'first.png');
    const firstUrl = first.body.user.avatarUrl;
    const firstName = path.basename(firstUrl);

    const second = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'second.png');
    const secondName = path.basename(second.body.user.avatarUrl);
    createdFiles.push(secondName);

    expect(second.status).toBe(200);
    expect(second.body.user.avatarUrl).not.toBe(firstUrl);
    expect(fs.existsSync(path.join(AVATAR_DIR, firstName))).toBe(false);
    expect(fs.existsSync(path.join(AVATAR_DIR, secondName))).toBe(true);
  });

  it("should not let one user change another user's avatar", async () => {
    const other = await sequelize.models.User.create({
      email: 'otheravatar@example.com',
      username: 'otheravatar',
      password: 'password123',
      role: 'user',
    });
    const otherToken = signToken({ id: other.id, email: other.email, role: other.role });
    const before = other.avatarUrl;

    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${otherToken}`)
      .attach('avatar', PNG_1X1, 'x.png');

    const after = await sequelize.models.User.findByPk(other.id);
    expect(response.status).toBe(200);
    expect(after.avatarUrl).not.toBe(before);
    expect(after.avatarUrl).not.toBe((await sequelize.models.User.findByPk(testUserId)).avatarUrl);
  });

  it('should keep Google email, googleId, password, and role unchanged', async () => {
    const before = await sequelize.models.User.findByPk(testUserId);
    await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'keep.png');
    const after = await sequelize.models.User.findByPk(testUserId);

    expect(after.email).toBe(before.email);
    expect(after.googleId).toBe(before.googleId);
    expect(after.password).toBe(before.password);
    expect(after.role).toBe(before.role);
  });

  it('should clean up new file and keep old avatar when DB update fails', async () => {
    const first = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'old.png');
    const oldUrl = first.body.user.avatarUrl;
    const oldName = path.basename(oldUrl);
    createdFiles.push(oldName);

    const originalSave = sequelize.models.User.prototype.save;
    sequelize.models.User.prototype.save = jest.fn().mockRejectedValue(new Error('DB Error'));
    const response = await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'new.png');
    sequelize.models.User.prototype.save = originalSave;

    expect(response.status).toBe(500);
    const current = await sequelize.models.User.findByPk(testUserId);
    expect(current.avatarUrl).toBe(oldUrl);
    expect(fs.existsSync(path.join(AVATAR_DIR, oldName))).toBe(true);
  });

  it('should never delete external Google avatar URL', async () => {
    const external = 'https://lh3.googleusercontent.com/a/abc=s96';
    const u = await sequelize.models.User.findByPk(testUserId);
    u.avatarUrl = external;
    await u.save();

    await request(app)
      .post('/api/auth/profile/avatar')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('avatar', PNG_1X1, 'ext.png');

    expect(fs.existsSync(external)).toBe(false);
  });
});

describe('GET /api/auth/me', () => {
  it('should return user profile with valid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('user');
    expect(response.body.user).toHaveProperty('email', 'test@example.com');
    expect(response.body.user).toHaveProperty('username', 'testuser');
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('should return 401 without token', async () => {
    const response = await request(app)
      .get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message');
  });

  it('should return 401 with invalid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalidtoken');

    expect(response.status).toBe(401);
    expect(response.body).toHaveProperty('message');
  });

  it('should return 401 for non-existent user (valid token but user deleted)', async () => {
    const fakeToken = signToken({ id: 99999, email: 'fake@example.com', role: 'user' });
    
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${fakeToken}`);

    expect(response.status).toBe(401);
  });

  it('should handle database error in getProfile', async () => {
    const originalFindByPk = sequelize.models.User.findByPk;
    sequelize.models.User.findByPk = jest.fn().mockRejectedValue(new Error('DB Error'));

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(500);
    
    sequelize.models.User.findByPk = originalFindByPk;
  });
});
describe('small focused auth tests', () => {
  it('register whitespace email', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: '   ', password: 'password123' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Email is required');
  });

  it('login missing password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'test@example.com' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Email and password are required');
  });

  it('profile empty displayName', async () => {
    const res = await request(app).put('/api/auth/profile').set('Authorization', `Bearer ${userToken}`).send({ displayName: '' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Display name is required');
  });
});
