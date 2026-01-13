/**
 * Database Analytics Extension
 * Extends the existing Database class with analytics-specific methods
 */
class DatabaseAnalyticsExtension {
  constructor(database) {
    this.database = database;
  }

  /**
   * Get cash flow data for analytics
   * @param {object} filters - Filter parameters
   * @returns {Promise<Array>} Cash flow data
   */
  async getCashFlowAnalytics(filters = {}) {
    const { period = '1year', startDate, endDate, accountTypes } = filters;
    
    let dateFilter = '';
    let accountFilter = '';
    const params = [];
    
    // Build date filter
    if (startDate && endDate) {
      dateFilter = 'AND strftime("%Y-%m", mr.created_at) BETWEEN ? AND ?';
      params.push(startDate, endDate);
    } else {
      switch (period) {
        case '3months':
          dateFilter = "AND mr.created_at >= date('now', '-3 months')";
          break;
        case '6months':
          dateFilter = "AND mr.created_at >= date('now', '-6 months')";
          break;
        case '1year':
          dateFilter = "AND mr.created_at >= date('now', '-1 year')";
          break;
        case '2years':
          dateFilter = "AND mr.created_at >= date('now', '-2 years')";
          break;
      }
    }
    
    // Build account type filter
    if (accountTypes && accountTypes.length > 0) {
      const placeholders = accountTypes.map(() => '?').join(',');
      accountFilter = `AND a.account_type IN (${placeholders})`;
      params.push(...accountTypes);
    }

    const sql = `
      SELECT 
        strftime('%Y-%m', mr.created_at) as month,
        SUM(CASE WHEN a.flow_type = 'incoming' THEN e.payment_amount ELSE 0 END) as incoming,
        SUM(CASE WHEN a.flow_type = 'outgoing' THEN e.payment_amount ELSE 0 END) as outgoing,
        SUM(CASE WHEN a.flow_type = 'incoming' THEN e.payment_amount 
                 ELSE -e.payment_amount END) as net_flow,
        COUNT(DISTINCT e.id) as transaction_count
      FROM expenses e
      JOIN accounts a ON e.item = a.name
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE mr.status = 'closed' ${dateFilter} ${accountFilter}
      GROUP BY month
      ORDER BY month ASC
    `;

    return await this.database.all(sql, params);
  }

  /**
   * Get subscription analytics data
   * @param {object} filters - Filter parameters
   * @returns {Promise<Array>} Subscription analytics data
   */
  async getSubscriptionAnalytics(filters = {}) {
    const { category, priceChangeThreshold = 5 } = filters;
    
    let categoryFilter = '';
    const params = [];
    
    if (category) {
      categoryFilter = 'AND a.category = ?';
      params.push(category);
    }

    const sql = `
      SELECT 
        a.name,
        a.category,
        a.payment_schedule,
        a.payment_frequency,
        a.account_type,
        AVG(e.payment_amount) as avg_payment,
        COUNT(DISTINCT e.report_id) as payment_count,
        MAX(e.payment_amount) as max_payment,
        MIN(e.payment_amount) as min_payment,
        MAX(e.payment_amount) - MIN(e.payment_amount) as price_variance,
        CASE 
          WHEN MAX(e.payment_amount) - MIN(e.payment_amount) > ? THEN 1 
          ELSE 0 
        END as has_price_change,
        SUM(e.payment_amount) as total_paid,
        strftime('%Y-%m', MIN(mr.created_at)) as first_payment_month,
        strftime('%Y-%m', MAX(mr.created_at)) as last_payment_month
      FROM accounts a
      JOIN expenses e ON a.name = e.item
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE a.payment_schedule IN ('monthly', 'quarterly', 'annually')
        AND mr.status = 'closed' ${categoryFilter}
      GROUP BY a.name
      ORDER BY avg_payment DESC
    `;

    params.unshift(priceChangeThreshold);
    return await this.database.all(sql, params);
  }

  /**
   * Get category trend analytics
   * @param {object} filters - Filter parameters
   * @returns {Promise<Array>} Category trend data
   */
  async getCategoryTrendAnalytics(filters = {}) {
    const { period = '1year', categories } = filters;
    
    let dateFilter = '';
    let categoryFilter = '';
    const params = [];
    
    // Build date filter
    switch (period) {
      case '3months':
        dateFilter = "AND mr.created_at >= date('now', '-3 months')";
        break;
      case '6months':
        dateFilter = "AND mr.created_at >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND mr.created_at >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND mr.created_at >= date('now', '-2 years')";
        break;
    }
    
    // Build category filter
    if (categories && categories.length > 0) {
      const placeholders = categories.map(() => '?').join(',');
      categoryFilter = `AND e.category IN (${placeholders})`;
      params.push(...categories);
    }

    const sql = `
      SELECT 
        e.category,
        strftime('%Y-%m', mr.created_at) as month,
        SUM(e.payment_amount) as total_amount,
        COUNT(*) as transaction_count,
        AVG(e.payment_amount) as avg_amount,
        MAX(e.payment_amount) as max_amount,
        MIN(e.payment_amount) as min_amount
      FROM expenses e
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE mr.status = 'closed' ${dateFilter} ${categoryFilter}
      GROUP BY e.category, month
      ORDER BY month ASC, e.category ASC
    `;

    return await this.database.all(sql, params);
  }

  /**
   * Get account performance analytics
   * @param {object} filters - Filter parameters
   * @returns {Promise<Array>} Account performance data
   */
  async getAccountPerformanceAnalytics(filters = {}) {
    const { accountType, flowType, period = '1year' } = filters;
    
    let typeFilter = '';
    let flowFilter = '';
    let dateFilter = '';
    const params = [];
    
    if (accountType) {
      typeFilter = 'AND a.account_type = ?';
      params.push(accountType);
    }
    
    if (flowType) {
      flowFilter = 'AND a.flow_type = ?';
      params.push(flowType);
    }
    
    // Build date filter for recent activity
    switch (period) {
      case '3months':
        dateFilter = "AND mr.created_at >= date('now', '-3 months')";
        break;
      case '6months':
        dateFilter = "AND mr.created_at >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND mr.created_at >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND mr.created_at >= date('now', '-2 years')";
        break;
    }

    const sql = `
      SELECT 
        a.name,
        a.account_type,
        a.account_subtype,
        a.flow_type,
        a.category,
        a.autopay_enabled,
        COUNT(e.id) as transaction_count,
        SUM(e.payment_amount) as total_amount,
        AVG(e.payment_amount) as avg_amount,
        MAX(e.payment_amount) as max_amount,
        MIN(e.payment_amount) as min_amount,
        COUNT(CASE WHEN e.paid = 1 THEN 1 END) as paid_count,
        COUNT(CASE WHEN e.paid = 0 THEN 1 END) as unpaid_count,
        strftime('%Y-%m', MIN(mr.created_at)) as first_activity,
        strftime('%Y-%m', MAX(mr.created_at)) as last_activity
      FROM accounts a
      LEFT JOIN expenses e ON a.name = e.item
      LEFT JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE a.is_archived = 0 ${typeFilter} ${flowFilter} ${dateFilter}
      GROUP BY a.name
      ORDER BY transaction_count DESC, total_amount DESC
    `;

    return await this.database.all(sql, params);
  }

  /**
   * Get monthly report comparison data
   * @param {number} reportId1 - First report ID
   * @param {number} reportId2 - Second report ID
   * @returns {Promise<object>} Comparison data
   */
  async getMonthlyReportComparison(reportId1, reportId2) {
    // Get report details
    const report1 = await this.database.getMonthlyReport(reportId1);
    const report2 = await this.database.getMonthlyReport(reportId2);
    
    if (!report1 || !report2) {
      throw new Error('One or both reports not found');
    }

    // Get category breakdown for both reports
    const sql = `
      SELECT 
        e.category,
        SUM(e.payment_amount) as total_amount,
        COUNT(*) as transaction_count,
        AVG(e.payment_amount) as avg_amount
      FROM expenses e
      WHERE e.report_id = ?
      GROUP BY e.category
      ORDER BY e.category
    `;

    const [categories1, categories2] = await Promise.all([
      this.database.all(sql, [reportId1]),
      this.database.all(sql, [reportId2])
    ]);

    // Create comparison structure
    const categoryComparison = {};
    const allCategories = new Set([
      ...categories1.map(c => c.category),
      ...categories2.map(c => c.category)
    ]);

    allCategories.forEach(category => {
      const cat1 = categories1.find(c => c.category === category) || 
        { total_amount: 0, transaction_count: 0, avg_amount: 0 };
      const cat2 = categories2.find(c => c.category === category) || 
        { total_amount: 0, transaction_count: 0, avg_amount: 0 };

      const amountChange = cat2.total_amount - cat1.total_amount;
      const percentChange = cat1.total_amount === 0 ? 
        (cat2.total_amount === 0 ? 0 : 100) :
        ((amountChange / cat1.total_amount) * 100);

      categoryComparison[category] = {
        report1: cat1,
        report2: cat2,
        amountChange,
        percentChange: Math.round(percentChange * 100) / 100,
        transactionChange: cat2.transaction_count - cat1.transaction_count
      };
    });

    return {
      report1,
      report2,
      categoryComparison,
      totalChange: {
        amount: report2.total_amount - report1.total_amount,
        percent: report1.total_amount === 0 ? 
          (report2.total_amount === 0 ? 0 : 100) :
          ((report2.total_amount - report1.total_amount) / report1.total_amount) * 100,
        expenseCount: report2.expense_count - report1.expense_count
      }
    };
  }

  /**
   * Get financial health metrics
   * @param {object} filters - Filter parameters
   * @returns {Promise<object>} Financial health data
   */
  async getFinancialHealthMetrics(filters = {}) {
    const { period = '1year' } = filters;
    
    let dateFilter = '';
    switch (period) {
      case '3months':
        dateFilter = "AND mr.created_at >= date('now', '-3 months')";
        break;
      case '6months':
        dateFilter = "AND mr.created_at >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND mr.created_at >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND mr.created_at >= date('now', '-2 years')";
        break;
    }

    // Get debt payments (loans and credit cards)
    const debtSql = `
      SELECT 
        SUM(CASE WHEN a.account_type IN ('loan', 'credit') THEN e.payment_amount ELSE 0 END) as total_debt_payments,
        SUM(CASE WHEN a.account_type = 'credit' AND e.current_balance IS NOT NULL 
                 THEN e.current_balance ELSE 0 END) as total_credit_balance,
        SUM(CASE WHEN a.account_type = 'credit' AND a.credit_limit IS NOT NULL 
                 THEN a.credit_limit ELSE 0 END) as total_credit_limit
      FROM expenses e
      JOIN accounts a ON e.item = a.name
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE mr.status = 'closed' ${dateFilter}
    `;

    // Get income (incoming flow accounts)
    const incomeSql = `
      SELECT 
        SUM(e.payment_amount) as total_income
      FROM expenses e
      JOIN accounts a ON e.item = a.name
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE a.flow_type = 'incoming' 
        AND mr.status = 'closed' ${dateFilter}
    `;

    // Get savings accounts balance
    const savingsSql = `
      SELECT 
        SUM(CASE WHEN a.account_type = 'banking' AND a.account_subtype = 'savings' 
                 THEN COALESCE(e.current_balance, 0) ELSE 0 END) as total_savings
      FROM expenses e
      JOIN accounts a ON e.item = a.name
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE mr.status = 'closed' ${dateFilter}
      ORDER BY mr.created_at DESC
      LIMIT 1
    `;

    const [debtData, incomeData, savingsData] = await Promise.all([
      this.database.get(debtSql),
      this.database.get(incomeSql),
      this.database.get(savingsSql)
    ]);

    // Calculate metrics
    const totalDebtPayments = debtData?.total_debt_payments || 0;
    const totalIncome = incomeData?.total_income || 0;
    const totalSavings = savingsData?.total_savings || 0;
    const totalCreditBalance = debtData?.total_credit_balance || 0;
    const totalCreditLimit = debtData?.total_credit_limit || 0;

    const debtToIncomeRatio = totalIncome === 0 ? 0 : (totalDebtPayments / totalIncome) * 100;
    const creditUtilization = totalCreditLimit === 0 ? 0 : (totalCreditBalance / totalCreditLimit) * 100;
    const monthlyExpenseAvg = totalIncome === 0 ? 0 : totalDebtPayments; // Simplified for now
    const emergencyFundMonths = monthlyExpenseAvg === 0 ? 0 : totalSavings / monthlyExpenseAvg;

    return {
      debtToIncomeRatio: Math.round(debtToIncomeRatio * 100) / 100,
      creditUtilization: Math.round(creditUtilization * 100) / 100,
      emergencyFundMonths: Math.round(emergencyFundMonths * 100) / 100,
      totalDebtPayments,
      totalIncome,
      totalSavings,
      totalCreditBalance,
      totalCreditLimit,
      healthScore: this.calculateHealthScore(debtToIncomeRatio, creditUtilization, emergencyFundMonths)
    };
  }

  /**
   * Calculate a simple financial health score
   * @param {number} debtToIncomeRatio - Debt to income ratio
   * @param {number} creditUtilization - Credit utilization percentage
   * @param {number} emergencyFundMonths - Emergency fund in months
   * @returns {number} Health score (0-100)
   */
  calculateHealthScore(debtToIncomeRatio, creditUtilization, emergencyFundMonths) {
    let score = 100;
    
    // Debt-to-income penalty (ideal < 36%)
    if (debtToIncomeRatio > 36) {
      score -= Math.min(30, (debtToIncomeRatio - 36) * 2);
    }
    
    // Credit utilization penalty (ideal < 30%)
    if (creditUtilization > 30) {
      score -= Math.min(25, (creditUtilization - 30) * 1.5);
    }
    
    // Emergency fund bonus/penalty (ideal 3-6 months)
    if (emergencyFundMonths < 3) {
      score -= Math.min(25, (3 - emergencyFundMonths) * 8);
    } else if (emergencyFundMonths >= 6) {
      score += Math.min(10, (emergencyFundMonths - 6) * 2);
    }
    
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Get predictive analytics data for forecasting
   * @param {object} filters - Filter parameters
   * @returns {Promise<object>} Predictive analytics data
   */
  async getPredictiveAnalyticsData(filters = {}) {
    const { category, accountType, months = 12 } = filters;
    
    let categoryFilter = '';
    let accountFilter = '';
    const params = [];
    
    if (category) {
      categoryFilter = 'AND e.category = ?';
      params.push(category);
    }
    
    if (accountType) {
      accountFilter = 'AND a.account_type = ?';
      params.push(accountType);
    }

    // Get historical monthly data for forecasting
    const sql = `
      SELECT 
        strftime('%Y-%m', mr.created_at) as month,
        SUM(e.payment_amount) as total_amount,
        COUNT(*) as transaction_count,
        AVG(e.payment_amount) as avg_amount
      FROM expenses e
      JOIN accounts a ON e.item = a.name
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE mr.status = 'closed' 
        AND mr.created_at >= date('now', '-${months} months') 
        ${categoryFilter} ${accountFilter}
      GROUP BY month
      ORDER BY month ASC
    `;

    const historicalData = await this.database.all(sql, params);
    
    // Get anomaly detection data (transactions significantly above/below average)
    const anomalySql = `
      SELECT 
        e.id,
        e.item,
        e.category,
        e.payment_amount,
        strftime('%Y-%m', mr.created_at) as month,
        (
          SELECT AVG(e2.payment_amount) 
          FROM expenses e2 
          JOIN monthly_reports mr2 ON e2.report_id = mr2.id
          WHERE e2.category = e.category 
            AND mr2.status = 'closed'
            AND mr2.created_at >= date('now', '-6 months')
        ) as category_avg
      FROM expenses e
      JOIN accounts a ON e.item = a.name
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE mr.status = 'closed' 
        AND mr.created_at >= date('now', '-3 months')
        ${categoryFilter} ${accountFilter}
      HAVING ABS(e.payment_amount - category_avg) > (category_avg * 0.5)
      ORDER BY ABS(e.payment_amount - category_avg) DESC
      LIMIT 20
    `;

    const anomalies = await this.database.all(anomalySql, params);

    return {
      historicalData,
      anomalies
    };
  }

  /**
   * Get account balance history for trend analysis
   * @param {string} accountName - Account name
   * @param {string} period - Time period
   * @returns {Promise<Array>} Balance history data
   */
  async getAccountBalanceHistory(accountName, period = '1year') {
    let dateFilter = '';
    switch (period) {
      case '3months':
        dateFilter = "AND mr.created_at >= date('now', '-3 months')";
        break;
      case '6months':
        dateFilter = "AND mr.created_at >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND mr.created_at >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND mr.created_at >= date('now', '-2 years')";
        break;
    }

    const sql = `
      SELECT 
        strftime('%Y-%m', mr.created_at) as month,
        e.current_balance,
        e.statement_balance,
        e.payment_amount,
        mr.report_month,
        mr.report_year
      FROM expenses e
      JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE e.item = ? 
        AND mr.status = 'closed' ${dateFilter}
      ORDER BY mr.created_at ASC
    `;

    return await this.database.all(sql, [accountName]);
  }
}

module.exports = DatabaseAnalyticsExtension;