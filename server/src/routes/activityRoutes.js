const express = require('express');
const router = express.Router();
const ActivityController = require('../controllers/activityController');
const { authentication } = require('../middlewares/authentication');
const authorization = require('../middlewares/authorization');
const { validateActivity } = require('../middlewares/validation');

router.use(authentication);
router.get('/', ActivityController.list);
router.get('/:id', ActivityController.getById);
router.post('/', validateActivity, ActivityController.create);
router.put('/:id', authorization('activity'), validateActivity, ActivityController.update);
router.delete('/:id', authorization('activity'), ActivityController.delete);

module.exports = router;