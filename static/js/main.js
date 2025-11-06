document.addEventListener('DOMContentLoaded', function() {
    // Initialize page
    init();
    
    const fetchDataBtn = document.getElementById('fetchData');
    const apiResult = document.getElementById('apiResult');
    
    if (fetchDataBtn) {
        fetchDataBtn.addEventListener('click', async function() {
            try {
                // Show loading state
                apiResult.innerHTML = '<p>Loading...</p>';
                fetchDataBtn.disabled = true;
                fetchDataBtn.textContent = 'Loading...';
                
                // Fetch data from API
                const response = await fetch('/api/hello');
                const data = await response.json();
                
                // Display result
                apiResult.innerHTML = `
                    <h4>API Response:</h4>
                    <pre>${JSON.stringify(data, null, 2)}</pre>
                `;
                
            } catch (error) {
                apiResult.innerHTML = `
                    <h4>Error:</h4>
                    <p style="color: #dc3545;">${error.message}</p>
                `;
            } finally {
                // Reset button state
                fetchDataBtn.disabled = false;
                fetchDataBtn.textContent = 'Fetch Data from API';
            }
        });
    }

    // Initialize page functionality
    function init() {
        // Check if we need to update navigation dynamically
        checkLoginStatus();
    }

    // Check login status and update navigation if needed
    async function checkLoginStatus() {
        try {
            const response = await fetch('/api/login-status');
            const data = await response.json();
            
            // Update navigation if needed (for dynamic updates)
            updateNavigation(data.logged_in, data.user_name || '');
        } catch (error) {
            console.error('Error checking login status:', error);
        }
    }

    // Update navigation based on login status
    function updateNavigation(isLoggedIn, userName) {
        const navMenu = document.querySelector('.nav-menu');
        if (!navMenu) return;

        // Only update if the current state doesn't match
        const hasLogoutBtn = document.getElementById('logoutBtn');
        const hasLoginBtn = navMenu.querySelector('a[href*="login"]');

        if (isLoggedIn && !hasLogoutBtn) {
            // User is logged in but navigation shows login - update it
            const loginItem = hasLoginBtn ? hasLoginBtn.parentElement : null;
            if (loginItem) {
                loginItem.innerHTML = '<a href="/dashboard" class="nav-link">DASHBOARD</a>';
                
                const logoutItem = document.createElement('li');
                logoutItem.className = 'nav-item';
                logoutItem.innerHTML = '<a href="#" class="nav-link" id="logoutBtn" onclick="handleLogout()">LOGOUT</a>';
                navMenu.appendChild(logoutItem);
            }
        } else if (!isLoggedIn && hasLogoutBtn) {
            // User is logged out but navigation shows logout - update it
            const logoutItem = hasLogoutBtn.parentElement;
            const dashboardItem = navMenu.querySelector('a[href*="dashboard"]')?.parentElement;
            
            if (logoutItem) logoutItem.remove();
            if (dashboardItem) dashboardItem.remove();
            
            const loginItem = document.createElement('li');
            loginItem.className = 'nav-item';
            loginItem.innerHTML = '<a href="/login" class="nav-link">LOGIN</a>';
            navMenu.appendChild(loginItem);
        }
    }
    
    // Example of POST request function
    async function sendData(data) {
        try {
            const response = await fetch('/api/data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            
            return await response.json();
        } catch (error) {
            console.error('Error sending data:', error);
            throw error;
        }
    }
    
    // Make functions available globally
    window.sendData = sendData;
    window.handleLogout = handleLogout;
    window.showNotification = showNotification;

    // Handle logout functionality
    async function handleLogout() {
        try {
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.textContent = 'Logging out...';
                logoutBtn.style.pointerEvents = 'none';
            }

            const response = await fetch('/api/logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();

            if (data.success) {
                showNotification(data.message, 'success');
                
                // Update navigation immediately
                updateNavigation(false, '');
                
                // Redirect after a short delay
                setTimeout(() => {
                    window.location.href = data.redirect || '/login';
                }, 1500);
            } else {
                showNotification(data.message || 'Logout failed', 'error');
                
                // Reset button state
                if (logoutBtn) {
                    logoutBtn.textContent = 'LOGOUT';
                    logoutBtn.style.pointerEvents = 'auto';
                }
            }
        } catch (error) {
            console.error('Logout error:', error);
            showNotification('Logout failed. Please try again.', 'error');
            
            // Reset button state
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.textContent = 'LOGOUT';
                logoutBtn.style.pointerEvents = 'auto';
            }
        }
    }

    // Show notification function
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
                <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 2rem;
            right: 2rem;
            background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            z-index: 1000;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 300px;
            font-size: 14px;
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