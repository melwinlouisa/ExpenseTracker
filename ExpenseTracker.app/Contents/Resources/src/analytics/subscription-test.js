/**
 * Subscription Analytics Test
 * Quick test to verify subscription analysis functionality
 */

async function testSubscriptionAnalytics() {
    console.log('🧪 Testing Subscription Analytics...');
    
    try {
        // Test 1: Check if classes are loaded
        console.log('📋 Test 1: Class Loading');
        if (typeof SubscriptionIntelligenceEngine === 'undefined') {
            throw new Error('SubscriptionIntelligenceEngine not loaded');
        }
        if (typeof SubscriptionDashboard === 'undefined') {
            throw new Error('SubscriptionDashboard not loaded');
        }
        console.log('✅ Classes loaded successfully');
        
        // Test 2: Initialize engine
        console.log('📋 Test 2: Engine Initialization');
        const engine = new SubscriptionIntelligenceEngine();
        console.log('✅ Engine initialized');
        
        // Test 3: Test with sample data
        console.log('📋 Test 3: Sample Data Analysis');
        const sampleAccounts = [
            {
                id: 1,
                name: 'Netflix',
                category: 'Entertainment',
                account_type: 'subscription',
                payment_schedule: 'monthly'
            },
            {
                id: 2,
                name: 'Office 365',
                category: 'Software',
                account_type: 'subscription',
                payment_schedule: 'annually'
            },
            {
                id: 3,
                name: 'Electric Bill',
                category: 'Utility',
                account_type: 'utility',
                payment_schedule: 'monthly'
            }
        ];
        
        const sampleReports = [
            {
                id: 1,
                report_month: 11,
                report_year: 2025,
                status: 'closed',
                expenses: [
                    { item: 'Netflix', payment_amount: 15.99 },
                    { item: 'Office 365', payment_amount: 99.99 },
                    { item: 'Electric Bill', payment_amount: 120.50 }
                ]
            },
            {
                id: 2,
                report_month: 12,
                report_year: 2025,
                status: 'closed',
                expenses: [
                    { item: 'Netflix', payment_amount: 17.99 }, // Price increase
                    { item: 'Electric Bill', payment_amount: 115.25 }
                ]
            }
        ];
        
        const analysis = await engine.analyzeSubscriptions(sampleAccounts, sampleReports);
        
        console.log('📊 Analysis Results:');
        console.log(`- Found ${analysis.subscriptions.length} subscriptions`);
        console.log(`- Total monthly cost: $${analysis.metrics.totalMonthlyCost}`);
        console.log(`- Price increases detected: ${analysis.priceChanges.increases.length}`);
        console.log(`- Insights generated: ${analysis.insights.recommendations.length}`);
        
        // Test 4: Dashboard initialization
        console.log('📋 Test 4: Dashboard Initialization');
        const dashboard = new SubscriptionDashboard();
        console.log('✅ Dashboard initialized');
        
        console.log('🎉 All tests passed! Subscription Analytics is ready.');
        
        return {
            success: true,
            subscriptionsFound: analysis.subscriptions.length,
            totalMonthlyCost: analysis.metrics.totalMonthlyCost,
            priceIncreases: analysis.priceChanges.increases.length,
            insights: analysis.insights.recommendations.length
        };
        
    } catch (error) {
        console.error('❌ Test failed:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

// Auto-run test if in analytics view
if (document.getElementById('analytics-view')) {
    setTimeout(() => {
        testSubscriptionAnalytics().then(result => {
            if (result.success) {
                console.log('✅ Subscription Analytics test completed successfully');
            } else {
                console.error('❌ Subscription Analytics test failed:', result.error);
            }
        });
    }, 2000);
}

// Make test available globally
window.testSubscriptionAnalytics = testSubscriptionAnalytics;