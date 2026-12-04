const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const { authentication } = require('../middlewares/authentication');
const { avatarUploadMiddleware } = require('../middlewares/upload');

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/google', AuthController.googleLogin);
router.get('/me', authentication, AuthController.getProfile);
router.put('/profile', authentication, AuthController.updateProfile);
router.post('/profile/avatar', authentication, avatarUploadMiddleware, AuthController.uploadAvatar);

module.exports = router;