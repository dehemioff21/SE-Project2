const User = require('../models/User');
const Class = require('../models/Class');
const jwt = require('jsonwebtoken');

// Generate random password
const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
};

// Generate unique index number
const generateIndexNumber = async (role) => {
    const prefix = role === 'student' ? 'STU' : 'TT';
    let indexNo;
    let exists = true;
    
    while (exists) {
        const randomNum = Math.floor(Math.random() * 9000) + 1000; // 4 digit number
        indexNo = `${prefix}${randomNum}`;
        exists = await User.findByIndexNo(indexNo);
    }
    
    return indexNo;
};

// Create student or teacher (Admin only)
const createUser = async (req, res) => {
    try {
        const { 
            firstName, 
            lastName, 
            role, 
            email, 
            indexNo,
            password,
            dateOfBirth,
            profile,
            parentDetails 
        } = req.body;

        // Validate input
        if (!firstName || !lastName) {
            return res.status(400).json({
                success: false,
                message: 'First name and last name are required'
            });
        }

        // Default role to student if not specified
        const userRole = role || 'student';

        if (!['student', 'teacher'].includes(userRole)) {
            return res.status(400).json({
                success: false,
                message: 'Role must be either student or teacher'
            });
        }

        // Use provided indexNo and password, or generate them
        const userIndexNo = (indexNo ? String(indexNo).trim().toUpperCase() : null) || await generateIndexNumber(userRole);
        const userPassword = password || generateRandomPassword();

        // Ensure provided indexNo (if any) is unique after normalization
        if (indexNo) {
            const existingIndex = await User.findByIndexNo(userIndexNo);
            if (existingIndex) {
                return res.status(400).json({
                    success: false,
                    message: 'Student ID already exists'
                });
            }
        }

        // Create user profile based on role
        let userProfile = profile || {};
        
        // Ensure gender is set for students
        if (userRole === 'student' && !userProfile.gender) {
            userProfile.gender = 'male'; // default
        }

        // Create new user
        const newUser = new User({
            indexNo: userIndexNo,
            password: userPassword,
            email: email || undefined,
            firstName,
            lastName,
            dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
            role: userRole,
            createdBy: req.user.userId,
            profile: userProfile,
            parentDetails: parentDetails || undefined
        });

        await newUser.save();

        // Return user info with credentials
        const publicProfile = newUser.getPublicProfile();
        
        res.status(201).json({
            success: true,
            message: `${userRole.charAt(0).toUpperCase() + userRole.slice(1)} created successfully`,
            data: {
                user: publicProfile,
                indexNo: userIndexNo,
                tempPassword: userPassword // Return plain password for admin to share
            }
        });

    } catch (error) {
        console.error('Create user error:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get all users (students and teachers)
const getAllUsers = async (req, res) => {
    try {
        const { role, page = 1, limit = 20 } = req.query;
        
        let filter = { 
            role: { $in: ['student', 'teacher'] },
            isActive: true  // Only return active users
        };
        if (role && ['student', 'teacher'].includes(role)) {
            filter.role = role;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        const users = await User.find(filter)
            .select('-password')
            .populate('createdBy', 'firstName lastName')
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: {
                users,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / parseInt(limit)),
                    total,
                    hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
                    hasPrevPage: parseInt(page) > 1
                }
            }
        });

    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update user status (activate/deactivate)
const updateUserStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isActive must be a boolean value'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Cannot modify admin user'
            });
        }

        user.isActive = isActive;
        await user.save();

        res.status(200).json({
            success: true,
            message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
            data: {
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update user status error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update user data (Admin only)
const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { 
            firstName, 
            lastName, 
            fullName,
            email, 
            indexNo,
            password,
            dateOfBirth,
            profile,
            parentDetails 
        } = req.body;
        
        console.log('🏷️ Admin updateUser - fullName received:', fullName);

        // Find user by ID
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // If indexNo is being changed, check if it's already taken by another user
        if (indexNo && indexNo !== user.indexNo) {
            const existingUser = await User.findByIndexNo(indexNo);
            if (existingUser && existingUser._id.toString() !== userId) {
                return res.status(400).json({
                    success: false,
                    message: 'Student ID already exists'
                });
            }
            user.indexNo = indexNo;
        }

        // Update user fields
        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (fullName !== undefined) {
            user.fullName = fullName;
            console.log('🏷️ Admin updateUser - fullName SET to:', fullName);
        }
        if (email) user.email = email;
        if (dateOfBirth) user.dateOfBirth = dateOfBirth;
        
        // Password cannot be updated by admin once user is created
        // This is a security policy to prevent admin from changing student passwords
        if (password && password.trim() !== '') {
            console.log('Warning: Admin attempted to change user password - request ignored for security');
            // Do not update password - ignore the request
        }
        
        if (profile) {
            console.log('Updating profile with data:', profile);
            
            // Ensure we preserve existing profile data while updating new fields
            const currentProfile = user.profile || {};
            user.profile = {
                ...currentProfile,
                ...profile
            };
            
            console.log('Updated profile data:', user.profile);
        }
        if (parentDetails) {
            console.log('Updating parent details with data:', parentDetails);
            
            // Ensure we preserve existing parent data while updating new fields
            const currentParentDetails = user.parentDetails || {};
            user.parentDetails = {
                mother: {
                    ...currentParentDetails.mother,
                    ...parentDetails.mother
                },
                father: {
                    ...currentParentDetails.father,
                    ...parentDetails.father
                }
            };
            
            console.log('Updated parent details:', user.parentDetails);
        }

        user.updatedAt = new Date();

        // Add validation before saving
        console.log('User data before save:', {
            firstName: user.firstName,
            lastName: user.lastName,
            profile: user.profile,
            parentDetails: user.parentDetails
        });

        // Save updated user
        await user.save();
        
        // Verify the save was successful by fetching the updated user
        const updatedUser = await User.findById(user._id);
        console.log('User data after save verification:', {
            profile: updatedUser.profile,
            parentDetails: updatedUser.parentDetails
        });

        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: {
                user: updatedUser.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
        const totalTeachers = await User.countDocuments({ role: 'teacher', isActive: true });
        const totalClasses = await Class.countDocuments({ isActive: true });
        const activeStudents = await User.countDocuments({ role: 'student', isActive: true });
        const activeTeachers = await User.countDocuments({ role: 'teacher', isActive: true });
        
        // Get inactive users count
        const inactiveUsers = await User.countDocuments({ isActive: false });
        const inactiveStudents = await User.countDocuments({ role: 'student', isActive: false });
        const inactiveTeachers = await User.countDocuments({ role: 'teacher', isActive: false });

        // Get gender-based statistics for students (only active)
        const totalBoys = await User.countDocuments({ 
            role: 'student', 
            isActive: true,
            'profile.gender': 'male' 
        });
        const totalGirls = await User.countDocuments({ 
            role: 'student', 
            isActive: true,
            'profile.gender': 'female' 
        });

        // Get recent registrations (last 7 days, only active)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        const recentStudents = await User.countDocuments({
            role: 'student',
            isActive: true,
            createdAt: { $gte: sevenDaysAgo }
        });
        
        const recentTeachers = await User.countDocuments({
            role: 'teacher',
            isActive: true,
            createdAt: { $gte: sevenDaysAgo }
        });

        res.status(200).json({
            success: true,
            data: {
                totalKids: totalStudents,
                totalStudents: totalStudents,
                totalBoys: totalBoys,
                totalGirls: totalGirls,
                totalTeachers,
                totalClasses,
                activeStudents,
                activeTeachers,
                inactiveUsers,
                inactiveStudents,
                inactiveTeachers,
                recentRegistrations: {
                    students: recentStudents,
                    teachers: recentTeachers
                }
            }
        });

    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    createUser,
    getAllUsers,
    updateUserStatus,
    updateUser,
    getDashboardStats
};