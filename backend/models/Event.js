const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
        enum: ['academic', 'sports', 'cultural', 'field-trip', 'celebration', 'workshop'],
        trim: true
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500
    },
    date: {
        type: Date,
        required: true
    },
    time: {
        type: String,
        required: true,
        match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
    },
    duration: {
        type: String,
        trim: true,
        maxlength: 50
    },
    additionalInfo: {
        type: String,
        trim: true,
        maxlength: 500
    },
    location: {
        type: String,
        trim: true,
        maxlength: 100
    },
    maxParticipants: {
        type: Number,
        min: 1
    },
    currentParticipants: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
        default: 'scheduled'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    attachments: [{
        filename: String,
        originalName: String,
        mimetype: String,
        size: Number,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
    reminders: [{
        type: {
            type: String,
            enum: ['email', 'sms', 'notification'],
            required: true
        },
        scheduledFor: {
            type: Date,
            required: true
        },
        message: {
            type: String,
            required: true,
            maxlength: 200
        },
        sent: {
            type: Boolean,
            default: false
        }
    }]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual for formatted date
eventSchema.virtual('formattedDate').get(function() {
    return this.date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
});

// Virtual for formatted time
eventSchema.virtual('formattedTime').get(function() {
    const [hours, minutes] = this.time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
});

// Virtual for event status color
eventSchema.virtual('statusColor').get(function() {
    const colors = {
        scheduled: '#007bff',
        ongoing: '#28a745',
        completed: '#6c757d',
        cancelled: '#dc3545'
    };
    return colors[this.status] || '#6c757d';
});

// Index for efficient queries
eventSchema.index({ date: 1 });
eventSchema.index({ type: 1 });
eventSchema.index({ status: 1 });
eventSchema.index({ createdBy: 1 });

// Pre-save middleware to validate date
eventSchema.pre('save', function(next) {
    if (this.date < new Date()) {
        // If event date is in the past and status is scheduled, change to completed
        if (this.status === 'scheduled') {
            this.status = 'completed';
        }
    }
    next();
});

// Static method to get events by date range
eventSchema.statics.getEventsByDateRange = function(startDate, endDate) {
    return this.find({
        date: {
            $gte: startDate,
            $lte: endDate
        }
    }).populate('createdBy', 'name email').sort({ date: 1, time: 1 });
};

// Static method to get events by type
eventSchema.statics.getEventsByType = function(type) {
    return this.find({ type }).populate('createdBy', 'name email').sort({ date: 1 });
};

// Instance method to check if event is full
eventSchema.methods.isFull = function() {
    return this.maxParticipants && this.currentParticipants >= this.maxParticipants;
};

// Instance method to add participant
eventSchema.methods.addParticipant = function(userId) {
    if (this.isFull()) {
        throw new Error('Event is full');
    }
    
    if (this.participants.includes(userId)) {
        throw new Error('User is already registered for this event');
    }
    
    this.participants.push(userId);
    this.currentParticipants += 1;
    return this.save();
};

// Instance method to remove participant
eventSchema.methods.removeParticipant = function(userId) {
    const index = this.participants.indexOf(userId);
    if (index === -1) {
        throw new Error('User is not registered for this event');
    }
    
    this.participants.splice(index, 1);
    this.currentParticipants = Math.max(0, this.currentParticipants - 1);
    return this.save();
};

// Instance method to update status
eventSchema.methods.updateStatus = function(newStatus) {
    this.status = newStatus;
    return this.save();
};

module.exports = mongoose.model('Event', eventSchema);
