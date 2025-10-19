const express = require('express');
const router = express.Router();
const { register, login, logout, getProfile, verify, changePassword, skipPasswordChange } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post('/register', register);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', (req, res, next) => {
    console.log('Auth route: Login POST request received');
    console.log('Request body:', req.body);
    login(req, res, next);
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authMiddleware, logout);

// @route   GET /api/auth/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', authMiddleware, getProfile);

// @route   GET /api/auth/verify
// @desc    Verify JWT token
// @access  Public
router.get('/verify', verify);

// @route   POST /api/auth/change-password
// @desc    Change user password
// @access  Private
router.post('/change-password', authMiddleware, changePassword);

// @route   POST /api/auth/skip-password-change
// @desc    Skip password change for first login
// @access  Private
router.post('/skip-password-change', authMiddleware, skipPasswordChange);

module.exports = router;