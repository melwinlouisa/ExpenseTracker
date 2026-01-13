/**
 * Cash Flow Dashboard UI Component
 * Provides interactive cash flow analysis with charts, filters, and forecasting
 */
class CashFlowDashboard {
  constructor(database) {
    this.database = database;
    
    // Debug: Check what classes are available
    console.log('🔍 CashFlowDashboard initializing - checking dependencies:');
    console.log('  - CashFlowEngine available:', typeof CashFlowEngine !== 'undefined');
    console.log('  - ChartManager available:', typeof ChartManager !== 'undefined');
    console.log('  - DatabaseAnalyticsExtension available:', typeof DatabaseAnalyticsExtension !== 'undefined');
    console.log('  - CalculationEngine available:', typeof CalculationEngine !== 'undefined');
    
    // Check if required classes are available
    if (typeof CashFlowEngine === 'undefined') {
      console.error('❌ CashFlowEngine is not defined. Available classes:', Object.keys(window).filter(key => key.includes('Engine') || key.includes('Dashboard')));
      throw new Error('CashFlowEngine is not defined. Make sure CashFlowEngine.js is loaded before CashFlowDashboard.js');
    }
    if (typeof ChartManager === 'undefined') {
      console.error('❌ ChartManager is not defined');
      throw new Error('ChartManager is not defined. Make sure ChartManager.js is loaded before CashFlowDashboard.js');
    }
    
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
      
      // Force horizontal layout after rendering
      this.forceHorizontalLayout();
      
      // Test database connection first
      await this.testDatabaseConnection();
      
      await this.loadAndDisplayData();
    } catch (error) {
      console.error('Error initializing cash flow dashboard:', error);
      this.showError('Failed to initialize dashboard: ' + error.message);
    }
  }

  /**
   * Test database connection and data availability
   */
  async testDatabaseConnection() {
    try {
      console.log('🔍 Testing database connection...');
      
      // Test basic database query
      const testQuery = `
        SELECT COUNT(*) as count 
        FROM expenses e
        JOIN accounts a ON e.item = a.name
        JOIN monthly_reports mr ON e.report_id = mr.id
        WHERE mr.status = 'closed' 
          AND mr.archived != 1 
          AND mr.deleted != 1
      `;
      
      const result = await this.database.all(testQuery);
      console.log('📊 Database test result:', result);
      
      if (!result || result.length === 0) {
        throw new Error('No data found in database');
      }
      
      const count = result[0].count;
      console.log(`✅ Database connection successful. Found ${count} expense records.`);
      
      if (count === 0) {
        console.warn('⚠️ No expense records found. Analytics will show empty data.');
      }
      
    } catch (error) {
      console.error('❌ Database connection test failed:', error);
      throw new Error(`Database connection failed: ${error.message}`);
    }
  }

  /**
   * Force horizontal layout for summary cards
   */
  forceHorizontalLayout() {
    // Apply full-width layout to analytics view to match home page
    setTimeout(() => {
      try {
        const analyticsView = document.querySelector('#analytics-view');
        if (analyticsView && analyticsView.style) {
          console.log('🔧 Applying full-width layout to analytics view');
          
          // Apply viewport width approach - this is the main fix
          analyticsView.style.position = 'relative';
          analyticsView.style.left = '50%';
          analyticsView.style.right = '50%';
          analyticsView.style.marginLeft = '-50vw';
          analyticsView.style.marginRight = '-50vw';
          analyticsView.style.width = '100vw';
          analyticsView.style.maxWidth = '100vw';
          analyticsView.style.padding = '2rem';
          analyticsView.style.boxSizing = 'border-box';
          
          console.log('✅ Full-width layout applied successfully');
        }
      } catch (error) {
        console.warn('⚠️ Layout adjustment skipped:', error.message);
        // Don't throw or show error to user - layout will work from CSS
      }
    }, 50); // Reduced timeout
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
      <!-- Clean Header matching Home Page -->
      <div class="dashboard-header">
        <div class="dashboard-title">
          <h1>Cash Flow Analysis</h1>
          <p class="dashboard-description">Comprehensive overview of your income, expenses, and financial trends</p>
        </div>
      </div>

      <!-- Summary Cards matching Home Page -->
      <div class="dashboard-metrics">
        <div class="metric-card primary">
          <div class="metric-header">
            <span class="metric-icon">💰</span>
            <span class="metric-title">Total Income</span>
          </div>
          <div class="metric-main">
            <span class="metric-number" id="total-income">$0</span>
            <span class="metric-subtitle" id="income-period">Selected Period</span>
          </div>
        </div>
        
        <div class="metric-card secondary">
          <div class="metric-header">
            <span class="metric-icon">💸</span>
            <span class="metric-title">Total Expenses</span>
          </div>
          <div class="metric-main">
            <span class="metric-number" id="total-expenses">$0</span>
            <span class="metric-subtitle" id="expenses-period">Selected Period</span>
          </div>
        </div>
        
        <div class="metric-card accent">
          <div class="metric-header">
            <span class="metric-icon">📊</span>
            <span class="metric-title">Net Cash Flow</span>
          </div>
          <div class="metric-main">
            <span class="metric-number" id="net-flow">$0</span>
            <span class="metric-subtitle" id="netflow-period">Selected Period</span>
          </div>
        </div>
        
        <div class="metric-card info">
          <div class="metric-header">
            <span class="metric-icon">🎯</span>
            <span class="metric-title">Savings Rate</span>
          </div>
          <div class="metric-main">
            <span class="metric-number" id="savings-rate">0%</span>
            <span class="metric-subtitle">Financial Health</span>
          </div>
        </div>
      </div>

      <!-- Dashboard Grid - Reorganized Layout -->
      <div class="dashboard-grid">
        <!-- Main Chart - Takes up left side -->
        <div class="card cash-flow-main">
          <div class="chart-header">
            <h3>📈 Cash Flow Trends</h3>
            <div class="chart-controls">
              <select id="period-select" class="clean-select">
                <option value="3months">Last 3 Months</option>
                <option value="6months">Last 6 Months</option>
                <option value="1year" selected>Last Year</option>
                <option value="2years">Last 2 Years</option>
              </select>
              <button id="refresh-data" class="modern-btn secondary">
                🔄 Refresh
              </button>
            </div>
          </div>
          <div class="chart-wrapper">
            <canvas id="cash-flow-chart"></canvas>
          </div>
        </div>

        <!-- Right Side Panel - Trend Analysis and Key Insights stacked -->
        <div class="insights-panel">
          <!-- Trend Analysis -->
          <div class="card">
            <h3>📈 Trend Analysis</h3>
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

          <!-- Key Insights -->
          <div class="card">
            <h3>💡 Key Insights</h3>
            <div id="key-insights" class="insight-content">
              <ul id="insights-list" class="insights-list">
                <li>Loading insights...</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly Breakdown Table -->
      <div class="card">
        <div class="table-header">
          <h3>📊 Monthly Breakdown</h3>
          <div class="table-controls">
            <button id="export-data" class="modern-btn secondary">
              📊 Export Data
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

      <!-- Loading Indicator -->
      <div id="loading-indicator" class="loading-indicator" style="display: none;">
        <div class="spinner"></div>
        <span>Loading cash flow data...</span>
      </div>

      <!-- Error Message -->
      <div id="error-message" class="error-message" style="display: none;"></div>
    `;

    // Add CSS styles
    this.addDashboardStyles();
  }

  /**
   * Add CSS styles for the dashboard
   */
  addDashboardStyles() {
    const styleId = 'cash-flow-dashboard-styles';
    if (document.getElementById(styleId)) {
      document.getElementById(styleId).remove(); // Remove existing styles
    }

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      /* CRITICAL: Make Analytics view full-width like Home page - HIGHEST PRIORITY */
      #analytics-view {
        width: 100vw !important;
        max-width: none !important;
        margin-left: calc(-50vw + 50%) !important;
        margin-right: calc(-50vw + 50%) !important;
        margin-top: -2rem !important;
        padding: 2rem !important;
        min-height: calc(100vh - 200px) !important;
        box-sizing: border-box !important;
        position: relative !important;
      }

      /* Alternative approach - break out of container completely */
      #analytics-view {
        position: relative !important;
        left: 50% !important;
        right: 50% !important;
        margin-left: -50vw !important;
        margin-right: -50vw !important;
        width: 100vw !important;
        max-width: 100vw !important;
        padding: 2rem !important;
        box-sizing: border-box !important;
      }

      #analytics-view > * {
        width: 100% !important;
        max-width: none !important;
        box-sizing: border-box !important;
      }

      /* Ensure dashboard header uses full width */
      #analytics-view .dashboard-header {
        width: 100% !important;
        max-width: none !important;
        margin: 0 0 3rem 0 !important; /* Added more space below header */
        padding: 2rem !important;
        box-sizing: border-box !important;
      }

      /* Ensure dashboard metrics use full width */
      #analytics-view .dashboard-metrics {
        width: 100% !important;
        max-width: none !important;
        margin: 0 0 3rem 0 !important; /* Added more space below metrics */
        padding: 0 !important;
        box-sizing: border-box !important;
      }

      /* Ensure dashboard grid uses full width with custom layout */
      #analytics-view .dashboard-grid {
        width: 100% !important;
        max-width: none !important;
        margin: 0 0 2rem 0 !important;
        padding: 0 !important;
        box-sizing: border-box !important;
        display: grid !important;
        grid-template-columns: 2.5fr 1fr !important; /* Cash Flow takes ~70%, Right panel takes ~30% */
        gap: 1.5rem !important;
      }

      /* Right side panel with stacked insights */
      #analytics-view .insights-panel {
        display: flex !important;
        flex-direction: column !important;
        gap: 1rem !important;
      }

      /* Make cash flow chart area larger */
      #analytics-view .cash-flow-main {
        min-height: 450px !important;
      }

      #analytics-view .cash-flow-main .chart-wrapper {
        height: 380px !important;
      }

      /* Responsive design for smaller screens */
      @media (max-width: 1024px) {
        #analytics-view .dashboard-grid {
          grid-template-columns: 1fr !important;
          gap: 1rem !important;
        }
        
        #analytics-view .insights-panel {
          flex-direction: row !important;
          gap: 1rem !important;
        }
        
        #analytics-view .insights-panel .card {
          flex: 1 !important;
        }
      }

      @media (max-width: 768px) {
        #analytics-view .insights-panel {
          flex-direction: column !important;
        }
      }

      /* Use existing home page styles - minimal custom CSS */
      #analytics-view .loading-indicator {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 40px;
        color: #6b7280;
      }

      #analytics-view .spinner {
        width: 20px;
        height: 20px;
        border: 2px solid #e5e7eb;
        border-top: 2px solid #3b82f6;
        border-radius: 50%;
        animation: analytics-spin 1s linear infinite;
      }

      @keyframes analytics-spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      #analytics-view .error-message {
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #dc2626;
        padding: 16px;
        border-radius: 8px;
        margin: 20px 0;
      }

      /* Chart specific styles */
      #analytics-view .chart-wrapper {
        position: relative;
        height: 400px;
        background: #fafbfc;
        border-radius: 8px;
        padding: 1rem;
        margin-top: 1rem;
      }

      #analytics-view .chart-wrapper canvas {
        max-width: 100% !important;
        max-height: 100% !important;
        width: 100% !important;
        height: 100% !important;
      }

      #analytics-view .chart-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0;
      }

      #analytics-view .chart-controls {
        display: flex;
        gap: 1rem;
        align-items: center;
      }

      #analytics-view .clean-select {
        padding: 0.5rem 0.75rem;
        border: 1px solid #e1e8ed;
        border-radius: 6px;
        background: white;
        color: #2c3e50;
        font-size: 0.85rem;
        cursor: pointer;
      }

      /* Trend analysis styles */
      #analytics-view .trend-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.75rem 0;
        border-bottom: 1px solid #f3f4f6;
      }

      #analytics-view .trend-item:last-child {
        border-bottom: none;
      }

      #analytics-view .trend-label {
        font-size: 0.875rem;
        color: #6b7280;
        font-weight: 500;
      }

      #analytics-view .trend-value {
        font-size: 0.875rem;
        font-weight: 600;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        background: #f3f4f6;
      }

      #analytics-view .trend-value.increasing {
        color: #10b981;
        background: #ecfdf5;
      }

      #analytics-view .trend-value.decreasing {
        color: #ef4444;
        background: #fef2f2;
      }

      #analytics-view .trend-value.stable {
        color: #6b7280;
        background: #f9fafb;
      }

      /* Insights list */
      #analytics-view .insights-list {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      #analytics-view .insights-list li {
        padding: 0.75rem 0;
        font-size: 0.875rem;
        color: #374151;
        border-bottom: 1px solid #f3f4f6;
        line-height: 1.5;
        position: relative;
        padding-left: 1rem;
      }

      #analytics-view .insights-list li:before {
        content: "•";
        color: #3b82f6;
        font-weight: bold;
        position: absolute;
        left: 0;
      }

      #analytics-view .insights-list li:last-child {
        border-bottom: none;
      }

      /* Table styles */
      #analytics-view .table-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
      }

      #analytics-view .table-wrapper {
        overflow-x: auto;
        border-radius: 8px;
        border: 1px solid #f3f4f6;
      }

      #analytics-view .data-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.875rem;
      }

      #analytics-view .data-table th {
        background: #f9fafb;
        padding: 1rem 0.75rem;
        text-align: left;
        font-weight: 600;
        color: #374151;
        border-bottom: 2px solid #e5e7eb;
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      #analytics-view .data-table td {
        padding: 1rem 0.75rem;
        border-bottom: 1px solid #f3f4f6;
        vertical-align: middle;
      }

      #analytics-view .data-table tr:hover {
        background: #f9fafb;
      }

      #analytics-view .loading-cell {
        text-align: center;
        color: #6b7280;
        font-style: italic;
        padding: 2rem;
      }

      /* Color classes for positive/negative values */
      #analytics-view .positive {
        color: #10b981;
      }

      #analytics-view .negative {
        color: #ef4444;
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
      console.log(`🔄 Period filter changed to: ${e.target.value}`);
      this.currentFilters.period = e.target.value;
      
      // Update period labels immediately when filter changes
      this.updatePeriodLabels();
      
      // Then load new data
      this.loadAndDisplayData();
    });

    // Refresh button
    document.getElementById('refresh-data').addEventListener('click', () => {
      console.log('🔄 Refresh button clicked - clearing cache and reloading data');
      
      // Clear any cached data in the cash flow engine
      if (this.cashFlowEngine && typeof this.cashFlowEngine.clearCache === 'function') {
        this.cashFlowEngine.clearCache();
      }
      
      this.loadAndDisplayData(true);
    });

    // Export data
    document.getElementById('export-data').addEventListener('click', () => {
      console.log('📊 Export data button clicked');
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

      console.log('🔄 Loading cash flow data...');
      console.log('🔍 Force refresh:', forceRefresh);

      // Update period labels immediately when loading starts
      this.updatePeriodLabels();

      // Clear any cached data if force refresh
      if (forceRefresh && this.cashFlowEngine && typeof this.cashFlowEngine.clearCache === 'function') {
        this.cashFlowEngine.clearCache();
      }

      // Load data from cash flow engine
      const analysisData = await this.cashFlowEngine.getCashFlowAnalysis({
        ...this.currentFilters,
        includeForecasting: this.currentFilters.includeForecasting
      });

      console.log('📊 Analysis data received:', analysisData);
      console.log('📊 Data points count:', analysisData.dataPoints ? analysisData.dataPoints.length : 0);

      this.currentData = analysisData;

      // Check if we have any data
      if (!analysisData.dataPoints || analysisData.dataPoints.length === 0) {
        console.warn('⚠️ No data points found, showing empty state');
        this.showEmptyState();
      } else {
        console.log('✅ Data points found, updating dashboard components');
        // Update all dashboard components
        this.updateSummaryCards(analysisData);
        this.updateMainChart(analysisData);
        this.updateInsights(analysisData);
        this.updateDataTable(analysisData);

        // Show/hide forecast section
        this.toggleForecastSection(analysisData.forecast);
      }
      
      // Force horizontal layout after data is loaded (non-critical)
      try {
        this.forceHorizontalLayout();
      } catch (layoutError) {
        console.warn('⚠️ Layout adjustment failed (non-critical):', layoutError.message);
        // Don't show this error to user - it's not critical
      }

      console.log('✅ Dashboard updated successfully with correct period labels');

    } catch (error) {
      console.error('❌ Error loading cash flow data:', error);
      
      // Only show error for critical data loading issues
      if (error.message.includes('database') || error.message.includes('SQL') || error.message.includes('not defined')) {
        // Show specific error message based on error type
        let errorMessage = 'Failed to load cash flow data. ';
        
        if (error.message.includes('not defined')) {
          errorMessage += 'Analytics components are not properly loaded. Please refresh the page.';
        } else if (error.message.includes('database') || error.message.includes('SQL')) {
          errorMessage += 'Database error occurred. Please check your data and try again.';
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage += 'Network error. Please check your connection and try again.';
        } else {
          errorMessage += `Error: ${error.message}. Please try again or contact support.`;
        }
        
        this.showError(errorMessage);
      } else {
        // For non-critical errors (like layout issues), just log them
        console.warn('⚠️ Non-critical error (not shown to user):', error.message);
      }
    } finally {
      this.isLoading = false;
      this.showLoading(false);
    }
  }

  /**
   * Show empty state when no data is available
   */
  showEmptyState() {
    try {
      // Update period labels first even in empty state
      this.updatePeriodLabels();
      
      // Update summary cards with zero values using the correct selectors
      const incomeElement = document.querySelector('#analytics-view .metric-card.primary .metric-number');
      if (incomeElement) incomeElement.textContent = '$0';

      const expensesElement = document.querySelector('#analytics-view .metric-card.secondary .metric-number');
      if (expensesElement) expensesElement.textContent = '$0';

      const netFlowElement = document.querySelector('#analytics-view .metric-card.accent .metric-number');
      if (netFlowElement) netFlowElement.textContent = '$0';

      const savingsRateElement = document.querySelector('#analytics-view .metric-card.info .metric-number');
      if (savingsRateElement) savingsRateElement.textContent = '0%';

      // Update trends
      const incomeTrendElement = document.getElementById('income-trend');
      if (incomeTrendElement) incomeTrendElement.textContent = 'No data';

      const expenseTrendElement = document.getElementById('expense-trend');
      if (expenseTrendElement) expenseTrendElement.textContent = 'No data';

      const netFlowTrendElement = document.getElementById('net-flow-trend');
      if (netFlowTrendElement) netFlowTrendElement.textContent = 'No data';

      // Update insights
      const insightsList = document.getElementById('insights-list');
      if (insightsList) {
        insightsList.innerHTML = '<li>No financial data available. Add some expense reports to see insights.</li>';
      }

      // Update table
      const tableBody = document.getElementById('cash-flow-table-body');
      if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="6" class="loading-cell">No data available. Add some closed expense reports to see cash flow analysis.</td></tr>';
      }

      console.log('📊 Empty state displayed with updated period labels');
    } catch (error) {
      console.error('❌ Error showing empty state:', error);
    }
  }

  /**
   * Update summary cards with analysis data
   * @param {object} analysisData - Cash flow analysis data
   */
  updateSummaryCards(analysisData) {
    const { summary } = analysisData;
    
    try {
      // Update period labels first based on current filter
      this.updatePeriodLabels();
      
      // Total Income - using metric-number class structure
      const incomeElement = document.querySelector('#analytics-view .metric-card.primary .metric-number');
      if (incomeElement) {
        incomeElement.textContent = this.formatCurrency(summary.totals.incoming);
      }
      
      // Total Expenses
      const expensesElement = document.querySelector('#analytics-view .metric-card.secondary .metric-number');
      if (expensesElement) {
        expensesElement.textContent = this.formatCurrency(summary.totals.outgoing);
      }
      
      // Net Cash Flow
      const netFlowElement = document.querySelector('#analytics-view .metric-card.accent .metric-number');
      if (netFlowElement) {
        netFlowElement.textContent = this.formatCurrency(summary.totals.netFlow);
        netFlowElement.className = `metric-number ${summary.totals.netFlow >= 0 ? 'positive' : 'negative'}`;
      }
      
      // Savings Rate
      const savingsRateElement = document.querySelector('#analytics-view .metric-card.info .metric-number');
      if (savingsRateElement) {
        savingsRateElement.textContent = `${summary.ratios.savings}%`;
        savingsRateElement.className = `metric-number ${summary.ratios.savings >= 20 ? 'positive' : summary.ratios.savings >= 10 ? '' : 'negative'}`;
      }

      console.log('✅ Summary cards updated successfully with period labels');
    } catch (error) {
      console.error('❌ Error updating summary cards:', error);
    }
  }

  /**
   * Update period labels based on current filter selection
   */
  updatePeriodLabels() {
    const periodSelect = document.getElementById('period-select');
    const selectedPeriod = periodSelect ? periodSelect.value : '1year';
    
    let periodLabel;
    switch (selectedPeriod) {
      case '3months':
        periodLabel = 'Last 3 Months';
        break;
      case '6months':
        periodLabel = 'Last 6 Months';
        break;
      case '1year':
        periodLabel = 'Last Year';
        break;
      case '2years':
        periodLabel = 'Last 2 Years';
        break;
      default:
        periodLabel = 'Selected Period';
    }
    
    console.log(`🏷️ Updating period labels to: "${periodLabel}" (filter: ${selectedPeriod})`);
    
    // Update all period labels in summary cards
    const incomePeriod = document.getElementById('income-period');
    const expensesPeriod = document.getElementById('expenses-period');
    const netflowPeriod = document.getElementById('netflow-period');
    
    if (incomePeriod) {
      incomePeriod.textContent = periodLabel;
      console.log(`✅ Updated income period label to: ${periodLabel}`);
    } else {
      console.warn('⚠️ Income period element not found');
    }
    
    if (expensesPeriod) {
      expensesPeriod.textContent = periodLabel;
      console.log(`✅ Updated expenses period label to: ${periodLabel}`);
    } else {
      console.warn('⚠️ Expenses period element not found');
    }
    
    if (netflowPeriod) {
      netflowPeriod.textContent = periodLabel;
      console.log(`✅ Updated net flow period label to: ${periodLabel}`);
    } else {
      console.warn('⚠️ Net flow period element not found');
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
    
    console.log('📈 Updating main chart with data points:', dataPoints);
    
    if (!dataPoints || dataPoints.length === 0) {
      console.warn('⚠️ No data points for chart');
      return;
    }

    try {
      const labels = dataPoints.map(d => this.formatMonthLabel(d.month));
      const chartData = {
        labels,
        incoming: dataPoints.map(d => d.incoming),
        outgoing: dataPoints.map(d => d.outgoing),
        netFlow: dataPoints.map(d => d.netFlow)
      };
      
      console.log('📊 Chart data prepared:', chartData);
      console.log('📊 Chart labels:', labels);
      console.log('📊 Data points count:', dataPoints.length);

      // Add forecast data if available
      if (forecast && forecast.hasForecasting) {
        const forecastLabels = forecast.forecast.map(d => this.formatMonthLabel(d.month) + ' (Forecast)');
        chartData.labels = [...chartData.labels, ...forecastLabels];
        
        // Extend data arrays with forecast values
        chartData.incoming = [...chartData.incoming, ...forecast.forecast.map(d => d.incoming)];
        chartData.outgoing = [...chartData.outgoing, ...forecast.forecast.map(d => d.outgoing)];
        chartData.netFlow = [...chartData.netFlow, ...forecast.forecast.map(d => d.netFlow)];
        
        console.log('🔮 Added forecast data to chart:', chartData);
      }

      this.chartManager.createCashFlowChart('cash-flow-chart', chartData, {
        responsive: true,
        maintainAspectRatio: false, /* Allow chart to fill container */
        layout: {
          padding: {
            top: 20,
            right: 20,
            bottom: 20,
            left: 20
          }
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'center',
            labels: {
              padding: 20,
              usePointStyle: true,
              font: { size: 12 }
            }
          },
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
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: '#f3f4f6'
            },
            ticks: {
              padding: 10,
              callback: function(value) {
                return new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                }).format(value);
              }
            }
          },
          x: {
            grid: {
              color: '#f3f4f6'
            },
            ticks: {
              padding: 10,
              maxRotation: 45,
              minRotation: 0
            }
          }
        }
      });
      
      console.log('✅ Chart updated successfully');
    } catch (error) {
      console.error('❌ Error updating chart:', error);
    }
  }

  /**
   * Ensure chart is properly sized and not cut off
   */
  ensureChartProperSizing() {
    setTimeout(() => {
      try {
        const chartWrapper = document.querySelector('#analytics-view .chart-wrapper');
        const canvas = document.querySelector('#analytics-view #cash-flow-chart');
        
        if (chartWrapper && chartWrapper.style) {
          console.log('🔧 Ensuring chart proper sizing');
          
          // Force container dimensions
          chartWrapper.style.height = '450px';
          chartWrapper.style.width = '100%';
          chartWrapper.style.overflow = 'visible';
          chartWrapper.style.position = 'relative';
          chartWrapper.style.boxSizing = 'border-box';
          
          // Force canvas dimensions if canvas exists
          if (canvas && canvas.style) {
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            canvas.style.maxWidth = '100%';
            canvas.style.maxHeight = '100%';
            canvas.style.display = 'block';
          }
          
          // Trigger chart resize if Chart.js instance is available
          if (window.Chart && window.Chart.getChart && canvas) {
            const chartInstance = window.Chart.getChart(canvas);
            if (chartInstance && typeof chartInstance.resize === 'function') {
              chartInstance.resize();
              console.log('✅ Chart resized successfully');
            }
          }
          
          console.log('✅ Chart sizing ensured');
        } else {
          console.warn('⚠️ Chart wrapper not found or has no style property');
        }
      } catch (error) {
        console.error('❌ Error ensuring chart sizing:', error);
        // Don't throw the error, just log it
      }
    }, 200);
  }

  /**
   * Update insights sections
   * @param {object} analysisData - Cash flow analysis data
   */
  updateInsights(analysisData) {
    const { trends, seasonalPatterns, summary } = analysisData;

    try {
      // Update trend analysis
      const incomeTrendElement = document.getElementById('income-trend');
      if (incomeTrendElement) {
        incomeTrendElement.textContent = this.formatTrendText(trends.incoming.direction, trends.incoming.strength);
        incomeTrendElement.className = `trend-value ${trends.incoming.direction}`;
      }

      const expenseTrendElement = document.getElementById('expense-trend');
      if (expenseTrendElement) {
        expenseTrendElement.textContent = this.formatTrendText(trends.outgoing.direction, trends.outgoing.strength);
        expenseTrendElement.className = `trend-value ${trends.outgoing.direction}`;
      }

      const netFlowTrendElement = document.getElementById('net-flow-trend');
      if (netFlowTrendElement) {
        netFlowTrendElement.textContent = this.formatTrendText(trends.netFlow.direction, trends.netFlow.strength);
        netFlowTrendElement.className = `trend-value ${trends.netFlow.direction}`;
      }

      // Update key insights
      const insightsList = document.getElementById('insights-list');
      if (insightsList) {
        insightsList.innerHTML = '';
        
        const allInsights = [
          ...summary.insights,
          ...(seasonalPatterns.insights || [])
        ];

        if (allInsights.length === 0) {
          allInsights.push('No specific insights available with current data.');
        }

        allInsights.forEach(insight => {
          const li = document.createElement('li');
          li.textContent = insight;
          insightsList.appendChild(li);
        });
      }

      console.log('✅ Insights updated successfully');
    } catch (error) {
      console.error('❌ Error updating insights:', error);
    }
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
    
    if (!tableBody) {
      console.warn('⚠️ Table body element not found');
      return;
    }
    
    if (!dataPoints || dataPoints.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6" class="loading-cell">No data available</td></tr>';
      return;
    }

    try {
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

      console.log('✅ Data table updated successfully');
    } catch (error) {
      console.error('❌ Error updating data table:', error);
    }
  }

  /**
   * Toggle forecast section visibility
   * @param {object} forecast - Forecast data
   */
  toggleForecastSection(forecast) {
    const forecastCard = document.getElementById('forecast-card');
    
    // Check if forecast card exists before trying to access it
    if (!forecastCard) {
      console.log('Forecast card element not found - forecast functionality not implemented in current HTML structure');
      return;
    }
    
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
    // Check if forecast elements exist before trying to access them
    const forecastChart = document.getElementById('forecast-chart');
    const summaryElement = document.getElementById('forecast-summary');
    
    if (!forecastChart || !summaryElement) {
      console.log('Forecast elements not found - forecast functionality not implemented in current HTML structure');
      return;
    }
    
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
    if (!monthString) {
      console.warn('⚠️ formatMonthLabel received empty monthString');
      return 'Unknown';
    }

    // Handle different month string formats
    if (monthString.includes('(')) {
      // Handle format like "2022-12 (December 2022)"
      const parts = monthString.split('(');
      if (parts.length > 1) {
        const reportName = parts[1].replace(')', '').trim();
        return reportName;
      }
    }

    // Parse the year and month directly to avoid timezone issues
    const parts = monthString.split('-');
    if (parts.length !== 2) {
      console.warn('⚠️ formatMonthLabel received invalid format:', monthString);
      return monthString; // Return as-is if format is unexpected
    }

    const [year, month] = parts;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = parseInt(month, 10) - 1; // Convert to 0-based index
    
    if (monthIndex < 0 || monthIndex >= 12) {
      console.warn('⚠️ formatMonthLabel received invalid month:', month);
      return `${month} ${year}`;
    }

    return `${monthNames[monthIndex]} ${year}`;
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

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CashFlowDashboard;
} else {
  window.CashFlowDashboard = CashFlowDashboard;
}