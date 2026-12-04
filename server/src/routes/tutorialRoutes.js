const express = require('express');
const router = express.Router();
const TutorialController = require('../controllers/tutorialController');

router.get('/search', TutorialController.search);
router.get('/:videoId', TutorialController.getVideo);

module.exports = router;