// Meal Management JavaScript
class MealManagement {
    constructor() {
        this.currentWeekMenu = null;
        this.currentEditingDay = null;
        this.weekMenus = [];
        this.isEditingMode = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadCurrentWeek();
        this.setupDateDefaults();
    }

    bindEvents() {
        // Week management
        document.getElementById('createWeekBtn').addEventListener('click', () => this.openWeekModal());
        const deleteWeekBtn = document.getElementById('deleteWeekBtn');
        if (deleteWeekBtn) deleteWeekBtn.addEventListener('click', () => this.deleteCurrentWeek());

        // Modal events
        document.getElementById('closeWeekModal').addEventListener('click', () => this.closeWeekModal());
        document.getElementById('cancelWeekBtn').addEventListener('click', () => this.closeWeekModal());
        document.getElementById('saveWeekBtn').addEventListener('click', () => this.saveWeekMenu());

        document.getElementById('closeMealModal').addEventListener('click', () => this.closeMealModal());
        document.getElementById('cancelMealBtn').addEventListener('click', () => this.closeMealModal());
        document.getElementById('saveMealBtn').addEventListener('click', () => this.saveDayMeals());

        // Close modals on overlay click
        document.getElementById('weekModal').addEventListener('click', (e) => {
            if (e.target.id === 'weekModal') this.closeWeekModal();
        });
        document.getElementById('mealModal').addEventListener('click', (e) => {
            if (e.target.id === 'mealModal') this.closeMealModal();
        });

        // Toast close
        const toastCloseBtn = document.querySelector('.toast-close');
        if (toastCloseBtn) {
            toastCloseBtn.addEventListener('click', () => this.hideToast());
        }
    }

    setupDateDefaults() {
        const today = new Date();
        const monday = new Date(today);
        monday.setDate(today.getDate() - today.getDay() + 1);
        
        const weekStartInput = document.getElementById('weekStartDate');
        weekStartInput.value = monday.toISOString().split('T')[0];
        
        const weekTitle = document.getElementById('weekTitle');
        const endDate = new Date(monday);
        endDate.setDate(monday.getDate() + 6);
        
        weekTitle.value = `Week of ${this.formatDate(monday)} - ${this.formatDate(endDate)}`;
    }

    async loadCurrentWeek() {
        this.showLoading(true);
        try {
            const response = await fetch('/api/meals/current-week', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.currentWeekMenu = await response.json();
                this.renderWeekMenu();
            } else if (response.status === 404) {
                // No current week menu exists
                this.renderEmptyWeek();
            } else {
                throw new Error('Failed to load current week menu');
            }
        } catch (error) {
            console.error('Error loading current week:', error);
            this.showToast('Failed to load current week menu', 'error');
            this.renderEmptyWeek();
        } finally {
            this.showLoading(false);
        }
    }

    renderWeekMenu() {
        if (!this.currentWeekMenu || !this.currentWeekMenu.data) {
            this.renderEmptyWeek();
            return;
        }

        const menu = this.currentWeekMenu.data;
        
        // Render meal grid
        this.renderMealGrid(menu.dailyMenus || []);
    }

    renderEmptyWeek() {
        this.renderMealGrid([]);
    }

    renderMealGrid(dailyMenus) {
        const mealGrid = document.getElementById('mealGrid');
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

        mealGrid.classList.add('meal-matrix');
        mealGrid.innerHTML = '';

        // Add edit button container
        const editButtonContainer = document.createElement('div');
        editButtonContainer.className = 'edit-button-container';
        editButtonContainer.innerHTML = `
            <div class="header-empty-cell"></div>
            <button class="btn btn-primary btn-sm edit-week-btn" id="toggleEditBtn" onclick="mealManager.toggleEditMode()">
                <i class="fas fa-edit"></i>
                Edit Week
            </button>
        `;
        mealGrid.appendChild(editButtonContainer);

        days.forEach((day, index) => {
            const dayMenu = dailyMenus.find(dm => dm.day === day);
            const row = this.createDayRow(day, dayNames[index], dayMenu, index);
            mealGrid.appendChild(row);
        });
    }


    createDayRow(day, dayName, dayMenu, dayIndex) {
        const row = document.createElement('div');
        row.className = 'day-row';

        const baseDate = this.currentWeekMenu?.data?.weekStartDate ? new Date(this.currentWeekMenu.data.weekStartDate) : new Date();
        const date = new Date(baseDate);
        date.setDate(baseDate.getDate() + dayIndex);

        const label = document.createElement('div');
        label.className = 'day-label';
        label.innerHTML = `
            <span class="label-text">${dayName}</span>
        `;

        const categories = ['breakfast', 'snacks', 'lunch'];
        const pretty = ['Breakfast', 'Snacks', 'Lunch'];

        row.appendChild(label);

        categories.forEach((cat, i) => {
            const card = document.createElement('div');
            card.className = 'category-card';
            card.setAttribute('data-day', day);
            card.setAttribute('data-category', cat);
            
            if (!this.isEditingMode) {
                card.setAttribute('role', 'button');
                card.onclick = () => this.openMealModal(day, dayName);
            }

            const meals = dayMenu?.meals?.[cat] || [];
            const items = this.isEditingMode ? this.renderEditableMealItems(meals, day, cat) : this.renderMealItems(meals);

            card.innerHTML = `
                <div class="category-title">${pretty[i]}
                    <span class="meal-badge">${meals.length || 0}</span>
                </div>
                <div class="meal-list">${items}</div>
            `;

            row.appendChild(card);
        });

        return row;
    }

    renderMealItems(meals) {
        if (!meals || meals.length === 0) {
            return '<div class="no-meals">No items added</div>';
        }

        return `
            <ul class="meal-display-list">
                ${meals.map(meal => `
                    <li class="meal-display-item">
                        <span class="meal-name">${this.escapeHtml(meal.name)}</span>
                        ${meal.description ? `<div class="meal-description">${this.escapeHtml(meal.description)}</div>` : ''}
                        ${meal.nutritionalInfo?.calories ? `<div class="meal-calories">${meal.nutritionalInfo.calories} cal</div>` : ''}
                    </li>
                `).join('')}
            </ul>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    renderEditableMealItems(meals, day, category) {
        // Create bullet point list for existing meals
        const mealList = meals && meals.length > 0 ? meals.map((meal, index) => `
            <li class="meal-bullet-item" data-day="${day}" data-category="${category}" data-index="${index}">
                <span class="meal-bullet-name">${this.escapeHtml(meal.name)}</span>
                <button class="btn btn-icon btn-danger btn-sm remove-bullet-btn" onclick="mealManager.removeMealBullet(this)" title="Delete meal item">
                    <i class="fas fa-times"></i>
                </button>
            </li>
        `).join('') : '';

        return `
            <div class="meal-bullet-container">
                <ul class="meal-bullet-list">
                    ${mealList}
                </ul>
                <div class="add-meal-input">
                    <input type="text" class="meal-name-input" placeholder="Type meal name and press Enter or click Add..." data-day="${day}" data-category="${category}" onkeypress="mealManager.handleEnterKey(event, this)">
                    <button class="btn btn-sm btn-success" onclick="mealManager.addMealBullet(this)" title="Add meal item">
                        <i class="fas fa-plus"></i> Add
                    </button>
                </div>
            </div>
        `;
    }

    toggleEditMode() {
        this.isEditingMode = !this.isEditingMode;
        const button = document.getElementById('toggleEditBtn');
        
        if (this.isEditingMode) {
            button.innerHTML = '<i class="fas fa-save"></i> Save Changes';
            button.className = 'btn btn-success btn-sm edit-week-btn';
        } else {
            button.innerHTML = '<i class="fas fa-edit"></i> Edit Week';
            button.className = 'btn btn-primary btn-sm edit-week-btn';
            this.saveInlineChanges();
        }
        
        this.renderWeekMenu();
    }

    async saveInlineChanges() {
        if (!this.currentWeekMenu?.data) {
            this.showToast('No week menu to save', 'error');
            return;
        }

        this.showLoading(true);
        try {
            const updatedDailyMenus = this.collectInlineMealData();
            
            const response = await fetch(`/api/meals/weekly/${this.currentWeekMenu.data._id}/bulk-update`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ dailyMenus: updatedDailyMenus })
            });

            if (response.ok) {
                const result = await response.json();
                this.currentWeekMenu = result;
                this.showToast('Meals updated successfully!', 'success');
            } else {
                const error = await response.json();
                throw new Error(error.message || 'Failed to update meals');
            }
        } catch (error) {
            console.error('Error saving meals:', error);
            this.showToast(error.message || 'Failed to save meals', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    collectInlineMealData() {
        const dailyMenus = {};
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        const categories = ['breakfast', 'snacks', 'lunch'];

        days.forEach(day => {
            dailyMenus[day] = {
                day,
                meals: {
                    breakfast: [],
                    snacks: [],
                    lunch: []
                }
            };

            categories.forEach(category => {
                const bulletItems = document.querySelectorAll(`li.meal-bullet-item[data-day="${day}"][data-category="${category}"]`);
                const meals = [];

                bulletItems.forEach(bulletItem => {
                    const mealNameElement = bulletItem.querySelector('.meal-bullet-name');
                    if (mealNameElement) {
                        const mealName = mealNameElement.textContent.trim();
                        if (mealName) {
                            const meal = {
                                name: mealName,
                                description: '',
                                category,
                                ingredients: [],
                                allergens: [],
                                nutritionalInfo: {}
                            };
                            meals.push(meal);
                        }
                    }
                });

                dailyMenus[day].meals[category] = meals;
            });
        });

        return Object.values(dailyMenus);
    }

    removeMealItem(button) {
        const mealItem = button.closest('.editable-meal-item');
        
        // Add removal animation
        mealItem.style.transition = 'all 0.3s ease';
        mealItem.style.opacity = '0';
        mealItem.style.transform = 'translateX(-20px)';
        
        setTimeout(() => {
            mealItem.remove();
        }, 300);
    }

    handleEnterKey(event, input) {
        if (event.key === 'Enter' && input.value.trim()) {
            event.preventDefault();
            this.addMealBullet(input);
        }
    }

    addMealBullet(input) {
        const mealName = input.value.trim();
        if (!mealName) {
            this.showToast('Please enter a meal name', 'warning');
            return;
        }

        const day = input.dataset.day;
        const category = input.dataset.category;
        const container = input.closest('.meal-bullet-container');
        const bulletList = container.querySelector('.meal-bullet-list');

        // Check for duplicates
        const existingItems = bulletList.querySelectorAll('.meal-bullet-name');
        for (let item of existingItems) {
            if (item.textContent.trim().toLowerCase() === mealName.toLowerCase()) {
                this.showToast('This meal item already exists', 'warning');
                input.focus();
                return;
            }
        }

        // Create new bullet point
        const newBullet = document.createElement('li');
        newBullet.className = 'meal-bullet-item';
        newBullet.setAttribute('data-day', day);
        newBullet.setAttribute('data-category', category);
        newBullet.innerHTML = `
            <span class="meal-bullet-name">${this.escapeHtml(mealName)}</span>
            <button class="btn btn-icon btn-danger btn-sm remove-bullet-btn" onclick="mealManager.removeMealBullet(this)" title="Delete meal item">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add animation
        newBullet.style.opacity = '0';
        newBullet.style.transform = 'translateX(-20px)';
        bulletList.appendChild(newBullet);

        // Animate in
        setTimeout(() => {
            newBullet.style.transition = 'all 0.3s ease';
            newBullet.style.opacity = '1';
            newBullet.style.transform = 'translateX(0)';
        }, 10);

        // Clear input and focus
        input.value = '';
        input.focus();

        // Show success feedback
        this.showToast(`"${mealName}" added successfully!`, 'success');

        // Auto-save the changes
        this.autoSaveMeals();
    }

    removeMealBullet(button) {
        const bulletItem = button.closest('.meal-bullet-item');
        const mealName = bulletItem.querySelector('.meal-bullet-name').textContent;
        
        // Add removal animation
        bulletItem.style.transition = 'all 0.3s ease';
        bulletItem.style.opacity = '0';
        bulletItem.style.transform = 'translateX(-20px)';
        
        setTimeout(() => {
            bulletItem.remove();
            // Show feedback
            this.showToast(`"${mealName}" removed successfully!`, 'success');
            // Auto-save after removal
            this.autoSaveMeals();
        }, 300);
    }

    async autoSaveMeals() {
        if (!this.currentWeekMenu?.data) {
            return;
        }

        try {
            const updatedDailyMenus = this.collectInlineMealData();
            
            const response = await fetch(`/api/meals/weekly/${this.currentWeekMenu.data._id}/bulk-update`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ dailyMenus: updatedDailyMenus })
            });

            if (response.ok) {
                const result = await response.json();
                this.currentWeekMenu = result;
                // Show a subtle success indicator
                this.showToast('Meal saved!', 'success');
            } else {
                console.error('Failed to auto-save meals');
            }
        } catch (error) {
            console.error('Error auto-saving meals:', error);
        }
    }

    addMealItemAfter(button) {
        const currentItem = button.closest('.editable-meal-item');
        const container = currentItem.parentNode;
        const day = currentItem.querySelector('.meal-name-input').dataset.day;
        const category = currentItem.querySelector('.meal-name-input').dataset.category;
        
        // Create new meal item
        const newItem = document.createElement('div');
        newItem.className = 'editable-meal-item';
        newItem.innerHTML = `
            <div class="meal-item-header">
                <input type="text" class="meal-name-input" placeholder="Meal name" data-day="${day}" data-category="${category}" onkeypress="mealManager.handleEnterKey(event, this)">
                <div class="meal-item-actions">
                    <button class="btn btn-icon btn-success" onclick="mealManager.addMealItemAfter(this)" title="Add new meal item">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="btn btn-icon btn-danger" onclick="mealManager.removeMealItem(this)" title="Delete meal item">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        
        // Insert after current item
        container.insertBefore(newItem, currentItem.nextSibling);
        
        // Add animation class
        newItem.style.opacity = '0';
        newItem.style.transform = 'translateY(-10px)';
        
        // Focus on the new meal name input
        const newInput = newItem.querySelector('.meal-name-input');
        newInput.focus();
        
        // Animate in
        setTimeout(() => {
            newItem.style.transition = 'all 0.3s ease';
            newItem.style.opacity = '1';
            newItem.style.transform = 'translateY(0)';
        }, 10);
    }

    renderMealSummary(meals) {
        // Not used in the new matrix UI, keep for compatibility
        if (!meals) return '';
        return '';
    }

    hasAnyMeals(meals) {
        if (!meals) return false;
        return (meals.breakfast?.length > 0) || (meals.snacks?.length > 0) || (meals.lunch?.length > 0);
    }


    openWeekModal(isEdit = false) {
        const modal = document.getElementById('weekModal');
        const title = document.getElementById('weekModalTitle');
        const saveBtn = document.getElementById('saveWeekBtn');

        if (isEdit) {
            title.textContent = 'Edit Week Menu';
            saveBtn.textContent = 'Update Menu';
            // Populate form with current data
            if (this.currentWeekMenu?.data) {
                document.getElementById('weekTitle').value = this.currentWeekMenu.data.title;
                document.getElementById('weekStartDate').value = this.currentWeekMenu.data.weekStartDate.split('T')[0];
                document.getElementById('weekNotes').value = this.currentWeekMenu.data.notes || '';
            }
        } else {
            title.textContent = 'Create New Week Menu';
            saveBtn.textContent = 'Create Menu';
            this.setupDateDefaults();
        }

        modal.classList.add('active');
    }

    closeWeekModal() {
        document.getElementById('weekModal').classList.remove('active');
        document.getElementById('weekForm').reset();
    }

    async saveWeekMenu() {
        const form = document.getElementById('weekForm');
        const formData = new FormData(form);
        
        const menuData = {
            title: formData.get('title'),
            weekStartDate: formData.get('weekStartDate'),
            notes: formData.get('notes')
        };

        if (!menuData.title || !menuData.weekStartDate) {
            this.showToast('Please fill in all required fields', 'error');
            return;
        }

        this.showLoading(true);
        try {
            let url = '/api/meals/weekly';
            let method = 'POST';
            if (this.currentWeekMenu?.data && document.getElementById('weekModalTitle').textContent.includes('Edit')) {
                url = `/api/meals/weekly/${this.currentWeekMenu.data._id}`;
                method = 'PUT';
            }

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(menuData)
            });

            if (response.ok) {
                const result = await response.json();
                this.currentWeekMenu = result;
                this.renderWeekMenu();
                this.closeWeekModal();
                this.showToast(method === 'POST' ? 'Week menu created successfully!' : 'Week menu updated successfully!', 'success');
            } else {
                const error = await response.json();
                throw new Error(error.message || 'Failed to save week menu');
            }
        } catch (error) {
            console.error('Error saving week menu:', error);
            this.showToast(error.message || 'Failed to save week menu', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    openMealModal(day, dayName) {
        if (!this.currentWeekMenu?.data) {
            this.showToast('Please create a week menu first', 'warning');
            return;
        }

        this.currentEditingDay = day;
        const modal = document.getElementById('mealModal');
        const title = document.getElementById('mealModalTitle');
        
        title.textContent = `Edit Meals for ${dayName}`;
        
        // Find existing day menu
        const dayMenu = this.currentWeekMenu.data.dailyMenus?.find(dm => dm.day === day);
        
        // Populate meal categories
        this.populateMealCategory('breakfast', dayMenu?.meals?.breakfast || []);
        this.populateMealCategory('snacks', dayMenu?.meals?.snacks || []);
        this.populateMealCategory('lunch', dayMenu?.meals?.lunch || []);
        
        // Populate day notes
        document.getElementById('dayNotes').value = dayMenu?.notes || '';

        modal.classList.add('active');
    }

    closeMealModal() {
        document.getElementById('mealModal').classList.remove('active');
        this.currentEditingDay = null;
    }

    populateMealCategory(category, meals) {
        const container = document.getElementById(`${category}Items`);
        container.innerHTML = '';

        meals.forEach(meal => {
            const mealItem = this.createMealItemElement(meal);
            container.appendChild(mealItem);
        });

        // Add empty item if no meals exist
        if (meals.length === 0) {
            const emptyItem = this.createMealItemElement();
            container.appendChild(emptyItem);
        }
    }

    createMealItemElement(meal = {}) {
        const template = document.getElementById('mealItemTemplate');
        const mealItem = template.content.cloneNode(true);
        
        // Populate existing data
        if (meal.name) {
            mealItem.querySelector('.meal-name').value = meal.name;
        }

        return mealItem;
    }

    async saveDayMeals() {
        if (!this.currentEditingDay || !this.currentWeekMenu?.data) {
            this.showToast('Invalid state for saving meals', 'error');
            return;
        }

        const meals = {
            breakfast: this.collectMealsFromCategory('breakfast'),
            snacks: this.collectMealsFromCategory('snacks'),
            lunch: this.collectMealsFromCategory('lunch')
        };

        const notes = document.getElementById('dayNotes').value;

        this.showLoading(true);
        try {
            const response = await fetch(`/api/meals/weekly/${this.currentWeekMenu.data._id}/day/${this.currentEditingDay}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ meals, notes })
            });

            if (response.ok) {
                const result = await response.json();
                this.currentWeekMenu = result;
                this.renderWeekMenu();
                this.closeMealModal();
                this.showToast('Meals updated successfully!', 'success');
            } else {
                const error = await response.json();
                throw new Error(error.message || 'Failed to update meals');
            }
        } catch (error) {
            console.error('Error saving meals:', error);
            this.showToast(error.message || 'Failed to save meals', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    async clearDayMeals(day) {
        if (!this.currentWeekMenu?.data) return;
        this.showLoading(true);
        try {
            const response = await fetch(`/api/meals/weekly/${this.currentWeekMenu.data._id}/day/${day}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ meals: { breakfast: [], snacks: [], lunch: [] }, notes: '' })
            });
            if (response.ok) {
                const result = await response.json();
                this.currentWeekMenu = result;
                this.renderWeekMenu();
                this.showToast('Day cleared successfully', 'success');
            } else {
                const error = await response.json();
                throw new Error(error.message || 'Failed to clear day');
            }
        } catch (error) {
            console.error('Error clearing day:', error);
            this.showToast(error.message || 'Failed to clear day', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    collectMealsFromCategory(category) {
        const container = document.getElementById(`${category}Items`);
        const mealItems = container.querySelectorAll('.meal-item');
        const meals = [];

        mealItems.forEach(item => {
            const name = item.querySelector('.meal-name').value.trim();
            if (!name) return; // Skip empty items

            const meal = {
                name,
                description: '',
                category,
                ingredients: [],
                allergens: [],
                nutritionalInfo: {}
            };

            meals.push(meal);
        });

        return meals;
    }


    async deleteCurrentWeek() {
        if (!this.currentWeekMenu?.data) {
            this.showToast('No week to delete', 'warning');
            return;
        }
        if (!confirm('Delete this week menu? This cannot be undone.')) return;
        this.showLoading(true);
        try {
            const response = await fetch(`/api/meals/weekly/${this.currentWeekMenu.data._id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (response.ok) {
                this.currentWeekMenu = null;
                this.renderEmptyWeek();
                this.showToast('Week deleted', 'success');
            } else {
                const error = await response.json();
                throw new Error(error.message || 'Failed to delete week');
            }
        } catch (error) {
            console.error('Error deleting week:', error);
            this.showToast(error.message || 'Failed to delete week', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    // Utility methods
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    formatDateShort(date) {
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        });
    }

    isToday(dayIndex) {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const mondayBasedIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Convert Sunday=0 to Sunday=6
        return mondayBasedIndex === dayIndex;
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        if (show) {
            overlay.classList.add('active');
        } else {
            overlay.classList.remove('active');
        }
    }

    showToast(message, type = 'success') {
        // Try the main toast first
        const toast = document.getElementById('toast');
        if (toast) {
            const icon = toast.querySelector('.toast-icon');
            const messageEl = toast.querySelector('.toast-message');

            if (icon && messageEl) {
                toast.className = `toast ${type}`;
                messageEl.textContent = message;

                // Set appropriate icon
                const icons = {
                    success: 'fas fa-check-circle',
                    error: 'fas fa-exclamation-circle',
                    warning: 'fas fa-exclamation-triangle'
                };
                icon.className = icons[type] || icons.success;

                toast.classList.add('show');

                setTimeout(() => {
                    this.hideToast();
                }, 5000);
                return;
            }
        }

        // Fallback: Create a simple toast if the main one doesn't work
        this.createFallbackToast(message, type);
    }

    createFallbackToast(message, type = 'success') {
        // Remove any existing fallback toasts
        const existingFallback = document.querySelector('.fallback-toast');
        if (existingFallback) {
            existingFallback.remove();
        }

        // Create a simple toast element
        const fallbackToast = document.createElement('div');
        fallbackToast.className = `fallback-toast toast ${type}`;
        fallbackToast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            padding: 1rem 1.5rem;
            z-index: 10000;
            transform: translateX(400px);
            transition: transform 0.4s ease;
            border-left: 4px solid ${type === 'success' ? '#48bb78' : type === 'error' ? '#e53e3e' : '#ed8936'};
            max-width: 300px;
            word-wrap: break-word;
        `;

        const iconClass = type === 'success' ? 'fas fa-check-circle' : 
                         type === 'error' ? 'fas fa-exclamation-circle' : 
                         'fas fa-exclamation-triangle';
        const iconColor = type === 'success' ? '#48bb78' : 
                         type === 'error' ? '#e53e3e' : '#ed8936';

        fallbackToast.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <i class="${iconClass}" style="color: ${iconColor}; font-size: 1.25rem;"></i>
                <span style="font-weight: 500; color: #1a202c;">${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; color: #718096; cursor: pointer; padding: 0.25rem; border-radius: 4px; margin-left: auto;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        document.body.appendChild(fallbackToast);

        // Animate in
        setTimeout(() => {
            fallbackToast.style.transform = 'translateX(0)';
        }, 10);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (fallbackToast.parentElement) {
                fallbackToast.style.transform = 'translateX(400px)';
                setTimeout(() => {
                    if (fallbackToast.parentElement) {
                        fallbackToast.remove();
                    }
                }, 400);
            }
        }, 5000);
    }

    hideToast() {
        const toast = document.getElementById('toast');
        if (toast) {
            toast.classList.remove('show');
        }
    }
}

// Global functions for template usage
window.addMealItem = function(category) {
    const container = document.getElementById(`${category}Items`);
    const mealItem = mealManager.createMealItemElement();
    container.appendChild(mealItem);
};

window.removeMealItem = function(button) {
    const mealItem = button.closest('.meal-item');
    const container = mealItem.parentNode;
    mealItem.remove();
    
    // Ensure at least one empty item exists
    if (container.children.length === 0) {
        const emptyItem = mealManager.createMealItemElement();
        container.appendChild(emptyItem);
    }
};

window.addMealItemAfter = function(button) {
    mealManager.addMealItemAfter(button);
};

window.addMealBullet = function(input) {
    mealManager.addMealBullet(input);
};

window.removeMealBullet = function(button) {
    mealManager.removeMealBullet(button);
};

window.handleEnterKey = function(event, input) {
    mealManager.handleEnterKey(event, input);
};

// Initialize the meal management system
let mealManager;
document.addEventListener('DOMContentLoaded', () => {
    mealManager = new MealManagement();
});