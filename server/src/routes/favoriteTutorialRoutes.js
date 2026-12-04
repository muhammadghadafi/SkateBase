const express = require('express');
const router = express.Router();
const FavoriteTutorialController = require('../controllers/favoriteTutorialController');
const { authentication } = require('../middlewares/authentication');

router.use(authentication);
router.get('/', FavoriteTutorialController.list);
router.post('/', FavoriteTutorialController.add);
router.delete('/:videoId', FavoriteTutorialController.remove);

module.exports = router;