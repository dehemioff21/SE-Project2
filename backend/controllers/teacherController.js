const User = require('../models/User');
const Class = require('../models/Class');

// Get teacher dashboard data
const getTeacherDashboard = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Calculate teacher statistics
        const totalClasses = 4; // Placeholder - would come from actual class assignments
        const totalStudents = 120; // Placeholder - would come from student enrollment
        const activeAssignments = 8; // Placeholder - would come from assignments table
        const pendingGrades = 25; // Placeholder - would come from grading queue

        // Get recent activities
        const recentActivities = [
            {
                title: "New assignment created: Math Quiz 3",
                time: "1 hour ago",
                type: "assignment"
            },
            {
                title: "Grades submitted for Science Test",
                time: "3 hours ago",
                type: "grading"
            },
            {
                title: "Class attendance marked for Grade 5A",
                time: "1 day ago",
                type: "attendance"
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    totalClasses,
                    totalStudents,
                    activeAssignments,
                    pendingGrades
                },
                recentActivities,
                teacher: teacher.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get teacher dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher profile
const getTeacherProfile = async (req, res) => {
    try {
        console.log('=== GET TEACHER PROFILE DEBUG ===');
        console.log('req.user:', req.user);
        
        const teacherId = req.user.userId;
        console.log('teacherId:', teacherId);
        
        const teacher = await User.findById(teacherId);
        console.log('Found teacher:', teacher ? {
            id: teacher._id,
            role: teacher.role,
            firstName: teacher.firstName,
            lastName: teacher.lastName
        } : 'NOT FOUND');
        
        if (!teacher) {
            console.log('❌ Teacher not found in database');
            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        if (teacher.role !== 'teacher') {
            console.log('❌ User role is not teacher. Role:', teacher.role);
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        console.log('✅ Teacher profile access granted');
        res.status(200).json({
            success: true,
            data: {
                teacher: teacher.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get teacher profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update teacher profile
const updateTeacherProfile = async (req, res) => {
    try {
        console.log('=== UPDATE TEACHER PROFILE DEBUG ===');
        console.log('req.user:', req.user);
        console.log('req.body:', req.body);
        
        const teacherId = req.user.userId;
        const { 
            firstName, 
            lastName, 
            fullName,
            initialWithName,
            email, 
            dateOfBirth, 
            phoneNumber, 
            gender,
            address,
            subject,
            experience,
            university,
            degree,
            startDate,
            endDate,
            workPlace,
            specialNotes,
            profilePhoto
        } = req.body;
        
        console.log('fullName from request:', fullName);
        console.log('fullName type:', typeof fullName);
        
        const teacher = await User.findById(teacherId);
        console.log('Found teacher for update:', teacher ? {
            id: teacher._id,
            role: teacher.role,
            firstName: teacher.firstName,
            lastName: teacher.lastName
        } : 'NOT FOUND');
        
        if (!teacher) {
            console.log('❌ Teacher not found for update');
            return res.status(404).json({
                success: false,
                message: 'Teacher not found'
            });
        }
        
        if (teacher.role !== 'teacher') {
            console.log('❌ User role is not teacher for update. Role:', teacher.role);
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Update basic fields
        if (firstName !== undefined) teacher.firstName = firstName;
        if (lastName !== undefined) teacher.lastName = lastName;
        if (fullName !== undefined) {
            console.log('💾 Saving fullName:', fullName);
            teacher.fullName = fullName;
        }
        if (email !== undefined) teacher.email = email;
        if (dateOfBirth) teacher.dateOfBirth = new Date(dateOfBirth);
        
        // Initialize profile object if it doesn't exist
        if (!teacher.profile) {
            teacher.profile = {};
        }
        
        // Update profile fields (same structure as admin creates)
        if (initialWithName !== undefined) teacher.profile.initialWithName = initialWithName;
        if (phoneNumber !== undefined) teacher.profile.phoneNumber = phoneNumber;
        if (gender !== undefined) teacher.profile.gender = gender;
        if (address !== undefined) teacher.profile.address = address;
        if (subject !== undefined) teacher.profile.subject = subject;
        if (experience !== undefined) teacher.profile.experience = experience;
        if (university !== undefined) teacher.profile.university = university;
        if (degree !== undefined) teacher.profile.degree = degree;
        if (workPlace !== undefined) teacher.profile.workPlace = workPlace;
        if (specialNotes !== undefined) teacher.profile.specialNotes = specialNotes;
        
        // Handle profile photo upload
        if (profilePhoto !== undefined && profilePhoto.trim() !== '') {
            teacher.profile.avatar = profilePhoto;
            console.log('💾 Saving teacher profile photo');
        }
        
        // Handle dates properly
        if (startDate) teacher.profile.startDate = new Date(startDate);
        if (endDate) teacher.profile.endDate = new Date(endDate);
        
        // Also update direct fields for backward compatibility
        if (phoneNumber !== undefined) teacher.phoneNumber = phoneNumber;
        if (gender !== undefined) teacher.gender = gender;
        if (address !== undefined) teacher.address = address;

        await teacher.save();
        console.log('✅ Teacher profile updated successfully');
        console.log('📋 Saved teacher fullName:', teacher.fullName);

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                teacher: teacher.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update teacher profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher classes
const getTeacherClasses = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Placeholder classes data - would come from actual class assignments
        const classes = [
            {
                id: 1,
                name: "Grade 5A - Mathematics",
                subject: "Mathematics",
                grade: "5A",
                studentCount: 30,
                schedule: "Mon, Wed, Fri - 9:00 AM",
                room: "Room 101"
            },
            {
                id: 2,
                name: "Grade 5B - Mathematics", 
                subject: "Mathematics",
                grade: "5B",
                studentCount: 28,
                schedule: "Tue, Thu - 10:00 AM",
                room: "Room 102"
            },
            {
                id: 3,
                name: "Grade 6A - Mathematics",
                subject: "Mathematics", 
                grade: "6A",
                studentCount: 32,
                schedule: "Mon, Wed, Fri - 11:00 AM",
                room: "Room 103"
            },
            {
                id: 4,
                name: "Grade 6B - Mathematics",
                subject: "Mathematics",
                grade: "6B", 
                studentCount: 30,
                schedule: "Tue, Thu - 2:00 PM",
                room: "Room 104"
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                classes
            }
        });

    } catch (error) {
        console.error('Get teacher classes error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher students
const getTeacherStudents = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Placeholder students data - would come from actual enrollment
        const students = [
            {
                id: 1,
                name: "John Smith",
                indexNo: "STU1001",
                class: "5A",
                averageGrade: 85,
                attendance: 92
            },
            {
                id: 2,
                name: "Emma Johnson",
                indexNo: "STU1002", 
                class: "5A",
                averageGrade: 91,
                attendance: 95
            },
            {
                id: 3,
                name: "Michael Brown",
                indexNo: "STU1003",
                class: "5B", 
                averageGrade: 78,
                attendance: 88
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                students
            }
        });

    } catch (error) {
        console.error('Get teacher students error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get teacher assignments
const getTeacherAssignments = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        // Placeholder assignments data
        const assignments = [
            {
                id: 1,
                title: "Math Problem Set 3",
                class: "Grade 5A",
                dueDate: "2024-10-05",
                status: "active",
                submissionsCount: 25,
                totalStudents: 30,
                description: "Complete problems 1-20 from chapter 5"
            },
            {
                id: 2,
                title: "Geometry Quiz",
                class: "Grade 6A", 
                dueDate: "2024-10-08",
                status: "active",
                submissionsCount: 18,
                totalStudents: 32,
                description: "Quiz on basic geometry concepts"
            },
            {
                id: 3,
                title: "Algebra Test",
                class: "Grade 6B",
                dueDate: "2024-10-10", 
                status: "draft",
                submissionsCount: 0,
                totalStudents: 30,
                description: "Test covering algebraic expressions and equations"
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                assignments
            }
        });

    } catch (error) {
        console.error('Get teacher assignments error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Create new assignment
const createAssignment = async (req, res) => {
    try {
        const teacherId = req.user.userId;
        const teacher = await User.findById(teacherId);
        
        if (!teacher || teacher.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Teacher privileges required.'
            });
        }

        const { title, description, dueDate, classId } = req.body;

        // Placeholder assignment creation
        const newAssignment = {
            id: Date.now(), // Generate unique ID
            title,
            description,
            dueDate,
            classId,
            teacherId,
            status: 'active',
            createdAt: new Date()
        };

        res.status(201).json({
            success: true,
            message: 'Assignment created successfully',
            data: {
                assignment: newAssignment
            }
        });

    } catch (error) {
        console.error('Create assignment error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    getTeacherDashboard,
    getTeacherProfile,
    updateTeacherProfile,
    getTeacherClasses,
    getTeacherStudents,
    getTeacherAssignments,
    createAssignment
};