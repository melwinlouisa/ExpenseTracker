/**
 * Calculation Engine for mathematical operations and statistical analysis
 * Provides core calculation methods for financial analytics
 */
class CalculationEngine {
  constructor() {
    this.precision = 2; // Default decimal precision for financial calculations
  }

  /**
   * Calculate percentage change between two values
   * @param {number} oldValue - Original value
   * @param {number} newValue - New value
   * @returns {number} Percentage change
   */
  calculatePercentageChange(oldValue, newValue) {
    if (oldValue === 0) {
      return newValue === 0 ? 0 : 100;
    }
    return this.roundToPrecision(((newValue - oldValue) / Math.abs(oldValue)) * 100);
  }

  /**
   * Calculate net cash flow
   * @param {number} incoming - Incoming amount
   * @param {number} outgoing - Outgoing amount
   * @returns {number} Net cash flow (incoming - outgoing)
   */
  calculateNetCashFlow(incoming, outgoing) {
    return this.roundToPrecision(incoming - outgoing);
  }

  /**
   * Calculate average of an array of numbers
   * @param {number[]} values - Array of numbers
   * @returns {number} Average value
   */
  calculateAverage(values) {
    if (!values || values.length === 0) return 0;
    const sum = values.reduce((acc, val) => acc + (val || 0), 0);
    return this.roundToPrecision(sum / values.length);
  }

  /**
   * Calculate sum of an array of numbers
   * @param {number[]} values - Array of numbers
   * @returns {number} Sum of values
   */
  calculateSum(values) {
    if (!values || values.length === 0) return 0;
    return this.roundToPrecision(values.reduce((acc, val) => acc + (val || 0), 0));
  }

  /**
   * Calculate standard deviation
   * @param {number[]} values - Array of numbers
   * @returns {number} Standard deviation
   */
  calculateStandardDeviation(values) {
    if (!values || values.length === 0) return 0;
    
    const mean = this.calculateAverage(values);
    const squaredDifferences = values.map(value => Math.pow((value || 0) - mean, 2));
    const variance = this.calculateAverage(squaredDifferences);
    
    return this.roundToPrecision(Math.sqrt(variance));
  }

  /**
   * Calculate trend direction and strength
   * @param {number[]} values - Array of values over time
   * @returns {object} Trend analysis with direction and strength
   */
  calculateTrend(values) {
    if (!values || values.length < 2) {
      return { direction: 'stable', strength: 0, slope: 0 };
    }

    // Simple linear regression to calculate trend
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;

    const sumX = this.calculateSum(x);
    const sumY = this.calculateSum(y);
    const sumXY = this.calculateSum(x.map((xi, i) => xi * y[i]));
    const sumXX = this.calculateSum(x.map(xi => xi * xi));

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    
    let direction = 'stable';
    if (slope > 0.01) direction = 'increasing';
    else if (slope < -0.01) direction = 'decreasing';

    const strength = Math.abs(slope);

    return {
      direction,
      strength: this.roundToPrecision(strength),
      slope: this.roundToPrecision(slope)
    };
  }

  /**
   * Calculate debt-to-income ratio
   * @param {number} totalDebtPayments - Total monthly debt payments
   * @param {number} monthlyIncome - Monthly income
   * @returns {number} Debt-to-income ratio as percentage
   */
  calculateDebtToIncomeRatio(totalDebtPayments, monthlyIncome) {
    if (monthlyIncome === 0) return 0;
    return this.roundToPrecision((totalDebtPayments / monthlyIncome) * 100);
  }

  /**
   * Calculate credit utilization ratio
   * @param {number} currentBalance - Current credit card balance
   * @param {number} creditLimit - Credit limit
   * @returns {number} Credit utilization as percentage
   */
  calculateCreditUtilization(currentBalance, creditLimit) {
    if (creditLimit === 0) return 0;
    return this.roundToPrecision((currentBalance / creditLimit) * 100);
  }

  /**
   * Detect anomalies using Z-score method
   * @param {number[]} values - Array of values
   * @param {number} threshold - Z-score threshold (default: 2)
   * @returns {object[]} Array of anomalies with index and z-score
   */
  detectAnomalies(values, threshold = 2) {
    if (!values || values.length < 3) return [];

    const mean = this.calculateAverage(values);
    const stdDev = this.calculateStandardDeviation(values);
    
    if (stdDev === 0) return [];

    const anomalies = [];
    values.forEach((value, index) => {
      const zScore = Math.abs((value - mean) / stdDev);
      if (zScore > threshold) {
        anomalies.push({
          index,
          value,
          zScore: this.roundToPrecision(zScore),
          deviation: this.roundToPrecision(value - mean)
        });
      }
    });

    return anomalies;
  }

  /**
   * Calculate seasonal factors for forecasting
   * @param {object[]} monthlyData - Array of monthly data with month and value
   * @returns {object} Seasonal factors by month
   */
  calculateSeasonalFactors(monthlyData) {
    if (!monthlyData || monthlyData.length === 0) return {};

    // Group data by month
    const monthlyGroups = {};
    monthlyData.forEach(item => {
      // Parse month directly to avoid timezone issues
      const [year, monthStr] = item.month.split('-');
      const month = parseInt(monthStr, 10) - 1; // Convert to 0-based index
      if (!monthlyGroups[month]) monthlyGroups[month] = [];
      monthlyGroups[month].push(item.value || 0);
    });

    // Calculate average for each month
    const monthlyAverages = {};
    Object.keys(monthlyGroups).forEach(month => {
      monthlyAverages[month] = this.calculateAverage(monthlyGroups[month]);
    });

    // Calculate overall average
    const overallAverage = this.calculateAverage(Object.values(monthlyAverages));

    // Calculate seasonal factors (month average / overall average)
    const seasonalFactors = {};
    Object.keys(monthlyAverages).forEach(month => {
      seasonalFactors[month] = overallAverage === 0 ? 1 : 
        this.roundToPrecision(monthlyAverages[month] / overallAverage);
    });

    return seasonalFactors;
  }

  /**
   * Simple linear regression forecast
   * @param {number[]} values - Historical values
   * @param {number} periods - Number of periods to forecast
   * @returns {number[]} Forecasted values
   */
  forecastLinear(values, periods) {
    if (!values || values.length < 2 || periods <= 0) return [];

    const trend = this.calculateTrend(values);
    const lastValue = values[values.length - 1];
    
    const forecast = [];
    for (let i = 1; i <= periods; i++) {
      const forecastValue = lastValue + (trend.slope * i);
      forecast.push(this.roundToPrecision(Math.max(0, forecastValue))); // Ensure non-negative
    }

    return forecast;
  }

  /**
   * Calculate moving average
   * @param {number[]} values - Array of values
   * @param {number} window - Moving average window size
   * @returns {number[]} Moving averages
   */
  calculateMovingAverage(values, window) {
    if (!values || values.length < window) return [];

    const movingAverages = [];
    for (let i = window - 1; i < values.length; i++) {
      const windowValues = values.slice(i - window + 1, i + 1);
      movingAverages.push(this.calculateAverage(windowValues));
    }

    return movingAverages;
  }

  /**
   * Round number to specified precision
   * @param {number} value - Value to round
   * @param {number} precision - Decimal places (default: class precision)
   * @returns {number} Rounded value
   */
  roundToPrecision(value, precision = this.precision) {
    if (typeof value !== 'number' || isNaN(value)) return 0;
    return Math.round(value * Math.pow(10, precision)) / Math.pow(10, precision);
  }

  /**
   * Calculate compound annual growth rate (CAGR)
   * @param {number} beginningValue - Starting value
   * @param {number} endingValue - Ending value
   * @param {number} periods - Number of periods
   * @returns {number} CAGR as percentage
   */
  calculateCAGR(beginningValue, endingValue, periods) {
    if (beginningValue <= 0 || periods <= 0) return 0;
    
    const cagr = (Math.pow(endingValue / beginningValue, 1 / periods) - 1) * 100;
    return this.roundToPrecision(cagr);
  }

  /**
   * Calculate correlation coefficient between two datasets
   * @param {number[]} x - First dataset
   * @param {number[]} y - Second dataset
   * @returns {number} Correlation coefficient (-1 to 1)
   */
  calculateCorrelation(x, y) {
    if (!x || !y || x.length !== y.length || x.length === 0) return 0;

    const n = x.length;
    const sumX = this.calculateSum(x);
    const sumY = this.calculateSum(y);
    const sumXY = this.calculateSum(x.map((xi, i) => xi * y[i]));
    const sumXX = this.calculateSum(x.map(xi => xi * xi));
    const sumYY = this.calculateSum(y.map(yi => yi * yi));

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));

    if (denominator === 0) return 0;

    return this.roundToPrecision(numerator / denominator);
  }
}

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CalculationEngine;
} else {
  window.CalculationEngine = CalculationEngine;
}