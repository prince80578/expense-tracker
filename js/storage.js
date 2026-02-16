/**
 * Storage Management for Expense Tracker
 * Handles all localStorage operations and data management
 */

class ExpenseStorage {
    constructor() {
        this.STORAGE_KEY = 'expenseTracker';
        this.BUDGET_KEY = 'monthlyBudget';
        this.THEME_KEY = 'theme';
        this.initializeStorage();
    }

    /**
     * Initialize storage with default data structure
     */
    initializeStorage() {
        if (!localStorage.getItem(this.STORAGE_KEY)) {
            const defaultData = {
                expenses: [],
                lastId: 0,
                createdAt: new Date().toISOString()
            };
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(defaultData));
        }
    }

    /**
     * Get all data from localStorage
     */
    getData() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            return data ? JSON.parse(data) : { expenses: [], lastId: 0 };
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return { expenses: [], lastId: 0 };
        }
    }

    /**
     * Save data to localStorage
     */
    saveData(data) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            return false;
        }
    }

    /**
     * Get all expenses
     */
    getAllExpenses() {
        const data = this.getData();
        return data.expenses || [];
    }

    /**
     * Add new expense
     */
    addExpense(expenseData) {
        try {
            const data = this.getData();
            const newExpense = {
                id: ++data.lastId,
                title: expenseData.title.trim(),
                amount: parseFloat(expenseData.amount),
                category: expenseData.category,
                date: expenseData.date,
                note: expenseData.note ? expenseData.note.trim() : '',
                createdAt: new Date().toISOString()
            };

            // Validate expense data
            if (!this.validateExpense(newExpense)) {
                throw new Error('Invalid expense data');
            }

            data.expenses.unshift(newExpense); // Add to beginning for latest first
            data.lastId = newExpense.id;
            
            if (this.saveData(data)) {
                return newExpense;
            }
            throw new Error('Failed to save expense');
        } catch (error) {
            console.error('Error adding expense:', error);
            return null;
        }
    }

    /**
     * Update existing expense
     */
    updateExpense(id, expenseData) {
        try {
            const data = this.getData();
            const expenseIndex = data.expenses.findIndex(exp => exp.id === id);
            
            if (expenseIndex === -1) {
                throw new Error('Expense not found');
            }

            const updatedExpense = {
                ...data.expenses[expenseIndex],
                title: expenseData.title.trim(),
                amount: parseFloat(expenseData.amount),
                category: expenseData.category,
                date: expenseData.date,
                note: expenseData.note ? expenseData.note.trim() : '',
                updatedAt: new Date().toISOString()
            };

            // Validate expense data
            if (!this.validateExpense(updatedExpense)) {
                throw new Error('Invalid expense data');
            }

            data.expenses[expenseIndex] = updatedExpense;
            
            if (this.saveData(data)) {
                return updatedExpense;
            }
            throw new Error('Failed to update expense');
        } catch (error) {
            console.error('Error updating expense:', error);
            return null;
        }
    }

    /**
     * Delete expense by ID
     */
    deleteExpense(id) {
        try {
            const data = this.getData();
            const initialLength = data.expenses.length;
            data.expenses = data.expenses.filter(exp => exp.id !== id);
            
            if (data.expenses.length === initialLength) {
                throw new Error('Expense not found');
            }
            
            return this.saveData(data);
        } catch (error) {
            console.error('Error deleting expense:', error);
            return false;
        }
    }

    /**
     * Get expense by ID
     */
    getExpenseById(id) {
        const expenses = this.getAllExpenses();
        return expenses.find(exp => exp.id === id) || null;
    }

    /**
     * Validate expense data
     */
    validateExpense(expense) {
        if (!expense.title || expense.title.trim().length === 0) {
            return false;
        }
        if (!expense.amount || expense.amount <= 0) {
            return false;
        }
        if (!expense.category || expense.category.trim().length === 0) {
            return false;
        }
        if (!expense.date) {
            return false;
        }
        return true;
    }

    /**
     * Get expenses filtered by criteria
     */
    getFilteredExpenses(filters = {}) {
        let expenses = this.getAllExpenses();

        // Filter by search term
        if (filters.search) {
            const searchTerm = filters.search.toLowerCase();
            expenses = expenses.filter(exp => 
                exp.title.toLowerCase().includes(searchTerm) ||
                exp.note.toLowerCase().includes(searchTerm) ||
                exp.category.toLowerCase().includes(searchTerm)
            );
        }

        // Filter by category
        if (filters.category) {
            expenses = expenses.filter(exp => exp.category === filters.category);
        }

        // Filter by date range
        if (filters.dateFrom) {
            expenses = expenses.filter(exp => exp.date >= filters.dateFrom);
        }
        if (filters.dateTo) {
            expenses = expenses.filter(exp => exp.date <= filters.dateTo);
        }

        // Filter by month
        if (filters.month) {
            expenses = expenses.filter(exp => {
                const expenseMonth = new Date(exp.date).toISOString().substring(0, 7);
                return expenseMonth === filters.month;
            });
        }

        // Sort expenses
        if (filters.sortBy) {
            expenses = this.sortExpenses(expenses, filters.sortBy);
        }

        return expenses;
    }

    /**
     * Sort expenses by different criteria
     */
    sortExpenses(expenses, sortBy) {
        const sortedExpenses = [...expenses];
        
        switch (sortBy) {
            case 'date-desc':
                return sortedExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
            case 'date-asc':
                return sortedExpenses.sort((a, b) => new Date(a.date) - new Date(b.date));
            case 'amount-desc':
                return sortedExpenses.sort((a, b) => b.amount - a.amount);
            case 'amount-asc':
                return sortedExpenses.sort((a, b) => a.amount - b.amount);
            case 'title-asc':
                return sortedExpenses.sort((a, b) => a.title.localeCompare(b.title));
            case 'title-desc':
                return sortedExpenses.sort((a, b) => b.title.localeCompare(a.title));
            default:
                return sortedExpenses;
        }
    }

    /**
     * Get expense statistics
     */
    getExpenseStats() {
        const expenses = this.getAllExpenses();
        const today = new Date().toISOString().split('T')[0];
        const currentMonth = new Date().toISOString().substring(0, 7);
        
        const stats = {
            total: 0,
            today: 0,
            thisMonth: 0,
            categoryTotals: {},
            monthlyTotals: {},
            count: expenses.length
        };

        expenses.forEach(expense => {
            const amount = expense.amount;
            stats.total += amount;

            // Today's expenses
            if (expense.date === today) {
                stats.today += amount;
            }

            // This month's expenses
            const expenseMonth = new Date(expense.date).toISOString().substring(0, 7);
            if (expenseMonth === currentMonth) {
                stats.thisMonth += amount;
            }

            // Category totals
            if (!stats.categoryTotals[expense.category]) {
                stats.categoryTotals[expense.category] = 0;
            }
            stats.categoryTotals[expense.category] += amount;

            // Monthly totals
            if (!stats.monthlyTotals[expenseMonth]) {
                stats.monthlyTotals[expenseMonth] = 0;
            }
            stats.monthlyTotals[expenseMonth] += amount;
        });

        return stats;
    }

    /**
     * Get available months from expenses
     */
    getAvailableMonths() {
        const expenses = this.getAllExpenses();
        const months = new Set();
        
        expenses.forEach(expense => {
            const month = new Date(expense.date).toISOString().substring(0, 7);
            months.add(month);
        });
        
        return Array.from(months).sort().reverse();
    }

    /**
     * Export expenses as CSV
     */
    exportToCSV() {
        const expenses = this.getAllExpenses();
        if (expenses.length === 0) {
            return null;
        }

        const headers = ['Date', 'Title', 'Category', 'Amount', 'Note'];
        const csvContent = [
            headers.join(','),
            ...expenses.map(expense => [
                expense.date,
                `"${expense.title}"`,
                expense.category,
                expense.amount,
                `"${expense.note || ''}"`
            ].join(','))
        ].join('\n');

        return csvContent;
    }

    /**
     * Clear all expenses
     */
    clearAllExpenses() {
        try {
            const data = {
                expenses: [],
                lastId: 0,
                clearedAt: new Date().toISOString()
            };
            return this.saveData(data);
        } catch (error) {
            console.error('Error clearing expenses:', error);
            return false;
        }
    }

    /**
     * Budget Management
     */
    setMonthlyBudget(amount) {
        try {
            const budget = {
                amount: parseFloat(amount),
                setAt: new Date().toISOString()
            };
            localStorage.setItem(this.BUDGET_KEY, JSON.stringify(budget));
            return true;
        } catch (error) {
            console.error('Error setting budget:', error);
            return false;
        }
    }

    getMonthlyBudget() {
        try {
            const budget = localStorage.getItem(this.BUDGET_KEY);
            return budget ? JSON.parse(budget) : null;
        } catch (error) {
            console.error('Error getting budget:', error);
            return null;
        }
    }

    /**
     * Theme Management
     */
    setTheme(theme) {
        try {
            localStorage.setItem(this.THEME_KEY, theme);
            return true;
        } catch (error) {
            console.error('Error setting theme:', error);
            return false;
        }
    }

    getTheme() {
        try {
            return localStorage.getItem(this.THEME_KEY) || 'light';
        } catch (error) {
            console.error('Error getting theme:', error);
            return 'light';
        }
    }

    /**
     * Get high-value expenses (above average)
     */
    getHighValueExpenses() {
        const expenses = this.getAllExpenses();
        if (expenses.length === 0) return [];

        const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const averageAmount = totalAmount / expenses.length;
        
        return expenses.filter(exp => exp.amount > averageAmount * 1.5);
    }

    /**
     * Get recent expenses (last 7 days)
     */
    getRecentExpenses(days = 7) {
        const expenses = this.getAllExpenses();
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        const cutoffString = cutoffDate.toISOString().split('T')[0];
        
        return expenses.filter(exp => exp.date >= cutoffString);
    }
}

// Create global instance
window.expenseStorage = new ExpenseStorage();