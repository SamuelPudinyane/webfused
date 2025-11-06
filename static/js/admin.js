// Admin Panel JavaScript
document.addEventListener('DOMContentLoaded', function() {
    console.log('Admin panel loaded');
    initializeAdmin();
});

function initializeAdmin() {
    // Initialize drag and drop
    initializeDragAndDrop();
    
    // Initialize file upload
    initializeFileUpload();
    
    // Initialize table features
    initializeTableFeatures();
    
    // Initialize notifications
    initializeNotifications();
}

// ===================================
// DRAG AND DROP FUNCTIONALITY
// ===================================

function initializeDragAndDrop() {
    const uploadArea = document.getElementById('uploadArea');
    if (!uploadArea) return;

    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    // Highlight drop area when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, unhighlight, false);
    });

    // Handle dropped files
    uploadArea.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function highlight(e) {
    const uploadArea = document.getElementById('uploadArea');
    uploadArea.classList.add('dragover');
}

function unhighlight(e) {
    const uploadArea = document.getElementById('uploadArea');
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFileSelect(files);
}

// ===================================
// FILE UPLOAD FUNCTIONALITY
// ===================================

function initializeFileUpload() {
    const csvFileInput = document.getElementById('csvFile');
    if (csvFileInput) {
        csvFileInput.addEventListener('change', function(e) {
            handleFileSelect(e.target.files);
        });
    }
}

function handleFileSelect(files) {
    if (!files || files.length === 0) {
        showNotification('No files selected', 'warning');
        return;
    }

    // Validate files
    const validFiles = [];
    const allowedTypes = ['text/csv', 'text/plain'];
    const maxSize = 50 * 1024 * 1024; // 50MB

    Array.from(files).forEach(file => {
        // Check file type
        if (!allowedTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.csv')) {
            showNotification(`Invalid file type: ${file.name}. Only CSV files are allowed.`, 'error');
            return;
        }

        // Check file size
        if (file.size > maxSize) {
            showNotification(`File too large: ${file.name}. Maximum size is 50MB.`, 'error');
            return;
        }

        validFiles.push(file);
    });

    if (validFiles.length === 0) {
        return;
    }

    // Upload files
    uploadFiles(validFiles);
}

function uploadFiles(files) {
    const uploadProgress = document.getElementById('uploadProgress');
    const progressFill = document.querySelector('.progress-fill');
    const progressPercentage = document.querySelector('.progress-percentage');
    const progressStatus = document.querySelector('.progress-status');

    if (!uploadProgress) {
        // Fallback for pages without progress bar
        uploadFilesSequentially(files);
        return;
    }

    // Show progress
    uploadProgress.style.display = 'block';
    
    let completed = 0;
    const total = files.length;

    files.forEach((file, index) => {
        uploadSingleFile(file)
            .then(response => {
                completed++;
                const percentage = Math.round((completed / total) * 100);
                
                // Update progress
                progressFill.style.width = percentage + '%';
                progressPercentage.textContent = percentage + '%';
                progressStatus.textContent = `Uploaded ${completed} of ${total} files`;

                if (response.success) {
                    showNotification(`Successfully uploaded: ${file.name}`, 'success');
                } else {
                    showNotification(`Failed to upload ${file.name}: ${response.message}`, 'error');
                }

                // Hide progress when done
                if (completed === total) {
                    setTimeout(() => {
                        uploadProgress.style.display = 'none';
                        resetProgressBar();
                        // Refresh page to show new uploads
                        if (window.location.pathname.includes('/admin')) {
                            setTimeout(() => {
                                window.location.reload();
                            }, 2000);
                        }
                    }, 2000);
                }
            })
            .catch(error => {
                completed++;
                const percentage = Math.round((completed / total) * 100);
                
                progressFill.style.width = percentage + '%';
                progressPercentage.textContent = percentage + '%';
                progressStatus.textContent = `Error uploading ${file.name}`;
                
                showNotification(`Upload failed for ${file.name}: ${error.message}`, 'error');
                
                if (completed === total) {
                    setTimeout(() => {
                        uploadProgress.style.display = 'none';
                        resetProgressBar();
                    }, 3000);
                }
            });
    });
}

function uploadFilesSequentially(files) {
    // For pages without progress bar, upload files one by one
    files.forEach(file => {
        uploadSingleFile(file)
            .then(response => {
                if (response.success) {
                    showNotification(`Successfully uploaded: ${file.name}`, 'success');
                } else {
                    showNotification(`Failed to upload ${file.name}: ${response.message}`, 'error');
                }
            })
            .catch(error => {
                showNotification(`Upload failed for ${file.name}: ${error.message}`, 'error');
            });
    });

    // Refresh after a delay
    setTimeout(() => {
        window.location.reload();
    }, 3000);
}

function uploadSingleFile(file) {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('csvFile', file);

        fetch('/admin/upload', {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => response.json())
        .then(data => {
            resolve(data);
        })
        .catch(error => {
            reject(error);
        });
    });
}

function resetProgressBar() {
    const progressFill = document.querySelector('.progress-fill');
    const progressPercentage = document.querySelector('.progress-percentage');
    const progressStatus = document.querySelector('.progress-status');

    if (progressFill) progressFill.style.width = '0%';
    if (progressPercentage) progressPercentage.textContent = '0%';
    if (progressStatus) progressStatus.textContent = '';
}

// ===================================
// TABLE FUNCTIONALITY
// ===================================

function initializeTableFeatures() {
    // Initialize search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keyup', debounce(filterTable, 300));
    }

    // Initialize select all checkbox
    const selectAllCheckbox = document.getElementById('selectAll');
    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', toggleSelectAll);
    }

    // Initialize row checkboxes
    const rowCheckboxes = document.querySelectorAll('.row-select');
    rowCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateBulkActions);
    });

    // Initialize sorting
    const sortSelect = document.getElementById('sortBy');
    if (sortSelect) {
        sortSelect.addEventListener('change', sortTable);
    }
}

function filterTable() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    const rows = document.querySelectorAll('.upload-row');

    let visibleCount = 0;

    rows.forEach(row => {
        const fileName = row.dataset.name || '';
        const status = row.dataset.status || '';
        
        const matchesSearch = fileName.includes(searchTerm);
        const matchesStatus = !statusFilter || status === statusFilter;
        
        if (matchesSearch && matchesStatus) {
            row.style.display = 'table-row';
            visibleCount++;
        } else {
            row.style.display = 'none';
        }
    });

    // Show/hide empty state
    const emptyRow = document.querySelector('.empty-row');
    if (emptyRow) {
        emptyRow.style.display = visibleCount === 0 ? 'table-row' : 'none';
    }
}

function sortTable() {
    const sortBy = document.getElementById('sortBy').value;
    const tbody = document.querySelector('.uploads-table tbody');
    const rows = Array.from(tbody.querySelectorAll('.upload-row'));

    rows.sort((a, b) => {
        let aValue, bValue;

        switch (sortBy) {
            case 'name_asc':
                aValue = a.dataset.name || '';
                bValue = b.dataset.name || '';
                return aValue.localeCompare(bValue);
                
            case 'name_desc':
                aValue = a.dataset.name || '';
                bValue = b.dataset.name || '';
                return bValue.localeCompare(aValue);
                
            case 'size_asc':
                aValue = parseFloat(a.querySelector('.file-size').textContent) || 0;
                bValue = parseFloat(b.querySelector('.file-size').textContent) || 0;
                return aValue - bValue;
                
            case 'size_desc':
                aValue = parseFloat(a.querySelector('.file-size').textContent) || 0;
                bValue = parseFloat(b.querySelector('.file-size').textContent) || 0;
                return bValue - aValue;
                
            case 'date_asc':
                aValue = new Date(a.querySelector('.date').textContent).getTime();
                bValue = new Date(b.querySelector('.date').textContent).getTime();
                return aValue - bValue;
                
            case 'date_desc':
            default:
                aValue = new Date(a.querySelector('.date').textContent).getTime();
                bValue = new Date(b.querySelector('.date').textContent).getTime();
                return bValue - aValue;
        }
    });

    // Reorder rows
    rows.forEach(row => tbody.appendChild(row));
}

function toggleSelectAll() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.row-select:not([style*="display: none"])');
    
    checkboxes.forEach(checkbox => {
        if (checkbox.closest('.upload-row').style.display !== 'none') {
            checkbox.checked = selectAll.checked;
        }
    });
    
    updateBulkActions();
}

function updateBulkActions() {
    const selected = document.querySelectorAll('.row-select:checked');
    const bulkActions = document.getElementById('bulkActions');
    const selectedCount = document.getElementById('selectedCount');
    
    if (bulkActions && selectedCount) {
        if (selected.length > 0) {
            bulkActions.style.display = 'flex';
            selectedCount.textContent = selected.length;
        } else {
            bulkActions.style.display = 'none';
        }
    }

    // Update select all checkbox state
    const selectAll = document.getElementById('selectAll');
    const visibleCheckboxes = document.querySelectorAll('.row-select:not([style*="display: none"])');
    const checkedVisible = Array.from(visibleCheckboxes).filter(cb => cb.checked && cb.closest('.upload-row').style.display !== 'none');
    
    if (selectAll) {
        if (checkedVisible.length === 0) {
            selectAll.checked = false;
            selectAll.indeterminate = false;
        } else if (checkedVisible.length === visibleCheckboxes.length) {
            selectAll.checked = true;
            selectAll.indeterminate = false;
        } else {
            selectAll.checked = false;
            selectAll.indeterminate = true;
        }
    }
}

function clearSelection() {
    document.querySelectorAll('.row-select').forEach(cb => cb.checked = false);
    const selectAll = document.getElementById('selectAll');
    if (selectAll) {
        selectAll.checked = false;
        selectAll.indeterminate = false;
    }
    updateBulkActions();
}

function confirmBulkDelete() {
    const selected = document.querySelectorAll('.row-select:checked');
    const fileNames = Array.from(selected).map(cb => {
        return cb.closest('tr').querySelector('.file-name').textContent;
    });

    if (confirm(`Are you sure you want to delete ${selected.length} files?\n\nFiles:\n${fileNames.join('\n')}\n\nThis action cannot be undone.`)) {
        // Implement bulk delete functionality
        showNotification('Bulk delete functionality to be implemented', 'info');
    }
}

// ===================================
// NOTIFICATION SYSTEM
// ===================================

function initializeNotifications() {
    // Auto-hide existing flash messages
    setTimeout(() => {
        const flashMessages = document.querySelectorAll('.flash-message');
        flashMessages.forEach(message => {
            fadeOutMessage(message);
        });
    }, 5000);
}

function showNotification(message, type = 'info', duration = 5000) {
    const notification = createNotification(message, type);
    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    // Auto remove
    setTimeout(() => {
        fadeOutMessage(notification);
    }, duration);

    return notification;
}

function createNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const iconMap = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${iconMap[type] || iconMap.info}"></i>
            <span class="notification-message">${message}</span>
            <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 2rem;
        right: 2rem;
        background: ${getNotificationColor(type)};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        z-index: 1000;
        transform: translateX(100%);
        transition: transform 0.3s ease, opacity 0.3s ease;
        max-width: 350px;
        min-width: 250px;
    `;

    notification.querySelector('.notification-content').style.cssText = `
        display: flex;
        align-items: center;
        gap: 0.75rem;
    `;

    notification.querySelector('.notification-message').style.cssText = `
        flex: 1;
        font-weight: 500;
    `;

    notification.querySelector('.notification-close').style.cssText = `
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        padding: 0.25rem;
        border-radius: 4px;
        transition: background 0.2s ease;
        opacity: 0.8;
    `;

    return notification;
}

function getNotificationColor(type) {
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    return colors[type] || colors.info;
}

function fadeOutMessage(message) {
    if (!message || !message.parentNode) return;
    
    message.style.opacity = '0';
    message.style.transform = 'translateX(100%)';
    
    setTimeout(() => {
        if (message.parentNode) {
            message.remove();
        }
    }, 300);
}

// ===================================
// UTILITY FUNCTIONS
// ===================================

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ===================================
// GLOBAL FUNCTIONS FOR TEMPLATES
// ===================================

// These functions are called from the HTML templates
window.handleFileSelect = handleFileSelect;
window.handleBulkUpload = handleFileSelect;
window.clearSelection = clearSelection;
window.confirmBulkDelete = confirmBulkDelete;
window.showNotification = showNotification;

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        handleFileSelect,
        showNotification,
        formatFileSize,
        formatDate
    };
}