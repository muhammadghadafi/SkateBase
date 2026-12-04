const errorHandler = (err, req, res, next) => {
  let status = 500;
  let response = { message: 'Internal Server Error' };

  if (
    err.name === 'SequelizeValidationError' ||
    err.name === 'SequelizeUniqueConstraintError'
  ) {
    status = 400;
    response = {
      message: 'Validation error',
      errors: err.errors.map(e => ({
        field: e.path,
        message: e.message
      }))
    };
  }

  if (
    err.name === 'SequelizeDatabaseError' ||
    err.name === 'SequelizeForeignKeyConstraintError'
  ) {
    status = 400;
    response = { message: 'Invalid input' };
  }

  if (err.name === 'BadRequest') {
    status = 400;
    response = { message: err.message || 'Invalid input' };
  }

  if (err.name === 'Unauthorized' ||
      err.name === 'JsonWebTokenError' ||
      err.name === 'TokenExpiredError' ||
      err.name === 'NotBeforeError') {
    status = 401;
    response = { message: err.message || 'Please login first' };
  }

  if (err.name === 'Forbidden') {
    status = 403;
    response = { message: err.message || 'You do not have access' };
  }

  if (err.name === 'NotFound') {
    status = 404;
    response = { message: err.message || 'Data not found' };
  }

  if (err.name === 'ConfigError') {
    status = 500;
    response = { message: err.message || 'Service configuration error' };
  }

  if (err.name === 'ServiceUnavailable') {
    status = 503;
    response = { message: err.message || 'Service temporarily unavailable' };
  }

  if (process.env.NODE_ENV === 'development' && status === 500) {
    console.error('Error:', err);
  }

  res.status(status).json(response);
};

module.exports = errorHandler;