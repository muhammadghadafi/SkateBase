const generateError = (name, message = '') => {
  const error = new Error(message);
  error.name = name;
  return error;
};

const paginate = (page = 1, limit = 10) => {
  const currentPage = Math.max(1, parseInt(page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit) || 10));
  const offset = (currentPage - 1) * pageSize;
  return { currentPage, pageSize, offset };
};

module.exports = { generateError, paginate };