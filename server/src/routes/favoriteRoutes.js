const express = require('express');
const router = express.Router();
const FavoriteController = require('../controllers/favoriteController');
const { authentication } = require('../middlewares/authentication');
const authorization = require('../middlewares/authorization');
const { validateFavorite } = require('../middlewares/validation');

router.use(authentication);
router.get('/', FavoriteController.list);
router.post('/', validateFavorite, FavoriteController.add);
router.delete('/:spotId', authorization('favorite'), FavoriteController.remove);

module.exports = router;