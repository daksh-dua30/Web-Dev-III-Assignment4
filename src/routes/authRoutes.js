const express = require('express');
const { signup, login, getProfile, listUsers } = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', authenticate, getProfile);
router.get('/users', authenticate, authorizeRoles('admin'), listUsers);

module.exports = router;
