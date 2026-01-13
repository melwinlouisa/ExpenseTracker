const ChartManager = require('./ChartManager');
const CashFlowEngine = require('./CashFlowEngine');

/**
 * Cash Flow Dashboard UI Component
 * Provides interactive cash flow analysis with charts, filters, and forecasting
 */
class CashFlowDashboard {
  constructor(database) {
    this.database = database;
    this.cashFlowEngine = new CashFlowEngine(database);
    this.chartManager = new ChartManager();
    this.currentFilters = {
      period: '1year',
      accountTypes: [],
      includeForecasting: false
    };
    this.currentData = null;
    this.isLoading = false;
  }

  /**
   * Initialize the cash flow dashboard
   * @param {string} containerId - Container element ID
   */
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

  /**
   * Render the dashboard HTML structure
   */
  renderDashboardStructure() {
    const container = document.getElementById(this.containerId);
    if (!container) {
      throw new Error(`Container element '${this.containerId}' not found`);
    }

    container.innerHTML = `
      <div class="cash-flow-dashboard">
        <!-- Dashboard Header -->
        <div class="dashboard-header">
          <h2 class="dashboard-title">Cash Flow Analysis</h2>
          <div class="dashboard-controls">
            <div class="filter-group">
              <label for="period-select">Time Period:</label>
              <select id="period-select" class="filter-select">
                <option value="3months">Last 3 Months</option>
                <option value="6months">Last 6 Months</option>
                <option value="1year" selected>Last Year</option>
                <option value="2years">Last 2 Years</option>
              </select>
            </div>
            
            <div class="filter-group">
              <label for="account-types">Account Types:</label>
              <select id="account-types" class="filter-select" multiple>
                <option value="banking">Banking</option>
                <option value="credit">Credit Cards</option>
                <option value="loan">Loans</option>
                <option value="investment">Investments</option>
              </select>
            </div>
            
            <div class="filter-group">
              <label class="checkbox-label">
                <input type="checkbox" id="include-forecasting">
                <span class="checkmark"></span>
                Include 3-Month Forecast
              </label>
            </div>
            
            <button id="refresh-data" class="btn btn-primary">
              <span class="btn-icon">🔄</span>
              Refresh
            </button>
          </div>
        </div>

        <!-- Loading Indicator -->
        <div id="loading-indicator" class="loading-indicator" style="display: none;">
          <div class="spinner"></div>
          <span>Loading cash flow data...</span>
        </div>

        <!-- Error Message -->
        <div id="error-message" class="error-message" style="display: none;"></div>

        <!-- Summary Cards -->
        <div class="summary-cards">
          <div class="summary-card income-card">
            <div class="card-header">
              <h3>Total Income</h3>
              <span class="card-icon">💰</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="total-income">$0</div>
              <div class="card-change" id="income-change">--</div>
            </div>
          </div>
          
          <div class="summary-card expense-card">
            <div class="card-header">
              <h3>Total Expenses</h3>
              <span class="card-icon">💸</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="total-expenses">$0</div>
              <div class="card-change" id="expense-change">--</div>
            </div>
          </div>
          
          <div class="summary-card net-flow-card">
            <div class="card-header">
              <h3>Net Cash Flow</h3>
              <span class="card-icon">📊</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="net-flow">$0</div>
              <div class="card-change" id="net-flow-change">--</div>
            </div>
          </div>
          
          <div class="summary-card savings-rate-card">
            <div class="card-header">
              <h3>Savings Rate</h3>
              <span class="card-icon">🎯</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="savings-rate">0%</div>
              <div class="card-change" id="savings-rate-status">--</div>
            </div>
          </div>
        </div>

        <!-- Main Chart Section -->
        <div class="chart-section">
          <div class="chart-container">
            <div class="chart-header">
              <h3>Cash Flow Trends</h3>
              <div class="chart-controls">
                <button id="export-chart" class="btn btn-secondary">
                  <span class="btn-icon">📥</span>
                  Export
                </button>
              </div>
            </div>
            <div class="chart-wrapper">
              <canvas id="cash-flow-chart"></canvas>
            </div>
          </div>
        </div>

        <!-- Insights and Analysis -->
        <div class="insights-section">
          <div class="insights-grid">
            <!-- Trend Analysis -->
            <div class="insight-card">
              <h4>Trend Analysis</h4>
              <div id="trend-insights" class="insight-content">
                <div class="trend-item">
                  <span class="trend-label">Income Trend:</span>
                  <span id="income-trend" class="trend-value">--</span>
                </div>
                <div class="trend-item">
                  <span class="trend-label">Expense Trend:</span>
                  <span id="expense-trend" class="trend-value">--</span>
                </div>
                <div class="trend-item">
                  <span class="trend-label">Net Flow Trend:</span>
                  <span id="net-flow-trend" class="trend-value">--</span>
                </div>
              </div>
            </div>

            <!-- Seasonal Patterns -->
            <div class="insight-card">
              <h4>Seasonal Patterns</h4>
              <div id="seasonal-insights" class="insight-content">
                <div class="seasonal-chart-wrapper">
                  <canvas id="seasonal-chart"></canvas>
                </div>
              </div>
            </div>

            <!-- Key Insights -->
            <div class="insight-card">
              <h4>Key Insights</h4>
              <div id="key-insights" class="insight-content">
                <ul id="insights-list" class="insights-list">
                  <li>Loading insights...</li>
                </ul>
              </div>
            </div>

            <!-- Forecast (if enabled) -->
            <div class="insight-card" id="forecast-card" style="display: none;">
              <h4>3-Month Forecast</h4>
              <div id="forecast-insights" class="insight-content">
                <div class="forecast-chart-wrapper">
                  <canvas id="forecast-chart"></canvas>
                </div>
                <div id="forecast-summary" class="forecast-summary"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Detailed Data Table -->
        <div class="data-table-section">
          <div class="table-header">
            <h3>Monthly Breakdown</h3>
            <div class="table-controls">
              <button id="export-data" class="btn btn-secondary">
                <span class="btn-icon">📊</span>
                Export Data
              </button>
            </div>
          </div>
          <div class="table-wrapper">
            <table id="cash-flow-table" class="data-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Income</th>
                  <th>Expenses</th>
                  <th>Net Flow</th>
                  <th>Transactions</th>
                  <th>Savings Rate</th>
                </tr>
              </thead>
              <tbody id="cash-flow-table-body">
                <tr>
                  <td colspan="6" class="loading-cell">Loading data...</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // Add CSS styles
    this.addDashboardStyles();
  }

  /**
   * Add CSS styles for the dashboard
   */
  addDashboardStyles() {
    const styleId = 'cash-flow-dashboard-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .cash-flow-dashboard {
        padding: 20px;
        max-width: 1400px;
        margin: 0 auto;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .dashboard-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 30px;
        flex-wrap: wrap;
        gap: 20px;
      }

      .dashboard-title {
        font-size: 28px;
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .dashboard-controls {
        display: flex;
        gap: 20px;
        align-items: center;
        flex-wrap: wrap;
      }

      .filter-group {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .filter-group label {
        font-size: 12px;
        font-weight: 500;
        color: #6b7280;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .filter-select {
        padding: 8px 12px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        background: white;
        font-size: 14px;
        min-width: 120px;
      }

      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-size: 14px;
        color: #374151;
      }

      .btn {
        padding: 10px 16px;
        border: none;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: all 0.2s;
      }

      .btn-primary {
        background: #3b82f6;
        color: white;
      }

      .btn-primary:hover {
        background: #2563eb;
      }

      .btn-secondary {
        background: #f3f4f6;
        color: #374151;
        border: 1px solid #d1d5db;
      }

      .btn-secondary:hover {
        background: #e5e7eb;
      }

      .loading-indicator {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 40px;
        color: #6b7280;
      }

      .spinner {
        width: 20px;
        height: 20px;
        border: 2px solid #e5e7eb;
        border-top: 2px solid #3b82f6;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      .error-message {
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #dc2626;
        padding: 16px;
        border-radius: 8px;
        margin-bottom: 20px;
      }

      .summary-cards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 20px;
        margin-bottom: 30px;
      }

      .summary-card {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
      }

      .card-header h3 {
        font-size: 14px;
        font-weight: 500;
        color: #6b7280;
        margin: 0;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .card-icon {
        font-size: 20px;
      }

      .card-value {
        font-size: 32px;
        font-weight: 700;
        color: #1f2937;
        margin-bottom: 8px;
      }

      .card-change {
        font-size: 14px;
        font-weight: 500;
      }

      .card-change.positive {
        color: #10b981;
      }

      .card-change.negative {
        color: #ef4444;
      }

      .chart-section {
        margin-bottom: 30px;
      }

      .chart-container {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .chart-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
      }

      .chart-header h3 {
        font-size: 18px;
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .chart-wrapper {
        position: relative;
        height: 400px;
      }

      .insights-section {
        margin-bottom: 30px;
      }

      .insights-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 20px;
      }

      .insight-card {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .insight-card h4 {
        font-size: 16px;
        font-weight: 600;
        color: #1f2937;
        margin: 0 0 16px 0;
      }

      .trend-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 0;
        border-bottom: 1px solid #f3f4f6;
      }

      .trend-item:last-child {
        border-bottom: none;
      }

      .trend-label {
        font-size: 14px;
        color: #6b7280;
      }

      .trend-value {
        font-size: 14px;
        font-weight: 500;
      }

      .trend-value.increasing {
        color: #10b981;
      }

      .trend-value.decreasing {
        color: #ef4444;
      }

      .trend-value.stable {
        color: #6b7280;
      }

      .insights-list {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .insights-list li {
        padding: 8px 0;
        font-size: 14px;
        color: #374151;
        border-bottom: 1px solid #f3f4f6;
      }

      .insights-list li:last-child {
        border-bottom: none;
      }

      .seasonal-chart-wrapper,
      .forecast-chart-wrapper {
        position: relative;
        height: 200px;
        margin-bottom: 16px;
      }

      .forecast-summary {
        font-size: 14px;
        color: #6b7280;
      }

      .data-table-section {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .table-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
      }

      .table-header h3 {
        font-size: 18px;
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .table-wrapper {
        overflow-x: auto;
      }

      .data-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
      }

      .data-table th {
        background: #f9fafb;
        padding: 12px;
        text-align: left;
        font-weight: 600;
        color: #374151;
        border-bottom: 1px solid #e5e7eb;
      }

      .data-table td {
        padding: 12px;
        border-bottom: 1px solid #f3f4f6;
      }

      .data-table tr:hover {
        background: #f9fafb;
      }

      .loading-cell {
        text-align: center;
        color: #6b7280;
        font-style: italic;
      }

      /* Responsive Design */
      @media (max-width: 768px) {
        .cash-flow-dashboard {
          padding: 16px;
        }

        .dashboard-header {
          flex-direction: column;
          align-items: stretch;
        }

        .dashboard-controls {
          justify-content: space-between;
        }

        .summary-cards {
          grid-template-columns: 1fr;
        }

        .insights-grid {
          grid-template-columns: 1fr;
        }

        .chart-wrapper {
          height: 300px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Setup event listeners for dashboard interactions
   */
  setupEventListeners() {
    // Period filter change
    document.getElementById('period-select').addEventListener('change', (e) => {
      this.currentFilters.period = e.target.value;
      this.loadAndDisplayData();
    });

    // Account types filter change
    document.getElementById('account-types').addEventListener('change', (e) => {
      this.currentFilters.accountTypes = Array.from(e.target.selectedOptions).map(option => option.value);
      this.loadAndDisplayData();
    });

    // Forecasting toggle
    document.getElementById('include-forecasting').addEventListener('change', (e) => {
      this.currentFilters.includeForecasting = e.target.checked;
      this.loadAndDisplayData();
    });

    // Refresh button
    document.getElementById('refresh-data').addEventListener('click', () => {
      this.loadAndDisplayData(true);
    });

    // Export chart
    document.getElementById('export-chart').addEventListener('click', () => {
      this.exportChart();
    });

    // Export data
    document.getElementById('export-data').addEventListener('click', () => {
      this.exportData();
    });
  }

  /**
   * Load and display cash flow data
   * @param {boolean} forceRefresh - Force refresh from database
   */
  async loadAndDisplayData(forceRefresh = false) {
    if (this.isLoading) return;

    try {
      this.isLoading = true;
      this.showLoading(true);
      this.hideError();

      // Load data from cash flow engine
      const analysisData = await this.cashFlowEngine.getCashFlowAnalysis({
        ...this.currentFilters,
        includeForecasting: this.currentFilters.includeForecasting
      });

      this.currentData = analysisData;

      // Update all dashboard components
      this.updateSummaryCards(analysisData);
      this.updateMainChart(analysisData);
      this.updateInsights(analysisData);
      this.updateDataTable(analysisData);

      // Show/hide forecast section
      this.toggleForecastSection(analysisData.forecast);

    } catch (error) {
      console.error('Error loading cash flow data:', error);
      this.showError('Failed to load cash flow data. Please try again.');
    } finally {
      this.isLoading = false;
      this.showLoading(false);
    }
  }

  /**
   * Update summary cards with analysis data
   * @param {object} analysisData - Cash flow analysis data
   */
  updateSummaryCards(analysisData) {
    const { summary } = analysisData;
    
    // Total Income
    document.getElementById('total-income').textContent = 
      this.formatCurrency(summary.totals.incoming);
    
    // Total Expenses
    document.getElementById('total-expenses').textContent = 
      this.formatCurrency(summary.totals.outgoing);
    
    // Net Cash Flow
    const netFlowElement = document.getElementById('net-flow');
    netFlowElement.textContent = this.formatCurrency(summary.totals.netFlow);
    netFlowElement.className = `card-value ${summary.totals.netFlow >= 0 ? 'positive' : 'negative'}`;
    
    // Savings Rate
    const savingsRateElement = document.getElementById('savings-rate');
    savingsRateElement.textContent = `${summary.ratios.savings}%`;
    savingsRateElement.className = `card-value ${summary.ratios.savings >= 20 ? 'positive' : summary.ratios.savings >= 10 ? '' : 'negative'}`;

    // Update trend indicators (simplified for now)
    const { trends } = analysisData;
    this.updateTrendIndicator('income-change', trends.incoming.direction, trends.incoming.slope);
    this.updateTrendIndicator('expense-change', trends.outgoing.direction, trends.outgoing.slope);
    this.updateTrendIndicator('net-flow-change', trends.netFlow.direction, trends.netFlow.slope);
    
    // Savings rate status
    const savingsStatus = document.getElementById('savings-rate-status');
    if (summary.ratios.savings >= 20) {
      savingsStatus.textContent = 'Excellent';
      savingsStatus.className = 'card-change positive';
    } else if (summary.ratios.savings >= 10) {
      savingsStatus.textContent = 'Good';
      savingsStatus.className = 'card-change';
    } else if (summary.ratios.savings > 0) {
      savingsStatus.textContent = 'Needs Improvement';
      savingsStatus.className = 'card-change negative';
    } else {
      savingsStatus.textContent = 'Critical';
      savingsStatus.className = 'card-change negative';
    }
  }

  /**
   * Update trend indicator element
   * @param {string} elementId - Element ID
   * @param {string} direction - Trend direction
   * @param {number} slope - Trend slope
   */
  updateTrendIndicator(elementId, direction, slope) {
    const element = document.getElementById(elementId);
    const arrow = direction === 'increasing' ? '↗️' : direction === 'decreasing' ? '↘️' : '➡️';
    const percentage = Math.abs(slope * 100).toFixed(1);
    
    element.textContent = `${arrow} ${percentage}%`;
    element.className = `card-change ${direction === 'increasing' ? 'positive' : direction === 'decreasing' ? 'negative' : ''}`;
  }

  /**
   * Update main cash flow chart
   * @param {object} analysisData - Cash flow analysis data
   */
  updateMainChart(analysisData) {
    const { dataPoints, forecast } = analysisData;
    
    if (!dataPoints || dataPoints.length === 0) {
      return;
    }

    const labels = dataPoints.map(d => this.formatMonthLabel(d.month));
    const chartData = {
      labels,
      incoming: dataPoints.map(d => d.incoming),
      outgoing: dataPoints.map(d => d.outgoing),
      netFlow: dataPoints.map(d => d.netFlow)
    };

    // Add forecast data if available
    if (forecast && forecast.hasForecasting) {
      const forecastLabels = forecast.forecast.map(d => this.formatMonthLabel(d.month) + ' (Forecast)');
      chartData.labels = [...chartData.labels, ...forecastLabels];
      
      // Extend data arrays with forecast values
      chartData.incoming = [...chartData.incoming, ...forecast.forecast.map(d => d.incoming)];
      chartData.outgoing = [...chartData.outgoing, ...forecast.forecast.map(d => d.outgoing)];
      chartData.netFlow = [...chartData.netFlow, ...forecast.forecast.map(d => d.netFlow)];
    }

    this.chartManager.createCashFlowChart('cash-flow-chart', chartData, {
      plugins: {
        tooltip: {
          callbacks: {
            title: function(context) {
              return context[0].label;
            },
            label: function(context) {
              const value = context.parsed.y;
              return `${context.dataset.label}: ${new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
              }).format(value)}`;
            }
          }
        }
      }
    });
  }

  /**
   * Update insights sections
   * @param {object} analysisData - Cash flow analysis data
   */
  updateInsights(analysisData) {
    const { trends, seasonalPatterns, summary } = analysisData;

    // Update trend analysis
    document.getElementById('income-trend').textContent = 
      this.formatTrendText(trends.incoming.direction, trends.incoming.strength);
    document.getElementById('income-trend').className = 
      `trend-value ${trends.incoming.direction}`;

    document.getElementById('expense-trend').textContent = 
      this.formatTrendText(trends.outgoing.direction, trends.outgoing.strength);
    document.getElementById('expense-trend').className = 
      `trend-value ${trends.outgoing.direction}`;

    document.getElementById('net-flow-trend').textContent = 
      this.formatTrendText(trends.netFlow.direction, trends.netFlow.strength);
    document.getElementById('net-flow-trend').className = 
      `trend-value ${trends.netFlow.direction}`;

    // Update seasonal patterns chart
    if (seasonalPatterns.hasSeasonalData) {
      this.updateSeasonalChart(seasonalPatterns);
    }

    // Update key insights
    const insightsList = document.getElementById('insights-list');
    insightsList.innerHTML = '';
    
    const allInsights = [
      ...summary.insights,
      ...(seasonalPatterns.insights || [])
    ];

    allInsights.forEach(insight => {
      const li = document.createElement('li');
      li.textContent = insight;
      insightsList.appendChild(li);
    });
  }

  /**
   * Update seasonal patterns chart
   * @param {object} seasonalPatterns - Seasonal patterns data
   */
  updateSeasonalChart(seasonalPatterns) {
    if (!seasonalPatterns.monthlyAverages) return;

    const months = Object.keys(seasonalPatterns.monthlyAverages);
    const values = months.map(month => seasonalPatterns.monthlyAverages[month].netFlow);

    const chartData = {
      labels: months,
      values: values,
      label: 'Average Net Flow'
    };

    this.chartManager.createHeatmapChart('seasonal-chart', chartData);
  }

  /**
   * Update data table
   * @param {object} analysisData - Cash flow analysis data
   */
  updateDataTable(analysisData) {
    const { dataPoints } = analysisData;
    const tableBody = document.getElementById('cash-flow-table-body');
    
    if (!dataPoints || dataPoints.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" class="loading-cell">No data available</td></tr>';
      return;
    }

    tableBody.innerHTML = '';
    
    dataPoints.forEach(dataPoint => {
      const row = document.createElement('tr');
      const savingsRate = dataPoint.incoming === 0 ? 0 : 
        ((dataPoint.netFlow / dataPoint.incoming) * 100).toFixed(1);
      
      row.innerHTML = `
        <td>${this.formatMonthLabel(dataPoint.month)}</td>
        <td>${this.formatCurrency(dataPoint.incoming)}</td>
        <td>${this.formatCurrency(dataPoint.outgoing)}</td>
        <td class="${dataPoint.netFlow >= 0 ? 'positive' : 'negative'}">${this.formatCurrency(dataPoint.netFlow)}</td>
        <td>${dataPoint.transactionCount}</td>
        <td>${savingsRate}%</td>
      `;
      
      tableBody.appendChild(row);
    });
  }

  /**
   * Toggle forecast section visibility
   * @param {object} forecast - Forecast data
   */
  toggleForecastSection(forecast) {
    const forecastCard = document.getElementById('forecast-card');
    
    if (forecast && forecast.hasForecasting) {
      forecastCard.style.display = 'block';
      this.updateForecastSection(forecast);
    } else {
      forecastCard.style.display = 'none';
    }
  }

  /**
   * Update forecast section
   * @param {object} forecast - Forecast data
   */
  updateForecastSection(forecast) {
    // Create forecast chart
    const labels = forecast.forecast.map(d => this.formatMonthLabel(d.month));
    const chartData = {
      labels,
      incoming: forecast.forecast.map(d => d.incoming),
      outgoing: forecast.forecast.map(d => d.outgoing),
      netFlow: forecast.forecast.map(d => d.netFlow)
    };

    this.chartManager.createCashFlowChart('forecast-chart', chartData);

    // Update forecast summary
    const summaryElement = document.getElementById('forecast-summary');
    const insights = forecast.insights || [];
    summaryElement.innerHTML = insights.map(insight => `<p>${insight}</p>`).join('');
  }

  /**
   * Show/hide loading indicator
   * @param {boolean} show - Whether to show loading
   */
  showLoading(show) {
    const loadingIndicator = document.getElementById('loading-indicator');
    loadingIndicator.style.display = show ? 'flex' : 'none';
  }

  /**
   * Show error message
   * @param {string} message - Error message
   */
  showError(message) {
    const errorElement = document.getElementById('error-message');
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }

  /**
   * Hide error message
   */
  hideError() {
    const errorElement = document.getElementById('error-message');
    errorElement.style.display = 'none';
  }

  /**
   * Export chart as image
   */
  exportChart() {
    const imageData = this.chartManager.exportChart('cash-flow-chart', 'png');
    if (imageData) {
      const link = document.createElement('a');
      link.download = `cash-flow-chart-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = imageData;
      link.click();
    }
  }

  /**
   * Export data as CSV
   */
  exportData() {
    if (!this.currentData || !this.currentData.dataPoints) return;

    const headers = ['Month', 'Income', 'Expenses', 'Net Flow', 'Transactions', 'Savings Rate'];
    const rows = this.currentData.dataPoints.map(dataPoint => {
      const savingsRate = dataPoint.incoming === 0 ? 0 : 
        ((dataPoint.netFlow / dataPoint.incoming) * 100).toFixed(1);
      
      return [
        dataPoint.month,
        dataPoint.incoming,
        dataPoint.outgoing,
        dataPoint.netFlow,
        dataPoint.transactionCount,
        savingsRate
      ];
    });

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `cash-flow-data-${new Date().toISOString().slice(0, 10)}.csv`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Format currency value
   * @param {number} value - Numeric value
   * @returns {string} Formatted currency string
   */
  formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  }

  /**
   * Format month label for display
   * @param {string} monthString - Month string (YYYY-MM)
   * @returns {string} Formatted month label
   */
  formatMonthLabel(monthString) {
    const date = new Date(monthString + '-01');
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
  }

  /**
   * Format trend text for display
   * @param {string} direction - Trend direction
   * @param {number} strength - Trend strength
   * @returns {string} Formatted trend text
   */
  formatTrendText(direction, strength) {
    const strengthText = strength > 0.5 ? 'Strong' : strength > 0.2 ? 'Moderate' : 'Weak';
    const directionText = direction.charAt(0).toUpperCase() + direction.slice(1);
    return `${strengthText} ${directionText}`;
  }

  /**
   * Destroy dashboard and clean up resources
   */
  destroy() {
    this.chartManager.destroyAllCharts();
    
    // Remove event listeners
    const elements = [
      'period-select', 'account-types', 'include-forecasting',
      'refresh-data', 'export-chart', 'export-data'
    ];
    
    elements.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.replaceWith(element.cloneNode(true));
      }
    });
  }
}

module.exports = CashFlowDashboard;