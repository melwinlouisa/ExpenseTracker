/**
 * Browser Compatibility Fix for Financial Insights Dashboard
 * This script fixes module loading issues in the browser environment
 */

(function() {
    'use strict';

    console.log('🔧 Applying browser compatibility fixes...');

    // Mock Node.js module system for browser
    if (typeof require === 'undefined') {
        window.require = function(modulePath) {
            console.log('Mock require called for:', modulePath);
            
            // Map module paths to global objects
            const moduleMap = {
                './CalculationEngine': window.CalculationEngine,
                './AnalyticsCache': window.AnalyticsCache,
                './DatabaseAnalyticsExtension': window.DatabaseAnalyticsExtension,
                './AnalyticsEngine': window.AnalyticsEngine,
                './ChartManager': window.ChartManager,
                './CashFlowEngine': window.CashFlowEngine,
                './CashFlowDashboard': window.CashFlowDashboard,
                './FinancialInsightsDashboard': window.FinancialInsightsDashboard
            };

            return moduleMap[modulePath] || {};
        };
    }

    // Mock module.exports
    if (typeof module === 'undefined') {
        window.module = { exports: {} };
    }

    // Ensure global objects are available
    const requiredGlobals = [
        'CalculationEngine',
        'AnalyticsCache', 
        'DatabaseAnalyticsExtension',
        'AnalyticsEngine',
        'ChartManager',
        'CashFlowEngine',
        'CashFlowDashboard',
        'FinancialInsightsDashboard'
    ];

    // Check which globals are missing
    const missingGlobals = requiredGlobals.filter(name => typeof window[name] === 'undefined');
    
    if (missingGlobals.length > 0) {
        console.warn('⚠️ Missing global objects:', missingGlobals);
        console.log('💡 This might be due to module loading issues. Check script order.');
    } else {
        console.log('✅ All required global objects are available');
    }

    // Fix for Chart.js if it's not global
    if (typeof Chart === 'undefined' && typeof window.Chart !== 'undefined') {
        window.Chart = window.Chart;
    }

    console.log('🔧 Browser compatibility fixes applied');

})();