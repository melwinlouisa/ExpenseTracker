/**
 * Simple Integration Script for Financial Insights Dashboard
 * Add this to your existing app.js file or include it as a separate script
 */

// Global variable to hold the dashboard instance
let financialInsightsDashboard = null;

/**
 * Initialize the Financial Insights Dashboard
 * Call this when the analytics view is first loaded
 */
async function initializeFinancialInsights() {
    try {
        if (financialInsightsDashboard) {
            return financialInsightsDashboard;
        }

        console.log('Initializing Financial Insights Dashboard...');
        
        // Create a mock database interface that uses the existing electronAPI
        const databaseInterface = {
            // Mock the database methods using existing electronAPI calls
            all: async (sql, params = []) => {
                // This would need to be implemented based on your existing API
                return await window.electronAPI.executeQuery(sql, params);
            },
            get: async (sql, params = []) => {
                const results = await window.electronAPI.executeQuery(sql, params);
                return results[0] || null;
            },
            run: async (sql, params = []) => {
                return await window.electronAPI.executeQuery(sql, params);
            }
        };

        // Initialize the dashboard with the mock database
        financialInsightsDashboard = new FinancialInsightsDashboard(databaseInterface);
        await financialInsightsDashboard.initialize();
        
        console.log('Financial Insights Dashboard initialized successfully');
        return financialInsightsDashboard;
        
    } catch (error) {
        console.error('Failed to initialize Financial Insights Dashboard:', error);
        showDashboardError('Failed to initialize dashboard. Using fallback analytics.');
        return null;
    }
}

/**
 * Enhanced updateAnalytics function that uses the new dashboard
 * Replace your existing updateAnalytics function with this
 */
async function updateAnalyticsWithInsights(period = '6months') {
    try {
        // Try to initialize and use the new dashboard
        const dashboard = await initializeFinancialInsights();
        
        if (dashboard) {
            // Dashboard is initialized and ready
            await dashboard.refreshCurrentDashboard();
        } else {
            // Fall back to original analytics
            await loadOriginalAnalytics(period);
        }
        
    } catch (error) {
        console.error('Failed to load financial insights:', error);
        // Always fall back to original analytics on error
        await loadOriginalAnalytics(period);
    }
}

/**
 * Original analytics function as fallback
 * Keep your existing analytics code here
 */
async function loadOriginalAnalytics(period = '6months') {
    try {
        console.log('Loading original analytics as fallback...');
        
        // Your existing analytics code here
        const trends = await window.electronAPI.getSpendingTrends(period);
        
        // If the new dashboard failed to load, show original charts
        if (!financialInsightsDashboard) {
            renderOriginalTrendsChart(trends);
            renderOriginalCategoryTrendsChart(trends);
        }
        
    } catch (error) {
        console.error('Failed to load original analytics:', error);
        showDashboardError('Failed to load analytics data.');
    }
}

/**
 * Show error message to user
 */
function showDashboardError(message) {
    const analyticsView = document.getElementById('analytics-view');
    if (analyticsView) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'analytics-error';
        errorDiv.style.cssText = `
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #dc2626;
            padding: 16px;
            border-radius: 8px;
            margin: 20px;
            text-align: center;
        `;
        errorDiv.textContent = message;
        
        // Insert at the top of analytics view
        analyticsView.insertBefore(errorDiv, analyticsView.firstChild);
        
        // Remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }
}

/**
 * Original chart rendering functions (keep your existing implementations)
 */
function renderOriginalTrendsChart(trends) {
    // Your existing renderTrendsChart implementation
    console.log('Rendering original trends chart...');
}

function renderOriginalCategoryTrendsChart(trends) {
    // Your existing renderCategoryTrendsChart implementation  
    console.log('Rendering original category trends chart...');
}

/**
 * Check if the new dashboard is available
 */
function isFinancialInsightsAvailable() {
    return typeof FinancialInsightsDashboard !== 'undefined' && 
           typeof CashFlowDashboard !== 'undefined';
}

/**
 * Export functions for use in your main app
 */
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeFinancialInsights,
        updateAnalyticsWithInsights,
        loadOriginalAnalytics,
        isFinancialInsightsAvailable
    };
}

// Make functions available globally for easy integration
window.FinancialInsightsIntegration = {
    initialize: initializeFinancialInsights,
    updateAnalytics: updateAnalyticsWithInsights,
    loadOriginal: loadOriginalAnalytics,
    isAvailable: isFinancialInsightsAvailable
};