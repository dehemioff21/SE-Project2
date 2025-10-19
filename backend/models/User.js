const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema({
    // For admin: email, for students/teachers: indexNo
    email: {
        type: String,
        sparse: true, // Allows multiple null values
        validate: [validator.isEmail, 'Please enter a valid email address'],
        lowercase: true,
        trim: true
    },
    indexNo: {
        type: String,
        sparse: true, // Allows multiple null values
        trim: true,
        minlength: [3, 'Index number must be at least 3 characters long'],
        maxlength: [20, 'Index number cannot exceed 20 characters']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [4, 'Password must be at least 4 characters long']
    },
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true,
        maxlength: [50, 'First name cannot exceed 50 characters']
    },
    lastName: {
        type: String,
        required: [true, 'Last name is required'],
        trim: true,
        maxlength: [50, 'Last name cannot exceed 50 characters']
    },
    fullName: {
        type: String,
        trim: true,
        maxlength: [100, 'Full name cannot exceed 100 characters']
    },
    dateOfBirth: {
        type: Date
    },
    role: {
        type: String,
        enum: ['admin', 'student', 'teacher'],
        required: [true, 'Role is required']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastLogin: {
        type: Date
    },
    isFirstLogin: {
        type: Boolean,
        default: true
    },
    passwordChangeRequired: {
        type: Boolean,
        default: false
    },
    // For tracking who created this user (only admin can create users)
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: function() {
            return this.role !== 'admin'; // Admin doesn't need createdBy
        }
    },
    profile: {
        avatar: String,
        nickname: String,
        initials: String, // Name with initials
        specialNotes: String, // Special notes about the student/teacher
        height: String, // Student height
        weight: String, // Student weight
        address: String, // Home address for students/teachers
        gender: {
            type: String,
            enum: ['male', 'female', 'other'],
            default: 'male'
        },
        grade: String,
        school: String,
        interests: [String],
        class: String, // For students
        subject: String, // For teachers
        phoneNumber: String,
        // Teacher-specific fields
        university: String, // University or Institution
        degree: String, // Primary degree
        experience: String, // Years of experience
        workPlace: String, // Current or previous workplace
        startDate: Date, // Education start date
        endDate: Date // Education end date
    },
    parentDetails: {
        mother: {
            fullName: String,
            initials: String,
            address: String,
            email: String,
            phone: String,
            workPlace: String
        },
        father: {
            fullName: String,
            initials: String,
            address: String,
            email: String,
            phone: String,
            workPlace: String
        }
    }
}, {
    timestamps: true
});

// Compound index to ensure uniqueness
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ indexNo: 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1 });

// Custom validation to ensure either email or indexNo exists
userSchema.pre('validate', function(next) {
    if (this.role === 'admin') {
        if (!this.email) {
            return next(new Error('Admin must have an email address'));
        }
        this.indexNo = undefined; // Admin doesn't need indexNo
    } else {
        if (!this.indexNo) {
            return next(new Error('Students and teachers must have an index number'));
        }
        // Students and teachers can have optional email
    }
    next();
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) return next();
    
    try {
        // Hash password with cost of 12
        const hashedPassword = await bcrypt.hash(this.password, 12);
        this.password = hashedPassword;
        next();
    } catch (error) {
        next(error);
    }
});

// Instance method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
    try {
        return await bcrypt.compare(candidatePassword, this.password);
    } catch (error) {
        throw error;
    }
};

// Instance method to get public profile
userSchema.methods.getPublicProfile = function() {
    const user = this.toObject();
    delete user.password;
    return user;
};

// Static method to find user by email (for admin)
userSchema.statics.findByEmail = function(email) {
    return this.findOne({ email: email.toLowerCase() });
};

// Static method to find user by index number (for students/teachers)
userSchema.statics.findByIndexNo = function(indexNo) {
    if (!indexNo || typeof indexNo !== 'string') return Promise.resolve(null);
    const normalized = indexNo.trim().toUpperCase();
    return this.findOne({ indexNo: normalized });
};

// Static method to create default admin if doesn't exist
userSchema.statics.createDefaultAdmin = async function() {
    try {
        const adminExists = await this.findByEmail('bubblyofficial@gmail.com');
        
        if (!adminExists) {
            const defaultAdmin = new this({
                email: 'bubblyofficial@gmail.com',
                password: 'Adminbub26',
                firstName: 'Admin',
                lastName: 'User',
                role: 'admin',
                isActive: true
            });
            
            await defaultAdmin.save();
            console.log('✅ Default admin created successfully');
            return defaultAdmin;
        }
        
        return adminExists;
    } catch (error) {
        console.error('❌ Error creating default admin:', error.message);
        throw error;
    }
};

const User = mongoose.model('User', userSchema);

module.exports = User;