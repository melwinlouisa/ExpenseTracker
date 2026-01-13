/**
 * Main Financial Insights Dashboard Integration
 * Coordinates all dashboard modules and integrates with the existing expense tracker
 */
class FinancialInsightsDashboard {
  constructor(database) {
    this.database = database;
    
    // Check if required classes are available
    if (typeof AnalyticsEngine === 'undefined') {
      throw new Error('AnalyticsEngine is not defined. Make sure AnalyticsEngine.js is loaded before FinancialInsightsDashboard.js');
    }
    if (typeof ChartManager === 'undefined') {
      throw new Error('ChartManager is not defined. Make sure ChartManager.js is loaded before FinancialInsightsDashboard.js');
    }
    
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
            <!-- Content will be populated by SubscriptionDashboard -->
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
      /* Scope all styles to the financial insights dashboard only */
      #analytics-view .financial-insights-dashboard {
        padding: 20px;
        max-width: 1400px;
        margin: 0 auto;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        background: #f9fafb;
        min-height: 100vh;
      }

      #analytics-view .dashboard-nav-tabs {
        display: flex;
        gap: 4px;
        margin-bottom: 30px;
        border-bottom: 2px solid #e5e7eb;
        overflow-x: auto;
        padding-bottom: 0;
        background: white;
        border-radius: 12px 12px 0 0;
        padding: 0 20px;
      }

      #analytics-view .dashboard-tab-btn {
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
        font-size: 12px;
      }

      #analytics-view .dashboard-tab-btn:hover {
        background: #f3f4f6;
        color: #374151;
      }

      #analytics-view .dashboard-tab-btn.active {
        background: #3b82f6;
        color: white;
        font-weight: 500;
      }

      #analytics-view .tab-icon {
        font-size: 20px;
        margin-bottom: 2px;
      }

      #analytics-view .tab-label {
        font-size: 11px;
        font-weight: 500;
        line-height: 1;
      }

      #analytics-view .dashboard-content {
        position: relative;
        background: white;
        border-radius: 0 0 12px 12px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
        overflow: hidden;
      }

      #analytics-view .dashboard-panel {
        display: none;
        padding: 0;
      }

      #analytics-view .dashboard-panel.active {
        display: block;
      }

      #analytics-view .coming-soon {
        text-align: center;
        padding: 60px 20px;
        background: #f9fafb;
        border: 2px dashed #d1d5db;
        border-radius: 12px;
        color: #6b7280;
        margin: 20px;
      }

      #analytics-view .coming-soon h2 {
        margin: 0 0 16px 0;
        color: #374151;
        font-size: 24px;
      }

      #analytics-view .coming-soon p {
        margin: 8px 0;
        font-size: 16px;
        line-height: 1.5;
      }

      #analytics-view .coming-soon em {
        color: #9ca3af;
        font-size: 14px;
      }

      /* Override any conflicting styles from the main app - but only within analytics */
      #analytics-view .financial-insights-dashboard * {
        box-sizing: border-box;
      }
      
      #analytics-view .financial-insights-dashboard .card {
        background: white;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        border: 1px solid #e5e7eb;
      }

      /* Responsive design */
      @media (max-width: 768px) {
        #analytics-view .financial-insights-dashboard {
          padding: 16px;
        }

        #analytics-view .dashboard-nav-tabs {
          gap: 2px;
          padding: 0 16px;
        }

        #analytics-view .dashboard-tab-btn {
          padding: 10px 12px;
          min-width: 70px;
        }

        #analytics-view .tab-icon {
          font-size: 18px;
        }

        #analytics-view .tab-label {
          font-size: 10px;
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
      } else if (dashboardType === 'subscriptions' && !this.dashboards.has('subscriptions')) {
        await this.initializeSubscriptionDashboard();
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
   * Initialize the subscription dashboard
   */
  async initializeSubscriptionDashboard() {
    try {
      if (this.dashboards.has('subscriptions')) {
        return this.dashboards.get('subscriptions');
      }

      console.log('Initializing Subscription Dashboard...');
      
      // Get required data
      const accounts = await window.electronAPI.getAccounts();
      const monthlyReports = await window.electronAPI.getMonthlyReports();
      
      // Add expense data to reports
      const reportsWithExpenses = await Promise.all(
        monthlyReports.map(async (report) => {
          if (report.status === 'closed') {
            try {
              const expenses = await window.electronAPI.getExpensesByReport(report.id);
              return { ...report, expenses };
            } catch (error) {
              console.warn(`Could not load expenses for report ${report.id}:`, error);
              return { ...report, expenses: [] };
            }
          }
          return { ...report, expenses: [] };
        })
      );
      
      const subscriptionDashboard = new SubscriptionDashboard();
      await subscriptionDashboard.initialize(accounts, reportsWithExpenses);
      
      this.dashboards.set('subscriptions', subscriptionDashboard);
      console.log('Subscription Dashboard initialized successfully');
      
      return subscriptionDashboard;
      
    } catch (error) {
      console.error('Failed to initialize Subscription Dashboard:', error);
      this.showError('Failed to initialize Subscription Dashboard');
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

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FinancialInsightsDashboard;
} else {
  window.FinancialInsightsDashboard = FinancialInsightsDashboard;
}