# 💳 Subscription Analytics

## Overview

The Subscription Analytics feature provides comprehensive tracking and analysis of recurring payments, helping users identify price increases, optimize costs, and manage subscription expenses effectively.

## Features

### 🔍 **Subscription Detection**
- Automatically identifies subscription accounts based on:
  - Payment schedule (monthly, quarterly, annually, etc.)
  - Account categories (subscription, streaming, software, etc.)
  - Account types (utility, subscription)

### 📈 **Price Change Detection**
- Monitors payment amounts across monthly reports
- Detects price increases/decreases with configurable thresholds
- Tracks percentage changes and amount differences
- Provides historical comparison data

### 💰 **Cost Analysis**
- Calculates total monthly and annual subscription costs
- Tracks year-over-year growth
- Provides average cost per subscription
- Estimates monthly costs for different payment frequencies

### 🏷️ **Category Intelligence**
- Automatically categorizes subscriptions:
  - **Entertainment**: Netflix, Spotify, Disney+, etc.
  - **Productivity**: Office 365, Adobe, Dropbox, etc.
  - **Utilities**: Internet, phone, electricity, etc.
  - **Health**: Gym memberships, health apps, etc.
  - **Education**: Online courses, learning platforms, etc.
  - **Other**: Miscellaneous subscriptions

### 💡 **Smart Insights & Recommendations**
- Identifies high-cost subscriptions (>$50/month)
- Detects unused/inactive subscriptions
- Calculates potential savings from optimization
- Provides actionable recommendations

### 📊 **Visual Analytics**
- Interactive subscription list with filtering
- Cost trend charts over time
- Category breakdown pie charts
- Price change alerts and notifications

## Architecture

### Core Components

1. **SubscriptionIntelligenceEngine.js**
   - Main analysis engine
   - Handles subscription detection and analysis
   - Calculates trends, metrics, and insights

2. **SubscriptionDashboard.js**
   - User interface component
   - Renders charts, tables, and insights
   - Handles user interactions and filtering

3. **Integration with FinancialInsightsDashboard.js**
   - Seamless integration with existing analytics
   - Tab-based navigation
   - Shared data sources and caching

### Data Flow

```
Monthly Reports → Subscription Detection → Payment History Analysis → 
Trend Calculation → Price Change Detection → Insights Generation → 
Dashboard Rendering
```

## Usage

### Accessing Subscription Analytics

1. Navigate to **Analytics** in the main navigation
2. Click on the **🔄 Subscriptions** tab
3. The system will automatically analyze your accounts and generate insights

### Key Metrics Displayed

- **Monthly Cost**: Total recurring subscription expenses per month
- **Annual Cost**: Projected yearly subscription expenses
- **Active Subscriptions**: Number of currently active subscriptions
- **YoY Growth**: Year-over-year cost growth percentage

### Filtering Options

- **All Subscriptions**: View all detected subscriptions
- **Active Only**: Show only currently active subscriptions
- **Inactive Only**: Show unused/cancelled subscriptions
- **High Cost**: Filter subscriptions above $50/month threshold

### Export Functionality

- Export detailed subscription report as JSON
- Includes all metrics, trends, and recommendations
- Suitable for external analysis or record keeping

## Configuration

### Thresholds (Configurable in SubscriptionIntelligenceEngine.js)

```javascript
this.priceChangeThreshold = 0.05; // 5% threshold for price change detection
this.unusedThresholdDays = 90;    // Days to consider subscription unused
this.highCostThreshold = 50;      // Monthly cost threshold for high-cost alert
```

### Subscription Detection Rules

The system identifies subscriptions based on:

1. **Payment Schedule**: Accounts with recurring schedules
2. **Category Keywords**: subscription, streaming, software, membership, utility
3. **Account Type**: subscription, utility account types
4. **Name Patterns**: Common subscription service names

## API Integration

### Required Data Sources

- **Accounts**: `window.electronAPI.getAccounts()`
- **Monthly Reports**: `window.electronAPI.getMonthlyReports()`
- **Report Expenses**: `window.electronAPI.getExpensesByReport(reportId)`

### Key Methods

```javascript
// Initialize subscription analysis
const engine = new SubscriptionIntelligenceEngine();
const analysis = await engine.analyzeSubscriptions(accounts, monthlyReports);

// Initialize dashboard
const dashboard = new SubscriptionDashboard();
await dashboard.initialize(accounts, monthlyReports);
```

## Acceptance Criteria Compliance

✅ **AC1**: System identifies all accounts with recurring payment schedules
✅ **AC2**: Detects subscription price increases by comparing payment amounts
✅ **AC3**: Shows total monthly cost, YoY growth, and cost per category
✅ **AC4**: Identifies unused/high-cost subscriptions with thresholds
✅ **AC5**: Categorizes subscriptions by type with cost analysis

## Future Enhancements

### Planned Features
- **Subscription Reminders**: Alerts for upcoming renewals
- **Cost Optimization AI**: ML-powered recommendations
- **Competitor Analysis**: Price comparison with alternatives
- **Usage Tracking**: Integration with actual service usage data
- **Bulk Management**: Cancel/modify multiple subscriptions
- **Budget Integration**: Subscription budget tracking and alerts

### Technical Improvements
- **Real-time Updates**: Live subscription monitoring
- **Advanced Filtering**: Custom filter combinations
- **Data Export**: Multiple format support (CSV, PDF, Excel)
- **Mobile Optimization**: Responsive design improvements
- **Performance**: Caching and optimization for large datasets

## Troubleshooting

### Common Issues

1. **No Subscriptions Detected**
   - Ensure accounts have proper payment schedules set
   - Check account categories and types
   - Verify monthly reports contain expense data

2. **Incorrect Price Change Detection**
   - Adjust `priceChangeThreshold` in configuration
   - Ensure consistent account naming across reports
   - Check for data quality issues in monthly reports

3. **Missing Category Classifications**
   - Update category detection rules in `categorizeSubscription()`
   - Add new keywords for subscription identification
   - Manually set account categories for better detection

### Debug Mode

Enable debug logging by setting:
```javascript
console.log('🔍 Starting subscription analysis...');
```

## Support

For issues or feature requests related to Subscription Analytics:
1. Check the browser console for error messages
2. Verify data integrity in monthly reports
3. Review account setup and categorization
4. Test with sample data to isolate issues

---

*Last Updated: January 2026*
*Version: 1.0.0 - GA Release*