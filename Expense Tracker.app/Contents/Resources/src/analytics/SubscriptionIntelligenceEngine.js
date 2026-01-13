const CalculationEngine = require('./CalculationEngine');
const DatabaseAnalyticsExtension = require('./DatabaseAnalyticsExtension');

/**
 * Subscription Intelligence Engine
 * Detects subscriptions, tracks price changes, and provides ROI analysis
 */
class SubscriptionIntelligenceEngine {
  constructor(database) {
    this.database = database;
    this.dbAnalytics = new DatabaseAnalyticsExtension(database);
    this.calculator = new CalculationEngine();
    
    // Subscription detection patterns
    this.subscriptionPatterns = [
      // Common subscription keywords
      /subscription/i,
      /monthly/i,
      /annual/i,
      /premium/i,
      /pro/i,
      /plus/i,
      /membership/i,
      
      // Streaming services
      /netflix/i,
      /spotify/i,
      /hulu/i,
      /disney/i,
      /amazon prime/i,
      /youtube premium/i,
      /apple music/i,
      
      // Software services
      /adobe/i,
      /microsoft 365/i,
      /office 365/i,
      /dropbox/i,
      /google workspace/i,
      /slack/i,
      /zoom/i,
      
      // Utilities and services
      /gym/i,
      /fitness/i,
      /insurance/i,
      /phone/i,
      /internet/i,
      /cable/i,
      /electric/i,
      /gas/i,
      /water/i
    ];
    
    // Subscription categories
    this.subscriptionCategories = {
      'Entertainment': ['netflix', 'spotify', 'hulu', 'disney', 'youtube', 'apple music', 'gaming'],
      'Software': ['adobe', 'microsoft', 'office', 'dropbox', 'google', 'slack', 'zoom'],
      'Utilities': ['phone', 'internet', 'cable', 'electric', 'gas', 'water'],
      'Health & Fitness': ['gym', 'fitness', 'health', 'wellness'],
      'News & Media': ['news', 'magazine', 'newspaper', 'media'],
      'Cloud Storage': ['dropbox', 'google drive', 'icloud', 'onedrive'],
      'Other': []
    };
  }

  /**
   * Analyze all subscriptions with detection, price tracking, and ROI analysis
   * @param {object} options - Analysis options
   * @returns {Promise<object>} Comprehensive subscription analysis
   */
  async analyzeSubscriptions(options = {}) {
    const {
      period = '1year',
      startDate,
      endDate,
      includeInactive = false,
      minOccurrences = 2
    } = options;

    try {
      // Get expense data for subscription detection
      const expenseData = await this.dbAnalytics.getExpenseAnalytics({
        period,
        startDate,
        endDate,
        includeRecurring: true
      });

      if (!expenseData || expenseData.length === 0) {
        return this.getEmptySubscriptionAnalysis();
      }

      // Detect potential subscriptions
      const detectedSubscriptions = this.detectSubscriptions(expenseData, minOccurrences);
      
      // Track price changes across time periods
      const priceChanges = await this.trackPriceChanges(detectedSubscriptions, period);
      
      // Categorize subscriptions
      const categorizedSubscriptions = this.categorizeSubscriptions(detectedSubscriptions);
      
      // Calculate ROI and usage analysis
      const roiAnalysis = this.calculateSubscriptionROI(categorizedSubscriptions);
      
      // Generate optimization recommendations
      const recommendations = this.generateOptimizationRecommendations(categorizedSubscriptions, priceChanges);
      
      // Calculate summary statistics
      const summary = this.calculateSubscriptionSummary(categorizedSubscriptions, priceChanges);

      return {
        period,
        totalSubscriptions: detectedSubscriptions.length,
        subscriptions: categorizedSubscriptions,
        priceChanges,
        roiAnalysis,
        recommendations,
        summary,
        metadata: {
          detectionCriteria: { minOccurrences },
          generatedAt: new Date().toISOString(),
          dataPoints: expenseData.length
        }
      };

    } catch (error) {
      console.error('Error analyzing subscriptions:', error);
      return this.getEmptySubscriptionAnalysis();
    }
  }

  /**
   * Detect potential subscriptions from expense data
   * @param {Array} expenseData - Raw expense data
   * @param {number} minOccurrences - Minimum occurrences to consider as subscription
   * @returns {Array} Detected subscriptions
   */
  detectSubscriptions(expenseData, minOccurrences = 2) {
    // Group expenses by similar names and amounts
    const expenseGroups = {};
    
    expenseData.forEach(expense => {
      const normalizedName = this.normalizeExpenseName(expense.item);
      const amount = parseFloat(expense.payment_amount) || 0;
      const key = `${normalizedName}_${Math.round(amount)}`;
      
      if (!expenseGroups[key]) {
        expenseGroups[key] = {
          normalizedName,
          originalNames: [],
          amounts: [],
          dates: [],
          categories: [],
          accounts: [],
          occurrences: 0
        };
      }
      
      expenseGroups[key].originalNames.push(expense.item);
      expenseGroups[key].amounts.push(amount);
      expenseGroups[key].dates.push(expense.due_date || expense.created_at);
      expenseGroups[key].categories.push(expense.category);
      expenseGroups[key].accounts.push(expense.account_name);
      expenseGroups[key].occurrences++;
    });

    // Filter groups that meet subscription criteria
    const potentialSubscriptions = Object.values(expenseGroups)
      .filter(group => group.occurrences >= minOccurrences)
      .map(group => this.analyzeSubscriptionGroup(group))
      .filter(subscription => subscription.isLikelySubscription);

    return potentialSubscriptions;
  }

  /**
   * Analyze a group of similar expenses to determine if it's a subscription
   * @param {object} group - Grouped expense data
   * @returns {object} Subscription analysis
   */
  analyzeSubscriptionGroup(group) {
    const { normalizedName, amounts, dates, originalNames, categories, accounts } = group;
    
    // Calculate statistics
    const avgAmount = this.calculator.calculateAverage(amounts);
    const amountVariance = this.calculator.calculateStandardDeviation(amounts);
    const amountConsistency = amountVariance / avgAmount; // Lower is more consistent
    
    // Analyze date patterns
    const sortedDates = dates.sort();
    const intervals = [];
    for (let i = 1; i < sortedDates.length; i++) {
      const interval = (new Date(sortedDates[i]) - new Date(sortedDates[i-1])) / (1000 * 60 * 60 * 24);
      intervals.push(interval);
    }
    
    const avgInterval = intervals.length > 0 ? this.calculator.calculateAverage(intervals) : 0;
    const intervalConsistency = intervals.length > 0 ? 
      this.calculator.calculateStandardDeviation(intervals) / avgInterval : 1;

    // Subscription likelihood scoring
    let subscriptionScore = 0;
    
    // Pattern matching (name contains subscription keywords)
    const hasSubscriptionPattern = this.subscriptionPatterns.some(pattern => 
      pattern.test(normalizedName)
    );
    if (hasSubscriptionPattern) subscriptionScore += 30;
    
    // Amount consistency (less variance = more likely subscription)
    if (amountConsistency < 0.1) subscriptionScore += 25;
    else if (amountConsistency < 0.2) subscriptionScore += 15;
    else if (amountConsistency < 0.3) subscriptionScore += 5;
    
    // Interval consistency (regular intervals = more likely subscription)
    if (intervalConsistency < 0.2 && avgInterval > 20 && avgInterval < 40) subscriptionScore += 25; // Monthly
    else if (intervalConsistency < 0.2 && avgInterval > 85 && avgInterval < 95) subscriptionScore += 20; // Quarterly
    else if (intervalConsistency < 0.2 && avgInterval > 360 && avgInterval < 370) subscriptionScore += 20; // Annual
    else if (intervalConsistency < 0.3) subscriptionScore += 10; // Somewhat regular
    
    // Frequency bonus
    if (group.occurrences >= 6) subscriptionScore += 15;
    else if (group.occurrences >= 4) subscriptionScore += 10;
    else if (group.occurrences >= 3) subscriptionScore += 5;
    
    // Determine subscription type based on interval
    let subscriptionType = 'Unknown';
    if (avgInterval > 20 && avgInterval < 40) subscriptionType = 'Monthly';
    else if (avgInterval > 85 && avgInterval < 95) subscriptionType = 'Quarterly';
    else if (avgInterval > 360 && avgInterval < 370) subscriptionType = 'Annual';
    else if (avgInterval > 6 && avgInterval < 8) subscriptionType = 'Weekly';
    else if (avgInterval > 13 && avgInterval < 16) subscriptionType = 'Bi-weekly';

    return {
      name: this.getMostCommonName(originalNames),
      normalizedName,
      isLikelySubscription: subscriptionScore >= 50,
      subscriptionScore,
      subscriptionType,
      statistics: {
        occurrences: group.occurrences,
        avgAmount: this.calculator.roundToPrecision(avgAmount),
        amountRange: {
          min: Math.min(...amounts),
          max: Math.max(...amounts)
        },
        amountConsistency: this.calculator.roundToPrecision(amountConsistency),
        avgInterval: Math.round(avgInterval),
        intervalConsistency: this.calculator.roundToPrecision(intervalConsistency)
      },
      timeline: {
        firstSeen: sortedDates[0],
        lastSeen: sortedDates[sortedDates.length - 1],
        totalMonths: this.calculateMonthsBetween(sortedDates[0], sortedDates[sortedDates.length - 1])
      },
      details: {
        amounts,
        dates: sortedDates,
        categories: [...new Set(categories)],
        accounts: [...new Set(accounts)]
      }
    };
  }

  /**
   * Track price changes for detected subscriptions
   * @param {Array} subscriptions - Detected subscriptions
   * @param {string} period - Analysis period
   * @returns {Promise<Array>} Price change analysis
   */
  async trackPriceChanges(subscriptions, period) {
    const priceChanges = [];
    
    for (const subscription of subscriptions) {
      const changes = this.analyzeSubscriptionPriceChanges(subscription);
      if (changes.length > 0) {
        priceChanges.push({
          subscriptionName: subscription.name,
          changes,
          totalPriceChange: changes.reduce((sum, change) => sum + change.changeAmount, 0),
          priceChangePercentage: this.calculateTotalPriceChangePercentage(changes),
          impactAnalysis: this.analyzePriceChangeImpact(changes, subscription.statistics.avgAmount)
        });
      }
    }
    
    return priceChanges;
  }

  /**
   * Analyze price changes for a single subscription
   * @param {object} subscription - Subscription data
   * @returns {Array} Price changes
   */
  analyzeSubscriptionPriceChanges(subscription) {
    const { amounts, dates } = subscription.details;
    const changes = [];
    
    // Sort by date to analyze chronologically
    const chronological = amounts.map((amount, index) => ({
      amount,
      date: dates[index]
    })).sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Detect significant price changes (>5% or >$5)
    for (let i = 1; i < chronological.length; i++) {
      const prev = chronological[i - 1];
      const curr = chronological[i];
      
      const changeAmount = curr.amount - prev.amount;
      const changePercentage = (changeAmount / prev.amount) * 100;
      
      // Consider it a price change if >5% or >$5
      if (Math.abs(changePercentage) > 5 || Math.abs(changeAmount) > 5) {
        changes.push({
          fromAmount: prev.amount,
          toAmount: curr.amount,
          changeAmount: this.calculator.roundToPrecision(changeAmount),
          changePercentage: this.calculator.roundToPrecision(changePercentage),
          changeDate: curr.date,
          changeType: changeAmount > 0 ? 'increase' : 'decrease'
        });
      }
    }
    
    return changes;
  }

  /**
   * Categorize subscriptions by type
   * @param {Array} subscriptions - Detected subscriptions
   * @returns {object} Categorized subscriptions
   */
  categorizeSubscriptions(subscriptions) {
    const categorized = {};
    
    // Initialize categories
    Object.keys(this.subscriptionCategories).forEach(category => {
      categorized[category] = [];
    });
    
    subscriptions.forEach(subscription => {
      let assigned = false;
      const name = subscription.normalizedName.toLowerCase();
      
      // Try to match to a category
      for (const [category, keywords] of Object.entries(this.subscriptionCategories)) {
        if (category === 'Other') continue;
        
        const matches = keywords.some(keyword => name.includes(keyword.toLowerCase()));
        if (matches) {
          categorized[category].push(subscription);
          assigned = true;
          break;
        }
      }
      
      // If no category matched, put in 'Other'
      if (!assigned) {
        categorized['Other'].push(subscription);
      }
    });
    
    return categorized;
  }

  /**
   * Calculate ROI analysis for subscriptions
   * @param {object} categorizedSubscriptions - Categorized subscriptions
   * @returns {object} ROI analysis
   */
  calculateSubscriptionROI(categorizedSubscriptions) {
    const roiAnalysis = {
      byCategory: {},
      overall: {
        totalMonthlySpend: 0,
        totalAnnualSpend: 0,
        averageSubscriptionCost: 0,
        costPerCategory: {}
      }
    };
    
    let totalSubscriptions = 0;
    let totalMonthlyCost = 0;
    
    Object.entries(categorizedSubscriptions).forEach(([category, subscriptions]) => {
      if (subscriptions.length === 0) return;
      
      const categoryAnalysis = {
        subscriptionCount: subscriptions.length,
        totalMonthlyCost: 0,
        averageCost: 0,
        subscriptions: []
      };
      
      subscriptions.forEach(subscription => {
        // Convert to monthly cost for comparison
        let monthlyCost = subscription.statistics.avgAmount;
        
        if (subscription.subscriptionType === 'Annual') {
          monthlyCost = monthlyCost / 12;
        } else if (subscription.subscriptionType === 'Quarterly') {
          monthlyCost = monthlyCost / 3;
        } else if (subscription.subscriptionType === 'Weekly') {
          monthlyCost = monthlyCost * 4.33; // Average weeks per month
        } else if (subscription.subscriptionType === 'Bi-weekly') {
          monthlyCost = monthlyCost * 2.17; // Average bi-weeks per month
        }
        
        categoryAnalysis.totalMonthlyCost += monthlyCost;
        categoryAnalysis.subscriptions.push({
          name: subscription.name,
          monthlyCost: this.calculator.roundToPrecision(monthlyCost),
          annualCost: this.calculator.roundToPrecision(monthlyCost * 12),
          type: subscription.subscriptionType,
          utilizationScore: this.calculateUtilizationScore(subscription)
        });
      });
      
      categoryAnalysis.averageCost = categoryAnalysis.subscriptionCount > 0 ? 
        categoryAnalysis.totalMonthlyCost / categoryAnalysis.subscriptionCount : 0;
      
      categoryAnalysis.totalMonthlyCost = this.calculator.roundToPrecision(categoryAnalysis.totalMonthlyCost);
      categoryAnalysis.averageCost = this.calculator.roundToPrecision(categoryAnalysis.averageCost);
      
      roiAnalysis.byCategory[category] = categoryAnalysis;
      totalSubscriptions += subscriptions.length;
      totalMonthlyCost += categoryAnalysis.totalMonthlyCost;
      roiAnalysis.overall.costPerCategory[category] = categoryAnalysis.totalMonthlyCost;
    });
    
    roiAnalysis.overall.totalMonthlySpend = this.calculator.roundToPrecision(totalMonthlyCost);
    roiAnalysis.overall.totalAnnualSpend = this.calculator.roundToPrecision(totalMonthlyCost * 12);
    roiAnalysis.overall.averageSubscriptionCost = totalSubscriptions > 0 ? 
      this.calculator.roundToPrecision(totalMonthlyCost / totalSubscriptions) : 0;
    
    return roiAnalysis;
  }

  /**
   * Calculate utilization score for a subscription (simplified heuristic)
   * @param {object} subscription - Subscription data
   * @returns {number} Utilization score (0-100)
   */
  calculateUtilizationScore(subscription) {
    // This is a simplified heuristic - in a real system you'd want actual usage data
    let score = 50; // Base score
    
    // Consistency bonus (regular payments suggest active use)
    if (subscription.statistics.amountConsistency < 0.1) score += 20;
    else if (subscription.statistics.amountConsistency < 0.2) score += 10;
    
    // Longevity bonus (longer subscriptions suggest value)
    if (subscription.timeline.totalMonths >= 12) score += 20;
    else if (subscription.timeline.totalMonths >= 6) score += 10;
    else if (subscription.timeline.totalMonths >= 3) score += 5;
    
    // Recent activity bonus
    const daysSinceLastSeen = (new Date() - new Date(subscription.timeline.lastSeen)) / (1000 * 60 * 60 * 24);
    if (daysSinceLastSeen <= 45) score += 10; // Active within last 45 days
    else if (daysSinceLastSeen <= 90) score += 5; // Active within last 90 days
    else score -= 20; // Potentially inactive
    
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Generate optimization recommendations
   * @param {object} categorizedSubscriptions - Categorized subscriptions
   * @param {Array} priceChanges - Price change data
   * @returns {Array} Optimization recommendations
   */
  generateOptimizationRecommendations(categorizedSubscriptions, priceChanges) {
    const recommendations = [];
    
    // Analyze each category for optimization opportunities
    Object.entries(categorizedSubscriptions).forEach(([category, subscriptions]) => {
      if (subscriptions.length === 0) return;
      
      // Check for duplicate services in same category
      if (subscriptions.length > 1 && category !== 'Utilities') {
        recommendations.push({
          type: 'duplicate_services',
          category,
          priority: 'high',
          title: `Multiple ${category} subscriptions detected`,
          description: `You have ${subscriptions.length} subscriptions in ${category}. Consider consolidating to save money.`,
          potentialSavings: this.calculateDuplicateSavings(subscriptions),
          subscriptions: subscriptions.map(s => s.name)
        });
      }
      
      // Check for underutilized subscriptions
      subscriptions.forEach(subscription => {
        const utilizationScore = this.calculateUtilizationScore(subscription);
        if (utilizationScore < 30) {
          recommendations.push({
            type: 'low_utilization',
            category,
            priority: 'medium',
            title: `Low utilization: ${subscription.name}`,
            description: `This subscription appears to be underutilized. Consider canceling if not needed.`,
            potentialSavings: subscription.statistics.avgAmount * 12, // Annual savings
            subscription: subscription.name,
            utilizationScore
          });
        }
      });
    });
    
    // Analyze price increases
    priceChanges.forEach(priceChange => {
      if (priceChange.totalPriceChange > 0) {
        const increasePercentage = priceChange.priceChangePercentage;
        if (increasePercentage > 20) {
          recommendations.push({
            type: 'price_increase',
            priority: 'high',
            title: `Significant price increase: ${priceChange.subscriptionName}`,
            description: `This subscription has increased by ${increasePercentage.toFixed(1)}%. Consider alternatives.`,
            priceIncrease: priceChange.totalPriceChange,
            subscription: priceChange.subscriptionName
          });
        }
      }
    });
    
    // Sort recommendations by priority and potential savings
    return recommendations.sort((a, b) => {
      const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      
      return (b.potentialSavings || 0) - (a.potentialSavings || 0);
    });
  }

  /**
   * Calculate subscription summary statistics
   * @param {object} categorizedSubscriptions - Categorized subscriptions
   * @param {Array} priceChanges - Price change data
   * @returns {object} Summary statistics
   */
  calculateSubscriptionSummary(categorizedSubscriptions, priceChanges) {
    const allSubscriptions = Object.values(categorizedSubscriptions).flat();
    
    if (allSubscriptions.length === 0) {
      return this.getEmptySubscriptionSummary();
    }
    
    // Calculate totals
    const totalMonthlySpend = allSubscriptions.reduce((sum, sub) => {
      let monthlyCost = sub.statistics.avgAmount;
      if (sub.subscriptionType === 'Annual') monthlyCost /= 12;
      else if (sub.subscriptionType === 'Quarterly') monthlyCost /= 3;
      else if (sub.subscriptionType === 'Weekly') monthlyCost *= 4.33;
      else if (sub.subscriptionType === 'Bi-weekly') monthlyCost *= 2.17;
      return sum + monthlyCost;
    }, 0);
    
    // Price change analysis
    const totalPriceIncreases = priceChanges.reduce((sum, change) => 
      sum + Math.max(0, change.totalPriceChange), 0);
    const subscriptionsWithIncreases = priceChanges.filter(change => 
      change.totalPriceChange > 0).length;
    
    // Category breakdown
    const categoryBreakdown = {};
    Object.entries(categorizedSubscriptions).forEach(([category, subscriptions]) => {
      if (subscriptions.length > 0) {
        categoryBreakdown[category] = {
          count: subscriptions.length,
          percentage: (subscriptions.length / allSubscriptions.length) * 100
        };
      }
    });
    
    // Generate insights
    const insights = this.generateSubscriptionInsights(
      allSubscriptions, 
      totalMonthlySpend, 
      priceChanges, 
      categoryBreakdown
    );
    
    return {
      totalSubscriptions: allSubscriptions.length,
      totalMonthlySpend: this.calculator.roundToPrecision(totalMonthlySpend),
      totalAnnualSpend: this.calculator.roundToPrecision(totalMonthlySpend * 12),
      averageSubscriptionCost: this.calculator.roundToPrecision(totalMonthlySpend / allSubscriptions.length),
      priceChangeImpact: {
        totalIncreases: this.calculator.roundToPrecision(totalPriceIncreases),
        subscriptionsAffected: subscriptionsWithIncreases,
        percentageAffected: (subscriptionsWithIncreases / allSubscriptions.length) * 100
      },
      categoryBreakdown,
      insights
    };
  }

  /**
   * Generate insights from subscription analysis
   * @param {Array} allSubscriptions - All subscriptions
   * @param {number} totalMonthlySpend - Total monthly spending
   * @param {Array} priceChanges - Price changes
   * @param {object} categoryBreakdown - Category breakdown
   * @returns {Array} Insights
   */
  generateSubscriptionInsights(allSubscriptions, totalMonthlySpend, priceChanges, categoryBreakdown) {
    const insights = [];
    
    // Spending insights
    if (totalMonthlySpend > 200) {
      insights.push(`High subscription spending: $${totalMonthlySpend.toFixed(0)}/month ($${(totalMonthlySpend * 12).toFixed(0)}/year)`);
    } else if (totalMonthlySpend > 100) {
      insights.push(`Moderate subscription spending: $${totalMonthlySpend.toFixed(0)}/month`);
    } else {
      insights.push(`Conservative subscription spending: $${totalMonthlySpend.toFixed(0)}/month`);
    }
    
    // Category insights
    const topCategory = Object.entries(categoryBreakdown)
      .sort(([,a], [,b]) => b.count - a.count)[0];
    if (topCategory) {
      insights.push(`Most subscriptions in ${topCategory[0]} category (${topCategory[1].count} subscriptions)`);
    }
    
    // Price change insights
    const significantIncreases = priceChanges.filter(change => 
      change.priceChangePercentage > 15).length;
    if (significantIncreases > 0) {
      insights.push(`${significantIncreases} subscription(s) had significant price increases (>15%)`);
    }
    
    // Utilization insights
    const lowUtilization = allSubscriptions.filter(sub => 
      this.calculateUtilizationScore(sub) < 40).length;
    if (lowUtilization > 0) {
      insights.push(`${lowUtilization} subscription(s) may be underutilized - consider reviewing`);
    }
    
    // Optimization potential
    const duplicateCategories = Object.values(categoryBreakdown)
      .filter(cat => cat.count > 1).length;
    if (duplicateCategories > 0) {
      insights.push(`Potential consolidation opportunities in ${duplicateCategories} categories`);
    }
    
    return insights;
  }

  // Helper methods
  
  /**
   * Normalize expense name for grouping
   * @param {string} name - Original expense name
   * @returns {string} Normalized name
   */
  normalizeExpenseName(name) {
    return name.toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  /**
   * Get most common name from array of names
   * @param {Array} names - Array of names
   * @returns {string} Most common name
   */
  getMostCommonName(names) {
    const frequency = {};
    names.forEach(name => {
      frequency[name] = (frequency[name] || 0) + 1;
    });
    
    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)[0][0];
  }

  /**
   * Calculate months between two dates
   * @param {string} startDate - Start date
   * @param {string} endDate - End date
   * @returns {number} Months between dates
   */
  calculateMonthsBetween(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return Math.round((end - start) / (1000 * 60 * 60 * 24 * 30.44)); // Average days per month
  }

  /**
   * Calculate total price change percentage
   * @param {Array} changes - Price changes
   * @returns {number} Total percentage change
   */
  calculateTotalPriceChangePercentage(changes) {
    if (changes.length === 0) return 0;
    
    // Calculate compound percentage change
    let totalMultiplier = 1;
    changes.forEach(change => {
      totalMultiplier *= (1 + change.changePercentage / 100);
    });
    
    return this.calculator.roundToPrecision((totalMultiplier - 1) * 100);
  }

  /**
   * Analyze price change impact
   * @param {Array} changes - Price changes
   * @param {number} avgAmount - Average amount
   * @returns {object} Impact analysis
   */
  analyzePriceChangeImpact(changes, avgAmount) {
    const totalIncrease = changes.reduce((sum, change) => 
      sum + Math.max(0, change.changeAmount), 0);
    const totalDecrease = changes.reduce((sum, change) => 
      sum + Math.max(0, -change.changeAmount), 0);
    
    return {
      totalIncrease: this.calculator.roundToPrecision(totalIncrease),
      totalDecrease: this.calculator.roundToPrecision(totalDecrease),
      netChange: this.calculator.roundToPrecision(totalIncrease - totalDecrease),
      impactPercentage: this.calculator.roundToPrecision((totalIncrease - totalDecrease) / avgAmount * 100)
    };
  }

  /**
   * Calculate potential savings from duplicate services
   * @param {Array} subscriptions - Subscriptions in same category
   * @returns {number} Potential annual savings
   */
  calculateDuplicateSavings(subscriptions) {
    if (subscriptions.length <= 1) return 0;
    
    // Sort by cost and assume keeping the cheapest
    const sortedByCost = subscriptions.sort((a, b) => 
      a.statistics.avgAmount - b.statistics.avgAmount);
    
    const keepCost = sortedByCost[0].statistics.avgAmount;
    const cancelCosts = sortedByCost.slice(1).reduce((sum, sub) => 
      sum + sub.statistics.avgAmount, 0);
    
    return this.calculator.roundToPrecision(cancelCosts * 12); // Annual savings
  }

  /**
   * Get empty subscription analysis structure
   * @returns {object} Empty analysis
   */
  getEmptySubscriptionAnalysis() {
    return {
      period: 'unknown',
      totalSubscriptions: 0,
      subscriptions: {},
      priceChanges: [],
      roiAnalysis: { byCategory: {}, overall: {} },
      recommendations: [],
      summary: this.getEmptySubscriptionSummary(),
      metadata: {
        detectionCriteria: {},
        generatedAt: new Date().toISOString(),
        dataPoints: 0
      }
    };
  }

  /**
   * Get empty subscription summary
   * @returns {object} Empty summary
   */
  getEmptySubscriptionSummary() {
    return {
      totalSubscriptions: 0,
      totalMonthlySpend: 0,
      totalAnnualSpend: 0,
      averageSubscriptionCost: 0,
      priceChangeImpact: {
        totalIncreases: 0,
        subscriptionsAffected: 0,
        percentageAffected: 0
      },
      categoryBreakdown: {},
      insights: ['No subscription data available for analysis']
    };
  }
}

module.exports = SubscriptionIntelligenceEngine;