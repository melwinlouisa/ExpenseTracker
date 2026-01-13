/**
 * Dashboard Integration Script
 * This file provides the integration between the Financial Insights Dashboard
 * and the existing ExpenseTracker application.
 * 
 * USAGE: Include this script in your index.html after app.js
 */

(function() {
    'use strict';

    // Wait for DOM and ExpenseTracker to be ready
    document.addEventListener('DOMContentLoaded', function() {
        // Give the app time to initialize
        setTimeout(initializeDashboardIntegration, 1000);
    });

    async function initializeDashboardIntegration() {
        try {
            console.log('🚀 Initializing Financial Insights Dashboard Integration...');

            // Check if required classes are available
            if (!window.FinancialInsightsDashboard || !window.CashFlowDashboard) {
                console.warn('⚠️ Financial Insights Dashboard classes not found. Make sure all scripts are loaded.');
                return;
            }

            // Check if ExpenseTracker exists
            if (!window.expenseTracker) {
                console.warn('⚠️ ExpenseTracker not found. Integration will be attempted later.');
                // Try again in 2 seconds
                setTimeout(initializeDashboardIntegration, 2000);
                return;
            }

            // Integrate with ExpenseTracker
            await integrateWithExpenseTracker();
            
            console.log('✅ Financial Insights Dashboard Integration completed successfully!');

        } catch (error) {
            console.error('❌ Failed to initialize dashboard integration:', error);
        }
    }

    async function integrateWithExpenseTracker() {
        const tracker = window.expenseTracker;

        // Store original methods as backups
        tracker.originalUpdateAnalytics = tracker.updateAnalytics;
        tracker.originalSwitchView = tracker.switchView;

        // Add dashboard instance property
        tracker.financialInsightsDashboard = null;

        // Replace updateAnalytics method
        tracker.updateAnalytics = async function(period = '6months') {
            try {
                console.log('📊 Loading Financial Insights Dashboard...');

                // Initialize dashboard if not already done
                if (!this.financialInsightsDashboard) {
                    await this.initializeFinancialInsights();
                }

                // Refresh dashboard data
                if (this.financialInsightsDashboard) {
                    await this.financialInsightsDashboard.refreshCurrentDashboard();
                } else {
                    // Fallback to original analytics
                    console.log('📈 Using fallback analytics');
                    await this.originalUpdateAnalytics(period);
                }

            } catch (error) {
                console.error('Error in updateAnalytics:', error);
                // Always fallback to original analytics on error
                await this.originalUpdateAnalytics(period);
            }
        };

        // Add method to initialize financial insights
        tracker.initializeFinancialInsights = async function() {
            try {
                if (this.financialInsightsDashboard) {
                    return this.financialInsightsDashboard;
                }

                console.log('🔧 Initializing Financial Insights Dashboard...');

                // Create database interface using existing electronAPI
                const databaseInterface = createDatabaseInterface();

                // Initialize the dashboard
                this.financialInsightsDashboard = new FinancialInsightsDashboard(databaseInterface);
                await this.financialInsightsDashboard.initialize();

                console.log('✅ Financial Insights Dashboard initialized');
                return this.financialInsightsDashboard;

            } catch (error) {
                console.error('❌ Failed to initialize Financial Insights Dashboard:', error);
                this.financialInsightsDashboard = null;
                throw error;
            }
        };

        // Enhanced switchView method
        tracker.switchView = async function(viewName) {
            // Call original switchView first
            await this.originalSwitchView(viewName);

            // Special handling for analytics view
            if (viewName === 'analytics') {
                // Small delay to ensure view is active
                setTimeout(async () => {
                    try {
                        await this.updateAnalytics();
                    } catch (error) {
                        console.error('Error loading analytics view:', error);
                    }
                }, 100);
            }
        };

        // Add cleanup method
        tracker.destroyFinancialInsights = function() {
            if (this.financialInsightsDashboard) {
                this.financialInsightsDashboard.destroy();
                this.financialInsightsDashboard = null;
            }
        };

        console.log('🔗 ExpenseTracker integration completed');
    }

    function createDatabaseInterface() {
        // Create a database interface that uses the existing electronAPI
        return {
            all: async function(sql, params = []) {
                try {
                    // Use existing electronAPI methods
                    if (window.electronAPI.executeQuery) {
                        return await window.electronAPI.executeQuery(sql, params);
                    } else if (window.electronAPI.getExpenses && sql.includes('expenses')) {
                        // Fallback for expense queries
                        return await window.electronAPI.getExpenses();
                    } else {
                        console.warn('Database query not supported:', sql);
                        return [];
                    }
                } catch (error) {
                    console.error('Database query error:', error);
                    return [];
                }
            },

            get: async function(sql, params = []) {
                const results = await this.all(sql, params);
                return results[0] || null;
            },

            run: async function(sql, params = []) {
                try {
                    if (window.electronAPI.executeQuery) {
                        return await window.electronAPI.executeQuery(sql, params);
                    } else {
                        console.warn('Database run not supported:', sql);
                        return { changes: 0 };
                    }
                } catch (error) {
                    console.error('Database run error:', error);
                    return { changes: 0 };
                }
            }
        };
    }

    // Add integration status indicator
    function addIntegrationStatusIndicator() {
        const indicator = document.createElement('div');
        indicator.id = 'dashboard-integration-status';
        indicator.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: #10b981;
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 12px;
            z-index: 1000;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        `;
        indicator.textContent = '✅ Financial Insights Ready';
        document.body.appendChild(indicator);

        // Remove after 3 seconds
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.parentNode.removeChild(indicator);
            }
        }, 3000);
    }

    // Expose integration utilities globally
    window.DashboardIntegration = {
        initialize: initializeDashboardIntegration,
        addStatusIndicator: addIntegrationStatusIndicator
    };

})();