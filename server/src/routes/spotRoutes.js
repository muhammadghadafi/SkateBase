const express = require('express');
const router = express.Router();
const SpotController = require('../controllers/spotController');
const { authentication, optionalAuthentication } = require('../middlewares/authentication');
const authorization = require('../middlewares/authorization');
const { validateSpot } = require('../middlewares/validation');

router.get('/', optionalAuthentication, SpotController.list);
router.get('/:id', optionalAuthentication, SpotController.getById);

router.use(authentication);
router.post('/', validateSpot, SpotController.create);
router.put('/:id', authorization('spot'), validateSpot, SpotController.update);
router.delete('/:id', authorization('spot'), SpotController.delete);

module.exports = router;