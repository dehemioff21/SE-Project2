// Teacher Profile Management
document.addEventListener('DOMContentLoaded', function() {
    console.log('Teacher Profile page loaded');
    
    // Check authentication
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    console.log('🔍 Authentication check:');
    console.log('  Token:', token ? 'Present' : 'Missing');
    console.log('  User Role:', userRole);
    console.log('  User data:', user);
    
    if (!token) {
        console.log('❌ No token found, redirecting to login');
        alert('Please log in to access your profile');
        window.location.href = '../../login.html';
        return;
    }
    
    if (userRole !== 'teacher') {
        console.log('❌ Wrong role (' + userRole + '), redirecting to login');
        alert('Access denied. This page is for teachers only.');
        window.location.href = '../../login.html';
        return;
    }

    console.log('✅ Authentication successful for teacher');
    
    // Instant hydration from cached profile for better UX
    try {
        let cached = null;
        const rawTeacher = localStorage.getItem('teacherProfile');
        if (rawTeacher) {
            try { cached = JSON.parse(rawTeacher); } catch (_) {}
        }
        if (!cached) {
            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                try {
                    const u = JSON.parse(rawUser);
                    if (u && (u.role === 'teacher' || !u.role)) cached = u;
                } catch (_) {}
            }
        }
        if (cached) {
            populateProfileForm(cached);
            // Ensure role is normalized
            if (!cached.role) {
                try { localStorage.setItem('userRole', 'teacher'); } catch (_) {}
            }
        }
    } catch (_) {}

    // Initialize page
    initializeProfile();
    setupEventListeners();
    loadTeacherProfile();
});

let isEditMode = false;

function initializeProfile() {
    console.log('Initializing teacher profile...');
    
    // Hide loading overlay after a short delay
    setTimeout(() => {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.style.display = 'none';
        }
    }, 500);

    // Set all form fields to readonly initially
    setFormFieldsReadonly(true);
}

function setupEventListeners() {
    // Edit button
    const editBtn = document.getElementById('editBtn');
    const saveBtn = document.getElementById('saveBtn');
    const profileForm = document.getElementById('profileForm');

    if (editBtn) {
        editBtn.addEventListener('click', toggleEditMode);
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', saveProfile);
    }

    if (profileForm) {
        profileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            saveProfile();
        });
    }

    // Photo upload
    const photoUploadArea = document.getElementById('photoUploadArea');
    const photoUpload = document.getElementById('photoUpload');

    if (photoUploadArea && photoUpload) {
        photoUploadArea.addEventListener('click', () => {
            if (isEditMode) {
                photoUpload.click();
            }
        });

        photoUpload.addEventListener('change', handlePhotoUpload);
    }

    // Success modal
    const successModal = document.getElementById('successModal');
    const closeBtn = successModal?.querySelector('.close');
    const continueBtn = successModal?.querySelector('.btn-primary');

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            successModal.style.display = 'none';
        });
    }

    if (continueBtn) {
        continueBtn.addEventListener('click', () => {
            successModal.style.display = 'none';
        });
    }
}

async function loadTeacherProfile() {
    console.log('Loading teacher profile...');
    
    try {
        const token = localStorage.getItem('token');
        console.log('🔑 Token found:', token ? 'YES' : 'NO');
        console.log('🔑 Token preview:', token ? token.substring(0, 20) + '...' : 'null');
        
        if (!token) {
            console.error('❌ No token found in localStorage');
            showError('Please log in to access your profile');
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/api/teacher/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Profile response status:', response.status);
        console.log('Profile response headers:', Object.fromEntries(response.headers.entries()));

        if (response.ok) {
            const result = await response.json();
            console.log('Teacher profile API response:', result);
            
            // Extract teacher data from API response format: { data: { teacher: {...} } }
            const teacherData = result.data?.teacher || result.data || result;
            console.log('Extracted teacher data:', teacherData);
            
            // Cache for instant hydration across reloads
            try {
                localStorage.setItem('teacherProfile', JSON.stringify(teacherData));
                if (localStorage.getItem('userRole') === 'teacher') {
                    localStorage.setItem('user', JSON.stringify(teacherData));
                }
            } catch (_) {}
            
            populateProfileForm(teacherData);
        } else {
            const errorData = await response.json();
            console.error('❌ Failed to load profile:', errorData);
            console.error('❌ Response status:', response.status);
            console.error('❌ Response statusText:', response.statusText);
            
            if (response.status === 403) {
                showError('Access denied. You need teacher privileges to view this page.');
            } else if (response.status === 401) {
                showError('Authentication failed. Please log in again.');
            } else {
                showError(errorData.message || 'Failed to load profile data');
            }
        }
    } catch (error) {
        console.error('Error loading teacher profile:', error);
        showError('Error loading profile data');
    }
}

function populateProfileForm(teacherData) {
    console.log('Populating teacher profile form with:', teacherData);

    // Personal Information - all name fields are independent (like initialWithName)
    setFieldValue('firstName', teacherData.firstName);
    setFieldValue('lastName', teacherData.lastName);
    setFieldValue('fullName', teacherData.fullName);
    setFieldValue('initialWithName', teacherData.initialWithName);
    setFieldValue('email', teacherData.email);
    
    // Phone number from multiple possible locations
    const phoneNumber = teacherData.phoneNumber || teacherData.phone || (teacherData.profile && teacherData.profile.phoneNumber);
    setFieldValue('phone', phoneNumber);
    
    // Date of birth
    if (teacherData.dateOfBirth) {
        const date = new Date(teacherData.dateOfBirth);
        setFieldValue('dateOfBirth', date.toISOString().split('T')[0]);
    }
    
    // Address from multiple possible locations
    const address = teacherData.address || (teacherData.profile && teacherData.profile.address);
    setFieldValue('address', address);
    
    // Gender handling (same as student logic)
    const gender = teacherData.gender || (teacherData.profile && teacherData.profile.gender);
    if (gender) {
        const genderRadio = document.querySelector(`input[name="gender"][value="${gender}"]`);
        if (genderRadio) {
            genderRadio.checked = true;
        }
    }

    // Professional/Education Information - check both direct fields and profile fields
    setFieldValue('university', teacherData.university || (teacherData.profile && teacherData.profile.university));
    setFieldValue('degree', teacherData.degree || (teacherData.profile && teacherData.profile.degree));
    
    // Handle education dates
    if (teacherData.startDate || (teacherData.profile && teacherData.profile.startDate)) {
        const startDate = teacherData.startDate || teacherData.profile.startDate;
        if (startDate) {
            const date = new Date(startDate);
            setFieldValue('startDate', date.toISOString().split('T')[0]);
        }
    }
    
    if (teacherData.endDate || (teacherData.profile && teacherData.profile.endDate)) {
        const endDate = teacherData.endDate || teacherData.profile.endDate;
        if (endDate) {
            const date = new Date(endDate);
            setFieldValue('endDate', date.toISOString().split('T')[0]);
        }
    }
    
    // Work experience and workplace
    setFieldValue('experience', teacherData.experience || (teacherData.profile && teacherData.profile.experience));
    setFieldValue('workPlace', teacherData.workPlace || (teacherData.profile && teacherData.profile.workPlace));
    
    // Subject teaching (teacher-specific field)
    setFieldValue('subject', teacherData.subject || (teacherData.profile && teacherData.profile.subject));
    
    // Special notes
    setFieldValue('specialNotes', teacherData.specialNotes || (teacherData.profile && teacherData.profile.specialNotes));

    // Update header information (prefer FirstName LastName, fallback to fullName)
    const headerUserName = document.getElementById('headerUserName');
    if (headerUserName) {
        const displayName = (`${teacherData.firstName || ''} ${teacherData.lastName || ''}`.trim()) || teacherData.fullName || 'Teacher';
        headerUserName.textContent = displayName;
    }

    // Handle profile photo (same as student logic)
    const profilePhoto = teacherData.profilePhoto || (teacherData.profile && teacherData.profile.avatar);
    if (profilePhoto) {
        const currentPhoto = document.getElementById('currentPhoto');
        const headerAvatar = document.getElementById('headerAvatar');
        
        if (currentPhoto) {
            currentPhoto.src = profilePhoto;
        }
        if (headerAvatar) {
            headerAvatar.src = profilePhoto;
        }
        console.log('Teacher profile picture loaded:', profilePhoto);
    }
    
    console.log('Teacher profile form populated successfully');
}

// Helper function to safely set field values (enhanced like student profile)
function setFieldValue(fieldId, value) {
    const field = document.getElementById(fieldId);
    if (field && value !== undefined && value !== null) {
        // Handle different field types
        if (field.type === 'date' && value) {
            // Ensure date is in proper format
            try {
                const date = new Date(value);
                if (!isNaN(date.getTime())) {
                    field.value = date.toISOString().split('T')[0];
                }
            } catch (e) {
                console.log(`Date formatting error for ${fieldId}:`, e);
            }
        } else {
            field.value = value;
        }
        console.log(`Set ${fieldId}:`, value);
    } else if (field) {
        // Clear field if no value
        field.value = '';
    }
}

function toggleEditMode() {
    isEditMode = !isEditMode;
    
    const editBtn = document.getElementById('editBtn');
    const saveBtn = document.getElementById('saveBtn');
    
    if (isEditMode) {
        // Enable editing
        setFormFieldsReadonly(false);
        editBtn.style.display = 'none';
        saveBtn.style.display = 'inline-flex';
        
        // Add edit mode styling
        document.querySelector('.profile-form').classList.add('edit-mode');
        
        console.log('Edit mode enabled');
    } else {
        // Disable editing
        setFormFieldsReadonly(true);
        editBtn.style.display = 'inline-flex';
        saveBtn.style.display = 'none';
        
        // Remove edit mode styling
        document.querySelector('.profile-form').classList.remove('edit-mode');
        
        console.log('Edit mode disabled');
    }
}

function setFormFieldsReadonly(readonly) {
    const formFields = document.querySelectorAll('#profileForm input, #profileForm textarea, #profileForm select');
    
    formFields.forEach(field => {
        if (field.id !== 'teacherId') { // Keep teacher ID always readonly
            field.readOnly = readonly;
            if (readonly) {
                field.setAttribute('readonly', 'readonly');
            } else {
                field.removeAttribute('readonly');
            }
        }
    });

    // Update photo upload area
    const photoUploadArea = document.getElementById('photoUploadArea');
    if (photoUploadArea) {
        if (readonly) {
            photoUploadArea.style.pointerEvents = 'none';
            photoUploadArea.style.opacity = '0.7';
        } else {
            photoUploadArea.style.pointerEvents = 'auto';
            photoUploadArea.style.opacity = '1';
        }
    }
}

async function saveProfile() {
    console.log('Saving teacher profile...');
    
    try {
        const formData = collectFormData();
        console.log('Form data to save:', formData);
        console.log('🏷️ FullName being sent:', formData.fullName);

        const token = localStorage.getItem('token');
        console.log('🔑 Save token found:', token ? 'YES' : 'NO');
        
        if (!token) {
            console.error('❌ No token found for save operation');
            showError('Please log in to save your profile');
            return;
        }

        const response = await fetch(`${API_BASE_URL}/api/teacher/profile`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        console.log('Save response status:', response.status);
        console.log('Save response headers:', Object.fromEntries(response.headers.entries()));

        if (response.ok) {
            const result = await response.json();
            console.log('✅ Profile updated successfully:', result);
            
            // Use server-returned teacher object to update UI and cache
            const updatedTeacher = result?.data?.teacher || null;
            if (updatedTeacher) {
                populateProfileForm(updatedTeacher);
                try {
                    localStorage.setItem('teacherProfile', JSON.stringify(updatedTeacher));
                    localStorage.setItem('userRole', 'teacher');
                    localStorage.setItem('user', JSON.stringify(updatedTeacher));
                } catch (_) {}
            } else {
                // Fallback if server didn't echo object
                try {
                    localStorage.setItem('teacherProfile', JSON.stringify(formData));
                    localStorage.setItem('userRole', 'teacher');
                    localStorage.setItem('user', JSON.stringify(formData));
                } catch (_) {}
            }
            
            // Show success modal
            showSuccessModal();
            
            // Exit edit mode
            toggleEditMode();
            
            // No need to reload - UI already reflects updated data
            
        } else {
            const errorData = await response.json();
            console.error('❌ Failed to save profile:', errorData);
            console.error('❌ Save response status:', response.status);
            console.error('❌ Save response statusText:', response.statusText);
            
            if (response.status === 403) {
                showError('Access denied. You need teacher privileges to update this profile.');
            } else if (response.status === 401) {
                showError('Authentication failed. Please log in again.');
            } else {
                showError(errorData.message || 'Failed to save profile');
            }
        }
    } catch (error) {
        console.error('Error saving teacher profile:', error);
        showError('Error saving profile data');
    }
}

function collectFormData() {
    // Get all fields independently - no automatic relationships
    const firstName = getFieldValue('firstName');
    const lastName = getFieldValue('lastName');
    const fullName = getFieldValue('fullName');
    
    // Get gender from radio button
    const genderRadio = document.querySelector('input[name="gender"]:checked');
    const gender = genderRadio ? genderRadio.value : '';
    
    // Include profile photo if available
    const currentPhoto = document.getElementById('currentPhoto');
    const profilePhoto = currentPhoto ? currentPhoto.src : '';
    
    return {
        firstName: firstName,
        lastName: lastName,
        fullName: fullName,
        initialWithName: getFieldValue('initialWithName'),
        email: getFieldValue('email'),
        phoneNumber: getFieldValue('phone'),
        dateOfBirth: getFieldValue('dateOfBirth'),
        gender: gender,
        address: getFieldValue('address'),
        university: getFieldValue('university'),
        degree: getFieldValue('degree'),
        startDate: getFieldValue('startDate'),
        endDate: getFieldValue('endDate'),
        experience: getFieldValue('experience'),
        workPlace: getFieldValue('workPlace'),
        subject: getFieldValue('subject'),
        specialNotes: getFieldValue('specialNotes'),
        profilePhoto: profilePhoto  // Include uploaded profile photo
    };
}

function getFieldValue(fieldId) {
    const field = document.getElementById(fieldId);
    return field ? field.value.trim() : '';
}

function handlePhotoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
        showError('File size must be less than 5MB');
        return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
        showError('Please select a valid image file');
        return;
    }

    // Preview the image
    const reader = new FileReader();
    reader.onload = function(e) {
        const currentPhoto = document.getElementById('currentPhoto');
        const headerAvatar = document.getElementById('headerAvatar');
        
        if (currentPhoto) {
            currentPhoto.src = e.target.result;
        }
        if (headerAvatar) {
            headerAvatar.src = e.target.result;
        }
    };
    reader.readAsDataURL(file);

    console.log('Photo selected for upload:', file.name);
}

function showSuccessModal() {
    const successModal = document.getElementById('successModal');
    if (successModal) {
        successModal.style.display = 'flex';
    }
}

function showError(message) {
    // Create a simple error notification
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    // Add styles
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff4757;
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 500;
    `;
    
    document.body.appendChild(errorDiv);
    
    // Remove after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
    
    console.error('Error shown to user:', message);
}

// CSS for edit mode (if not already in CSS file)
const editModeStyles = `
    .profile-form.edit-mode input:not([readonly]),
    .profile-form.edit-mode textarea:not([readonly]),
    .profile-form.edit-mode select:not([readonly]) {
        background-color: #fff;
        border-color: #4F46E5;
        box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
    }
    
    .profile-form.edit-mode .form-group.teacher-specific input:not([readonly]),
    .profile-form.edit-mode .form-group.teacher-specific textarea:not([readonly]) {
        background: rgba(255, 255, 255, 0.95);
        border-color: rgba(255, 255, 255, 0.8);
    }
`;

// Add styles to document
const styleSheet = document.createElement('style');
styleSheet.textContent = editModeStyles;
document.head.appendChild(styleSheet);