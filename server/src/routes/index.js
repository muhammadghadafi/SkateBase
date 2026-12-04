const express = require('express');
const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/spots', require('./spotRoutes'));
router.use('/activities', require('./activityRoutes'));
router.use('/favorites', require('./favoriteRoutes'));
router.use('/favorite-tutorials', require('./favoriteTutorialRoutes'));
router.use('/recommendations', require('./recommendationRoutes'));
router.use('/conversations', require('./conversationRoutes'));
router.use('/tutorials', require('./tutorialRoutes'));
router.use('/categories', require('./categoryRoutes'));

module.exports = router;