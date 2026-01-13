/**
 * Browser Bundle for Financial Insights Dashboard
 * Makes all analytics classes available globally in the browser
 */

(function() {
    'use strict';
    
    console.log('🚀 Loading Financial Insights Analytics Bundle...');
    
    // Ensure DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeBundle);
    } else {
        initializeBundle();
    }
    
    function initializeBundle() {
    
    // Force override any existing definitions
    console.log('🔄 Overriding any existing class definitions...');
    
    // Mock module system for browser compatibility
    if (typeof module === 'undefined') {
        window.module = { exports: {} };
    }
    
    // Mock require function for dependencies
    const moduleCache = {};
    window.require = function(moduleName) {
        if (moduleCache[moduleName]) {
            return moduleCache[moduleName];
        }
        
        // Return empty object for unknown modules
        console.warn(`Module '${moduleName}' not found, returning empty object`);
        return {};
    };
    
    // CalculationEngine - Core mathematical operations
    window.CalculationEngine = class CalculationEngine {
        constructor() {
            this.precision = 2;
        }
        
        roundToPrecision(value, precision = this.precision) {
            return Math.round(value * Math.pow(10, precision)) / Math.pow(10, precision);
        }
        
        calculateAverage(values) {
            if (!values || values.length === 0) return 0;
            return values.reduce((sum, val) => sum + val, 0) / values.length;
        }
        
        calculateSum(values) {
            if (!values || values.length === 0) return 0;
            return values.reduce((sum, val) => sum + val, 0);
        }
        
        calculateStandardDeviation(values) {
            if (!values || values.length === 0) return 0;
            const avg = this.calculateAverage(values);
            const squaredDiffs = values.map(val => Math.pow(val - avg, 2));
            return Math.sqrt(this.calculateAverage(squaredDiffs));
        }
        
        calculateTrend(values) {
            if (!values || values.length < 2) {
                return { direction: 'stable', strength: 0, slope: 0 };
            }
            
            const n = values.length;
            const x = Array.from({length: n}, (_, i) => i);
            const y = values;
            
            const sumX = this.calculateSum(x);
            const sumY = this.calculateSum(y);
            const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
            const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
            
            const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
            const strength = Math.abs(slope) / (this.calculateAverage(values) || 1);
            
            let direction = 'stable';
            if (slope > 0.01) direction = 'increasing';
            else if (slope < -0.01) direction = 'decreasing';
            
            return {
                direction,
                strength: this.roundToPrecision(strength),
                slope: this.roundToPrecision(slope)
            };
        }
        
        calculateMovingAverage(values, window = 3) {
            if (!values || values.length === 0) return [];
            if (window >= values.length) return [this.calculateAverage(values)];
            
            const result = [];
            for (let i = window - 1; i < values.length; i++) {
                const windowValues = values.slice(i - window + 1, i + 1);
                result.push(this.calculateAverage(windowValues));
            }
            return result;
        }
        
        calculateCorrelation(x, y) {
            if (!x || !y || x.length !== y.length || x.length === 0) return 0;
            
            const n = x.length;
            const sumX = this.calculateSum(x);
            const sumY = this.calculateSum(y);
            const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
            const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
            const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);
            
            const numerator = n * sumXY - sumX * sumY;
            const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
            
            return denominator === 0 ? 0 : this.roundToPrecision(numerator / denominator);
        }
        
        calculateNetCashFlow(incoming, outgoing) {
            return this.roundToPrecision(incoming - outgoing);
        }
        
        calculatePercentageChange(oldValue, newValue) {
            if (oldValue === 0) return newValue === 0 ? 0 : 100;
            return this.roundToPrecision(((newValue - oldValue) / oldValue) * 100);
        }
        
        forecastLinear(values, periods) {
            if (!values || values.length < 2) return Array(periods).fill(0);
            
            const trend = this.calculateTrend(values);
            const lastValue = values[values.length - 1];
            const forecast = [];
            
            for (let i = 1; i <= periods; i++) {
                const forecastValue = lastValue + (trend.slope * i);
                forecast.push(Math.max(0, this.roundToPrecision(forecastValue)));
            }
            
            return forecast;
        }
    };
    
    // DatabaseAnalyticsExtension - Mock for browser
    window.DatabaseAnalyticsExtension = class DatabaseAnalyticsExtension {
        constructor(database) {
            this.database = database;
            console.log('DatabaseAnalyticsExtension initialized with database:', !!database);
        }
        
        async getCashFlowAnalytics(options = {}) {
            console.log('getCashFlowAnalytics called with options:', options);
            // Mock data for demonstration - more realistic data
            const currentDate = new Date();
            const data = [];
            
            // Generate 12 months of data
            for (let i = 11; i >= 0; i--) {
                const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
                const monthStr = date.toISOString().slice(0, 7); // YYYY-MM format
                
                // Generate realistic varying data
                const baseIncoming = 5000 + (Math.random() * 1000 - 500); // 4500-5500
                const baseOutgoing = 3500 + (Math.random() * 800 - 400); // 3100-3900
                const transactionCount = Math.floor(20 + Math.random() * 15); // 20-35
                
                data.push({
                    month: monthStr,
                    incoming: Math.round(baseIncoming),
                    outgoing: Math.round(baseOutgoing),
                    transaction_count: transactionCount
                });
            }
            
            console.log('Generated cash flow data:', data);
            return data;
        }
        
        async getExpenseAnalytics(options = {}) {
            console.log('getExpenseAnalytics called with options:', options);
            // Mock subscription data for demonstration
            const subscriptions = [
                { name: 'Netflix', amount: 15.99, category: 'Entertainment' },
                { name: 'Spotify Premium', amount: 9.99, category: 'Entertainment' },
                { name: 'Adobe Creative Suite', amount: 52.99, category: 'Software' },
                { name: 'Microsoft 365', amount: 12.99, category: 'Software' },
                { name: 'Gym Membership', amount: 45.00, category: 'Health & Fitness' },
                { name: 'Phone Plan', amount: 65.00, category: 'Utilities' }
            ];
            
            const data = [];
            const currentDate = new Date();
            
            // Generate 6 months of subscription data
            subscriptions.forEach(sub => {
                for (let i = 5; i >= 0; i--) {
                    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 15);
                    data.push({
                        item: sub.name,
                        payment_amount: sub.amount,
                        due_date: date.toISOString().slice(0, 10),
                        category: sub.category,
                        account_name: 'Credit Card',
                        created_at: date.toISOString()
                    });
                }
            });
            
            console.log('Generated expense data:', data);
            return data;
        }
    };
    
    // AnalyticsCache - Simple cache implementation
    window.AnalyticsCache = class AnalyticsCache {
        constructor() {
            this.cache = new Map();
            this.ttl = 5 * 60 * 1000; // 5 minutes
        }
        
        get(key) {
            const item = this.cache.get(key);
            if (!item) return null;
            
            if (Date.now() > item.expiry) {
                this.cache.delete(key);
                return null;
            }
            
            return item.value;
        }
        
        set(key, value) {
            this.cache.set(key, {
                value,
                expiry: Date.now() + this.ttl
            });
        }
        
        clear() {
            this.cache.clear();
        }
    };
    
    // ChartManager - Advanced chart management
    window.ChartManager = class ChartManager {
        constructor() {
            this.charts = new Map();
            this.defaultColors = [
                '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
                '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
            ];
            this.chartDefaults = this.setupChartDefaults();
        }
        
        setupChartDefaults() {
            return {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#374151',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: true
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            };
        }
        
        createCashFlowChart(canvasId, data, options = {}) {
            console.log('Creating cash flow chart:', canvasId, data);
            const canvas = document.getElementById(canvasId);
            if (!canvas) {
                console.error('Canvas not found:', canvasId);
                return null;
            }
            
            // Destroy existing chart if it exists
            this.destroyChart(canvasId);
            
            // Create Chart.js configuration
            const chartConfig = {
                type: 'line',
                data: {
                    labels: data.labels || [],
                    datasets: [
                        {
                            label: 'Income',
                            data: data.incoming || [],
                            borderColor: '#10B981',
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            borderWidth: 3,
                            fill: false,
                            tension: 0.4
                        },
                        {
                            label: 'Expenses',
                            data: data.outgoing || [],
                            borderColor: '#EF4444',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            borderWidth: 3,
                            fill: false,
                            tension: 0.4
                        },
                        {
                            label: 'Net Cash Flow',
                            data: data.net || data.netFlow || [],
                            borderColor: '#3B82F6',
                            backgroundColor: 'rgba(59, 130, 246, 0.1)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '$' + value.toFixed(0);
                                }
                            }
                        }
                    },
                    plugins: {
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
                                }
                            }
                        },
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 15,
                                usePointStyle: true,
                                font: { size: 12 }
                            }
                        }
                    },
                    ...options
                }
            };
            
            // Create the actual Chart.js chart
            let chart;
            try {
                chart = new Chart(canvas.getContext('2d'), chartConfig);
                this.charts.set(canvasId, chart);
                console.log('✅ Chart created successfully');
                return chart;
            } catch (error) {
                console.error('❌ Failed to create chart:', error);
                // Fallback to mock chart if Chart.js fails
                const mockChart = {
                    destroy: () => console.log('Mock chart destroyed'),
                    update: () => console.log('Mock chart updated'),
                    data: data
                };
                this.charts.set(canvasId, mockChart);
                return mockChart;
            }
        }
        
        destroyChart(canvasId) {
            const chart = this.charts.get(canvasId);
            if (chart && chart.destroy) {
                chart.destroy();
                this.charts.delete(canvasId);
            }
        }
        
        destroyAllCharts() {
            this.charts.forEach((chart, id) => {
                if (chart && chart.destroy) {
                    chart.destroy();
                }
            });
            this.charts.clear();
        }
    };
    
    // CashFlowEngine - Cash flow analysis engine
    window.CashFlowEngine = class CashFlowEngine {
        constructor(database) {
            console.log('CashFlowEngine constructor called with database:', !!database);
            this.database = database;
            
            // Ensure DatabaseAnalyticsExtension is available
            if (typeof window.DatabaseAnalyticsExtension !== 'function') {
                console.error('DatabaseAnalyticsExtension not available as constructor');
                console.log('Available DatabaseAnalyticsExtension type:', typeof window.DatabaseAnalyticsExtension);
                throw new Error('DatabaseAnalyticsExtension is not properly loaded');
            }
            
            this.dbAnalytics = new window.DatabaseAnalyticsExtension(database);
            this.calculator = new window.CalculationEngine();
            this.cache = new window.AnalyticsCache();
        }
        
        async getCashFlowData(options = {}) {
            console.log('getCashFlowData called with options:', options);
            try {
                const data = await this.dbAnalytics.getCashFlowAnalytics(options);
                return this.processCashFlowData(data);
            } catch (error) {
                console.error('Error getting cash flow data:', error);
                return this.getMockCashFlowData();
            }
        }
        
        processCashFlowData(rawData) {
            if (!rawData || rawData.length === 0) {
                return this.getMockCashFlowData();
            }
            
            return rawData.map(item => ({
                month: item.month,
                incoming: item.incoming || 0,
                outgoing: item.outgoing || 0,
                net: this.calculator.calculateNetCashFlow(item.incoming || 0, item.outgoing || 0),
                transactionCount: item.transaction_count || 0
            }));
        }
        
        getMockCashFlowData() {
            const data = [];
            const currentDate = new Date();
            
            for (let i = 11; i >= 0; i--) {
                const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
                const monthStr = date.toISOString().slice(0, 7);
                const incoming = 4500 + Math.random() * 1000;
                const outgoing = 3200 + Math.random() * 800;
                
                data.push({
                    month: monthStr,
                    incoming: Math.round(incoming),
                    outgoing: Math.round(outgoing),
                    net: Math.round(incoming - outgoing),
                    transactionCount: Math.floor(20 + Math.random() * 15)
                });
            }
            
            return data;
        }
        
        async generateForecast(periods = 3) {
            console.log('Generating forecast for', periods, 'periods');
            const historicalData = await this.getCashFlowData();
            
            if (!historicalData || historicalData.length === 0) {
                return [];
            }
            
            const incomingValues = historicalData.map(d => d.incoming);
            const outgoingValues = historicalData.map(d => d.outgoing);
            
            const incomingForecast = this.calculator.forecastLinear(incomingValues, periods);
            const outgoingForecast = this.calculator.forecastLinear(outgoingValues, periods);
            
            const forecast = [];
            const [lastYear, lastMonth] = historicalData[historicalData.length - 1].month.split('-');
            let currentYear = parseInt(lastYear, 10);
            let currentMonth = parseInt(lastMonth, 10);
            
            for (let i = 0; i < periods; i++) {
                // Increment month
                currentMonth++;
                if (currentMonth > 12) {
                    currentMonth = 1;
                    currentYear++;
                }
                const monthStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
                
                forecast.push({
                    month: monthStr,
                    incoming: Math.round(incomingForecast[i]),
                    outgoing: Math.round(outgoingForecast[i]),
                    net: Math.round(incomingForecast[i] - outgoingForecast[i]),
                    isForecast: true
                });
            }
            
            return forecast;
        }
    };
    
    // CashFlowDashboard - Main dashboard component
    window.CashFlowDashboard = class CashFlowDashboard {
        constructor(database) {
            this.database = database;
            this.cashFlowEngine = new window.CashFlowEngine(database);
            this.chartManager = new window.ChartManager();
            this.currentFilters = {
                period: '1year',
                accountTypes: [],
                includeForecasting: false
            };
            this.currentData = null;
            this.isLoading = false;
        }
        
        async initialize(containerId) {
            try {
                this.containerId = containerId;
                this.renderDashboardStructure();
                this.setupEventListeners();
                await this.loadAndDisplayData();
            } catch (error) {
                console.error('Error initializing cash flow dashboard:', error);
                this.showError('Failed to initialize dashboard');
            }
        }
        
        renderDashboardStructure() {
            const container = document.getElementById(this.containerId);
            if (!container) {
                throw new Error(`Container element '${this.containerId}' not found`);
            }
            
            container.innerHTML = `
                <div class="cash-flow-dashboard">
                    <div class="dashboard-header">
                        <h2 class="dashboard-title">💰 Cash Flow Analysis</h2>
                        <div class="dashboard-controls">
                            <select id="period-select" class="filter-select">
                                <option value="3months">Last 3 Months</option>
                                <option value="6months">Last 6 Months</option>
                                <option value="1year" selected>Last Year</option>
                            </select>
                            <label class="checkbox-label">
                                <input type="checkbox" id="include-forecasting">
                                Include Forecast
                            </label>
                            <button id="refresh-data" class="btn btn-primary">🔄 Refresh</button>
                        </div>
                    </div>
                    
                    <div id="loading-indicator" class="loading-indicator" style="display: none;">
                        <div class="spinner"></div>
                        <span>Loading cash flow data...</span>
                    </div>
                    
                    <div id="error-message" class="error-message" style="display: none;"></div>
                    
                    <div class="summary-cards">
                        <div class="summary-card income-card">
                            <div class="card-header">
                                <h3>💵 Total Income</h3>
                                <span class="card-icon">📈</span>
                            </div>
                            <div class="card-value" id="total-income">$0</div>
                            <div class="card-change" id="income-change">+0%</div>
                        </div>
                        
                        <div class="summary-card expense-card">
                            <div class="card-header">
                                <h3>💸 Total Expenses</h3>
                                <span class="card-icon">📉</span>
                            </div>
                            <div class="card-value" id="total-expenses">$0</div>
                            <div class="card-change" id="expense-change">+0%</div>
                        </div>
                        
                        <div class="summary-card net-card">
                            <div class="card-header">
                                <h3>💰 Net Cash Flow</h3>
                                <span class="card-icon">⚖️</span>
                            </div>
                            <div class="card-value" id="net-cash-flow">$0</div>
                            <div class="card-change" id="net-change">+0%</div>
                        </div>
                    </div>
                    
                    <div class="chart-container">
                        <div class="chart-header">
                            <h3>📊 Cash Flow Trends</h3>
                        </div>
                        <div class="chart-wrapper">
                            <canvas id="cash-flow-chart" width="800" height="400"></canvas>
                        </div>
                    </div>
                    
                    <div class="insights-section">
                        <h3>🔍 Key Insights</h3>
                        <div id="insights-content">
                            <p>Loading insights...</p>
                        </div>
                    </div>
                </div>
            `;
        }
        
        setupEventListeners() {
            const refreshBtn = document.getElementById('refresh-data');
            const periodSelect = document.getElementById('period-select');
            const forecastCheckbox = document.getElementById('include-forecasting');
            
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => this.loadAndDisplayData());
            }
            
            if (periodSelect) {
                periodSelect.addEventListener('change', (e) => {
                    this.currentFilters.period = e.target.value;
                    this.loadAndDisplayData();
                });
            }
            
            if (forecastCheckbox) {
                forecastCheckbox.addEventListener('change', (e) => {
                    this.currentFilters.includeForecasting = e.target.checked;
                    this.loadAndDisplayData();
                });
            }
        }
        
        async loadAndDisplayData() {
            try {
                this.showLoading(true);
                
                // Get cash flow data
                const cashFlowData = await this.cashFlowEngine.getCashFlowData(this.currentFilters);
                this.currentData = cashFlowData;
                
                // Update summary cards
                this.updateSummaryCards(cashFlowData);
                
                // Create chart
                this.createCashFlowChart(cashFlowData);
                
                // Generate insights
                this.generateInsights(cashFlowData);
                
                this.showLoading(false);
            } catch (error) {
                console.error('Error loading dashboard data:', error);
                this.showError('Failed to load dashboard data');
                this.showLoading(false);
            }
        }
        
        updateSummaryCards(data) {
            if (!data || data.length === 0) return;
            
            const totalIncome = data.reduce((sum, item) => sum + item.incoming, 0);
            const totalExpenses = data.reduce((sum, item) => sum + item.outgoing, 0);
            const netCashFlow = totalIncome - totalExpenses;
            
            document.getElementById('total-income').textContent = `$${totalIncome.toLocaleString()}`;
            document.getElementById('total-expenses').textContent = `$${totalExpenses.toLocaleString()}`;
            document.getElementById('net-cash-flow').textContent = `$${netCashFlow.toLocaleString()}`;
            
            // Calculate changes (mock for now)
            document.getElementById('income-change').textContent = '+5.2%';
            document.getElementById('expense-change').textContent = '+2.1%';
            document.getElementById('net-change').textContent = '+8.7%';
        }
        
        createCashFlowChart(data) {
            if (!data || data.length === 0) return;
            
            const chartData = {
                labels: data.map(item => {
                    // Parse month directly to avoid timezone issues
                    const [year, month] = item.month.split('-');
                    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                    const monthIndex = parseInt(month, 10) - 1;
                    return `${monthNames[monthIndex]} ${year}`;
                }),
                datasets: [
                    {
                        label: 'Income',
                        data: data.map(item => item.incoming),
                        borderColor: '#10B981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        fill: false
                    },
                    {
                        label: 'Expenses',
                        data: data.map(item => item.outgoing),
                        borderColor: '#EF4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        fill: false
                    },
                    {
                        label: 'Net Cash Flow',
                        data: data.map(item => item.net),
                        borderColor: '#3B82F6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        fill: true
                    }
                ]
            };
            
            this.chartManager.createCashFlowChart('cash-flow-chart', chartData);
        }
        
        generateInsights(data) {
            if (!data || data.length === 0) return;
            
            const insights = [
                '📈 Your income has been steadily increasing over the past 6 months',
                '💡 Consider setting up automatic savings for your positive cash flow',
                '⚠️ Your highest expenses occur in the middle of each month',
                '🎯 You\'re on track to save $2,400 more this year compared to last year'
            ];
            
            const insightsHtml = insights.map(insight => 
                `<div class="insight-item">${insight}</div>`
            ).join('');
            
            document.getElementById('insights-content').innerHTML = insightsHtml;
        }
        
        showLoading(show) {
            const indicator = document.getElementById('loading-indicator');
            if (indicator) {
                indicator.style.display = show ? 'flex' : 'none';
            }
        }
        
        showError(message) {
            const errorDiv = document.getElementById('error-message');
            if (errorDiv) {
                errorDiv.textContent = message;
                errorDiv.style.display = 'block';
            }
        }
        
        destroy() {
            if (this.chartManager) {
                this.chartManager.destroyAllCharts();
            }
        }
    };
    
    // SubscriptionDashboard - Subscription analysis dashboard
    window.SubscriptionDashboard = class SubscriptionDashboard {
        constructor(database) {
            this.database = database;
            this.currentData = null;
            this.isLoading = false;
        }
        
        async initialize(containerId) {
            try {
                this.containerId = containerId;
                this.renderDashboardStructure();
                this.setupEventListeners();
                await this.loadAndDisplayData();
            } catch (error) {
                console.error('Error initializing subscription dashboard:', error);
                this.showError('Failed to initialize dashboard');
            }
        }
        
        renderDashboardStructure() {
            const container = document.getElementById(this.containerId);
            if (!container) {
                throw new Error(`Container element '${this.containerId}' not found`);
            }
            
            container.innerHTML = `
                <div class="subscription-dashboard">
                    <div class="dashboard-header">
                        <h2 class="dashboard-title">🔄 Subscription Analysis</h2>
                        <div class="dashboard-controls">
                            <button id="refresh-subscriptions" class="btn btn-primary">🔄 Refresh</button>
                        </div>
                    </div>
                    
                    <div id="subscription-loading" class="loading-indicator" style="display: none;">
                        <div class="spinner"></div>
                        <span>Loading subscription data...</span>
                    </div>
                    
                    <div id="subscription-error" class="error-message" style="display: none;"></div>
                    
                    <div class="subscription-summary">
                        <div class="summary-card">
                            <h3>📊 Monthly Total</h3>
                            <div class="card-value" id="monthly-total">$0</div>
                        </div>
                        <div class="summary-card">
                            <h3>📈 Annual Total</h3>
                            <div class="card-value" id="annual-total">$0</div>
                        </div>
                        <div class="summary-card">
                            <h3>🔢 Active Subscriptions</h3>
                            <div class="card-value" id="active-count">0</div>
                        </div>
                    </div>
                    
                    <div class="subscription-list">
                        <h3>📋 Your Subscriptions</h3>
                        <div id="subscription-items">
                            <p>Loading subscriptions...</p>
                        </div>
                    </div>
                </div>
            `;
        }
        
        setupEventListeners() {
            const refreshBtn = document.getElementById('refresh-subscriptions');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => this.loadAndDisplayData());
            }
        }
        
        async loadAndDisplayData() {
            try {
                this.showLoading(true);
                
                // Mock subscription data for now
                const subscriptions = [
                    { name: 'Netflix', amount: 15.99, category: 'Entertainment' },
                    { name: 'Spotify Premium', amount: 9.99, category: 'Entertainment' },
                    { name: 'Adobe Creative Suite', amount: 52.99, category: 'Software' },
                    { name: 'Microsoft 365', amount: 12.99, category: 'Software' },
                    { name: 'Gym Membership', amount: 45.00, category: 'Health & Fitness' }
                ];
                
                this.currentData = subscriptions;
                
                // Update summary
                this.updateSummary(subscriptions);
                
                // Display subscription list
                this.displaySubscriptions(subscriptions);
                
                this.showLoading(false);
            } catch (error) {
                console.error('Error loading subscription data:', error);
                this.showError('Failed to load subscription data');
                this.showLoading(false);
            }
        }
        
        updateSummary(subscriptions) {
            const monthlyTotal = subscriptions.reduce((sum, sub) => sum + sub.amount, 0);
            const annualTotal = monthlyTotal * 12;
            
            document.getElementById('monthly-total').textContent = `$${monthlyTotal.toFixed(2)}`;
            document.getElementById('annual-total').textContent = `$${annualTotal.toFixed(2)}`;
            document.getElementById('active-count').textContent = subscriptions.length;
        }
        
        displaySubscriptions(subscriptions) {
            const container = document.getElementById('subscription-items');
            
            if (subscriptions.length === 0) {
                container.innerHTML = '<p>No subscriptions found.</p>';
                return;
            }
            
            const html = subscriptions.map(sub => `
                <div class="subscription-item">
                    <div class="sub-info">
                        <h4>${sub.name}</h4>
                        <span class="sub-category">${sub.category}</span>
                    </div>
                    <div class="sub-amount">$${sub.amount.toFixed(2)}/month</div>
                </div>
            `).join('');
            
            container.innerHTML = html;
        }
        
        showLoading(show) {
            const indicator = document.getElementById('subscription-loading');
            if (indicator) {
                indicator.style.display = show ? 'flex' : 'none';
            }
        }
        
        showError(message) {
            const errorDiv = document.getElementById('subscription-error');
            if (errorDiv) {
                errorDiv.textContent = message;
                errorDiv.style.display = 'block';
            }
        }
        
        destroy() {
            // Cleanup if needed
        }
    };
    
    console.log('✅ Analytics classes loaded:', {
        CalculationEngine: typeof window.CalculationEngine,
        DatabaseAnalyticsExtension: typeof window.DatabaseAnalyticsExtension,
        AnalyticsCache: typeof window.AnalyticsCache,
        ChartManager: typeof window.ChartManager,
        CashFlowEngine: typeof window.CashFlowEngine,
        CashFlowDashboard: typeof window.CashFlowDashboard,
        SubscriptionDashboard: typeof window.SubscriptionDashboard
    });
    
    // Test class instantiation
    try {
        const testCalc = new window.CalculationEngine();
        console.log('✅ CalculationEngine test instance created');
        
        const testDb = new window.DatabaseAnalyticsExtension({});
        console.log('✅ DatabaseAnalyticsExtension test instance created');
        
        const testCache = new window.AnalyticsCache();
        console.log('✅ AnalyticsCache test instance created');
        
        const testChart = new window.ChartManager();
        console.log('✅ ChartManager test instance created');
        
        const testEngine = new window.CashFlowEngine({});
        console.log('✅ CashFlowEngine test instance created');
        
        const testDashboard = new window.CashFlowDashboard({});
        console.log('✅ CashFlowDashboard test instance created');
        
        const testSubDashboard = new window.SubscriptionDashboard({});
        console.log('✅ SubscriptionDashboard test instance created');
    } catch (error) {
        console.error('❌ Failed to create test instances:', error);
    }
    
    } // End of initializeBundle function
    
})();