const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET || 'your_jwt_secret_key',
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

// Register new user
const register = async (req, res) => {
    try {
        const { indexNo, password, email, firstName, lastName } = req.body;

        // Check if user already exists
        const existingUser = await User.findByIndexNo(indexNo);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this index number already exists'
            });
        }

        // Create new user
        const user = new User({
            indexNo: indexNo.toUpperCase(),
            password,
            email,
            firstName,
            lastName
        });

        await user.save();

        // Generate token
        const token = generateToken(user._id);

        // Return success response
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                token,
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        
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

// Login user (admin, student, or teacher)
const login = async (req, res) => {
    try {
        console.log('🔐 Login attempt started for:', req.body.identifier);
        console.log('📥 Login request body:', JSON.stringify(req.body));
        const { identifier, password } = req.body; // identifier can be email or indexNo

        // Validate input
        if (!identifier || !password) {
            console.log('❌ Missing credentials');
            return res.status(400).json({
                success: false,
                message: 'Login credentials are required'
            });
        }

        let user;
        
        // Normalize identifier
        const normalizedIdentifier = String(identifier).trim();
        // Check if identifier looks like an email (for admin)
        if (normalizedIdentifier.includes('@')) {
            console.log('📧 Searching for admin by email:', identifier);
            user = await User.findByEmail(normalizedIdentifier);
        } else {
            console.log('🆔 Searching for user by indexNo:', identifier);
            user = await User.findByIndexNo(normalizedIdentifier);
        }

        if (!user) {
            console.log('❌ User not found for identifier:', identifier);
            return res.status(401).json({
                success: false,
                message: 'Invalid login credentials'
            });
        }

        console.log('✅ User found:', user.indexNo || user.email, 'Role:', user.role);

        // Check if user is active
        if (!user.isActive) {
            console.log('❌ User account is deactivated');
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated. Please contact administrator.'
            });
        }

        console.log('🔑 Verifying password...');
        // Verify password
        const isPasswordValid = await user.comparePassword(password);
        console.log('🔑 Password verification result:', isPasswordValid);
        
        if (!isPasswordValid) {
            console.log('❌ Invalid password for user:', identifier);
            return res.status(401).json({
                success: false,
                message: 'Invalid login credentials'
            });
        }

        console.log('⏰ Updating last login time...');
        // Check if this is first login
        const isFirstLogin = user.isFirstLogin;
        
        // Remove role auto-mutation; trust stored role only
        
        // Update last login and role via targeted update to avoid running full validation
        // (some user documents may miss fields required by validation for non-admins)
        try {
            const updateFields = { lastLogin: new Date() };
            await User.findByIdAndUpdate(user._id, updateFields, { runValidators: false });
            console.log('📝 Updated lastLogin and role via direct update for user:', user._id.toString());
        } catch (uErr) {
            console.error('❌ Failed to update lastLogin/role via direct update:', uErr);
            // continue without blocking login — don't throw to the client as 500 for this minor update
        }

        console.log('🎟️ Generating JWT token...');
        // Generate token
        const token = generateToken(user._id);

        // Determine redirect URL based on role
        let redirectUrl = '/dashboard'; // default
        switch (user.role) {
            case 'admin':
                redirectUrl = '/admin-dashboard';
                break;
            case 'teacher':
                redirectUrl = '/teacher-dashboard'; // Dedicated teacher dashboard
                break;
            case 'student':
                // Point students to the React+Tailwind dashboard
                redirectUrl = '/student-dashboard-react';
                break;
        }

        console.log('✅ Login successful for:', identifier, 'Redirecting to:', redirectUrl);

        // Return success response
        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                token,
                user: user.getPublicProfile(),
                redirectUrl,
                isFirstLogin: isFirstLogin // Include first login status
            }
        });

    } catch (error) {
        console.error('❌ Login error details:', error);
        console.error('❌ Error stack:', error.stack);
        const isDev = process.env.NODE_ENV === 'development';
        res.status(500).json({
            success: false,
            message: isDev ? `Internal server error: ${error.message}` : 'Internal server error'
        });
    }
};

// Logout user (client-side token removal)
const logout = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Get current user profile
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                user: user.getPublicProfile()
            }
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Verify JWT token
const verify = async (req, res) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret_key');
        const user = await User.findById(decoded.userId);
        
        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token or user not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Token verified',
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                indexNo: user.indexNo,
                role: user.role,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        console.error('Token verification error:', error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Token verification failed'
        });
    }
};

// Change password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.userId;

        // Validate input
        if (!newPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password is required'
            });
        }

        if (newPassword.length < 4) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 4 characters long'
            });
        }

        // Find user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // For first login users, they might not need to provide current password
        if (currentPassword) {
            // Verify current password only if provided
            const isCurrentPasswordValid = await user.comparePassword(currentPassword);
            if (!isCurrentPasswordValid) {
                return res.status(401).json({
                    success: false,
                    message: 'Current password is incorrect'
                });
            }
        } else if (!user.isFirstLogin) {
            // If not first login and no current password provided, require it
            return res.status(400).json({
                success: false,
                message: 'Current password is required'
            });
        }

        // Update password
        user.password = newPassword;
        user.passwordChangeRequired = false;
        user.isFirstLogin = false; // Mark as no longer first login
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

// Skip password change for first login
const skipPasswordChange = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Mark that password change was skipped and no longer first login
        user.passwordChangeRequired = false;
        user.isFirstLogin = false;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password change skipped'
        });

    } catch (error) {
        console.error('Skip password change error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    register,
    login,
    logout,
    getProfile,
    verify,
    changePassword,
    skipPasswordChange
};