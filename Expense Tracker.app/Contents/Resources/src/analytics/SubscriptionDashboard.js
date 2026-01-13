const ChartManager = require('./ChartManager');
const SubscriptionIntelligenceEngine = require('./SubscriptionIntelligenceEngine');

/**
 * Subscription Dashboard UI Component
 * Provides subscription analysis with cost metrics, price alerts, and optimization suggestions
 */
class SubscriptionDashboard {
  constructor(database) {
    this.database = database;
    this.subscriptionEngine = new SubscriptionIntelligenceEngine(database);
    this.chartManager = new ChartManager();
    this.currentFilters = {
      period: '1year',
      includeInactive: false,
      minOccurrences: 2
    };
    this.currentData = null;
    this.isLoading = false;
  }

  /**
   * Initialize the subscription dashboard
   * @param {string} containerId - Container element ID
   */
  async initialize(containerId) {
    try {
      this.containerId = containerId;
      this.renderDashboardStructure();
      this.setupEventListeners();
      await this.loadAndDisplayData();
    } catch (error) {
      console.error('Error initializing subscription dashboard:', error);
      this.showError('Failed to initialize subscription dashboard');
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
      <div class="subscription-dashboard">
        <!-- Dashboard Header -->
        <div class="dashboard-header">
          <h2 class="dashboard-title">Subscription Intelligence</h2>
          <div class="dashboard-controls">
            <div class="filter-group">
              <label for="sub-period-select">Analysis Period:</label>
              <select id="sub-period-select" class="filter-select">
                <option value="6months">Last 6 Months</option>
                <option value="1year" selected>Last Year</option>
                <option value="2years">Last 2 Years</option>
              </select>
            </div>
            
            <div class="filter-group">
              <label for="min-occurrences">Min Occurrences:</label>
              <select id="min-occurrences" class="filter-select">
                <option value="2" selected>2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="6">6+</option>
              </select>
            </div>
            
            <div class="filter-group">
              <label class="checkbox-label">
                <input type="checkbox" id="include-inactive">
                <span class="checkmark"></span>
                Include Inactive
              </label>
            </div>
            
            <button id="refresh-subscriptions" class="btn btn-primary">
              <span class="btn-icon">🔄</span>
              Refresh
            </button>
          </div>
        </div>

        <!-- Loading Indicator -->
        <div id="sub-loading-indicator" class="loading-indicator" style="display: none;">
          <div class="spinner"></div>
          <span>Analyzing subscriptions...</span>
        </div>

        <!-- Error Message -->
        <div id="sub-error-message" class="error-message" style="display: none;"></div>

        <!-- Summary Cards -->
        <div class="summary-cards">
          <div class="summary-card total-subscriptions-card">
            <div class="card-header">
              <h3>Total Subscriptions</h3>
              <span class="card-icon">📱</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="total-subscriptions">0</div>
              <div class="card-change" id="subscription-trend">--</div>
            </div>
          </div>
          
          <div class="summary-card monthly-spend-card">
            <div class="card-header">
              <h3>Monthly Spend</h3>
              <span class="card-icon">💰</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="monthly-spend">$0</div>
              <div class="card-change" id="spend-change">--</div>
            </div>
          </div>
          
          <div class="summary-card annual-spend-card">
            <div class="card-header">
              <h3>Annual Spend</h3>
              <span class="card-icon">📊</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="annual-spend">$0</div>
              <div class="card-change" id="annual-projection">--</div>
            </div>
          </div>
          
          <div class="summary-card avg-cost-card">
            <div class="card-header">
              <h3>Avg Cost</h3>
              <span class="card-icon">📈</span>
            </div>
            <div class="card-content">
              <div class="card-value" id="avg-subscription-cost">$0</div>
              <div class="card-change" id="cost-efficiency">--</div>
            </div>
          </div>
        </div>

        <!-- Price Change Alerts -->
        <div class="alerts-section" id="price-alerts-section" style="display: none;">
          <div class="alerts-header">
            <h3>🚨 Price Change Alerts</h3>
            <span class="alerts-count" id="alerts-count">0 alerts</span>
          </div>
          <div class="alerts-container" id="price-alerts-container">
            <!-- Price alerts will be populated here -->
          </div>
        </div>

        <!-- Charts Section -->
        <div class="charts-section">
          <div class="charts-grid">
            <!-- Category Breakdown Chart -->
            <div class="chart-container">
              <div class="chart-header">
                <h3>Spending by Category</h3>
                <div class="chart-controls">
                  <button id="export-category-chart" class="btn btn-secondary">
                    <span class="btn-icon">📥</span>
                    Export
                  </button>
                </div>
              </div>
              <div class="chart-wrapper">
                <canvas id="category-breakdown-chart"></canvas>
              </div>
            </div>

            <!-- Subscription Timeline Chart -->
            <div class="chart-container">
              <div class="chart-header">
                <h3>Subscription Timeline</h3>
                <div class="chart-controls">
                  <button id="export-timeline-chart" class="btn btn-secondary">
                    <span class="btn-icon">📥</span>
                    Export
                  </button>
                </div>
              </div>
              <div class="chart-wrapper">
                <canvas id="subscription-timeline-chart"></canvas>
              </div>
            </div>
          </div>
        </div>

        <!-- Optimization Recommendations -->
        <div class="recommendations-section">
          <div class="recommendations-header">
            <h3>💡 Optimization Recommendations</h3>
            <div class="potential-savings" id="potential-savings">
              Potential Annual Savings: <span class="savings-amount">$0</span>
            </div>
          </div>
          <div class="recommendations-container" id="recommendations-container">
            <div class="no-recommendations">
              <p>Loading recommendations...</p>
            </div>
          </div>
        </div>

        <!-- Detailed Subscription List -->
        <div class="subscriptions-list-section">
          <div class="list-header">
            <h3>Subscription Details</h3>
            <div class="list-controls">
              <div class="view-toggle">
                <button class="view-toggle-btn active" data-view="cards" id="cards-view-btn">
                  <span>⊞</span> Cards
                </button>
                <button class="view-toggle-btn" data-view="table" id="table-view-btn">
                  <span>☰</span> Table
                </button>
              </div>
              <button id="export-subscriptions" class="btn btn-secondary">
                <span class="btn-icon">📊</span>
                Export Data
              </button>
            </div>
          </div>
          
          <!-- Cards View -->
          <div class="subscriptions-cards" id="subscriptions-cards">
            <!-- Subscription cards will be populated here -->
          </div>
          
          <!-- Table View -->
          <div class="subscriptions-table-wrapper" id="subscriptions-table-wrapper" style="display: none;">
            <table class="subscriptions-table">
              <thead>
                <tr>
                  <th>Subscription</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Monthly Cost</th>
                  <th>Annual Cost</th>
                  <th>Utilization</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody id="subscriptions-table-body">
                <tr>
                  <td colspan="7" class="loading-cell">Loading subscriptions...</td>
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
   * Add CSS styles for the subscription dashboard
   */
  addDashboardStyles() {
    const styleId = 'subscription-dashboard-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .subscription-dashboard {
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
        color: #6b7280;
      }

      .card-change.positive {
        color: #10b981;
      }

      .card-change.negative {
        color: #ef4444;
      }

      .alerts-section {
        background: #fef3c7;
        border: 1px solid #f59e0b;
        border-radius: 12px;
        padding: 20px;
        margin-bottom: 30px;
      }

      .alerts-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
      }

      .alerts-header h3 {
        font-size: 18px;
        font-weight: 600;
        color: #92400e;
        margin: 0;
      }

      .alerts-count {
        font-size: 14px;
        color: #92400e;
        font-weight: 500;
      }

      .alerts-container {
        display: grid;
        gap: 12px;
      }

      .price-alert {
        background: white;
        border: 1px solid #f59e0b;
        border-radius: 8px;
        padding: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .alert-content {
        flex: 1;
      }

      .alert-title {
        font-weight: 600;
        color: #92400e;
        margin-bottom: 4px;
      }

      .alert-description {
        font-size: 14px;
        color: #78350f;
      }

      .alert-amount {
        font-size: 18px;
        font-weight: 700;
        color: #dc2626;
      }

      .charts-section {
        margin-bottom: 30px;
      }

      .charts-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
        gap: 20px;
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
        height: 300px;
      }

      .recommendations-section {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 24px;
        margin-bottom: 30px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .recommendations-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
      }

      .recommendations-header h3 {
        font-size: 18px;
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .potential-savings {
        font-size: 14px;
        color: #6b7280;
      }

      .savings-amount {
        font-weight: 600;
        color: #10b981;
      }

      .recommendations-container {
        display: grid;
        gap: 16px;
      }

      .recommendation-card {
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        padding: 16px;
        background: #f9fafb;
      }

      .recommendation-card.high-priority {
        border-color: #ef4444;
        background: #fef2f2;
      }

      .recommendation-card.medium-priority {
        border-color: #f59e0b;
        background: #fef3c7;
      }

      .recommendation-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 8px;
      }

      .recommendation-title {
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .recommendation-priority {
        font-size: 12px;
        padding: 4px 8px;
        border-radius: 4px;
        font-weight: 500;
        text-transform: uppercase;
      }

      .recommendation-priority.high {
        background: #ef4444;
        color: white;
      }

      .recommendation-priority.medium {
        background: #f59e0b;
        color: white;
      }

      .recommendation-priority.low {
        background: #6b7280;
        color: white;
      }

      .recommendation-description {
        font-size: 14px;
        color: #6b7280;
        margin-bottom: 8px;
      }

      .recommendation-savings {
        font-size: 14px;
        font-weight: 600;
        color: #10b981;
      }

      .subscriptions-list-section {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .list-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        flex-wrap: wrap;
        gap: 16px;
      }

      .list-header h3 {
        font-size: 18px;
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .list-controls {
        display: flex;
        gap: 16px;
        align-items: center;
      }

      .view-toggle {
        display: flex;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        overflow: hidden;
      }

      .view-toggle-btn {
        padding: 8px 12px;
        border: none;
        background: white;
        color: #6b7280;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        gap: 4px;
      }

      .view-toggle-btn.active {
        background: #3b82f6;
        color: white;
      }

      .subscriptions-cards {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 20px;
      }

      .subscription-card {
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        padding: 20px;
        background: white;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      }

      .subscription-card-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 12px;
      }

      .subscription-name {
        font-size: 16px;
        font-weight: 600;
        color: #1f2937;
        margin: 0;
      }

      .subscription-category {
        font-size: 12px;
        padding: 4px 8px;
        border-radius: 4px;
        background: #f3f4f6;
        color: #6b7280;
        font-weight: 500;
      }

      .subscription-details {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-bottom: 12px;
      }

      .detail-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .detail-label {
        font-size: 12px;
        color: #6b7280;
        font-weight: 500;
      }

      .detail-value {
        font-size: 14px;
        color: #1f2937;
        font-weight: 600;
      }

      .utilization-bar {
        width: 100%;
        height: 6px;
        background: #e5e7eb;
        border-radius: 3px;
        overflow: hidden;
        margin-top: 8px;
      }

      .utilization-fill {
        height: 100%;
        border-radius: 3px;
        transition: width 0.3s ease;
      }

      .utilization-fill.high {
        background: #10b981;
      }

      .utilization-fill.medium {
        background: #f59e0b;
      }

      .utilization-fill.low {
        background: #ef4444;
      }

      .subscriptions-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
      }

      .subscriptions-table th {
        background: #f9fafb;
        padding: 12px;
        text-align: left;
        font-weight: 600;
        color: #374151;
        border-bottom: 1px solid #e5e7eb;
      }

      .subscriptions-table td {
        padding: 12px;
        border-bottom: 1px solid #f3f4f6;
      }

      .subscriptions-table tr:hover {
        background: #f9fafb;
      }

      .loading-cell {
        text-align: center;
        color: #6b7280;
        font-style: italic;
      }

      .no-recommendations {
        text-align: center;
        color: #6b7280;
        padding: 40px;
      }

      /* Responsive Design */
      @media (max-width: 768px) {
        .subscription-dashboard {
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

        .charts-grid {
          grid-template-columns: 1fr;
        }

        .subscriptions-cards {
          grid-template-columns: 1fr;
        }

        .chart-wrapper {
          height: 250px;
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
    document.getElementById('sub-period-select').addEventListener('change', (e) => {
      this.currentFilters.period = e.target.value;
      this.loadAndDisplayData();
    });

    // Min occurrences filter change
    document.getElementById('min-occurrences').addEventListener('change', (e) => {
      this.currentFilters.minOccurrences = parseInt(e.target.value);
      this.loadAndDisplayData();
    });

    // Include inactive toggle
    document.getElementById('include-inactive').addEventListener('change', (e) => {
      this.currentFilters.includeInactive = e.target.checked;
      this.loadAndDisplayData();
    });

    // Refresh button
    document.getElementById('refresh-subscriptions').addEventListener('click', () => {
      this.loadAndDisplayData(true);
    });

    // View toggle
    document.getElementById('cards-view-btn').addEventListener('click', () => {
      this.switchView('cards');
    });

    document.getElementById('table-view-btn').addEventListener('click', () => {
      this.switchView('table');
    });

    // Export buttons
    document.getElementById('export-category-chart').addEventListener('click', () => {
      this.exportChart('category-breakdown-chart');
    });

    document.getElementById('export-timeline-chart').addEventListener('click', () => {
      this.exportChart('subscription-timeline-chart');
    });

    document.getElementById('export-subscriptions').addEventListener('click', () => {
      this.exportSubscriptionData();
    });
  }

  /**
   * Load and display subscription data
   * @param {boolean} forceRefresh - Force refresh from database
   */
  async loadAndDisplayData(forceRefresh = false) {
    if (this.isLoading) return;

    try {
      this.isLoading = true;
      this.showLoading(true);
      this.hideError();

      // Load data from subscription engine
      const analysisData = await this.subscriptionEngine.analyzeSubscriptions({
        ...this.currentFilters
      });

      this.currentData = analysisData;

      // Update all dashboard components
      this.updateSummaryCards(analysisData);
      this.updatePriceAlerts(analysisData.priceChanges);
      this.updateCharts(analysisData);
      this.updateRecommendations(analysisData.recommendations);
      this.updateSubscriptionsList(analysisData.subscriptions);

    } catch (error) {
      console.error('Error loading subscription data:', error);
      this.showError('Failed to load subscription data. Please try again.');
    } finally {
      this.isLoading = false;
      this.showLoading(false);
    }
  }

  /**
   * Update summary cards with analysis data
   * @param {object} analysisData - Subscription analysis data
   */
  updateSummaryCards(analysisData) {
    const { summary } = analysisData;
    
    // Total Subscriptions
    document.getElementById('total-subscriptions').textContent = summary.totalSubscriptions;
    
    // Monthly Spend
    document.getElementById('monthly-spend').textContent = 
      this.formatCurrency(summary.totalMonthlySpend);
    
    // Annual Spend
    document.getElementById('annual-spend').textContent = 
      this.formatCurrency(summary.totalAnnualSpend);
    
    // Average Cost
    document.getElementById('avg-subscription-cost').textContent = 
      this.formatCurrency(summary.averageSubscriptionCost);

    // Update trend indicators
    this.updateTrendIndicators(analysisData);
  }

  /**
   * Update trend indicators
   * @param {object} analysisData - Analysis data
   */
  updateTrendIndicators(analysisData) {
    const { summary } = analysisData;
    
    // Subscription trend (simplified)
    const trendElement = document.getElementById('subscription-trend');
    if (summary.totalSubscriptions > 10) {
      trendElement.textContent = 'High Volume';
      trendElement.className = 'card-change negative';
    } else if (summary.totalSubscriptions > 5) {
      trendElement.textContent = 'Moderate';
      trendElement.className = 'card-change';
    } else {
      trendElement.textContent = 'Conservative';
      trendElement.className = 'card-change positive';
    }

    // Spend change (based on price changes)
    const spendChangeElement = document.getElementById('spend-change');
    if (summary.priceChangeImpact.totalIncreases > 0) {
      spendChangeElement.textContent = `+$${summary.priceChangeImpact.totalIncreases.toFixed(0)}`;
      spendChangeElement.className = 'card-change negative';
    } else {
      spendChangeElement.textContent = 'Stable';
      spendChangeElement.className = 'card-change positive';
    }

    // Annual projection
    const projectionElement = document.getElementById('annual-projection');
    projectionElement.textContent = `${summary.totalSubscriptions} services`;
    projectionElement.className = 'card-change';

    // Cost efficiency
    const efficiencyElement = document.getElementById('cost-efficiency');
    if (summary.averageSubscriptionCost > 50) {
      efficiencyElement.textContent = 'Premium';
      efficiencyElement.className = 'card-change negative';
    } else if (summary.averageSubscriptionCost > 20) {
      efficiencyElement.textContent = 'Standard';
      efficiencyElement.className = 'card-change';
    } else {
      efficiencyElement.textContent = 'Budget';
      efficiencyElement.className = 'card-change positive';
    }
  }

  /**
   * Update price change alerts
   * @param {Array} priceChanges - Price change data
   */
  updatePriceAlerts(priceChanges) {
    const alertsSection = document.getElementById('price-alerts-section');
    const alertsContainer = document.getElementById('price-alerts-container');
    const alertsCount = document.getElementById('alerts-count');

    const significantChanges = priceChanges.filter(change => 
      change.priceChangePercentage > 10 || change.totalPriceChange > 10);

    if (significantChanges.length === 0) {
      alertsSection.style.display = 'none';
      return;
    }

    alertsSection.style.display = 'block';
    alertsCount.textContent = `${significantChanges.length} alert${significantChanges.length !== 1 ? 's' : ''}`;

    alertsContainer.innerHTML = significantChanges.map(change => `
      <div class="price-alert">
        <div class="alert-content">
          <div class="alert-title">${change.subscriptionName}</div>
          <div class="alert-description">
            Price increased by ${change.priceChangePercentage.toFixed(1)}% 
            (${change.changes.length} change${change.changes.length !== 1 ? 's' : ''})
          </div>
        </div>
        <div class="alert-amount">+$${change.totalPriceChange.toFixed(2)}</div>
      </div>
    `).join('');
  }

  /**
   * Update charts with subscription data
   * @param {object} analysisData - Analysis data
   */
  updateCharts(analysisData) {
    this.updateCategoryChart(analysisData);
    this.updateTimelineChart(analysisData);
  }

  /**
   * Update category breakdown chart
   * @param {object} analysisData - Analysis data
   */
  updateCategoryChart(analysisData) {
    const { roiAnalysis } = analysisData;
    
    if (!roiAnalysis.byCategory) return;

    const categories = Object.keys(roiAnalysis.byCategory).filter(cat => 
      roiAnalysis.byCategory[cat].subscriptionCount > 0);
    
    if (categories.length === 0) return;

    const chartData = {
      labels: categories,
      values: categories.map(cat => roiAnalysis.byCategory[cat].totalMonthlyCost),
      colors: this.generateCategoryColors(categories)
    };

    this.chartManager.createSubscriptionChart('category-breakdown-chart', chartData, {
      plugins: {
        tooltip: {
          callbacks: {
            label: function(context) {
              const category = context.label;
              const value = context.parsed;
              const count = roiAnalysis.byCategory[category].subscriptionCount;
              return `${category}: $${value.toFixed(2)}/month (${count} subscription${count !== 1 ? 's' : ''})`;
            }
          }
        }
      }
    });
  }

  /**
   * Update subscription timeline chart
   * @param {object} analysisData - Analysis data
   */
  updateTimelineChart(analysisData) {
    const { subscriptions } = analysisData;
    const allSubscriptions = Object.values(subscriptions).flat();
    
    if (allSubscriptions.length === 0) return;

    // Group subscriptions by month for timeline
    const monthlyData = {};
    
    allSubscriptions.forEach(subscription => {
      const startMonth = subscription.timeline.firstSeen.substring(0, 7); // YYYY-MM
      const endMonth = subscription.timeline.lastSeen.substring(0, 7);
      
      // Add to start month
      if (!monthlyData[startMonth]) {
        monthlyData[startMonth] = { started: 0, active: 0 };
      }
      monthlyData[startMonth].started++;
    });

    const sortedMonths = Object.keys(monthlyData).sort();
    const chartData = {
      labels: sortedMonths.map(month => this.formatMonthLabel(month)),
      datasets: [{
        label: 'New Subscriptions',
        data: sortedMonths.map(month => monthlyData[month].started),
        backgroundColor: '#3b82f6',
        borderColor: '#3b82f6',
        borderWidth: 1
      }]
    };

    this.chartManager.createCategoryTrendsChart('subscription-timeline-chart', {
      labels: chartData.labels,
      values: chartData.datasets[0].data,
      colors: ['#3b82f6']
    });
  }

  /**
   * Update recommendations section
   * @param {Array} recommendations - Recommendations data
   */
  updateRecommendations(recommendations) {
    const container = document.getElementById('recommendations-container');
    const savingsElement = document.querySelector('.savings-amount');
    
    if (!recommendations || recommendations.length === 0) {
      container.innerHTML = '<div class="no-recommendations"><p>No optimization recommendations at this time.</p></div>';
      savingsElement.textContent = '$0';
      return;
    }

    // Calculate total potential savings
    const totalSavings = recommendations.reduce((sum, rec) => 
      sum + (rec.potentialSavings || 0), 0);
    savingsElement.textContent = `$${totalSavings.toFixed(0)}`;

    // Render recommendations
    container.innerHTML = recommendations.map(rec => `
      <div class="recommendation-card ${rec.priority}-priority">
        <div class="recommendation-header">
          <h4 class="recommendation-title">${rec.title}</h4>
          <span class="recommendation-priority ${rec.priority}">${rec.priority}</span>
        </div>
        <div class="recommendation-description">${rec.description}</div>
        ${rec.potentialSavings ? `<div class="recommendation-savings">Potential savings: $${rec.potentialSavings.toFixed(2)}/year</div>` : ''}
      </div>
    `).join('');
  }

  /**
   * Update subscriptions list
   * @param {object} categorizedSubscriptions - Categorized subscriptions
   */
  updateSubscriptionsList(categorizedSubscriptions) {
    const allSubscriptions = Object.entries(categorizedSubscriptions)
      .flatMap(([category, subs]) => 
        subs.map(sub => ({ ...sub, category }))
      );

    this.updateSubscriptionCards(allSubscriptions);
    this.updateSubscriptionTable(allSubscriptions);
  }

  /**
   * Update subscription cards view
   * @param {Array} subscriptions - All subscriptions
   */
  updateSubscriptionCards(subscriptions) {
    const container = document.getElementById('subscriptions-cards');
    
    if (subscriptions.length === 0) {
      container.innerHTML = '<div class="no-subscriptions"><p>No subscriptions detected.</p></div>';
      return;
    }

    container.innerHTML = subscriptions.map(subscription => {
      const utilizationScore = this.calculateUtilizationScore(subscription);
      const utilizationClass = utilizationScore >= 70 ? 'high' : utilizationScore >= 40 ? 'medium' : 'low';
      const monthlyCost = this.convertToMonthlyCost(subscription);
      
      return `
        <div class="subscription-card">
          <div class="subscription-card-header">
            <h4 class="subscription-name">${subscription.name}</h4>
            <span class="subscription-category">${subscription.category}</span>
          </div>
          <div class="subscription-details">
            <div class="detail-item">
              <span class="detail-label">Type</span>
              <span class="detail-value">${subscription.subscriptionType}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Monthly Cost</span>
              <span class="detail-value">${this.formatCurrency(monthlyCost)}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Annual Cost</span>
              <span class="detail-value">${this.formatCurrency(monthlyCost * 12)}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Occurrences</span>
              <span class="detail-value">${subscription.statistics.occurrences}</span>
            </div>
          </div>
          <div class="detail-item">
            <span class="detail-label">Utilization Score</span>
            <span class="detail-value">${utilizationScore}%</span>
            <div class="utilization-bar">
              <div class="utilization-fill ${utilizationClass}" style="width: ${utilizationScore}%"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Update subscription table view
   * @param {Array} subscriptions - All subscriptions
   */
  updateSubscriptionTable(subscriptions) {
    const tableBody = document.getElementById('subscriptions-table-body');
    
    if (subscriptions.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" class="loading-cell">No subscriptions detected</td></tr>';
      return;
    }

    tableBody.innerHTML = subscriptions.map(subscription => {
      const utilizationScore = this.calculateUtilizationScore(subscription);
      const monthlyCost = this.convertToMonthlyCost(subscription);
      const status = utilizationScore >= 70 ? 'Active' : utilizationScore >= 40 ? 'Moderate' : 'Low Usage';
      
      return `
        <tr>
          <td>${subscription.name}</td>
          <td>${subscription.category}</td>
          <td>${subscription.subscriptionType}</td>
          <td>${this.formatCurrency(monthlyCost)}</td>
          <td>${this.formatCurrency(monthlyCost * 12)}</td>
          <td>${utilizationScore}%</td>
          <td><span class="status-badge ${status.toLowerCase().replace(' ', '-')}">${status}</span></td>
        </tr>
      `;
    }).join('');
  }

  /**
   * Switch between cards and table view
   * @param {string} view - View type ('cards' or 'table')
   */
  switchView(view) {
    const cardsView = document.getElementById('subscriptions-cards');
    const tableView = document.getElementById('subscriptions-table-wrapper');
    const cardsBtn = document.getElementById('cards-view-btn');
    const tableBtn = document.getElementById('table-view-btn');

    if (view === 'cards') {
      cardsView.style.display = 'grid';
      tableView.style.display = 'none';
      cardsBtn.classList.add('active');
      tableBtn.classList.remove('active');
    } else {
      cardsView.style.display = 'none';
      tableView.style.display = 'block';
      cardsBtn.classList.remove('active');
      tableBtn.classList.add('active');
    }
  }

  /**
   * Show/hide loading indicator
   * @param {boolean} show - Whether to show loading
   */
  showLoading(show) {
    const loadingIndicator = document.getElementById('sub-loading-indicator');
    loadingIndicator.style.display = show ? 'flex' : 'none';
  }

  /**
   * Show error message
   * @param {string} message - Error message
   */
  showError(message) {
    const errorElement = document.getElementById('sub-error-message');
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }

  /**
   * Hide error message
   */
  hideError() {
    const errorElement = document.getElementById('sub-error-message');
    errorElement.style.display = 'none';
  }

  /**
   * Export chart as image
   * @param {string} chartId - Chart canvas ID
   */
  exportChart(chartId) {
    const imageData = this.chartManager.exportChart(chartId, 'png');
    if (imageData) {
      const link = document.createElement('a');
      link.download = `${chartId}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = imageData;
      link.click();
    }
  }

  /**
   * Export subscription data as CSV
   */
  exportSubscriptionData() {
    if (!this.currentData || !this.currentData.subscriptions) return;

    const allSubscriptions = Object.entries(this.currentData.subscriptions)
      .flatMap(([category, subs]) => 
        subs.map(sub => ({ ...sub, category }))
      );

    const headers = ['Name', 'Category', 'Type', 'Monthly Cost', 'Annual Cost', 'Occurrences', 'Utilization Score'];
    const rows = allSubscriptions.map(subscription => {
      const monthlyCost = this.convertToMonthlyCost(subscription);
      const utilizationScore = this.calculateUtilizationScore(subscription);
      
      return [
        subscription.name,
        subscription.category,
        subscription.subscriptionType,
        monthlyCost.toFixed(2),
        (monthlyCost * 12).toFixed(2),
        subscription.statistics.occurrences,
        utilizationScore
      ];
    });

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `subscription-analysis-${new Date().toISOString().slice(0, 10)}.csv`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Helper methods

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
   * Convert subscription cost to monthly equivalent
   * @param {object} subscription - Subscription data
   * @returns {number} Monthly cost
   */
  convertToMonthlyCost(subscription) {
    let monthlyCost = subscription.statistics.avgAmount;
    
    if (subscription.subscriptionType === 'Annual') {
      monthlyCost = monthlyCost / 12;
    } else if (subscription.subscriptionType === 'Quarterly') {
      monthlyCost = monthlyCost / 3;
    } else if (subscription.subscriptionType === 'Weekly') {
      monthlyCost = monthlyCost * 4.33; // Average weeks per month
    } else if (subscription.subscriptionType === 'Bi-weekly') {
      monthlyCost = monthlyCost * 2.17; // Average bi-weeks per month
    }
    
    return monthlyCost;
  }

  /**
   * Calculate utilization score for display
   * @param {object} subscription - Subscription data
   * @returns {number} Utilization score (0-100)
   */
  calculateUtilizationScore(subscription) {
    // This mirrors the logic from SubscriptionIntelligenceEngine
    let score = 50; // Base score
    
    // Consistency bonus
    if (subscription.statistics.amountConsistency < 0.1) score += 20;
    else if (subscription.statistics.amountConsistency < 0.2) score += 10;
    
    // Longevity bonus
    if (subscription.timeline.totalMonths >= 12) score += 20;
    else if (subscription.timeline.totalMonths >= 6) score += 10;
    else if (subscription.timeline.totalMonths >= 3) score += 5;
    
    // Recent activity bonus
    const daysSinceLastSeen = (new Date() - new Date(subscription.timeline.lastSeen)) / (1000 * 60 * 60 * 24);
    if (daysSinceLastSeen <= 45) score += 10;
    else if (daysSinceLastSeen <= 90) score += 5;
    else score -= 20;
    
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Generate colors for categories
   * @param {Array} categories - Category names
   * @returns {Array} Color array
   */
  generateCategoryColors(categories) {
    const colors = [
      '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
      '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6366f1'
    ];
    
    return categories.map((_, index) => colors[index % colors.length]);
  }

  /**
   * Destroy dashboard and clean up resources
   */
  destroy() {
    this.chartManager.destroyAllCharts();
    
    // Remove event listeners
    const elements = [
      'sub-period-select', 'min-occurrences', 'include-inactive',
      'refresh-subscriptions', 'cards-view-btn', 'table-view-btn',
      'export-category-chart', 'export-timeline-chart', 'export-subscriptions'
    ];
    
    elements.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.replaceWith(element.cloneNode(true));
      }
    });
  }
}

module.exports = SubscriptionDashboard;