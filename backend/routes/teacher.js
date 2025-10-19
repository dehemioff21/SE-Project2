const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const {
    getTeacherDashboard,
    getTeacherProfile,
    updateTeacherProfile,
    getTeacherClasses,
    getTeacherStudents,
    getTeacherAssignments,
    createAssignment
} = require('../controllers/teacherController');

// All routes require authentication
router.use(authMiddleware);

// @route   GET /api/teacher/dashboard
// @desc    Get teacher dashboard data
// @access  Private (Teacher only)
router.get('/dashboard', getTeacherDashboard);

// @route   GET /api/teacher/profile
// @desc    Get teacher profile
// @access  Private (Teacher only)
router.get('/profile', getTeacherProfile);

// @route   PUT /api/teacher/profile
// @desc    Update teacher profile
// @access  Private (Teacher only)
router.put('/profile', updateTeacherProfile);

// @route   GET /api/teacher/classes
// @desc    Get teacher classes
// @access  Private (Teacher only)
router.get('/classes', getTeacherClasses);

// @route   GET /api/teacher/students
// @desc    Get teacher students
// @access  Private (Teacher only)
router.get('/students', getTeacherStudents);

// @route   GET /api/teacher/assignments
// @desc    Get teacher assignments
// @access  Private (Teacher only)
router.get('/assignments', getTeacherAssignments);

// @route   POST /api/teacher/assignments
// @desc    Create new assignment
// @access  Private (Teacher only)
router.post('/assignments', createAssignment);

module.exports = router;