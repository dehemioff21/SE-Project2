// Student Profile Improved JavaScript
class StudentProfileManager {
    constructor() {
        this.isEditMode = false;
        this.originalData = {};
        this.form = document.getElementById('profileForm');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.successModal = document.getElementById('successModal');
        this.photoUpload = document.getElementById('photoUpload');
        this.currentPhoto = document.getElementById('currentPhoto');
        this.photoUploadArea = document.getElementById('photoUploadArea');
        
        this.init();
    }

    init() {
        // Immediate hydration from cached profile for better UX (role-tolerant)
        try {
            const role = localStorage.getItem('userRole');
            let cached = null;
            const rawStudent = localStorage.getItem('studentProfile');
            if (rawStudent) {
                try { const obj = JSON.parse(rawStudent); if (!obj.role || obj.role === 'student') cached = obj; } catch (_) {}
            }
            if (!cached) {
                const rawUser = localStorage.getItem('user');
                if (rawUser) {
                    try { const obj = JSON.parse(rawUser); if (!obj.role || obj.role === 'student') cached = obj; } catch (_) {}
                }
            }
            if (cached) {
                // Populate UI quickly while API loads
                this.populateProfile(cached);
                this.originalData = { ...cached };
                // Update header avatar/name if present
                const headerName = document.getElementById('headerUserName');
                if (headerName) {
                    const fullName = ((`${cached.firstName || ''} ${cached.lastName || ''}`.trim()) || cached.fullName || 'Student');
                    headerName.textContent = fullName;
                }
                const headerAvatar = document.getElementById('headerAvatar');
                if (headerAvatar) {
                    const src = (cached.profile && cached.profile.avatar) || cached.profilePhoto;
                    if (src) headerAvatar.src = src;
                }
                if (!role) {
                    try { localStorage.setItem('userRole', 'student'); } catch (_) {}
                }
            }
        } catch (_) {}

        this.loadUserProfile();
        this.bindEvents();
        this.setupPhotoUpload();
    }

    bindEvents() {
        // Photo upload events
        this.photoUploadArea.addEventListener('click', () => {
            if (this.isEditMode) {
                this.photoUpload.click();
            }
        });

        this.photoUpload.addEventListener('change', this.handlePhotoChange.bind(this));

        // Drag and drop for photo
        this.photoUploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        this.photoUploadArea.addEventListener('drop', this.handleDrop.bind(this));

        // Form validation
        this.setupFormValidation();

        // Keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyboardShortcuts.bind(this));
    }

    async loadUserProfile() {
        try {
            this.showLoading();
            
            const token = localStorage.getItem('token');
            if (!token) {
                console.log('No token found, redirecting to login');
                window.location.href = '../../login.html';
                return;
            }

            console.log('Loading user profile with token:', token);

            const response = await fetch(`${API_BASE_URL}/api/student/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('Profile API response status:', response.status);

            if (!response.ok) {
                if (response.status === 401) {
                    console.log('Unauthorized, removing token and redirecting to login');
                    localStorage.removeItem('token');
                    window.location.href = '../../login.html';
                    return;
                }
                // Fallback to generic profile if student endpoint not allowed
                if (response.status === 403 || response.status === 404) {
                    try {
                        const alt = await fetch(`${API_BASE_URL}/api/auth/profile`, {
                            method: 'GET',
                            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                        });
                        if (alt.ok) {
                            const altData = await alt.json();
                            const u = altData && altData.data && altData.data.user;
                            if (u && (u.role === 'student' || !u.role)) {
                                this.populateProfile(u);
                                this.originalData = { ...u };
                                try {
                                    if (!u.role) u.role = 'student';
                                    localStorage.setItem('studentProfile', JSON.stringify(u));
                                    localStorage.setItem('userRole', 'student');
                                    localStorage.setItem('user', JSON.stringify(u));
                                } catch (_) {}
                                return; // success via fallback
                            }
                        }
                    } catch (e) { /* ignore */ }
                }
                throw new Error(`Failed to load profile: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Profile API response data:', data);

            if (data.success && data.data && data.data.student) {
                this.populateProfile(data.data.student);
                this.originalData = { ...data.data.student };
                // Persist for future instant hydration (role-scoped)
                try {
                    localStorage.setItem('studentProfile', JSON.stringify(data.data.student));
                    if (localStorage.getItem('userRole') === 'student') {
                        localStorage.setItem('user', JSON.stringify(data.data.student));
                    }
                } catch (_) {}
                console.log('Profile loaded successfully');
            } else {
                console.error('Invalid response format:', data);
                throw new Error(data.message || 'Invalid response format from server');
            }

        } catch (error) {
            console.error('Load profile error:', error);
            // Removed popup notification to prevent refresh error messages
            // this.showNotification('Failed to load profile data. Please refresh the page.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    populateProfile(userData) {
        console.log('Populating profile with user data:', userData);
        console.log('🔍 User fullName from database:', userData.fullName);
        
    // Personal Information - default Full Name to First + Last when not provided
    const first = userData.firstName || '';
    const last = userData.lastName || '';
    const computedFull = (userData.fullName || `${first} ${last}`.trim());
    document.getElementById('firstName').value = first;
    document.getElementById('lastName').value = last;
    document.getElementById('fullName').value = computedFull || '';
        
        console.log('🔍 FullName field set to:', document.getElementById('fullName').value);
        document.getElementById('email').value = userData.email || '';
        
        // Handle date of birth
        if (userData.dateOfBirth) {
            const date = new Date(userData.dateOfBirth);
            document.getElementById('dateOfBirth').value = date.toISOString().split('T')[0];
        }
        
        // Profile fields
        if (userData.profile) {
            document.getElementById('nickname').value = userData.profile.nickname || '';
            document.getElementById('gender').value = userData.profile.gender || 'male';
            document.getElementById('phone').value = userData.profile.phoneNumber || '';
            document.getElementById('grade').value = userData.profile.grade || '';
            document.getElementById('class').value = userData.profile.class || '';
            document.getElementById('school').value = userData.profile.school || '';
            
            // Handle profile picture
            if (userData.profile.avatar) {
                const currentPhoto = document.getElementById('currentPhoto');
                const headerAvatar = document.getElementById('headerAvatar');
                
                currentPhoto.src = userData.profile.avatar;
                if (headerAvatar) {
                    headerAvatar.src = userData.profile.avatar;
                }
                console.log('Profile picture loaded:', userData.profile.avatar);
            }
        }

        // Academic Information
        document.getElementById('studentId').value = userData.indexNo || '';

        // Parent Details - Mother
        if (userData.parentDetails && userData.parentDetails.mother) {
            const mother = userData.parentDetails.mother;
            document.getElementById('motherFullName').value = mother.fullName || '';
            document.getElementById('motherInitials').value = mother.initials || '';
            document.getElementById('motherAddress').value = mother.address || '';
            document.getElementById('motherEmail').value = mother.email || '';
            document.getElementById('motherPhone').value = mother.phone || '';
            document.getElementById('motherWorkPlace').value = mother.workPlace || '';
        }

        // Parent Details - Father
        if (userData.parentDetails && userData.parentDetails.father) {
            const father = userData.parentDetails.father;
            document.getElementById('fatherFullName').value = father.fullName || '';
            document.getElementById('fatherInitials').value = father.initials || '';
            document.getElementById('fatherAddress').value = father.address || '';
            document.getElementById('fatherEmail').value = father.email || '';
            document.getElementById('fatherPhone').value = father.phone || '';
            document.getElementById('fatherWorkPlace').value = father.workPlace || '';
        }

        // Update header display (prefer First Last)
        const headerUserName = document.getElementById('headerUserName');
        if (headerUserName) {
            const displayName = (`${userData.firstName || ''} ${userData.lastName || ''}`.trim()) || userData.fullName || 'Student';
            headerUserName.textContent = displayName;
        }
        
        console.log('Profile population completed');
    }

    setupPhotoUpload() {
        // Photo upload area interactions
        const photoOverlay = document.querySelector('.photo-overlay');
        if (photoOverlay) {
            photoOverlay.style.display = 'none';
        }
    }

    handlePhotoChange(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file
        if (!file.type.startsWith('image/')) {
            this.showNotification('Please select a valid image file', 'error');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            this.showNotification('Image size should be less than 5MB', 'error');
            return;
        }

        // Show preview
        const reader = new FileReader();
        reader.onload = (e) => {
            this.currentPhoto.src = e.target.result;
            document.getElementById('headerAvatar').src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    handleDragOver(e) {
        if (!this.isEditMode) return;
        
        e.preventDefault();
        e.stopPropagation();
        this.photoUploadArea.style.borderColor = '#ff8c42';
    }

    handleDrop(e) {
        if (!this.isEditMode) return;
        
        e.preventDefault();
        e.stopPropagation();
        this.photoUploadArea.style.borderColor = '#dee2e6';

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.photoUpload.files = files;
            this.handlePhotoChange({ target: { files } });
        }
    }

    setupFormValidation() {
        const requiredFields = [
            'firstName', 'lastName', 'motherFullName', 'motherInitials', 
            'motherEmail', 'motherPhone', 'motherWorkPlace',
            'fatherFullName', 'fatherInitials', 'fatherEmail', 
            'fatherPhone', 'fatherWorkPlace'
        ];

        requiredFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) {
                field.addEventListener('blur', () => this.validateField(field));
                field.addEventListener('input', () => this.clearFieldError(field));
            }
        });
    }

    validateField(field) {
        const formGroup = field.closest('.form-group');
        this.clearFieldError(field);

        if (field.hasAttribute('required') && !field.value.trim()) {
            this.showFieldError(formGroup, 'This field is required');
            return false;
        }

        if (field.type === 'email' && field.value && !this.isValidEmail(field.value)) {
            this.showFieldError(formGroup, 'Please enter a valid email address');
            return false;
        }

        if (field.type === 'tel' && field.value && !this.isValidPhone(field.value)) {
            this.showFieldError(formGroup, 'Please enter a valid phone number');
            return false;
        }

        formGroup.classList.add('success');
        return true;
    }

    clearFieldError(field) {
        const formGroup = field.closest('.form-group');
        formGroup.classList.remove('error', 'success');
        const errorMsg = formGroup.querySelector('.error-message');
        if (errorMsg) errorMsg.remove();
    }

    showFieldError(formGroup, message) {
        formGroup.classList.add('error');
        formGroup.classList.remove('success');
        
        const errorMsg = document.createElement('div');
        errorMsg.className = 'error-message';
        errorMsg.textContent = message;
        formGroup.appendChild(errorMsg);
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidPhone(phone) {
        const phoneRegex = /^[\+]?[0-9\s\-\(\)]{7,15}$/;
        return phoneRegex.test(phone);
    }

    validateForm() {
        const requiredFields = [
            'firstName', 'lastName', 'motherFullName', 'motherInitials', 
            'motherEmail', 'motherPhone', 'motherWorkPlace',
            'fatherFullName', 'fatherInitials', 'fatherEmail', 
            'fatherPhone', 'fatherWorkPlace'
        ];

        let isValid = true;

        requiredFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field && !this.validateField(field)) {
                isValid = false;
            }
        });

        return isValid;
    }

    collectFormData() {
        return {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            fullName: document.getElementById('fullName').value.trim(),
            email: document.getElementById('email').value.trim(),
            dateOfBirth: document.getElementById('dateOfBirth').value || null,
            profile: {
                nickname: document.getElementById('nickname').value.trim(),
                gender: document.getElementById('gender').value,
                phoneNumber: document.getElementById('phone').value.trim(),
                grade: document.getElementById('grade').value.trim(),
                class: document.getElementById('class').value.trim(),
                school: document.getElementById('school').value.trim(),
                avatar: this.currentPhoto.src
            },
            parentDetails: {
                mother: {
                    fullName: document.getElementById('motherFullName').value.trim(),
                    initials: document.getElementById('motherInitials').value.trim(),
                    address: document.getElementById('motherAddress').value.trim(),
                    email: document.getElementById('motherEmail').value.trim(),
                    phone: document.getElementById('motherPhone').value.trim(),
                    workPlace: document.getElementById('motherWorkPlace').value.trim()
                },
                father: {
                    fullName: document.getElementById('fatherFullName').value.trim(),
                    initials: document.getElementById('fatherInitials').value.trim(),
                    address: document.getElementById('fatherAddress').value.trim(),
                    email: document.getElementById('fatherEmail').value.trim(),
                    phone: document.getElementById('fatherPhone').value.trim(),
                    workPlace: document.getElementById('fatherWorkPlace').value.trim()
                }
            }
        };
    }

    async saveProfile() {
        if (!this.validateForm()) {
            this.showNotification('Please fix the validation errors before saving', 'error');
            return;
        }

        try {
            this.showLoading();

            const formData = this.collectFormData();
            console.log('Student form data to save:', formData);
            console.log('🏷️ Student FullName being sent:', formData.fullName);
            
            // Debug fullName field specifically
            const fullNameElement = document.getElementById('fullName');
            console.log('🔍 FullName element found:', fullNameElement);
            console.log('🔍 FullName element value:', fullNameElement ? fullNameElement.value : 'ELEMENT NOT FOUND');
            console.log('🔍 FullName element readonly:', fullNameElement ? fullNameElement.readOnly : 'N/A');
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_BASE_URL}/api/student/profile`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                if (response.status === 401) {
                    localStorage.removeItem('token');
                    window.location.href = '../../login.html';
                    return;
                }
                throw new Error('Failed to update profile');
            }

            const data = await response.json();
            if (data.success) {
                this.originalData = formData;
                // Persist updated profile for instant hydration elsewhere (role-scoped)
                try {
                    const updated = { ...this.originalData, role: 'student' };
                    localStorage.setItem('studentProfile', JSON.stringify(updated));
                    localStorage.setItem('user', JSON.stringify(updated));
                    localStorage.setItem('userRole', 'student');
                } catch (_) {}
                this.showSuccessModal();
                this.toggleEditMode(false);
            } else {
                throw new Error(data.message || 'Failed to update profile');
            }

        } catch (error) {
            console.error('Save profile error:', error);
            this.showNotification('Failed to save profile. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + S to save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (this.isEditMode) {
                this.saveProfile();
            }
        }
        
        // Escape to cancel edit mode
        if (e.key === 'Escape' && this.isEditMode) {
            this.toggleEditMode(false);
        }
    }

    showLoading() {
        this.loadingOverlay.style.display = 'flex';
    }

    hideLoading() {
        this.loadingOverlay.style.display = 'none';
    }

    showSuccessModal() {
        this.successModal.style.display = 'flex';
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#17a2b8'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            max-width: 350px;
            font-size: 0.9rem;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }
}

// Global functions for HTML onclick handlers
function toggleEditMode(enable) {
    const manager = window.profileManager;
    if (!manager) return;

    manager.isEditMode = enable;
    
    const viewControls = document.getElementById('viewModeControls');
    const editControls = document.getElementById('editModeControls');
    const formContainer = document.querySelector('.profile-container');
    
    if (enable) {
        // Switch to edit mode
        viewControls.style.display = 'none';
        editControls.style.display = 'flex';
        formContainer.classList.add('edit-mode');
        
        // Enable form fields
        const inputs = document.querySelectorAll('input:not([type="file"]), select');
        inputs.forEach(input => {
            if (input.id !== 'studentId') { // Only keep studentId readonly, allow fullName editing
                input.removeAttribute('readonly');
                input.removeAttribute('disabled');
            }
        });
        
        // Show photo overlay
        const photoOverlay = document.querySelector('.photo-overlay');
        if (photoOverlay) {
            photoOverlay.style.display = 'flex';
        }
        
    } else {
        // Switch to view mode
        viewControls.style.display = 'flex';
        editControls.style.display = 'none';
        formContainer.classList.remove('edit-mode');
        
        // Disable form fields
        const inputs = document.querySelectorAll('input:not([type="file"]), select');
        inputs.forEach(input => {
            if (input.type === 'select-one') {
                input.setAttribute('disabled', 'disabled');
            } else {
                input.setAttribute('readonly', 'readonly');
            }
        });
        
        // Hide photo overlay
        const photoOverlay = document.querySelector('.photo-overlay');
        if (photoOverlay) {
            photoOverlay.style.display = 'none';
        }
        
        // Clear validation states
        document.querySelectorAll('.form-group').forEach(group => {
            group.classList.remove('error', 'success');
            const errorMsg = group.querySelector('.error-message');
            if (errorMsg) errorMsg.remove();
        });
    }
}

function saveProfile() {
    const manager = window.profileManager;
    if (manager) {
        manager.saveProfile();
    }
}

function closeModal() {
    document.getElementById('successModal').style.display = 'none';
}

function logout() {
    localStorage.removeItem('token');
    window.location.href = '../../login.html';
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.profileManager = new StudentProfileManager();
    
    // Add fade-in animation
    setTimeout(() => {
        document.querySelector('.profile-container').classList.add('fade-in');
    }, 100);
});

// Handle mobile sidebar toggle
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('open');
}