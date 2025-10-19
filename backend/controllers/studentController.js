const User = require('../models/User');
const Class = require('../models/Class');

// Get student dashboard data
const getStudentDashboard = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        // Calculate student statistics
        const totalSubjects = 6; // Placeholder - would come from actual enrollment data
        const pendingAssignments = 3; // Placeholder - would come from assignments table
        const averageGrade = 85; // Placeholder - would come from grades calculation
        const attendanceRate = 92; // Placeholder - would come from attendance records

        // Get recent activities
        const recentActivities = [
            {
                title: "Assignment submitted: Math Quiz",
                time: "2 hours ago",
                type: "assignment"
            },
            {
                title: "Grade received: Science Test - 88%",
                time: "1 day ago",
                type: "grade"
            },
            {
                title: "New announcement: Parent-Teacher Meeting",
                time: "2 days ago",
                type: "announcement"
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                stats: {
                    totalSubjects,
                    pendingAssignments,
                    averageGrade,
                    attendanceRate
                },
                recentActivities,
                student: student.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get student dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get student profile
const getStudentProfile = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                student: student.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get student profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Update student profile
const updateStudentProfile = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const { 
            firstName, 
            lastName, 
            fullName,
            email, 
            dateOfBirth, 
            profile, 
            parentDetails 
        } = req.body;
        
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        // Update basic information
        if (firstName !== undefined) student.firstName = firstName;
        if (lastName !== undefined) student.lastName = lastName;
        if (fullName !== undefined) {
            console.log('💾 Saving student fullName:', fullName);
            student.fullName = fullName;
        }
        if (email !== undefined) student.email = email;
        if (dateOfBirth) student.dateOfBirth = new Date(dateOfBirth);

        // Update profile information
        if (profile) {
            if (!student.profile) student.profile = {};
            
            if (profile.avatar !== undefined) student.profile.avatar = profile.avatar;
            if (profile.gender !== undefined) student.profile.gender = profile.gender;
            if (profile.nickname !== undefined) student.profile.nickname = profile.nickname;
            if (profile.phoneNumber !== undefined) student.profile.phoneNumber = profile.phoneNumber;
            if (profile.grade !== undefined) student.profile.grade = profile.grade;
            if (profile.school !== undefined) student.profile.school = profile.school;
            if (profile.class !== undefined) student.profile.class = profile.class;
            if (profile.interests !== undefined) student.profile.interests = profile.interests;
        }

        // Update parent details
        if (parentDetails) {
            if (!student.parentDetails) student.parentDetails = {};
            
            // Update mother's details
            if (parentDetails.mother) {
                if (!student.parentDetails.mother) student.parentDetails.mother = {};
                
                if (parentDetails.mother.fullName !== undefined) 
                    student.parentDetails.mother.fullName = parentDetails.mother.fullName;
                if (parentDetails.mother.initials !== undefined) 
                    student.parentDetails.mother.initials = parentDetails.mother.initials;
                if (parentDetails.mother.address !== undefined) 
                    student.parentDetails.mother.address = parentDetails.mother.address;
                if (parentDetails.mother.email !== undefined) 
                    student.parentDetails.mother.email = parentDetails.mother.email;
                if (parentDetails.mother.phone !== undefined) 
                    student.parentDetails.mother.phone = parentDetails.mother.phone;
                if (parentDetails.mother.workPlace !== undefined) 
                    student.parentDetails.mother.workPlace = parentDetails.mother.workPlace;
            }

            // Update father's details
            if (parentDetails.father) {
                if (!student.parentDetails.father) student.parentDetails.father = {};
                
                if (parentDetails.father.fullName !== undefined) 
                    student.parentDetails.father.fullName = parentDetails.father.fullName;
                if (parentDetails.father.initials !== undefined) 
                    student.parentDetails.father.initials = parentDetails.father.initials;
                if (parentDetails.father.address !== undefined) 
                    student.parentDetails.father.address = parentDetails.father.address;
                if (parentDetails.father.email !== undefined) 
                    student.parentDetails.father.email = parentDetails.father.email;
                if (parentDetails.father.phone !== undefined) 
                    student.parentDetails.father.phone = parentDetails.father.phone;
                if (parentDetails.father.workPlace !== undefined) 
                    student.parentDetails.father.workPlace = parentDetails.father.workPlace;
            }
        }

        await student.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                student: student.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Update student profile error:', error);
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: validationErrors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get student grades
const getStudentGrades = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        // Placeholder grades data - would come from actual grades table
        const grades = [
            {
                subject: "Mathematics",
                assignments: [
                    { name: "Quiz 1", grade: 85, maxGrade: 100, date: "2024-09-15" },
                    { name: "Test 1", grade: 92, maxGrade: 100, date: "2024-09-20" },
                    { name: "Assignment 1", grade: 88, maxGrade: 100, date: "2024-09-25" }
                ],
                average: 88.3
            },
            {
                subject: "Science",
                assignments: [
                    { name: "Lab Report 1", grade: 90, maxGrade: 100, date: "2024-09-18" },
                    { name: "Quiz 1", grade: 82, maxGrade: 100, date: "2024-09-22" }
                ],
                average: 86.0
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                grades,
                overallAverage: 87.2
            }
        });

    } catch (error) {
        console.error('Get student grades error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get student assignments
const getStudentAssignments = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        // Placeholder assignments data
        const assignments = [
            {
                id: 1,
                title: "Math Problem Set 3",
                subject: "Mathematics",
                dueDate: "2024-10-05",
                status: "pending",
                description: "Complete problems 1-20 from chapter 5"
            },
            {
                id: 2,
                title: "Science Lab Report",
                subject: "Science",
                dueDate: "2024-10-08",
                status: "pending",
                description: "Write a report on the chemical reactions experiment"
            },
            {
                id: 3,
                title: "English Essay",
                subject: "English",
                dueDate: "2024-10-10",
                status: "pending",
                description: "Write a 500-word essay on your favorite book"
            }
        ];

        res.status(200).json({
            success: true,
            data: {
                assignments
            }
        });

    } catch (error) {
        console.error('Get student assignments error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get student attendance
const getStudentAttendance = async (req, res) => {
    try {
        const studentId = req.user.userId;
        const student = await User.findById(studentId);
        
        if (!student || student.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Student privileges required.'
            });
        }

        // Placeholder attendance data
        const attendance = {
            totalDays: 50,
            presentDays: 46,
            absentDays: 4,
            attendanceRate: 92,
            recentAttendance: [
                { date: "2024-10-01", status: "present" },
                { date: "2024-09-30", status: "present" },
                { date: "2024-09-29", status: "absent" },
                { date: "2024-09-28", status: "present" },
                { date: "2024-09-27", status: "present" }
            ]
        };

        res.status(200).json({
            success: true,
            data: {
                attendance
            }
        });

    } catch (error) {
        console.error('Get student attendance error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    getStudentDashboard,
    getStudentProfile,
    updateStudentProfile,
    getStudentGrades,
    getStudentAssignments,
    getStudentAttendance
};