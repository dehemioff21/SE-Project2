// Calendar functionality
function generateCalendar() {
    const calendarDates = document.getElementById('calendarDates');
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const today = currentDate.getDate();
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Clear previous dates
    calendarDates.innerHTML = '';
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        const emptyDate = document.createElement('div');
        emptyDate.classList.add('calendar-date');
        calendarDates.appendChild(emptyDate);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateElement = document.createElement('div');
        dateElement.classList.add('calendar-date');
        dateElement.textContent = day;
        
        // Highlight today
        if (day === today) {
            dateElement.classList.add('today');
        }
        
        // Add event markers for specific dates
        if (day === 15 || day === 23) {
            dateElement.classList.add('event');
        }
        
        // Add click event
        dateElement.addEventListener('click', function() {
            // Remove previous selections
            document.querySelectorAll('.calendar-date.selected').forEach(el => {
                el.classList.remove('selected');
            });
            // Add selection to clicked date
            this.classList.add('selected');
        });
        
        calendarDates.appendChild(dateElement);
    }
}

// Menu card interactions
function initializeMenuCards() {
    const menuCards = document.querySelectorAll('.menu-card');
    
    menuCards.forEach(card => {
        card.addEventListener('click', function() {
            const cardTitle = this.querySelector('span').textContent;
            
            // Add ripple effect
            const ripple = document.createElement('div');
            ripple.style.position = 'absolute';
            ripple.style.borderRadius = '50%';
            ripple.style.background = 'rgba(255, 140, 66, 0.3)';
            ripple.style.transform = 'scale(0)';
            ripple.style.animation = 'ripple 0.6s linear';
            ripple.style.left = '50%';
            ripple.style.top = '50%';
            ripple.style.width = '100px';
            ripple.style.height = '100px';
            ripple.style.marginLeft = '-50px';
            ripple.style.marginTop = '-50px';
            
            this.style.position = 'relative';
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
            
            // Log the action (in a real app, this would navigate or open a modal)
            console.log(`Clicked on ${cardTitle}`);
        });
    });
}

// Progress circles animation
function animateProgressCircles() {
    const progressCircles = document.querySelectorAll('.progress-circle');
    
    progressCircles.forEach(circle => {
        const percentage = circle.querySelector('span').textContent;
        const numericPercentage = parseInt(percentage);
        
        // Animate the progress circle
        circle.style.background = `conic-gradient(#ff8c42 0% ${numericPercentage}%, #e0e0e0 ${numericPercentage}% 100%)`;
    });
}

// Gallery interactions
function initializeGallery() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach((item, index) => {
        // Add background images (placeholder)
        const colors = ['#ff8c42', '#4285f4', '#34a853', '#ea4335', '#fbbc04'];
        item.style.background = colors[index % colors.length];
        
        item.addEventListener('click', function() {
            // Add click animation
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1.05)';
                setTimeout(() => {
                    this.style.transform = 'scale(1)';
                }, 150);
            }, 150);
            
            console.log(`Gallery item ${index + 1} clicked`);
        });
    });
}

// Contact form handling
function initializeContactForm() {
    const contactForm = document.querySelector('.contact-form');
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const name = this.querySelector('input[placeholder="Your Name"]').value;
        const email = this.querySelector('input[placeholder="Email"]').value;
        const subject = this.querySelector('input[placeholder="Subject"]').value;
        const message = this.querySelector('textarea').value;
        
        // Simple validation
        if (!name || !email || !subject || !message) {
            alert('Please fill in all fields');
            return;
        }
        
        if (!isValidEmail(email)) {
            alert('Please enter a valid email address');
            return;
        }
        
        // Simulate form submission
        const submitBtn = this.querySelector('.send-btn');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;
        
        setTimeout(() => {
            alert('Message sent successfully!');
            this.reset();
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }, 2000);
    });
}

// Email validation helper
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// View More buttons functionality
function initializeViewMoreButtons() {
    const viewMoreButtons = document.querySelectorAll('.view-more-btn');
    
    viewMoreButtons.forEach(button => {
        button.addEventListener('click', function() {
            const section = this.closest('.lesson-plan, .gallery-section');
            
            if (section.classList.contains('lesson-plan')) {
                // Add more lesson items
                const lessonItems = section.querySelector('.lesson-items');
                for (let i = 0; i < 3; i++) {
                    const newLesson = document.createElement('div');
                    newLesson.className = 'lesson-item';
                    newLesson.innerHTML = `
                        <div class="lesson-color blue"></div>
                        <div class="lesson-content">
                            <h4>Advanced Algorithm</h4>
                            <p>April 2023</p>
                        </div>
                    `;
                    lessonItems.appendChild(newLesson);
                }
                this.textContent = 'Show Less';
            } else if (section.classList.contains('gallery-section')) {
                // Add more gallery items
                const galleryGrid = section.querySelector('.gallery-grid');
                for (let i = 0; i < 6; i++) {
                    const newItem = document.createElement('div');
                    newItem.className = 'gallery-item';
                    galleryGrid.appendChild(newItem);
                }
                this.textContent = 'Show Less';
            }
        });
    });
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Mobile menu toggle
function initializeMobileMenu() {
    // Add mobile menu button if screen is small
    if (window.innerWidth <= 768) {
        const navbar = document.querySelector('.navbar');
        const navMenu = document.querySelector('.nav-menu');
        
        const menuToggle = document.createElement('button');
        menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
        menuToggle.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            display: none;
        `;
        
        if (window.innerWidth <= 768) {
            menuToggle.style.display = 'block';
            navbar.insertBefore(menuToggle, navMenu);
            
            menuToggle.addEventListener('click', function() {
                navMenu.style.display = navMenu.style.display === 'none' ? 'flex' : 'none';
            });
        }
    }
}

// Add ripple effect CSS
const rippleCSS = `
@keyframes ripple {
    to {
        transform: scale(2);
        opacity: 0;
    }
}
`;

const style = document.createElement('style');
style.textContent = rippleCSS;
document.head.appendChild(style);

// Quick access navigation behavior
function setupQuickAccessNavigation() {
    const cards = Array.from(document.querySelectorAll('.navigation-cards .nav-card'));
    if (!cards.length) return;

    const setActive = (target) => {
        cards.forEach(c => {
            const active = c.dataset.section === target;
            c.classList.toggle('active', active);
            c.setAttribute('aria-selected', String(active));
        });
    };

    // Scroll and set active
    window.navigateToSection = function(sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
            setActive(sectionId);
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    // Keyboard support
    cards.forEach(card => {
        card.tabIndex = 0;
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.navigateToSection(card.dataset.section);
            }
        });
    });

    // Hotkeys 1..4
    window.addEventListener('keydown', (e) => {
        if (['1','2','3','4'].includes(e.key) && !/input|textarea/i.test(document.activeElement.tagName)) {
            const idx = parseInt(e.key, 10) - 1;
            if (cards[idx]) {
                e.preventDefault();
                cards[idx].click();
            }
        }
    });
    // Basic click focus styling reset (optional placeholder)
}

// Initialize all functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Only hydrate header from cache if we have a valid token and role
    try {
        const token = localStorage.getItem('token');
        const role = localStorage.getItem('userRole');
        
        if (!token || role !== 'student') {
            console.log('No valid token or wrong role, skipping cache hydration');
            return;
        }
        
        let cached = null;
        // Prefer role-specific cache
        const rawStudent = localStorage.getItem('studentProfile');
        if (rawStudent) {
            try { const obj = JSON.parse(rawStudent); if (!obj.role || obj.role === 'student') cached = obj; } catch (_) {}
        }
        // If not found, consider generic cache but validate role
        if (!cached) {
            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                try {
                    const obj = JSON.parse(rawUser);
                    if (obj && (obj.role === 'student' || !obj.role) && (role === 'student' || !role)) {
                        cached = obj;
                    }
                } catch (_) {}
            }
        }
        if (cached) {
            const nameEl = document.getElementById('userName');
            if (nameEl) {
                const displayName = (`${cached.firstName || ''} ${cached.lastName || ''}`.trim()) || cached.fullName || 'Student';
                nameEl.textContent = displayName;
            }
            const avatarEl = document.getElementById('profileAvatar');
            if (avatarEl) {
                const src = (cached.profile && cached.profile.avatar) || cached.profilePhoto;
                if (src) avatarEl.src = src;
            }
        }
        // If role is missing but cached object is a student, set role to student for future loads
        if (!role && cached && (!cached.role || cached.role === 'student')) {
            try { localStorage.setItem('userRole', 'student'); } catch (_) {}
        }
    } catch (_) {}
    generateCalendar();
    initializeMenuCards();
    animateProgressCircles();
    initializeGallery();
    initializeContactForm();
    initializeViewMoreButtons();
    initializeMobileMenu();
    loadStudentProfile(); // Load student profile data
        // Initialize redesigned quick access metrics
        enhanceQuickAccessInteractivity();
    // Suppress login/refresh welcome notification on dashboard load
    setupQuickAccessNavigation();
});

// Load student profile data
async function loadStudentProfile() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.log('No token found, redirecting to login');
            window.location.href = '../../login.html';
            return;
        }

        console.log('Loading student profile for dashboard with token:', token);

        const response = await fetch(`${API_BASE_URL}/api/student/profile`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Dashboard profile API response status:', response.status);

        if (!response.ok) {
            if (response.status === 401) {
                console.log('Unauthorized, removing token and redirecting to login');
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                localStorage.removeItem('studentProfile');
                localStorage.removeItem('userRole');
                window.location.href = '../../login.html';
                return;
            }
            // If role-restricted or not found, try generic profile endpoint
            if (response.status === 403 || response.status === 404) {
                try {
                    const alt = await fetch(`${API_BASE_URL}/api/auth/profile`, {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                    });
                    if (alt.ok) {
                        const altData = await alt.json();
                        const u = altData && altData.data && altData.data.user;
                        if (u && u.role === 'student') {
                            populateDashboard(u);
                            try {
                                localStorage.setItem('studentProfile', JSON.stringify(u));
                                localStorage.setItem('user', JSON.stringify(u));
                                localStorage.setItem('userRole', 'student');
                            } catch (_) {}
                            return; // success via fallback
                        }
                    }
                } catch (e) { /* ignore fallback error */ }
            }
            throw new Error(`Failed to load profile: ${response.status}`);
        }

        const data = await response.json();
        console.log('Dashboard profile API response data:', data);

        if (data.success && data.data && data.data.student) {
            const student = data.data.student;
            
            // Validate that the API response matches any cached user data
            const cachedUser = localStorage.getItem('user');
            if (cachedUser) {
                try {
                    const cached = JSON.parse(cachedUser);
                    if (cached._id !== student._id) {
                        console.log('Cached user ID does not match API response, clearing cache');
                        localStorage.removeItem('user');
                        localStorage.removeItem('studentProfile');
                    }
                } catch (e) {
                    console.log('Error parsing cached user, clearing cache');
                    localStorage.removeItem('user');
                    localStorage.removeItem('studentProfile');
                }
            }
            
            populateDashboard(student);
            console.log('Dashboard populated with user data');
            // Persist latest student profile for instant hydration on next load
            try {
                if (!student.role) student.role = 'student';
                localStorage.setItem('studentProfile', JSON.stringify(student));
                // Ensure role is consistent
                if (!localStorage.getItem('userRole')) {
                    localStorage.setItem('userRole', 'student');
                }
                // Keep generic 'user' only when active role is student
                if (localStorage.getItem('userRole') === 'student') {
                    localStorage.setItem('user', JSON.stringify(student));
                }
            } catch (_) {}
        } else {
            console.error('Invalid response format for dashboard:', data);
        }

    } catch (error) {
        console.error('Load profile error for dashboard:', error);
        // Removed popup notification to prevent refresh error messages
        // showNotification('Failed to load profile data', 'error');
    }
}

    // Add richer interaction for redesigned quick access
    function enhanceQuickAccessInteractivity() {
        const panel = document.getElementById('quickAccessPanel');
        if (!panel) return;
        const items = Array.from(panel.querySelectorAll('.qa-item'));
        const setActive = (el) => {
            items.forEach(i => i.classList.toggle('active', i === el));
        };
        items.forEach(item => {
            item.addEventListener('click', () => setActive(item));
            item.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
            });
            item.tabIndex = 0;
        });
        // Keyboard arrow navigation
        panel.addEventListener('keydown', e => {
            const idx = items.indexOf(document.activeElement);
            if (idx >= 0) {
                if (['ArrowRight','ArrowDown'].includes(e.key)) {
                    const next = items[(idx + 1) % items.length]; next.focus(); setActive(next); e.preventDefault();
                } else if (['ArrowLeft','ArrowUp'].includes(e.key)) {
                    const prev = items[(idx - 1 + items.length) % items.length]; prev.focus(); setActive(prev); e.preventDefault();
                }
            }
        });
    }

// Populate dashboard with student data
function populateDashboard(student) {
    console.log('Populating dashboard with student data:', student);
    console.log('Student profile data:', student.profile);
    console.log('Student parent details:', student.parentDetails);
    
    // Update header profile
    const userName = document.getElementById('userName');
    const displayName = (`${student.firstName || ''} ${student.lastName || ''}`.trim()) || student.fullName || 'Student';
    if (userName) {
        userName.textContent = displayName;
        console.log('Updated userName to:', displayName);
    }
    
    // Handle profile picture - use uploaded avatar or default icon
    const profileAvatar = document.getElementById('profileAvatar');
    if (profileAvatar) {
        const avatarSrc = student.profile?.avatar || student.profilePhoto;
        if (avatarSrc) {
            // Use uploaded profile picture
            profileAvatar.src = avatarSrc;
            console.log('Profile picture updated in student dashboard:', avatarSrc);
        } else {
            // Use default student icon with first letter of first name
            const defaultAvatar = 'https://via.placeholder.com/40x40/FF6B35/white?text=' + 
                                 encodeURIComponent((student.firstName?.[0] || 'S').toUpperCase());
            profileAvatar.src = defaultAvatar;
            console.log('Using default student avatar with initial:', student.firstName?.[0] || 'S');
        }
    }
    
    console.log('Dashboard population completed');
}

// Handle window resize
window.addEventListener('resize', function() {
    initializeMobileMenu();
});

// Add smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add loading animation
window.addEventListener('load', function() {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
});