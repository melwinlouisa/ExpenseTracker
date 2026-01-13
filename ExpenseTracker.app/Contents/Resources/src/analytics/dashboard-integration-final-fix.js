/**
 * FINAL FIX for Cash Flow Dashboard Integration
 * Fixes both the label issue and incoming account tracking
 */

console.log('🔧 Loading FINAL FIX for dashboard integration...');

// Override the original integration completely
if (window.FinancialInsightsIntegration && window.FinancialInsightsIntegration.dbExtension) {
    console.log('🔧 FINAL FIX: Overriding getCashFlowFallbackData method...');
    
    window.FinancialInsightsIntegration.dbExtension.getCashFlowFallbackData = async function() {
        try {
            console.log('🔧 FINAL FIX: Using completely fixed fallback method');
            
            // Get all expenses, accounts, and reports
            const expenses = await window.electronAPI.getExpenses() || [];
            const accounts = await window.electronAPI.getAccounts() || [];
            const reports = await window.electronAPI.getMonthlyReports() || [];
            
            console.log('📊 FINAL FIX: Raw data loaded:', { 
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
            
            console.log('✅ FINAL FIX: Valid reports with dates:', validReports.map(r => ({
                id: r.id,
                name: r.name,
                status: r.status,
                total: r.total,
                created_at: r.created_at,
                month_label: new Date(r.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
            })));
            
            // Get report IDs for filtering expenses
            const validReportIds = validReports.map(r => r.id);
            
            // Filter expenses to only those from valid reports
            const validExpenses = expenses.filter(expense => 
                validReportIds.includes(expense.report_id)
            );
            
            console.log('📋 FINAL FIX: Valid expenses by report:', validExpenses.reduce((acc, e) => {
                if (!acc[e.report_id]) acc[e.report_id] = [];
                acc[e.report_id].push({
                    item: e.item,
                    payment_amount: e.payment_amount,
                    current_balance: e.current_balance
                });
                return acc;
            }, {}));
            
            // Create a map of account names to flow types
            const accountFlowMap = {};
            accounts.forEach(account => {
                accountFlowMap[account.name] = account.flow_type || 'outgoing';
            });
            
            console.log('🗺️ FINAL FIX: Account flow map:', accountFlowMap);
            
            // Process each report separately
            const result = [];
            
            validReports.forEach(report => {
                console.log(`🔍 FINAL FIX: Processing report: ${report.name} (ID: ${report.id}, Date: ${report.created_at})`);
                
                // Get expenses for this specific report
                const reportExpenses = validExpenses.filter(expense => 
                    expense.report_id === report.id
                );
                
                console.log(`📋 FINAL FIX: Report ${report.name} has ${reportExpenses.length} expenses`);
                
                let incoming = 0;
                let outgoing = 0;
                let transactionCount = 0;
                
                // Process each expense in this report
                reportExpenses.forEach(expense => {
                    const flowType = accountFlowMap[expense.item] || 'outgoing';
                    
                    if (flowType === 'incoming') {
                        // For incoming accounts, use current balance from THIS report
                        if (expense.current_balance && expense.current_balance !== 'N/A' && expense.current_balance !== '') {
                            const balance = parseFloat(expense.current_balance) || 0;
                            incoming += balance;
                            transactionCount++;
                            console.log(`💰 FINAL FIX: Report ${report.name} - Incoming: ${expense.item} = $${balance}`);
                        }
                    } else {
                        // For outgoing accounts, use payment amount
                        if (expense.payment_amount && expense.payment_amount !== 'N/A' && expense.payment_amount !== '') {
                            const amount = parseFloat(expense.payment_amount) || 0;
                            if (amount > 0) {
                                outgoing += amount;
                                transactionCount++;
                                console.log(`💸 FINAL FIX: Report ${report.name} - Outgoing: ${expense.item} = $${amount}`);
                            }
                        }
                    }
                });
                
                // Create data point for this report using REPORT creation date
                const reportDate = new Date(report.created_at);
                const monthKey = reportDate.toISOString().slice(0, 7); // YYYY-MM from REPORT date
                
                const dataPoint = {
                    month: monthKey,
                    report_date: report.created_at,
                    report_name: report.name,
                    incoming: incoming,
                    outgoing: outgoing,
                    net_flow: incoming - outgoing,
                    transaction_count: transactionCount
                };
                
                console.log(`✅ FINAL FIX: Report ${report.name} data point:`, dataPoint);
                console.log(`📅 FINAL FIX: Month from report date: ${monthKey} (${reportDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })})`);
                
                result.push(dataPoint);
            });
            
            // Sort by report creation date
            result.sort((a, b) => new Date(a.report_date) - new Date(b.report_date));
            
            console.log('🎯 FINAL FIX: Complete result with proper dates:', result);
            console.log(`📊 FINAL FIX: Total data points: ${result.length} (should be ${validReports.length})`);
            
            return result;
            
        } catch (error) {
            console.error('❌ FINAL FIX: Error in fallback method:', error);
            return [];
        }
    };
    
    console.log('✅ FINAL FIX: Method override complete');
} else {
    console.log('⚠️ FINAL FIX: FinancialInsightsIntegration not available yet');
}

// Also set up a listener for when the integration becomes available
const originalIntegration = window.FinancialInsightsIntegration;
Object.defineProperty(window, 'FinancialInsightsIntegration', {
    get: function() {
        return originalIntegration;
    },
    set: function(value) {
        originalIntegration = value;
        if (value && value.dbExtension) {
            console.log('🔧 FINAL FIX: Integration detected, applying override...');
            setTimeout(() => {
                value.dbExtension.getCashFlowFallbackData = async function() {
                    // Same implementation as above
                    try {
                        console.log('🔧 FINAL FIX: Using completely fixed fallback method (delayed)');
                        
                        const expenses = await window.electronAPI.getExpenses() || [];
                        const accounts = await window.electronAPI.getAccounts() || [];
                        const reports = await window.electronAPI.getMonthlyReports() || [];
                        
                        const validReports = reports.filter(report => 
                            report.status === 'closed' && 
                            !report.archived && 
                            !report.deleted
                        );
                        
                        const validReportIds = validReports.map(r => r.id);
                        const validExpenses = expenses.filter(expense => 
                            validReportIds.includes(expense.report_id)
                        );
                        
                        const accountFlowMap = {};
                        accounts.forEach(account => {
                            accountFlowMap[account.name] = account.flow_type || 'outgoing';
                        });
                        
                        const result = [];
                        
                        validReports.forEach(report => {
                            const reportExpenses = validExpenses.filter(expense => 
                                expense.report_id === report.id
                            );
                            
                            let incoming = 0;
                            let outgoing = 0;
                            let transactionCount = 0;
                            
                            reportExpenses.forEach(expense => {
                                const flowType = accountFlowMap[expense.item] || 'outgoing';
                                
                                if (flowType === 'incoming') {
                                    if (expense.current_balance && expense.current_balance !== 'N/A' && expense.current_balance !== '') {
                                        const balance = parseFloat(expense.current_balance) || 0;
                                        incoming += balance;
                                        transactionCount++;
                                    }
                                } else {
                                    if (expense.payment_amount && expense.payment_amount !== 'N/A' && expense.payment_amount !== '') {
                                        const amount = parseFloat(expense.payment_amount) || 0;
                                        if (amount > 0) {
                                            outgoing += amount;
                                            transactionCount++;
                                        }
                                    }
                                }
                            });
                            
                            const reportDate = new Date(report.created_at);
                            const monthKey = reportDate.toISOString().slice(0, 7);
                            
                            result.push({
                                month: monthKey,
                                report_date: report.created_at,
                                report_name: report.name,
                                incoming: incoming,
                                outgoing: outgoing,
                                net_flow: incoming - outgoing,
                                transaction_count: transactionCount
                            });
                        });
                        
                        result.sort((a, b) => new Date(a.report_date) - new Date(b.report_date));
                        return result;
                        
                    } catch (error) {
                        console.error('❌ FINAL FIX: Error in delayed fallback method:', error);
                        return [];
                    }
                };
                console.log('✅ FINAL FIX: Delayed override complete');
            }, 10);
        }
    }
});