// Demo data for meal management testing
const demoMealData = {
    currentWeek: {
        _id: "demo-week-1",
        title: "Week of January 15-21, 2024",
        weekStartDate: "2024-01-15T00:00:00.000Z",
        weekEndDate: "2024-01-21T23:59:59.999Z",
        status: "active",
        dailyMenus: [
            {
                day: "monday",
                date: "2024-01-15T00:00:00.000Z",
                meals: {
                    breakfast: [
                        {
                            name: "Beef Steak",
                            description: "Grilled beef steak with herbs",
                            category: "breakfast",
                            ingredients: ["beef", "herbs", "oil"],
                            allergens: [],
                            nutritionalInfo: { calories: 300 }
                        },
                        {
                            name: "Fried Potato",
                            description: "Crispy fried potatoes",
                            category: "breakfast",
                            ingredients: ["potato", "oil", "salt"],
                            allergens: [],
                            nutritionalInfo: { calories: 250 }
                        }
                    ],
                    snacks: [
                        {
                            name: "Beef Steak",
                            description: "Mini beef steak bites",
                            category: "snacks",
                            ingredients: ["beef", "seasoning"],
                            allergens: [],
                            nutritionalInfo: { calories: 200 }
                        }
                    ],
                    lunch: [
                        {
                            name: "Beef Steak",
                            description: "Main course beef steak",
                            category: "lunch", 
                            ingredients: ["beef", "vegetables", "sauce"],
                            allergens: [],
                            nutritionalInfo: { calories: 400 }
                        },
                        {
                            name: "Fried Potato",
                            description: "Side of fried potatoes",
                            category: "lunch",
                            ingredients: ["potato", "oil", "herbs"],
                            allergens: [],
                            nutritionalInfo: { calories: 200 }
                        }
                    ]
                },
                notes: "Special Monday menu with premium ingredients"
            },
            {
                day: "tuesday",
                date: "2024-01-16T00:00:00.000Z",
                meals: {
                    breakfast: [
                        {
                            name: "Beef Steak",
                            description: "Tuesday breakfast steak",
                            category: "breakfast",
                            ingredients: ["beef", "spices"],
                            allergens: [],
                            nutritionalInfo: { calories: 280 }
                        }
                    ],
                    snacks: [],
                    lunch: [
                        {
                            name: "Fried Potato",
                            description: "Lunch potato dish",
                            category: "lunch",
                            ingredients: ["potato", "butter", "herbs"],
                            allergens: [],
                            nutritionalInfo: { calories: 220 }
                        }
                    ]
                },
                notes: ""
            }
        ],
        createdBy: {
            firstName: "Admin",
            lastName: "User"
        },
        createdAt: "2024-01-10T00:00:00.000Z",
        updatedAt: "2024-01-14T00:00:00.000Z"
    }
};

// Export for use in other files if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = demoMealData;
}