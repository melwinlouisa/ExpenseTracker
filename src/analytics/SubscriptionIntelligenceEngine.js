/**
 * Subscription Intelligence Engine
 * Analyzes recurring payments, tracks price changes, and provides subscription insights
 */
class SubscriptionIntelligenceEngine {
    constructor() {
        this.subscriptionData = [];
        this.priceChangeThreshold = 0.05; // 5% threshold for price change detection
        this.unusedThresholdDays = 90; // Consider subscription unused if no activity for 90 days
        this.highCostThreshold = 50; // Monthly cost threshold for high-cost subscriptions
    }

    /**
     * Analyze all subscription accounts and their payment patterns
     * @param {Array} accounts - All accounts from the system
     * @param {Array} monthlyReports - Historical monthly reports
     * @returns {Object} Comprehensive subscription analysis
     */
    async analyzeSubscriptions(accounts, monthlyReports) {
        try {
            console.log('🔍 Starting subscription analysis...');
            
            // Step 1: Identify subscription accounts
            const subscriptionAccounts = this.identifySubscriptionAccounts(accounts);
            console.log(`📊 Found ${subscriptionAccounts.length} subscription accounts`);

            // Step 2: Analyze payment history for each subscription
            const subscriptionAnalysis = await this.analyzePaymentHistory(subscriptionAccounts, monthlyReports);

            // Step 3: Detect price changes
            const priceChangeAnalysis = this.detectPriceChanges(subscriptionAnalysis);

            // Step 4: Calculate subscription metrics
            const metrics = this.calculateSubscriptionMetrics(subscriptionAnalysis);

            // Step 5: Generate insights and recommendations
            const insights = this.generateSubscriptionInsights(subscriptionAnalysis, metrics);

            // Step 6: Categorize subscriptions for ROI analysis
            const categoryAnalysis = this.categorizeSubscriptions(subscriptionAnalysis);

            return {
                subscriptions: subscriptionAnalysis,
                priceChanges: priceChangeAnalysis,
                metrics: metrics,
                insights: insights,
                categories: categoryAnalysis,
                summary: {
                    totalSubscriptions: subscriptionAnalysis.length,
                    totalMonthlyCost: metrics.totalMonthlyCost,
                    averageCost: metrics.averageCost,
                    priceIncreases: priceChangeAnalysis.increases.length,
                    highCostSubscriptions: insights.highCost.length,
                    unusedSubscriptions: insights.unused.length
                }
            };
        } catch (error) {
            console.error('❌ Error analyzing subscriptions:', error);
            throw error;
        }
    }

    /**
     * Identify accounts that are subscriptions based on payment schedule and category
     * @param {Array} accounts - All accounts
     * @returns {Array} Subscription accounts
     */
    identifySubscriptionAccounts(accounts) {
        return accounts.filter(account => {
            // Check if account has recurring payment schedule
            const hasRecurringSchedule = account.payment_schedule && 
                ['monthly', 'quarterly', 'annually', 'bi-weekly', 'weekly'].includes(account.payment_schedule);
            
            // Check if account category suggests subscription
            const subscriptionCategories = ['subscription', 'streaming', 'software', 'membership', 'utility'];
            const isSubscriptionCategory = account.category && 
                subscriptionCategories.some(cat => account.category.toLowerCase().includes(cat));
            
            // Check if account type suggests subscription
            const subscriptionTypes = ['subscription', 'utility'];
            const isSubscriptionType = account.account_type && 
                subscriptionTypes.includes(account.account_type);

            return hasRecurringSchedule || isSubscriptionCategory || isSubscriptionType;
        });
    }

    /**
     * Analyze payment history for subscription accounts
     * @param {Array} subscriptionAccounts - Identified subscription accounts
     * @param {Array} monthlyReports - Historical monthly reports
     * @returns {Array} Detailed subscription analysis
     */
    async analyzePaymentHistory(subscriptionAccounts, monthlyReports) {
        const analysis = [];

        for (const account of subscriptionAccounts) {
            try {
                // Get payment history from monthly reports
                const paymentHistory = this.extractPaymentHistory(account, monthlyReports);
                
                // Calculate payment trends
                const trends = this.calculatePaymentTrends(paymentHistory);
                
                // Determine subscription frequency
                const frequency = this.determinePaymentFrequency(paymentHistory, account.payment_schedule);
                
                // Calculate cost metrics
                const costMetrics = this.calculateCostMetrics(paymentHistory, frequency);

                analysis.push({
                    account: account,
                    paymentHistory: paymentHistory,
                    trends: trends,
                    frequency: frequency,
                    costMetrics: costMetrics,
                    lastPayment: paymentHistory.length > 0 ? paymentHistory[paymentHistory.length - 1] : null,
                    isActive: this.isSubscriptionActive(paymentHistory),
                    category: this.categorizeSubscription(account)
                });
            } catch (error) {
                console.error(`❌ Error analyzing ${account.name}:`, error);
            }
        }

        return analysis;
    }

    /**
     * Extract payment history for a subscription from monthly reports
     * @param {Object} account - Subscription account
     * @param {Array} monthlyReports - Monthly reports
     * @returns {Array} Payment history with amounts and dates
     */
    extractPaymentHistory(account, monthlyReports) {
        const paymentHistory = [];

        // Sort reports by date (oldest first)
        const sortedReports = monthlyReports
            .filter(report => report.status === 'closed')
            .sort((a, b) => {
                const dateA = new Date(a.report_year, a.report_month - 1);
                const dateB = new Date(b.report_year, b.report_month - 1);
                return dateA - dateB;
            });

        for (const report of sortedReports) {
            // Find expenses for this account in this report
            if (report.expenses) {
                const accountExpenses = report.expenses.filter(expense => 
                    expense.item === account.name && expense.payment_amount > 0
                );

                if (accountExpenses.length > 0) {
                    // Use the most recent expense amount for this month
                    const latestExpense = accountExpenses[accountExpenses.length - 1];
                    paymentHistory.push({
                        date: new Date(report.report_year, report.report_month - 1),
                        amount: parseFloat(latestExpense.payment_amount),
                        reportId: report.id,
                        reportMonth: report.report_month,
                        reportYear: report.report_year
                    });
                }
            }
        }

        return paymentHistory;
    }

    /**
     * Calculate payment trends for a subscription
     * @param {Array} paymentHistory - Payment history
     * @returns {Object} Trend analysis
     */
    calculatePaymentTrends(paymentHistory) {
        if (paymentHistory.length < 2) {
            return {
                direction: 'stable',
                percentageChange: 0,
                averageChange: 0,
                volatility: 0
            };
        }

        const amounts = paymentHistory.map(p => p.amount);
        const firstAmount = amounts[0];
        const lastAmount = amounts[amounts.length - 1];
        
        // Calculate overall percentage change
        const percentageChange = ((lastAmount - firstAmount) / firstAmount) * 100;
        
        // Calculate average month-to-month change
        let totalChange = 0;
        let changeCount = 0;
        
        for (let i = 1; i < amounts.length; i++) {
            if (amounts[i-1] > 0) {
                totalChange += ((amounts[i] - amounts[i-1]) / amounts[i-1]) * 100;
                changeCount++;
            }
        }
        
        const averageChange = changeCount > 0 ? totalChange / changeCount : 0;
        
        // Calculate volatility (standard deviation of changes)
        const changes = [];
        for (let i = 1; i < amounts.length; i++) {
            if (amounts[i-1] > 0) {
                changes.push(((amounts[i] - amounts[i-1]) / amounts[i-1]) * 100);
            }
        }
        
        const volatility = this.calculateStandardDeviation(changes);
        
        // Determine trend direction
        let direction = 'stable';
        if (Math.abs(percentageChange) > this.priceChangeThreshold * 100) {
            direction = percentageChange > 0 ? 'increasing' : 'decreasing';
        }

        return {
            direction,
            percentageChange,
            averageChange,
            volatility,
            totalPayments: paymentHistory.length,
            firstAmount,
            lastAmount
        };
    }

    /**
     * Determine payment frequency for a subscription
     * @param {Array} paymentHistory - Payment history
     * @param {String} scheduledFrequency - Account's scheduled payment frequency
     * @returns {Object} Frequency analysis
     */
    determinePaymentFrequency(paymentHistory, scheduledFrequency) {
        if (paymentHistory.length < 2) {
            return {
                detected: scheduledFrequency || 'unknown',
                scheduled: scheduledFrequency,
                averageDaysBetween: 0,
                consistency: 0
            };
        }

        // Calculate days between payments
        const daysBetween = [];
        for (let i = 1; i < paymentHistory.length; i++) {
            const days = Math.round((paymentHistory[i].date - paymentHistory[i-1].date) / (1000 * 60 * 60 * 24));
            daysBetween.push(days);
        }

        const averageDaysBetween = daysBetween.reduce((sum, days) => sum + days, 0) / daysBetween.length;
        
        // Determine detected frequency based on average days
        let detectedFrequency = 'irregular';
        if (averageDaysBetween >= 350 && averageDaysBetween <= 380) {
            detectedFrequency = 'annually';
        } else if (averageDaysBetween >= 85 && averageDaysBetween <= 95) {
            detectedFrequency = 'quarterly';
        } else if (averageDaysBetween >= 28 && averageDaysBetween <= 35) {
            detectedFrequency = 'monthly';
        } else if (averageDaysBetween >= 12 && averageDaysBetween <= 16) {
            detectedFrequency = 'bi-weekly';
        } else if (averageDaysBetween >= 6 && averageDaysBetween <= 8) {
            detectedFrequency = 'weekly';
        }

        // Calculate consistency (lower standard deviation = more consistent)
        const consistency = daysBetween.length > 1 ? 
            Math.max(0, 100 - this.calculateStandardDeviation(daysBetween)) : 100;

        return {
            detected: detectedFrequency,
            scheduled: scheduledFrequency,
            averageDaysBetween: Math.round(averageDaysBetween),
            consistency: Math.round(consistency),
            paymentGaps: daysBetween
        };
    }

    /**
     * Calculate cost metrics for a subscription
     * @param {Array} paymentHistory - Payment history
     * @param {Object} frequency - Frequency analysis
     * @returns {Object} Cost metrics
     */
    calculateCostMetrics(paymentHistory, frequency) {
        if (paymentHistory.length === 0) {
            return {
                currentAmount: 0,
                averageAmount: 0,
                totalPaid: 0,
                estimatedMonthlyCost: 0,
                estimatedAnnualCost: 0
            };
        }

        const amounts = paymentHistory.map(p => p.amount);
        const currentAmount = amounts[amounts.length - 1];
        const averageAmount = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
        const totalPaid = amounts.reduce((sum, amount) => sum + amount, 0);

        // Estimate monthly cost based on frequency
        let estimatedMonthlyCost = currentAmount;
        switch (frequency.detected) {
            case 'weekly':
                estimatedMonthlyCost = currentAmount * 4.33; // Average weeks per month
                break;
            case 'bi-weekly':
                estimatedMonthlyCost = currentAmount * 2.17; // Average bi-weeks per month
                break;
            case 'monthly':
                estimatedMonthlyCost = currentAmount;
                break;
            case 'quarterly':
                estimatedMonthlyCost = currentAmount / 3;
                break;
            case 'annually':
                estimatedMonthlyCost = currentAmount / 12;
                break;
            default:
                // For irregular payments, estimate based on average over time period
                if (paymentHistory.length > 1) {
                    const timeSpanMonths = (paymentHistory[paymentHistory.length - 1].date - paymentHistory[0].date) / (1000 * 60 * 60 * 24 * 30.44);
                    estimatedMonthlyCost = totalPaid / Math.max(timeSpanMonths, 1);
                }
        }

        return {
            currentAmount: Math.round(currentAmount * 100) / 100,
            averageAmount: Math.round(averageAmount * 100) / 100,
            totalPaid: Math.round(totalPaid * 100) / 100,
            estimatedMonthlyCost: Math.round(estimatedMonthlyCost * 100) / 100,
            estimatedAnnualCost: Math.round(estimatedMonthlyCost * 12 * 100) / 100
        };
    }

    /**
     * Detect price changes across all subscriptions
     * @param {Array} subscriptionAnalysis - Subscription analysis data
     * @returns {Object} Price change analysis
     */
    detectPriceChanges(subscriptionAnalysis) {
        const increases = [];
        const decreases = [];
        const stable = [];

        for (const subscription of subscriptionAnalysis) {
            const { trends, account, paymentHistory } = subscription;
            
            if (Math.abs(trends.percentageChange) > this.priceChangeThreshold * 100) {
                const changeData = {
                    account: account.name,
                    category: subscription.category,
                    percentageChange: trends.percentageChange,
                    amountChange: trends.lastAmount - trends.firstAmount,
                    oldAmount: trends.firstAmount,
                    newAmount: trends.lastAmount,
                    timespan: paymentHistory.length > 1 ? 
                        `${paymentHistory[0].reportMonth}/${paymentHistory[0].reportYear} - ${paymentHistory[paymentHistory.length-1].reportMonth}/${paymentHistory[paymentHistory.length-1].reportYear}` : 'N/A'
                };

                if (trends.percentageChange > 0) {
                    increases.push(changeData);
                } else {
                    decreases.push(changeData);
                }
            } else {
                stable.push({
                    account: account.name,
                    category: subscription.category,
                    amount: trends.lastAmount || trends.firstAmount
                });
            }
        }

        // Sort by percentage change (highest first)
        increases.sort((a, b) => b.percentageChange - a.percentageChange);
        decreases.sort((a, b) => a.percentageChange - b.percentageChange);

        return {
            increases,
            decreases,
            stable,
            summary: {
                totalIncreases: increases.length,
                totalDecreases: decreases.length,
                totalStable: stable.length,
                avgIncrease: increases.length > 0 ? 
                    increases.reduce((sum, item) => sum + item.percentageChange, 0) / increases.length : 0,
                avgDecrease: decreases.length > 0 ? 
                    decreases.reduce((sum, item) => sum + item.percentageChange, 0) / decreases.length : 0
            }
        };
    }

    /**
     * Calculate overall subscription metrics
     * @param {Array} subscriptionAnalysis - Subscription analysis data
     * @returns {Object} Subscription metrics
     */
    calculateSubscriptionMetrics(subscriptionAnalysis) {
        const activeSubscriptions = subscriptionAnalysis.filter(sub => sub.isActive);
        
        const totalMonthlyCost = activeSubscriptions.reduce((sum, sub) => 
            sum + sub.costMetrics.estimatedMonthlyCost, 0);
        
        const totalAnnualCost = totalMonthlyCost * 12;
        
        const averageCost = activeSubscriptions.length > 0 ? 
            totalMonthlyCost / activeSubscriptions.length : 0;

        // Calculate year-over-year growth
        const currentYearCosts = this.calculateYearCosts(subscriptionAnalysis, new Date().getFullYear());
        const previousYearCosts = this.calculateYearCosts(subscriptionAnalysis, new Date().getFullYear() - 1);
        
        const yoyGrowth = previousYearCosts > 0 ? 
            ((currentYearCosts - previousYearCosts) / previousYearCosts) * 100 : 0;

        // Category breakdown
        const categoryBreakdown = this.calculateCategoryBreakdown(activeSubscriptions);

        return {
            totalSubscriptions: subscriptionAnalysis.length,
            activeSubscriptions: activeSubscriptions.length,
            totalMonthlyCost: Math.round(totalMonthlyCost * 100) / 100,
            totalAnnualCost: Math.round(totalAnnualCost * 100) / 100,
            averageCost: Math.round(averageCost * 100) / 100,
            yoyGrowth: Math.round(yoyGrowth * 100) / 100,
            categoryBreakdown,
            currentYearCosts: Math.round(currentYearCosts * 100) / 100,
            previousYearCosts: Math.round(previousYearCosts * 100) / 100
        };
    }

    /**
     * Generate subscription insights and recommendations
     * @param {Array} subscriptionAnalysis - Subscription analysis data
     * @param {Object} metrics - Subscription metrics
     * @returns {Object} Insights and recommendations
     */
    generateSubscriptionInsights(subscriptionAnalysis, metrics) {
        const highCost = subscriptionAnalysis.filter(sub => 
            sub.costMetrics.estimatedMonthlyCost > this.highCostThreshold);
        
        const unused = subscriptionAnalysis.filter(sub => !sub.isActive);
        
        const priceVolatile = subscriptionAnalysis.filter(sub => 
            sub.trends.volatility > 20); // High volatility threshold
        
        const recommendations = [];
        
        // Generate recommendations
        if (highCost.length > 0) {
            recommendations.push({
                type: 'cost_optimization',
                priority: 'high',
                message: `You have ${highCost.length} high-cost subscriptions (>${this.highCostThreshold}/month). Consider reviewing their value.`,
                subscriptions: highCost.map(sub => sub.account.name)
            });
        }
        
        if (unused.length > 0) {
            recommendations.push({
                type: 'unused_subscriptions',
                priority: 'medium',
                message: `${unused.length} subscriptions appear inactive. Consider canceling to save money.`,
                subscriptions: unused.map(sub => sub.account.name)
            });
        }
        
        if (metrics.yoyGrowth > 20) {
            recommendations.push({
                type: 'growth_alert',
                priority: 'medium',
                message: `Subscription costs increased ${metrics.yoyGrowth.toFixed(1)}% year-over-year. Review recent additions.`
            });
        }

        return {
            highCost,
            unused,
            priceVolatile,
            recommendations,
            summary: {
                totalHighCost: highCost.length,
                totalUnused: unused.length,
                potentialSavings: unused.reduce((sum, sub) => sum + sub.costMetrics.estimatedMonthlyCost, 0)
            }
        };
    }

    /**
     * Categorize subscriptions for ROI analysis
     * @param {Array} subscriptionAnalysis - Subscription analysis data
     * @returns {Object} Category analysis
     */
    categorizeSubscriptions(subscriptionAnalysis) {
        const categories = {
            entertainment: [],
            productivity: [],
            utilities: [],
            health: [],
            education: [],
            other: []
        };

        for (const subscription of subscriptionAnalysis) {
            const category = subscription.category;
            if (categories[category]) {
                categories[category].push(subscription);
            } else {
                categories.other.push(subscription);
            }
        }

        // Calculate metrics for each category
        const categoryMetrics = {};
        for (const [categoryName, subscriptions] of Object.entries(categories)) {
            const totalCost = subscriptions.reduce((sum, sub) => 
                sum + sub.costMetrics.estimatedMonthlyCost, 0);
            
            categoryMetrics[categoryName] = {
                count: subscriptions.length,
                totalMonthlyCost: Math.round(totalCost * 100) / 100,
                averageCost: subscriptions.length > 0 ? 
                    Math.round((totalCost / subscriptions.length) * 100) / 100 : 0,
                subscriptions: subscriptions.map(sub => ({
                    name: sub.account.name,
                    cost: sub.costMetrics.estimatedMonthlyCost,
                    frequency: sub.frequency.detected
                }))
            };
        }

        return categoryMetrics;
    }

    // Helper methods
    categorizeSubscription(account) {
        const name = account.name.toLowerCase();
        const category = (account.category || '').toLowerCase();
        const accountType = (account.account_type || '').toLowerCase();

        // Entertainment
        if (name.includes('netflix') || name.includes('spotify') || name.includes('hulu') || 
            name.includes('disney') || name.includes('youtube') || name.includes('amazon prime') ||
            category.includes('entertainment') || category.includes('streaming')) {
            return 'entertainment';
        }

        // Productivity
        if (name.includes('office') || name.includes('adobe') || name.includes('dropbox') ||
            name.includes('slack') || name.includes('zoom') || name.includes('github') ||
            category.includes('software') || category.includes('productivity')) {
            return 'productivity';
        }

        // Utilities
        if (name.includes('electric') || name.includes('gas') || name.includes('water') ||
            name.includes('internet') || name.includes('phone') || accountType.includes('utility') ||
            category.includes('utility')) {
            return 'utilities';
        }

        // Health & Fitness
        if (name.includes('gym') || name.includes('fitness') || name.includes('health') ||
            category.includes('health') || category.includes('fitness')) {
            return 'health';
        }

        // Education
        if (name.includes('course') || name.includes('education') || name.includes('learning') ||
            category.includes('education')) {
            return 'education';
        }

        return 'other';
    }

    isSubscriptionActive(paymentHistory) {
        if (paymentHistory.length === 0) return false;
        
        const lastPayment = paymentHistory[paymentHistory.length - 1];
        const daysSinceLastPayment = (new Date() - lastPayment.date) / (1000 * 60 * 60 * 24);
        
        return daysSinceLastPayment <= this.unusedThresholdDays;
    }

    calculateYearCosts(subscriptionAnalysis, year) {
        return subscriptionAnalysis.reduce((sum, sub) => {
            const yearPayments = sub.paymentHistory.filter(payment => 
                payment.reportYear === year);
            return sum + yearPayments.reduce((paymentSum, payment) => 
                paymentSum + payment.amount, 0);
        }, 0);
    }

    calculateCategoryBreakdown(subscriptions) {
        const breakdown = {};
        
        for (const subscription of subscriptions) {
            const category = subscription.category;
            if (!breakdown[category]) {
                breakdown[category] = {
                    count: 0,
                    totalCost: 0
                };
            }
            breakdown[category].count++;
            breakdown[category].totalCost += subscription.costMetrics.estimatedMonthlyCost;
        }

        // Convert to array and sort by cost
        return Object.entries(breakdown)
            .map(([category, data]) => ({
                category,
                count: data.count,
                totalCost: Math.round(data.totalCost * 100) / 100,
                percentage: 0 // Will be calculated later
            }))
            .sort((a, b) => b.totalCost - a.totalCost);
    }

    calculateStandardDeviation(values) {
        if (values.length <= 1) return 0;
        
        const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
        const squaredDifferences = values.map(value => Math.pow(value - mean, 2));
        const variance = squaredDifferences.reduce((sum, value) => sum + value, 0) / values.length;
        
        return Math.sqrt(variance);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SubscriptionIntelligenceEngine;
} else if (typeof window !== 'undefined') {
    window.SubscriptionIntelligenceEngine = SubscriptionIntelligenceEngine;
}