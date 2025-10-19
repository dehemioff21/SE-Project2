const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    teacher: {
        type: String,
        required: true,
        trim: true
    },
    teacherEmail: {
        type: String,
        trim: true,
        lowercase: true
    },
    totalStudents: {
        type: Number,
        min: 0,
        max: 100
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Index for faster queries
classSchema.index({ name: 1 });
classSchema.index({ teacher: 1 });
classSchema.index({ createdBy: 1 });

module.exports = mongoose.model('Class', classSchema);