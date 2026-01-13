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
                console.log('Available classes:', {
                    FinancialInsightsDashboard: !!window.FinancialInsightsDashboard,
                    CashFlowDashboard: !!window.CashFlowDashboard,
                    ChartManager: !!window.ChartManager,
                    CashFlowEngine: !!window.CashFlowEngine
                });
                return;
            }

            // Check if ExpenseTracker exists
            if (!window.expenseTracker) {
                console.warn('⚠️ ExpenseTracker not found. Integration will be attempted later.');
                // Try again in 2 seconds
                setTimeout(initializeDashboardIntegration, 2000);
                return;
            }

            // Check electronAPI availability
            console.log('🔍 Checking electronAPI availability:', {
                exists: !!window.electronAPI,
                hasExecuteQuery: !!(window.electronAPI && window.electronAPI.executeQuery),
                hasGetExpenses: !!(window.electronAPI && window.electronAPI.getExpenses),
                hasGetAccounts: !!(window.electronAPI && window.electronAPI.getAccounts),
                hasGetMonthlyReports: !!(window.electronAPI && window.electronAPI.getMonthlyReports)
            });

            // Integrate with ExpenseTracker
            await integrateWithExpenseTracker();
            
            console.log('✅ Financial Insights Dashboard Integration completed successfully!');
            
            // Add success indicator
            addIntegrationStatusIndicator();

        } catch (error) {
            console.error('❌ Failed to initialize dashboard integration:', error);
            
            // Show error indicator
            const indicator = document.createElement('div');
            indicator.style.cssText = `
                position: fixed;
                top: 10px;
                right: 10px;
                background: #ef4444;
                color: white;
                padding: 8px 12px;
                border-radius: 6px;
                font-size: 12px;
                z-index: 1000;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            `;
            indicator.textContent = '❌ Analytics Integration Failed';
            document.body.appendChild(indicator);
            
            setTimeout(() => {
                if (indicator.parentNode) {
                    indicator.parentNode.removeChild(indicator);
                }
            }, 5000);
        }
    }

    async function integrateWithExpenseTracker() {
        const tracker = window.expenseTracker;

        // Store original methods as backups (with safety checks)
        tracker.originalUpdateAnalytics = tracker.updateAnalytics || function() { 
            console.log('No original updateAnalytics method found'); 
        };
        tracker.originalSwitchView = tracker.switchView || function() { 
            console.log('No original switchView method found'); 
        };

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
                    if (typeof this.originalUpdateAnalytics === 'function') {
                        await this.originalUpdateAnalytics(period);
                    }
                }

            } catch (error) {
                console.error('Error in updateAnalytics:', error);
                // Always fallback to original analytics on error
                if (typeof this.originalUpdateAnalytics === 'function') {
                    await this.originalUpdateAnalytics(period);
                } else {
                    // Show a simple error message in analytics view
                    const analyticsView = document.getElementById('analytics-view');
                    if (analyticsView) {
                        analyticsView.innerHTML = `
                            <div style="padding: 20px; text-align: center; color: #dc2626;">
                                <h2>❌ Analytics Initialization Failed</h2>
                                <p>Error: ${error.message}</p>
                                <p>Check console for more details.</p>
                                <button onclick="window.testAnalyticsManually()" style="padding: 10px 20px; background: #ef4444; color: white; border: none; border-radius: 6px; cursor: pointer;">
                                    Try Manual Test
                                </button>
                            </div>
                        `;
                    }
                }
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
                    console.log('Analytics DB Query:', sql, params);
                    
                    // Use existing electronAPI methods
                    if (window.electronAPI && window.electronAPI.executeQuery) {
                        const result = await window.electronAPI.executeQuery(sql, params);
                        console.log('Analytics DB Result:', result);
                        return result || [];
                    } else {
                        console.warn('executeQuery not available, using fallback');
                        
                        // Fallback: try to construct data from existing APIs
                        if (sql.includes('cash_flow') || sql.includes('expenses')) {
                            return await this.getCashFlowFallbackData();
                        }
                        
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
                    if (window.electronAPI && window.electronAPI.executeQuery) {
                        return await window.electronAPI.executeQuery(sql, params);
                    } else {
                        console.warn('Database run not supported:', sql);
                        return { changes: 0 };
                    }
                } catch (error) {
                    console.error('Database run error:', error);
                    return { changes: 0 };
                }
            },

            // Fallback method to get cash flow data using existing APIs
            getCashFlowFallbackData: async function() {
                try {
                    console.log('🔄 FALLBACK: Using fallback cash flow data method - checking if data exists after deletion');
                    
                    // Get all expenses, accounts, and reports
                    const expenses = await window.electronAPI.getExpenses() || [];
                    const accounts = await window.electronAPI.getAccounts() || [];
                    const reports = await window.electronAPI.getMonthlyReports() || [];
                    
                    console.log('🔍 FALLBACK: Raw data loaded after deletion:', { 
                        expenses: expenses.length, 
                        accounts: accounts.length, 
                        reports: reports.length 
                    });
                    
                    // Filter to only closed, non-archived, non-deleted reports
                    const validReports = reports.filter(report => 
                        report.status === 'closed' && 
                        !report.archived && 
                        !report.deleted
                    );
                    
                    console.log('🔍 FALLBACK: Valid reports after deletion:', validReports.length);
                    
                    // Get report IDs for filtering expenses
                    const validReportIds = validReports.map(r => r.id);
                    
                    // Filter expenses to only those from valid reports
                    const validExpenses = expenses.filter(expense => 
                        validReportIds.includes(expense.report_id)
                    );
                    
                    console.log('🔍 FALLBACK: Valid expenses after deletion:', validExpenses.length);
                    
                    if (validReports.length === 0 || validExpenses.length === 0) {
                        console.log('✅ FALLBACK: No valid data found, returning empty result');
                        return [];
                    }
                    
                    // Create a map of account names to flow types
                    const accountFlowMap = {};
                    accounts.forEach(account => {
                        accountFlowMap[account.name] = account.flow_type || 'outgoing';
                    });
                    
                    console.log('Account flow map:', accountFlowMap);
                    
                    // Group expenses by month and calculate cash flow
                    const monthlyData = {};
                    
                    // FIXED: Process incoming accounts per report instead of finding global latest balance
                    console.log('FIXED: Processing incoming accounts per report for accurate cash flow tracking');
                    
                    // Create a temporary map for this processing (but we'll change the logic below)
                    const incomingAccountBalances = {};
                    
                    validExpenses.forEach(expense => {
                        const flowType = accountFlowMap[expense.item] || 'outgoing';
                        
                        if (flowType === 'incoming' && expense.current_balance) {
                            const balance = parseFloat(expense.current_balance) || 0;
                            
                            // Keep track of balances per report (not global latest)
                            const key = `${expense.item}-${expense.report_id}`;
                            incomingAccountBalances[key] = {
                                balance: balance,
                                date: expense.created_at,
                                report_id: expense.report_id
                            };
                        }
                    });
                    
                    console.log('FIXED: Incoming account balances per report:', incomingAccountBalances);
                    
                    // FIXED: Create a map of report IDs to report dates for proper month labeling
                    const reportDateMap = {};
                    validReports.forEach(report => {
                        reportDateMap[report.id] = report.created_at;
                    });
                    console.log('FIXED: Report date map:', reportDateMap);
                    
                    validExpenses.forEach(expense => {
                        if (!expense.created_at) return;
                        
                        // FIXED: Use report's intended period (report_month/report_year) instead of creation date
                        const reportMonth = reportDateMap[expense.report_id];
                        if (!reportMonth) {
                            console.warn(`FIXED: No report date found for report ID ${expense.report_id}`);
                            return;
                        }
                        
                        // Get the report object to access report_month and report_year
                        const report = validReports.find(r => r.id === expense.report_id);
                        if (!report) {
                            console.warn(`FIXED: No report found for report ID ${expense.report_id}`);
                            return;
                        }
                        
                        // Create month key from report's intended period, not creation date
                        let monthKey;
                        if (report.report_month && report.report_year) {
                            // Handle both month names and numeric strings
                            let monthNum;
                            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                                              'July', 'August', 'September', 'October', 'November', 'December'];
                            
                            if (monthNames.includes(report.report_month)) {
                                // Month name format (e.g., "January")
                                monthNum = monthNames.indexOf(report.report_month) + 1;
                            } else {
                                // Numeric string format (e.g., "1", "12")
                                monthNum = parseInt(report.report_month, 10);
                            }
                            
                            monthKey = `${report.report_year}-${String(monthNum).padStart(2, '0')}-${expense.report_id}`;
                            console.log(`FIXED: Using report period: ${report.report_month} ${report.report_year} -> ${monthKey}`);
                        } else {
                            // Fallback to creation date if report period not available
                            const date = new Date(reportMonth);
                            monthKey = `${date.toISOString().slice(0, 7)}-${expense.report_id}`;
                            console.log(`FIXED: Fallback to creation date: ${monthKey}`);
                        }
                        console.log(`FIXED: Creating unique key: ${monthKey} for expense in report ${expense.report_id} (period: ${report.report_month} ${report.report_year})`);
                        
                        if (!monthlyData[monthKey]) {
                            // Use report's intended period for display month
                            let displayMonth;
                            if (report.report_month && report.report_year) {
                                let monthNum;
                                const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                                                  'July', 'August', 'September', 'October', 'November', 'December'];
                                
                                if (monthNames.includes(report.report_month)) {
                                    // Month name format (e.g., "January")
                                    monthNum = monthNames.indexOf(report.report_month) + 1;
                                } else {
                                    // Numeric string format (e.g., "1", "12")
                                    monthNum = parseInt(report.report_month, 10);
                                }
                                
                                displayMonth = `${report.report_year}-${String(monthNum).padStart(2, '0')}`;
                            } else {
                                displayMonth = new Date(reportDateMap[expense.report_id]).toISOString().slice(0, 7);
                            }
                            
                            monthlyData[monthKey] = {
                                month: displayMonth, // Display month based on report period
                                report_id: expense.report_id, // Track report ID
                                report_date: reportDateMap[expense.report_id], // Track report creation date
                                report_period: `${report.report_month} ${report.report_year}`, // Track intended period
                                incoming: 0,
                                outgoing: 0,
                                transaction_count: 0
                            };
                        }
                        
                        const flowType = accountFlowMap[expense.item] || 'outgoing';
                        
                        if (flowType === 'incoming') {
                            // FIXED: For incoming accounts, use current balance directly from each expense
                            if (expense.current_balance && expense.current_balance !== 'N/A' && expense.current_balance !== '') {
                                const balance = parseFloat(expense.current_balance) || 0;
                                monthlyData[monthKey].incoming += balance;
                                monthlyData[monthKey].transaction_count++;
                                
                                console.log(`Processing incoming account: ${expense.item} = $${balance} (latest balance)`);
                            }
                        } else {
                            // For outgoing accounts, sum up payment amounts
                            let amount = 0;
                            
                            if (expense.payment_amount && expense.payment_amount !== 'N/A') {
                                amount = parseFloat(expense.payment_amount) || 0;
                            }
                            
                            if (amount > 0) {
                                monthlyData[monthKey].outgoing += amount;
                                monthlyData[monthKey].transaction_count++;
                                
                                console.log(`Processing outgoing expense: ${expense.item} = $${amount} (payment amount)`);
                            }
                        }
                    });
                    
                    // Convert to array and sort by month
                    const result = Object.values(monthlyData)
                        .sort((a, b) => a.month.localeCompare(b.month))
                        .slice(-12); // Last 12 months
                    
                    console.log('FIXED: Final cash flow result (processing each report separately):', result);
                    return result;
                    
                } catch (error) {
                    console.error('Fallback cash flow data error:', error);
                    return [];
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