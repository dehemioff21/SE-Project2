const express = require('express');
const router = express.Router();
const mealController = require('../controllers/mealController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Admin privileges required.'
        });
    }
    next();
};

// Apply auth middleware to all routes
router.use(authMiddleware);

// Public routes (authenticated users)
router.get('/current-week', mealController.getCurrentWeekMenu);
router.get('/today', mealController.getTodaysMenu);

// Admin only routes
router.use(adminOnly);

// Weekly menu management
router.get('/weekly', mealController.getAllWeeklyMenus);
router.post('/weekly', mealController.createWeeklyMenu);
router.put('/weekly/:id', mealController.updateWeeklyMenu);
router.delete('/weekly/:id', mealController.deleteWeeklyMenu);
router.post('/weekly/:id/duplicate', mealController.duplicateWeeklyMenu);

// Daily menu management
router.put('/weekly/:menuId/day/:day', mealController.updateDayMenu);
router.put('/weekly/:menuId/bulk-update', mealController.bulkUpdateDailyMenus);

module.exports = router;