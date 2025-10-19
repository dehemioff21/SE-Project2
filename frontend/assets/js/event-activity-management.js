// Event & Activity Management JavaScript

class EventActivityManager {
    constructor() {
        this.currentDate = new Date();
        this.selectedDate = null;
        this.events = this.loadEvents();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.generateCalendar();
        this.populateFormDefaults();
    }

    setupEventListeners() {
        // Form submission
        const form = document.getElementById('event-form');
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));

        // Cancel button
        const cancelBtn = document.querySelector('.btn-cancel');
        cancelBtn.addEventListener('click', () => this.resetForm());

        // Modal close
        const modal = document.getElementById('success-modal');
        const modalClose = document.querySelector('.modal-close');
        const btnOk = document.querySelector('.btn-ok');
        
        modalClose.addEventListener('click', () => this.closeModal());
        btnOk.addEventListener('click', () => this.closeModal());
        
        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // Month selector
        const monthSelector = document.querySelector('.month-selector');
        monthSelector.addEventListener('click', () => this.showMonthSelector());

        // Date input change
        const dateInput = document.getElementById('event-date');
        dateInput.addEventListener('change', (e) => this.handleDateChange(e));
    }

    generateCalendar() {
        const calendarDays = document.getElementById('calendar-days');
        const currentMonth = this.currentDate.getMonth();
        const currentYear = this.currentDate.getFullYear();
        
        // Update month display
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        document.getElementById('current-month').textContent = 
            `${monthNames[currentMonth]} ${currentYear}`;

        // Get first day of month and number of days
        const firstDay = new Date(currentYear, currentMonth, 1);
        const lastDay = new Date(currentYear, currentMonth + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        // Clear previous calendar
        calendarDays.innerHTML = '';

        // Add empty cells for days before the first day of the month
        for (let i = 0; i < startingDayOfWeek; i++) {
            const prevMonth = new Date(currentYear, currentMonth, -startingDayOfWeek + i + 1);
            const dayElement = this.createDayElement(prevMonth.getDate(), true, prevMonth);
            calendarDays.appendChild(dayElement);
        }

        // Add days of the current month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(currentYear, currentMonth, day);
            const dayElement = this.createDayElement(day, false, date);
            calendarDays.appendChild(dayElement);
        }

        // Add empty cells for days after the last day of the month
        const totalCells = calendarDays.children.length;
        const remainingCells = 42 - totalCells; // 6 weeks * 7 days
        for (let i = 1; i <= remainingCells; i++) {
            const nextMonth = new Date(currentYear, currentMonth + 1, i);
            const dayElement = this.createDayElement(i, true, nextMonth);
            calendarDays.appendChild(dayElement);
        }
    }

    createDayElement(day, isOtherMonth, date) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.textContent = day;

        if (isOtherMonth) {
            dayElement.classList.add('other-month');
        }

        // Check if it's today
        const today = new Date();
        if (date.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }

        // Check if there are events on this day
        const dayEvents = this.getEventsForDate(date);
        if (dayEvents.length > 0) {
            dayElement.classList.add('has-event');
            // Add color class based on event type
            const eventType = dayEvents[0].type;
            dayElement.classList.add(`event-${eventType}`);
        }

        // Add click event
        dayElement.addEventListener('click', () => this.selectDate(date, dayElement));

        return dayElement;
    }

    selectDate(date, element) {
        // Remove previous selection
        const previousSelected = document.querySelector('.calendar-day.selected');
        if (previousSelected) {
            previousSelected.classList.remove('selected');
        }

        // Add selection to clicked element
        element.classList.add('selected');
        this.selectedDate = date;

        // Update form date input
        const dateInput = document.getElementById('event-date');
        dateInput.value = this.formatDateForInput(date);
    }

    formatDateForInput(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    handleDateChange(e) {
        const selectedDate = new Date(e.target.value);
        this.selectedDate = selectedDate;
        
        // Update calendar selection
        const calendarDays = document.querySelectorAll('.calendar-day');
        calendarDays.forEach(day => {
            day.classList.remove('selected');
            const dayNumber = parseInt(day.textContent);
            const dayDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), dayNumber);
            
            if (dayDate.toDateString() === selectedDate.toDateString()) {
                day.classList.add('selected');
            }
        });
    }

    handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        
        // Validate required fields
        if (!this.validateForm(formData)) {
            return;
        }

        // Show loading state
        this.showLoadingState();

        // Create event object
        const event = {
            id: Date.now().toString(),
            type: formData.get('eventType'),
            name: formData.get('activityName'),
            description: formData.get('description'),
            date: formData.get('eventDate'),
            time: formData.get('eventTime'),
            duration: formData.get('duration'),
            additionalInfo: formData.get('additionalInfo'),
            createdAt: new Date().toISOString()
        };

        // Simulate API call
        setTimeout(() => {
            this.saveEvent(event);
            this.hideLoadingState();
            this.showSuccessModal();
            this.resetForm();
            this.generateCalendar(); // Refresh calendar to show new event
        }, 1000);
    }

    validateForm(formData) {
        const requiredFields = ['eventType', 'activityName', 'eventDate', 'eventTime'];
        
        for (const field of requiredFields) {
            if (!formData.get(field)) {
                this.showError(`Please fill in the ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
                return false;
            }
        }

        return true;
    }

    showError(message) {
        // Create error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-notification';
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #dc3545;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(220, 53, 69, 0.3);
            z-index: 1001;
            animation: slideInRight 0.3s ease;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        // Remove after 3 seconds
        setTimeout(() => {
            errorDiv.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(errorDiv);
            }, 300);
        }, 3000);
    }

    showLoadingState() {
        const form = document.getElementById('event-form');
        const saveBtn = document.querySelector('.btn-save');
        
        form.classList.add('form-submitting');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
    }

    hideLoadingState() {
        const form = document.getElementById('event-form');
        const saveBtn = document.querySelector('.btn-save');
        
        form.classList.remove('form-submitting');
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save';
    }

    showSuccessModal() {
        const modal = document.getElementById('success-modal');
        modal.classList.add('show');
    }

    closeModal() {
        const modal = document.getElementById('success-modal');
        modal.classList.remove('show');
    }

    resetForm() {
        const form = document.getElementById('event-form');
        form.reset();
        this.selectedDate = null;
        
        // Remove calendar selection
        const selectedDay = document.querySelector('.calendar-day.selected');
        if (selectedDay) {
            selectedDay.classList.remove('selected');
        }
    }

    populateFormDefaults() {
        // Set default date to today
        const dateInput = document.getElementById('event-date');
        dateInput.value = this.formatDateForInput(new Date());
        
        // Set default time to current time + 1 hour
        const timeInput = document.getElementById('event-time');
        const now = new Date();
        now.setHours(now.getHours() + 1);
        timeInput.value = now.toTimeString().slice(0, 5);
    }

    showMonthSelector() {
        // Simple month navigation for now
        const currentMonth = this.currentDate.getMonth();
        const currentYear = this.currentDate.getFullYear();
        
        // Create month picker (simplified version)
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        const monthPicker = document.createElement('div');
        monthPicker.className = 'month-picker';
        monthPicker.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #dee2e6;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            z-index: 100;
            max-height: 200px;
            overflow-y: auto;
        `;
        
        months.forEach((month, index) => {
            const monthOption = document.createElement('div');
            monthOption.textContent = month;
            monthOption.style.cssText = `
                padding: 0.75rem 1rem;
                cursor: pointer;
                transition: background 0.2s;
                border-bottom: 1px solid #f0f0f0;
            `;
            
            if (index === currentMonth) {
                monthOption.style.background = '#FF971F';
                monthOption.style.color = 'white';
            }
            
            monthOption.addEventListener('click', () => {
                this.currentDate.setMonth(index);
                this.generateCalendar();
                document.body.removeChild(monthPicker);
            });
            
            monthOption.addEventListener('mouseenter', () => {
                if (index !== currentMonth) {
                    monthOption.style.background = '#f8f9fa';
                }
            });
            
            monthOption.addEventListener('mouseleave', () => {
                if (index !== currentMonth) {
                    monthOption.style.background = 'white';
                }
            });
            
            monthPicker.appendChild(monthOption);
        });
        
        const monthSelector = document.querySelector('.month-selector');
        monthSelector.style.position = 'relative';
        monthSelector.appendChild(monthPicker);
        
        // Close picker when clicking outside
        setTimeout(() => {
            document.addEventListener('click', (e) => {
                if (!monthSelector.contains(e.target)) {
                    if (monthPicker.parentNode) {
                        monthPicker.parentNode.removeChild(monthPicker);
                    }
                }
            });
        }, 100);
    }

    saveEvent(event) {
        this.events.push(event);
        this.saveEvents();
    }

    getEventsForDate(date) {
        const dateString = this.formatDateForInput(date);
        return this.events.filter(event => event.date === dateString);
    }

    loadEvents() {
        const saved = localStorage.getItem('bubbly-events');
        return saved ? JSON.parse(saved) : [];
    }

    saveEvents() {
        localStorage.setItem('bubbly-events', JSON.stringify(this.events));
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new EventActivityManager();
});

// Add some sample events for demonstration
document.addEventListener('DOMContentLoaded', () => {
    const sampleEvents = [
        {
            id: '1',
            type: 'academic',
            name: 'Math Competition',
            description: 'Annual math competition for all grades',
            date: '2024-03-08',
            time: '09:00',
            duration: '3 hours',
            additionalInfo: 'Bring calculators',
            createdAt: new Date().toISOString()
        },
        {
            id: '2',
            type: 'sports',
            name: 'Sports Day',
            description: 'Annual sports day with various activities',
            date: '2024-03-20',
            time: '08:00',
            duration: '6 hours',
            additionalInfo: 'Wear sports uniform',
            createdAt: new Date().toISOString()
        },
        {
            id: '3',
            type: 'cultural',
            name: 'Cultural Festival',
            description: 'Cultural performances and exhibitions',
            date: '2024-03-23',
            time: '14:00',
            duration: '4 hours',
            additionalInfo: 'Traditional costumes welcome',
            createdAt: new Date().toISOString()
        }
    ];

    // Only add sample events if no events exist
    const existingEvents = localStorage.getItem('bubbly-events');
    if (!existingEvents) {
        localStorage.setItem('bubbly-events', JSON.stringify(sampleEvents));
    }
});
