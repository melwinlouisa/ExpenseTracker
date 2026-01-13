#!/bin/bash

# Expense Tracker Database Queries
DB_PATH="$HOME/Library/Application Support/expense-tracker/expenses.db"

# Check if database exists
if [ ! -f "$DB_PATH" ]; then
    echo "❌ Database not found. Run the app first to create it."
    exit 1
fi

echo "🏦 Expense Tracker Quick Queries"
echo "Database: $DB_PATH"
echo

# Function to run SQL queries
query() {
    sqlite3 "$DB_PATH" "$1"
}

# Show all accounts
echo "📋 All Accounts:"
query "SELECT category, name, default_due_date FROM accounts ORDER BY category, name;" | column -t -s '|'
echo

# Show unpaid expenses
echo "💳 Unpaid Expenses:"
query "SELECT item, category, payment_amount, due_date FROM expenses WHERE paid = 0 ORDER BY due_date;" | column -t -s '|'
echo

# Show spending by category
echo "📊 Spending by Category (Paid):"
query "SELECT category, COUNT(*) as count, printf('$%.2f', SUM(payment_amount)) as total FROM expenses WHERE paid = 1 GROUP BY category ORDER BY SUM(payment_amount) DESC;" | column -t -s '|'
echo

# Show recent transactions
echo "🕒 Recent Transactions (Last 10):"
query "SELECT item, category, printf('$%.2f', payment_amount), due_date, CASE WHEN paid = 1 THEN 'Paid' ELSE 'Unpaid' END as status FROM expenses ORDER BY created_at DESC LIMIT 10;" | column -t -s '|'