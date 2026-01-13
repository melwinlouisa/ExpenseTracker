/**
 * Core Analytics Engine that provides the foundation for all financial analytics
 * Handles data processing, caching, and calculation coordination
 */
class AnalyticsEngine {
  constructor(database) {
    this.database = database;
    
    // Check if required classes are available
    if (typeof AnalyticsCache === 'undefined') {
      throw new Error('AnalyticsCache is not defined. Make sure AnalyticsCache.js is loaded before AnalyticsEngine.js');
    }
    if (typeof CalculationEngine === 'undefined') {
      throw new Error('CalculationEngine is not defined. Make sure CalculationEngine.js is loaded before AnalyticsEngine.js');
    }
    
    this.cache = new AnalyticsCache();
    this.calculator = new CalculationEngine();
  }

  /**
   * Initialize analytics infrastructure
   * Creates database views, indexes, and sets up caching
   */
  async initialize() {
    try {
      await this.createAnalyticsViews();
      await this.createPerformanceIndexes();
      console.log('Analytics engine initialized successfully');
    } catch (error) {
      console.error('Failed to initialize analytics engine:', error);
      throw error;
    }
  }

  /**
   * Create database views for analytics performance
   */
  async createAnalyticsViews() {
    const views = [
      // Cash flow summary view
      `CREATE VIEW IF NOT EXISTS cash_flow_summary AS
       SELECT 
         strftime('%Y-%m', mr.created_at) as month,
         SUM(CASE WHEN a.flow_type = 'incoming' THEN e.payment_amount ELSE 0 END) as incoming,
         SUM(CASE WHEN a.flow_type = 'outgoing' THEN e.payment_amount ELSE 0 END) as outgoing,
         SUM(CASE WHEN a.flow_type = 'incoming' THEN e.payment_amount 
                  ELSE -e.payment_amount END) as net_flow
       FROM expenses e
       JOIN accounts a ON e.item = a.name
       JOIN monthly_reports mr ON e.report_id = mr.id
       WHERE mr.status = 'closed'
       GROUP BY month
       ORDER BY month`,

      // Subscription analysis view
      `CREATE VIEW IF NOT EXISTS subscription_analysis AS
       SELECT 
         a.name,
         a.category,
         a.payment_schedule,
         a.payment_frequency,
         AVG(e.payment_amount) as avg_payment,
         COUNT(DISTINCT e.report_id) as payment_count,
         MAX(e.payment_amount) - MIN(e.payment_amount) as price_variance,
         MAX(e.payment_amount) as max_payment,
         MIN(e.payment_amount) as min_payment
       FROM accounts a
       JOIN expenses e ON a.name = e.item
       WHERE a.payment_schedule IN ('monthly', 'quarterly', 'annually')
       GROUP BY a.name`,

      // Category trends view
      `CREATE VIEW IF NOT EXISTS category_trends AS
       SELECT 
         e.category,
         strftime('%Y-%m', mr.created_at) as month,
         SUM(e.payment_amount) as total_amount,
         COUNT(*) as transaction_count,
         AVG(e.payment_amount) as avg_amount
       FROM expenses e
       JOIN monthly_reports mr ON e.report_id = mr.id
       WHERE mr.status = 'closed'
       GROUP BY e.category, month
       ORDER BY month, e.category`,

      // Account performance view
      `CREATE VIEW IF NOT EXISTS account_performance AS
       SELECT 
         a.name,
         a.account_type,
         a.flow_type,
         COUNT(e.id) as transaction_count,
         SUM(e.payment_amount) as total_amount,
         AVG(e.payment_amount) as avg_amount,
         MAX(e.payment_amount) as max_amount,
         MIN(e.payment_amount) as min_amount
       FROM accounts a
       LEFT JOIN expenses e ON a.name = e.item
       GROUP BY a.name
       ORDER BY transaction_count DESC`,

      // Monthly report comparison view
      `CREATE VIEW IF NOT EXISTS monthly_comparison AS
       SELECT 
         mr.id as report_id,
         mr.report_month,
         mr.report_year,
         mr.total_amount,
         mr.expense_count,
         e.category,
         SUM(e.payment_amount) as category_total,
         COUNT(e.id) as category_count
       FROM monthly_reports mr
       LEFT JOIN expenses e ON mr.id = e.report_id
       WHERE mr.status = 'closed'
       GROUP BY mr.id, e.category
       ORDER BY mr.report_year DESC, mr.report_month DESC`
    ];

    for (const view of views) {
      await this.database.run(view);
    }
  }

  /**
   * Create performance indexes for analytics queries
   */
  async createPerformanceIndexes() {
    const indexes = [
      // Indexes for analytics performance
      'CREATE INDEX IF NOT EXISTS idx_expenses_report_date ON expenses(report_id, due_date)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_category_date ON expenses(category, due_date)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_item_amount ON expenses(item, payment_amount)',
      'CREATE INDEX IF NOT EXISTS idx_accounts_flow_type ON accounts(flow_type, payment_schedule)',
      'CREATE INDEX IF NOT EXISTS idx_accounts_type_category ON accounts(account_type, category)',
      'CREATE INDEX IF NOT EXISTS idx_monthly_reports_status_date ON monthly_reports(status, created_at)',
      'CREATE INDEX IF NOT EXISTS idx_monthly_reports_year_month ON monthly_reports(report_year, report_month)',
      'CREATE INDEX IF NOT EXISTS idx_account_transactions_date ON account_transactions(account_id, transaction_date)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON expenses(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_paid_date ON expenses(paid, due_date)'
    ];

    for (const index of indexes) {
      await this.database.run(index);
    }
  }

  /**
   * Process analytics data with caching and error handling
   */
  async processAnalyticsData(queryType, params, cacheKey) {
    try {
      // Check cache first
      let data = await this.cache.get(cacheKey);
      
      if (!data) {
        // Execute query and cache result
        data = await this.executeAnalyticsQuery(queryType, params);
        if (data) {
          await this.cache.set(cacheKey, data, 300); // 5-minute cache
        }
      }
      
      return data || [];
    } catch (error) {
      console.error(`Analytics processing error for ${queryType}:`, error);
      // Return fallback data structure
      return this.getFallbackData(queryType);
    }
  }

  /**
   * Get fallback data structure for error cases
   */
  getFallbackData(queryType) {
    switch (queryType) {
      case 'cash_flow':
        return [];
      case 'subscriptions':
        return [];
      case 'category_trends':
        return [];
      case 'account_performance':
        return [];
      case 'monthly_comparison':
        return [];
      default:
        return [];
    }
  }

  /**
   * Execute analytics queries based on type with error handling
   */
  async executeAnalyticsQuery(queryType, params) {
    try {
      switch (queryType) {
        case 'cash_flow':
          return await this.getCashFlowData(params);
        case 'subscriptions':
          return await this.getSubscriptionData(params);
        case 'category_trends':
          return await this.getCategoryTrends(params);
        case 'account_performance':
          return await this.getAccountPerformance(params);
        case 'monthly_comparison':
          return await this.getMonthlyComparison(params);
        default:
          throw new Error(`Unknown query type: ${queryType}`);
      }
    } catch (error) {
      console.error(`Query execution error for ${queryType}:`, error);
      throw error;
    }
  }

  /**
   * Get cash flow data from analytics view
   */
  async getCashFlowData(params = {}) {
    const { period = '1year', startDate, endDate } = params;
    
    let dateFilter = '';
    const queryParams = [];
    
    if (startDate && endDate) {
      dateFilter = 'AND month BETWEEN ? AND ?';
      queryParams.push(startDate, endDate);
    } else {
      switch (period) {
        case '3months':
          dateFilter = "AND month >= date('now', '-3 months')";
          break;
        case '6months':
          dateFilter = "AND month >= date('now', '-6 months')";
          break;
        case '1year':
          dateFilter = "AND month >= date('now', '-1 year')";
          break;
        case '2years':
          dateFilter = "AND month >= date('now', '-2 years')";
          break;
      }
    }

    const sql = `
      SELECT * FROM cash_flow_summary 
      WHERE 1=1 ${dateFilter}
      ORDER BY month ASC
    `;

    return await this.database.all(sql, queryParams);
  }

  /**
   * Get subscription analysis data
   */
  async getSubscriptionData(params = {}) {
    const { category, minAmount, maxAmount } = params;
    
    let filters = [];
    const queryParams = [];
    
    if (category) {
      filters.push('category = ?');
      queryParams.push(category);
    }
    
    if (minAmount !== undefined) {
      filters.push('avg_payment >= ?');
      queryParams.push(minAmount);
    }
    
    if (maxAmount !== undefined) {
      filters.push('avg_payment <= ?');
      queryParams.push(maxAmount);
    }
    
    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    
    const sql = `
      SELECT * FROM subscription_analysis 
      ${whereClause}
      ORDER BY avg_payment DESC
    `;

    return await this.database.all(sql, queryParams);
  }

  /**
   * Get category trends data
   */
  async getCategoryTrends(params = {}) {
    const { period = '1year', categories } = params;
    
    let dateFilter = '';
    let categoryFilter = '';
    const queryParams = [];
    
    switch (period) {
      case '3months':
        dateFilter = "AND month >= date('now', '-3 months')";
        break;
      case '6months':
        dateFilter = "AND month >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND month >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND month >= date('now', '-2 years')";
        break;
    }
    
    if (categories && categories.length > 0) {
      const placeholders = categories.map(() => '?').join(',');
      categoryFilter = `AND category IN (${placeholders})`;
      queryParams.push(...categories);
    }

    const sql = `
      SELECT * FROM category_trends 
      WHERE 1=1 ${dateFilter} ${categoryFilter}
      ORDER BY month ASC, category ASC
    `;

    return await this.database.all(sql, queryParams);
  }

  /**
   * Get account performance data
   */
  async getAccountPerformance(params = {}) {
    const { accountType, flowType, minTransactions } = params;
    
    let filters = [];
    const queryParams = [];
    
    if (accountType) {
      filters.push('account_type = ?');
      queryParams.push(accountType);
    }
    
    if (flowType) {
      filters.push('flow_type = ?');
      queryParams.push(flowType);
    }
    
    if (minTransactions !== undefined) {
      filters.push('transaction_count >= ?');
      queryParams.push(minTransactions);
    }
    
    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    
    const sql = `
      SELECT * FROM account_performance 
      ${whereClause}
      ORDER BY transaction_count DESC, total_amount DESC
    `;

    return await this.database.all(sql, queryParams);
  }

  /**
   * Get monthly comparison data
   */
  async getMonthlyComparison(params = {}) {
    const { reportId1, reportId2, category } = params;
    
    let filters = [];
    const queryParams = [];
    
    if (reportId1 && reportId2) {
      filters.push('report_id IN (?, ?)');
      queryParams.push(reportId1, reportId2);
    }
    
    if (category) {
      filters.push('category = ?');
      queryParams.push(category);
    }
    
    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    
    const sql = `
      SELECT * FROM monthly_comparison 
      ${whereClause}
      ORDER BY report_year DESC, report_month DESC, category ASC
    `;

    return await this.database.all(sql, queryParams);
  }

  /**
   * Clear analytics cache
   */
  async clearCache(pattern = null) {
    await this.cache.clear(pattern);
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return this.cache.getStats();
  }
}

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AnalyticsEngine;
} else {
  window.AnalyticsEngine = AnalyticsEngine;
}