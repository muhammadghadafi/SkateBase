const express = require('express');
const router = express.Router();
const RecommendationController = require('../controllers/recommendationController');
const { authentication } = require('../middlewares/authentication');
const { validateRecommendation } = require('../middlewares/validation');

router.use(authentication);
router.post('/training', validateRecommendation, RecommendationController.getTrainingPlan);
router.post('/chat', RecommendationController.chat);

module.exports = router;