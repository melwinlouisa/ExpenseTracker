# 📥 Bulk Import Historical Data Guide

## Overview

The Bulk Import feature allows you to quickly load years of historical expense data from a CSV file. This is perfect for migrating from other expense tracking systems or importing historical data from December 2022 onwards.

## 🚀 **Quick Start**

1. **Navigate to Settings** → Click "📥 Bulk Load Historical Data"
2. **Prepare your CSV** with the required 5 columns
3. **Upload and review** the data preview
4. **Import** and let the system create reports and accounts automatically

## 📊 **CSV Format Requirements**

Your CSV file must have exactly **5 columns** in this order:

| Column | Description | Example |
|--------|-------------|---------|
| **Report Name** | Month/Year identifier | "Dec 2022", "January 2023", "12/2022" |
| **Account** | Account/Service name | "Netflix", "Chase Credit Card" |
| **Current Balance** | Current account balance | "2450.32", "0.00" |
| **Statement Balance** | Statement balance | "2450.32", "0.00" |
| **Payment Amount** | Payment/expense amount | "15.99", "125.00" |

### **Supported Report Name Formats**
- **Month Year**: "Dec 2022", "January 2023", "March 2024"
- **MM/YYYY**: "12/2022", "01/2023", "03/2024"  
- **YYYY-MM**: "2022-12", "2023-01", "2024-03"

### **Sample CSV Content**
```csv
Report Name,Account,Current Balance,Statement Balance,Payment Amount
Dec 2022,Netflix,0.00,0.00,15.99
Dec 2022,Chase Credit Card,2450.32,2450.32,125.00
Dec 2022,Electric Bill,0.00,0.00,89.45
Jan 2023,Netflix,0.00,0.00,15.99
Jan 2023,Chase Credit Card,2325.32,2325.32,130.00
```

## 🔄 **What Happens During Import**

### **1. Automatic Report Creation**
- Creates monthly reports for each unique "Report Name"
- Sets reports to "closed" status (historical data)
- Generates proper report dates and IDs

### **2. Smart Account Management**
- **Existing accounts**: Matches by name (case-insensitive)
- **New accounts**: Creates automatically with default settings:
  - Category: "Other"
  - Account Type: "other"
  - Flow Type: "outgoing"
  - Payment Schedule: "monthly"

### **3. Transaction Processing**
- Creates expense entries for each CSV row
- Links expenses to the correct monthly report
- Marks all historical expenses as "paid"
- Adds "Bulk imported" comment for tracking

### **4. Balance History Integration**
- Creates account transaction history entries
- Enables trend analysis and subscription detection
- Populates data for analytics dashboards
- Sets proper transaction dates based on report periods

## 📋 **Step-by-Step Process**

### **Step 1: File Upload**
- Drag & drop CSV file or click to browse
- System validates file format and columns
- Shows file information and row count

### **Step 2: Data Preview**
- Displays summary of reports, accounts, and transactions
- Shows preview table of first 10 rows
- Groups data by Report Name for review

### **Step 3: Processing**
- Real-time progress bar and status updates
- Detailed processing log in console
- Error handling with specific error messages

### **Step 4: Results**
- Summary of created reports, accounts, and transactions
- Error report download if issues occurred
- Automatic data refresh in the application

## ✅ **Best Practices**

### **Data Preparation**
1. **Clean your data**: Remove empty rows and invalid characters
2. **Consistent naming**: Use the same account names across months
3. **Proper formatting**: Ensure amounts are numeric (commas/$ symbols are handled automatically)
4. **Chronological order**: Start with oldest data first (Dec 2022 onwards)

### **Account Naming**
- Use consistent, descriptive names: "Chase Credit Card" not "Chase CC"
- Avoid special characters that might cause parsing issues
- Match existing account names exactly if you have accounts already set up

### **Amount Formatting**
- System handles: `$1,234.56`, `1234.56`, `1,234.56`
- Negative amounts: Use `-` prefix for negative balances
- Zero amounts: Use `0.00` or `0` for accounts with no balance/payment

## 🔧 **Troubleshooting**

### **Common Issues**

**"Missing required columns"**
- Ensure CSV has exactly 5 columns with correct headers
- Check for extra spaces or special characters in headers

**"Invalid report name format"**
- Use supported formats: "Dec 2022", "12/2022", or "2022-12"
- Avoid abbreviations like "D22" or "12-22"

**"Error processing account"**
- Check for special characters in account names
- Ensure account names are not empty

**"Import failed"**
- Check CSV file encoding (UTF-8 recommended)
- Verify file is not corrupted or locked by another program
- Try importing smaller batches if file is very large

### **Performance Tips**
- **Large files**: Break into smaller monthly chunks for better performance
- **Memory usage**: Close other applications when importing 1000+ rows
- **Progress monitoring**: Watch the processing log for detailed status

## 📈 **After Import Benefits**

### **Immediate Analytics**
- **Subscription Analytics**: Automatically detects recurring payments
- **Trend Analysis**: Shows account balance trends over time
- **Price Change Detection**: Identifies subscription price increases
- **Category Insights**: Spending breakdown by category

### **Historical Context**
- **Complete timeline**: Full expense history from Dec 2022
- **Trend charts**: Visual representation of spending patterns
- **Comparative analysis**: Month-over-month and year-over-year comparisons

## 🎯 **Success Metrics**

After a successful import, you should see:
- ✅ Multiple closed monthly reports (one per month imported)
- ✅ New accounts created with proper categorization
- ✅ Account trend charts showing historical data
- ✅ Subscription analytics with price change detection
- ✅ Complete transaction history for all accounts

## 📞 **Support**

If you encounter issues:
1. **Check the error report**: Download and review any error messages
2. **Verify CSV format**: Ensure all 5 columns are present and properly formatted
3. **Test with sample data**: Try importing the provided sample CSV first
4. **Check browser console**: Look for detailed error messages in developer tools

---

**Sample CSV File**: `sample-bulk-import.csv` (included with the application)

**Last Updated**: January 2026  
**Version**: 1.0.0 - GA Release