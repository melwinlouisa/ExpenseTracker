/**
 * Simple Analytics Test
 * This will help us identify exactly what's wrong
 */

console.log('🧪 Simple Analytics Test Starting...');

// Test 1: Check if we're in the right place
console.log('Current URL:', window.location.href);
console.log('Analytics view exists:', !!document.getElementById('analytics-view'));

// Test 2: Check script loading
setTimeout(() => {
    console.log('📋 Script Loading Test:');
    console.log('  CalculationEngine:', typeof window.CalculationEngine);
    console.log('  AnalyticsCache:', typeof window.AnalyticsCache);
    console.log('  DatabaseAnalyticsExtension:', typeof window.DatabaseAnalyticsExtension);
    console.log('  AnalyticsEngine:', typeof window.AnalyticsEngine);
    console.log('  ChartManager:', typeof window.ChartManager);
    console.log('  CashFlowEngine:', typeof window.CashFlowEngine);
    console.log('  CashFlowDashboard:', typeof window.CashFlowDashboard);
    console.log('  FinancialInsightsDashboard:', typeof window.FinancialInsightsDashboard);
    
    // Test 3: Check if classes are properly exported
    if (typeof window.FinancialInsightsDashboard === 'undefined') {
        console.error('❌ FinancialInsightsDashboard not found - scripts may not be loading properly');
        
        // Try to manually create a simple dashboard
        const analyticsView = document.getElementById('analytics-view');
        if (analyticsView) {
            analyticsView.innerHTML = `
                <div style="padding: 20px; text-align: center;">
                    <h2>🔧 Analytics Debug Mode</h2>
                    <p>Scripts are loading but classes not found. Check console for details.</p>
                    <button onclick="window.testAnalyticsManually()" style="padding: 10px 20px; background: #3b82f6; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        Test Analytics Manually
                    </button>
                </div>
            `;
        }
    } else {
        console.log('✅ FinancialInsightsDashboard found, testing initialization...');
        
        // Test 4: Try to initialize
        if (window.expenseTracker) {
            console.log('🚀 Attempting to initialize Financial Insights Dashboard...');
            window.expenseTracker.initializeFinancialInsights()
                .then(() => {
                    console.log('✅ Analytics initialized successfully!');
                })
                .catch(error => {
                    console.error('❌ Analytics initialization failed:', error);
                    
                    // Show error in analytics view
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
                });
        } else {
            console.error('❌ expenseTracker not found');
        }
    }
}, 2000); // Increased timeout to allow all scripts to load

// Manual test function
window.testAnalyticsManually = async function() {
    console.log('🔧 Manual Analytics Test');
    
    try {
        // Test data availability
        console.log('Testing data availability...');
        
        if (!window.electronAPI) {
            throw new Error('electronAPI not available');
        }
        
        const expenses = await window.electronAPI.getExpenses();
        const accounts = await window.electronAPI.getAccounts();
        const reports = await window.electronAPI.getMonthlyReports();
        
        console.log('📊 Raw Data Check:', {
            expenses: expenses?.length || 0,
            accounts: accounts?.length || 0,
            reports: reports?.length || 0
        });
        
        // Analyze reports in detail
        if (reports && reports.length > 0) {
            console.log('📋 Report Analysis:');
            reports.forEach(report => {
                console.log(`  Report: ${report.name} | Status: ${report.status} | Total: $${report.total} | Archived: ${report.archived} | Deleted: ${report.deleted}`);
            });
            
            const closedReports = reports.filter(r => r.status === 'closed' && !r.archived && !r.deleted);
            console.log(`✅ Valid closed reports: ${closedReports.length}`);
            closedReports.forEach(report => {
                console.log(`  ✓ ${report.name}: $${report.total}`);
            });
        }
        
        // Analyze expenses in detail
        if (expenses && expenses.length > 0) {
            console.log('💰 Expense Analysis:');
            console.log(`  Total expenses in database: ${expenses.length}`);
            
            // Group by report_id
            const expensesByReport = {};
            expenses.forEach(expense => {
                if (!expensesByReport[expense.report_id]) {
                    expensesByReport[expense.report_id] = [];
                }
                expensesByReport[expense.report_id].push(expense);
            });
            
            Object.keys(expensesByReport).forEach(reportId => {
                const reportExpenses = expensesByReport[reportId];
                const total = reportExpenses.reduce((sum, e) => sum + (parseFloat(e.payment_amount) || 0), 0);
                const report = reports?.find(r => r.id == reportId);
                console.log(`  Report ${reportId} (${report?.name || 'Unknown'}): ${reportExpenses.length} expenses, $${total.toFixed(2)} total`);
                
                reportExpenses.forEach(expense => {
                    console.log(`    - ${expense.item}: $${expense.payment_amount} (${expense.created_at})`);
                });
            });
        }
        
        // Try to create a simple cash flow visualization with proper filtering
        const analyticsView = document.getElementById('analytics-view');
        if (analyticsView && expenses && expenses.length > 0 && reports && reports.length > 0) {
            
            // Filter to only closed, non-archived, non-deleted reports
            const validReports = reports.filter(report => 
                report.status === 'closed' && 
                !report.archived && 
                !report.deleted
            );
            
            const validReportIds = validReports.map(r => r.id);
            const validExpenses = expenses.filter(expense => 
                validReportIds.includes(expense.report_id)
            );
            
            console.log(`🎯 Filtered Data: ${validExpenses.length} expenses from ${validReports.length} valid reports`);
            
            // Cash flow calculation with proper balance handling
            const monthlyData = {};
            
            // First, get the latest balance for each incoming account
            const incomingAccountBalances = {};
            
            validExpenses.forEach(expense => {
                const account = accounts?.find(a => a.name === expense.item);
                const flowType = account?.flow_type || 'outgoing';
                
                if (flowType === 'incoming' && expense.current_balance) {
                    const balance = parseFloat(expense.current_balance) || 0;
                    
                    // Keep track of the latest balance for each incoming account
                    if (!incomingAccountBalances[expense.item] || 
                        new Date(expense.created_at) > new Date(incomingAccountBalances[expense.item].date)) {
                        incomingAccountBalances[expense.item] = {
                            balance: balance,
                            date: expense.created_at
                        };
                    }
                }
            });
            
            console.log('📈 Incoming Account Balances:', incomingAccountBalances);
            
            validExpenses.forEach(expense => {
                if (!expense.created_at) return;
                
                const date = new Date(expense.created_at);
                const monthKey = date.toISOString().slice(0, 7);
                
                if (!monthlyData[monthKey]) {
                    monthlyData[monthKey] = { 
                        incoming: 0, 
                        outgoing: 0, 
                        count: 0 
                    };
                }
                
                const account = accounts?.find(a => a.name === expense.item);
                const flowType = account?.flow_type || 'outgoing';
                
                if (flowType === 'incoming') {
                    // For incoming accounts, use the latest balance (only count once per month)
                    if (incomingAccountBalances[expense.item] && 
                        expense.created_at === incomingAccountBalances[expense.item].date) {
                        const balance = incomingAccountBalances[expense.item].balance;
                        monthlyData[monthKey].incoming += balance;
                        monthlyData[monthKey].count++;
                        
                        console.log(`  ✅ Incoming: ${expense.item} = $${balance} (latest balance)`);
                    }
                } else {
                    // For outgoing accounts, sum up payment amounts
                    let amount = 0;
                    
                    if (expense.payment_amount && expense.payment_amount !== 'N/A') {
                        amount = parseFloat(expense.payment_amount) || 0;
                    }
                    
                    if (amount > 0) {
                        monthlyData[monthKey].outgoing += amount;
                        monthlyData[monthKey].count++;
                        
                        console.log(`  💸 Outgoing: ${expense.item} = $${amount} (payment amount)`);
                    }
                }
            });
            
            const months = Object.keys(monthlyData).sort();
            
            // Calculate totals
            const totalIncoming = Object.values(incomingAccountBalances).reduce((sum, account) => sum + account.balance, 0);
            const totalOutgoing = validExpenses.reduce((sum, e) => {
                const account = accounts?.find(a => a.name === e.item);
                if (!account?.flow_type || account.flow_type === 'outgoing') {
                    if (e.payment_amount && e.payment_amount !== 'N/A') {
                        return sum + (parseFloat(e.payment_amount) || 0);
                    }
                }
                return sum;
            }, 0);
            
            const netCashFlow = totalIncoming - totalOutgoing;
            
            analyticsView.innerHTML = `
                <div style="padding: 20px;">
                    <h2>📊 Corrected Cash Flow Analysis</h2>
                    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
                        <h3>💰 Cash Flow Summary</h3>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 20px;">
                            <div style="text-align: center; padding: 15px; background: #f0f9ff; border-radius: 8px;">
                                <div style="font-size: 24px; font-weight: bold; color: #0369a1;">$${totalIncoming.toFixed(2)}</div>
                                <div style="color: #0369a1; font-size: 14px;">Total Incoming</div>
                            </div>
                            <div style="text-align: center; padding: 15px; background: #fef2f2; border-radius: 8px;">
                                <div style="font-size: 24px; font-weight: bold; color: #dc2626;">$${totalOutgoing.toFixed(2)}</div>
                                <div style="color: #dc2626; font-size: 14px;">Total Outgoing</div>
                            </div>
                            <div style="text-align: center; padding: 15px; background: ${netCashFlow >= 0 ? '#f0fdf4' : '#fef2f2'}; border-radius: 8px;">
                                <div style="font-size: 24px; font-weight: bold; color: ${netCashFlow >= 0 ? '#16a34a' : '#dc2626'};">$${netCashFlow.toFixed(2)}</div>
                                <div style="color: ${netCashFlow >= 0 ? '#16a34a' : '#dc2626'}; font-size: 14px;">Net Cash Flow</div>
                            </div>
                        </div>
                        <p><strong>Valid Reports:</strong> ${validReports.length} closed reports</p>
                        <p><strong>Valid Expenses:</strong> ${validExpenses.length} entries</p>
                    </div>
                    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
                        <h3>📊 Account Breakdown</h3>
                        <h4 style="color: #0369a1;">💰 Incoming Accounts (Latest Balances)</h4>
                        ${Object.keys(incomingAccountBalances).length > 0 ? 
                            Object.keys(incomingAccountBalances).map(accountName => `
                                <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;">
                                    <span>${accountName}</span>
                                    <span style="color: #0369a1; font-weight: bold;">$${incomingAccountBalances[accountName].balance.toFixed(2)}</span>
                                </div>
                            `).join('') : 
                            '<p style="color: #6b7280; font-style: italic;">No incoming accounts found</p>'
                        }
                        
                        <h4 style="color: #dc2626; margin-top: 20px;">💸 Outgoing Accounts (Payment Amounts)</h4>
                        ${validExpenses.filter(e => {
                            const account = accounts?.find(a => a.name === e.item);
                            return (!account?.flow_type || account.flow_type === 'outgoing') && e.payment_amount && e.payment_amount !== 'N/A';
                        }).map(expense => `
                            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;">
                                <span>${expense.item}</span>
                                <span style="color: #dc2626; font-weight: bold;">$${parseFloat(expense.payment_amount).toFixed(2)}</span>
                            </div>
                        `).join('') || '<p style="color: #6b7280; font-style: italic;">No outgoing expenses found</p>'}
                    </div>
                    <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <h3>📅 Monthly Cash Flow</h3>
                        ${months.map(month => `
                            <div style="margin-bottom: 15px; padding: 15px; background: #f9fafb; border-radius: 8px;">
                                <div style="font-weight: bold; margin-bottom: 8px;">${month}</div>
                                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
                                    <div>Incoming: <span style="color: #0369a1; font-weight: bold;">$${monthlyData[month].incoming.toFixed(2)}</span></div>
                                    <div>Outgoing: <span style="color: #dc2626; font-weight: bold;">$${monthlyData[month].outgoing.toFixed(2)}</span></div>
                                    <div>Net: <span style="color: ${(monthlyData[month].incoming - monthlyData[month].outgoing) >= 0 ? '#16a34a' : '#dc2626'}; font-weight: bold;">$${(monthlyData[month].incoming - monthlyData[month].outgoing).toFixed(2)}</span></div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <p style="margin-top: 20px; color: #666;">
                        This shows the corrected data - only from closed, non-archived reports.
                    </p>
                </div>
            `;
        } else {
            analyticsView.innerHTML = `
                <div style="padding: 20px; text-align: center;">
                    <h2>❌ No Valid Data Available</h2>
                    <p>No expenses found or analytics view not available.</p>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('Manual test failed:', error);
        
        const analyticsView = document.getElementById('analytics-view');
        if (analyticsView) {
            analyticsView.innerHTML = `
                <div style="padding: 20px; text-align: center; color: #dc2626;">
                    <h2>❌ Manual Test Failed</h2>
                    <p>Error: ${error.message}</p>
                </div>
            `;
        }
    }
};

console.log('🧪 Simple Analytics Test Loaded');