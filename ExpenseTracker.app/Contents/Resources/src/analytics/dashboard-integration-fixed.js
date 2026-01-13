/**
 * FIXED Dashboard Integration for Financial Insights
 * This version fixes the issue where multiple reports from the same month were being combined
 */

console.log('🔧 Loading FIXED dashboard integration...');

// Create a fixed version of the integration
window.FinancialInsightsIntegrationFixed = {
    isAvailable: function() {
        return typeof window.electronAPI !== 'undefined' && 
               typeof window.electronAPI.getExpenses === 'function';
    },

    dbExtension: {
        // Fixed version that processes each report separately
        getCashFlowFallbackData: async function() {
            try {
                console.log('🔧 Using FIXED fallback cash flow data method - processing each report separately');
                
                // Get all expenses, accounts, and reports
                const expenses = await window.electronAPI.getExpenses() || [];
                const accounts = await window.electronAPI.getAccounts() || [];
                const reports = await window.electronAPI.getMonthlyReports() || [];
                
                console.log('📊 FIXED: Raw data loaded:', { 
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
                
                console.log('✅ FIXED: Valid reports (closed, not archived/deleted):', validReports.map(r => ({
                    id: r.id,
                    name: r.name,
                    status: r.status,
                    total: r.total,
                    created_at: r.created_at
                })));
                
                // Get report IDs for filtering expenses
                const validReportIds = validReports.map(r => r.id);
                
                // Filter expenses to only those from valid reports
                const validExpenses = expenses.filter(expense => 
                    validReportIds.includes(expense.report_id)
                );
                
                console.log('📋 FIXED: Valid expenses (from closed reports only):', validExpenses.map(e => ({
                    id: e.id,
                    item: e.item,
                    payment_amount: e.payment_amount,
                    current_balance: e.current_balance,
                    report_id: e.report_id,
                    created_at: e.created_at
                })));
                
                // Create a map of account names to flow types
                const accountFlowMap = {};
                accounts.forEach(account => {
                    accountFlowMap[account.name] = account.flow_type || 'outgoing';
                });
                
                console.log('🗺️ FIXED: Account flow map:', accountFlowMap);
                
                // Process each report separately to maintain individual data points
                const result = [];
                
                validReports.forEach(report => {
                    console.log(`🔍 FIXED: Processing report: ${report.name} (ID: ${report.id})`);
                    
                    // Get expenses for this specific report
                    const reportExpenses = validExpenses.filter(expense => 
                        expense.report_id === report.id
                    );
                    
                    console.log(`📋 FIXED: Report ${report.name} has ${reportExpenses.length} expenses`);
                    
                    let incoming = 0;
                    let outgoing = 0;
                    let transactionCount = 0;
                    
                    // Get the latest balance for each incoming account in this report
                    const incomingAccountBalances = {};
                    
                    reportExpenses.forEach(expense => {
                        const flowType = accountFlowMap[expense.item] || 'outgoing';
                        
                        if (flowType === 'incoming' && expense.current_balance) {
                            const balance = parseFloat(expense.current_balance) || 0;
                            
                            // Keep track of the latest balance for each incoming account in this report
                            if (!incomingAccountBalances[expense.item] || 
                                new Date(expense.created_at) > new Date(incomingAccountBalances[expense.item].date)) {
                                incomingAccountBalances[expense.item] = {
                                    balance: balance,
                                    date: expense.created_at
                                };
                            }
                        }
                    });
                    
                    // Process incoming accounts (use latest balance)
                    Object.keys(incomingAccountBalances).forEach(accountName => {
                        const balance = incomingAccountBalances[accountName].balance;
                        incoming += balance;
                        transactionCount++;
                        console.log(`💰 FIXED: Report ${report.name} - Incoming account: ${accountName} = $${balance}`);
                    });
                    
                    // Process outgoing expenses (sum payment amounts)
                    reportExpenses.forEach(expense => {
                        const flowType = accountFlowMap[expense.item] || 'outgoing';
                        
                        if (flowType === 'outgoing') {
                            let amount = 0;
                            
                            if (expense.payment_amount && expense.payment_amount !== 'N/A') {
                                amount = parseFloat(expense.payment_amount) || 0;
                            }
                            
                            if (amount > 0) {
                                outgoing += amount;
                                transactionCount++;
                                console.log(`💸 FIXED: Report ${report.name} - Outgoing expense: ${expense.item} = $${amount}`);
                            }
                        }
                    });
                    
                    // Create data point for this report
                    const date = new Date(report.created_at);
                    const monthKey = date.toISOString().slice(0, 7); // YYYY-MM
                    
                    const dataPoint = {
                        month: monthKey,
                        report_date: report.created_at,
                        report_name: report.name,
                        incoming: incoming,
                        outgoing: outgoing,
                        net_flow: incoming - outgoing,
                        transaction_count: transactionCount
                    };
                    
                    console.log(`✅ FIXED: Report ${report.name} final data point:`, dataPoint);
                    result.push(dataPoint);
                });
                
                // Sort by report creation date
                result.sort((a, b) => new Date(a.report_date) - new Date(b.report_date));
                
                console.log('🎯 FIXED: Final cash flow result (all reports separately):', result);
                console.log(`📊 FIXED: Total data points: ${result.length} (should match number of closed reports: ${validReports.length})`);
                
                return result;
                
            } catch (error) {
                console.error('❌ FIXED: Fallback cash flow data error:', error);
                return [];
            }
        }
    },

    // Fixed updateAnalytics method
    updateAnalytics: async function(period = '1year') {
        try {
            console.log('🔧 FIXED: Loading Financial Insights Dashboard...');
            
            // Initialize dashboard if not already done
            if (!window.financialInsightsDashboard) {
                const analyticsView = document.getElementById('analytics-view');
                if (!analyticsView) {
                    throw new Error('Analytics view not found');
                }
                
                // Initialize the dashboard
                window.financialInsightsDashboard = new FinancialInsightsDashboard();
                await window.financialInsightsDashboard.initialize('analytics-view');
            }
            
            // Load cash flow data using the fixed method
            const cashFlowData = await this.dbExtension.getCashFlowFallbackData();
            
            console.log('🎯 FIXED: Cash flow data loaded:', cashFlowData);
            
            // Update the dashboard with the fixed data
            if (window.financialInsightsDashboard && window.financialInsightsDashboard.cashFlowDashboard) {
                // Temporarily replace the data source
                const originalMethod = window.financialInsightsDashboard.cashFlowDashboard.dbAnalytics.getCashFlowAnalytics;
                
                window.financialInsightsDashboard.cashFlowDashboard.dbAnalytics.getCashFlowAnalytics = async () => {
                    console.log('🔧 FIXED: Using fixed cash flow data');
                    return cashFlowData;
                };
                
                // Load the dashboard
                await window.financialInsightsDashboard.cashFlowDashboard.loadAndDisplayData();
                
                // Restore original method
                window.financialInsightsDashboard.cashFlowDashboard.dbAnalytics.getCashFlowAnalytics = originalMethod;
            }
            
        } catch (error) {
            console.error('❌ FIXED: Error in updateAnalytics:', error);
            throw error;
        }
    }
};

// Replace the original integration with the fixed version
console.log('🔧 FIXED: Replacing original integration with fixed version...');
window.FinancialInsightsIntegration = window.FinancialInsightsIntegrationFixed;
console.log('✅ FIXED: Integration replaced successfully');