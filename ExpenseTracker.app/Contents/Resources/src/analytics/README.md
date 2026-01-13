# Financial Analytics Infrastructure

This directory contains the core analytics infrastructure for the Financial Insights Dashboard.

## Components

### AnalyticsEngine.js
The main analytics engine that coordinates data processing, caching, and calculations. It creates database views and indexes for optimal performance.

**Key Features:**
- Creates analytics database views (cash_flow_summary, subscription_analysis, etc.)
- Creates performance indexes for fast queries
- Coordinates between cache and calculation engines
- Provides high-level analytics query methods

### AnalyticsCache.js
In-memory caching system for frequently accessed calculations with TTL support.

**Key Features:**
- TTL-based cache expiration (default 5 minutes)
- Pattern-based cache invalidation
- Cache statistics and monitoring
- Automatic cleanup of expired entries

### CalculationEngine.js
Mathematical operations and statistical analysis engine for financial calculations.

**Key Features:**
- Financial calculations (cash flow, ratios, trends)
- Statistical analysis (averages, standard deviation, correlation)
- Anomaly detection using Z-score method
- Forecasting with linear regression
- Seasonal factor calculations

### DatabaseAnalyticsExtension.js
Extends the existing Database class with analytics-specific query methods.

**Key Features:**
- Cash flow analytics queries
- Subscription analysis with price change detection
- Category trend analysis
- Account performance metrics
- Monthly report comparisons
- Financial health metrics calculation

## Usage

The analytics infrastructure is automatically initialized when the Database class is instantiated:

```javascript
const Database = require('./database/database.js');

const db = new Database();
await db.initialize(); // This also initializes analytics

// Use analytics methods
const cashFlowData = await db.getCashFlowAnalytics({ period: '1year' });
const subscriptions = await db.getSubscriptionAnalytics();
const healthMetrics = await db.getFinancialHealthMetrics();
```

## Database Views Created

The analytics engine creates the following database views for performance:

1. **cash_flow_summary** - Monthly cash flow aggregations
2. **subscription_analysis** - Subscription account analysis with price tracking
3. **category_trends** - Category spending trends over time
4. **account_performance** - Account activity and performance metrics
5. **monthly_comparison** - Monthly report comparison data

## Performance Indexes

The following indexes are created for optimal query performance:

- `idx_expenses_report_date` - For report-based queries
- `idx_expenses_category_date` - For category trend analysis
- `idx_expenses_item_amount` - For subscription analysis
- `idx_accounts_flow_type` - For cash flow calculations
- `idx_monthly_reports_status_date` - For report filtering

## Cache Keys

Cache keys are automatically generated using the pattern:
`{queryType}_{parameter1}:{value1}|{parameter2}:{value2}`

Examples:
- `cashflow_period:1year`
- `subscriptions_category:Credit`
- `trends_period:6months|categories:Housing,Utility`

## Requirements Satisfied

This implementation satisfies the following requirements:

- **8.1**: Analytics processing with caching for frequently accessed calculations
- **8.5**: Efficient SQL queries with proper indexing to minimize database load