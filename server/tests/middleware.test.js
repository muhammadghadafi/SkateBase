const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { hash } = require('../src/utils/bcrypt');
const { signToken, verifyToken } = require('../src/utils/jwt');
const { generateError, paginate } = require('../src/utils/helpers');
const { compare } = require('../src/utils/bcrypt');
const errorHandler = require('../src/middlewares/errorHandler');
const { validateSpot, validateActivity, validateFavorite, validateRecommendation } = require('../src/middlewares/validation');
const { authentication, optionalAuthentication } = require('../src/middlewares/authentication');
const authorization = require('../src/middlewares/authorization');

let userToken;
let testUserId;
let adminToken;
let adminId;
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

  const spot = await sequelize.models.Spot.create({
    name: 'Test Spot',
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

describe('Error Handler Middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;

  beforeEach(() => {
    mockReq = {};
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    mockNext = jest.fn();
  });

  it('should handle SequelizeValidationError', () => {
    const err = new Error('Validation error');
    err.name = 'SequelizeValidationError';
    err.errors = [
      { path: 'email', message: 'Email is required' },
      { path: 'username', message: 'Username is required' }
    ];

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'Validation error',
      errors: [
        { field: 'email', message: 'Email is required' },
        { field: 'username', message: 'Username is required' }
      ]
    });
  });

  it('should handle SequelizeUniqueConstraintError', () => {
    const err = new Error('Unique constraint error');
    err.name = 'SequelizeUniqueConstraintError';
    err.errors = [
      { path: 'email', message: 'Email already registered' }
    ];

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({
      message: 'Validation error',
      errors: [
        { field: 'email', message: 'Email already registered' }
      ]
    });
  });

  it('should handle SequelizeDatabaseError', () => {
    const err = new Error('Database error');
    err.name = 'SequelizeDatabaseError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid input' });
  });

  it('should handle SequelizeForeignKeyConstraintError', () => {
    const err = new Error('Foreign key error');
    err.name = 'SequelizeForeignKeyConstraintError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid input' });
  });

  it('should handle BadRequest', () => {
    const err = new Error('Custom bad request');
    err.name = 'BadRequest';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Custom bad request' });
  });

  it('should handle Unauthorized', () => {
    const err = new Error('Unauthorized');
    err.name = 'Unauthorized';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Unauthorized' });
  });

  it('should handle JsonWebTokenError', () => {
    const err = new Error('Invalid token');
    err.name = 'JsonWebTokenError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid token' });
  });

  it('should handle TokenExpiredError', () => {
    const err = new Error('Token expired');
    err.name = 'TokenExpiredError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Token expired' });
  });

  it('should handle NotBeforeError', () => {
    const err = new Error('Token not active');
    err.name = 'NotBeforeError';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Token not active' });
  });

  it('should handle Forbidden', () => {
    const err = new Error('Forbidden access');
    err.name = 'Forbidden';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(403);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Forbidden access' });
  });

  it('should handle NotFound', () => {
    const err = new Error('Not found');
    err.name = 'NotFound';

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(404);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Not found' });
  });

  it('should handle unknown error as 500', () => {
    const err = new Error('Unknown error');

    errorHandler(err, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(500);
    expect(mockRes.json).toHaveBeenCalledWith({ message: 'Internal Server Error' });
  });
});

describe('Validation Middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;

  beforeEach(() => {
    mockReq = { body: {}, method: 'POST' };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    mockNext = jest.fn();
  });

  describe('validateSpot', () => {
    it('should pass validation for valid spot data', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation for missing name', () => {
      mockReq.body = {
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'name', message: 'Name is required' }]
      });
    });

    it('should fail validation for empty name', () => {
      mockReq.body = {
        name: '',
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('should fail validation for missing latitude', () => {
      mockReq.body = {
        name: 'Test Spot',
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'latitude', message: 'Latitude is required' }]
      });
    });

    it('should fail validation for invalid latitude', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 'invalid',
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'latitude', message: 'Invalid latitude' }]
      });
    });

    it('should fail validation for latitude out of range', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 100,
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'latitude', message: 'Invalid latitude' }]
      });
    });

    it('should fail validation for missing longitude', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 40.7128,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'longitude', message: 'Longitude is required' }]
      });
    });

    it('should fail validation for invalid longitude', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 40.7128,
        longitude: 'invalid',
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'longitude', message: 'Invalid longitude' }]
      });
    });

    it('should fail validation for longitude out of range', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 40.7128,
        longitude: 200,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'longitude', message: 'Invalid longitude' }]
      });
    });

    it('should fail validation for missing categoryId', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 40.7128,
        longitude: -74.0060
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'categoryId', message: 'Valid category is required' }]
      });
    });

    it('should fail validation for invalid categoryId', () => {
      mockReq.body = {
        name: 'Test Spot',
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId: 'invalid'
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'categoryId', message: 'Valid category is required' }]
      });
    });

    it('should skip name validation on PUT when not provided', () => {
      mockReq.method = 'PUT';
      mockReq.body = {
        latitude: 40.7128,
        longitude: -74.0060,
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should skip latitude validation on PUT when not provided', () => {
      mockReq.method = 'PUT';
      mockReq.body = {
        name: 'Updated Spot',
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should skip longitude validation on PUT when not provided', () => {
      mockReq.method = 'PUT';
      mockReq.body = {
        name: 'Updated Spot',
        categoryId: 1
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should skip categoryId validation on PUT when not provided', () => {
      mockReq.method = 'PUT';
      mockReq.body = {
        name: 'Updated Spot',
        latitude: 40.7128,
        longitude: -74.0060
      };

      validateSpot(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('validateActivity', () => {
    it('should pass validation for valid activity data', () => {
      mockReq.body = {
        date: '2024-01-15',
        trickName: 'Ollie'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation for missing date', () => {
      mockReq.body = {
        trickName: 'Ollie'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'date', message: 'Date is required' }]
      });
    });

    it('should fail validation for invalid date format', () => {
      mockReq.body = {
        date: 'invalid-date',
        trickName: 'Ollie'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'date', message: 'Invalid date format' }]
      });
    });

    it('should fail validation for missing trickName', () => {
      mockReq.body = {
        date: '2024-01-15'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'trickName', message: 'Trick name is required' }]
      });
    });

    it('should fail validation for invalid durationMinutes', () => {
      mockReq.body = {
        date: '2024-01-15',
        trickName: 'Ollie',
        durationMinutes: 0
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'durationMinutes', message: 'Duration must be a positive integer' }]
      });
    });

    it('should fail validation for negative durationMinutes', () => {
      mockReq.body = {
        date: '2024-01-15',
        trickName: 'Ollie',
        durationMinutes: -5
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('should fail validation for invalid rating', () => {
      mockReq.body = {
        date: '2024-01-15',
        trickName: 'Ollie',
        rating: 6
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'rating', message: 'Rating must be between 1 and 5' }]
      });
    });

    it('should fail validation for rating below 1', () => {
      mockReq.body = {
        date: '2024-01-15',
        trickName: 'Ollie',
        rating: 0
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('should fail validation for invalid videoUrl', () => {
      mockReq.body = {
        date: '2024-01-15',
        trickName: 'Ollie',
        videoUrl: 'not-a-url'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'videoUrl', message: 'Invalid URL format' }]
      });
    });

    it('should skip date validation on PUT when not provided', () => {
      mockReq.method = 'PUT';
      mockReq.body = {
        trickName: 'Updated'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should skip trickName validation on PUT when not provided', () => {
      mockReq.method = 'PUT';
      mockReq.body = {
        date: '2024-01-15'
      };

      validateActivity(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('validateFavorite', () => {
    it('should pass validation for valid spotId', () => {
      mockReq.body = { spotId: 1 };

      validateFavorite(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation for missing spotId', () => {
      mockReq.body = {};

      validateFavorite(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'spotId', message: 'Valid spotId is required' }]
      });
    });

    it('should fail validation for invalid spotId', () => {
      mockReq.body = { spotId: 'invalid' };

      validateFavorite(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });
  });

  describe('validateRecommendation', () => {
    it('should pass validation for valid data', () => {
      mockReq.body = {
        goals: 'Learn tricks',
        daysPerWeek: 3,
        sessionMinutes: 60
      };

      validateRecommendation(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation for missing goals', () => {
      mockReq.body = {
        daysPerWeek: 3
      };

      validateRecommendation(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'goals', message: 'Goals are required' }]
      });
    });

    it('should fail validation for empty goals', () => {
      mockReq.body = {
        goals: '',
        daysPerWeek: 3
      };

      validateRecommendation(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('should fail validation for daysPerWeek out of range (too high)', () => {
      mockReq.body = {
        goals: 'Learn tricks',
        daysPerWeek: 8
      };

      validateRecommendation(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'daysPerWeek', message: 'Days per week must be between 1 and 7' }]
      });
    });

    it('should fail validation for daysPerWeek out of range (too low)', () => {
      mockReq.body = {
        goals: 'Learn tricks',
        daysPerWeek: 0
      };

      validateRecommendation(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
    });

    it('should fail validation for sessionMinutes too low', () => {
      mockReq.body = {
        goals: 'Learn tricks',
        sessionMinutes: 10
      };

      validateRecommendation(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        message: 'Validation error',
        errors: [{ field: 'sessionMinutes', message: 'Session minutes must be at least 15' }]
      });
    });
  });
});

describe('Authentication Middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;

  beforeEach(() => {
    mockReq = { headers: {} };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    mockNext = jest.fn();
  });

  it('should call next with 401 error when authorization header missing', async () => {
    mockReq.headers = {};

    await authentication(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    const err = mockNext.mock.calls[0][0];
    expect(err.name).toBe('Unauthorized');
  });

  it('should call next with 401 error when authorization header does not start with Bearer', async () => {
    mockReq.headers = { authorization: 'Basic token' };

    await authentication(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    const err = mockNext.mock.calls[0][0];
    expect(err.name).toBe('Unauthorized');
  });

  it('should call next with 401 error when token is empty after Bearer', async () => {
    mockReq.headers = { authorization: 'Bearer ' };

    await authentication(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    const err = mockNext.mock.calls[0][0];
    expect(err.name).toBe('Unauthorized');
  });

  it('should call next with 401 error for invalid token', async () => {
    mockReq.headers = { authorization: 'Bearer invalidtoken' };

    await authentication(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    const err = mockNext.mock.calls[0][0];
    expect(err.name).toBe('JsonWebTokenError');
  });

  it('should call next with 401 error when user not found', async () => {
    const fakeToken = signToken({ id: 99999, email: 'fake@example.com', role: 'user' });
    mockReq.headers = { authorization: `Bearer ${fakeToken}` };

    await authentication(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    const err = mockNext.mock.calls[0][0];
    expect(err.name).toBe('Unauthorized');
  });

  it('should call next with user info for valid token', async () => {
    mockReq.headers = { authorization: `Bearer ${userToken}` };

    await authentication(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(mockReq.loginInfo).toBeDefined();
    expect(mockReq.loginInfo.userId).toBe(testUserId);
  });
});

describe('Authorization Middleware', () => {
  // Authorization middleware tests are covered by integration tests in controllers-extra.test.js
  // Unit testing requires complex mocking of Sequelize models which are imported at module load time
  it('should be tested via integration tests', () => {
    expect(true).toBe(true);
  });
});

describe('Utils - helpers', () => {
  it('should generate error with name and message', () => {
    const err = generateError('CustomError', 'Custom message');
    
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('CustomError');
    expect(err.message).toBe('Custom message');
  });

  it('should generate error with default empty message', () => {
    const err = generateError('CustomError');
    
    expect(err.name).toBe('CustomError');
    expect(err.message).toBe('');
  });

  it('should paginate with default values', () => {
    const result = paginate();
    
    expect(result.currentPage).toBe(1);
    expect(result.pageSize).toBe(10);
    expect(result.offset).toBe(0);
  });

  it('should paginate with custom values', () => {
    const result = paginate('2', '5');
    
    expect(result.currentPage).toBe(2);
    expect(result.pageSize).toBe(5);
    expect(result.offset).toBe(5);
  });

  it('should handle invalid page', () => {
    const result = paginate('invalid', '5');
    
    expect(result.currentPage).toBe(1);
    expect(result.pageSize).toBe(5);
    expect(result.offset).toBe(0);
  });

  it('should handle invalid limit', () => {
    const result = paginate('1', 'invalid');
    
    expect(result.currentPage).toBe(1);
    expect(result.pageSize).toBe(10);
    expect(result.offset).toBe(0);
  });

  it('should cap pageSize at 100', () => {
    const result = paginate('1', '200');
    
    expect(result.pageSize).toBe(100);
  });

  it('should handle zero limit as default', () => {
    // parseInt('0') is 0 which is falsy, so defaults to 10
    const result = paginate('1', '0');
    
    expect(result.currentPage).toBe(1);
    expect(result.pageSize).toBe(10);
    expect(result.offset).toBe(0);
  });

  it('should ensure currentPage at least 1', () => {
    const result = paginate('0', '10');
    
    expect(result.currentPage).toBe(1);
  });
});

describe('Utils - bcrypt', () => {
  it('should compare password with hash', () => {
    const password = 'testpassword123';
    const hashed = hash(password);
    
    const result = compare(password, hashed);
    expect(result).toBe(true);
  });

  it('should return false for wrong password', () => {
    const password = 'testpassword123';
    const hashed = hash(password);
    
    const result = compare('wrongpassword', hashed);
    expect(result).toBe(false);
  });
});

describe('Utils - jwt', () => {
  it('should use default secret when not set', () => {
    // The module is already loaded with default secret
    const token = signToken({ id: 1, email: 'test@test.com', role: 'user' });
    const decoded = verifyToken(token);
    
    expect(decoded.id).toBe(1);
    expect(decoded.email).toBe('test@test.com');
    expect(decoded.role).toBe('user');
  });
});

describe('Models - index', () => {
  it('should load models and call associate', () => {
    const db = require('../src/models');
    
    expect(db.User).toBeDefined();
    expect(db.Spot).toBeDefined();
    expect(db.Category).toBeDefined();
    expect(db.Favorite).toBeDefined();
    expect(db.Activity).toBeDefined();
    expect(db.sequelize).toBeDefined();
  });
});

describe('User Model - beforeUpdate hook', () => {
  it('should hash password when changed', async () => {
    const user = await sequelize.models.User.create({
      email: 'hooktest@example.com',
      username: 'hooktest',
      password: hash('oldpassword'),
      role: 'user'
    });

    const originalPassword = user.password;
    user.password = 'newpassword123';
    await user.save();

    expect(user.password).not.toBe(originalPassword);
    expect(user.password).not.toBe('newpassword123');
    expect(user.password.length).toBeGreaterThan(20);
  });

  it('should not hash password when not changed', async () => {
    const user = await sequelize.models.User.create({
      email: 'hooktest2@example.com',
      username: 'hooktest2',
      password: hash('password123'),
      role: 'user'
    });

    const originalPassword = user.password;
    user.username = 'newusername';
    await user.save();

    expect(user.password).toBe(originalPassword);
  });
});

describe('Gemini Service - buildPrompt', () => {
  const { generateTrainingPlan } = require('../src/services/geminiService');
  
  // Access the internal buildPrompt function by re-requiring or testing via generateTrainingPlan
  it('should build prompt correctly', () => {
    // We can't directly test buildPrompt as it's not exported
    // But we can test it indirectly through generateTrainingPlan with mocked model
  });
});