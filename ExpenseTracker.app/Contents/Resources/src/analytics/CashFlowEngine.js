/**
 * Cash Flow Engine for analyzing incoming vs outgoing cash flow trends
 * Provides comprehensive cash flow analysis, trend detection, and seasonal patterns
 */
class CashFlowEngine {
  constructor(database) {
    this.database = database;
    this.cachedData = null; // Add cache property
    this.lastCacheTime = null;
    
    // Check if required classes are available
    if (typeof DatabaseAnalyticsExtension === 'undefined') {
      throw new Error('DatabaseAnalyticsExtension is not defined. Make sure DatabaseAnalyticsExtension.js is loaded before CashFlowEngine.js');
    }
    if (typeof CalculationEngine === 'undefined') {
      throw new Error('CalculationEngine is not defined. Make sure CalculationEngine.js is loaded before CashFlowEngine.js');
    }
    
    this.dbAnalytics = new DatabaseAnalyticsExtension(database);
    this.calculator = new CalculationEngine();
  }

  /**
   * Clear any cached data to force fresh data retrieval
   */
  clearCache() {
    console.log('🧹 Clearing CashFlowEngine cache');
    this.cachedData = null;
    this.lastCacheTime = null;
  }

  /**
   * Get comprehensive cash flow analysis for a given period
   * @param {object} options - Analysis options
   * @returns {Promise<object>} Cash flow analysis data
   */
  async getCashFlowAnalysis(options = {}) {
    const {
      period = '1year',
      startDate,
      endDate,
      accountTypes,
      includeForecasting = false
    } = options;

    try {
      console.log('🔍 Starting cash flow analysis with options:', options);

      // Get raw cash flow data
      const rawData = await this.dbAnalytics.getCashFlowAnalytics({
        period,
        startDate,
        endDate,
        accountTypes
      });

      console.log('📊 Raw cash flow data received:', rawData);
      console.log('📊 Raw data length:', rawData ? rawData.length : 0);

      if (!rawData || rawData.length === 0) {
        console.warn('⚠️ No cash flow data found, returning empty analysis');
        return this.getEmptyCashFlowAnalysis();
      }

      // Process and analyze the data
      console.log('🔧 Processing cash flow data...');
      const processedData = this.processCashFlowData(rawData);
      const trends = this.calculateCashFlowTrends(processedData);
      const seasonalPatterns = this.detectSeasonalPatterns(processedData);
      const summary = this.calculateCashFlowSummary(processedData);

      const analysis = {
        period,
        dataPoints: processedData,
        trends,
        seasonalPatterns,
        summary,
        metadata: {
          totalMonths: processedData.length,
          dateRange: {
            start: processedData[0]?.month,
            end: processedData[processedData.length - 1]?.month
          },
          generatedAt: new Date().toISOString()
        }
      };

      // Add forecasting if requested
      if (includeForecasting && processedData.length >= 3) {
        console.log('🔮 Generating cash flow forecast...');
        analysis.forecast = this.generateCashFlowForecast(processedData, 3);
      }

      console.log('✅ Cash flow analysis completed successfully:', analysis);
      return analysis;
    } catch (error) {
      console.error('❌ Error in cash flow analysis:', error);
      console.error('❌ Error stack:', error.stack);
      throw error; // Re-throw to let the dashboard handle it
    }
  }

  /**
   * Process raw cash flow data and calculate derived metrics
   * @param {Array} rawData - Raw cash flow data from database
   * @returns {Array} Processed cash flow data points
   */
  processCashFlowData(rawData) {
    console.log('🔧 Processing raw cash flow data:', rawData);
    
    const processedData = rawData.map((item, index) => {
      const incoming = parseFloat(item.incoming) || 0;
      const outgoing = parseFloat(item.outgoing) || 0;
      const netFlow = this.calculator.calculateNetCashFlow(incoming, outgoing);
      const transactionCount = parseInt(item.transaction_count) || 0;

      // Create a unique identifier for reports in the same month
      let monthLabel = item.month;
      if (item.report_name) {
        // If we have multiple reports in the same month, make labels unique
        const sameMonthReports = rawData.filter(r => r.month === item.month);
        if (sameMonthReports.length > 1) {
          monthLabel = `${item.month} (${item.report_name})`;
        }
      }

      const processed = {
        month: monthLabel, // Use potentially modified month label
        originalMonth: item.month, // Keep original for sorting
        reportDate: item.report_date,
        reportName: item.report_name,
        incoming: this.calculator.roundToPrecision(incoming),
        outgoing: this.calculator.roundToPrecision(outgoing),
        netFlow: this.calculator.roundToPrecision(netFlow),
        transactionCount,
        // Additional derived metrics
        totalFlow: this.calculator.roundToPrecision(incoming + outgoing),
        outgoingRatio: incoming === 0 ? 0 : this.calculator.roundToPrecision((outgoing / incoming) * 100),
        avgTransactionAmount: transactionCount === 0 ? 0 : 
          this.calculator.roundToPrecision((incoming + outgoing) / transactionCount)
      };
      
      console.log(`📊 Processed data point ${index + 1}:`, processed);
      return processed;
    });
    
    console.log('✅ Final processed data:', processedData);
    return processedData;
  }

  /**
   * Calculate comprehensive cash flow trends
   * @param {Array} processedData - Processed cash flow data
   * @returns {object} Trend analysis results
   */
  calculateCashFlowTrends(processedData) {
    if (!processedData || processedData.length < 2) {
      return this.getEmptyTrends();
    }

    const incomingValues = processedData.map(d => d.incoming);
    const outgoingValues = processedData.map(d => d.outgoing);
    const netFlowValues = processedData.map(d => d.netFlow);

    // Calculate trends for each flow type
    const incomingTrend = this.calculator.calculateTrend(incomingValues);
    const outgoingTrend = this.calculator.calculateTrend(outgoingValues);
    const netFlowTrend = this.calculator.calculateTrend(netFlowValues);

    // Calculate moving averages for smoother trend visualization
    const incomingMA = this.calculator.calculateMovingAverage(incomingValues, Math.min(3, incomingValues.length));
    const outgoingMA = this.calculator.calculateMovingAverage(outgoingValues, Math.min(3, outgoingValues.length));
    const netFlowMA = this.calculator.calculateMovingAverage(netFlowValues, Math.min(3, netFlowValues.length));

    // Calculate volatility (standard deviation)
    const incomingVolatility = this.calculator.calculateStandardDeviation(incomingValues);
    const outgoingVolatility = this.calculator.calculateStandardDeviation(outgoingValues);
    const netFlowVolatility = this.calculator.calculateStandardDeviation(netFlowValues);

    // Calculate correlation between incoming and outgoing
    const flowCorrelation = this.calculator.calculateCorrelation(incomingValues, outgoingValues);

    return {
      incoming: {
        ...incomingTrend,
        movingAverage: incomingMA,
        volatility: incomingVolatility,
        average: this.calculator.calculateAverage(incomingValues),
        total: this.calculator.calculateSum(incomingValues)
      },
      outgoing: {
        ...outgoingTrend,
        movingAverage: outgoingMA,
        volatility: outgoingVolatility,
        average: this.calculator.calculateAverage(outgoingValues),
        total: this.calculator.calculateSum(outgoingValues)
      },
      netFlow: {
        ...netFlowTrend,
        movingAverage: netFlowMA,
        volatility: netFlowVolatility,
        average: this.calculator.calculateAverage(netFlowValues),
        total: this.calculator.calculateSum(netFlowValues)
      },
      correlation: {
        incomingOutgoing: flowCorrelation,
        interpretation: this.interpretCorrelation(flowCorrelation)
      }
    };
  }

  /**
   * Detect seasonal patterns in cash flow data
   * @param {Array} processedData - Processed cash flow data
   * @returns {object} Seasonal pattern analysis
   */
  detectSeasonalPatterns(processedData) {
    if (!processedData || processedData.length < 12) {
      return {
        hasSeasonalData: false,
        message: 'Insufficient data for seasonal analysis (minimum 12 months required)',
        patterns: {}
      };
    }

    // Group data by month of year
    const monthlyGroups = {};
    processedData.forEach(item => {
      // Parse month directly to avoid timezone issues
      const [year, month] = item.month.split('-');
      const monthNum = parseInt(month, 10) - 1; // Convert to 0-based index (0-11)
      if (!monthlyGroups[monthNum]) {
        monthlyGroups[monthNum] = {
          incoming: [],
          outgoing: [],
          netFlow: []
        };
      }
      monthlyGroups[monthNum].incoming.push(item.incoming);
      monthlyGroups[monthNum].outgoing.push(item.outgoing);
      monthlyGroups[monthNum].netFlow.push(item.netFlow);
    });

    // Calculate seasonal factors and patterns
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const seasonalFactors = {};
    const monthlyAverages = {};
    
    // Calculate averages for each month
    Object.keys(monthlyGroups).forEach(monthNum => {
      const monthName = monthNames[parseInt(monthNum)];
      const group = monthlyGroups[monthNum];
      
      monthlyAverages[monthName] = {
        incoming: this.calculator.calculateAverage(group.incoming),
        outgoing: this.calculator.calculateAverage(group.outgoing),
        netFlow: this.calculator.calculateAverage(group.netFlow),
        dataPoints: group.incoming.length
      };
    });

    // Calculate overall averages
    const overallAverages = {
      incoming: this.calculator.calculateAverage(processedData.map(d => d.incoming)),
      outgoing: this.calculator.calculateAverage(processedData.map(d => d.outgoing)),
      netFlow: this.calculator.calculateAverage(processedData.map(d => d.netFlow))
    };

    // Calculate seasonal factors (month average / overall average)
    Object.keys(monthlyAverages).forEach(monthName => {
      const monthAvg = monthlyAverages[monthName];
      seasonalFactors[monthName] = {
        incoming: overallAverages.incoming === 0 ? 1 : 
          this.calculator.roundToPrecision(monthAvg.incoming / overallAverages.incoming),
        outgoing: overallAverages.outgoing === 0 ? 1 : 
          this.calculator.roundToPrecision(monthAvg.outgoing / overallAverages.outgoing),
        netFlow: overallAverages.netFlow === 0 ? 1 : 
          this.calculator.roundToPrecision(monthAvg.netFlow / overallAverages.netFlow)
      };
    });

    // Identify peak and low months
    const patterns = this.identifySeasonalPatterns(monthlyAverages, seasonalFactors);

    return {
      hasSeasonalData: true,
      monthlyAverages,
      seasonalFactors,
      overallAverages,
      patterns,
      insights: this.generateSeasonalInsights(patterns)
    };
  }

  /**
   * Identify specific seasonal patterns (peaks, lows, trends)
   * @param {object} monthlyAverages - Monthly average data
   * @param {object} seasonalFactors - Seasonal adjustment factors
   * @returns {object} Identified patterns
   */
  identifySeasonalPatterns(monthlyAverages, seasonalFactors) {
    const months = Object.keys(monthlyAverages);
    
    // Find peak and low months for each flow type
    const findExtremes = (flowType) => {
      let highestMonth = null;
      let lowestMonth = null;
      let highestValue = -Infinity;
      let lowestValue = Infinity;

      months.forEach(month => {
        const value = monthlyAverages[month][flowType];
        if (value > highestValue) {
          highestValue = value;
          highestMonth = month;
        }
        if (value < lowestValue) {
          lowestValue = value;
          lowestMonth = month;
        }
      });

      return { highestMonth, lowestMonth, highestValue, lowestValue };
    };

    const incomingExtremes = findExtremes('incoming');
    const outgoingExtremes = findExtremes('outgoing');
    const netFlowExtremes = findExtremes('netFlow');

    // Identify months with significant seasonal factors (>1.2 or <0.8)
    const significantMonths = {
      highIncoming: [],
      lowIncoming: [],
      highOutgoing: [],
      lowOutgoing: [],
      highNetFlow: [],
      lowNetFlow: []
    };

    months.forEach(month => {
      const factors = seasonalFactors[month];
      if (factors.incoming > 1.2) significantMonths.highIncoming.push(month);
      if (factors.incoming < 0.8) significantMonths.lowIncoming.push(month);
      if (factors.outgoing > 1.2) significantMonths.highOutgoing.push(month);
      if (factors.outgoing < 0.8) significantMonths.lowOutgoing.push(month);
      if (factors.netFlow > 1.2) significantMonths.highNetFlow.push(month);
      if (factors.netFlow < 0.8) significantMonths.lowNetFlow.push(month);
    });

    return {
      extremes: {
        incoming: incomingExtremes,
        outgoing: outgoingExtremes,
        netFlow: netFlowExtremes
      },
      significantMonths
    };
  }

  /**
   * Generate insights from seasonal patterns
   * @param {object} patterns - Seasonal patterns data
   * @returns {Array} Array of insight strings
   */
  generateSeasonalInsights(patterns) {
    const insights = [];
    const { extremes, significantMonths } = patterns;

    // Income insights
    if (extremes.incoming.highestMonth) {
      insights.push(`Highest income typically occurs in ${extremes.incoming.highestMonth}`);
    }
    if (extremes.incoming.lowestMonth) {
      insights.push(`Lowest income typically occurs in ${extremes.incoming.lowestMonth}`);
    }

    // Expense insights
    if (extremes.outgoing.highestMonth) {
      insights.push(`Highest expenses typically occur in ${extremes.outgoing.highestMonth}`);
    }
    if (extremes.outgoing.lowestMonth) {
      insights.push(`Lowest expenses typically occur in ${extremes.outgoing.lowestMonth}`);
    }

    // Net flow insights
    if (extremes.netFlow.highestMonth) {
      insights.push(`Best cash flow month is typically ${extremes.netFlow.highestMonth}`);
    }
    if (extremes.netFlow.lowestMonth) {
      insights.push(`Most challenging cash flow month is typically ${extremes.netFlow.lowestMonth}`);
    }

    // Seasonal spending patterns
    if (significantMonths.highOutgoing.length > 0) {
      insights.push(`Higher than average spending in: ${significantMonths.highOutgoing.join(', ')}`);
    }
    if (significantMonths.lowOutgoing.length > 0) {
      insights.push(`Lower than average spending in: ${significantMonths.lowOutgoing.join(', ')}`);
    }

    return insights;
  }

  /**
   * Calculate comprehensive cash flow summary statistics
   * @param {Array} processedData - Processed cash flow data
   * @returns {object} Summary statistics
   */
  calculateCashFlowSummary(processedData) {
    if (!processedData || processedData.length === 0) {
      return this.getEmptySummary();
    }

    const incomingValues = processedData.map(d => d.incoming);
    const outgoingValues = processedData.map(d => d.outgoing);
    const netFlowValues = processedData.map(d => d.netFlow);

    // Basic statistics
    const totalIncoming = this.calculator.calculateSum(incomingValues);
    const totalOutgoing = this.calculator.calculateSum(outgoingValues);
    const totalNetFlow = this.calculator.calculateSum(netFlowValues);
    
    const avgIncoming = this.calculator.calculateAverage(incomingValues);
    const avgOutgoing = this.calculator.calculateAverage(outgoingValues);
    const avgNetFlow = this.calculator.calculateAverage(netFlowValues);

    // Positive vs negative months
    const positiveMonths = netFlowValues.filter(v => v > 0).length;
    const negativeMonths = netFlowValues.filter(v => v < 0).length;
    const breakEvenMonths = netFlowValues.filter(v => v === 0).length;

    // Best and worst months
    const bestMonth = processedData.find(d => d.netFlow === Math.max(...netFlowValues));
    const worstMonth = processedData.find(d => d.netFlow === Math.min(...netFlowValues));

    // Savings rate (if positive net flow)
    const savingsRate = totalIncoming === 0 ? 0 : 
      this.calculator.roundToPrecision((totalNetFlow / totalIncoming) * 100);

    // Expense ratio
    const expenseRatio = totalIncoming === 0 ? 0 : 
      this.calculator.roundToPrecision((totalOutgoing / totalIncoming) * 100);

    return {
      totals: {
        incoming: totalIncoming,
        outgoing: totalOutgoing,
        netFlow: totalNetFlow
      },
      averages: {
        incoming: avgIncoming,
        outgoing: avgOutgoing,
        netFlow: avgNetFlow
      },
      monthBreakdown: {
        positive: positiveMonths,
        negative: negativeMonths,
        breakEven: breakEvenMonths,
        total: processedData.length
      },
      extremes: {
        best: bestMonth,
        worst: worstMonth
      },
      ratios: {
        savings: savingsRate,
        expense: expenseRatio
      },
      insights: this.generateSummaryInsights({
        positiveMonths,
        negativeMonths,
        savingsRate,
        expenseRatio,
        avgNetFlow
      })
    };
  }

  /**
   * Generate insights from summary statistics
   * @param {object} summaryData - Summary statistics
   * @returns {Array} Array of insight strings
   */
  generateSummaryInsights(summaryData) {
    const insights = [];
    const { positiveMonths, negativeMonths, savingsRate, expenseRatio, avgNetFlow } = summaryData;
    const totalMonths = positiveMonths + negativeMonths;

    // Cash flow consistency
    if (positiveMonths > negativeMonths * 2) {
      insights.push('Strong positive cash flow consistency');
    } else if (negativeMonths > positiveMonths) {
      insights.push('Cash flow challenges - more negative than positive months');
    } else {
      insights.push('Mixed cash flow pattern - consider budgeting improvements');
    }

    // Savings rate insights
    if (savingsRate > 20) {
      insights.push('Excellent savings rate - well above recommended 20%');
    } else if (savingsRate > 10) {
      insights.push('Good savings rate - meeting basic financial goals');
    } else if (savingsRate > 0) {
      insights.push('Positive savings but room for improvement');
    } else {
      insights.push('Negative savings rate - expenses exceed income');
    }

    // Expense ratio insights
    if (expenseRatio > 100) {
      insights.push('Expenses exceed income - immediate budget review needed');
    } else if (expenseRatio > 90) {
      insights.push('High expense ratio - limited financial flexibility');
    } else if (expenseRatio < 70) {
      insights.push('Conservative spending - good financial cushion');
    }

    return insights;
  }

  /**
   * Interpret correlation coefficient
   * @param {number} correlation - Correlation value (-1 to 1)
   * @returns {string} Human-readable interpretation
   */
  interpretCorrelation(correlation) {
    const absCorr = Math.abs(correlation);
    
    if (absCorr < 0.1) return 'No correlation';
    if (absCorr < 0.3) return 'Weak correlation';
    if (absCorr < 0.7) return 'Moderate correlation';
    if (absCorr < 0.9) return 'Strong correlation';
    return 'Very strong correlation';
  }

  /**
   * Get empty cash flow analysis structure
   * @returns {object} Empty analysis structure
   */
  getEmptyCashFlowAnalysis() {
    return {
      period: 'unknown',
      dataPoints: [],
      trends: this.getEmptyTrends(),
      seasonalPatterns: {
        hasSeasonalData: false,
        message: 'No data available for analysis',
        patterns: {}
      },
      summary: this.getEmptySummary(),
      metadata: {
        totalMonths: 0,
        dateRange: { start: null, end: null },
        generatedAt: new Date().toISOString()
      }
    };
  }

  /**
   * Get empty trends structure
   * @returns {object} Empty trends structure
   */
  getEmptyTrends() {
    const emptyTrend = {
      direction: 'stable',
      strength: 0,
      slope: 0,
      movingAverage: [],
      volatility: 0,
      average: 0,
      total: 0
    };

    return {
      incoming: { ...emptyTrend },
      outgoing: { ...emptyTrend },
      netFlow: { ...emptyTrend },
      correlation: {
        incomingOutgoing: 0,
        interpretation: 'No correlation'
      }
    };
  }

  /**
   * Generate cash flow forecast using linear regression and seasonal adjustments
   * @param {Array} historicalData - Historical cash flow data
   * @param {number} months - Number of months to forecast (default: 3)
   * @returns {object} Forecast data with predictions and confidence intervals
   */
  generateCashFlowForecast(historicalData, months = 3) {
    if (!historicalData || historicalData.length < 3) {
      return {
        hasForecasting: false,
        message: 'Insufficient historical data for forecasting (minimum 3 months required)',
        forecast: []
      };
    }

    try {
      // Extract time series data
      const incomingValues = historicalData.map(d => d.incoming);
      const outgoingValues = historicalData.map(d => d.outgoing);
      const netFlowValues = historicalData.map(d => d.netFlow);

      // Generate base linear forecasts
      const incomingForecast = this.calculator.forecastLinear(incomingValues, months);
      const outgoingForecast = this.calculator.forecastLinear(outgoingValues, months);
      const netFlowForecast = this.calculator.forecastLinear(netFlowValues, months);

      // Apply seasonal adjustments if we have enough data
      const seasonalAdjustments = this.calculateSeasonalAdjustments(historicalData);
      
      // Generate forecast months
      const [lastYear, lastMonth] = historicalData[historicalData.length - 1].month.split('-');
      let currentYear = parseInt(lastYear, 10);
      let currentMonth = parseInt(lastMonth, 10);
      const forecastData = [];

      for (let i = 0; i < months; i++) {
        // Increment month
        currentMonth++;
        if (currentMonth > 12) {
          currentMonth = 1;
          currentYear++;
        }
        
        const monthKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}`; // YYYY-MM format
        const monthNum = currentMonth - 1; // 0-11 for seasonal adjustment

        // Get seasonal factors for this month
        const seasonalFactor = seasonalAdjustments.factors[monthNum] || 1;
        
        // Apply seasonal adjustments to base forecasts
        const adjustedIncoming = this.calculator.roundToPrecision(
          incomingForecast[i] * seasonalFactor.incoming
        );
        const adjustedOutgoing = this.calculator.roundToPrecision(
          outgoingForecast[i] * seasonalFactor.outgoing
        );
        const adjustedNetFlow = this.calculator.roundToPrecision(
          adjustedIncoming - adjustedOutgoing
        );

        // Calculate confidence intervals based on historical volatility
        const confidenceInterval = this.calculateConfidenceInterval(
          historicalData, 
          { incoming: adjustedIncoming, outgoing: adjustedOutgoing, netFlow: adjustedNetFlow }
        );

        forecastData.push({
          month: monthKey,
          incoming: adjustedIncoming,
          outgoing: adjustedOutgoing,
          netFlow: adjustedNetFlow,
          confidence: confidenceInterval,
          seasonalFactor: seasonalFactor,
          forecastType: 'linear_with_seasonal'
        });
      }

      // Generate forecast summary and insights
      const forecastSummary = this.generateForecastSummary(forecastData, historicalData);
      const forecastInsights = this.generateForecastInsights(forecastData, historicalData);

      return {
        hasForecasting: true,
        method: 'Linear regression with seasonal adjustments',
        forecast: forecastData,
        summary: forecastSummary,
        insights: forecastInsights,
        seasonalAdjustments,
        metadata: {
          historicalMonths: historicalData.length,
          forecastMonths: months,
          generatedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Error generating cash flow forecast:', error);
      return {
        hasForecasting: false,
        message: 'Error generating forecast',
        forecast: []
      };
    }
  }

  /**
   * Calculate seasonal adjustment factors for forecasting
   * @param {Array} historicalData - Historical cash flow data
   * @returns {object} Seasonal adjustment factors
   */
  calculateSeasonalAdjustments(historicalData) {
    if (historicalData.length < 12) {
      // Not enough data for seasonal analysis, return neutral factors
      const neutralFactors = {};
      for (let i = 0; i < 12; i++) {
        neutralFactors[i] = { incoming: 1, outgoing: 1, netFlow: 1 };
      }
      return {
        hasSeasonalData: false,
        factors: neutralFactors,
        message: 'Insufficient data for seasonal adjustments'
      };
    }

    // Group data by month of year
    const monthlyGroups = {};
    historicalData.forEach(item => {
      // Parse month directly to avoid timezone issues
      const [year, month] = item.month.split('-');
      const monthNum = parseInt(month, 10) - 1; // Convert to 0-based index (0-11)
      if (!monthlyGroups[monthNum]) {
        monthlyGroups[monthNum] = {
          incoming: [],
          outgoing: [],
          netFlow: []
        };
      }
      monthlyGroups[monthNum].incoming.push(item.incoming);
      monthlyGroups[monthNum].outgoing.push(item.outgoing);
      monthlyGroups[monthNum].netFlow.push(item.netFlow);
    });

    // Calculate overall averages
    const overallAverages = {
      incoming: this.calculator.calculateAverage(historicalData.map(d => d.incoming)),
      outgoing: this.calculator.calculateAverage(historicalData.map(d => d.outgoing)),
      netFlow: this.calculator.calculateAverage(historicalData.map(d => d.netFlow))
    };

    // Calculate seasonal factors for each month
    const seasonalFactors = {};
    for (let monthNum = 0; monthNum < 12; monthNum++) {
      if (monthlyGroups[monthNum]) {
        const monthAvg = {
          incoming: this.calculator.calculateAverage(monthlyGroups[monthNum].incoming),
          outgoing: this.calculator.calculateAverage(monthlyGroups[monthNum].outgoing),
          netFlow: this.calculator.calculateAverage(monthlyGroups[monthNum].netFlow)
        };

        seasonalFactors[monthNum] = {
          incoming: overallAverages.incoming === 0 ? 1 : 
            this.calculator.roundToPrecision(monthAvg.incoming / overallAverages.incoming),
          outgoing: overallAverages.outgoing === 0 ? 1 : 
            this.calculator.roundToPrecision(monthAvg.outgoing / overallAverages.outgoing),
          netFlow: overallAverages.netFlow === 0 ? 1 : 
            this.calculator.roundToPrecision(monthAvg.netFlow / overallAverages.netFlow)
        };
      } else {
        // No data for this month, use neutral factor
        seasonalFactors[monthNum] = { incoming: 1, outgoing: 1, netFlow: 1 };
      }
    }

    return {
      hasSeasonalData: true,
      factors: seasonalFactors,
      overallAverages,
      monthlyGroups: Object.keys(monthlyGroups).length
    };
  }

  /**
   * Calculate confidence intervals for forecast values
   * @param {Array} historicalData - Historical data for volatility calculation
   * @param {object} forecastValues - Forecasted values
   * @returns {object} Confidence intervals
   */
  calculateConfidenceInterval(historicalData, forecastValues) {
    // Calculate historical volatility (standard deviation)
    const incomingStdDev = this.calculator.calculateStandardDeviation(
      historicalData.map(d => d.incoming)
    );
    const outgoingStdDev = this.calculator.calculateStandardDeviation(
      historicalData.map(d => d.outgoing)
    );
    const netFlowStdDev = this.calculator.calculateStandardDeviation(
      historicalData.map(d => d.netFlow)
    );

    // Calculate 95% confidence intervals (±1.96 standard deviations)
    const confidenceMultiplier = 1.96;

    return {
      incoming: {
        lower: this.calculator.roundToPrecision(
          Math.max(0, forecastValues.incoming - (confidenceMultiplier * incomingStdDev))
        ),
        upper: this.calculator.roundToPrecision(
          forecastValues.incoming + (confidenceMultiplier * incomingStdDev)
        )
      },
      outgoing: {
        lower: this.calculator.roundToPrecision(
          Math.max(0, forecastValues.outgoing - (confidenceMultiplier * outgoingStdDev))
        ),
        upper: this.calculator.roundToPrecision(
          forecastValues.outgoing + (confidenceMultiplier * outgoingStdDev)
        )
      },
      netFlow: {
        lower: this.calculator.roundToPrecision(
          forecastValues.netFlow - (confidenceMultiplier * netFlowStdDev)
        ),
        upper: this.calculator.roundToPrecision(
          forecastValues.netFlow + (confidenceMultiplier * netFlowStdDev)
        )
      }
    };
  }

  /**
   * Generate forecast summary statistics
   * @param {Array} forecastData - Forecast data points
   * @param {Array} historicalData - Historical data for comparison
   * @returns {object} Forecast summary
   */
  generateForecastSummary(forecastData, historicalData) {
    const forecastTotals = {
      incoming: this.calculator.calculateSum(forecastData.map(d => d.incoming)),
      outgoing: this.calculator.calculateSum(forecastData.map(d => d.outgoing)),
      netFlow: this.calculator.calculateSum(forecastData.map(d => d.netFlow))
    };

    const forecastAverages = {
      incoming: this.calculator.calculateAverage(forecastData.map(d => d.incoming)),
      outgoing: this.calculator.calculateAverage(forecastData.map(d => d.outgoing)),
      netFlow: this.calculator.calculateAverage(forecastData.map(d => d.netFlow))
    };

    // Compare with recent historical averages (last 3 months)
    const recentHistorical = historicalData.slice(-3);
    const recentAverages = {
      incoming: this.calculator.calculateAverage(recentHistorical.map(d => d.incoming)),
      outgoing: this.calculator.calculateAverage(recentHistorical.map(d => d.outgoing)),
      netFlow: this.calculator.calculateAverage(recentHistorical.map(d => d.netFlow))
    };

    const changeFromRecent = {
      incoming: this.calculator.calculatePercentageChange(recentAverages.incoming, forecastAverages.incoming),
      outgoing: this.calculator.calculatePercentageChange(recentAverages.outgoing, forecastAverages.outgoing),
      netFlow: this.calculator.calculatePercentageChange(recentAverages.netFlow, forecastAverages.netFlow)
    };

    return {
      totals: forecastTotals,
      averages: forecastAverages,
      changeFromRecent,
      positiveMonths: forecastData.filter(d => d.netFlow > 0).length,
      negativeMonths: forecastData.filter(d => d.netFlow < 0).length
    };
  }

  /**
   * Generate insights from forecast data
   * @param {Array} forecastData - Forecast data points
   * @param {Array} historicalData - Historical data for context
   * @returns {Array} Array of forecast insights
   */
  generateForecastInsights(forecastData, historicalData) {
    const insights = [];
    const summary = this.generateForecastSummary(forecastData, historicalData);

    // Net flow insights
    if (summary.positiveMonths === forecastData.length) {
      insights.push('Forecast shows positive cash flow for all upcoming months');
    } else if (summary.negativeMonths === forecastData.length) {
      insights.push('Forecast indicates cash flow challenges ahead - consider budget adjustments');
    } else {
      insights.push(`Mixed forecast: ${summary.positiveMonths} positive, ${summary.negativeMonths} negative months`);
    }

    // Trend insights
    if (summary.changeFromRecent.netFlow > 10) {
      insights.push('Net cash flow expected to improve significantly');
    } else if (summary.changeFromRecent.netFlow < -10) {
      insights.push('Net cash flow expected to decline - monitor expenses closely');
    } else {
      insights.push('Cash flow expected to remain relatively stable');
    }

    // Income vs expense insights
    if (summary.changeFromRecent.incoming > 5) {
      insights.push('Income expected to increase in forecast period');
    } else if (summary.changeFromRecent.incoming < -5) {
      insights.push('Income expected to decrease - plan accordingly');
    }

    if (summary.changeFromRecent.outgoing > 5) {
      insights.push('Expenses expected to increase - review budget categories');
    } else if (summary.changeFromRecent.outgoing < -5) {
      insights.push('Expenses expected to decrease - good cost management');
    }

    // Seasonal insights
    const seasonalMonths = forecastData.filter(d => 
      Math.abs(d.seasonalFactor.incoming - 1) > 0.1 || 
      Math.abs(d.seasonalFactor.outgoing - 1) > 0.1
    );
    
    if (seasonalMonths.length > 0) {
      insights.push(`${seasonalMonths.length} months show seasonal patterns - plan for variations`);
    }

    return insights;
  }

  /**
   * Get empty summary structure
   * @returns {object} Empty summary structure
   */
  getEmptySummary() {
    return {
      totals: { incoming: 0, outgoing: 0, netFlow: 0 },
      averages: { incoming: 0, outgoing: 0, netFlow: 0 },
      monthBreakdown: { positive: 0, negative: 0, breakEven: 0, total: 0 },
      extremes: { best: null, worst: null },
      ratios: { savings: 0, expense: 0 },
      insights: ['No data available for analysis']
    };
  }
}

// Debug: Log that CashFlowEngine is loaded
console.log('✅ CashFlowEngine class loaded successfully');

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CashFlowEngine;
} else {
  // Make sure it's available globally
  if (typeof window !== 'undefined') {
    window.CashFlowEngine = CashFlowEngine;
  }
}