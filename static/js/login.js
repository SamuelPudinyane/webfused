// Login Page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Form elements
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginFormElement = document.getElementById('loginFormElement');
    const registerFormElement = document.getElementById('registerFormElement');

    // Initialize the page
    init();

    function init() {
        // Add event listeners
        loginFormElement.addEventListener('submit', handleLogin);
        registerFormElement.addEventListener('submit', handleRegister);

        // Add input validation
        addInputValidation();
    }

    // Switch to register form
    window.switchToRegister = function() {
        loginForm.classList.add('slide-out-left');
        loginForm.classList.remove('active');
        
        setTimeout(() => {
            registerForm.classList.add('active');
            registerForm.classList.remove('slide-out-right');
        }, 250);
    };

    // Switch to login form
    window.switchToLogin = function() {
        registerForm.classList.add('slide-out-right');
        registerForm.classList.remove('active');
        
        setTimeout(() => {
            loginForm.classList.add('active');
            loginForm.classList.remove('slide-out-left');
        }, 250);
    };

    // Toggle password visibility
    window.togglePassword = function(inputId) {
        const input = document.getElementById(inputId);
        const toggle = input.nextElementSibling;
        const icon = toggle.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    };

    // Handle login form submission
    function handleLogin(e) {
        e.preventDefault();
        
        const submitBtn = e.target.querySelector('.submit-btn');
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        // Basic validation
        if (!email || !password) {
            showError('Please fill in all fields');
            return;
        }

        // Show loading state
        showLoading(submitBtn);

        // Send login request to backend
        fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        })
        .then(response => response.json())
        .then(data => {
            hideLoading(submitBtn);
            
            if (data.success) {
                showSuccess(data.message);
                
                // Store login success in session storage for navigation update
                sessionStorage.setItem('justLoggedIn', 'true');
                
                setTimeout(() => {
                    window.location.href = data.redirect || '/dashboard';
                }, 1500);
            } else {
                showError(data.message);
            }
        })
        .catch(error => {
            hideLoading(submitBtn);
            showError('Login failed. Please try again.');
            console.error('Login error:', error);
        });
    }

    // Handle register form submission
    function handleRegister(e) {
        e.preventDefault();
        
        const submitBtn = e.target.querySelector('.submit-btn');
        const firstName = document.getElementById('firstName').value;
        const lastName = document.getElementById('lastName').value;
        const email = document.getElementById('registerEmail').value;
        const phone = document.getElementById('phone').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const agreeTerms = document.getElementById('agreeTerms').checked;

        // Validation
        if (!firstName || !lastName || !email || !password || !confirmPassword) {
            showError('Please fill in all required fields');
            return;
        }

        if (password !== confirmPassword) {
            showError('Passwords do not match');
            setInputError('confirmPassword');
            return;
        }

        if (password.length < 8) {
            showError('Password must be at least 8 characters long');
            setInputError('registerPassword');
            return;
        }

        if (!agreeTerms) {
            showError('Please agree to the Terms & Conditions');
            return;
        }

        // Show loading state
        showLoading(submitBtn);

        // Send registration request to backend
        fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                firstName: firstName,
                lastName: lastName,
                email: email,
                phone: phone,
                password: password,
                confirmPassword: confirmPassword
            })
        })
        .then(response => response.json())
        .then(data => {
            hideLoading(submitBtn);
            
            if (data.success) {
                showSuccess(data.message);
                
                // Clear form and switch to login
                setTimeout(() => {
                    e.target.reset();
                    switchToLogin();
                }, 2000);
            } else {
                showError(data.message);
            }
        })
        .catch(error => {
            hideLoading(submitBtn);
            showError('Registration failed. Please try again.');
            console.error('Registration error:', error);
        });
    }

    // Add input validation
    function addInputValidation() {
        const inputs = document.querySelectorAll('input[type="email"], input[type="password"], input[type="text"], input[type="tel"]');
        
        inputs.forEach(input => {
            input.addEventListener('blur', validateInput);
            input.addEventListener('input', clearInputError);
        });
    }

    // Validate individual input
    function validateInput(e) {
        const input = e.target;
        const value = input.value.trim();
        
        clearInputError(e);

        if (input.type === 'email' && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                setInputError(input.id, 'Please enter a valid email address');
                return;
            }
        }

        if (input.type === 'tel' && value) {
            const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
            if (!phoneRegex.test(value.replace(/[\s\-\(\)]/g, ''))) {
                setInputError(input.id, 'Please enter a valid phone number');
                return;
            }
        }

        if (input.type === 'password' && value && input.id === 'registerPassword') {
            if (value.length < 8) {
                setInputError(input.id, 'Password must be at least 8 characters long');
                return;
            }
        }

        if (input.id === 'confirmPassword' && value) {
            const password = document.getElementById('registerPassword').value;
            if (value !== password) {
                setInputError(input.id, 'Passwords do not match');
                return;
            }
        }

        setInputSuccess(input.id);
    }

    // Set input error state
    function setInputError(inputId, message = '') {
        const input = document.getElementById(inputId);
        const wrapper = input.closest('.input-wrapper');
        
        wrapper.classList.add('error');
        wrapper.classList.remove('success');

        // Remove existing error message
        const existingError = wrapper.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }

        // Add error message if provided
        if (message) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
            wrapper.parentNode.appendChild(errorDiv);
        }
    }

    // Set input success state
    function setInputSuccess(inputId) {
        const input = document.getElementById(inputId);
        const wrapper = input.closest('.input-wrapper');
        
        wrapper.classList.add('success');
        wrapper.classList.remove('error');

        // Remove error message
        const existingError = wrapper.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
    }

    // Clear input error state
    function clearInputError(e) {
        const input = e.target;
        const wrapper = input.closest('.input-wrapper');
        
        wrapper.classList.remove('error');

        // Remove error message
        const existingError = wrapper.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
    }

    // Show loading state on button
    function showLoading(button) {
        button.classList.add('loading');
        button.disabled = true;
    }

    // Hide loading state on button
    function hideLoading(button) {
        button.classList.remove('loading');
        button.disabled = false;
    }

    // Show error message
    function showError(message) {
        showNotification(message, 'error');
    }

    // Show success message
    function showSuccess(message) {
        showNotification(message, 'success');
    }

    // Show notification
    function showNotification(message, type = 'info') {
        // Remove existing notifications
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 2rem;
            right: 2rem;
            background: ${type === 'error' ? '#ef4444' : '#10b981'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            z-index: 1000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 300px;
        `;

        // Add to page
        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Auto remove
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 4000);
    }
});