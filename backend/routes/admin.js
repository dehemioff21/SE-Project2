const express = require('express');
const router = express.Router();
const { 
    createUser, 
    getAllUsers, 
    updateUserStatus,
    updateUser,
    getDashboardStats 
} = require('../controllers/adminController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(authMiddleware);
router.use(roleMiddleware(['admin']));

// @route   POST /api/admin/users
// @desc    Create new student or teacher
// @access  Private (Admin only)
router.post('/users', createUser);

// @route   POST /api/admin/create-user
// @desc    Create new student or teacher (alternative endpoint)
// @access  Private (Admin only)
router.post('/create-user', createUser);

// @route   GET /api/admin/users
// @desc    Get all students and teachers
// @access  Private (Admin only)
router.get('/users', getAllUsers);

// @route   PUT /api/admin/users/:userId/status
// @desc    Update user status (activate/deactivate)
// @access  Private (Admin only)
router.put('/users/:userId/status', updateUserStatus);

// @route   PUT /api/admin/users/:userId
// @desc    Update user data
// @access  Private (Admin only)
router.put('/users/:userId', updateUser);

// @route   PUT /api/admin/students/:studentId
// @desc    Update student data (alias for users)
// @access  Private (Admin only)
router.put('/students/:studentId', (req, res, next) => {
    req.params.userId = req.params.studentId;
    updateUser(req, res, next);
});

// @route   GET /api/admin/dashboard
// @desc    Get dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', getDashboardStats);

// @route   GET /api/admin/fees/stats
// @desc    Get fees statistics
// @access  Private (Admin only)
router.get('/fees/stats', async (req, res) => {
    try {
        const User = require('../models/User');
        
        // Get total active students for fee calculation
        const totalActiveStudents = await User.countDocuments({ 
            role: 'student', 
            isActive: true 
        });
        
        // Mock calculation based on students (Rs. 2000 per student per month)
        const feePerStudent = 2000;
        const totalExpectedFees = totalActiveStudents * feePerStudent;
        
        // Mock data for demonstration - in real app this would come from payments table
        const collectedFees = Math.floor(totalExpectedFees * 0.63); // 63% collected
        const pendingFees = totalExpectedFees - collectedFees;
        const collectionPercentage = Math.round((collectedFees / totalExpectedFees) * 100);
        
        res.status(200).json({
            success: true,
            data: {
                totalExpected: totalExpectedFees,
                collected: collectedFees,
                pending: pendingFees,
                collectionPercentage: collectionPercentage,
                totalStudents: totalActiveStudents,
                feePerStudent: feePerStudent
            }
        });
    } catch (error) {
        console.error('Get fees stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/admin/students
// @desc    Get all students
// @access  Private (Admin only)
router.get('/students', (req, res, next) => {
    req.query.role = 'student'; // Force role to be student only
    getAllUsers(req, res, next);
});

// @route   GET /api/admin/students/stats
// @desc    Get student statistics
// @access  Private (Admin only)
router.get('/students/stats', getDashboardStats);

// @route   GET /api/admin/students/:studentId
// @desc    Get individual student data
// @access  Private (Admin only)
router.get('/students/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const User = require('../models/User');
        
        const student = await User.findById(studentId);
        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }
        
        res.status(200).json({
            success: true,
            data: student.getPublicProfile()
        });
    } catch (error) {
        console.error('Get student error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// ============ TEACHER ROUTES ============

// @route   GET /api/admin/teachers
// @desc    Get all teachers
// @access  Private (Admin only)
router.get('/teachers', (req, res, next) => {
    req.query.role = 'teacher'; // Force role to be teacher only
    getAllUsers(req, res, next);
});

// @route   GET /api/admin/teachers/stats
// @desc    Get teacher statistics
// @access  Private (Admin only)
router.get('/teachers/stats', async (req, res) => {
    try {
        const User = require('../models/User');
        
        const total = await User.countDocuments({ role: 'teacher', isActive: true });
        const active = await User.countDocuments({ role: 'teacher', isActive: true });
        const inactive = await User.countDocuments({ role: 'teacher', isActive: false });
        
        res.status(200).json({
            success: true,
            data: {
                total,
                active,
                inactive
            }
        });
    } catch (error) {
        console.error('Get teacher stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/admin/teachers/:teacherId
// @desc    Get individual teacher data
// @access  Private (Admin only)
router.get('/teachers/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const User = require('../models/User');
        
        const teacher = await User.findById(teacherId);
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        res.status(200).json({
            success: true,
            data: teacher.getPublicProfile()
        });
    } catch (error) {
        console.error('Get teacher error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/admin/teachers/:teacherId
// @desc    Update teacher data
// @access  Private (Admin only)
router.put('/teachers/:teacherId', (req, res, next) => {
    req.params.userId = req.params.teacherId;
    updateUser(req, res, next);
});

// @route   DELETE /api/admin/students/:studentId
// @desc    Delete student (soft delete)
// @access  Private (Admin only)
router.delete('/students/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        const User = require('../models/User');
        
        const student = await User.findById(studentId);
        if (!student || student.role !== 'student') {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }
        
        // Soft delete - just deactivate the student
        student.isActive = false;
        await student.save();
        
        res.status(200).json({
            success: true,
            message: 'Student deleted successfully'
        });
    } catch (error) {
        console.error('Delete student error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/admin/teachers/:teacherId/status
// @desc    Update teacher status (activate/deactivate)
// @access  Private (Admin only)
router.put('/teachers/:teacherId/status', (req, res, next) => {
    req.params.userId = req.params.teacherId;
    updateUserStatus(req, res, next);
});

// @route   DELETE /api/admin/teachers/:teacherId
// @desc    Delete teacher (soft delete)
// @access  Private (Admin only)
router.delete('/teachers/:teacherId', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const User = require('../models/User');
        
        const teacher = await User.findById(teacherId);
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        // Soft delete - just deactivate the teacher
        teacher.isActive = false;
        await teacher.save();
        
        res.status(200).json({
            success: true,
            message: 'Teacher deleted successfully'
        });
    } catch (error) {
        console.error('Delete teacher error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// ============ TEST DATA CLEANUP ROUTES ============

// @route   GET /api/admin/test-teachers
// @desc    Identify potential test teacher data
// @access  Private (Admin only)
router.get('/test-teachers', async (req, res) => {
    try {
        const User = require('../models/User');
        
        // Identify potential test teachers based on common patterns
        const testPatterns = [
            { email: /test/i },
            { email: /@test/i },
            { email: /dummy/i },
            { email: /sample/i },
            { firstName: /test/i },
            { firstName: /dummy/i },
            { firstName: /sample/i },
            { lastName: /test/i },
            { lastName: /dummy/i },
            { lastName: /sample/i }
        ];
        
        const potentialTestTeachers = await User.find({
            role: 'teacher',
            $or: testPatterns
        }).sort({ createdAt: -1 });
        
        res.status(200).json({
            success: true,
            data: potentialTestTeachers.map(teacher => ({
                ...teacher.getPublicProfile(),
                reason: getTestReason(teacher)
            })),
            count: potentialTestTeachers.length
        });
    } catch (error) {
        console.error('Get test teachers error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Helper function to determine why a teacher is flagged as test data
function getTestReason(teacher) {
    const reasons = [];
    if (/test/i.test(teacher.email)) reasons.push('Email contains "test"');
    if (/@test/i.test(teacher.email)) reasons.push('Email domain contains "test"');
    if (/dummy/i.test(teacher.email)) reasons.push('Email contains "dummy"');
    if (/sample/i.test(teacher.email)) reasons.push('Email contains "sample"');
    if (/test/i.test(teacher.firstName)) reasons.push('First name contains "test"');
    if (/dummy/i.test(teacher.firstName)) reasons.push('First name contains "dummy"');
    if (/sample/i.test(teacher.firstName)) reasons.push('First name contains "sample"');
    if (/test/i.test(teacher.lastName)) reasons.push('Last name contains "test"');
    if (/dummy/i.test(teacher.lastName)) reasons.push('Last name contains "dummy"');
    if (/sample/i.test(teacher.lastName)) reasons.push('Last name contains "sample"');
    return reasons.join(', ');
}

// @route   DELETE /api/admin/cleanup-test-teachers
// @desc    Remove identified test teacher data
// @access  Private (Admin only)
router.delete('/cleanup-test-teachers', async (req, res) => {
    try {
        const User = require('../models/User');
        const { confirm } = req.body;
        
        if (!confirm) {
            return res.status(400).json({
                success: false,
                message: 'Confirmation required. Send { "confirm": true } in request body.'
            });
        }
        
        // Same test patterns as above
        const testPatterns = [
            { email: /test/i },
            { email: /@test/i },
            { email: /dummy/i },
            { email: /sample/i },
            { firstName: /test/i },
            { firstName: /dummy/i },
            { firstName: /sample/i },
            { lastName: /test/i },
            { lastName: /dummy/i },
            { lastName: /sample/i }
        ];
        
        const result = await User.deleteMany({
            role: 'teacher',
            $or: testPatterns
        });
        
        res.status(200).json({
            success: true,
            message: `Successfully removed ${result.deletedCount} test teacher records`,
            deletedCount: result.deletedCount
        });
    } catch (error) {
        console.error('Cleanup test teachers error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   DELETE /api/admin/teachers/:teacherId/force-delete
// @desc    Force delete specific teacher (for test data cleanup)
// @access  Private (Admin only)
router.delete('/teachers/:teacherId/force-delete', async (req, res) => {
    try {
        const { teacherId } = req.params;
        const { confirm } = req.body;
        const User = require('../models/User');
        
        if (!confirm) {
            return res.status(400).json({
                success: false,
                message: 'Confirmation required. Send { "confirm": true } in request body.'
            });
        }
        
        const teacher = await User.findById(teacherId);
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        const teacherName = `${teacher.firstName} ${teacher.lastName}`;
        
        // Force delete (permanent removal)
        await User.findByIdAndDelete(teacherId);
        
        res.status(200).json({
            success: true,
            message: `Teacher "${teacherName}" permanently deleted`
        });
    } catch (error) {
        console.error('Force delete teacher error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// ============ INACTIVE USER MANAGEMENT ROUTES ============

// @route   GET /api/admin/inactive-users
// @desc    Get all inactive users (students and teachers)
// @access  Private (Admin only)
router.get('/inactive-users', async (req, res) => {
    try {
        const User = require('../models/User');
        
        const inactiveUsers = await User.find({ 
            isActive: false,
            role: { $in: ['student', 'teacher'] }
        }).sort({ updatedAt: -1 });
        
        res.status(200).json({
            success: true,
            data: inactiveUsers.map(user => ({
                ...user.getPublicProfile(),
                deactivatedAt: user.updatedAt
            }))
        });
    } catch (error) {
        console.error('Get inactive users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/admin/users/:userId/restore
// @desc    Restore inactive user (reactivate)
// @access  Private (Admin only)
router.put('/users/:userId/restore', async (req, res) => {
    try {
        const { userId } = req.params;
        const User = require('../models/User');
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Reactivate the user
        user.isActive = true;
        await user.save();
        
        res.status(200).json({
            success: true,
            message: `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} restored successfully`,
            data: user.getPublicProfile()
        });
    } catch (error) {
        console.error('Restore user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   DELETE /api/admin/users/:userId/permanent
// @desc    Permanently delete inactive user (hard delete)
// @access  Private (Admin only)
router.delete('/users/:userId/permanent', async (req, res) => {
    try {
        const { userId } = req.params;
        const User = require('../models/User');
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Only allow permanent deletion of inactive users
        if (user.isActive) {
            return res.status(400).json({
                success: false,
                message: 'Cannot permanently delete active users. Deactivate first.'
            });
        }
        
        const userName = `${user.firstName} ${user.lastName}`;
        const userRole = user.role;
        
        // Permanently delete the user
        await User.findByIdAndDelete(userId);
        
        res.status(200).json({
            success: true,
            message: `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} "${userName}" permanently deleted`
        });
    } catch (error) {
        console.error('Permanent delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   DELETE /api/admin/cleanup-inactive
// @desc    Bulk cleanup inactive users older than specified days
// @access  Private (Admin only)
router.delete('/cleanup-inactive', async (req, res) => {
    try {
        const { days = 30 } = req.query; // Default to 30 days
        const User = require('../models/User');
        
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
        
        const result = await User.deleteMany({
            isActive: false,
            role: { $in: ['student', 'teacher'] },
            updatedAt: { $lt: cutoffDate }
        });
        
        res.status(200).json({
            success: true,
            message: `Cleanup completed. ${result.deletedCount} inactive users removed.`,
            deletedCount: result.deletedCount,
            cutoffDate
        });
    } catch (error) {
        console.error('Cleanup inactive users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;