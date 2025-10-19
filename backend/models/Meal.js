const mongoose = require('mongoose');

const mealItemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    category: {
        type: String,
        enum: ['breakfast', 'snacks', 'lunch'],
        required: true
    },
    ingredients: [{
        type: String,
        trim: true
    }],
    allergens: [{
        type: String,
        trim: true
    }],
    nutritionalInfo: {
        calories: {
            type: Number,
            min: 0
        },
        protein: {
            type: Number,
            min: 0
        },
        carbs: {
            type: Number,
            min: 0
        },
        fat: {
            type: Number,
            min: 0
        }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    image: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

const dailyMenuSchema = new mongoose.Schema({
    day: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    meals: {
        breakfast: [mealItemSchema],
        snacks: [mealItemSchema],
        lunch: [mealItemSchema]
    },
    isActive: {
        type: Boolean,
        default: true
    },
    notes: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

const weeklyMenuSchema = new mongoose.Schema({
    weekStartDate: {
        type: Date,
        required: true
    },
    weekEndDate: {
        type: Date,
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    dailyMenus: [dailyMenuSchema],
    status: {
        type: String,
        enum: ['draft', 'active', 'archived'],
        default: 'draft'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lastModifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    timestamps: true
});

// Indexes for better performance
weeklyMenuSchema.index({ weekStartDate: 1, status: 1 });
weeklyMenuSchema.index({ createdBy: 1 });

// Virtual for week identifier
weeklyMenuSchema.virtual('weekIdentifier').get(function() {
    const start = this.weekStartDate.toISOString().split('T')[0];
    const end = this.weekEndDate.toISOString().split('T')[0];
    return `${start}_to_${end}`;
});

// Static method to find current week menu
weeklyMenuSchema.statics.findCurrentWeek = function() {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay() + 1); // Monday
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Sunday
    endOfWeek.setHours(23, 59, 59, 999);
    
    return this.findOne({
        weekStartDate: { $lte: startOfWeek },
        weekEndDate: { $gte: endOfWeek },
        status: 'active'
    });
};

// Method to get today's menu
weeklyMenuSchema.methods.getTodaysMenu = function() {
    const today = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const todayName = dayNames[today.getDay()];
    
    return this.dailyMenus.find(menu => menu.day === todayName);
};

const Meal = mongoose.model('Meal', weeklyMenuSchema);

module.exports = Meal;