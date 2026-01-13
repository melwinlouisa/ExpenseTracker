/**
 * Diagnostic Script for Financial Insights Dashboard
 * Add this temporarily to your index.html to diagnose integration issues
 */

(function() {
    'use strict';

    console.log('🔍 Starting Financial Insights Dashboard Diagnostics...');

    // Wait for DOM to be ready
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(runDiagnostics, 2000); // Wait 2 seconds for everything to load
    });

    function runDiagnostics() {
        console.log('🔍 Running diagnostics...');

        const results = {
            scriptsLoaded: checkScriptsLoaded(),
            domElements: checkDOMElements(),
            expenseTracker: checkExpenseTracker(),
            electronAPI: checkElectronAPI(),
            chartJS: checkChartJS(),
            errors: []
        };

        displayDiagnosticResults(results);
    }

    function checkScriptsLoaded() {
        const requiredClasses = [
            'CalculationEngine',
            'AnalyticsCache', 
            'DatabaseAnalyticsExtension',
            'AnalyticsEngine',
            'ChartManager',
            'CashFlowEngine',
            'CashFlowDashboard',
            'FinancialInsightsDashboard'
        ];

        const loaded = {};
        requiredClasses.forEach(className => {
            loaded[className] = typeof window[className] !== 'undefined';
        });

        return loaded;
    }

    function checkDOMElements() {
        return {
            analyticsView: !!document.getElementById('analytics-view'),
            appContainer: !!document.querySelector('.app-container'),
            navButtons: document.querySelectorAll('.nav-btn').length,
            analyticsNavButton: !!document.querySelector('[data-view="analytics"]')
        };
    }

    function checkExpenseTracker() {
        return {
            exists: typeof window.expenseTracker !== 'undefined',
            hasUpdateAnalytics: window.expenseTracker && typeof window.expenseTracker.updateAnalytics === 'function',
            hasFinancialInsights: window.expenseTracker && !!window.expenseTracker.financialInsightsDashboard
        };
    }

    function checkElectronAPI() {
        return {
            exists: typeof window.electronAPI !== 'undefined',
            hasGetExpenses: window.electronAPI && typeof window.electronAPI.getExpenses === 'function',
            hasExecuteQuery: window.electronAPI && typeof window.electronAPI.executeQuery === 'function'
        };
    }

    function checkChartJS() {
        return {
            exists: typeof Chart !== 'undefined',
            version: typeof Chart !== 'undefined' ? Chart.version : 'Not found'
        };
    }

    function displayDiagnosticResults(results) {
        console.log('📊 DIAGNOSTIC RESULTS:');
        console.log('='.repeat(50));
        
        // Scripts loaded
        console.log('📦 Scripts Loaded:');
        Object.entries(results.scriptsLoaded).forEach(([script, loaded]) => {
            console.log(`  ${loaded ? '✅' : '❌'} ${script}`);
        });

        // DOM elements
        console.log('\n🏗️ DOM Elements:');
        Object.entries(results.domElements).forEach(([element, found]) => {
            console.log(`  ${found ? '✅' : '❌'} ${element}: ${found}`);
        });

        // ExpenseTracker
        console.log('\n🎯 ExpenseTracker:');
        Object.entries(results.expenseTracker).forEach(([check, result]) => {
            console.log(`  ${result ? '✅' : '❌'} ${check}: ${result}`);
        });

        // ElectronAPI
        console.log('\n⚡ ElectronAPI:');
        Object.entries(results.electronAPI).forEach(([check, result]) => {
            console.log(`  ${result ? '✅' : '❌'} ${check}: ${result}`);
        });

        // Chart.js
        console.log('\n📈 Chart.js:');
        Object.entries(results.chartJS).forEach(([check, result]) => {
            console.log(`  ${result ? '✅' : '❌'} ${check}: ${result}`);
        });

        // Summary and recommendations
        console.log('\n🎯 SUMMARY:');
        const issues = findIssues(results);
        if (issues.length === 0) {
            console.log('✅ All checks passed! Dashboard should be working.');
            console.log('💡 Try clicking the Analytics tab and check for any errors.');
        } else {
            console.log('❌ Issues found:');
            issues.forEach(issue => console.log(`  • ${issue}`));
        }

        // Show visual diagnostic in the page
        showVisualDiagnostic(results, issues);
    }

    function findIssues(results) {
        const issues = [];

        // Check for missing scripts
        const missingScripts = Object.entries(results.scriptsLoaded)
            .filter(([script, loaded]) => !loaded)
            .map(([script]) => script);
        
        if (missingScripts.length > 0) {
            issues.push(`Missing scripts: ${missingScripts.join(', ')}`);
        }

        // Check for missing DOM elements
        if (!results.domElements.analyticsView) {
            issues.push('Analytics view element not found');
        }

        if (!results.domElements.analyticsNavButton) {
            issues.push('Analytics navigation button not found');
        }

        // Check ExpenseTracker
        if (!results.expenseTracker.exists) {
            issues.push('ExpenseTracker not found - make sure app.js loaded');
        }

        // Check ElectronAPI
        if (!results.electronAPI.exists) {
            issues.push('ElectronAPI not found - check preload.js');
        }

        // Check Chart.js
        if (!results.chartJS.exists) {
            issues.push('Chart.js not found - required for charts');
        }

        return issues;
    }

    function showVisualDiagnostic(results, issues) {
        // Create diagnostic overlay
        const overlay = document.createElement('div');
        overlay.id = 'diagnostic-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            background: white;
            border: 2px solid #3b82f6;
            border-radius: 8px;
            padding: 20px;
            max-width: 400px;
            max-height: 80vh;
            overflow-y: auto;
            z-index: 10000;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            font-family: monospace;
            font-size: 12px;
        `;

        const status = issues.length === 0 ? '✅ All Good' : `❌ ${issues.length} Issues`;
        const statusColor = issues.length === 0 ? '#10b981' : '#ef4444';

        overlay.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <h3 style="margin: 0; color: ${statusColor};">Dashboard Diagnostics</h3>
                <button onclick="document.getElementById('diagnostic-overlay').remove()" style="background: #f3f4f6; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">×</button>
            </div>
            
            <div style="margin-bottom: 12px;">
                <strong style="color: ${statusColor};">${status}</strong>
            </div>

            ${issues.length > 0 ? `
                <div style="margin-bottom: 12px;">
                    <strong style="color: #ef4444;">Issues:</strong>
                    <ul style="margin: 4px 0; padding-left: 16px;">
                        ${issues.map(issue => `<li>${issue}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}

            <div style="margin-bottom: 12px;">
                <strong>Scripts:</strong>
                <div style="margin-left: 8px;">
                    ${Object.entries(results.scriptsLoaded).map(([script, loaded]) => 
                        `<div>${loaded ? '✅' : '❌'} ${script}</div>`
                    ).join('')}
                </div>
            </div>

            <div style="margin-bottom: 12px;">
                <strong>System:</strong>
                <div style="margin-left: 8px;">
                    <div>${results.expenseTracker.exists ? '✅' : '❌'} ExpenseTracker</div>
                    <div>${results.electronAPI.exists ? '✅' : '❌'} ElectronAPI</div>
                    <div>${results.chartJS.exists ? '✅' : '❌'} Chart.js</div>
                </div>
            </div>

            ${issues.length === 0 ? `
                <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 8px; border-radius: 4px; margin-top: 12px;">
                    <strong style="color: #15803d;">Ready!</strong><br>
                    Click the Analytics tab to see the dashboard.
                </div>
            ` : `
                <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 8px; border-radius: 4px; margin-top: 12px;">
                    <strong style="color: #dc2626;">Fix Required</strong><br>
                    Check console for details.
                </div>
            `}
        `;

        document.body.appendChild(overlay);

        // Auto-remove after 30 seconds if no issues
        if (issues.length === 0) {
            setTimeout(() => {
                if (overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
            }, 30000);
        }
    }

    // Test manual dashboard initialization
    window.testDashboard = async function() {
        try {
            console.log('🧪 Testing manual dashboard initialization...');
            
            if (window.expenseTracker && window.expenseTracker.initializeFinancialInsights) {
                await window.expenseTracker.initializeFinancialInsights();
                console.log('✅ Manual initialization successful!');
            } else {
                console.log('❌ Manual initialization not available');
            }
        } catch (error) {
            console.error('❌ Manual initialization failed:', error);
        }
    };

    console.log('🔍 Diagnostics loaded. Results will appear in 2 seconds.');
    console.log('💡 You can also run window.testDashboard() manually.');

})();