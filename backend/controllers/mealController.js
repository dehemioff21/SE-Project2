const Meal = require('../models/Meal');

// Get all weekly menus
const getAllWeeklyMenus = async (req, res) => {
    try {
        const { status, limit = 10, page = 1 } = req.query;
        
        const query = {};
        if (status && ['draft', 'active', 'archived'].includes(status)) {
            query.status = status;
        }
        
        const skip = (page - 1) * limit;
        
        const menus = await Meal.find(query)
            .populate('createdBy', 'firstName lastName')
            .populate('lastModifiedBy', 'firstName lastName')
            .sort({ weekStartDate: -1 })
            .limit(parseInt(limit))
            .skip(skip);
            
        const total = await Meal.countDocuments(query);
        
        res.json({
            success: true,
            data: menus,
            pagination: {
                current: parseInt(page),
                total: Math.ceil(total / limit),
                count: menus.length,
                totalRecords: total
            }
        });
    } catch (error) {
        console.error('Error fetching weekly menus:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch weekly menus',
            error: error.message
        });
    }
};

// Get current week menu
const getCurrentWeekMenu = async (req, res) => {
    try {
        const currentMenu = await Meal.findCurrentWeek()
            .populate('createdBy', 'firstName lastName')
            .populate('lastModifiedBy', 'firstName lastName');
            
        if (!currentMenu) {
            return res.status(404).json({
                success: false,
                message: 'No active menu found for current week'
            });
        }
        
        res.json({
            success: true,
            data: currentMenu
        });
    } catch (error) {
        console.error('Error fetching current week menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch current week menu',
            error: error.message
        });
    }
};

// Get today's menu
const getTodaysMenu = async (req, res) => {
    try {
        const currentMenu = await Meal.findCurrentWeek();
        
        if (!currentMenu) {
            return res.status(404).json({
                success: false,
                message: 'No active menu found for current week'
            });
        }
        
        const todaysMenu = currentMenu.getTodaysMenu();
        
        if (!todaysMenu) {
            return res.status(404).json({
                success: false,
                message: 'No menu found for today'
            });
        }
        
        res.json({
            success: true,
            data: todaysMenu
        });
    } catch (error) {
        console.error('Error fetching today\'s menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch today\'s menu',
            error: error.message
        });
    }
};

// Create new weekly menu
const createWeeklyMenu = async (req, res) => {
    try {
        const { weekStartDate, title, dailyMenus } = req.body;
        
        if (!weekStartDate || !title) {
            return res.status(400).json({
                success: false,
                message: 'Week start date and title are required'
            });
        }
        
        const startDate = new Date(weekStartDate);
        const endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        
        // Check for overlapping menus
        const existingMenu = await Meal.findOne({
            $or: [
                {
                    weekStartDate: { $lte: startDate },
                    weekEndDate: { $gte: startDate }
                },
                {
                    weekStartDate: { $lte: endDate },
                    weekEndDate: { $gte: endDate }
                }
            ],
            status: { $ne: 'archived' }
        });
        
        if (existingMenu) {
            return res.status(400).json({
                success: false,
                message: 'A menu already exists for this week period'
            });
        }
        
        const newMenu = new Meal({
            weekStartDate: startDate,
            weekEndDate: endDate,
            title,
            dailyMenus: dailyMenus || [],
            createdBy: req.user.userId
        });
        
        const savedMenu = await newMenu.save();
        await savedMenu.populate('createdBy', 'firstName lastName');
        
        res.status(201).json({
            success: true,
            message: 'Weekly menu created successfully',
            data: savedMenu
        });
    } catch (error) {
        console.error('Error creating weekly menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create weekly menu',
            error: error.message
        });
    }
};

// Update weekly menu
const updateWeeklyMenu = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };
        updateData.lastModifiedBy = req.user.userId;
        
        const updatedMenu = await Meal.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        )
        .populate('createdBy', 'firstName lastName')
        .populate('lastModifiedBy', 'firstName lastName');
        
        if (!updatedMenu) {
            return res.status(404).json({
                success: false,
                message: 'Weekly menu not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Weekly menu updated successfully',
            data: updatedMenu
        });
    } catch (error) {
        console.error('Error updating weekly menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update weekly menu',
            error: error.message
        });
    }
};

// Delete weekly menu
const deleteWeeklyMenu = async (req, res) => {
    try {
        const { id } = req.params;
        
        const deletedMenu = await Meal.findByIdAndDelete(id);
        
        if (!deletedMenu) {
            return res.status(404).json({
                success: false,
                message: 'Weekly menu not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Weekly menu deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting weekly menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete weekly menu',
            error: error.message
        });
    }
};

// Update specific day menu
const updateDayMenu = async (req, res) => {
    try {
        const { menuId, day } = req.params;
        const { meals, notes } = req.body;
        
        const menu = await Meal.findById(menuId);
        
        if (!menu) {
            return res.status(404).json({
                success: false,
                message: 'Weekly menu not found'
            });
        }
        
        const dayMenuIndex = menu.dailyMenus.findIndex(dm => dm.day === day.toLowerCase());
        
        if (dayMenuIndex === -1) {
            // Create new day menu
            const dayDate = new Date(menu.weekStartDate);
            const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            const dayIndex = dayNames.indexOf(day.toLowerCase());
            dayDate.setDate(dayDate.getDate() + dayIndex);
            
            menu.dailyMenus.push({
                day: day.toLowerCase(),
                date: dayDate,
                meals: meals || { breakfast: [], snacks: [], lunch: [] },
                notes: notes || ''
            });
        } else {
            // Update existing day menu
            if (meals) menu.dailyMenus[dayMenuIndex].meals = meals;
            if (notes !== undefined) menu.dailyMenus[dayMenuIndex].notes = notes;
        }
        
        menu.lastModifiedBy = req.user.userId;
        const updatedMenu = await menu.save();
        
        res.json({
            success: true,
            message: 'Day menu updated successfully',
            data: updatedMenu
        });
    } catch (error) {
        console.error('Error updating day menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update day menu',
            error: error.message
        });
    }
};

// Duplicate weekly menu
const duplicateWeeklyMenu = async (req, res) => {
    try {
        const { id } = req.params;
        const { weekStartDate, title } = req.body;
        
        const originalMenu = await Meal.findById(id);
        
        if (!originalMenu) {
            return res.status(404).json({
                success: false,
                message: 'Original menu not found'
            });
        }
        
        const startDate = new Date(weekStartDate);
        const endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        
        const duplicatedMenu = new Meal({
            weekStartDate: startDate,
            weekEndDate: endDate,
            title: title || `${originalMenu.title} (Copy)`,
            dailyMenus: originalMenu.dailyMenus.map(dm => ({
                ...dm.toObject(),
                _id: undefined,
                date: new Date(startDate.getTime() + (new Date(dm.date).getDay() * 24 * 60 * 60 * 1000))
            })),
            createdBy: req.user.userId,
            status: 'draft'
        });
        
        const savedMenu = await duplicatedMenu.save();
        await savedMenu.populate('createdBy', 'firstName lastName');
        
        res.status(201).json({
            success: true,
            message: 'Weekly menu duplicated successfully',
            data: savedMenu
        });
    } catch (error) {
        console.error('Error duplicating weekly menu:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to duplicate weekly menu',
            error: error.message
        });
    }
};

// Bulk update daily menus
const bulkUpdateDailyMenus = async (req, res) => {
    try {
        const { menuId } = req.params;
        const { dailyMenus } = req.body;
        
        if (!dailyMenus || !Array.isArray(dailyMenus)) {
            return res.status(400).json({
                success: false,
                message: 'Daily menus array is required'
            });
        }
        
        const menu = await Meal.findById(menuId);
        
        if (!menu) {
            return res.status(404).json({
                success: false,
                message: 'Weekly menu not found'
            });
        }
        
        // Update or create daily menus
        dailyMenus.forEach(dailyMenuData => {
            const { day, meals, notes } = dailyMenuData;
            
            if (!day || !meals) {
                return; // Skip invalid entries
            }
            
            const dayMenuIndex = menu.dailyMenus.findIndex(dm => dm.day === day.toLowerCase());
            
            if (dayMenuIndex === -1) {
                // Create new day menu
                const dayDate = new Date(menu.weekStartDate);
                const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
                const dayIndex = dayNames.indexOf(day.toLowerCase());
                if (dayIndex !== -1) {
                    dayDate.setDate(dayDate.getDate() + dayIndex);
                    
                    menu.dailyMenus.push({
                        day: day.toLowerCase(),
                        date: dayDate,
                        meals: meals || { breakfast: [], snacks: [], lunch: [] },
                        notes: notes || ''
                    });
                }
            } else {
                // Update existing day menu
                if (meals) menu.dailyMenus[dayMenuIndex].meals = meals;
                if (notes !== undefined) menu.dailyMenus[dayMenuIndex].notes = notes;
            }
        });
        
        menu.lastModifiedBy = req.user.userId;
        const updatedMenu = await menu.save();
        
        await updatedMenu.populate('createdBy', 'firstName lastName');
        await updatedMenu.populate('lastModifiedBy', 'firstName lastName');
        
        res.json({
            success: true,
            message: 'Daily menus updated successfully',
            data: updatedMenu
        });
    } catch (error) {
        console.error('Error bulk updating daily menus:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update daily menus',
            error: error.message
        });
    }
};

module.exports = {
    getAllWeeklyMenus,
    getCurrentWeekMenu,
    getTodaysMenu,
    createWeeklyMenu,
    updateWeeklyMenu,
    deleteWeeklyMenu,
    updateDayMenu,
    duplicateWeeklyMenu,
    bulkUpdateDailyMenus
};