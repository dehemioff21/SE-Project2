const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const {
    getStudentDashboard,
    getStudentProfile,
    updateStudentProfile,
    getStudentGrades,
    getStudentAssignments,
    getStudentAttendance
} = require('../controllers/studentController');

// All routes require authentication
router.use(authMiddleware);

// @route   GET /api/student/dashboard
// @desc    Get student dashboard data
// @access  Private (Student only)
router.get('/dashboard', getStudentDashboard);

// @route   GET /api/student/profile
// @desc    Get student profile
// @access  Private (Student only)
router.get('/profile', getStudentProfile);

// @route   PUT /api/student/profile
// @desc    Update student profile
// @access  Private (Student only)
router.put('/profile', updateStudentProfile);

// @route   GET /api/student/grades
// @desc    Get student grades
// @access  Private (Student only)
router.get('/grades', getStudentGrades);

// @route   GET /api/student/assignments
// @desc    Get student assignments
// @access  Private (Student only)
router.get('/assignments', getStudentAssignments);

// @route   GET /api/student/attendance
// @desc    Get student attendance
// @access  Private (Student only)
router.get('/attendance', getStudentAttendance);

module.exports = router;