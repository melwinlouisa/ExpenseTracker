/**
 * Subscription Dashboard
 * Provides comprehensive subscription analytics and management interface
 */
class SubscriptionDashboard {
    constructor() {
        this.subscriptionEngine = new SubscriptionIntelligenceEngine();
        this.subscriptionData = null;
        this.charts = {};
    }

    /**
     * Initialize the subscription dashboard
     * @param {Array} accounts - All accounts
     * @param {Array} monthlyReports - Monthly reports with expense data
     */
    async initialize(accounts, monthlyReports) {
        try {
            console.log('🚀 Initializing Subscription Dashboard...');
            
            // Analyze subscriptions
            this.subscriptionData = await this.subscriptionEngine.analyzeSubscriptions(accounts, monthlyReports);
            
            // Render the dashboard
            this.render();
            
            // Initialize charts
            this.initializeCharts();
            
            console.log('✅ Subscription Dashboard initialized successfully');
        } catch (error) {
            console.error('❌ Error initializing Subscription Dashboard:', error);
            this.renderError(error);
        }
    }

    /**
     * Render the subscription dashboard HTML
     */
    render() {
        const { subscriptions, metrics, insights, categories, priceChanges, summary } = this.subscriptionData;

        const dashboardHTML = `
            <div class="subscription-dashboard">
                <!-- Header -->
                <div class="dashboard-header">
                    <div class="dashboard-title">
                        <h1>💳 Subscription Analytics</h1>
                        <p class="dashboard-description">Track recurring payments, analyze costs, and optimize your subscriptions</p>
                    </div>
                    <div class="dashboard-actions">
                        <button id="refresh-subscriptions" class="modern-btn primary">
                            <span class="btn-icon">🔄</span>
                            Refresh Analysis
                        </button>
                        <button id="export-subscription-report" class="modern-btn secondary">
                            <span class="btn-icon">📊</span>
                            Export Report
                        </button>
                    </div>
                </div>

                <!-- Metrics Overview -->
                <div class="subscription-metrics">
                    <div class="metric-card primary">
                        <div class="metric-header">
                            <span class="metric-icon">💰</span>
                            <span class="metric-title">Monthly Cost</span>
                        </div>
                        <div class="metric-main">
                            <span class="metric-number">$${metrics.totalMonthlyCost.toFixed(2)}</span>
                            <span class="metric-subtitle">Total Subscriptions</span>
                        </div>
                    </div>

                    <div class="metric-card secondary">
                        <div class="metric-header">
                            <span class="metric-icon">📈</span>
                            <span class="metric-title">Annual Cost</span>
                        </div>
                        <div class="metric-main">
                            <span class="metric-number">$${metrics.totalAnnualCost.toFixed(2)}</span>
                            <span class="metric-subtitle">Yearly Total</span>
                        </div>
                    </div>

                    <div class="metric-card accent">
                        <div class="metric-header">
                            <span class="metric-icon">📊</span>
                            <span class="metric-title">Active Subscriptions</span>
                        </div>
                        <div class="metric-main">
                            <span class="metric-number">${metrics.activeSubscriptions}</span>
                            <span class="metric-subtitle">of ${metrics.totalSubscriptions} total</span>
                        </div>
                    </div>

                    <div class="metric-card info">
                        <div class="metric-header">
                            <span class="metric-icon">📉</span>
                            <span class="metric-title">YoY Growth</span>
                        </div>
                        <div class="metric-main">
                            <span class="metric-number ${metrics.yoyGrowth >= 0 ? 'positive' : 'negative'}">
                                ${metrics.yoyGrowth >= 0 ? '+' : ''}${metrics.yoyGrowth.toFixed(1)}%
                            </span>
                            <span class="metric-subtitle">Year over Year</span>
                        </div>
                    </div>
                </div>

                <!-- Main Dashboard Grid -->
                <div class="subscription-grid">
                    <!-- Subscription List -->
                    <div class="card subscription-list-card">
                        <div class="card-header">
                            <h3>📋 All Subscriptions</h3>
                            <div class="card-controls">
                                <select id="subscription-filter" class="clean-select">
                                    <option value="all">All Subscriptions</option>
                                    <option value="active">Active Only</option>
                                    <option value="inactive">Inactive Only</option>
                                    <option value="high-cost">High Cost</option>
                                </select>
                            </div>
                        </div>
                        <div class="subscription-list">
                            ${this.renderSubscriptionList(subscriptions)}
                        </div>
                    </div>

                    <!-- Cost Trends Chart -->
                    <div class="card">
                        <div class="card-header">
                            <h3>📈 Cost Trends</h3>
                        </div>
                        <div class="chart-container">
                            <canvas id="subscription-trends-chart"></canvas>
                        </div>
                    </div>

                    <!-- Category Breakdown -->
                    <div class="card">
                        <div class="card-header">
                            <h3>🏷️ Category Breakdown</h3>
                        </div>
                        <div class="chart-container">
                            <canvas id="category-breakdown-chart"></canvas>
                        </div>
                    </div>

                    <!-- Price Changes Alert -->
                    <div class="card price-changes-card">
                        <div class="card-header">
                            <h3>⚠️ Price Changes</h3>
                            <span class="alert-badge ${priceChanges.increases.length > 0 ? 'warning' : 'success'}">
                                ${priceChanges.increases.length} increases detected
                            </span>
                        </div>
                        <div class="price-changes-content">
                            ${this.renderPriceChanges(priceChanges)}
                        </div>
                    </div>

                    <!-- Insights & Recommendations -->
                    <div class="card insights-card">
                        <div class="card-header">
                            <h3>💡 Insights & Recommendations</h3>
                        </div>
                        <div class="insights-content">
                            ${this.renderInsights(insights)}
                        </div>
                    </div>

                    <!-- Subscription ROI Analysis -->
                    <div class="card roi-analysis-card">
                        <div class="card-header">
                            <h3>📊 ROI Analysis by Category</h3>
                        </div>
                        <div class="roi-content">
                            ${this.renderROIAnalysis(categories)}
                        </div>
                    </div>
                </div>
            </div>

            <style>
                .subscription-dashboard {
                    padding: 2rem;
                    max-width: 1400px;
                    margin: 0 auto;
                }

                .subscription-metrics {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                }

                .subscription-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1.5rem;
                }

                .subscription-list-card {
                    grid-column: 1 / -1;
                }

                .subscription-list {
                    max-height: 400px;
                    overflow-y: auto;
                }

                .subscription-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1rem;
                    border-bottom: 1px solid #f1f3f4;
                    transition: background-color 0.2s ease;
                }

                .subscription-item:hover {
                    background-color: #f8f9fa;
                }

                .subscription-info {
                    flex: 1;
                }

                .subscription-name {
                    font-weight: 600;
                    color: #2c3e50;
                    margin-bottom: 0.25rem;
                }

                .subscription-details {
                    font-size: 0.85rem;
                    color: #657786;
                }

                .subscription-cost {
                    text-align: right;
                }

                .subscription-amount {
                    font-weight: 600;
                    font-size: 1.1rem;
                    color: #2c3e50;
                }

                .subscription-frequency {
                    font-size: 0.8rem;
                    color: #657786;
                }

                .subscription-status {
                    padding: 0.25rem 0.5rem;
                    border-radius: 12px;
                    font-size: 0.75rem;
                    font-weight: 500;
                    margin-left: 1rem;
                }

                .status-active {
                    background: #d4edda;
                    color: #155724;
                }

                .status-inactive {
                    background: #f8d7da;
                    color: #721c24;
                }

                .status-high-cost {
                    background: #fff3cd;
                    color: #856404;
                }

                .price-change-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 0.75rem;
                    margin-bottom: 0.5rem;
                    border-radius: 6px;
                    background: #f8f9fa;
                }

                .price-increase {
                    border-left: 4px solid #dc3545;
                }

                .price-decrease {
                    border-left: 4px solid #28a745;
                }

                .price-change-info {
                    flex: 1;
                }

                .price-change-name {
                    font-weight: 600;
                    color: #2c3e50;
                }

                .price-change-details {
                    font-size: 0.85rem;
                    color: #657786;
                }

                .price-change-amount {
                    text-align: right;
                    font-weight: 600;
                }

                .price-increase .price-change-amount {
                    color: #dc3545;
                }

                .price-decrease .price-change-amount {
                    color: #28a745;
                }

                .insight-item {
                    padding: 1rem;
                    margin-bottom: 1rem;
                    border-radius: 8px;
                    border-left: 4px solid;
                }

                .insight-high {
                    background: #fff5f5;
                    border-left-color: #dc3545;
                }

                .insight-medium {
                    background: #fffbf0;
                    border-left-color: #ffc107;
                }

                .insight-low {
                    background: #f0f9ff;
                    border-left-color: #0ea5e9;
                }

                .insight-title {
                    font-weight: 600;
                    color: #2c3e50;
                    margin-bottom: 0.5rem;
                }

                .insight-message {
                    color: #657786;
                    font-size: 0.9rem;
                }

                .roi-category {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1rem;
                    border-bottom: 1px solid #f1f3f4;
                }

                .roi-category-info {
                    flex: 1;
                }

                .roi-category-name {
                    font-weight: 600;
                    color: #2c3e50;
                    text-transform: capitalize;
                }

                .roi-category-details {
                    font-size: 0.85rem;
                    color: #657786;
                }

                .roi-category-cost {
                    text-align: right;
                    font-weight: 600;
                    color: #2c3e50;
                }

                .alert-badge {
                    padding: 0.25rem 0.75rem;
                    border-radius: 12px;
                    font-size: 0.75rem;
                    font-weight: 600;
                }

                .alert-badge.warning {
                    background: #fff3cd;
                    color: #856404;
                }

                .alert-badge.success {
                    background: #d4edda;
                    color: #155724;
                }

                .metric-number.positive {
                    color: #dc3545;
                }

                .metric-number.negative {
                    color: #28a745;
                }

                .chart-container {
                    height: 300px;
                    position: relative;
                }

                @media (max-width: 1024px) {
                    .subscription-metrics {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    .subscription-grid {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .subscription-metrics {
                        grid-template-columns: 1fr;
                    }
                    
                    .dashboard-header {
                        flex-direction: column;
                        gap: 1rem;
                    }
                }
            </style>
        `;

        // Insert into the subscription dashboard panel only, not the entire analytics view
        const subscriptionPanel = document.getElementById('subscriptions-dashboard');
        if (subscriptionPanel) {
            subscriptionPanel.innerHTML = dashboardHTML;
            this.setupEventListeners();
        } else {
            console.error('Subscription dashboard panel not found');
        }
    }

    /**
     * Render subscription list
     */
    renderSubscriptionList(subscriptions) {
        if (subscriptions.length === 0) {
            return '<div class="empty-state">No subscriptions found</div>';
        }

        return subscriptions.map(subscription => {
            const { account, costMetrics, frequency, isActive, trends } = subscription;
            const statusClass = isActive ? 'status-active' : 'status-inactive';
            const statusText = isActive ? 'Active' : 'Inactive';
            
            const isHighCost = costMetrics.estimatedMonthlyCost > 50;
            const additionalStatus = isHighCost ? '<span class="subscription-status status-high-cost">High Cost</span>' : '';

            return `
                <div class="subscription-item" data-subscription="${account.name}">
                    <div class="subscription-info">
                        <div class="subscription-name">${account.name}</div>
                        <div class="subscription-details">
                            ${subscription.category} • ${frequency.detected} • 
                            ${trends.direction === 'increasing' ? '📈' : trends.direction === 'decreasing' ? '📉' : '➡️'} 
                            ${Math.abs(trends.percentageChange).toFixed(1)}%
                        </div>
                    </div>
                    <div class="subscription-cost">
                        <div class="subscription-amount">$${costMetrics.estimatedMonthlyCost.toFixed(2)}</div>
                        <div class="subscription-frequency">/month</div>
                    </div>
                    <span class="subscription-status ${statusClass}">${statusText}</span>
                    ${additionalStatus}
                </div>
            `;
        }).join('');
    }

    /**
     * Render price changes
     */
    renderPriceChanges(priceChanges) {
        const { increases, decreases } = priceChanges;
        
        if (increases.length === 0 && decreases.length === 0) {
            return '<div class="empty-state">No significant price changes detected</div>';
        }

        let html = '';
        
        if (increases.length > 0) {
            html += '<h4>📈 Price Increases</h4>';
            increases.forEach(change => {
                html += `
                    <div class="price-change-item price-increase">
                        <div class="price-change-info">
                            <div class="price-change-name">${change.account}</div>
                            <div class="price-change-details">${change.timespan}</div>
                        </div>
                        <div class="price-change-amount">
                            +${change.percentageChange.toFixed(1)}%<br>
                            <small>$${change.oldAmount.toFixed(2)} → $${change.newAmount.toFixed(2)}</small>
                        </div>
                    </div>
                `;
            });
        }

        if (decreases.length > 0) {
            html += '<h4>📉 Price Decreases</h4>';
            decreases.forEach(change => {
                html += `
                    <div class="price-change-item price-decrease">
                        <div class="price-change-info">
                            <div class="price-change-name">${change.account}</div>
                            <div class="price-change-details">${change.timespan}</div>
                        </div>
                        <div class="price-change-amount">
                            ${change.percentageChange.toFixed(1)}%<br>
                            <small>$${change.oldAmount.toFixed(2)} → $${change.newAmount.toFixed(2)}</small>
                        </div>
                    </div>
                `;
            });
        }

        return html;
    }

    /**
     * Render insights and recommendations
     */
    renderInsights(insights) {
        const { recommendations, summary } = insights;
        
        if (recommendations.length === 0) {
            return '<div class="empty-state">All subscriptions look optimized! 🎉</div>';
        }

        let html = '';
        
        recommendations.forEach(rec => {
            const priorityClass = `insight-${rec.priority}`;
            html += `
                <div class="insight-item ${priorityClass}">
                    <div class="insight-title">${this.getInsightIcon(rec.type)} ${this.getInsightTitle(rec.type)}</div>
                    <div class="insight-message">${rec.message}</div>
                </div>
            `;
        });

        // Add summary
        if (summary.potentialSavings > 0) {
            html += `
                <div class="insight-item insight-high">
                    <div class="insight-title">💰 Potential Savings</div>
                    <div class="insight-message">
                        You could save up to $${summary.potentialSavings.toFixed(2)}/month by optimizing unused subscriptions.
                    </div>
                </div>
            `;
        }

        return html;
    }

    /**
     * Render ROI analysis by category
     */
    renderROIAnalysis(categories) {
        const categoryEntries = Object.entries(categories)
            .filter(([_, data]) => data.count > 0)
            .sort((a, b) => b[1].totalMonthlyCost - a[1].totalMonthlyCost);

        if (categoryEntries.length === 0) {
            return '<div class="empty-state">No category data available</div>';
        }

        return categoryEntries.map(([categoryName, data]) => `
            <div class="roi-category">
                <div class="roi-category-info">
                    <div class="roi-category-name">${this.getCategoryIcon(categoryName)} ${categoryName}</div>
                    <div class="roi-category-details">${data.count} subscriptions • Avg: $${data.averageCost.toFixed(2)}</div>
                </div>
                <div class="roi-category-cost">$${data.totalMonthlyCost.toFixed(2)}/month</div>
            </div>
        `).join('');
    }

    /**
     * Initialize charts
     */
    initializeCharts() {
        this.initializeTrendsChart();
        this.initializeCategoryChart();
    }

    /**
     * Initialize subscription trends chart
     */
    initializeTrendsChart() {
        const ctx = document.getElementById('subscription-trends-chart');
        if (!ctx) return;

        // Prepare data for trends chart
        const { subscriptions } = this.subscriptionData;
        const monthlyData = this.prepareMonthlyTrendData(subscriptions);

        this.charts.trends = new Chart(ctx, {
            type: 'line',
            data: {
                labels: monthlyData.labels,
                datasets: [{
                    label: 'Total Monthly Cost',
                    data: monthlyData.costs,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Initialize category breakdown chart
     */
    initializeCategoryChart() {
        const ctx = document.getElementById('category-breakdown-chart');
        if (!ctx) return;

        const { categories } = this.subscriptionData;
        const categoryData = Object.entries(categories)
            .filter(([_, data]) => data.count > 0)
            .map(([name, data]) => ({
                name: name,
                cost: data.totalMonthlyCost
            }))
            .sort((a, b) => b.cost - a.cost);

        const colors = [
            '#667eea', '#764ba2', '#f093fb', '#f5576c',
            '#4facfe', '#00f2fe', '#43e97b', '#38f9d7'
        ];

        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categoryData.map(item => this.getCategoryIcon(item.name) + ' ' + item.name),
                datasets: [{
                    data: categoryData.map(item => item.cost),
                    backgroundColor: colors.slice(0, categoryData.length),
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    /**
     * Prepare monthly trend data for chart
     */
    prepareMonthlyTrendData(subscriptions) {
        const monthlyTotals = {};
        
        // Aggregate costs by month
        subscriptions.forEach(subscription => {
            subscription.paymentHistory.forEach(payment => {
                const monthKey = `${payment.reportYear}-${payment.reportMonth.toString().padStart(2, '0')}`;
                if (!monthlyTotals[monthKey]) {
                    monthlyTotals[monthKey] = 0;
                }
                monthlyTotals[monthKey] += payment.amount;
            });
        });

        // Sort by date and prepare chart data
        const sortedMonths = Object.keys(monthlyTotals).sort();
        const labels = sortedMonths.map(month => {
            const [year, monthNum] = month.split('-');
            const date = new Date(year, monthNum - 1);
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });
        const costs = sortedMonths.map(month => monthlyTotals[month]);

        return { labels, costs };
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Refresh button
        const refreshBtn = document.getElementById('refresh-subscriptions');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.refresh();
            });
        }

        // Export button
        const exportBtn = document.getElementById('export-subscription-report');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.exportReport();
            });
        }

        // Filter dropdown
        const filterSelect = document.getElementById('subscription-filter');
        if (filterSelect) {
            filterSelect.addEventListener('change', (e) => {
                this.filterSubscriptions(e.target.value);
            });
        }
    }

    /**
     * Filter subscriptions based on selected criteria
     */
    filterSubscriptions(filter) {
        const subscriptionItems = document.querySelectorAll('.subscription-item');
        
        subscriptionItems.forEach(item => {
            const subscriptionName = item.dataset.subscription;
            const subscription = this.subscriptionData.subscriptions.find(sub => sub.account.name === subscriptionName);
            
            let show = true;
            
            switch (filter) {
                case 'active':
                    show = subscription.isActive;
                    break;
                case 'inactive':
                    show = !subscription.isActive;
                    break;
                case 'high-cost':
                    show = subscription.costMetrics.estimatedMonthlyCost > 50;
                    break;
                default:
                    show = true;
            }
            
            item.style.display = show ? 'flex' : 'none';
        });
    }

    /**
     * Refresh subscription analysis
     */
    async refresh() {
        try {
            const refreshBtn = document.getElementById('refresh-subscriptions');
            if (refreshBtn) {
                refreshBtn.innerHTML = '<span class="btn-icon">⏳</span> Refreshing...';
                refreshBtn.disabled = true;
            }

            // Re-fetch data and re-analyze
            const accounts = await window.electronAPI.getAccounts();
            const monthlyReports = await window.electronAPI.getMonthlyReports();
            
            await this.initialize(accounts, monthlyReports);
            
        } catch (error) {
            console.error('Error refreshing subscriptions:', error);
        } finally {
            const refreshBtn = document.getElementById('refresh-subscriptions');
            if (refreshBtn) {
                refreshBtn.innerHTML = '<span class="btn-icon">🔄</span> Refresh Analysis';
                refreshBtn.disabled = false;
            }
        }
    }

    /**
     * Export subscription report
     */
    exportReport() {
        const { subscriptions, metrics, insights } = this.subscriptionData;
        
        const reportData = {
            generatedAt: new Date().toISOString(),
            summary: metrics,
            subscriptions: subscriptions.map(sub => ({
                name: sub.account.name,
                category: sub.category,
                monthlyCost: sub.costMetrics.estimatedMonthlyCost,
                annualCost: sub.costMetrics.estimatedAnnualCost,
                frequency: sub.frequency.detected,
                isActive: sub.isActive,
                trend: sub.trends.direction,
                priceChange: sub.trends.percentageChange
            })),
            insights: insights.recommendations
        };

        // Create and download JSON file
        const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `subscription-report-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Render error state
     */
    renderError(error) {
        const subscriptionPanel = document.getElementById('subscriptions-dashboard');
        if (subscriptionPanel) {
            subscriptionPanel.innerHTML = `
                <div class="error-state">
                    <h3>❌ Error Loading Subscription Analytics</h3>
                    <p>There was an error analyzing your subscriptions: ${error.message}</p>
                    <button onclick="location.reload()" class="modern-btn primary">Retry</button>
                </div>
            `;
        } else {
            console.error('Subscription dashboard panel not found');
        }
    }

    // Helper methods
    getInsightIcon(type) {
        const icons = {
            cost_optimization: '💰',
            unused_subscriptions: '🚫',
            growth_alert: '📈',
            price_increase: '⚠️'
        };
        return icons[type] || '💡';
    }

    getInsightTitle(type) {
        const titles = {
            cost_optimization: 'High Cost Alert',
            unused_subscriptions: 'Unused Subscriptions',
            growth_alert: 'Cost Growth Alert',
            price_increase: 'Price Increase Detected'
        };
        return titles[type] || 'Insight';
    }

    getCategoryIcon(category) {
        const icons = {
            entertainment: '🎬',
            productivity: '💼',
            utilities: '🔌',
            health: '🏥',
            education: '📚',
            other: '📦'
        };
        return icons[category] || '📦';
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubscriptionDashboard;
} else if (typeof window !== 'undefined') {
    window.SubscriptionDashboard = SubscriptionDashboard;
}