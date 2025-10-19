const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 10000, // Keep trying to send operations for 10 seconds
            socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
        });
        
        console.log('✅ MongoDB Connected Successfully');
        console.log(`📍 Connected to: ${conn.connection.host}`);
        console.log(`🗄️  Database: ${conn.connection.name}`);
        
        return conn;
    } catch (error) {
        console.error('❌ MongoDB Connection Error:', error.message);
        
        // Log specific connection issues
        if (error.message.includes('authentication failed')) {
            console.error('🔐 Authentication Error: Please check your database credentials');
        } else if (error.message.includes('network')) {
            console.error('🌐 Network Error: Please check your internet connection');
        } else if (error.message.includes('ENOTFOUND')) {
            console.error('🔍 DNS Error: Could not resolve database hostname');
        } else if (error.message.includes('IP') || error.message.includes('whitelist')) {
            console.error('🚫 IP Whitelist Error: Add your current IP to MongoDB Atlas whitelist');
            console.error('   Visit: https://cloud.mongodb.com/v2/[PROJECT_ID]/security/network/accessList');
        }
        
        console.log('⚠️  Server will continue running without database connection');
        console.log('⚠️  Some features may not work properly until database is connected');
        
        // Don't exit - let the server continue running
        throw error; // Re-throw to be caught by the calling function
    }
};

// Handle connection events
mongoose.connection.on('connected', () => {
    console.log('📡 Mongoose connected to MongoDB Atlas');
});

mongoose.connection.on('error', (err) => {
    console.error('❌ Mongoose connection error:', err);
    // Don't exit on connection errors - let the server continue
});

mongoose.connection.on('disconnected', () => {
    console.log('📴 Mongoose disconnected from MongoDB');
});

// Graceful shutdown - only close connection, don't exit process
process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('🛑 MongoDB connection closed due to application termination');
    } catch (err) {
        console.error('Error closing MongoDB connection:', err);
    }
    // Don't call process.exit(0) here - let the server handle shutdown
});

module.exports = connectDB;