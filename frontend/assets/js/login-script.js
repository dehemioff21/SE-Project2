// Resolve API base to current origin so fetch('/api/...') targets the same server.
// If running on file:// the origin will be empty and calls will fail; using window.location.origin
// ensures requests go to the backend serving the frontend.
const API_BASE_URL = (typeof window !== 'undefined' && window.location && window.location.origin) ? window.location.origin : '';
console.log('Using API base:', API_BASE_URL || '(relative)');

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const indexNoInput = document.getElementById('indexNo');
    const passwordInput = document.getElementById('password');
    
    // Check if inputs have autofilled values and preserve them
    // Use multiple timeouts to catch autofill at different stages
    [100, 300, 500].forEach(delay => {
        setTimeout(() => {
            if (indexNoInput && indexNoInput.value && !indexNoInput.dataset.userTyped) {
                // Input has a value but user hasn't typed - likely autofill
                indexNoInput.dataset.autofilled = 'true';
            }
            if (passwordInput && passwordInput.value && !passwordInput.dataset.userTyped) {
                // Input has a value but user hasn't typed - likely autofill
                passwordInput.dataset.autofilled = 'true';
            }
        }, delay);
    });

    // Mark inputs as user-typed robustly (keydown, input, focus) so autofill prevention doesn't
    // accidentally erase real user input on slow devices / mobile IME.
    function markUserTyped() {
        try { this.dataset.userTyped = 'true'; } catch (e) { /* ignore */ }
    }

    indexNoInput.addEventListener('keydown', markUserTyped);
    passwordInput.addEventListener('keydown', markUserTyped);
    indexNoInput.addEventListener('input', markUserTyped);
    passwordInput.addEventListener('input', markUserTyped);
    indexNoInput.addEventListener('focus', markUserTyped);
    passwordInput.addEventListener('focus', markUserTyped);
    
    // Password toggle functionality
    window.togglePassword = function() {
        const passwordField = document.getElementById('password');
        const toggleButton = document.querySelector('.password-toggle');
        
        if (passwordField.type === 'password') {
            passwordField.type = 'text';
            toggleButton.textContent = '🙈';
        } else {
            passwordField.type = 'password';
            toggleButton.textContent = '👁️';
        }
    };
    
    // Form validation
    function validateIndexNo(indexNo) {
        // Simple validation for Index No (can be customized based on your requirements)
        return indexNo && indexNo.length >= 3;
    }
    
    function validateForm() {
        const indexNo = indexNoInput.value.trim();
        const password = passwordInput.value.trim();
        
        // Reset previous styles
        indexNoInput.style.borderColor = '#E0E0E0';
        passwordInput.style.borderColor = '#E0E0E0';
        
        let isValid = true;
        
        if (!indexNo) {
            indexNoInput.style.borderColor = '#E74C3C';
            showError('Please enter your Index No.');
            isValid = false;
        } else if (!validateIndexNo(indexNo)) {
            indexNoInput.style.borderColor = '#E74C3C';
            showError('Please enter a valid Index No (minimum 3 characters).');
            isValid = false;
        }
        
        if (!password) {
            passwordInput.style.borderColor = '#E74C3C';
            showError('Please enter your password.');
            isValid = false;
        } else if (password.length < 4) {
            passwordInput.style.borderColor = '#E74C3C';
            showError('Password must be at least 4 characters long.');
            isValid = false;
        }
        
        return isValid;
    }
    
    function showError(message) {
        // Remove any existing error messages
        const existingError = document.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
        
        // Create new error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.style.cssText = `
            background: #FFE5E5;
            color: #E74C3C;
            padding: 0.8rem;
            border-radius: 8px;
            margin-bottom: 1rem;
            border-left: 4px solid #E74C3C;
            font-size: 0.9rem;
        `;
        errorDiv.textContent = message;
        
        // Insert error message before the form
        loginForm.insertBefore(errorDiv, loginForm.firstChild);
        
        // Remove error message after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }
    
    function showSuccess(message) {
        // Remove any existing messages
        const existingMessage = document.querySelector('.success-message, .error-message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        // Create success message
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.style.cssText = `
            background: #E8F5E8;
            color: #4CAF50;
            padding: 0.8rem;
            border-radius: 8px;
            margin-bottom: 1rem;
            border-left: 4px solid #4CAF50;
            font-size: 0.9rem;
        `;
        successDiv.textContent = message;
        
        // Insert success message before the form
        loginForm.insertBefore(successDiv, loginForm.firstChild);
    }
    
    // Handle form submission
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        if (validateForm()) {
            const identifier = indexNoInput.value.trim(); // Can be email or indexNo
            const password = passwordInput.value.trim();
            
            // Show loading state
            const submitButton = loginForm.querySelector('.login-btn');
            const originalText = submitButton.textContent;
            submitButton.textContent = 'Signing in...';
            submitButton.disabled = true;
            
            // Make API call to backend
            console.log('Making login request with:', { identifier, password: '***' });
            
            fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    identifier: identifier,
                    password: password
                })
            })
            .then(async (response) => {
                // Reset button first
                submitButton.textContent = originalText;
                submitButton.disabled = false;
                
                console.log('Response status:', response.status);
                
                if (!response.ok) {
                    const errorText = await response.text();
                    console.error('Server error response:', errorText);
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const data = await response.json();
                console.log('Login response data:', data);
                
                if (data.success) {
                    showSuccess(`Welcome ${data.data.user.firstName}! Redirecting...`);
                    
                    // Clear any existing cached data to prevent showing wrong user's data
                    localStorage.removeItem('user');
                    localStorage.removeItem('studentProfile');
                    localStorage.removeItem('teacherProfile');
                    localStorage.removeItem('adminProfile');
                    
                    // Save authentication data
                    localStorage.setItem('token', data.data.token);
                    localStorage.setItem('userRole', data.data.user.role);
                    localStorage.setItem('isFirstLogin', data.data.isFirstLogin || false);
                    // Persist user profile for dashboards
                    try {
                        localStorage.setItem('user', JSON.stringify(data.data.user));
                    } catch (e) {
                        console.warn('Could not persist user profile:', e);
                    }
                    
                    // Use the redirectUrl provided by the backend, fallback to role-based routing
                    const redirectUrl = data.data.redirectUrl || getDefaultRedirectUrl(data.data.user.role);
                    
                    setTimeout(() => {
                        window.location.href = redirectUrl;
                    }, 1000);
                } else {
                    showError(data.message || 'Invalid credentials. Please try again.');
                }
            })
            .catch(error => {
                // Reset button
                submitButton.textContent = originalText;
                submitButton.disabled = false;
                
                console.error('Login error:', error);
                
                let errorMessage = 'Login failed. Please try again.';
                if (error.message.includes('Failed to fetch')) {
                    errorMessage = 'Cannot connect to server. Please check if the server is running.';
                } else if (error.message.includes('HTTP 500')) {
                    errorMessage = 'Server error. Please try again in a moment.';
                } else if (error.message.includes('HTTP 401')) {
                    errorMessage = 'Invalid credentials. Please check your ID and password.';
                }
                
                showError(errorMessage);
            });
        }
    });
    
    // Clear any previously stored login identifiers for security
    localStorage.removeItem('rememberLogin');
    localStorage.removeItem('userIdentifier');
    localStorage.removeItem('userIndexNo');
    
    // Add logout function to clear all user data
    window.logout = function() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('studentProfile');
        localStorage.removeItem('teacherProfile');
        localStorage.removeItem('adminProfile');
        localStorage.removeItem('userRole');
        localStorage.removeItem('isFirstLogin');
        window.location.href = '../../login.html';
    };
    
    // Real-time validation
    indexNoInput.addEventListener('blur', function() {
        if (this.value.trim() && !validateIndexNo(this.value.trim())) {
            this.style.borderColor = '#E74C3C';
        } else {
            this.style.borderColor = '#E0E0E0';
        }
    });
    
    passwordInput.addEventListener('input', function() {
        if (this.value.length > 0 && this.value.length < 4) {
            this.style.borderColor = '#E74C3C';
        } else {
            this.style.borderColor = '#E0E0E0';
        }
    });
    
    // Clear error styling on focus
    [indexNoInput, passwordInput].forEach(input => {
        input.addEventListener('focus', function() {
            this.style.borderColor = '#FF8C00';
            const errorMessage = document.querySelector('.error-message');
            if (errorMessage) {
                errorMessage.remove();
            }
        });
    });
});

// Helper function to get default redirect URL based on role
function getDefaultRedirectUrl(role) {
    switch(role) {
        case 'admin':
            return '../../admin-dashboard.html';
        case 'teacher':
            return '../../teacher-dashboard.html';
        case 'student':
            // Redirect to the existing Student Dashboard file
            return '../../student-dashboard.html';
        default:
            return 'index.html';
    }
}