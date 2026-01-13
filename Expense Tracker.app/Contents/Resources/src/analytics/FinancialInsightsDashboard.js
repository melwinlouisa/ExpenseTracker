const AnalyticsEngine = require('./AnalyticsEngine');
const CashFlowDashboard = require('./CashFlowDashboard');
const ChartManager = require('./ChartManager');

/**
 * Main Financial Insights Dashboard Integration
 * Coordinates all dashboard modules and integrates with the existing expense tracker
 */
class FinancialInsightsDashboard {
  constructor(database) {
    this.database = database;
    this.analyticsEngine = new AnalyticsEngine(database);
    this.chartManager = new ChartManager();
    this.dashboards = new Map();
    this.currentDashboard = null;
    this.isInitialized = false;
  }

  /**
   * Initialize the financial insights dashboard system
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      console.log('Initializing Financial Insights Dashboard...');
      
      // Initialize analytics engine
      await this.analyticsEngine.initialize();
      
      // Setup dashboard navigation
      this.setupDashboardNavigation();
      
      // Initialize cash flow dashboard as the default
      await this.initializeCashFlowDashboard();
      
      this.isInitialized = true;
      console.log('Financial Insights Dashboard initialized successfully');
      
    } catch (error) {
      console.error('Failed to initialize Financial Insights Dashboard:', error);
      this.showError('Failed to initialize dashboard. Please refresh the page.');
    }
  }

  /**
   * Setup dashboard navigation and replace existing analytics view
   */
  setupDashboardNavigation() {
    const analyticsView = document.getElementById('analytics-view');
    if (!analyticsView) {
      throw new Error('Analytics view not found');
    }

    // Replace the existing analytics view content with new dashboard structure
    analyticsView.innerHTML = `
      <div class="financial-insights-dashboard">
        <!-- Dashboard Navigation Tabs -->
        <div class="dashboard-nav-tabs">
          <button class="dashboard-tab-btn active" data-dashboard="cash-flow">
            <span class="tab-icon">💰</span>
            <span class="tab-label">Cash Flow</span>
          </button>
          <button class="dashboard-tab-btn" data-dashboard="subscriptions">
            <span class="tab-icon">🔄</span>
            <span class="tab-label">Subscriptions</span>
          </button>
          <button class="dashboard-tab-btn" data-dashboard="comparisons">
            <span class="tab-icon">📊</span>
            <span class="tab-label">Reports</span>
          </button>
          <button class="dashboard-tab-btn" data-dashboard="categories">
            <span class="tab-icon">📈</span>
            <span class="tab-label">Categories</span>
          </button>
          <button class="dashboard-tab-btn" data-dashboard="health">
            <span class="tab-icon">❤️</span>
            <span class="tab-label">Health</span>
          </button>
          <button class="dashboard-tab-btn" data-dashboard="predictions">
            <span class="tab-icon">🔮</span>
            <span class="tab-label">Predictions</span>
          </button>
        </div>

        <!-- Dashboard Content Areas -->
        <div class="dashboard-content">
          <!-- Cash Flow Dashboard -->
          <div id="cash-flow-dashboard" class="dashboard-panel active">
            <!-- Content will be populated by CashFlowDashboard -->
          </div>

          <!-- Subscription Intelligence Dashboard -->
          <div id="subscriptions-dashboard" class="dashboard-panel">
            <div class="coming-soon">
              <h2>🔄 Subscription Intelligence</h2>
              <p>Track and analyze your subscription expenses, identify price increases, and optimize costs.</p>
              <p><em>Coming soon in the next update...</em></p>
            </div>
          </div>

          <!-- Monthly Report Comparisons Dashboard -->
          <div id="comparisons-dashboard" class="dashboard-panel">
            <div class="coming-soon">
              <h2>📊 Monthly Report Comparisons</h2>
              <p>Compare different monthly reports side-by-side and identify spending changes.</p>
              <p><em>Coming soon in the next update...</em></p>
            </div>
          </div>

          <!-- Category & Account Intelligence Dashboard -->
          <div id="categories-dashboard" class="dashboard-panel">
            <div class="coming-soon">
              <h2>📈 Category & Account Intelligence</h2>
              <p>Detailed insights into spending categories and account usage patterns.</p>
              <p><em>Coming soon in the next update...</em></p>
            </div>
          </div>

          <!-- Financial Health Metrics Dashboard -->
          <div id="health-dashboard" class="dashboard-panel">
            <div class="coming-soon">
              <h2>❤️ Financial Health Metrics</h2>
              <p>Monitor key financial health indicators and track progress toward stability.</p>
              <p><em>Coming soon in the next update...</em></p>
            </div>
          </div>

          <!-- Predictive Analytics Dashboard -->
          <div id="predictions-dashboard" class="dashboard-panel">
            <div class="coming-soon">
              <h2>🔮 Predictive Analytics</h2>
              <p>AI-powered predictions and recommendations for proactive financial decisions.</p>
              <p><em>Coming soon in the next update...</em></p>
            </div>
          </div>
        </div>
      </div>
    `;

    // Add dashboard navigation styles
    this.addDashboardStyles();

    // Setup tab navigation event listeners
    this.setupTabNavigation();
  }

  /**
   * Add CSS styles for dashboard navigation
   */
  addDashboardStyles() {
    const styleId = 'financial-insights-dashboard-nav-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .financial-insights-dashboard {
        padding: 20px;
        max-width: 1400px;
        margin: 0 auto;
      }

      .dashboard-nav-tabs {
        display: flex;
        gap: 4px;
        margin-bottom: 30px;
        border-bottom: 2px solid #e5e7eb;
        overflow-x: auto;
        padding-bottom: 0;
      }

      .dashboard-tab-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 12px 16px;
        border: none;
        background: transparent;
        color: #6b7280;
        cursor: pointer;
        transition: all 0.2s;
        border-radius: 8px 8px 0 0;
        min-width: 80px;
        white-space: nowrap;
      }

      .dashboard-tab-btn:hover {
        background: #f3f4f6;
        color: #374151;
      }

      .dashboard-tab-btn.active {
        background: #3b82f6;
        color: white;
        font-weight: 500;
      }

      .tab-icon {
        font-size: 20px;
      }

      .tab-label {
        font-size: 12px;
        font-weight: 500;
      }

      .dashboard-content {
        position: relative;
      }

      .dashboard-panel {
        display: none;
      }

      .dashboard-panel.active {
        display: block;
      }

      .coming-soon {
        text-align: center;
        padding: 60px 20px;
        background: #f9fafb;
        border: 2px dashed #d1d5db;
        border-radius: 12px;
        color: #6b7280;
      }

      .coming-soon h2 {
        margin: 0 0 16px 0;
        color: #374151;
      }

      .coming-soon p {
        margin: 8px 0;
        font-size: 16px;
      }

      .coming-soon em {
        color: #9ca3af;
        font-size: 14px;
      }

      /* Responsive design */
      @media (max-width: 768px) {
        .financial-insights-dashboard {
          padding: 16px;
        }

        .dashboard-nav-tabs {
          gap: 2px;
        }

        .dashboard-tab-btn {
          padding: 10px 12px;
          min-width: 70px;
        }

        .tab-icon {
          font-size: 18px;
        }

        .tab-label {
          font-size: 11px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Setup tab navigation event listeners
   */
  setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.dashboard-tab-btn');
    
    tabButtons.forEach(button => {
      button.addEventListener('click', async (e) => {
        const dashboardType = e.currentTarget.dataset.dashboard;
        await this.switchDashboard(dashboardType);
      });
    });
  }

  /**
   * Switch to a different dashboard
   * @param {string} dashboardType - Type of dashboard to switch to
   */
  async switchDashboard(dashboardType) {
    try {
      // Update tab navigation
      document.querySelectorAll('.dashboard-tab-btn').forEach(btn => {
        btn.classList.remove('active');
      });
      document.querySelector(`[data-dashboard="${dashboardType}"]`).classList.add('active');

      // Update dashboard panels
      document.querySelectorAll('.dashboard-panel').forEach(panel => {
        panel.classList.remove('active');
      });
      document.getElementById(`${dashboardType}-dashboard`).classList.add('active');

      // Initialize dashboard if needed
      if (dashboardType === 'cash-flow' && !this.dashboards.has('cash-flow')) {
        await this.initializeCashFlowDashboard();
      }

      this.currentDashboard = dashboardType;
      
    } catch (error) {
      console.error(`Failed to switch to ${dashboardType} dashboard:`, error);
      this.showError(`Failed to load ${dashboardType} dashboard`);
    }
  }

  /**
   * Initialize the cash flow dashboard
   */
  async initializeCashFlowDashboard() {
    try {
      if (this.dashboards.has('cash-flow')) {
        return this.dashboards.get('cash-flow');
      }

      console.log('Initializing Cash Flow Dashboard...');
      
      const cashFlowDashboard = new CashFlowDashboard(this.database);
      await cashFlowDashboard.initialize('cash-flow-dashboard');
      
      this.dashboards.set('cash-flow', cashFlowDashboard);
      console.log('Cash Flow Dashboard initialized successfully');
      
      return cashFlowDashboard;
      
    } catch (error) {
      console.error('Failed to initialize Cash Flow Dashboard:', error);
      this.showError('Failed to initialize Cash Flow Dashboard');
      throw error;
    }
  }

  /**
   * Refresh current dashboard data
   */
  async refreshCurrentDashboard() {
    if (!this.currentDashboard) return;

    try {
      const dashboard = this.dashboards.get(this.currentDashboard);
      if (dashboard && typeof dashboard.loadAndDisplayData === 'function') {
        await dashboard.loadAndDisplayData(true); // Force refresh
      }
    } catch (error) {
      console.error('Failed to refresh dashboard:', error);
      this.showError('Failed to refresh dashboard data');
    }
  }

  /**
   * Show error message
   * @param {string} message - Error message to display
   */
  showError(message) {
    // Create or update error notification
    let errorNotification = document.getElementById('dashboard-error-notification');
    
    if (!errorNotification) {
      errorNotification = document.createElement('div');
      errorNotification.id = 'dashboard-error-notification';
      errorNotification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #dc2626;
        padding: 16px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        max-width: 400px;
      `;
      document.body.appendChild(errorNotification);
    }

    errorNotification.textContent = message;
    errorNotification.style.display = 'block';

    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (errorNotification) {
        errorNotification.style.display = 'none';
      }
    }, 5000);
  }

  /**
   * Get system health status
   * @returns {Promise<object>} Health status
   */
  async getSystemHealth() {
    try {
      return await this.analyticsEngine.getSystemHealth();
    } catch (error) {
      console.error('Failed to get system health:', error);
      return {
        status: 'error',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Export dashboard data
   * @param {string} dashboardType - Type of dashboard to export
   * @param {string} format - Export format ('csv', 'json')
   */
  async exportDashboardData(dashboardType, format = 'csv') {
    try {
      const dashboard = this.dashboards.get(dashboardType);
      if (dashboard && typeof dashboard.exportData === 'function') {
        await dashboard.exportData(format);
      } else {
        throw new Error(`Dashboard ${dashboardType} does not support data export`);
      }
    } catch (error) {
      console.error('Failed to export dashboard data:', error);
      this.showError('Failed to export dashboard data');
    }
  }

  /**
   * Destroy all dashboards and clean up resources
   */
  destroy() {
    // Destroy all dashboard instances
    this.dashboards.forEach((dashboard, type) => {
      if (typeof dashboard.destroy === 'function') {
        dashboard.destroy();
      }
    });
    
    this.dashboards.clear();
    
    // Clean up chart manager
    if (this.chartManager) {
      this.chartManager.destroyAllCharts();
    }
    
    // Remove event listeners
    const tabButtons = document.querySelectorAll('.dashboard-tab-btn');
    tabButtons.forEach(button => {
      button.replaceWith(button.cloneNode(true));
    });
    
    this.isInitialized = false;
  }
}

module.exports = FinancialInsightsDashboard;