const { generateError } = require('../utils/helpers');

const validateSpot = (req, res, next) => {
  const { name, latitude, longitude, categoryId, imageUrl } = req.body;
  const errors = [];
  const isUpdate = req.method === 'PUT' || req.method === 'PATCH';

  if (!isUpdate || name !== undefined) {
    if (!name || !name.trim()) {
      errors.push({ field: 'name', message: 'Name is required' });
    }
  }

  if (!isUpdate || latitude !== undefined) {
    if (latitude === undefined || latitude === null || latitude === '') {
      errors.push({ field: 'latitude', message: 'Latitude is required' });
    } else if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      errors.push({ field: 'latitude', message: 'Invalid latitude' });
    }
  }

  if (!isUpdate || longitude !== undefined) {
    if (longitude === undefined || longitude === null || longitude === '') {
      errors.push({ field: 'longitude', message: 'Longitude is required' });
    } else if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      errors.push({ field: 'longitude', message: 'Invalid longitude' });
    }
  }

  if (!isUpdate || categoryId !== undefined) {
    if (!categoryId || isNaN(categoryId)) {
      errors.push({ field: 'categoryId', message: 'Valid category is required' });
    }
  }

  if (imageUrl !== undefined && imageUrl !== null && imageUrl !== '') {
    if (typeof imageUrl !== 'string' || !/^https?:\/\/.+/.test(imageUrl)) {
      errors.push({ field: 'imageUrl', message: 'Invalid image URL format' });
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation error', errors });
  }

  next();
};

const validateActivity = (req, res, next) => {
  const { date, trickName } = req.body;
  const errors = [];
  const isUpdate = req.method === 'PUT' || req.method === 'PATCH';

  if (!isUpdate || date !== undefined) {
    if (!date) {
      errors.push({ field: 'date', message: 'Date is required' });
    } else if (isNaN(Date.parse(date))) {
      errors.push({ field: 'date', message: 'Invalid date format' });
    }
  }

  if (!isUpdate || trickName !== undefined) {
    if (!trickName || !trickName.trim()) {
      errors.push({ field: 'trickName', message: 'Trick name is required' });
    }
  }

  if (req.body.durationMinutes !== undefined && 
      (isNaN(req.body.durationMinutes) || req.body.durationMinutes < 1)) {
    errors.push({ field: 'durationMinutes', message: 'Duration must be a positive integer' });
  }

  if (req.body.rating !== undefined && 
      (isNaN(req.body.rating) || req.body.rating < 1 || req.body.rating > 5)) {
    errors.push({ field: 'rating', message: 'Rating must be between 1 and 5' });
  }

  if (req.body.videoUrl && !/^https?:\/\/.+/.test(req.body.videoUrl)) {
    errors.push({ field: 'videoUrl', message: 'Invalid URL format' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation error', errors });
  }

  next();
};

const validateFavorite = (req, res, next) => {
  const { spotId } = req.body;
  const errors = [];

  if (!spotId || isNaN(spotId)) {
    errors.push({ field: 'spotId', message: 'Valid spotId is required' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation error', errors });
  }

  next();
};

const validateRecommendation = (req, res, next) => {
  const { goals, daysPerWeek, sessionMinutes } = req.body;
  const errors = [];

  if (!goals || !goals.trim()) {
    errors.push({ field: 'goals', message: 'Goals are required' });
  }

  if (daysPerWeek !== undefined && (isNaN(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7)) {
    errors.push({ field: 'daysPerWeek', message: 'Days per week must be between 1 and 7' });
  }

  if (sessionMinutes !== undefined && (isNaN(sessionMinutes) || sessionMinutes < 15)) {
    errors.push({ field: 'sessionMinutes', message: 'Session minutes must be at least 15' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation error', errors });
  }

  next();
};

module.exports = {
  validateSpot,
  validateActivity,
  validateFavorite,
  validateRecommendation
};