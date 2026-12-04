const express = require('express');
const router = express.Router();
const { ConversationController } = require('../controllers/conversationController');
const { authentication } = require('../middlewares/authentication');

router.use(authentication);

router.get('/', ConversationController.list);
router.post('/', ConversationController.create);
router.get('/:id', ConversationController.detail);
router.delete('/:id', ConversationController.remove);

module.exports = router;