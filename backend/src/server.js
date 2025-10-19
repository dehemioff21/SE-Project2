const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Import database connection
const connectDB = require('../config/database');

// Import routes
const authRoutes = require('../routes/auth');
const userRoutes = require('../routes/user');
const adminRoutes = require('../routes/admin');
const classRoutes = require('../routes/classes');
const studentRoutes = require('../routes/student');
const teacherRoutes = require('../routes/teacher');
const mealRoutes = require('../routes/meals');
const mediaRoutes = require('../routes/media');
const eventRoutes = require('../routes/events');

// Import models
const User = require('../models/User');

// Load environment variables from the backend directory
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware - CORS configuration
app.use(cors({
    origin: [
        'http://localhost:5000', 
        'http://127.0.0.1:5000',
        'http://localhost:5001',
        'http://127.0.0.1:5001',
        'http://localhost:5002',
        'http://127.0.0.1:5002',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:8080',
        'http://127.0.0.1:8080'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
    optionsSuccessStatus: 200 // Some legacy browsers choke on 204
}));

// Handle preflight requests explicitly
app.options('*', (req, res) => {
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
    res.header('Access-Control-Allow-Credentials', 'true');
    res.sendStatus(200);
});


// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path} - Origin: ${req.get('Origin') || 'None'} - ${req.get('User-Agent') || 'Unknown'}`);
    
    // Log CORS-related headers
    if (req.method === 'OPTIONS') {
        console.log('CORS Preflight request:', {
            origin: req.get('Origin'),
            method: req.get('Access-Control-Request-Method'),
            headers: req.get('Access-Control-Request-Headers')
        });
    }
    
    if (req.method === 'POST' && req.path.includes('/api/auth/login')) {
        console.log('Login request body:', JSON.stringify(req.body, null, 2));
    }
    next();
});

// Error handling for JSON parsing
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        console.error('JSON Parse Error:', err.message);
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid JSON in request body' 
        });
    }
    next();
});

// Serve static files from frontend
app.use(express.static(path.join(__dirname, '../../frontend')));

// Serve Images folder
app.use('/Images', express.static(path.join(__dirname, '../../Images')));

// API routes
console.log('🔧 Mounting API routes...');
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/events', eventRoutes);
console.log('✅ API routes mounted successfully');

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Dashboard routes - serve specific HTML files
app.get('/admin-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/admin-dashboard.html'));
});

app.get('/teacher-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/teacher-dashboard.html'));
});

app.get('/student-dashboard', (req, res) => {
    res.redirect(302, '/student-dashboard.html');
});

// Legacy/compat route — redirect React path to current student dashboard file
app.get('/student-dashboard-react', (req, res) => {
    res.redirect(302, '/student-dashboard.html');
});

app.get('/event-activity-management', (req, res) => {
    res.sendFile(path.join(__dirname, '../../frontend/pages/admin/event-activity-management.html'));
});

// Serve frontend for any non-API routes
app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, '../../frontend/index.html'));
    }
});

// MongoDB connection
const initializeDatabase = async () => {
    try {
        await connectDB();
        
        // Create default admin user if it doesn't exist
        console.log('🔧 Setting up default admin user...');
        await User.createDefaultAdmin();
        console.log('✅ Database initialization complete');
        
    } catch (error) {
        console.error('❌ Database initialization failed:', error.message);
        console.log('⚠️  Server will continue running without database connection');
        console.log('⚠️  Some features may not work properly');
        // Don't exit - continue running without database
    }
};

// Initialize database connection
initializeDatabase();

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'production' ? {} : err
    });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found'
    });
});

// Start server with automatic port retry if the desired port is in use
const startServer = (initialPort, maxRetries = 10) => {
    let currentPort = Number(initialPort) || 5000;
    let attempt = 0;

    const tryListen = () => {
        const server = app.listen(currentPort, () => {
            console.log(`Server is running on port ${currentPort}`);
            console.log(`Frontend served at: http://localhost:${currentPort}`);
            console.log(`API available at: http://localhost:${currentPort}/api`);
        });

        server.on('error', (error) => {
            if (error && error.code === 'EADDRINUSE') {
                if (attempt < maxRetries) {
                    console.warn(`Port ${currentPort} is in use. Retrying on port ${currentPort + 1}...`);
                    currentPort += 1;
                    attempt += 1;
                    setTimeout(tryListen, 150);
                } else {
                    console.error(`Failed to bind a port after ${maxRetries + 1} attempts.`);
                    process.exit(1);
                }
            } else {
                console.error('Server failed to start:', error);
                process.exit(1);
            }
        });
    };

    tryListen();
};

startServer(PORT);

module.exports = app;