jest.mock('dotenv', () => ({ config: jest.fn() }));

jest.mock('dotenv', () => ({ config: jest.fn() }));

describe('jwt env branches', () => {
  const originalSecret = process.env.SECRET_KEY;
  const originalExpires = process.env.JWT_EXPIRES_IN;

  afterEach(() => {
    process.env.SECRET_KEY = originalSecret;
    process.env.JWT_EXPIRES_IN = originalExpires;
    jest.resetModules();
  });

  it('uses default secret and expiry when env missing', () => {
    delete process.env.SECRET_KEY;
    delete process.env.JWT_EXPIRES_IN;
    const { signToken, verifyToken } = require('../src/utils/jwt');
    const token = signToken({ id: 1 });
    expect(typeof token).toBe('string');
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(1);
  });

  it('uses env secret and expiry when present', () => {
    process.env.SECRET_KEY = 'env-secret';
    process.env.JWT_EXPIRES_IN = '1h';
    const { signToken, verifyToken } = require('../src/utils/jwt');
    const token = signToken({ id: 2 });
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(2);
  });
});