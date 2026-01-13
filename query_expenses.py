#!/usr/bin/env python3
import sqlite3
import os
from datetime import datetime

# Database path
db_path = os.path.expanduser("~/Library/Application Support/expense-tracker/expenses.db")

def connect_db():
    """Connect to the expense database"""
    return sqlite3.connect(db_path)

def get_all_expenses():
    """Get all expenses"""
    conn = connect_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT e.*, c.color 
        FROM expenses e 
        LEFT JOIN categories c ON e.category = c.name 
        ORDER BY e.due_date
    """)
    
    expenses = cursor.fetchall()
    conn.close()
    return expenses

def get_monthly_summary():
    """Get monthly spending summary by category"""
    conn = connect_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT category, 
               COUNT(*) as count,
               SUM(payment_amount) as total,
               AVG(payment_amount) as average
        FROM expenses 
        WHERE paid = 1
        GROUP BY category 
        ORDER BY total DESC
    """)
    
    summary = cursor.fetchall()
    conn.close()
    return summary

def get_upcoming_payments(days=7):
    """Get payments due in next N days"""
    conn = connect_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT item, category, payment_amount, due_date
        FROM expenses 
        WHERE paid = 0 
        AND due_date >= date('now') 
        AND due_date <= date('now', '+{} days')
        ORDER BY due_date
    """.format(days))
    
    upcoming = cursor.fetchall()
    conn.close()
    return upcoming

if __name__ == "__main__":
    print("🏦 Expense Tracker Database Query")
    print("=" * 40)
    
    # Check if database exists
    if not os.path.exists(db_path):
        print("❌ Database not found. Make sure the app has been run at least once.")
        exit(1)
    
    print(f"📍 Database: {db_path}")
    print()
    
    # Monthly summary
    print("📊 Monthly Summary by Category:")
    summary = get_monthly_summary()
    for row in summary:
        category, count, total, avg = row
        print(f"  {category}: ${total:.2f} ({count} transactions, avg: ${avg:.2f})")
    
    print()
    
    # Upcoming payments
    print("⏰ Upcoming Payments (Next 7 days):")
    upcoming = get_upcoming_payments()
    if upcoming:
        for row in upcoming:
            item, category, amount, due_date = row
            print(f"  {due_date}: {item} ({category}) - ${amount:.2f}")
    else:
        print("  No upcoming payments")
    
    print()
    print("✅ Query complete!")