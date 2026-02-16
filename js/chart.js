/**
 * Chart Management for Expense Tracker
 * Handles all chart rendering using HTML5 Canvas
 */

class ChartManager {
    constructor() {
        this.colors = {
            primary: '#2563eb',
            secondary: '#64748b',
            success: '#10b981',
            danger: '#ef4444',
            warning: '#f59e0b',
            info: '#06b6d4',
            purple: '#8b5cf6',
            pink: '#ec4899',
            indigo: '#6366f1',
            teal: '#14b8a6'
        };
        
        this.categoryColors = {
            'Food': '#ef4444',
            'Travel': '#06b6d4',
            'Rent': '#8b5cf6',
            'Shopping': '#ec4899',
            'Entertainment': '#f59e0b',
            'Medical': '#10b981',
            'Others': '#64748b'
        };
    }

    /**
     * Render monthly expenses bar chart
     */
    renderMonthlyChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        if (!data || Object.keys(data).length === 0) {
            this.drawNoDataMessage(ctx, width, height, 'No monthly data available');
            return;
        }

        // Prepare data
        const months = Object.keys(data).sort();
        const values = months.map(month => data[month]);
        const maxValue = Math.max(...values);
        
        if (maxValue === 0) {
            this.drawNoDataMessage(ctx, width, height, 'No expenses recorded');
            return;
        }

        // Chart dimensions
        const padding = 40;
        const chartWidth = width - (padding * 2);
        const chartHeight = height - (padding * 2);
        const barWidth = chartWidth / months.length * 0.7;
        const barSpacing = chartWidth / months.length * 0.3;

        // Draw axes
        ctx.strokeStyle = this.getThemeColor('border');
        ctx.lineWidth = 1;
        
        // Y-axis
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, height - padding);
        ctx.stroke();
        
        // X-axis
        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.stroke();

        // Draw bars
        months.forEach((month, index) => {
            const value = values[index];
            const barHeight = (value / maxValue) * chartHeight;
            const x = padding + (index * (barWidth + barSpacing)) + (barSpacing / 2);
            const y = height - padding - barHeight;

            // Draw bar
            const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
            gradient.addColorStop(0, this.colors.primary);
            gradient.addColorStop(1, this.colors.primary + '80');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);

            // Draw value on top of bar
            ctx.fillStyle = this.getThemeColor('text');
            ctx.font = '12px Inter';
            ctx.textAlign = 'center';
            const valueText = '₹' + this.formatNumber(value);
            ctx.fillText(valueText, x + barWidth / 2, y - 5);

            // Draw month label
            ctx.fillStyle = this.getThemeColor('textSecondary');
            ctx.font = '11px Inter';
            const monthLabel = this.formatMonthLabel(month);
            ctx.fillText(monthLabel, x + barWidth / 2, height - padding + 15);
        });

        // Draw Y-axis labels
        ctx.fillStyle = this.getThemeColor('textSecondary');
        ctx.font = '10px Inter';
        ctx.textAlign = 'right';
        
        const steps = 5;
        for (let i = 0; i <= steps; i++) {
            const value = (maxValue / steps) * i;
            const y = height - padding - (chartHeight / steps) * i;
            ctx.fillText('₹' + this.formatNumber(value), padding - 10, y + 3);
            
            // Draw grid lines
            if (i > 0) {
                ctx.strokeStyle = this.getThemeColor('border') + '40';
                ctx.lineWidth = 0.5;
                ctx.beginPath();
                ctx.moveTo(padding, y);
                ctx.lineTo(width - padding, y);
                ctx.stroke();
            }
        }
    }

    /**
     * Render category distribution pie chart
     */
    renderCategoryChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        if (!data || Object.keys(data).length === 0) {
            this.drawNoDataMessage(ctx, width, height, 'No category data available');
            return;
        }

        // Prepare data
        const categories = Object.keys(data);
        const values = Object.values(data);
        const total = values.reduce((sum, val) => sum + val, 0);
        
        if (total === 0) {
            this.drawNoDataMessage(ctx, width, height, 'No expenses recorded');
            return;
        }

        // Chart dimensions
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2 - 60;

        // Draw pie slices
        let currentAngle = -Math.PI / 2; // Start from top
        
        categories.forEach((category, index) => {
            const value = values[index];
            const sliceAngle = (value / total) * 2 * Math.PI;
            const endAngle = currentAngle + sliceAngle;

            // Draw slice
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentAngle, endAngle);
            ctx.closePath();
            
            const color = this.categoryColors[category] || this.colors.secondary;
            ctx.fillStyle = color;
            ctx.fill();
            
            // Draw slice border
            ctx.strokeStyle = this.getThemeColor('background');
            ctx.lineWidth = 2;
            ctx.stroke();

            // Draw percentage label
            const midAngle = currentAngle + sliceAngle / 2;
            const percentage = ((value / total) * 100).toFixed(1);
            
            if (percentage > 5) { // Only show label if slice is large enough
                const labelX = centerX + Math.cos(midAngle) * (radius * 0.7);
                const labelY = centerY + Math.sin(midAngle) * (radius * 0.7);
                
                ctx.fillStyle = 'white';
                ctx.font = 'bold 12px Inter';
                ctx.textAlign = 'center';
                ctx.fillText(percentage + '%', labelX, labelY);
            }

            currentAngle = endAngle;
        });

        // Draw legend
        this.drawLegend(ctx, categories, values, total, width, height);
    }

    /**
     * Draw legend for pie chart
     */
    drawLegend(ctx, categories, values, total, width, height) {
        const legendX = 20;
        let legendY = height - (categories.length * 25) - 20;
        
        ctx.font = '12px Inter';
        ctx.textAlign = 'left';

        categories.forEach((category, index) => {
            const value = values[index];
            const percentage = ((value / total) * 100).toFixed(1);
            const color = this.categoryColors[category] || this.colors.secondary;

            // Draw color box
            ctx.fillStyle = color;
            ctx.fillRect(legendX, legendY, 12, 12);

            // Draw text
            ctx.fillStyle = this.getThemeColor('text');
            const text = `${category} (${percentage}%)`;
            ctx.fillText(text, legendX + 20, legendY + 9);

            // Draw amount
            ctx.fillStyle = this.getThemeColor('textSecondary');
            ctx.font = '10px Inter';
            const amount = '₹' + this.formatNumber(value);
            ctx.fillText(amount, legendX + 20, legendY + 20);
            ctx.font = '12px Inter';

            legendY += 25;
        });
    }

    /**
     * Draw "no data" message
     */
    drawNoDataMessage(ctx, width, height, message) {
        ctx.fillStyle = this.getThemeColor('textSecondary');
        ctx.font = '14px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(message, width / 2, height / 2);
        
        // Draw icon
        ctx.font = '24px Inter';
        ctx.fillText('📊', width / 2, height / 2 - 30);
    }

    /**
     * Format number for display
     */
    formatNumber(num) {
        if (num >= 100000) {
            return (num / 100000).toFixed(1) + 'L';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toFixed(0);
    }

    /**
     * Format month label
     */
    formatMonthLabel(monthString) {
        const [year, month] = monthString.split('-');
        const monthNames = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
        ];
        return monthNames[parseInt(month) - 1] + ' ' + year.slice(-2);
    }

    /**
     * Get theme-appropriate colors
     */
    getThemeColor(type) {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        
        const colors = {
            text: isDark ? '#f8fafc' : '#1e293b',
            textSecondary: isDark ? '#cbd5e1' : '#64748b',
            background: isDark ? '#0f172a' : '#ffffff',
            border: isDark ? '#334155' : '#e2e8f0'
        };
        
        return colors[type] || colors.text;
    }

    /**
     * Render expense trend chart (line chart)
     */
    renderTrendChart(canvasId, expenses) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        if (!expenses || expenses.length === 0) {
            this.drawNoDataMessage(ctx, width, height, 'No trend data available');
            return;
        }

        // Group expenses by date
        const dailyTotals = {};
        expenses.forEach(expense => {
            const date = expense.date;
            dailyTotals[date] = (dailyTotals[date] || 0) + expense.amount;
        });

        const dates = Object.keys(dailyTotals).sort();
        const values = dates.map(date => dailyTotals[date]);
        const maxValue = Math.max(...values);

        if (maxValue === 0) {
            this.drawNoDataMessage(ctx, width, height, 'No expenses recorded');
            return;
        }

        // Chart dimensions
        const padding = 40;
        const chartWidth = width - (padding * 2);
        const chartHeight = height - (padding * 2);

        // Draw axes
        ctx.strokeStyle = this.getThemeColor('border');
        ctx.lineWidth = 1;
        
        // Y-axis
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, height - padding);
        ctx.stroke();
        
        // X-axis
        ctx.beginPath();
        ctx.moveTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.stroke();

        // Draw line
        ctx.strokeStyle = this.colors.primary;
        ctx.lineWidth = 2;
        ctx.beginPath();

        dates.forEach((date, index) => {
            const value = values[index];
            const x = padding + (index / (dates.length - 1)) * chartWidth;
            const y = height - padding - (value / maxValue) * chartHeight;

            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            // Draw point
            ctx.fillStyle = this.colors.primary;
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, 2 * Math.PI);
            ctx.fill();
        });

        ctx.stroke();
    }

    /**
     * Update all charts with current data
     */
    updateAllCharts() {
        const stats = window.expenseStorage.getExpenseStats();
        
        // Update monthly chart
        this.renderMonthlyChart('monthlyChart', stats.monthlyTotals);
        
        // Update category chart
        this.renderCategoryChart('categoryChart', stats.categoryTotals);
    }

    /**
     * Initialize charts with responsive behavior
     */
    initializeCharts() {
        // Set up canvas sizing
        this.setupResponsiveCanvas('monthlyChart');
        this.setupResponsiveCanvas('categoryChart');
        
        // Initial render
        this.updateAllCharts();
        
        // Update on window resize
        window.addEventListener('resize', () => {
            setTimeout(() => {
                this.setupResponsiveCanvas('monthlyChart');
                this.setupResponsiveCanvas('categoryChart');
                this.updateAllCharts();
            }, 100);
        });
    }

    /**
     * Setup responsive canvas sizing
     */
    setupResponsiveCanvas(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const container = canvas.parentElement;
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        // Set canvas size
        canvas.width = containerWidth;
        canvas.height = Math.max(200, Math.min(400, containerHeight));

        // Set CSS size to prevent scaling
        canvas.style.width = containerWidth + 'px';
        canvas.style.height = canvas.height + 'px';
    }
}

// Create global instance
window.chartManager = new ChartManager();