const express = require('express');
const router = express.Router();
const CategoryController = require('../controllers/categoryController');

router.get('/', CategoryController.list);
router.get('/:id', CategoryController.getById);

module.exports = router;