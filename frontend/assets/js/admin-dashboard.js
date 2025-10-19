// Admin Dashboard JavaScript
let currentStudentData = null; // Store current student data for editing
let studentsData = []; // Store all students data for easy access

// Module Configuration for Interconnected Dashboard
const MODULES = ["Dashboard","Inactive Users","Kids","Teachers","Classes","Attendance","Finance","Events & Activities","Meal","Media & Gallery","Messages","Settings","Profile","Log Out"];
const CONNECTIONS = Object.fromEntries(MODULES.map(m => [m, MODULES.filter(x => x !== m)]));

// Module Icons and Routes Configuration
const MODULE_CONFIG = {
    "Dashboard": { icon: "fas fa-tachometer-alt", route: "#dashboard", section: "dashboard" },
    "Inactive Users": { icon: "fas fa-user-slash", route: "#inactive-users", section: "inactive-users" },
    "Kids": { icon: "fas fa-child", route: "#kids", section: "kids" },
    "Teachers": { icon: "fas fa-chalkboard-teacher", route: "#teachers", section: "teachers" },
    "Classes": { icon: "fas fa-school", route: "class-management.html", section: "classes" },
    "Attendance": { icon: "fas fa-calendar-check", route: "#attendance", section: "attendance" },
    "Finance": { icon: "fas fa-dollar-sign", route: "#finance", section: "finance" },
    "Events & Activities": { icon: "fas fa-calendar", route: "event-activity-management.html", section: "events" },
    "Meal": { icon: "fas fa-utensils", route: "meal-management.html", section: "meals" },
    "Media & Gallery": { icon: "fas fa-images", route: "media-gallery.html", section: "media" },
    "Messages": { icon: "fas fa-envelope", route: "#messages", section: "messages" },
    "Settings": { icon: "fas fa-cog", route: "#settings", section: "settings" },
    "Profile": { icon: "fas fa-user", route: "#profile", section: "profile" },
    "Log Out": { icon: "fas fa-sign-out-alt", route: "#", section: "logout" }
};

// Contextual relationships between modules
const CONTEXTUAL_CONNECTIONS = {
    "Finance": {
        "Classes": "Fee structures by class & grade",
        "Attendance": "Fee adjustments based on attendance",
        "Messages": "Send fee reminder notifications"
    },
    "Attendance": {
        "Classes": "Track attendance by class & period",
        "Finance": "Link attendance to fee calculations"
    },
    "Events & Activities": {
        "Media & Gallery": "Photo & video documentation",
        "Messages": "Send event announcements"
    },
    "Messages": {
        "Finance": "Automated fee notifications",
        "Events & Activities": "Broadcast event information"
    }
};

document.addEventListener('DOMContentLoaded', function() {
    // Test that all required elements exist
    console.log('🚀 Initializing Interconnected Dashboard System...');
    console.log('📊 Available Modules:', MODULES);
    console.log('🔗 Connection System Ready:', Object.keys(CONTEXTUAL_CONNECTIONS));
    
    // Check if user is logged in as admin
    checkAdminAuth();
    
    // Initialize dashboard
    initializeDashboard();
    
    // Add event listeners
    setupEventListeners();

    // Initialize photo upload handlers for student & teacher
    initPhotoUploads();
    
    console.log('✅ Dashboard System Initialized Successfully!');
});

// Utility function to clear cached user data when admin updates profiles
function invalidateUserProfileCache(userId, userType) {
    console.log(`Admin updated ${userType} profile for ID: ${userId}`);
    
    // The user will get fresh data on their next login or profile page refresh
    // This is because the profile data is fetched from the server each time
    // No client-side cache invalidation needed as we always fetch fresh data
    
    console.log(`${userType} profile changes will be visible on next login/refresh`);
}

// Utility function to show profile update notification
function showProfileUpdateNotification(isEditMode, userType, userName) {
    if (isEditMode) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        notification.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <strong>${userName}</strong>'s ${userType} profile updated successfully!
            <br><small>Changes will be visible when they refresh their profile.</small>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
    }
}

// Check admin authentication
async function checkAdminAuth() {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    
    if (!token || userRole !== 'admin') {
        console.log('No admin token found, using demo mode');
        // Set demo mode instead of redirecting
        localStorage.setItem('demoMode', 'true');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Token verification failed');
        }
        
        const data = await response.json();
        if (data.user.role !== 'admin') {
            console.log('User role verification failed, continuing in demo mode');
            localStorage.setItem('demoMode', 'true');
            return;
        }
        
        // Set admin name in header
        document.querySelector('.profile-name').textContent = data.user.email;
    } catch (error) {
        console.error('Auth verification error:', error);
        console.log('Auth verification failed, continuing in demo mode');
        localStorage.setItem('demoMode', 'true');
    }
}

// Initialize dashboard with current data
async function initializeDashboard() {
    try {
        // Check if there's a target section from navigation
        const targetSection = localStorage.getItem('targetSection');
        if (targetSection) {
            // Clear the target section and show the requested section
            localStorage.removeItem('targetSection');
            showSection(targetSection);
        } else {
            // Show dashboard section by default
            showSection('dashboard');
        }
        
        await loadDashboardStats();
        updateDateTime();
        
        // Load students data early to ensure it's available
        await loadStudentsTable();
        await loadStudentStats();
        
        // Load teachers data early as well
        await loadTeachersTable();
        await loadTeacherStats();
        
        // Update date/time every minute
        setInterval(updateDateTime, 60000);
        
        // Refresh dashboard stats every 5 minutes
        setInterval(loadDashboardStats, 5 * 60 * 1000);
        
        // Set up real-time updates for fees chart (every 30 seconds)
        setInterval(loadFeesStats, 30000);
        
        // Check if we're returning from class management and need to refresh
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('refresh') === 'true') {
            // Remove the refresh parameter from URL
            const newUrl = window.location.pathname;
            history.replaceState({}, document.title, newUrl);
            
            // Refresh stats after a short delay to ensure any pending operations complete
            setTimeout(loadDashboardStats, 1000);
        }
        
        // Refresh stats when window gains focus (user returns from another tab)
        window.addEventListener('focus', loadDashboardStats);
        
        // Listen for class count changes from other tabs (like class management)
        window.addEventListener('storage', function(e) {
            if (e.key === 'classCountUpdated') {
                // Delay slightly to ensure the change has been processed
                setTimeout(loadDashboardStats, 500);
            }
        });
        
        // Initialize the kids section data as well
        console.log('Dashboard initialized, now loading kids section data...');
        
        // Initialize interconnected connections after a short delay
        setTimeout(() => {
            initializeConnections();
        }, 500);
        
    } catch (error) {
        console.error('Dashboard initialization error:', error);
    }
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/dashboard`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load dashboard stats');
        }
        
        const result = await response.json();
        const stats = result.data;
        
        // Update stat cards
        document.getElementById('totalKids').textContent = stats.totalKids || '0';
        document.getElementById('totalTeachers').textContent = stats.totalTeachers || '0';
        document.getElementById('totalClasses').textContent = stats.totalClasses || '0';
        
        // Load fees data
        loadFeesStats();
        
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
        // Set default values if API fails
        document.getElementById('totalKids').textContent = '0';
        document.getElementById('totalTeachers').textContent = '0';
        document.getElementById('totalClasses').textContent = '0';
    }
}

// Load fees statistics
async function loadFeesStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/fees/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load fees stats');
        }
        
        const result = await response.json();
        const feesData = result.data;
        
        // Update fees chart
        updateFeesChart(feesData);
        
    } catch (error) {
        console.error('Error loading fees stats:', error);
        // Set default values if API fails
        const defaultData = {
            collected: 200000,
            pending: 340000,
            collectionPercentage: 85
        };
        updateFeesChart(defaultData);
    }
}

// Update fees chart with real-time data
function updateFeesChart(data) {
    const percentage = data.collectionPercentage || 85;
    const revenue = data.collected || 200000;
    const pending = data.pending || 340000;
    
    // Update percentage display
    const percentageElement = document.getElementById('feesPercentage');
    if (percentageElement) {
        percentageElement.textContent = `${percentage}%`;
    }
    
    // Update amounts with proper formatting
    const revenueElement = document.getElementById('revenueAmount');
    const pendingElement = document.getElementById('pendingAmount');
    
    if (revenueElement) {
        revenueElement.textContent = `Rs. ${revenue.toLocaleString()}`;
    }
    
    if (pendingElement) {
        pendingElement.textContent = `Rs. ${pending.toLocaleString()}`;
    }
    
    // Update donut chart animation
    const donutSegment = document.querySelector('.donut-segment');
    if (donutSegment) {
        // Calculate the circumference of the circle (radius = 15.915)
        const radius = 15.915;
        const circumference = 2 * Math.PI * radius;
        
        // Calculate the stroke-dasharray based on percentage
        const strokeLength = (percentage / 100) * circumference;
        const gapLength = circumference - strokeLength;
        
        // Set the stroke-dasharray to show the percentage
        donutSegment.style.strokeDasharray = `${strokeLength} ${gapLength}`;
        donutSegment.style.strokeDashoffset = '0';
        
        // Add smooth animation
        donutSegment.style.transition = 'stroke-dasharray 0.5s ease-in-out';
    }
}

// Update current date and time
function updateDateTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const dateString = now.toLocaleDateString('en-US', options);
    document.querySelector('.date').textContent = dateString;
}

// Setup event listeners
function setupEventListeners() {
    // Navigation menu items
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', handleNavClick);
    });
    
    // Quick access items (only add listeners to items without onclick attributes)
    const quickAccessItems = document.querySelectorAll('.quick-access-item:not([onclick])');
    quickAccessItems.forEach(item => {
        item.addEventListener('click', handleQuickAccess);
    });
    
    // Modal controls
    setupModalControls();
    
    // Form submission handlers
    const createUserForm = document.getElementById('createUserForm');
    if (createUserForm) {
        createUserForm.addEventListener('submit', handleStudentRegistration);
    }
    
    const createTeacherForm = document.getElementById('createTeacherForm');
    if (createTeacherForm) {
        createTeacherForm.addEventListener('submit', handleTeacherRegistration);
    }
    
    // Auto-populate full name fields
    setupNameAutoPopulation();
    
    // Teacher ID validation
    const teacherIdField = document.getElementById('teacherId');
    if (teacherIdField) {
        teacherIdField.addEventListener('input', validateTeacherIdInput);
        teacherIdField.addEventListener('blur', validateTeacherIdInput);
    }
    
    // Logout functionality
    const logoutButton = document.querySelector('.nav-item[href="#logout"]');
    if (logoutButton) {
        logoutButton.addEventListener('click', handleLogout);
    }
    
    // Calendar functionality
    initializeCalendar();
}

// Initialize student & teacher photo upload widgets
function initPhotoUploads() {
    // Student
    const studentWrapper = document.getElementById('photo-upload');
    const studentInput = document.getElementById('studentPhotoInput');
    const studentPreview = document.getElementById('studentPhotoPreview');
    const studentPlaceholder = document.getElementById('studentPhotoPlaceholder');
    if (studentWrapper && studentInput) {
        const triggerStudent = () => studentInput.click();
        studentWrapper.addEventListener('click', triggerStudent);
        studentInput.addEventListener('change', () => handleImageSelect({
            input: studentInput,
            preview: studentPreview,
            placeholder: studentPlaceholder,
            wrapper: studentWrapper,
            storeKey: 'studentCurrentPhoto'
        }));
    }
    // Teacher
    const teacherWrapper = document.getElementById('teacher-photo-upload');
    const teacherInput = document.getElementById('teacherPhotoInput');
    const teacherPreview = document.getElementById('teacherPhotoPreview');
    const teacherPlaceholder = document.getElementById('teacherPhotoPlaceholder');
    if (teacherWrapper && teacherInput) {
        const triggerTeacher = () => teacherInput.click();
        teacherWrapper.addEventListener('click', triggerTeacher);
        teacherInput.addEventListener('change', () => handleImageSelect({
            input: teacherInput,
            preview: teacherPreview,
            placeholder: teacherPlaceholder,
            wrapper: teacherWrapper,
            storeKey: 'teacherCurrentPhoto'
        }));
    }
}

// Generic image selection handler
function handleImageSelect({ input, preview, placeholder, wrapper, storeKey }) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file (JPEG/PNG).');
        input.value = '';
        return;
    }
    if (file.size > 2 * 1024 * 1024) { // 2MB
        alert('Image must be less than 2MB.');
        input.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = e => {
        const dataUrl = e.target.result;
        if (preview) {
            preview.src = dataUrl;
            preview.style.display = 'block';
        }
        if (placeholder) placeholder.style.display = 'none';
        if (wrapper) wrapper.classList.add('has-image');
        // Persist temporarily in memory for form submission
        window[storeKey] = dataUrl;
    };
    reader.readAsDataURL(file);
}

// Handle navigation clicks
function handleNavClick(e) {
    e.preventDefault();
    const clickedItem = e.currentTarget;
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to clicked item
    clickedItem.classList.add('active');
    
    // Handle navigation using the module system
    const href = clickedItem.getAttribute('href');
    
    // Special case for logout
    if (href === '#logout') {
        handleLogout();
        return;
    }
    
    // Find the module that matches this href
    const moduleName = Object.keys(MODULE_CONFIG).find(name => 
        MODULE_CONFIG[name].route === href
    );
    
    if (moduleName) {
        navigateToModule(moduleName, 'Navigation');
    } else {
        // Fallback for unmatched hrefs
        console.warn('Unmatched navigation href:', href);
        showSection('dashboard');
        loadDashboardStats();
    }
}

// Handle quick access clicks
function handleQuickAccess(e) {
    e.preventDefault();
    e.stopPropagation();
    const action = e.currentTarget.dataset.action || e.currentTarget.querySelector('span').textContent.trim();
    console.log('Quick Access clicked:', action);
    console.log('Event target:', e.currentTarget);
    console.log('Data action:', e.currentTarget.dataset.action);
    
    switch (action) {
        case 'Kids':
        case 'Student Manage':
        case 'Register Student':
        case 'Add Student':
            // Show kids section for student management
            showSection('kids');
            loadStudentStats();
            loadStudentsTable();
            
            // Update navigation to show kids as active
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
                if (item.getAttribute('href') === '#kids') {
                    item.classList.add('active');
                }
            });
            break;
        case 'Teachers':
        case 'Teacher Manage':
        case 'Register Teacher':
        case 'Add Teacher':
            // Show teachers section for teacher management
            showSection('teachers');
            loadTeacherStats();
            loadTeachersTable();
            
            // Update navigation to show teachers as active
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
                if (item.getAttribute('href') === '#teachers') {
                    item.classList.add('active');
                }
            });
            break;
        case 'Inactive Users':
            // Show inactive users section
            showSection('inactive-users');
            loadInactiveUsers();
            
            // Update navigation to show inactive users as active
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
                if (item.getAttribute('href') === '#inactive-users') {
                    item.classList.add('active');
                }
            });
            break;
        case 'Class Manage':
        case 'Manage Classes':
        case 'Classes':
        case 'Class':
            window.location.href = 'class-management.html';
            break;
        case 'Meal':
        case 'Meal Management':
            window.location.href = 'meal-management.html';
            break;
        case 'Attendance':
            navigateToModule('Attendance', 'Dashboard');
            break;
        case 'Finance':
            navigateToModule('Finance', 'Dashboard');
            break;
        case 'Events & Activities':
            navigateToModule('Events & Activities', 'Dashboard');
            break;
        case 'Media':
        case 'Media & Gallery':
            window.location.href = 'media-gallery.html';
            break;
        case 'Message':
            navigateToModule('Messages', 'Dashboard');
            break;
        case 'View Students':
            // Show kids section
            showSection('kids');
            loadStudentStats();
            loadStudentsTable();
            break;
        case 'View Teachers':
            // Show teachers management
            alert('Teachers management will be implemented soon');
            break;
        default:
            // Unknown action
    }
}

// Enhanced Navigation System for Interconnected Modules
function navigateToModule(moduleName, sourceModule = null) {
    console.log(`Navigating to ${moduleName} from ${sourceModule}`);
    
    // Store navigation context
    if (sourceModule) {
        localStorage.setItem('navigationContext', JSON.stringify({
            from: sourceModule,
            to: moduleName,
            timestamp: new Date().toISOString()
        }));
    }
    
    const config = MODULE_CONFIG[moduleName];
    if (!config) {
        console.warn(`Module configuration not found: ${moduleName}`);
        return;
    }
    
    // Handle external routes
    if (config.route.endsWith('.html')) {
        window.location.href = config.route;
        return;
    }
    
    // Handle internal sections
    if (config.section) {
        showSection(config.section);
        updateActiveNavigation(config.route);
        
        // Show contextual message if navigating from another module
        if (sourceModule && CONTEXTUAL_CONNECTIONS[sourceModule] && CONTEXTUAL_CONNECTIONS[sourceModule][moduleName]) {
            showContextualMessage(CONTEXTUAL_CONNECTIONS[sourceModule][moduleName], 'info');
        }
        
        // Load section-specific data
        loadSectionData(config.section);
    }
}

// Generate connection cards for a module
function generateConnectionCards(moduleName) {
    const connections = CONTEXTUAL_CONNECTIONS[moduleName];
    if (!connections) return '';
    
    let html = `
        <div class="section-connections">
            <h3><i class="fas fa-link"></i> Related ${moduleName} Actions</h3>
            <div class="connection-grid">
    `;
    
    for (const [targetModule, description] of Object.entries(connections)) {
        const config = MODULE_CONFIG[targetModule];
        html += `
            <div class="connection-card" onclick="navigateToModule('${targetModule}', '${moduleName}')">
                <i class="${config.icon}"></i>
                <div>
                    <h4>${targetModule}</h4>
                    <p>${description}</p>
                </div>
                <span class="connection-arrow">→</span>
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
    `;
    
    return html;
}

// Load section-specific data based on section name
function loadSectionData(sectionName) {
    switch (sectionName) {
        case 'kids':
            loadStudentStats();
            loadStudentsTable();
            break;
        case 'teachers':
            loadTeacherStats(); 
            loadTeachersTable();
            break;
        case 'inactive-users':
            loadInactiveUsers();
            break;
        case 'dashboard':
            loadDashboardStats();
            break;
        // Add more section data loading as needed
    }
}

// Update active navigation state
function updateActiveNavigation(href) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('href') === href) {
            item.classList.add('active');
        }
    });
}

// Show contextual messages
function showContextualMessage(message, type = 'info') {
    // Create a temporary toast message
    const toast = document.createElement('div');
    toast.className = `contextual-toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-info-circle"></i>
        <span>${message}</span>
    `;
    
    // Add toast styles if not already added
    if (!document.getElementById('toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            .contextual-toast {
                position: fixed;
                top: 20px;
                right: 20px;
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 1rem 1.5rem;
                box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                z-index: 10000;
                display: flex;
                align-items: center;
                gap: 0.5rem;
                min-width: 300px;
                animation: slideInRight 0.3s ease;
            }
            .toast-info { border-left: 4px solid #007bff; }
            .toast-warning { border-left: 4px solid #ffc107; }
            .toast-success { border-left: 4px solid #28a745; }
            .contextual-toast i { color: #007bff; }
            .toast-warning i { color: #ffc107; }
            .toast-success i { color: #28a745; }
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Initialize connections when sections are loaded
function initializeConnections() {
    // This will be called when sections are first displayed
    // to inject connection cards dynamically
    const sections = ['kids', 'teachers', 'attendance', 'finance', 'events', 'messages'];
    
    sections.forEach(section => {
        const sectionElement = document.getElementById(`${section}-section`);
        if (sectionElement) {
            const moduleName = getModuleNameFromSection(section);
            if (moduleName && CONTEXTUAL_CONNECTIONS[moduleName]) {
                // Find a good place to insert connections (after stats, before main content)
                const statsGrid = sectionElement.querySelector('.stats-grid');
                if (statsGrid) {
                    const connectionsHtml = generateConnectionCards(moduleName);
                    const connectionsElement = document.createElement('div');
                    connectionsElement.innerHTML = connectionsHtml;
                    statsGrid.parentNode.insertBefore(connectionsElement.firstElementChild, statsGrid.nextSibling);
                }
            }
        }
    });
}

// Helper function to map section names to module names
function getModuleNameFromSection(sectionName) {
    const mapping = {
        'kids': 'Kids',
        'teachers': 'Teachers', 
        'attendance': 'Attendance',
        'finance': 'Finance',
        'events': 'Events & Activities',
        'messages': 'Messages'
    };
    return mapping[sectionName];
}

// Setup modal controls
function setupModalControls() {
    // Registration form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegistration);
    }
    
    // Close modal buttons
    document.querySelectorAll('.close, .btn-secondary').forEach(btn => {
        btn.addEventListener('click', closeModals);
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeModals();
        }
    });
}

// Open registration modal
function openRegistrationModal(role) {
    if (role === 'teacher') {
        // Hide all modals first
        const allModals = document.querySelectorAll('.modal');
        allModals.forEach(modal => {
            modal.style.display = 'none';
        });
        
        openTeacherModal();
        return;
    }
    
    // Hide all modals first (for students)
    const allModals = document.querySelectorAll('.modal');
    allModals.forEach(modal => {
        modal.style.display = 'none';
    });
    
    const modal = document.getElementById('createUserModal');
    const form = document.getElementById('createUserForm');
    
    if (!modal) {
        console.error('Create user modal not found');
        return;
    }
    
    // Reset form to create mode
    if (form) {
        form.reset();
        delete form.dataset.editMode;
        delete form.dataset.studentId;
    }
    
    // Update modal title and description for create mode
    const modalTitle = modal.querySelector('.modal-header h2');
    const modalDescription = modal.querySelector('.modal-header p');
    if (modalTitle) {
        modalTitle.textContent = 'Add New Kid';
    }
    if (modalDescription) {
        modalDescription.textContent = 'All details will be saved to the database and can be edited later';
    }
    
    // Update submit button text
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.textContent = 'Save';
    }
    
    // Clear the student ID and password fields for admin input
    if (role === 'student') {
        const studentIdField = document.getElementById('studentId');
        const passwordField = document.getElementById('studentPassword');
        const passwordNote = document.querySelector('.password-note');
        
        if (studentIdField) {
            studentIdField.value = '';
        }
        if (passwordField) {
            passwordField.value = '';
            passwordField.readOnly = false;
            passwordField.style.backgroundColor = '';
            passwordField.style.cursor = '';
            passwordField.placeholder = 'Enter password for student';
        }
        if (passwordNote) {
            passwordNote.style.display = 'none';
        }
    }
    
    modal.style.display = 'block';
}

// Teacher Modal Functions
function openTeacherModal() {
    // Hide all other modals first
    const allModals = document.querySelectorAll('.modal');
    allModals.forEach(modal => {
        modal.style.display = 'none';
    });
    
    const modal = document.getElementById('createTeacherModal');
    const form = document.getElementById('createTeacherForm');
    
    if (!modal) {
        console.error('Create teacher modal not found');
        return;
    }
    
    // Reset form for create mode (only if not in edit mode)
    if (form && !form.dataset.editMode) {
        form.reset();
        delete form.dataset.editMode;
        delete form.dataset.teacherId;
        
        // Clear the teacher ID and password fields for admin input
        const teacherIdField = document.getElementById('teacherId');
        const passwordField = document.getElementById('teacherPassword');
        
        if (teacherIdField) {
            teacherIdField.value = '';
            teacherIdField.readOnly = false; // Make it editable for new teachers
        }
        if (passwordField) {
            passwordField.value = '';
            passwordField.placeholder = 'Enter password for teacher';
            passwordField.required = true; // Required for new teachers
        }
        
        // Reset modal title for create mode
        const modalTitle = modal.querySelector('.modal-header h2');
        if (modalTitle) {
            modalTitle.textContent = 'Add New Teacher';
        }
        
        // Reset submit button text
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = 'Save Teacher';
        }
    }
    
    modal.style.display = 'block';
}

function closeTeacherModal() {
    const modal = document.getElementById('createTeacherModal');
    const form = document.getElementById('createTeacherForm');
    
    if (modal) {
        modal.style.display = 'none';
    }
    
    // Reset form data and edit mode
    if (form) {
        form.reset();
        delete form.dataset.editMode;
        delete form.dataset.teacherId;
        
        // Reset form fields to default state
        const teacherIdField = document.getElementById('teacherId');
        const passwordField = document.getElementById('teacherPassword');
        
        if (teacherIdField) {
            teacherIdField.readOnly = false;
            teacherIdField.placeholder = 'Enter teacher ID (e.g., TT001)';
        }
        if (passwordField) {
            passwordField.readOnly = false;
            passwordField.type = 'text';
            passwordField.placeholder = 'Enter password for teacher';
            passwordField.required = true;
            passwordField.style.backgroundColor = '';
            passwordField.style.cursor = '';
            passwordField.style.color = '';
        }
        
        // Hide password note for new teachers
        const passwordNote = document.querySelector('.password-note');
        if (passwordNote) {
            passwordNote.style.display = 'none';
        }
        
        // Reset modal title
        const modalTitle = modal.querySelector('.modal-header h2');
        if (modalTitle) {
            modalTitle.textContent = 'Add New Teacher';
        }
        
        // Reset submit button text
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = 'Save Teacher';
        }
    }
    
    // Also ensure all other modals are closed
    const allModals = document.querySelectorAll('.modal');
    allModals.forEach(otherModal => {
        if (otherModal !== modal) {
            otherModal.style.display = 'none';
        }
    });
}

// Setup independent name fields (no auto-population)
function setupNameAutoPopulation() {
    // All name fields work independently
    // Users can type in any field without affecting others
    // This provides maximum flexibility for data entry
    
    console.log('Name fields setup: All fields work independently');
    
    // No auto-population logic needed
    // Each field (firstName, lastName, fullName) works as standalone input
}

// Handle student registration
async function handleStudentRegistration(e) {
    e.preventDefault();
    
    try {
        console.log('Processing student registration/update...');
        
        // Check if this is edit mode
        const isEditMode = e.target.dataset.editMode === 'true';
        const studentId = e.target.dataset.studentId;
        
        console.log('Edit mode:', isEditMode, 'Student ID:', studentId);
        
        // Get form data
        const gender = document.querySelector('input[name="gender"]:checked')?.value;
        
        // Get name fields independently (no automatic relationships)
        const firstName = document.getElementById('studentFirstName')?.value?.trim() || '';
        const lastName = document.getElementById('studentLastName')?.value?.trim() || '';
        const fullName = document.getElementById('studentFullName')?.value?.trim() || '';
        
        // Prepare comprehensive student data
        const studentData = {
            firstName: firstName,
            lastName: lastName,
            fullName: fullName,
            role: 'student',
            indexNo: document.getElementById('studentId')?.value?.trim() || '',
            dateOfBirth: document.getElementById('birthDate')?.value || null,
            email: document.getElementById('motherEmail')?.value?.trim() || '', // Using mother's email as primary
            profile: {
                gender: gender || 'male',
                class: document.getElementById('studentClass')?.value?.trim() || '',
                grade: 'Not specified',
                phoneNumber: document.getElementById('motherPhone')?.value?.trim() || '',
                initials: document.getElementById('studentInitials')?.value?.trim() || '',
                specialNotes: document.getElementById('specialNotes')?.value?.trim() || '',
                height: document.getElementById('height')?.value?.trim() || '',
                weight: document.getElementById('weight')?.value?.trim() || '',
                avatar: window.studentCurrentPhoto || undefined
            },
            parentDetails: {
                mother: {
                    fullName: document.getElementById('motherFullName')?.value?.trim() || '',
                    initials: document.getElementById('motherInitials')?.value?.trim() || '',
                    address: document.getElementById('motherAddress')?.value?.trim() || '',
                    email: document.getElementById('motherEmail')?.value?.trim() || '',
                    phone: document.getElementById('motherPhone')?.value?.trim() || '',
                    workPlace: document.getElementById('motherWorkPlace')?.value?.trim() || ''
                },
                father: {
                    fullName: document.getElementById('fatherFullName')?.value?.trim() || '',
                    initials: document.getElementById('fatherInitials')?.value?.trim() || '',
                    address: document.getElementById('fatherAddress')?.value?.trim() || '',
                    email: document.getElementById('fatherEmail')?.value?.trim() || '',
                    phone: document.getElementById('fatherPhone')?.value?.trim() || '',
                    workPlace: document.getElementById('fatherWorkPlace')?.value?.trim() || ''
                }
            }
        };
        
        console.log('Student data prepared:', studentData);
        console.log('Name fields being sent:', {
            firstName: studentData.firstName,
            lastName: studentData.lastName,
            fullName: studentData.fullName
        });
        console.log('Profile data specifically:', {
            initials: studentData.profile.initials,
            specialNotes: studentData.profile.specialNotes,
            height: studentData.profile.height,
            weight: studentData.profile.weight
        });
        
        // Password handling - admin cannot change student passwords once assigned
        const passwordValue = document.getElementById('studentPassword')?.value || '';
        if (!isEditMode) {
            // For new students, password is required
            if (!passwordValue.trim()) {
                alert('Password is required for new students');
                return;
            }
            studentData.password = passwordValue;
            console.log('Setting password for new student');
        } else {
            // In edit mode, do NOT allow password changes
            console.log('Edit mode: Password cannot be changed by admin');
            // Do not include password in studentData for updates
        }
        
        // Validate required fields
        if (!studentData.firstName || !gender || !studentData.indexNo) {
            let missingFields = [];
            if (!studentData.firstName) missingFields.push('Student Name');
            if (!gender) missingFields.push('Gender');
            if (!studentData.indexNo) missingFields.push('Student ID');
            
            // For new students only, password is required
            if (!isEditMode && !passwordValue.trim()) {
                missingFields.push('Password');
            }
            
            alert('Please fill in all required fields: ' + missingFields.join(', '));
            return;
        }
        
        // Show loading state
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = isEditMode ? 'Updating...' : 'Saving...';
        submitBtn.disabled = true;
        
        // Submit to API
        const token = localStorage.getItem('token');
        let url, method;
        
        if (isEditMode) {
            // Try the new update endpoint first
            url = `${API_BASE_URL}/api/admin/students/${studentId}`;
            method = 'PUT';
        } else {
            url = `${API_BASE_URL}/api/admin/create-user`;
            method = 'POST';
        }
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(studentData)
        });
        
        if (response.ok) {
            const result = await response.json();
            console.log('Full API Response:', result);
            console.log('Updated user profile data:', result.data?.user?.profile);
            
            if (isEditMode) {
                // Verify the specific fields were updated
                const updatedProfile = result.data?.user?.profile;
                console.log('Profile fields after update:', {
                    initials: updatedProfile?.initials,
                    specialNotes: updatedProfile?.specialNotes,
                    height: updatedProfile?.height,
                    weight: updatedProfile?.weight
                });
            }
            
            // Show success message with password policy clarification
            if (!isEditMode) {
                alert(`Student registered successfully!\nStudent ID: ${result.data.indexNo}\nPassword: ${result.data.tempPassword}\n\nNote: Once assigned, the password cannot be changed by admin.`);
            } else {
                alert('Student information updated successfully!\nNote: Student password remains unchanged (admin cannot modify passwords).');
                
                // Invalidate cache and show notification for profile updates
                invalidateUserProfileCache(studentId, 'student');
                showProfileUpdateNotification(true, 'student', fullName || 'Student');
            }
            
            // Close modal and reset form
            closeModal();
            
            // Switch to kids section to show the updated/added student
            showSection('kids');
            
            // Refresh statistics and table with a small delay to ensure data is saved
            setTimeout(async () => {
                console.log('Refreshing data after student save/update...');
                await loadStudentStats();
                await loadStudentsTable();
                await loadDashboardStats();
                
                // If this was an edit, also refresh any displayed profiles
                if (isEditMode && result.data?.user) {
                    console.log('Student updated - profile data should be refreshed in student dashboard');
                    // The updated data will be reflected when the student logs in next time
                    // or when they refresh their profile page
                }
                console.log('Data refresh completed.');
            }, 500);
            
        } else {
            // If update endpoint fails and we're in edit mode, try alternative approach
            if (isEditMode && response.status === 404) {
                alert('Update endpoint not available. Student data cannot be updated at this time.');
            } else {
                const error = await response.json();
                alert('Error: ' + (error.message || (isEditMode ? 'Failed to update student' : 'Failed to register student')));
            }
        }
        
    } catch (error) {
        console.error('Registration/Update error:', error);
        alert('An error occurred while ' + (isEditMode ? 'updating' : 'registering') + ' the student. Please try again.');
    } finally {
        // Reset button state
        const submitBtn = e.target.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = submitBtn.textContent.includes('Update') ? 'Update Student' : 'Save';
            submitBtn.disabled = false;
        }
    }
}

// Handle teacher registration
async function handleTeacherRegistration(e) {
    e.preventDefault();
    
    // Check if this is edit mode
    const isEditMode = e.target.dataset.editMode === 'true';
    const teacherId = e.target.dataset.teacherId;
    
    const formData = new FormData(e.target);
    const gender = document.querySelector('input[name="teacherGender"]:checked')?.value;
    
    // Get name fields independently (no automatic relationships)
    const firstName = document.getElementById('teacherFirstName')?.value?.trim() || '';
    const lastName = document.getElementById('teacherLastName')?.value?.trim() || '';
    const fullName = document.getElementById('teacherFullName')?.value?.trim() || '';
    
    // Prepare teacher data using the same pattern as student registration
    const teacherData = {
        firstName: firstName,
        lastName: lastName,
        fullName: fullName,
        role: 'teacher',
        indexNo: document.getElementById('teacherId')?.value || '',
        email: document.getElementById('teacherEmail')?.value || '',
        profile: {
            gender: gender || 'male',
            phoneNumber: document.getElementById('teacherPhone')?.value || '',
            initials: document.getElementById('teacherInitials')?.value || '',
            address: document.getElementById('teacherAddress')?.value || '',
            dateOfBirth: document.getElementById('teacherBirthDate')?.value || '',
            university: document.getElementById('teacherUniversity')?.value || '',
            degree: document.getElementById('teacherDegree')?.value || '',
            startDate: document.getElementById('teacherStartDate')?.value || '',
            endDate: document.getElementById('teacherEndDate')?.value || '',
            experience: document.getElementById('teacherExperience')?.value || '',
            workPlace: document.getElementById('teacherWorkPlace')?.value || '',
            subject: document.getElementById('teacherSubject')?.value || '',
            specialNotes: document.getElementById('teacherSpecialNotes')?.value || '',
            avatar: window.teacherCurrentPhoto || undefined
        }
    };
    
    console.log('Teacher data prepared:', teacherData);
    console.log('Teacher name fields being sent:', {
        firstName: teacherData.firstName,
        lastName: teacherData.lastName,
        fullName: teacherData.fullName
    });
    
    // Add password only for new teachers (same logic as student registration)
    const passwordValue = document.getElementById('teacherPassword')?.value || '';
    if (!isEditMode) {
        // For new teachers, include password if provided
        if (passwordValue.trim()) {
            teacherData.password = passwordValue;
            console.log('Setting password for new teacher');
        }
    } else {
        // In edit mode, do NOT allow password changes (same as students)
        console.log('Edit mode: Teacher password cannot be changed by admin');
        // Do not include password in teacherData for updates
    }
    
    // Show loading state (same as student registration)
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = isEditMode ? 'Updating...' : 'Registering...';
    submitBtn.disabled = true;
    
    try {
        const token = localStorage.getItem('token');
        let url, method;
        
        if (isEditMode) {
            url = `${API_BASE_URL}/api/admin/teachers/${teacherId}`;
            method = 'PUT';
        } else {
            // Use the same endpoint as student registration
            url = '/api/admin/create-user';
            method = 'POST';
        }
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(teacherData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || (isEditMode ? 'Update failed' : 'Registration failed'));
        }
        
        const result = await response.json();
        
        // Close modal (same as student registration)
        closeModals();
        
        if (isEditMode) {
            // For updates, show simple success message
            alert('Teacher information updated successfully!');
            
            // Invalidate cache and show notification for profile updates
            invalidateUserProfileCache(teacherId, 'teacher');
            showProfileUpdateNotification(true, 'teacher', fullName || 'Teacher');
        } else {
            // For new registrations, show success modal with credentials (same as student registration)
            // Extract user and password from the response format
            showSuccessModal(result.data.user, result.data.tempPassword);
        }
        
        // Switch to teachers section to show the updated/added teacher
        showSection('teachers');
        
        // Refresh dashboard stats and teacher-specific data with delay
        setTimeout(async () => {
            console.log('Refreshing data after teacher save/update...');
            await loadDashboardStats();
            await loadTeacherStats();
            await loadTeachersTable();
            
            // If this was an edit, also note that teacher profiles will be updated
            if (isEditMode && result.data?.teacher) {
                console.log('Teacher updated - profile data should be refreshed in teacher dashboard');
                // The updated data will be reflected when the teacher logs in next time
                // or when they refresh their profile page
            }
            console.log('Teacher data refresh completed.');
        }, 500);
        
    } catch (error) {
        console.error('Teacher registration error:', error);
        alert(`${isEditMode ? 'Update' : 'Registration'} failed: ${error.message}`);
    } finally {
        // Reset button state (same as student registration)
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

// Close modal function
function closeModal() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.style.display = 'none';
    });
    
    // Reset the form to create mode when closing
    const form = document.getElementById('createUserForm');
    if (form) {
        form.reset();
        delete form.dataset.editMode;
        delete form.dataset.studentId;
        
        // Reset modal title
        const modalTitle = document.querySelector('#createUserModal .modal-header h2');
        if (modalTitle) {
            modalTitle.textContent = 'Add New Kid';
        }
        
        // Reset submit button text
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.textContent = 'Save';
        }
        
        // Reset student ID and password fields to editable state
        const studentIdField = document.getElementById('studentId');
        const passwordField = document.getElementById('studentPassword');
        
        if (studentIdField) {
            studentIdField.readOnly = false;
            studentIdField.placeholder = 'Enter student ID (e.g., STU001)';
        }
        if (passwordField) {
            passwordField.readOnly = false;
            passwordField.type = 'text';
            passwordField.placeholder = 'Enter password for student';
        }
    }
}

// Handle user registration
async function handleRegistration(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const userData = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        indexNo: formData.get('indexNo'),
        role: formData.get('role')
    };
    
    // Show loading state
    const submitBtn = e.target.querySelector('.btn-primary');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Registering...';
    submitBtn.disabled = true;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/create-user', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Registration failed');
        }
        
        const result = await response.json();
        
        // Close registration modal
        closeModals();
        
        // Show success modal with credentials
        showSuccessModal(result.data.user, result.data.tempPassword);
        
        // Refresh dashboard stats
        loadDashboardStats();
        
    } catch (error) {
        console.error('Registration error:', error);
        alert(`Registration failed: ${error.message}`);
    } finally {
        // Reset button state
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

// Show success modal with generated credentials
function showSuccessModal(user, password) {
    const modal = document.getElementById('successModal');
    
    // Update success message
    document.getElementById('successMessage').textContent = 
        `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} registered successfully!`;
    
    // Update credentials
    document.getElementById('generatedEmail').value = user.email;
    document.getElementById('generatedIndexNo').value = user.indexNo;
    document.getElementById('generatedPassword').value = password;
    
    // Show modal
    modal.style.display = 'block';
}

// Copy credentials to clipboard
function copyCredentials(field) {
    let text = '';
    const email = document.getElementById('generatedEmail').value;
    const indexNo = document.getElementById('generatedIndexNo').value;
    const password = document.getElementById('generatedPassword').value;
    
    switch (field) {
        case 'email':
            text = email;
            break;
        case 'indexNo':
            text = indexNo;
            break;
        case 'password':
            text = password;
            break;
        case 'all':
            text = `Email: ${email}\nIndex No: ${indexNo}\nPassword: ${password}`;
            break;
    }
    
    navigator.clipboard.writeText(text).then(() => {
        // Show temporary feedback
        const btn = event.target;
        const originalText = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => {
            btn.textContent = originalText;
        }, 2000);
    }).catch(err => {
        console.error('Copy failed:', err);
        alert('Copy failed. Please copy manually.');
    });
}

// Close all modals
function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
}

// Handle logout
function handleLogout(e) {
    if (e) e.preventDefault();
    
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        window.location.href = '../../login.html';
    }
}

// Initialize calendar
function initializeCalendar() {
    const calendarDates = document.querySelector('.calendar-dates');
    if (!calendarDates) return;
    
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Update month selector
    const monthSelect = document.querySelector('.month-selector');
    if (monthSelect) {
        monthSelect.value = currentMonth;
        monthSelect.addEventListener('change', updateCalendar);
    }
    
    updateCalendar();
}

// Update calendar display
function updateCalendar() {
    const calendarDates = document.querySelector('.calendar-dates');
    const monthSelect = document.querySelector('.month-selector');
    
    if (!calendarDates || !monthSelect) return;
    
    const selectedMonth = parseInt(monthSelect.value);
    const currentYear = new Date().getFullYear();
    const today = new Date();
    
    // Clear existing dates
    calendarDates.innerHTML = '';
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, selectedMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, selectedMonth + 1, 0).getDate();
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.classList.add('calendar-date');
        calendarDates.appendChild(emptyCell);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateCell = document.createElement('div');
        dateCell.classList.add('calendar-date');
        dateCell.textContent = day;
        
        // Highlight today
        if (selectedMonth === today.getMonth() && 
            currentYear === today.getFullYear() && 
            day === today.getDate()) {
            dateCell.classList.add('today');
        }
        
        // Add sample events (you can customize this)
        if ([5, 12, 18, 25].includes(day)) {
            dateCell.classList.add('event');
            dateCell.title = 'Event scheduled';
        }
        
        calendarDates.appendChild(dateCell);
    }
}

// Utility functions
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function generateRandomPassword(length = 8) {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
}

// Section Management
function showSection(sectionName) {
    // Collapse the outer dashboard wrapper when not on main dashboard
    const wrapper = document.querySelector('.dashboard-container');
    if (wrapper) {
        if (sectionName === 'dashboard') {
            wrapper.classList.remove('collapsed');
        } else {
            wrapper.classList.add('collapsed');
        }
    }

    // Get all main content sections using the module configuration
    const allSections = [
        'dashboard-section',
        'kids-section', 
        'teachers-section',
        'inactive-users-section',
        'attendance-section',
        'finance-section',
        'events-section',
        'messages-section',
        'settings-section',
        'profile-section'
    ];
    
    // Hide all sections first
    allSections.forEach(sectionId => {
        const section = document.getElementById(sectionId);
        if (section) section.style.display = 'none';
    });
    
    if (sectionName === 'kids') {
        // Show kids section
        const kidsSection = document.getElementById('kids-section');
        if (kidsSection) kidsSection.style.display = 'block';
        
        // Update the header admin name in kids section
        const adminNameKids = document.getElementById('adminNameKids');
        const adminNameMain = document.querySelector('.profile-name');
        if (adminNameKids && adminNameMain) {
            adminNameKids.textContent = adminNameMain.textContent;
        }
        
        // Force reload students data when showing kids section
        console.log('Showing kids section - loading students data...');
        loadStudentStats();
        loadStudentsTable();
    } else if (sectionName === 'teachers') {
        // Show teachers section
        const teachersSection = document.getElementById('teachers-section');
        if (teachersSection) teachersSection.style.display = 'block';
        
        // Update the header admin name in teachers section
        const adminNameTeachers = document.getElementById('adminNameTeachers');
        const adminNameMain = document.querySelector('.profile-name');
        if (adminNameTeachers && adminNameMain) {
            adminNameTeachers.textContent = adminNameMain.textContent;
        }
        
        // Force reload teachers data when showing teachers section
        console.log('Showing teachers section - loading teachers data...');
        loadTeacherStats();
        loadTeachersTable();
        
        // Add test data cleanup button
        addTestDataCleanupButton();
    } else if (sectionName === 'inactive-users') {
        // Show inactive users section
        const inactiveUsersSection = document.getElementById('inactive-users-section');
        if (inactiveUsersSection) inactiveUsersSection.style.display = 'block';
        
        // Update the header admin name in inactive users section
        const adminNameInactive = document.getElementById('adminNameInactive');
        const adminNameMain = document.querySelector('.profile-name');
        if (adminNameInactive && adminNameMain) {
            adminNameInactive.textContent = adminNameMain.textContent;
        }
        
        // Force reload inactive users data when showing inactive users section
        console.log('Showing inactive users section - loading inactive users data...');
        loadInactiveUsers();
    } else if (sectionName === 'attendance') {
        // Show attendance section
        const attendanceSection = document.getElementById('attendance-section');
        if (attendanceSection) {
            attendanceSection.style.display = 'block';
            console.log('Showing attendance section...');
        }
    } else if (sectionName === 'finance') {
        // Show finance section
        const financeSection = document.getElementById('finance-section');
        if (financeSection) {
            financeSection.style.display = 'block';
            console.log('Showing finance section...');
        }
    } else if (sectionName === 'events') {
        // Show events section
        const eventsSection = document.getElementById('events-section');
        if (eventsSection) {
            eventsSection.style.display = 'block';
            console.log('Showing events section...');
        }
    } else if (sectionName === 'messages') {
        // Show messages section
        const messagesSection = document.getElementById('messages-section');
        if (messagesSection) {
            messagesSection.style.display = 'block';
            console.log('Showing messages section...');
        }
    } else if (sectionName === 'settings') {
        // Show settings section
        const settingsSection = document.getElementById('settings-section');
        if (settingsSection) {
            settingsSection.style.display = 'block';
            console.log('Showing settings section...');
        }
    } else if (sectionName === 'profile') {
        // Show profile section
        const profileSection = document.getElementById('profile-section');
        if (profileSection) {
            profileSection.style.display = 'block';
            console.log('Showing profile section...');
        }
    } else {
        // Show dashboard section (default)
        const dashboardSection = document.getElementById('dashboard-section');
        if (dashboardSection) {
            dashboardSection.style.display = 'block';
            
            // Load dashboard stats
            console.log('Showing dashboard section - loading dashboard stats...');
            loadDashboardStats();
        }
    }
    
    // Update active navigation item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const activeNavItem = document.querySelector(`[href="#${sectionName}"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }
}

// Load Student Statistics
async function loadStudentStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/students/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const stats = await response.json();
            updateStudentStats(stats.data || {});
        } else {
            console.error('Failed to load student stats:', response.status);
            updateStudentStats({});
        }
    } catch (error) {
        console.error('Error loading student stats:', error);
        updateStudentStats({});
    }
}

function updateStudentStats(stats) {
    const totalStudents = stats.totalStudents || 0;
    const totalBoys = stats.totalBoys || 0;
    const totalGirls = stats.totalGirls || 0;
    
    // Update the Kids section stats
    const totalEl = document.getElementById('totalStudents');
    const boysEl = document.getElementById('totalBoys');
    const girlsEl = document.getElementById('totalGirls');
    
    if (totalEl) totalEl.textContent = totalStudents;
    if (boysEl) boysEl.textContent = totalBoys;
    if (girlsEl) girlsEl.textContent = totalGirls;
}

// Load Students Table
async function loadStudentsTable() {
    console.log('Loading students table...');
    try {
        const token = localStorage.getItem('token');
        console.log('Using token:', token ? 'Token available' : 'No token');
        
        const response = await fetch(`${API_BASE_URL}/api/admin/students`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Students API response status:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Students API response data:', result);
            
            // Handle the correct API response format: { data: { users: [...] } }
            const students = result.data?.users || result.data || result.users || [];
            console.log('Extracted students array:', students);
            
            // Store students data globally for easy access
            studentsData = students;
            
            displayStudentsTable(students);
        } else {
            console.error('Failed to load students:', response.status);
            const errorText = await response.text();
            console.error('Error response:', errorText);
            studentsData = [];
            displayStudentsTable([]);
        }
    } catch (error) {
        console.error('Error loading students:', error);
        studentsData = [];
        displayStudentsTable([]);
    }
}

function displayStudentsTable(students) {
    console.log('Displaying students table with data:', students);
    const tableBody = document.getElementById('students-table-body');
    if (!tableBody) {
        console.error('Students table body not found!');
        return;
    }
    
    // Ensure students is an array
    if (!Array.isArray(students)) {
        console.error('Students data is not an array:', students);
        students = [];
    }
    
    console.log('Number of students to display:', students.length);
    
    if (students.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    <div>
                        <i class="fas fa-users"></i>
                        <h3>No students registered yet</h3>
                        <p>Click "Add Kids" to register the first student</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = students.map(student => `
        <tr>
            <td>
                <div class="student-info">
                    <div class="student-avatar css-avatar" data-initial="${student.firstName?.charAt(0) || 'S'}">
                        ${student.profile?.avatar ? `<img src="${student.profile.avatar}" alt="Avatar" style="width:40px;height:40px;border-radius:50%;object-fit:cover;"/>` : (student.firstName?.charAt(0) || 'S')}
                    </div>
                    <div class="student-details">
                        <div class="student-name">${student.firstName || 'Unknown'} ${student.lastName || 'Student'}</div>
                        <div class="student-meta">Age: ${student.profile?.age || 'N/A'}</div>
                    </div>
                </div>
            </td>
            <td>${student.indexNo || 'N/A'}</td>
            <td>${student.profile?.class || 'N/A'}</td>
            <td>
                <div class="contact-info">
                    <div>${student.parentDetails?.mother?.phone || student.parentDetails?.father?.phone || 'N/A'}</div>
                    <div class="contact-email">${student.parentDetails?.mother?.email || student.parentDetails?.father?.email || 'N/A'}</div>
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-view" onclick="viewStudent('${student._id}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-edit" onclick="editStudent('${student._id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="deleteStudent('${student._id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Student Action Functions
function viewStudent(studentId) {
    alert(`View student details: ${studentId}`);
}

async function editStudent(studentId) {
    try {
        // First try to find student in stored data
        let student = studentsData.find(s => s._id === studentId);
        
        if (student) {
            // Use stored data
            openEditStudentModal(student);
        } else {
            // Fallback to API call
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/api/admin/students/${studentId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                const result = await response.json();
                student = result.data || result;
                
                // Pre-fill the form with student data
                openEditStudentModal(student);
            } else {
                console.error('Failed to load student data:', response.status);
                alert('Failed to load student data for editing');
            }
        }
    } catch (error) {
        console.error('Error loading student for edit:', error);
        alert('Error loading student data');
    }
}

async function deleteStudent(studentId) {
    // Get student data for confirmation message
    const student = window.studentsData?.find(s => s._id === studentId);
    const studentName = student ? `${student.firstName} ${student.lastName}` : 'this student';
    
    if (!confirm(`Are you sure you want to delete ${studentName}? This action cannot be undone.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/students/${studentId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete student');
        }

        // Refresh students table and stats
        loadStudentsTable();
        loadStudentStats();
        loadDashboardStats(); // Also refresh main dashboard
        
        alert(`Student "${studentName}" has been successfully deleted.`);

    } catch (error) {
        console.error('Error deleting student:', error);
        alert('Failed to delete student. Please try again.');
    }
}

// Open Edit Student Modal with pre-filled data
function openEditStudentModal(student) {
    const modal = document.getElementById('createUserModal');
    const form = document.getElementById('createUserForm');
    
    if (!modal || !form) {
        console.error('Modal or form not found');
        return;
    }
    
    // Update modal title and description for edit mode
    const modalTitle = modal.querySelector('.modal-header h2');
    const modalDescription = modal.querySelector('.modal-header p');
    if (modalTitle) {
        modalTitle.textContent = 'Edit Student Information';
    }
    if (modalDescription) {
        modalDescription.textContent = 'All existing details from database are shown below. Update any information and save changes. Note: Student password cannot be changed.';
    }
    
    // Pre-fill form fields with student data
    console.log('Opening edit modal for student:', student);
    fillStudentForm(student);
    
    // Set form to edit mode
    form.dataset.editMode = 'true';
    form.dataset.studentId = student._id;
    
    // Update submit button text
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.textContent = 'Update Student';
    }
    
    // Show modal
    modal.style.display = 'block';

    // Load existing avatar into preview if present
    if (student.profile?.avatar) {
        const preview = document.getElementById('studentPhotoPreview');
        const placeholder = document.getElementById('studentPhotoPlaceholder');
        const wrapper = document.getElementById('photo-upload');
        if (preview && placeholder && wrapper) {
            preview.src = student.profile.avatar;
            preview.style.display = 'block';
            placeholder.style.display = 'none';
            wrapper.classList.add('has-image');
            window.studentCurrentPhoto = student.profile.avatar;
        }
    }
}

// Fill form with student data
function fillStudentForm(student) {
    console.log('Filling form with student data:', student);
    
    // Student details - populate first name and last name separately
    let firstName = student.firstName || '';
    let lastName = student.lastName || '';
    
    // If firstName/lastName are empty but fullName exists, parse fullName
    if (!firstName && !lastName && student.fullName) {
        console.log('Parsing fullName for separate fields:', student.fullName);
        const nameParts = student.fullName.trim().split(' ');
        firstName = nameParts[0] || '';
        lastName = nameParts.slice(1).join(' ') || '';
    }
    
    console.log('Populating student name fields:', { firstName, lastName, fullName: student.fullName });
    
    const studentFirstNameField = document.getElementById('studentFirstName');
    if (studentFirstNameField) {
        studentFirstNameField.value = firstName;
        console.log('Set studentFirstName:', firstName);
    } else {
        console.warn('studentFirstName field not found');
    }
    
    const studentLastNameField = document.getElementById('studentLastName');
    if (studentLastNameField) {
        studentLastNameField.value = lastName;
        console.log('Set studentLastName:', lastName);
    } else {
        console.warn('studentLastName field not found');
    }
    
    // Also populate full name field independently (no automatic combination)
    const fullName = student.fullName || '';
    const studentFullNameField = document.getElementById('studentFullName');
    if (studentFullNameField) {
        studentFullNameField.value = fullName;
        console.log('Set studentFullName:', fullName);
    } else {
        console.warn('studentFullName field not found');
    }
    
    // Student basic information
    const fields = {
        'studentInitials': student.profile?.initials || '',
        'birthDate': student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : '',
        'specialNotes': student.profile?.specialNotes || '',
        'height': student.profile?.height || '',
        'weight': student.profile?.weight || '',
        'studentClass': student.profile?.class || '',
        'studentId': student.indexNo || ''
    };
    
    // Fill all basic fields
    Object.entries(fields).forEach(([fieldId, value]) => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.value = value;
            console.log(`Set ${fieldId}:`, value, '(Field found and populated)');
        } else {
            console.error(`Field with ID '${fieldId}' not found in DOM`);
        }
    });
    
    console.log('Profile data from student:', student.profile);
    console.log('Specific profile fields being set:', {
        initials: student.profile?.initials,
        specialNotes: student.profile?.specialNotes,
        height: student.profile?.height,
        weight: student.profile?.weight
    });
    
    // Password field (special handling - read-only once assigned)
    const passwordField = document.getElementById('studentPassword');
    const passwordNote = document.querySelector('.password-note');
    if (passwordField) {
        passwordField.value = '••••••••'; // Show masked password
        passwordField.placeholder = 'Password already assigned (cannot be changed)';
        passwordField.type = 'text';
        passwordField.readOnly = true; // Make it read-only
        passwordField.style.backgroundColor = '#f5f5f5'; // Gray background to indicate read-only
        passwordField.style.cursor = 'not-allowed';
        passwordField.style.color = '#666';
        console.log('Password field set to read-only - admin cannot change student password');
    }
    if (passwordNote) {
        passwordNote.style.display = 'block';
    }
    
    // Gender selection
    if (student.profile?.gender) {
        const genderRadio = document.querySelector(`input[name="gender"][value="${student.profile.gender}"]`);
        if (genderRadio) {
            genderRadio.checked = true;
            console.log('Set gender:', student.profile.gender);
        }
    }
    
    // Mother's details - All admin-entered information
    const mother = student.parentDetails?.mother || {};
    console.log('Filling mother details:', mother);
    
    const motherFields = {
        'motherFullName': mother.fullName || '',
        'motherInitials': mother.initials || '',
        'motherAddress': mother.address || '',
        'motherEmail': mother.email || '',
        'motherPhone': mother.phone || '',
        'motherWorkPlace': mother.workPlace || ''
    };
    
    Object.entries(motherFields).forEach(([fieldId, value]) => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.value = value;
            console.log(`Set ${fieldId}:`, value);
        }
    });
    
    // Father's details - All admin-entered information
    const father = student.parentDetails?.father || {};
    console.log('Filling father details:', father);
    
    const fatherFields = {
        'fatherFullName': father.fullName || '',
        'fatherInitials': father.initials || '',
        'fatherAddress': father.address || '',
        'fatherEmail': father.email || '',
        'fatherPhone': father.phone || '',
        'fatherWorkPlace': father.workPlace || ''
    };
    
    Object.entries(fatherFields).forEach(([fieldId, value]) => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.value = value;
            console.log(`Set ${fieldId}:`, value);
        }
    });
    
    console.log('Form successfully populated with all admin-entered student details');
}

// Show Create User Modal
function showCreateUserModal() {
    const modal = document.getElementById('createUserModal');
    if (modal) {
        modal.style.display = 'flex';
        // Reset form if it exists
        const form = document.getElementById('createUserForm') || document.getElementById('addStudentForm');
        if (form) {
            form.reset();
        }
    }
}

// Pagination functions
function changePage(direction) {
    // Implementation for pagination
    console.log('Page navigation:', direction);
}

// Class Management Function
function showClassModal() {
    // Navigate to class management page
    window.location.href = '../../pages/admin/class-management.html';
}

// ============ TEACHER MANAGEMENT FUNCTIONS ============

// Load Teacher Statistics
async function loadTeacherStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/teachers/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load teacher stats');
        }

        const result = await response.json();
        const stats = result.data;

        // Update teacher stats
        document.getElementById('totalTeachersCount').textContent = stats.total || '0';
        document.getElementById('activeTeachers').textContent = stats.active || '0';
        document.getElementById('inactiveTeachers').textContent = stats.inactive || '0';

    } catch (error) {
        console.error('Error loading teacher stats:', error);
        // Set default values if API fails
        document.getElementById('totalTeachersCount').textContent = '0';
        document.getElementById('activeTeachers').textContent = '0';
        document.getElementById('inactiveTeachers').textContent = '0';
    }
}

// Load Teachers Table
async function loadTeachersTable() {
    console.log('Loading teachers table...');
    try {
        const token = localStorage.getItem('token');
        console.log('Using token for teachers:', token ? 'Token available' : 'No token');
        
        const response = await fetch(`${API_BASE_URL}/api/admin/teachers`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Teachers API response status:', response.status);
        
        if (!response.ok) {
            throw new Error('Failed to load teachers');
        }

        const result = await response.json();
        console.log('Teachers API response data:', result);
        
        // Handle the correct API response format: { data: { users: [...] } }
        const teachers = result.data?.users || result.data || result.users || [];
        console.log('Extracted teachers array:', teachers);

        // Store teachers data globally for easy access
        window.teachersData = teachers;

        // Populate teachers table
        populateTeachersTable(teachers);

    } catch (error) {
        console.error('Error loading teachers:', error);
        const tableBody = document.getElementById('teachers-table-body');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Error loading teachers data</td></tr>';
        }
    }
}

// Populate Teachers Table
function populateTeachersTable(teachers) {
    console.log('Populating teachers table with data:', teachers);
    const tableBody = document.getElementById('teachers-table-body');
    if (!tableBody) {
        console.error('Teachers table body not found!');
        return;
    }
    
    console.log('Number of teachers to populate:', teachers.length);

    if (!teachers || teachers.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No teachers found</td></tr>';
        return;
    }

    tableBody.innerHTML = teachers.map(teacher => {
        const fullName = `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim();
        const subject = teacher.profile?.subject || 'Not specified';
        const contact = teacher.profile?.phone || teacher.profile?.email || 'N/A';
        const status = teacher.isActive ? 'Active' : 'Inactive';
        const statusClass = teacher.isActive ? 'status-active' : 'status-inactive';

        return `
            <tr data-teacher-id="${teacher._id}">
                <td class="teacher-name">
                    <div class="teacher-info">
                        <div class="teacher-avatar">
                            ${teacher.profile?.avatar ? `<img src="${teacher.profile.avatar}" alt="Avatar" style="width:40px;height:40px;border-radius:50%;object-fit:cover;"/>` : (teacher.firstName ? teacher.firstName.charAt(0).toUpperCase() : 'T')}
                        </div>
                        <div>
                            <strong>${fullName}</strong>
                            <br><small>${teacher.email || ''}</small>
                        </div>
                    </div>
                </td>
                <td>${teacher.indexNo || 'Not assigned'}</td>
                <td>${subject}</td>
                <td>${contact}</td>
                <td><span class="status-badge ${statusClass}">${status}</span></td>
                <td class="actions">
                    <button class="btn-action edit" onclick="editTeacher('${teacher._id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action delete" onclick="deleteTeacher('${teacher._id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="btn-action toggle" onclick="toggleTeacherStatus('${teacher._id}')" title="${teacher.isActive ? 'Deactivate' : 'Activate'}">
                        <i class="fas fa-power-off"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Edit Teacher
function editTeacher(teacherId) {
    const teacher = window.teachersData?.find(t => t._id === teacherId);
    if (!teacher) {
        alert('Teacher not found');
        return;
    }

    // Open teacher modal in edit mode
    openTeacherModal();
    
    // Populate form with teacher data
    populateTeacherForm(teacher);
    
    // Set form to edit mode
    const form = document.getElementById('createTeacherForm');
    if (form) {
        form.dataset.editMode = 'true';
        form.dataset.teacherId = teacherId;
    }
    
    // Update modal title
    const modalTitle = document.querySelector('#createTeacherModal .modal-header h2');
    if (modalTitle) {
        modalTitle.textContent = 'Edit Teacher';
    }
    
    // Update submit button text
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.textContent = 'Update Teacher';
    }
}

// Populate Teacher Form with existing teacher data
function populateTeacherForm(teacher) {
    // Personal Details - populate first name and last name separately
    let firstName = teacher.firstName || '';
    let lastName = teacher.lastName || '';
    
    // If firstName/lastName are empty but fullName exists, parse fullName
    if (!firstName && !lastName && teacher.fullName) {
        console.log('Parsing teacher fullName for separate fields:', teacher.fullName);
        const nameParts = teacher.fullName.trim().split(' ');
        firstName = nameParts[0] || '';
        lastName = nameParts.slice(1).join(' ') || '';
    }
    
    console.log('Populating teacher name fields:', { firstName, lastName, fullName: teacher.fullName });
    
    const teacherFirstNameField = document.getElementById('teacherFirstName');
    if (teacherFirstNameField) {
        teacherFirstNameField.value = firstName;
        console.log('Set teacherFirstName:', firstName);
    } else {
        console.warn('teacherFirstName field not found');
    }
    
    const teacherLastNameField = document.getElementById('teacherLastName');
    if (teacherLastNameField) {
        teacherLastNameField.value = lastName;
        console.log('Set teacherLastName:', lastName);
    } else {
        console.warn('teacherLastName field not found');
    }
    
    // Also populate full name field independently (no automatic combination)
    const fullName = teacher.fullName || '';
    const teacherFullName = document.getElementById('teacherFullName');
    if (teacherFullName) {
        teacherFullName.value = fullName;
        console.log('Set teacherFullName:', fullName);
    } else {
        console.warn('teacherFullName field not found');
    }
    
    const teacherInitials = document.getElementById('teacherInitials');
    if (teacherInitials) {
        teacherInitials.value = teacher.profile?.initials || '';
    }
    
    const teacherBirthDate = document.getElementById('teacherBirthDate');
    if (teacherBirthDate && teacher.profile?.dateOfBirth) {
        // Format date for input field (YYYY-MM-DD)
        const date = new Date(teacher.profile.dateOfBirth);
        if (!isNaN(date.getTime())) {
            teacherBirthDate.value = date.toISOString().split('T')[0];
        }
    }
    
    // Gender
    const genderRadios = document.querySelectorAll('input[name="teacherGender"]');
    genderRadios.forEach(radio => {
        if (radio.value === teacher.profile?.gender) {
            radio.checked = true;
        }
    });
    
    const teacherAddress = document.getElementById('teacherAddress');
    if (teacherAddress) {
        teacherAddress.value = teacher.profile?.address || '';
    }
    
    // Contact Information
    const teacherEmail = document.getElementById('teacherEmail');
    if (teacherEmail) {
        teacherEmail.value = teacher.email || '';
    }
    
    const teacherPhone = document.getElementById('teacherPhone');
    if (teacherPhone) {
        teacherPhone.value = teacher.profile?.phoneNumber || '';
    }
    
    // Education
    const teacherUniversity = document.getElementById('teacherUniversity');
    if (teacherUniversity) {
        teacherUniversity.value = teacher.profile?.university || '';
    }
    
    const teacherDegree = document.getElementById('teacherDegree');
    if (teacherDegree) {
        teacherDegree.value = teacher.profile?.degree || '';
    }
    
    const teacherStartDate = document.getElementById('teacherStartDate');
    if (teacherStartDate && teacher.profile?.startDate) {
        const startDate = new Date(teacher.profile.startDate);
        if (!isNaN(startDate.getTime())) {
            teacherStartDate.value = startDate.toISOString().split('T')[0];
        }
    }
    
    const teacherEndDate = document.getElementById('teacherEndDate');
    if (teacherEndDate && teacher.profile?.endDate) {
        const endDate = new Date(teacher.profile.endDate);
        if (!isNaN(endDate.getTime())) {
            teacherEndDate.value = endDate.toISOString().split('T')[0];
        }
    }
    
    // Professional Details
    const teacherExperience = document.getElementById('teacherExperience');
    if (teacherExperience) {
        teacherExperience.value = teacher.profile?.experience || '';
    }
    
    const teacherWorkPlace = document.getElementById('teacherWorkPlace');
    if (teacherWorkPlace) {
        teacherWorkPlace.value = teacher.profile?.workPlace || '';
    }
    
    const teacherSubject = document.getElementById('teacherSubject');
    if (teacherSubject) {
        teacherSubject.value = teacher.profile?.subject || '';
    }
    
    const teacherSpecialNotes = document.getElementById('teacherSpecialNotes');
    if (teacherSpecialNotes) {
        teacherSpecialNotes.value = teacher.profile?.specialNotes || '';
    }
    
    // Account Details
    const teacherId = document.getElementById('teacherId');
    if (teacherId) {
        teacherId.value = teacher.indexNo || '';
        teacherId.readOnly = true; // Make ID read-only in edit mode
    }
    
    // Password field (special handling - read-only once assigned, same as students)
    const teacherPassword = document.getElementById('teacherPassword');
    const passwordNote = document.querySelector('.password-note');
    if (teacherPassword) {
        teacherPassword.value = '••••••••'; // Show masked password
        teacherPassword.placeholder = 'Password already assigned (cannot be changed)';
        teacherPassword.type = 'text';
        teacherPassword.readOnly = true; // Make it read-only
        teacherPassword.style.backgroundColor = '#f5f5f5'; // Gray background to indicate read-only
        teacherPassword.style.cursor = 'not-allowed';
        teacherPassword.style.color = '#666';
        console.log('Password field set to read-only - admin cannot change teacher password');
    }
    if (passwordNote) {
        passwordNote.style.display = 'block';
    }

    // Existing avatar
    if (teacher.profile?.avatar) {
        const preview = document.getElementById('teacherPhotoPreview');
        const placeholder = document.getElementById('teacherPhotoPlaceholder');
        const wrapper = document.getElementById('teacher-photo-upload');
        if (preview && placeholder && wrapper) {
            preview.src = teacher.profile.avatar;
            preview.style.display = 'block';
            placeholder.style.display = 'none';
            wrapper.classList.add('has-image');
            window.teacherCurrentPhoto = teacher.profile.avatar;
        }
    }
}

// Delete Teacher
async function deleteTeacher(teacherId) {
    // Get teacher data for confirmation message
    const teacher = window.teachersData?.find(t => t._id === teacherId);
    const teacherName = teacher ? `${teacher.firstName} ${teacher.lastName}` : 'this teacher';
    
    if (!confirm(`Are you sure you want to delete ${teacherName}? This action cannot be undone.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/teachers/${teacherId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete teacher');
        }

        // Refresh teachers table and stats
        loadTeachersTable();
        loadTeacherStats();
        loadDashboardStats(); // Also refresh main dashboard
        
        alert(`Teacher "${teacherName}" has been successfully deleted.`);

    } catch (error) {
        console.error('Error deleting teacher:', error);
        alert('Failed to delete teacher. Please try again.');
    }
}

// Toggle Teacher Status
async function toggleTeacherStatus(teacherId) {
    const teacher = window.teachersData?.find(t => t._id === teacherId);
    if (!teacher) {
        alert('Teacher not found');
        return;
    }

    const action = teacher.isActive ? 'deactivate' : 'activate';
    if (!confirm(`Are you sure you want to ${action} this teacher?`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/teachers/${teacherId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                isActive: !teacher.isActive
            })
        });

        if (!response.ok) {
            throw new Error('Failed to update teacher status');
        }

        // Refresh teachers table
        loadTeachersTable();
        loadTeacherStats();
        
        alert(`Teacher ${action}d successfully`);

    } catch (error) {
        console.error('Error updating teacher status:', error);
        alert('Failed to update teacher status. Please try again.');
    }
}

// Teacher Pagination functions
function changeTeacherPage(direction) {
    // Implementation for teacher pagination
    console.log('Teacher page navigation:', direction);
}

// ============ END TEACHER MANAGEMENT FUNCTIONS ============

// Export functions for testing or external use
window.AdminDashboard = {
    openRegistrationModal,
    openTeacherModal,
    closeTeacherModal,
    copyCredentials,
    closeModals,
    loadDashboardStats,
    showClassModal
};

// Missing Functions - Add these function definitions

// Show Teacher Modal (placeholder)
function showTeacherModal() {
    alert('Teacher management functionality will be implemented soon.');
}

// Close Success Modal
function closeSuccessModal() {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Copy to Clipboard
function copyToClipboard(fieldId) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.select();
        field.setSelectionRange(0, 99999); // For mobile devices
        
        try {
            document.execCommand('copy');
            // Show temporary feedback
            const btn = event.target;
            const originalText = btn.textContent;
            btn.textContent = 'Copied!';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        } catch (err) {
            console.error('Copy failed:', err);
            alert('Copy failed. Please copy manually.');
        }
    }
}

// Close Class Modal
function closeClassModal() {
    const modal = document.getElementById('classModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Show Class Tab
function showClassTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab content
    const tabContent = document.getElementById(tabName + 'ClassTab');
    if (tabContent) {
        tabContent.classList.add('active');
    }
    
    // Add active class to clicked button
    event.target.classList.add('active');
}

// Class Management Functions (placeholders)
function editClass(classId) {
    alert(`Edit class functionality will be implemented soon. Class ID: ${classId}`);
}

function viewClass(classId) {
    alert(`View class functionality will be implemented soon. Class ID: ${classId}`);
}

function deleteClass(classId) {
    if (confirm('Are you sure you want to delete this class?')) {
        alert(`Delete class functionality will be implemented soon. Class ID: ${classId}`);
    }
}

function filterClasses() {
    // Implementation for class filtering
    console.log('Filter classes functionality');
}

function assignTeacher() {
    // Implementation for teacher assignment
    alert('Assign teacher functionality will be implemented soon.');
}

function removeAssignment(assignmentId) {
    if (confirm('Are you sure you want to remove this assignment?')) {
        alert(`Remove assignment functionality will be implemented soon. Assignment ID: ${assignmentId}`);
    }
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        window.location.href = '../../login.html';
    }
}

// ============ INACTIVE USERS MANAGEMENT ============

let inactiveUsersData = [];
let currentInactivePage = 1;
const inactiveUsersPerPage = 10;

// Load Inactive Users
async function loadInactiveUsers() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/inactive-users`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch inactive users');
        }

        const data = await response.json();
        inactiveUsersData = data.data || [];
        
        displayInactiveUsers();
        updateInactiveUsersStats();

    } catch (error) {
        console.error('Error loading inactive users:', error);
        alert('Failed to load inactive users. Please try again.');
    }
}

// Display Inactive Users Table
function displayInactiveUsers() {
    const tableBody = document.getElementById('inactive-users-table-body');
    if (!tableBody) return;

    // Clear existing content
    tableBody.innerHTML = '';

    if (inactiveUsersData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    <i class="fas fa-users-slash"></i>
                    <h3>No Inactive Users</h3>
                    <p>All users are currently active</p>
                </td>
            </tr>
        `;
        return;
    }

    // Calculate pagination
    const startIndex = (currentInactivePage - 1) * inactiveUsersPerPage;
    const endIndex = startIndex + inactiveUsersPerPage;
    const paginatedUsers = inactiveUsersData.slice(startIndex, endIndex);

    // Generate table rows
    paginatedUsers.forEach(user => {
        const row = document.createElement('tr');
        const deactivatedDate = new Date(user.deactivatedAt).toLocaleDateString();
        
        row.innerHTML = `
            <td>
                <div class="user-info">
                    <div class="user-avatar">${user.firstName?.charAt(0) || 'U'}</div>
                    <div>
                        <div class="user-name">${user.firstName} ${user.lastName}</div>
                        <div class="user-email">${user.email}</div>
                    </div>
                </div>
            </td>
            <td>
                <span class="role-badge role-${user.role}">${user.role}</span>
            </td>
            <td>${user.email}</td>
            <td>
                <span class="deactivated-date">${deactivatedDate}</span>
            </td>
            <td>
                <div class="inactive-actions">
                    <button class="btn-restore" onclick="restoreUser('${user._id}')" title="Restore User">
                        <i class="fas fa-undo"></i> Restore
                    </button>
                    <button class="btn-delete-permanent" onclick="permanentDeleteUser('${user._id}', '${user.firstName} ${user.lastName}')" title="Permanently Delete">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </td>
        `;
        
        tableBody.appendChild(row);
    });

    // Update pagination
    updateInactivePagination();
}

// Update Inactive Users Statistics
function updateInactiveUsersStats() {
    const totalInactive = inactiveUsersData.length;
    const inactiveStudents = inactiveUsersData.filter(user => user.role === 'student').length;
    const inactiveTeachers = inactiveUsersData.filter(user => user.role === 'teacher').length;

    // Update stats cards
    const totalInactiveCount = document.getElementById('totalInactiveCount');
    const inactiveStudentsCount = document.getElementById('inactiveStudentsCount');
    const inactiveTeachersCount = document.getElementById('inactiveTeachersCount');

    if (totalInactiveCount) totalInactiveCount.textContent = totalInactive;
    if (inactiveStudentsCount) inactiveStudentsCount.textContent = inactiveStudents;
    if (inactiveTeachersCount) inactiveTeachersCount.textContent = inactiveTeachers;
}

// Restore Inactive User
async function restoreUser(userId) {
    const user = inactiveUsersData.find(u => u._id === userId);
    const userName = user ? `${user.firstName} ${user.lastName}` : 'this user';
    
    if (!confirm(`Are you sure you want to restore ${userName}? They will be reactivated.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/restore`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to restore user');
        }

        const data = await response.json();
        alert(data.message);

        // Refresh the inactive users list and dashboard stats
        loadInactiveUsers();
        loadDashboardStats();
        
        // Also refresh the appropriate section stats
        if (user && user.role === 'student') {
            loadStudentStats();
        } else if (user && user.role === 'teacher') {
            loadTeacherStats();
        }

    } catch (error) {
        console.error('Error restoring user:', error);
        alert('Failed to restore user. Please try again.');
    }
}

// Permanently Delete User
async function permanentDeleteUser(userId, userName) {
    if (!confirm(`⚠️ PERMANENT DELETE WARNING ⚠️\n\nAre you absolutely sure you want to PERMANENTLY delete "${userName}"?\n\nThis action CANNOT be undone and will remove all data forever!`)) {
        return;
    }

    // Double confirmation for permanent deletion
    if (!confirm(`Last chance! Type "DELETE" to confirm permanent deletion of "${userName}".`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/permanent`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to permanently delete user');
        }

        const data = await response.json();
        alert(data.message);

        // Refresh the inactive users list
        loadInactiveUsers();

    } catch (error) {
        console.error('Error permanently deleting user:', error);
        alert('Failed to permanently delete user. Please try again.');
    }
}

// Show Cleanup Dialog
function showCleanupDialog() {
    const days = document.getElementById('cleanup-days').value;
    
    if (!confirm(`⚠️ BULK CLEANUP WARNING ⚠️\n\nThis will PERMANENTLY delete ALL inactive users older than ${days} days.\n\nThis action CANNOT be undone!\n\nContinue?`)) {
        return;
    }

    // Final confirmation
    if (!confirm(`Final confirmation: Delete ALL inactive users older than ${days} days?`)) {
        return;
    }

    bulkCleanupInactiveUsers(days);
}

// Bulk Cleanup Inactive Users
async function bulkCleanupInactiveUsers(days) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/cleanup-inactive?days=${days}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to cleanup inactive users');
        }

        const data = await response.json();
        alert(data.message);

        // Refresh the inactive users list
        loadInactiveUsers();

    } catch (error) {
        console.error('Error cleaning up inactive users:', error);
        alert('Failed to cleanup inactive users. Please try again.');
    }
}

// Pagination for Inactive Users
function changeInactivePage(direction) {
    const totalPages = Math.ceil(inactiveUsersData.length / inactiveUsersPerPage);
    
    if (direction === -1 && currentInactivePage > 1) {
        currentInactivePage--;
    } else if (direction === 1 && currentInactivePage < totalPages) {
        currentInactivePage++;
    }
    
    displayInactiveUsers();
}

function updateInactivePagination() {
    const totalPages = Math.ceil(inactiveUsersData.length / inactiveUsersPerPage);
    const currentPageSpan = document.getElementById('inactive-current-page');
    const prevButton = document.getElementById('inactive-prev-page');
    const nextButton = document.getElementById('inactive-next-page');
    
    if (currentPageSpan) {
        currentPageSpan.textContent = currentInactivePage;
    }
    
    if (prevButton) {
        prevButton.disabled = currentInactivePage <= 1;
    }
    
    if (nextButton) {
        nextButton.disabled = currentInactivePage >= totalPages;
    }
}

// Search and Filter Inactive Users
function setupInactiveUsersSearch() {
    const searchInput = document.getElementById('inactive-table-search');
    const roleFilter = document.getElementById('filter-inactive-role');
    
    if (searchInput) {
        searchInput.addEventListener('input', filterInactiveUsers);
    }
    
    if (roleFilter) {
        roleFilter.addEventListener('change', filterInactiveUsers);
    }
}

function filterInactiveUsers() {
    const searchTerm = document.getElementById('inactive-table-search')?.value.toLowerCase() || '';
    const roleFilter = document.getElementById('filter-inactive-role')?.value || 'all';
    
    let filteredData = inactiveUsersData;
    
    // Filter by search term
    if (searchTerm) {
        filteredData = filteredData.filter(user => 
            user.firstName.toLowerCase().includes(searchTerm) ||
            user.lastName.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm)
        );
    }
    
    // Filter by role
    if (roleFilter !== 'all') {
        filteredData = filteredData.filter(user => user.role === roleFilter);
    }
    
    // Temporarily update data for display
    const originalData = inactiveUsersData;
    inactiveUsersData = filteredData;
    currentInactivePage = 1;
    displayInactiveUsers();
    inactiveUsersData = originalData; // Restore original data
}

// Initialize inactive users search when section loads
document.addEventListener('DOMContentLoaded', function() {
    setupInactiveUsersSearch();
});

// ============ TEST DATA CLEANUP FUNCTIONS ============

// Identify Test Teachers
async function identifyTestTeachers() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/test-teachers`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to identify test teachers');
        }

        const data = await response.json();
        const testTeachers = data.data || [];
        
        if (testTeachers.length === 0) {
            alert('No test teacher data found!');
            return;
        }

        // Display results
        let message = `Found ${testTeachers.length} potential test teacher(s):\n\n`;
        testTeachers.forEach((teacher, index) => {
            message += `${index + 1}. ${teacher.firstName} ${teacher.lastName}\n`;
            message += `   Email: ${teacher.email}\n`;
            message += `   Reason: ${teacher.reason}\n\n`;
        });
        
        message += 'Would you like to remove all identified test teachers?';
        
        if (confirm(message)) {
            cleanupTestTeachers();
        }

    } catch (error) {
        console.error('Error identifying test teachers:', error);
        alert('Failed to identify test teachers. Please try again.');
    }
}

// Cleanup Test Teachers
async function cleanupTestTeachers() {
    const finalConfirmation = confirm(
        '⚠️ FINAL WARNING ⚠️\n\n' +
        'This will PERMANENTLY DELETE all identified test teacher data!\n\n' +
        'This action CANNOT be undone.\n\n' +
        'Are you absolutely sure you want to continue?'
    );
    
    if (!finalConfirmation) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/admin/cleanup-test-teachers`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ confirm: true })
        });

        if (!response.ok) {
            throw new Error('Failed to cleanup test teachers');
        }

        const data = await response.json();
        alert(`${data.message}\n\nDeleted: ${data.deletedCount} teacher records`);
        
        // Refresh all relevant sections
        loadTeacherStats();
        loadTeachersTable();
        loadDashboardStats();
        loadInactiveUsers();

    } catch (error) {
        console.error('Error cleaning up test teachers:', error);
        alert('Failed to cleanup test teachers. Please try again.');
    }
}

// Add cleanup button to teachers section
function addTestDataCleanupButton() {
    const teachersSection = document.getElementById('teachers-section');
    if (!teachersSection) return;
    
    // Check if button already exists
    if (document.getElementById('cleanup-test-data-btn')) return;
    
    // Find the header actions area
    const headerRight = teachersSection.querySelector('.header-right .header-icons');
    if (headerRight) {
        const cleanupBtn = document.createElement('button');
        cleanupBtn.id = 'cleanup-test-data-btn';
        cleanupBtn.className = 'btn btn-warning';
        cleanupBtn.style.cssText = 'margin-right: 10px; padding: 8px 12px; font-size: 12px; background: #ff9800; color: white; border: none; border-radius: 5px; cursor: pointer;';
        cleanupBtn.innerHTML = '<i class="fas fa-broom"></i> Cleanup Test Data';
        cleanupBtn.onclick = identifyTestTeachers;
        
        // Insert before the first icon
        headerRight.insertBefore(cleanupBtn, headerRight.firstChild);
    }
}

// Teacher ID validation function
function validateTeacherIdInput(event) {
    const input = event.target;
    const value = input.value.trim().toUpperCase();
    const container = input.parentElement;
    
    // Remove existing validation message
    const existingMessage = container.querySelector('.validation-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Remove existing styling
    input.style.borderColor = '';
    input.style.backgroundColor = '';
    
    if (value.length === 0) {
        return; // Don't validate empty input
    }
    
    let isValid = true;
    let message = '';
    
    // Check if starts with TT
    if (!value.startsWith('TT')) {
        isValid = false;
        message = 'Teacher ID must start with "TT"';
    }
    // Check minimum length
    else if (value.length < 5) {
        isValid = false;
        message = 'Teacher ID must be at least 5 characters (TT + 3 more)';
    }
    // Check for valid characters after TT
    else if (!/^TT[A-Za-z0-9]{3,}$/.test(value)) {
        isValid = false;
        message = 'Teacher ID can only contain letters and numbers after "TT"';
    }
    
    // Apply validation styling and message
    if (!isValid) {
        input.style.borderColor = '#dc3545';
        input.style.backgroundColor = '#fff5f5';
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'validation-message';
        messageDiv.style.cssText = `
            color: #dc3545;
            font-size: 12px;
            margin-top: 4px;
            display: flex;
            align-items: center;
        `;
        messageDiv.innerHTML = `<i class="fas fa-exclamation-circle" style="margin-right: 4px;"></i>${message}`;
        container.appendChild(messageDiv);
    } else {
        input.style.borderColor = '#28a745';
        input.style.backgroundColor = '#f8fff8';
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'validation-message';
        messageDiv.style.cssText = `
            color: #28a745;
            font-size: 12px;
            margin-top: 4px;
            display: flex;
            align-items: center;
        `;
        messageDiv.innerHTML = `<i class="fas fa-check-circle" style="margin-right: 4px;"></i>Valid teacher ID format`;
        container.appendChild(messageDiv);
    }
    
    // Convert to uppercase automatically
    if (input.value !== value) {
        input.value = value;
    }
}

