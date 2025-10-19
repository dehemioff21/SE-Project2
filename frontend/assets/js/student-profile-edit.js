// Student Profile Edit JavaScript
class StudentProfileEdit {
    constructor() {
        this.form = document.getElementById('profileEditForm');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.successModal = document.getElementById('successModal');
        this.avatarUpload = document.getElementById('avatarUpload');
        this.currentAvatar = document.getElementById('currentAvatar');
        this.removeAvatarBtn = document.getElementById('removeAvatar');
        
        this.init();
    }

    init() {
        // Prioritize loading admin-entered profile data first
        console.log('Initializing student profile editor - loading admin data first...');
        this.loadUserProfile();
        this.bindEvents();
        this.setupFormValidation();
    }

    bindEvents() {
        this.form.addEventListener('submit', this.handleFormSubmit.bind(this));
        this.avatarUpload.addEventListener('change', this.handleAvatarChange.bind(this));
        this.removeAvatarBtn.addEventListener('click', this.handleRemoveAvatar.bind(this));
        
        // Add click event to avatar for upload
        this.currentAvatar.addEventListener('click', () => {
            this.avatarUpload.click();
        });
    }

    async loadUserProfile() {
        try {
            this.showLoading();
            
            const token = localStorage.getItem('token');
            if (!token) {
                console.log('No authentication token found, redirecting to login');
                window.location.href = '../../login.html';
                return;
            }

            console.log('Loading student profile data entered by admin...');
            this.showAdminDataNotification();

            const response = await fetch(`${API_BASE_URL}/api/student/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            console.log('API Response Status:', response.status);

            if (!response.ok) {
                if (response.status === 401) {
                    console.log('Unauthorized access, clearing token and redirecting');
                    localStorage.removeItem('token');
                    window.location.href = '../../login.html';
                    return;
                }
                throw new Error(`Failed to load profile: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Complete student data from admin registration:', data);
            
            if (data.success && data.data && data.data.student) {
                console.log('Populating form with admin-entered student details');
                this.populateForm(data.data.student);
                this.originalData = { ...data.data.student };
                console.log('Form successfully populated with existing data');
            } else {
                console.error('Invalid response structure:', data);
                throw new Error(data.message || 'Invalid response from server');
            }

        } catch (error) {
            console.error('Error loading student profile:', error);
            // Removed popup notification to prevent refresh error messages
            // this.showNotification('Failed to load your profile data. Please refresh the page.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    populateForm(userData) {
        console.log('Populating form with admin-entered data:', userData);
        
        // Display notification about admin-entered data
        this.showAdminDataLoadedNotification();
        
        // Show admin data indicator
        const adminIndicator = document.getElementById('adminDataIndicator');
        if (adminIndicator) {
            adminIndicator.style.display = 'block';
        }
        
        // Basic information - Display admin-entered details at the top
        const firstName = userData.firstName || '';
        const lastName = userData.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim();
        
        console.log('Setting basic information (from admin registration):', { firstName, lastName, fullName });
        
        document.getElementById('firstName').value = firstName;
        document.getElementById('lastName').value = lastName;
        
        // Handle date of birth
        if (userData.dateOfBirth) {
            const formattedDate = new Date(userData.dateOfBirth).toISOString().split('T')[0];
            document.getElementById('dateOfBirth').value = formattedDate;
            console.log('Date of birth set:', formattedDate);
        }
        
        // Student email (if provided by admin)
        if (userData.email) {
            const emailField = document.getElementById('email');
            if (emailField) {
                emailField.value = userData.email;
                console.log('Email set:', userData.email);
            }
        }
        
        // Profile information
        if (userData.profile) {
            console.log('Setting profile information:', userData.profile);
            
            const nicknameField = document.getElementById('nickname');
            const genderField = document.getElementById('gender');
            const phoneField = document.getElementById('phoneNumber');
            
            if (nicknameField) nicknameField.value = userData.profile.nickname || '';
            if (genderField) genderField.value = userData.profile.gender || 'male';
            if (phoneField) phoneField.value = userData.profile.phoneNumber || '';
            
            // Set profile picture if available
            if (userData.profile.avatar) {
                this.currentAvatar.src = userData.profile.avatar;
                const headerAvatar = document.getElementById('headerAvatar');
                if (headerAvatar) {
                    headerAvatar.src = userData.profile.avatar;
                }
                console.log('Profile picture loaded:', userData.profile.avatar);
            }
        }

        // Parent details - Critical admin-entered information
        if (userData.parentDetails) {
            console.log('Setting parent details entered by admin:', userData.parentDetails);
            
            // Mother's details
            if (userData.parentDetails.mother) {
                const mother = userData.parentDetails.mother;
                console.log('Mother details:', mother);
                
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
            }

            // Father's details
            if (userData.parentDetails.father) {
                const father = userData.parentDetails.father;
                console.log('Father details:', father);
                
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
            }
        }

        // Update header display
        const headerUserName = document.getElementById('headerUserName');
        if (headerUserName) {
            headerUserName.textContent = fullName || 'Student';
        }
        
        console.log('Form population completed - all admin-entered data displayed');
    }

    showAdminDataNotification() {
        // Show a temporary notification that admin data is being loaded
        const notification = document.createElement('div');
        notification.className = 'admin-data-notification';
        notification.innerHTML = `
            <i class="fas fa-info-circle"></i>
            Loading your profile information entered by the administrator...
        `;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4CAF50;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            font-family: 'Poppins', sans-serif;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }

    showAdminDataLoadedNotification() {
        // Show notification that admin data has been loaded
        const notification = document.createElement('div');
        notification.className = 'admin-data-loaded-notification';
        notification.innerHTML = `
            <i class="fas fa-check-circle"></i>
            Profile information from admin registration loaded successfully!
        `;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #2196F3;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            font-family: 'Poppins', sans-serif;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(notification);
        
        // Remove after 4 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 4000);
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        if (!this.validateForm()) {
            return;
        }

        try {
            this.showLoading();

            const formData = this.collectFormData();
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
                this.showSuccessModal();
            } else {
                throw new Error(data.message || 'Failed to update profile');
            }

        } catch (error) {
            console.error('Update profile error:', error);
            this.showNotification('Failed to update profile. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    collectFormData() {
        return {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            dateOfBirth: document.getElementById('dateOfBirth').value || null,
            profile: {
                nickname: document.getElementById('nickname').value.trim(),
                gender: document.getElementById('gender').value,
                phoneNumber: document.getElementById('phoneNumber').value.trim(),
                avatar: this.currentAvatar.src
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

    validateForm() {
        let isValid = true;
        const requiredFields = [
            'firstName', 'lastName', 'motherFullName', 'motherInitials', 
            'motherEmail', 'motherPhone', 'motherWorkPlace',
            'fatherFullName', 'fatherInitials', 'fatherEmail', 
            'fatherPhone', 'fatherWorkPlace'
        ];

        // Clear previous error states
        document.querySelectorAll('.form-group').forEach(group => {
            group.classList.remove('error', 'success');
            const errorMsg = group.querySelector('.error-message');
            if (errorMsg) errorMsg.remove();
        });

        requiredFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            const formGroup = field.closest('.form-group');
            
            if (!field.value.trim()) {
                this.showFieldError(formGroup, 'This field is required');
                isValid = false;
            } else {
                // Validate email fields
                if (fieldId.includes('Email')) {
                    if (!this.isValidEmail(field.value)) {
                        this.showFieldError(formGroup, 'Please enter a valid email address');
                        isValid = false;
                    } else {
                        formGroup.classList.add('success');
                    }
                } else {
                    formGroup.classList.add('success');
                }
            }
        });

        // Validate phone numbers
        const phoneFields = ['motherPhone', 'fatherPhone'];
        phoneFields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            const formGroup = field.closest('.form-group');
            
            if (field.value.trim() && !this.isValidPhone(field.value)) {
                this.showFieldError(formGroup, 'Please enter a valid phone number');
                isValid = false;
            }
        });

        return isValid;
    }

    showFieldError(formGroup, message) {
        formGroup.classList.add('error');
        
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
        // Basic phone validation - allows various formats
        const phoneRegex = /^[\+]?[0-9\s\-\(\)]{7,15}$/;
        return phoneRegex.test(phone);
    }

    handleAvatarChange(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            this.showNotification('Please select a valid image file', 'error');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            this.showNotification('Image size should be less than 5MB', 'error');
            return;
        }

        // Create preview
        const reader = new FileReader();
        reader.onload = (e) => {
            this.currentAvatar.src = e.target.result;
            document.getElementById('headerAvatar').src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    handleRemoveAvatar() {
        // Set to default avatar
        const defaultAvatar = 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=100&h=100&fit=crop&auto=format&q=80';
        this.currentAvatar.src = defaultAvatar;
        document.getElementById('headerAvatar').src = defaultAvatar;
        this.avatarUpload.value = '';
    }

    setupFormValidation() {
        // Real-time validation
        const inputs = document.querySelectorAll('input[required]');
        inputs.forEach(input => {
            input.addEventListener('blur', () => {
                const formGroup = input.closest('.form-group');
                formGroup.classList.remove('error', 'success');
                
                const errorMsg = formGroup.querySelector('.error-message');
                if (errorMsg) errorMsg.remove();

                if (input.value.trim()) {
                    if (input.type === 'email' && !this.isValidEmail(input.value)) {
                        this.showFieldError(formGroup, 'Please enter a valid email address');
                    } else if (input.type === 'tel' && !this.isValidPhone(input.value)) {
                        this.showFieldError(formGroup, 'Please enter a valid phone number');
                    } else {
                        formGroup.classList.add('success');
                    }
                }
            });
        });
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
            background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            max-width: 300px;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Remove after 4 seconds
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

// Modal functions
function closeSuccessModal() {
    document.getElementById('successModal').style.display = 'none';
    // Optionally redirect back to dashboard
    window.location.href = 'student-dashboard.html';
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    new StudentProfileEdit();
    
    // Add fade-in animation to container
    setTimeout(() => {
        document.querySelector('.container').classList.add('fade-in');
    }, 100);
});

// Handle back navigation
window.addEventListener('beforeunload', function(e) {
    const formData = new FormData(document.getElementById('profileEditForm'));
    let hasChanges = false;
    
    for (let [key, value] of formData.entries()) {
        if (value.trim()) {
            hasChanges = true;
            break;
        }
    }
    
    if (hasChanges) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + S to save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        document.getElementById('profileEditForm').dispatchEvent(new Event('submit'));
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        const modal = document.querySelector('.modal[style*="flex"]');
        if (modal) {
            modal.style.display = 'none';
        }
    }
});

// Initialize the profile editor when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('Page loaded - initializing student profile with admin-entered data...');
    window.profileEditor = new StudentProfileEdit();
});