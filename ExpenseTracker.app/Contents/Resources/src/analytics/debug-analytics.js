/**
 * Analytics Debug Helper
 * Run this in the browser console to diagnose analytics issues
 */

window.debugAnalytics = async function() {
    console.log('🔍 Analytics Debug Report');
    console.log('========================');
    
    // 1. Check script loading
    console.log('1. Script Loading Status:');
    console.log('  FinancialInsightsDashboard:', !!window.FinancialInsightsDashboard);
    console.log('  CashFlowDashboard:', !!window.CashFlowDashboard);
    console.log('  CashFlowEngine:', !!window.CashFlowEngine);
    console.log('  ChartManager:', !!window.ChartManager);
    console.log('  Chart.js:', !!window.Chart);
    
    // 2. Check ExpenseTracker
    console.log('\n2. ExpenseTracker Status:');
    console.log('  expenseTracker exists:', !!window.expenseTracker);
    if (window.expenseTracker) {
        console.log('  financialInsightsDashboard:', !!window.expenseTracker.financialInsightsDashboard);
        console.log('  currentReportId:', window.expenseTracker.currentReportId);
    }
    
    // 3. Check electronAPI
    console.log('\n3. ElectronAPI Status:');
    console.log('  electronAPI exists:', !!window.electronAPI);
    if (window.electronAPI) {
        console.log('  executeQuery:', !!window.electronAPI.executeQuery);
        console.log('  getExpenses:', !!window.electronAPI.getExpenses);
        console.log('  getAccounts:', !!window.electronAPI.getAccounts);
        console.log('  getMonthlyReports:', !!window.electronAPI.getMonthlyReports);
    }
    
    // 4. Check DOM elements
    console.log('\n4. DOM Elements:');
    console.log('  analytics-view:', !!document.getElementById('analytics-view'));
    console.log('  cash-flow-dashboard:', !!document.getElementById('cash-flow-dashboard'));
    console.log('  dashboard tabs:', document.querySelectorAll('.dashboard-tab-btn').length);
    
    // 5. Test data availability
    console.log('\n5. Data Availability:');
    try {
        if (window.electronAPI) {
            const expenses = await window.electronAPI.getExpenses();
            const accounts = await window.electronAPI.getAccounts();
            const reports = await window.electronAPI.getMonthlyReports();
            
            console.log('  Expenses count:', expenses ? expenses.length : 'N/A');
            console.log('  Accounts count:', accounts ? accounts.length : 'N/A');
            console.log('  Reports count:', reports ? reports.length : 'N/A');
            
            if (accounts && accounts.length > 0) {
                const accountsWithFlowType = accounts.filter(a => a.flow_type);
                console.log('  Accounts with flow_type:', accountsWithFlowType.length);
                console.log('  Flow types:', [...new Set(accounts.map(a => a.flow_type).filter(Boolean))]);
            }
            
            if (reports && reports.length > 0) {
                const closedReports = reports.filter(r => r.status === 'closed');
                console.log('  Closed reports:', closedReports.length);
            }
        }
    } catch (error) {
        console.error('  Data check error:', error);
    }
    
    // 6. Test analytics initialization
    console.log('\n6. Analytics Initialization Test:');
    try {
        if (window.expenseTracker && !window.expenseTracker.financialInsightsDashboard) {
            console.log('  Attempting to initialize analytics...');
            await window.expenseTracker.initializeFinancialInsights();
            console.log('  ✅ Analytics initialized successfully');
        } else if (window.expenseTracker && window.expenseTracker.financialInsightsDashboard) {
            console.log('  ✅ Analytics already initialized');
        } else {
            console.log('  ❌ Cannot initialize - ExpenseTracker not available');
        }
    } catch (error) {
        console.error('  ❌ Analytics initialization failed:', error);
    }
    
    console.log('\n========================');
    console.log('Debug report complete. Check the logs above for issues.');
    
    return {
        scriptsLoaded: !!window.FinancialInsightsDashboard,
        expenseTrackerReady: !!window.expenseTracker,
        electronAPIReady: !!window.electronAPI,
        analyticsInitialized: !!(window.expenseTracker && window.expenseTracker.financialInsightsDashboard)
    };
};

// Auto-run debug if in analytics view
if (document.getElementById('analytics-view') && document.getElementById('analytics-view').classList.contains('active')) {
    setTimeout(() => {
        console.log('🔍 Auto-running analytics debug...');
        window.debugAnalytics();
    }, 2000);
}

console.log('🔧 Analytics debug helper loaded. Run debugAnalytics() in console to diagnose issues.');