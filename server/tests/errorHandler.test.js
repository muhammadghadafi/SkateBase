const errorHandler = require('../src/middlewares/errorHandler');

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('errorHandler branches', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    jest.restoreAllMocks();
  });

  it('SequelizeValidationError multiple', () => {
    const err = { name: 'SequelizeValidationError', errors: [{ path: 'email', message: 'invalid' }, { path: 'name', message: 'required' }] };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Validation error', errors: [{ field: 'email', message: 'invalid' }, { field: 'name', message: 'required' }] });
  });

  it('SequelizeUniqueConstraintError', () => {
    const err = { name: 'SequelizeUniqueConstraintError', errors: [{ path: 'email', message: 'unique' }] };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('SequelizeDatabaseError', () => {
    const err = { name: 'SequelizeDatabaseError' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid input' });
  });

  it('SequelizeForeignKeyConstraintError', () => {
    const err = { name: 'SequelizeForeignKeyConstraintError' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('BadRequest with message', () => {
    const err = { name: 'BadRequest', message: 'bad msg' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'bad msg' });
  });

  it('BadRequest without message', () => {
    const err = { name: 'BadRequest' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid input' });
  });

  it('Unauthorized with message', () => {
    const err = { name: 'Unauthorized', message: 'unauth msg' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'unauth msg' });
  });

  it('Unauthorized without message', () => {
    const err = { name: 'Unauthorized' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Please login first' });
  });

  it('JsonWebTokenError', () => {
    const err = { name: 'JsonWebTokenError' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('TokenExpiredError', () => {
    const err = { name: 'TokenExpiredError' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('NotBeforeError', () => {
    const err = { name: 'NotBeforeError' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('Forbidden with message', () => {
    const err = { name: 'Forbidden', message: 'forbidden msg' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'forbidden msg' });
  });

  it('Forbidden without message', () => {
    const err = { name: 'Forbidden' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'You do not have access' });
  });

  it('NotFound with message', () => {
    const err = { name: 'NotFound', message: 'not found msg' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: 'not found msg' });
  });

  it('NotFound without message', () => {
    const err = { name: 'NotFound' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: 'Data not found' });
  });

  it('ConfigError with message', () => {
    const err = { name: 'ConfigError', message: 'config msg' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'config msg' });
  });

  it('ConfigError without message', () => {
    const err = { name: 'ConfigError' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Service configuration error' });
  });

  it('ServiceUnavailable with message', () => {
    const err = { name: 'ServiceUnavailable', message: 'svc msg' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({ message: 'svc msg' });
  });

  it('ServiceUnavailable without message', () => {
    const err = { name: 'ServiceUnavailable' };
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({ message: 'Service temporarily unavailable' });
  });

  it('unknown error returns 500', () => {
    const err = new Error('boom');
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Internal Server Error' });
  });

  it('logs in development', () => {
    process.env.NODE_ENV = 'development';
    const err = new Error('boom');
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('does not log in non-development', () => {
    process.env.NODE_ENV = 'test';
    const err = new Error('boom');
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    errorHandler(err, {}, res, () => {});
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});