const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const { authMiddleware } = require('../middleware/auth');

// @route   GET /api/classes/count
// @desc    Get total class count
// @access  Private (Admin only)
router.get('/count', authMiddleware, async (req, res) => {
    try {
        // Only admin can view class count
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const count = await Class.countDocuments({ isActive: true });

        res.json({
            success: true,
            totalClasses: count
        });
    } catch (error) {
        console.error('Error getting class count:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while getting class count' 
        });
    }
});

// @route   GET /api/classes
// @desc    Get all classes
// @access  Private (Admin only)
router.get('/', authMiddleware, async (req, res) => {
    try {
        console.log('Classes route hit');
        console.log('req.user:', req.user);
        
        // Only admin can view all classes
        if (!req.user || req.user.role !== 'admin') {
            console.log('Access denied for user role:', req.user ? req.user.role : 'no user');
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        console.log('Fetching classes from database...');
        const classes = await Class.find({ isActive: true })
            .sort({ createdAt: -1 });

        console.log('Found classes:', classes.length);
        
        res.json({
            success: true,
            classes: classes
        });
    } catch (error) {
        console.error('Error fetching classes:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while fetching classes',
            error: error.message
        });
    }
});

// @route   POST /api/classes
// @desc    Create a new class
// @access  Private (Admin only)
router.post('/', authMiddleware, async (req, res) => {
    try {
        // Only admin can create classes
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const { name, teacher, teacherEmail, totalStudents } = req.body;

        // Validate required fields
        if (!name || !teacher) {
            return res.status(400).json({
                success: false,
                message: 'Class name and teacher are required'
            });
        }

        // Check if class name already exists
        const existingClass = await Class.findOne({ 
            name: name.trim(),
            isActive: true 
        });

        if (existingClass) {
            return res.status(400).json({
                success: false,
                message: 'A class with this name already exists'
            });
        }

        // Create new class
        const newClass = new Class({
            name: name.trim(),
            teacher: teacher.trim(),
            teacherEmail: teacherEmail ? teacherEmail.trim() : undefined,
            totalStudents: totalStudents || null,
            createdBy: req.user.userId
        });

        const savedClass = await newClass.save();

        res.status(201).json({
            success: true,
            message: 'Class created successfully',
            class: savedClass
        });

    } catch (error) {
        console.error('Error creating class:', error);
        
        // Handle duplicate key error
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'A class with this name already exists'
            });
        }

        res.status(500).json({ 
            success: false, 
            message: 'Server error while creating class' 
        });
    }
});

// @route   PUT /api/classes/:id
// @desc    Update a class
// @access  Private (Admin only)
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        // Only admin can update classes
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const { name, teacher, teacherEmail, totalStudents } = req.body;
        const classId = req.params.id;

        // Validate required fields
        if (!name || !teacher) {
            return res.status(400).json({
                success: false,
                message: 'Class name and teacher are required'
            });
        }

        // Check if class exists
        const existingClass = await Class.findById(classId);
        if (!existingClass) {
            return res.status(404).json({
                success: false,
                message: 'Class not found'
            });
        }

        // Check if new name conflicts with other classes (excluding current class)
        const nameConflict = await Class.findOne({ 
            name: name.trim(),
            _id: { $ne: classId },
            isActive: true 
        });

        if (nameConflict) {
            return res.status(400).json({
                success: false,
                message: 'A class with this name already exists'
            });
        }

        // Update class
        const updatedClass = await Class.findByIdAndUpdate(
            classId,
            {
                name: name.trim(),
                teacher: teacher.trim(),
                teacherEmail: teacherEmail ? teacherEmail.trim() : undefined,
                totalStudents: totalStudents || null
            },
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            message: 'Class updated successfully',
            class: updatedClass
        });

    } catch (error) {
        console.error('Error updating class:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while updating class' 
        });
    }
});

// @route   DELETE /api/classes/:id
// @desc    Delete a class (soft delete)
// @access  Private (Admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        // Only admin can delete classes
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const classId = req.params.id;

        // Check if class exists
        const existingClass = await Class.findById(classId);
        if (!existingClass) {
            return res.status(404).json({
                success: false,
                message: 'Class not found'
            });
        }

        // Soft delete (mark as inactive)
        await Class.findByIdAndUpdate(classId, { isActive: false });

        res.json({
            success: true,
            message: 'Class deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting class:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while deleting class' 
        });
    }
});

module.exports = router;