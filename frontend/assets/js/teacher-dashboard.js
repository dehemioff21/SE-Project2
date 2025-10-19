// Teacher Dashboard JavaScript

// Calendar functionality
function generateCalendar() {
    const calendarDates = document.getElementById('calendarDates');
    if (!calendarDates) return;
    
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
        
        // Add event markers for specific dates (15th and 23rd)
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

// Quick Access Card interactions
function initializeQuickCards() {
    const cards = Array.from(document.querySelectorAll('.teacher-quick-access .tqa-card'));
    if (!cards.length) return;

    const compactToggle = document.getElementById('tqaCompactToggle');
    const grid = document.querySelector('.tqa-grid');
    if (compactToggle && grid) {
        compactToggle.addEventListener('click', () => {
            const pressed = compactToggle.getAttribute('aria-pressed') === 'true';
            compactToggle.setAttribute('aria-pressed', String(!pressed));
            grid.classList.toggle('compact', !pressed);
        });
    }

    // Demo refresh to randomly change badge counts
    const refreshBtn = document.getElementById('tqaRefresh');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            refreshBtn.classList.add('spinning');
            setTimeout(()=> refreshBtn.classList.remove('spinning'), 900);
            cards.forEach(c => {
                const badge = c.querySelector('.tqa-badge');
                if (!badge) return;
                const key = badge.dataset.badge;
                if (key === 'teachers') return; // keep percentage static
                if (key === 'assignments' || key === 'lessons') {
                    badge.textContent = Math.floor(Math.random()*7)+1;
                } else if (key === 'messages') {
                    badge.textContent = Math.floor(Math.random()*5);
                } else if (key === 'attendance') {
                    badge.textContent = Math.floor(Math.random()*3);
                }
            });
        });
    }

    const activate = (card) => {
        cards.forEach(c => c.classList.toggle('active', c===card));
        // placeholder for scroll/navigation
        const target = card.dataset.target;
        const anchor = document.getElementById(target);
        if (anchor) anchor.scrollIntoView({behavior:'smooth', block:'start'});
    };

    // Ripple + activation
    cards.forEach(card => {
        card.addEventListener('click', () => {
            if (!card.querySelector('.ripple-layer')) {
                const layer = document.createElement('span');
                layer.className='ripple-layer';
                card.appendChild(layer);
            }
            const layer = card.querySelector('.ripple-layer');
            layer.classList.remove('run');
            void layer.offsetWidth; // restart animation
            layer.classList.add('run');
            activate(card);
        });
        card.addEventListener('keydown', (e)=>{
            if (e.key==='Enter' || e.key===' ') { e.preventDefault(); card.click(); }
        });
    });

    // Arrow key navigation (left/right)
    document.addEventListener('keydown', (e)=>{
        if (!cards.includes(document.activeElement)) return;
        const idx = cards.indexOf(document.activeElement);
        if (e.key==='ArrowRight') { e.preventDefault(); cards[(idx+1)%cards.length].focus(); }
        if (e.key==='ArrowLeft') { e.preventDefault(); cards[(idx-1+cards.length)%cards.length].focus(); }
    });
}

// Progress rings animation
function animateProgressRings() {
    const progressRings = document.querySelectorAll('.progress-ring');
    
    progressRings.forEach(ring => {
        const progress = ring.dataset.progress || 85;
        const percentage = parseInt(progress);
        
        // Animate the progress ring
        ring.style.background = `conic-gradient(#ff8c42 0% ${percentage}%, #e0e0e0 ${percentage}% 100%)`;
    });
}

// Gallery interactions
function initializeGallery() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach((item, index) => {
        // Add background colors for demo
        const colors = ['#ff8c42', '#4285f4', '#34a853', '#ea4335', '#fbbc04', '#9c27b0'];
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
    if (!contactForm) return;
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const name = this.querySelector('input[placeholder*="Name"]').value;
        const email = this.querySelector('input[placeholder="Email"]').value;
        const subject = this.querySelector('input[placeholder="Subject"]').value;
        const message = this.querySelector('textarea').value;
        
        // Simple validation
        if (!name || !email || !subject || !message) {
            showNotification('Please fill in all fields', 'error');
            return;
        }
        
        if (!isValidEmail(email)) {
            showNotification('Please enter a valid email address', 'error');
            return;
        }
        
        // Simulate form submission
        const submitBtn = this.querySelector('.send-btn');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;
        
        setTimeout(() => {
            showNotification('Message sent successfully!', 'success');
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
            const section = this.closest('.lesson-plan-section, .gallery-section');
            
            if (section && section.classList.contains('lesson-plan-section')) {
                // Add more lesson items
                const lessonList = section.querySelector('.lesson-list');
                for (let i = 0; i < 3; i++) {
                    const newLesson = document.createElement('div');
                    newLesson.className = 'lesson-item';
                    newLesson.innerHTML = `
                        <div class="lesson-indicator"></div>
                        <div class="lesson-content">
                            <h4>Advanced Algorithm</h4>
                            <p>April 2023</p>
                        </div>
                    `;
                    lessonList.appendChild(newLesson);
                }
                this.textContent = this.textContent === 'View More' ? 'Show Less' : 'View More';
            } else if (section && section.classList.contains('gallery-section')) {
                // Add more gallery items
                const galleryGrid = section.querySelector('.gallery-grid');
                for (let i = 0; i < 6; i++) {
                    const newItem = document.createElement('div');
                    newItem.className = 'gallery-item';
                    const colors = ['#ff8c42', '#4285f4', '#34a853', '#ea4335', '#fbbc04', '#9c27b0'];
                    newItem.style.background = colors[Math.floor(Math.random() * colors.length)];
                    galleryGrid.appendChild(newItem);
                    
                    // Add click event to new item
                    newItem.addEventListener('click', function() {
                        this.style.transform = 'scale(0.95)';
                        setTimeout(() => {
                            this.style.transform = 'scale(1.05)';
                            setTimeout(() => {
                                this.style.transform = 'scale(1)';
                            }, 150);
                        }, 150);
                    });
                }
                this.textContent = this.textContent === 'View More' ? 'Show Less' : 'View More';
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
        border-radius: 12px;
        box-shadow: 0 8px 25px rgba(0,0,0,0.15);
        z-index: 1000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
        font-weight: 500;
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
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Load teacher profile data
async function loadTeacherProfile() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.log('No token found, redirecting to login');
            window.location.href = '../../login.html';
            return;
        }

        console.log('Loading teacher profile for dashboard with token:', token);

        const response = await fetch(`${API_BASE_URL}/api/teacher/profile`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Teacher profile API response status:', response.status);

        if (!response.ok) {
            if (response.status === 401) {
                console.log('Unauthorized, removing token and redirecting to login');
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                localStorage.removeItem('teacherProfile');
                localStorage.removeItem('userRole');
                window.location.href = '../../login.html';
                return;
            }
            throw new Error(`Failed to load profile: ${response.status}`);
        }

        const data = await response.json();
        console.log('Teacher profile API response data:', data);

        if (data.success && data.data && data.data.teacher) {
            const teacher = data.data.teacher;
            
            // Validate that the API response matches any cached user data
            const cachedUser = localStorage.getItem('user');
            if (cachedUser) {
                try {
                    const cached = JSON.parse(cachedUser);
                    if (cached._id !== teacher._id) {
                        console.log('Cached user ID does not match API response, clearing cache');
                        localStorage.removeItem('user');
                        localStorage.removeItem('teacherProfile');
                    }
                } catch (e) {
                    console.log('Error parsing cached user, clearing cache');
                    localStorage.removeItem('user');
                    localStorage.removeItem('teacherProfile');
                }
            }
            
            populateTeacherDashboard(teacher);
            console.log('Teacher dashboard populated with user data');
            try {
                localStorage.setItem('teacherProfile', JSON.stringify(teacher));
                if (localStorage.getItem('userRole') === 'teacher') {
                    localStorage.setItem('user', JSON.stringify(teacher));
                }
            } catch (_) {}
        } else {
            console.error('Invalid response format for teacher dashboard:', data);
        }

    } catch (error) {
        console.error('Load teacher profile error:', error);
        // Removed popup notification to prevent refresh error messages
        // showNotification('Failed to load profile data', 'error');
    }
}

// Populate dashboard with teacher data
function populateTeacherDashboard(teacher) {
    console.log('🎯 TEACHER DASHBOARD: Starting population with data:', teacher);
    console.log('🎯 TEACHER DASHBOARD: Profile data:', teacher.profile);
    
    // Update header profile
    const userName = document.getElementById('userName');
    const fullName = `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim();
    if (userName) {
        userName.textContent = fullName || 'Teacher';
        console.log('🎯 TEACHER DASHBOARD: Updated userName to:', fullName);
    } else {
        console.warn('🎯 TEACHER DASHBOARD: userName element not found!');
    }
    
    // Handle profile picture - use uploaded avatar or default icon
    const profileAvatar = document.getElementById('profileAvatar');
    console.log('🎯 TEACHER DASHBOARD: profileAvatar element found:', !!profileAvatar);
    
    if (profileAvatar) {
        const avatarSrc = teacher.profile?.avatar || teacher.profilePhoto;
        console.log('🎯 TEACHER DASHBOARD: Avatar source check:', {
            'profile.avatar': teacher.profile?.avatar,
            'profilePhoto': teacher.profilePhoto,
            'final avatarSrc': avatarSrc
        });
        
                        const setInitialsFallback = () => {
                                const firstLetter = (teacher.firstName?.[0] || 'T').toUpperCase();
                                const svg = `
                                        <svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'>
                                            <defs>
                                                <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
                                                    <stop offset='0%' stop-color='#4CAF50'/>
                                                    <stop offset='100%' stop-color='#2e7d32'/>
                                                </linearGradient>
                                            </defs>
                                            <rect rx='20' ry='20' width='40' height='40' fill='url(#g)'/>
                                            <text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle'
                                                        font-family='Poppins, Arial, sans-serif' font-size='18' fill='white'>${firstLetter}</text>
                                        </svg>`;
                                const defaultAvatar = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
                                profileAvatar.src = defaultAvatar;
                                console.log('🎯 TEACHER DASHBOARD: ✅ Using default teacher avatar with initial:', firstLetter);
                        };

                        if (avatarSrc) {
                                // Use uploaded profile picture
                                profileAvatar.src = avatarSrc;
                                // If the provided URL fails, fallback to initials avatar
                                profileAvatar.onerror = () => setInitialsFallback();
                                console.log('🎯 TEACHER DASHBOARD: ✅ Using uploaded profile picture:', avatarSrc);
                        } else {
                                setInitialsFallback();
                        }
    } else {
        console.error('🎯 TEACHER DASHBOARD: ❌ profileAvatar element not found!');
    }
    
    console.log('🎯 TEACHER DASHBOARD: Population completed successfully');
}

// Update teacher profile information (legacy function - now loads from API)
function updateTeacherProfile() {
    // Load real teacher profile data from API
    loadTeacherProfile();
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

// Initialize all functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Hydrate header instantly from cached user profile if role matches
    try {
        const role = localStorage.getItem('userRole');
        if (role === 'teacher') {
            const raw = localStorage.getItem('teacherProfile') || localStorage.getItem('user');
            if (raw) {
                const cached = JSON.parse(raw);
                const nameEl = document.getElementById('userName');
                if (nameEl) {
                    const fullName = (`${cached.firstName || ''} ${cached.lastName || ''}`.trim()) || cached.fullName || 'Teacher';
                    nameEl.textContent = fullName;
                }
                const avatarEl = document.getElementById('profileAvatar');
                if (avatarEl) {
                    const src = (cached.profile && cached.profile.avatar) || cached.profilePhoto;
                    if (src) avatarEl.src = src;
                }
            }
        }
    } catch (_) {}
    generateCalendar();
    initializeQuickCards();
    animateProgressRings();
    initializeGallery();
    initializeContactForm();
    initializeViewMoreButtons();
    updateTeacherProfile();
    
    // Removed welcome popup notification
    // setTimeout(() => {
    //     showNotification('Welcome to Bubby Teacher Dashboard!', 'success');
    // }, 1000);
});

// Handle window resize for responsive behavior
window.addEventListener('resize', function() {
    // Regenerate calendar if needed
    generateCalendar();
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
