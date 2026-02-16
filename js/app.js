/**
 * Main Application Logic for Expense Tracker
 * Handles UI interactions, form management, and data display
 */

class ExpenseTracker {
    constructor() {
        this.currentEditId = null;
        this.currentFilters = {
            search: '',
            category: '',
            month: '',
            dateFrom: '',
            dateTo: '',
            sortBy: 'date-desc'
        };
        
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        this.setupEventListeners();
        this.loadTheme();
        this.updateDashboard();
        this.loadExpenses();
        this.populateMonthFilter();
        this.setDefaultDate();
        
        // Initialize charts
        setTimeout(() => {
            window.chartManager.initializeCharts();
        }, 100);
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Modal controls
        document.getElementById('addExpenseBtn').addEventListener('click', () => this.openModal());
        document.getElementById('modalClose').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        
        // Form submission
        document.getElementById('expenseForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // Filter controls
        document.getElementById('searchInput').addEventListener('input', (e) => this.handleFilterChange('search', e.target.value));
        document.getElementById('categoryFilter').addEventListener('change', (e) => this.handleFilterChange('category', e.target.value));
        document.getElementById('monthFilter').addEventListener('change', (e) => this.handleFilterChange('month', e.target.value));
        document.getElementById('dateFromFilter').addEventListener('change', (e) => this.handleFilterChange('dateFrom', e.target.value));
        document.getElementById('dateToFilter').addEventListener('change', (e) => this.handleFilterChange('dateTo', e.target.value));
        document.getElementById('sortBy').addEventListener('change', (e) => this.handleFilterChange('sortBy', e.target.value));
        
        // Action buttons
        document.getElementById('exportBtn').addEventListener('click', () => this.exportExpenses());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetAllData());
        
        // Budget modal
        document.getElementById('setBudgetBtn').addEventListener('click', () => this.openBudgetModal());
        document.getElementById('budgetModalClose').addEventListener('click', () => this.closeBudgetModal());
        document.getElementById('budgetCancelBtn').addEventListener('click', () => this.closeBudgetModal());
        document.getElementById('budgetForm').addEventListener('submit', (e) => this.handleBudgetSubmit(e));
        
        // Close modal on outside click
        document.getElementById('expenseModal').addEventListener('click', (e) => {
            if (e.target.id === 'expenseModal') this.closeModal();
        });
        
        document.getElementById('budgetModal').addEventListener('click', (e) => {
            if (e.target.id === 'budgetModal') this.closeBudgetModal();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    /**
     * Handle keyboard shortcuts
     */
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + N: Add new expense
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            this.openModal();
        }
        
        // Escape: Close modals
        if (e.key === 'Escape') {
            this.closeModal();
            this.closeBudgetModal();
        }
    }

    /**
     * Open expense modal for adding/editing
     */
    openModal(expenseId = null) {
        const modal = document.getElementById('expenseModal');
        const form = document.getElementById('expenseForm');
        const title = document.getElementById('modalTitle');
        
        if (expenseId) {
            // Edit mode
            this.currentEditId = expenseId;
            const expense = window.expenseStorage.getExpenseById(expenseId);
            if (expense) {
                title.textContent = 'Edit Expense';
                document.getElementById('expenseTitle').value = expense.title;
                document.getElementById('expenseAmount').value = expense.amount;
                document.getElementById('expenseCategory').value = expense.category;
                document.getElementById('expenseDate').value = expense.date;
                document.getElementById('expenseNote').value = expense.note || '';
            }
        } else {
            // Add mode
            this.currentEditId = null;
            title.textContent = 'Add New Expense';
            form.reset();
            this.setDefaultDate();
        }
        
        modal.classList.add('active');
        document.getElementById('expenseTitle').focus();
    }

    /**
     * Close expense modal
     */
    closeModal() {
        const modal = document.getElementById('expenseModal');
        modal.classList.remove('active');
        this.currentEditId = null;
        document.getElementById('expenseForm').reset();
    }

    /**
     * Handle form submission
     */
    handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = {
            title: document.getElementById('expenseTitle').value,
            amount: document.getElementById('expenseAmount').value,
            category: document.getElementById('expenseCategory').value,
            date: document.getElementById('expenseDate').value,
            note: document.getElementById('expenseNote').value
        };
        
        // Validate form data
        if (!this.validateFormData(formData)) {
            return;
        }
        
        let success = false;
        
        if (this.currentEditId) {
            // Update existing expense
            success = window.expenseStorage.updateExpense(this.currentEditId, formData);
            if (success) {
                this.showNotification('Expense updated successfully!', 'success');
            }
        } else {
            // Add new expense
            success = window.expenseStorage.addExpense(formData);
            if (success) {
                this.showNotification('Expense added successfully!', 'success');
            }
        }
        
        if (success) {
            this.closeModal();
            this.updateDashboard();
            this.loadExpenses();
            this.populateMonthFilter();
            window.chartManager.updateAllCharts();
        } else {
            this.showNotification('Failed to save expense. Please try again.', 'error');
        }
    }

    /**
     * Validate form data
     */
    validateFormData(data) {
        if (!data.title.trim()) {
            this.showNotification('Please enter a title for the expense.', 'error');
            return false;
        }
        
        if (!data.amount || parseFloat(data.amount) <= 0) {
            this.showNotification('Please enter a valid amount greater than 0.', 'error');
            return false;
        }
        
        if (!data.category) {
            this.showNotification('Please select a category.', 'error');
            return false;
        }
        
        if (!data.date) {
            this.showNotification('Please select a date.', 'error');
            return false;
        }
        
        return true;
    }

    /**
     * Set default date to today
     */
    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('expenseDate').value = today;
    }

    /**
     * Update dashboard statistics
     */
    updateDashboard() {
        const stats = window.expenseStorage.getExpenseStats();
        const budget = window.expenseStorage.getMonthlyBudget();
        
        // Update dashboard cards
        document.getElementById('totalExpenses').textContent = '₹' + this.formatCurrency(stats.total);
        document.getElementById('todayExpenses').textContent = '₹' + this.formatCurrency(stats.today);
        document.getElementById('monthExpenses').textContent = '₹' + this.formatCurrency(stats.thisMonth);
        
        // Update budget left
        const budgetLeft = budget ? budget.amount - stats.thisMonth : 0;
        const budgetElement = document.getElementById('budgetLeft');
        budgetElement.textContent = budget ? '₹' + this.formatCurrency(Math.max(0, budgetLeft)) : 'Set Budget';
        
        // Add warning class if over budget
        if (budget && budgetLeft < 0) {
            budgetElement.style.color = 'var(--danger-color)';
        } else {
            budgetElement.style.color = 'var(--primary-color)';
        }
    }

    /**
     * Load and display expenses
     */
    loadExpenses() {
        const expenses = window.expenseStorage.getFilteredExpenses(this.currentFilters);
        const container = document.getElementById('expensesList');
        
        if (expenses.length === 0) {
            container.innerHTML = `
                <div class="no-expenses">
                    <div class="no-expenses-icon">💸</div>
                    <h3>No expenses found</h3>
                    <p>Start tracking your expenses by adding your first expense.</p>
                </div>
            `;
            return;
        }
        
        // Get high-value expenses for highlighting
        const highValueExpenses = window.expenseStorage.getHighValueExpenses();
        const highValueIds = new Set(highValueExpenses.map(exp => exp.id));
        
        container.innerHTML = expenses.map(expense => `
            <div class="expense-item ${highValueIds.has(expense.id) ? 'high-expense' : ''}">
                <div class="expense-info">
                    <div class="expense-title">${this.escapeHtml(expense.title)}</div>
                    <div class="expense-meta">
                        <span class="expense-category">${this.getCategoryIcon(expense.category)} ${expense.category}</span>
                        <span class="expense-date">${this.formatDate(expense.date)}</span>
                        ${expense.note ? `<span class="expense-note">${this.escapeHtml(expense.note)}</span>` : ''}
                    </div>
                </div>
                <div class="expense-amount">₹${this.formatCurrency(expense.amount)}</div>
                <div class="expense-actions">
                    <button class="edit-btn" onclick="app.openModal(${expense.id})">Edit</button>
                    <button class="delete-btn" onclick="app.deleteExpense(${expense.id})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    /**
     * Delete expense
     */
    deleteExpense(id) {
        if (confirm('Are you sure you want to delete this expense?')) {
            const success = window.expenseStorage.deleteExpense(id);
            if (success) {
                this.showNotification('Expense deleted successfully!', 'success');
                this.updateDashboard();
                this.loadExpenses();
                this.populateMonthFilter();
                window.chartManager.updateAllCharts();
            } else {
                this.showNotification('Failed to delete expense. Please try again.', 'error');
            }
        }
    }

    /**
     * Handle filter changes
     */
    handleFilterChange(filterType, value) {
        this.currentFilters[filterType] = value;
        this.loadExpenses();
    }

    /**
     * Populate month filter dropdown
     */
    populateMonthFilter() {
        const months = window.expenseStorage.getAvailableMonths();
        const select = document.getElementById('monthFilter');
        
        // Keep current selection
        const currentValue = select.value;
        
        // Clear and repopulate
        select.innerHTML = '<option value="">All Months</option>';
        
        months.forEach(month => {
            const option = document.createElement('option');
            option.value = month;
            option.textContent = this.formatMonthOption(month);
            select.appendChild(option);
        });
        
        // Restore selection if still valid
        if (months.includes(currentValue)) {
            select.value = currentValue;
        }
    }

    /**
     * Format month option for display
     */
    formatMonthOption(monthString) {
        const [year, month] = monthString.split('-');
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    }

    /**
     * Export expenses to CSV
     */
    exportExpenses() {
        const csvContent = window.expenseStorage.exportToCSV();
        if (!csvContent) {
            this.showNotification('No expenses to export.', 'warning');
            return;
        }
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.showNotification('Expenses exported successfully!', 'success');
    }

    /**
     * Reset all data
     */
    resetAllData() {
        if (confirm('Are you sure you want to delete ALL expenses? This action cannot be undone.')) {
            const success = window.expenseStorage.clearAllExpenses();
            if (success) {
                this.showNotification('All expenses have been cleared.', 'success');
                this.updateDashboard();
                this.loadExpenses();
                this.populateMonthFilter();
                window.chartManager.updateAllCharts();
            } else {
                this.showNotification('Failed to clear expenses. Please try again.', 'error');
            }
        }
    }

    /**
     * Budget modal functions
     */
    openBudgetModal() {
        const modal = document.getElementById('budgetModal');
        const input = document.getElementById('monthlyBudget');
        
        const currentBudget = window.expenseStorage.getMonthlyBudget();
        if (currentBudget) {
            input.value = currentBudget.amount;
        }
        
        modal.classList.add('active');
        input.focus();
    }

    closeBudgetModal() {
        const modal = document.getElementById('budgetModal');
        modal.classList.remove('active');
        document.getElementById('budgetForm').reset();
    }

    handleBudgetSubmit(e) {
        e.preventDefault();
        
        const amount = document.getElementById('monthlyBudget').value;
        if (!amount || parseFloat(amount) <= 0) {
            this.showNotification('Please enter a valid budget amount.', 'error');
            return;
        }
        
        const success = window.expenseStorage.setMonthlyBudget(amount);
        if (success) {
            this.showNotification('Monthly budget set successfully!', 'success');
            this.closeBudgetModal();
            this.updateDashboard();
        } else {
            this.showNotification('Failed to set budget. Please try again.', 'error');
        }
    }

    /**
     * Theme management
     */
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        window.expenseStorage.setTheme(newTheme);
        
        // Update theme toggle icon
        const themeIcon = document.querySelector('.theme-icon');
        themeIcon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
        
        // Update charts after theme change
        setTimeout(() => {
            window.chartManager.updateAllCharts();
        }, 100);
    }

    loadTheme() {
        const savedTheme = window.expenseStorage.getTheme();
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        // Update theme toggle icon
        const themeIcon = document.querySelector('.theme-icon');
        themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }

    /**
     * Utility functions
     */
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN').format(amount);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    getCategoryIcon(category) {
        const icons = {
            'Food': '🍽️',
            'Travel': '✈️',
            'Rent': '🏠',
            'Shopping': '🛍️',
            'Entertainment': '🎬',
            'Medical': '🏥',
            'Others': '📝'
        };
        return icons[category] || '📝';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Show notification
     */
    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => notification.remove());
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        `;
        
        // Add styles
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 16px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            zIndex: '10000',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            minWidth: '300px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            animation: 'slideInRight 0.3s ease-out'
        });
        
        // Set background color based on type
        const colors = {
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#2563eb'
        };
        notification.style.backgroundColor = colors[type] || colors.info;
        
        // Add close functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.style.background = 'none';
        closeBtn.style.border = 'none';
        closeBtn.style.color = 'white';
        closeBtn.style.fontSize = '18px';
        closeBtn.style.cursor = 'pointer';
        closeBtn.style.padding = '0';
        closeBtn.style.marginLeft = 'auto';
        
        closeBtn.addEventListener('click', () => notification.remove());
        
        // Add to document
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease-out';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
    }
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ExpenseTracker();
});