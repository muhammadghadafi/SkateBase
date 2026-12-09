// Maps error names to an HTTP status and a fallback message.
const ERRORS = {
  BadRequest: [400, 'Invalid input'],
  Unauthorized: [401, 'Please login first'],
  JsonWebTokenError: [401, 'Please login first'],
  TokenExpiredError: [401, 'Please login first'],
  NotBeforeError: [401, 'Please login first'],
  Forbidden: [403, 'You do not have access'],
  NotFound: [404, 'Data not found'],
  TooManyRequests: [429, 'Too many requests. Please try again later.'],
  ConfigError: [500, 'Service configuration error'],
  ServiceUnavailable: [503, 'Service temporarily unavailable']
};

const errorHandler = (err, req, res, next) => {
  let status = 500;
  let response = { message: 'Internal Server Error' };

  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    status = 400;
    response = {
      message: 'Validation error',
      errors: err.errors.map((e) => ({ field: e.path, message: e.message }))
    };
  } else if (err.name === 'SequelizeDatabaseError' || err.name === 'SequelizeForeignKeyConstraintError') {
    status = 400;
    response = { message: 'Invalid input' };
  } else if (ERRORS[err.name]) {
    const [code, fallback] = ERRORS[err.name];
    status = code;
    response = { message: err.message || fallback };
  }

  if (process.env.NODE_ENV === 'development' && status === 500) {
    console.error('Error:', err);
  }

  res.status(status).json(response);
};

module.exports = errorHandler;
