# Expense Tracker

A secure, local expense tracking application built with Electron. Keep your financial data private while gaining powerful insights into your spending habits.

## Features

- **Complete Privacy**: All data stored locally, never sent to external servers
- **Secure Storage**: SQLite database with encryption support
- **Rich Analytics**: Spending trends, category breakdowns, and insights
- **Payment Reminders**: Track due dates and upcoming payments
- **Data Backup**: Easy backup and restore functionality
- **Expense History**: Complete transaction history with search and filtering
- **Category Management**: Organize expenses by customizable categories

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd expense-tracker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the application**
   ```bash
   npm start
   ```

## Development

To run in development mode with DevTools:
```bash
npm run dev
```

## Building

To build the application for distribution:
```bash
npm run build
```

## Database

The application uses SQLite for local data storage. The database file is automatically created in your user data directory:

- **macOS**: `~/Library/Application Support/expense-tracker/expenses.db`
- **Windows**: `%APPDATA%/expense-tracker/expenses.db`
- **Linux**: `~/.config/expense-tracker/expenses.db`

## Data Structure

The application tracks the following expense information:
- Type and Item name
- Current and Statement balances
- Payment amounts and due dates
- Payment status (paid/unpaid)
- Categories for organization
- Comments and notes
- Payment history

## Security

- All data is stored locally on your machine
- No network connections required for operation
- Database can be encrypted (optional)
- Regular backup functionality included

## Usage

1. **Adding Expenses**: Click the "Add Expense" button to create new expense entries
2. **Managing Categories**: Use the Settings tab to manage expense categories
3. **Viewing Analytics**: Check the Analytics tab for spending trends and insights
4. **Backup Data**: Use the backup button to create secure copies of your data

## Migration from OneNote

To migrate your existing OneNote expense data:
1. Export your OneNote data to a spreadsheet format
2. Use the bulk import feature (coming soon) or manually enter expenses
3. Set up categories to match your current system

## Contributing

This is a personal finance application. Please ensure any contributions maintain the privacy-first approach and local-only data storage.

## License

MIT License - See LICENSE file for details