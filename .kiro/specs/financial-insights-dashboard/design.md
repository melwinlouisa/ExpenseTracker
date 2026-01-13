# Design Document: Financial Insights Dashboard

## Overview

The Financial Insights Dashboard is a comprehensive analytics system that transforms the existing expense tracker into an intelligent financial management platform. Building on the current Chart.js infrastructure and SQLite database, this system provides advanced analytics through six specialized dashboard modules: Cash Flow Analysis, Subscription Intelligence, Monthly Report Comparisons, Category & Account Intelligence, Financial Health Metrics, and Predictive Analytics.

The design leverages the existing database schema (expenses, accounts, monthly_reports, account_transactions) and extends the current analytics framework with new data processing engines, interactive visualizations, and predictive algorithms. The system maintains the current Electron-based architecture while adding sophisticated financial intelligence capabilities.

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[Analytics Dashboard UI]
        Charts[Chart.js Visualizations]
        Filters[Interactive Filters]
    end
    
    subgraph "Analytics Engine"
        CFE[Cash Flow Engine]
        SIE[Subscription Intelligence Engine]
        CMP[Comparison Engine]
        CAI[Category & Account Intelligence]
        FHM[Financial Health Metrics]
        PAE[Predictive Analytics Engine]
    end
    
    subgraph "Data Processing Layer"
        DP[Data Processor]
        Cache[Analytics Cache]
        Calc[Calculation Engine]
    end
    
    subgraph "Database Layer"
        DB[(SQLite Database)]
        Views[Analytics Views]
        Indexes[Performance Indexes]
    end
    
    UI --> Charts
    UI --> Filters
    Charts --> CFE
    Charts --> SIE
    Charts --> CMP
    Charts --> CAI
    Charts --> FHM
    Charts --> PAE
    
    CFE --> DP
    SIE --> DP
    CMP --> DP
    CAI --> DP
    FHM --> DP
    PAE --> DP
    
    DP --> Cache
    DP --> Calc
    Cache --> DB
    Calc --> DB
    DB --> Views
    DB --> Indexes
```

### Component Architecture

The system extends the existing ExpenseTracker class with new analytics modules:

```javascript
class FinancialInsightsDashboard {
    constructor(expenseTracker) {
        this.expenseTracker = expenseTracker;
        this.analyticsEngine = new AnalyticsEngine();
        this.dashboardManager = new DashboardManager();
        this.dataProcessor = new DataProcessor();
        this.chartManager = new ChartManager();
    }
}
```

## Components and Interfaces

### 1. Analytics Engine Components

#### Cash Flow Engine
- **Purpose**: Processes incoming vs outgoing cash flow analysis
- **Data Sources**: Monthly reports, account transactions, account balances
- **Key Methods**:
  - `calculateCashFlowTrends(period)`: Analyzes cash flow over time
  - `generateCashFlowForecast(months)`: Predicts future cash flow
  - `identifySeasonalPatterns()`: Detects seasonal spending patterns

#### Subscription Intelligence Engine
- **Purpose**: Analyzes recurring expenses and subscription patterns
- **Data Sources**: Accounts with recurring schedules, payment history
- **Key Methods**:
  - `identifySubscriptions()`: Finds recurring payment accounts
  - `detectPriceChanges()`: Compares payment amounts across reports
  - `calculateSubscriptionROI()`: Analyzes cost vs usage patterns
  - `optimizeSubscriptions()`: Suggests cost-saving opportunities

#### Comparison Engine
- **Purpose**: Enables side-by-side analysis of monthly reports
- **Data Sources**: Monthly reports, expense categories
- **Key Methods**:
  - `compareReports(reportId1, reportId2)`: Side-by-side comparison
  - `analyzeYearOverYear(month, years)`: Annual trend analysis
  - `identifySeasonalSpending()`: Seasonal pattern detection
  - `calculateVariances()`: Budget vs actual analysis

### 2. Dashboard Manager

#### Tab Management System
```javascript
class DashboardManager {
    constructor() {
        this.activeDashboard = 'cash-flow';
        this.dashboards = new Map();
        this.filterState = new FilterState();
    }
    
    switchDashboard(dashboardId) {
        // Handle dashboard switching with state preservation
    }
    
    applyFilters(filters) {
        // Apply filters across all dashboard components
    }
}
```

#### Filter System
- **Time Period Filters**: 3 months, 6 months, 1 year, 2 years, custom range
- **Category Filters**: Multi-select category filtering
- **Account Type Filters**: Banking, credit, loans, investments, etc.
- **Flow Type Filters**: Incoming, outgoing, both
- **Status Filters**: Active, archived, autopay enabled

### 3. Chart Manager

#### Chart Types and Configurations
```javascript
class ChartManager {
    createCashFlowChart(data, options) {
        return new Chart(ctx, {
            type: 'line',
            data: {
                datasets: [
                    { label: 'Incoming', data: data.incoming, borderColor: '#10B981' },
                    { label: 'Outgoing', data: data.outgoing, borderColor: '#EF4444' },
                    { label: 'Net Flow', data: data.netFlow, borderColor: '#3B82F6' }
                ]
            },
            options: {
                responsive: true,
                interaction: { intersect: false },
                plugins: {
                    tooltip: { mode: 'index' },
                    legend: { position: 'top' }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { callback: value => `$${value.toFixed(0)}` }
                    }
                }
            }
        });
    }
}
```

#### Supported Chart Types
- **Line Charts**: Cash flow trends, balance history, subscription costs over time
- **Bar Charts**: Category comparisons, monthly spending, account activity
- **Doughnut Charts**: Category breakdowns, account type distribution
- **Stacked Bar Charts**: Income vs expense breakdown by category
- **Area Charts**: Cumulative cash flow, savings growth
- **Scatter Charts**: Correlation analysis between categories
- **Heatmaps**: Seasonal spending patterns, day-of-month payment analysis

### 4. Data Processing Layer

#### Data Processor
```javascript
class DataProcessor {
    constructor(database) {
        this.database = database;
        this.cache = new AnalyticsCache();
        this.calculator = new CalculationEngine();
    }
    
    async processCashFlowData(period, filters) {
        const cacheKey = `cashflow_${period}_${JSON.stringify(filters)}`;
        let data = await this.cache.get(cacheKey);
        
        if (!data) {
            data = await this.calculateCashFlowMetrics(period, filters);
            await this.cache.set(cacheKey, data, 300); // 5-minute cache
        }
        
        return data;
    }
}
```

#### Analytics Cache System
- **Memory Cache**: In-memory caching for frequently accessed calculations
- **Cache Invalidation**: Automatic invalidation when underlying data changes
- **Cache Keys**: Structured keys based on filters and time periods
- **TTL Management**: Time-based expiration for different data types

## Data Models

### Analytics Data Structures

#### Cash Flow Data Model
```javascript
class CashFlowData {
    constructor() {
        this.period = '';
        this.timePoints = []; // Array of time points (months/quarters)
        this.incoming = []; // Incoming amounts per time point
        this.outgoing = []; // Outgoing amounts per time point
        this.netFlow = []; // Net flow per time point
        this.forecast = []; // Predicted future values
        this.seasonalFactors = {}; // Seasonal adjustment factors
    }
}
```

#### Subscription Analysis Model
```javascript
class SubscriptionData {
    constructor() {
        this.subscriptions = []; // Array of subscription accounts
        this.totalMonthlyCost = 0;
        this.yearOverYearGrowth = 0;
        this.priceChanges = []; // Detected price increases
        this.optimizationOpportunities = []; // Cost-saving suggestions
        this.categoryBreakdown = {}; // Subscriptions by category
    }
}
```

#### Report Comparison Model
```javascript
class ReportComparison {
    constructor() {
        this.report1 = {};
        this.report2 = {};
        this.categoryChanges = []; // Changes by category
        this.significantChanges = []; // Changes above threshold
        this.seasonalIndicators = {}; // Seasonal pattern data
        this.variance = {}; // Percentage changes
    }
}
```

### Database Extensions

#### New Analytics Views
```sql
-- Cash flow summary view
CREATE VIEW cash_flow_summary AS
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
ORDER BY month;

-- Subscription tracking view
CREATE VIEW subscription_analysis AS
SELECT 
    a.name,
    a.category,
    a.payment_schedule,
    a.payment_frequency,
    AVG(e.payment_amount) as avg_payment,
    COUNT(DISTINCT e.report_id) as payment_count,
    MAX(e.payment_amount) - MIN(e.payment_amount) as price_variance
FROM accounts a
JOIN expenses e ON a.name = e.item
WHERE a.payment_schedule IN ('monthly', 'quarterly', 'annually')
GROUP BY a.name;
```

#### Performance Indexes
```sql
-- Indexes for analytics performance
CREATE INDEX idx_expenses_report_date ON expenses(report_id, due_date);
CREATE INDEX idx_expenses_category_date ON expenses(category, due_date);
CREATE INDEX idx_accounts_flow_type ON accounts(flow_type, payment_schedule);
CREATE INDEX idx_monthly_reports_status_date ON monthly_reports(status, created_at);
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

<function_calls>
<invoke name="prework">
<parameter name="featureName">financial-insights-dashboard

### Property Reflection

After analyzing all acceptance criteria, I identified several areas where properties can be consolidated to eliminate redundancy:

**Consolidation Areas:**
1. **Mathematical Calculations**: Properties 1.2, 1.4, 2.3, 3.2, 5.1, 5.3 all involve mathematical correctness - these can be grouped into comprehensive calculation properties
2. **Data Processing**: Properties 1.1, 2.1, 4.1, 4.2 all involve data processing and filtering - these can be combined into data processing properties
3. **Trend Analysis**: Properties 3.3, 3.4, 4.1, 5.5 all involve trend calculations - these can be unified into trend analysis properties
4. **UI Functionality**: Properties 7.2, 7.3, 7.4 all involve UI interactions - these can be combined into comprehensive UI properties

**Retained Properties**: After consolidation, the following unique properties provide comprehensive validation coverage:

### Core Correctness Properties

**Property 1: Cash Flow Calculation Accuracy**
*For any* set of incoming and outgoing transactions, the net cash flow calculation should always equal the sum of incoming amounts minus the sum of outgoing amounts
**Validates: Requirements 1.2, 1.4**

**Property 2: Time Period Data Filtering**
*For any* selected time period (3 months, 6 months, 1 year, 2 years), the system should return data that falls exactly within the specified date range
**Validates: Requirements 1.5, 7.3**

**Property 3: Subscription Detection Accuracy**
*For any* account with payment_schedule values of 'monthly', 'quarterly', or 'annually', the subscription analysis should include that account in the results
**Validates: Requirements 2.1, 2.5**

**Property 4: Price Change Detection**
*For any* subscription account, when payment amounts increase between consecutive monthly reports, the system should correctly identify and quantify the price increase
**Validates: Requirements 2.2**

**Property 5: Report Comparison Mathematical Accuracy**
*For any* two monthly reports, the percentage change calculations for each category should equal ((new_amount - old_amount) / old_amount) * 100
**Validates: Requirements 3.2**

**Property 6: Seasonal Pattern Consistency**
*For any* month that appears in multiple years of data, the seasonal analysis should consistently identify the same month as high/low spending if the pattern exists across all years
**Validates: Requirements 3.4**

**Property 7: Category Trend Direction Accuracy**
*For any* expense category with data across multiple time periods, the trend direction (growing/shrinking) should correctly reflect whether the latest period amount is higher or lower than the earliest period amount
**Validates: Requirements 4.1**

**Property 8: Account Ranking Correctness**
*For any* set of accounts, the performance ranking should order accounts correctly by their calculated activity metrics (transaction count, balance changes)
**Validates: Requirements 4.2**

**Property 9: Financial Ratio Calculations**
*For any* set of loan payments and income amounts, the debt-to-income ratio should equal total loan payments divided by total income, and credit utilization should equal balance divided by credit limit
**Validates: Requirements 5.1, 5.3**

**Property 10: Forecasting Data Consistency**
*For any* forecasting request for N months, the system should return exactly N future data points based on the provided historical data
**Validates: Requirements 1.3, 6.1**

**Property 11: Anomaly Detection Threshold Consistency**
*For any* spending amount that exceeds the calculated normal range (mean ± 2 standard deviations), the anomaly detection should flag it as unusual
**Validates: Requirements 6.3**

**Property 12: Cache Consistency**
*For any* analytics request with identical parameters, subsequent requests should return identical results when served from cache
**Validates: Requirements 8.1, 8.3**

**Property 13: Data Pagination Completeness**
*For any* large dataset split across multiple pages, the total count of items across all pages should equal the total count in the complete dataset
**Validates: Requirements 8.4**

## Error Handling

### Error Categories and Handling Strategies

#### Data Processing Errors
- **Missing Data**: Graceful degradation when historical data is insufficient
- **Invalid Calculations**: Fallback to safe defaults when division by zero or invalid operations occur
- **Database Errors**: Retry mechanisms with exponential backoff for transient failures

#### Chart Rendering Errors
- **Canvas Errors**: Fallback to table format when Chart.js fails to render
- **Data Format Errors**: Data validation and sanitization before chart creation
- **Memory Errors**: Pagination and data limiting for large datasets

#### Performance Errors
- **Timeout Handling**: Progressive loading with timeout protection
- **Memory Management**: Cleanup of chart instances and cached data
- **Cache Failures**: Graceful fallback to direct database queries

### Error Recovery Mechanisms

```javascript
class ErrorHandler {
    async handleAnalyticsError(error, context) {
        switch (error.type) {
            case 'DATA_INSUFFICIENT':
                return this.showInsufficientDataMessage(context);
            case 'CALCULATION_ERROR':
                return this.fallbackToBasicMetrics(context);
            case 'CHART_RENDER_ERROR':
                return this.renderTableFallback(context);
            default:
                return this.showGenericError(error);
        }
    }
}
```

## Testing Strategy

### Dual Testing Approach

The Financial Insights Dashboard requires both **unit tests** and **property-based tests** to ensure comprehensive coverage:

#### Unit Tests
Unit tests focus on specific examples, edge cases, and integration points:
- **Dashboard Navigation**: Test tab switching and filter application
- **Chart Rendering**: Test specific chart configurations and data formats
- **Error Conditions**: Test handling of missing data, invalid inputs, and API failures
- **Integration Points**: Test interaction between analytics engines and data processors

#### Property-Based Tests
Property tests verify universal properties across all inputs using a minimum of 100 iterations per test:
- **Mathematical Correctness**: Verify calculation properties across random data sets
- **Data Processing**: Test filtering and aggregation properties with generated datasets
- **Trend Analysis**: Validate trend detection across various data patterns
- **UI Consistency**: Test responsive behavior across different screen sizes and data volumes

#### Property Test Configuration
Each property test must:
- Run minimum 100 iterations due to randomization
- Reference its corresponding design document property
- Use tag format: **Feature: financial-insights-dashboard, Property {number}: {property_text}**
- Generate realistic financial data within valid ranges
- Test edge cases like empty datasets, single data points, and extreme values

#### Testing Framework Selection
- **Unit Testing**: Continue using existing JavaScript testing framework (likely Jest based on Electron setup)
- **Property Testing**: Implement using **fast-check** library for JavaScript property-based testing
- **Chart Testing**: Use **jest-canvas-mock** for Chart.js testing in headless environment

### Test Data Generation Strategy

#### Smart Generators for Financial Data
```javascript
// Example property test generator
const generateCashFlowData = fc.record({
    incoming: fc.array(fc.float({ min: 0, max: 10000 }), { minLength: 1, maxLength: 24 }),
    outgoing: fc.array(fc.float({ min: 0, max: 8000 }), { minLength: 1, maxLength: 24 }),
    months: fc.array(fc.date(), { minLength: 1, maxLength: 24 })
});
```

The generators will create realistic financial scenarios while ensuring comprehensive coverage of edge cases and normal operating conditions.