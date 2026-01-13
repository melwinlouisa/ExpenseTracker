const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { app } = require('electron');
const DatabaseAnalyticsExtension = require('../analytics/DatabaseAnalyticsExtension');

class Database {
  constructor() {
    const userDataPath = app.getPath('userData');
    this.dbPath = path.join(userDataPath, 'expenses.db');
    this.db = null;
    this.analytics = null; // Will be initialized after database connection
  }

  async initialize() {
    return new Promise((resolve, reject) => {
      try {
        this.db = new sqlite3.Database(this.dbPath, (err) => {
          if (err) {
            console.error('Database connection error:', err);
            reject(err);
            return;
          }
          console.log('Connected to SQLite database at:', this.dbPath);
          this.createTables().then(() => {
            // Initialize analytics extension after tables are created
            this.analytics = new DatabaseAnalyticsExtension(this);
            resolve();
          }).catch(reject);
        });
      } catch (error) {
        console.error('Failed to initialize database:', error);
        reject(error);
      }
    });
  }

  async createTables() {
    const tables = [
      `CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        item TEXT NOT NULL,
        current_balance REAL,
        statement_balance REAL,
        payment_amount REAL,
        due_date TEXT,
        latest_date TEXT,
        paid BOOLEAN DEFAULT 0,
        comments TEXT,
        category TEXT,
        autopay_enabled BOOLEAN DEFAULT 0,
        autopay_account TEXT,
        autopay_date TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        color TEXT DEFAULT '#3498db',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS payment_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        expense_id INTEGER,
        amount REAL NOT NULL,
        payment_date TEXT NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (expense_id) REFERENCES expenses (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        account_type TEXT NOT NULL,
        account_subtype TEXT,
        category TEXT,
        description TEXT,
        account_number TEXT,
        institution TEXT,
        logo_url TEXT,
        balance REAL DEFAULT 0,
        credit_limit REAL,
        interest_rate REAL,
        monthly_fee REAL DEFAULT 0,
        fee_amount REAL DEFAULT 0,
        fee_frequency TEXT,
        default_due_date TEXT,
        autopay_enabled BOOLEAN DEFAULT 0,
        autopay_account TEXT,
        autopay_amount_type TEXT DEFAULT 'minimum',
        flow_type TEXT DEFAULT 'outgoing',
        payment_schedule TEXT DEFAULT 'monthly',
        payment_frequency INTEGER DEFAULT 1,
        is_active BOOLEAN DEFAULT 1,
        is_archived BOOLEAN DEFAULT 0,
        website_url TEXT,
        phone_number TEXT,
        notes TEXT,
        priority INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        archived_at DATETIME
      )`,
      
      `CREATE TABLE IF NOT EXISTS account_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id INTEGER NOT NULL,
        transaction_type TEXT NOT NULL,
        amount REAL NOT NULL,
        description TEXT,
        transaction_date TEXT NOT NULL,
        balance_after REAL,
        report_date TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_id) REFERENCES accounts (id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS monthly_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_name TEXT NOT NULL,
        report_month TEXT NOT NULL,
        report_year INTEGER NOT NULL,
        status TEXT DEFAULT 'draft',
        total_amount REAL DEFAULT 0,
        paid_amount REAL DEFAULT 0,
        pending_amount REAL DEFAULT 0,
        expense_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        closed_at DATETIME,
        archived_at DATETIME,
        is_archived BOOLEAN DEFAULT 0
      )`,
      
      `CREATE TABLE IF NOT EXISTS quick_entry_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_name TEXT NOT NULL,
        description TEXT,
        is_default BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS template_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id INTEGER NOT NULL,
        account_name TEXT NOT NULL,
        category TEXT,
        sort_order INTEGER DEFAULT 0,
        FOREIGN KEY (template_id) REFERENCES quick_entry_templates (id) ON DELETE CASCADE
      )`,
      
      `CREATE TABLE IF NOT EXISTS statement_uploads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id INTEGER NOT NULL,
        file_name TEXT NOT NULL,
        file_size INTEGER,
        transaction_count INTEGER DEFAULT 0,
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_id) REFERENCES accounts (id)
      )`
    ];

    for (const table of tables) {
      await this.run(table);
    }

    // Add new columns to existing tables if they don't exist
    await this.addAutopayColumns();
    
    // Ensure updated_at column exists
    await this.ensureUpdatedAtColumn();
    
    // Ensure monthly_fee column exists (legacy)
    await this.ensureMonthlyFeeColumn();
    
    // Ensure new fee columns exist
    await this.ensureFeeColumns();
    
    // Ensure priority column exists
    await this.ensurePriorityColumn();

    // Ensure report_date column exists in account_transactions
    await this.ensureReportDateColumn();

    // Insert default categories and accounts
    await this.insertDefaultCategories();
    await this.insertDefaultAccounts();
  }

  async addAutopayColumns() {
    try {
      // Check if columns exist before adding them
      const accountsInfo = await this.all("PRAGMA table_info(accounts)");
      const expensesInfo = await this.all("PRAGMA table_info(expenses)");
      
      const accountsHasNewStructure = accountsInfo.some(col => col.name === 'account_type');
      const expensesHasAutopay = expensesInfo.some(col => col.name === 'autopay_enabled');
      
      // Add new account structure columns
      if (!accountsHasNewStructure) {
        const newAccountColumns = [
          'account_type TEXT NOT NULL DEFAULT "other"',
          'account_subtype TEXT',
          'description TEXT',
          'account_number TEXT',
          'institution TEXT',
          'logo_url TEXT',
          'balance REAL DEFAULT 0',
          'credit_limit REAL',
          'interest_rate REAL',
          'autopay_amount_type TEXT DEFAULT "minimum"',
          'flow_type TEXT DEFAULT "outgoing"',
          'payment_schedule TEXT DEFAULT "monthly"',
          'payment_frequency INTEGER DEFAULT 1',
          'is_active BOOLEAN DEFAULT 1',
          'is_archived BOOLEAN DEFAULT 0',
          'website_url TEXT',
          'phone_number TEXT',
          'notes TEXT',
          'updated_at DATETIME DEFAULT CURRENT_TIMESTAMP',
          'archived_at DATETIME'
        ];
        
        for (const column of newAccountColumns) {
          await this.run(`ALTER TABLE accounts ADD COLUMN ${column}`).catch(() => {});
        }
      }
      
      // Add missing columns to existing accounts table
      const missingColumns = [
        { name: 'payment_schedule', definition: 'TEXT DEFAULT "monthly"' },
        { name: 'payment_frequency', definition: 'INTEGER DEFAULT 1' },
        { name: 'is_archived', definition: 'BOOLEAN DEFAULT 0' },
        { name: 'archived_at', definition: 'DATETIME' },
        { name: 'updated_at', definition: 'DATETIME DEFAULT CURRENT_TIMESTAMP' }
      ];
      
      for (const col of missingColumns) {
        const hasColumn = accountsInfo.some(info => info.name === col.name);
        if (!hasColumn) {
          await this.run(`ALTER TABLE accounts ADD COLUMN ${col.name} ${col.definition}`).catch(() => {});
        }
      }
      
      // Add autopay columns to accounts if they don't exist
      const accountsHasAutopay = accountsInfo.some(col => col.name === 'autopay_enabled');
      if (!accountsHasAutopay) {
        await this.run('ALTER TABLE accounts ADD COLUMN autopay_enabled BOOLEAN DEFAULT 0');
        await this.run('ALTER TABLE accounts ADD COLUMN autopay_account TEXT');
      }
      
      // Add autopay columns to expenses if they don't exist
      if (!expensesHasAutopay) {
        await this.run('ALTER TABLE expenses ADD COLUMN autopay_enabled BOOLEAN DEFAULT 0');
        await this.run('ALTER TABLE expenses ADD COLUMN autopay_account TEXT');
        await this.run('ALTER TABLE expenses ADD COLUMN autopay_date TEXT');
      }

      // Add report_id column to expenses if it doesn't exist
      const expensesHasReportId = expensesInfo.some(col => col.name === 'report_id');
      if (!expensesHasReportId) {
        await this.run('ALTER TABLE expenses ADD COLUMN report_id INTEGER');
      }

      // Add archive columns to monthly_reports if they don't exist
      const reportsInfo = await this.all("PRAGMA table_info(monthly_reports)").catch(() => []);
      const reportsHasArchive = reportsInfo.some(col => col.name === 'is_archived');
      if (!reportsHasArchive) {
        await this.run('ALTER TABLE monthly_reports ADD COLUMN archived_at DATETIME');
        await this.run('ALTER TABLE monthly_reports ADD COLUMN is_archived BOOLEAN DEFAULT 0');
      }
    } catch (error) {
      console.log('Error adding columns:', error.message);
    }
  }

  async ensureUpdatedAtColumn() {
    try {
      // Check if updated_at column exists in accounts table
      const accountsInfo = await this.all("PRAGMA table_info(accounts)");
      const hasUpdatedAt = accountsInfo.some(col => col.name === 'updated_at');
      
      if (!hasUpdatedAt) {
        console.log('Adding missing updated_at column to accounts table');
        // SQLite doesn't support DEFAULT CURRENT_TIMESTAMP in ALTER TABLE, so we add without default
        await this.run('ALTER TABLE accounts ADD COLUMN updated_at DATETIME');
        // Then update existing rows to have the current timestamp
        await this.run('UPDATE accounts SET updated_at = CURRENT_TIMESTAMP WHERE updated_at IS NULL');
        console.log('Successfully added updated_at column');
      } else {
        console.log('updated_at column already exists');
      }
    } catch (error) {
      console.log('Error ensuring updated_at column:', error.message);
    }
  }

  async ensureMonthlyFeeColumn() {
    try {
      // Check if monthly_fee column exists in accounts table
      const accountsInfo = await this.all("PRAGMA table_info(accounts)");
      const hasMonthlyFee = accountsInfo.some(col => col.name === 'monthly_fee');
      
      if (!hasMonthlyFee) {
        console.log('Adding missing monthly_fee column to accounts table');
        await this.run('ALTER TABLE accounts ADD COLUMN monthly_fee REAL DEFAULT 0');
        console.log('Successfully added monthly_fee column');
      } else {
        console.log('monthly_fee column already exists');
      }
    } catch (error) {
      console.log('Error ensuring monthly_fee column:', error.message);
    }
  }

  async ensureFeeColumns() {
    try {
      // Check if new fee columns exist in accounts table
      const accountsInfo = await this.all("PRAGMA table_info(accounts)");
      const hasFeeAmount = accountsInfo.some(col => col.name === 'fee_amount');
      const hasFeeFrequency = accountsInfo.some(col => col.name === 'fee_frequency');
      
      if (!hasFeeAmount) {
        console.log('Adding missing fee_amount column to accounts table');
        await this.run('ALTER TABLE accounts ADD COLUMN fee_amount REAL DEFAULT 0');
        console.log('Successfully added fee_amount column');
      }
      
      if (!hasFeeFrequency) {
        console.log('Adding missing fee_frequency column to accounts table');
        await this.run('ALTER TABLE accounts ADD COLUMN fee_frequency TEXT');
        console.log('Successfully added fee_frequency column');
      }
      
      // Migrate data from monthly_fee to fee_amount if needed
      if (hasFeeAmount && hasFeeFrequency) {
        console.log('Migrating monthly_fee data to new fee structure...');
        await this.run(`
          UPDATE accounts 
          SET fee_amount = monthly_fee, 
              fee_frequency = CASE 
                WHEN monthly_fee > 0 THEN 'monthly' 
                ELSE NULL 
              END 
          WHERE (fee_amount = 0 OR fee_amount IS NULL) AND monthly_fee > 0
        `);
        console.log('Successfully migrated fee data');
      }
      
    } catch (error) {
      console.log('Error ensuring fee columns:', error.message);
    }
  }

  async ensurePriorityColumn() {
    try {
      // Check if priority column exists in accounts table
      const accountsInfo = await this.all("PRAGMA table_info(accounts)");
      const hasPriority = accountsInfo.some(col => col.name === 'priority');
      
      if (!hasPriority) {
        console.log('Adding missing priority column to accounts table');
        await this.run('ALTER TABLE accounts ADD COLUMN priority INTEGER DEFAULT 0');
        console.log('Successfully added priority column');
      }
    } catch (error) {
      console.error('Error ensuring priority column:', error);
    }
  }

  async updateExistingBalanceHistoryWithReportDates() {
    try {
      console.log('🔄 Updating existing balance history entries with report_date...');
      
      // Get all balance history entries that don't have report_date
      const entriesWithoutReportDate = await this.all(`
        SELECT id, description 
        FROM account_transactions 
        WHERE transaction_type = 'balance_update' 
          AND (report_date IS NULL OR report_date = '')
      `);
      
      console.log(`📊 Found ${entriesWithoutReportDate.length} entries without report_date`);
      
      let updatedCount = 0;
      for (const entry of entriesWithoutReportDate) {
        // Parse report date from description
        const description = entry.description || '';
        const monthYearMatch = description.match(/\(([^)]+)\)/);
        
        if (monthYearMatch) {
          const monthYear = monthYearMatch[1]; // e.g., "March 2026"
          const parts = monthYear.split(' ');
          
          if (parts.length === 2) {
            const monthName = parts[0];
            const year = parts[1];
            const monthNumber = this.getMonthNumber(monthName);
            
            if (monthNumber > 0) {
              const reportDate = `${year}-${String(monthNumber).padStart(2, '0')}-01`;
              
              await this.run(`
                UPDATE account_transactions 
                SET report_date = ? 
                WHERE id = ?
              `, [reportDate, entry.id]);
              
              console.log(`✅ Updated entry ${entry.id}: ${monthYear} → ${reportDate}`);
              updatedCount++;
            }
          }
        }
      }
      
      console.log(`🎯 Updated ${updatedCount} balance history entries with report_date`);
      return { success: true, updatedCount };
      
    } catch (error) {
      console.error('Error updating balance history with report dates:', error);
      throw error;
    }
  }

  getMonthNumber(monthName) {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    return monthNames.indexOf(monthName) + 1;
  }

  async ensureReportDateColumn() {
    try {
      // Check if report_date column exists in account_transactions table
      const transactionsInfo = await this.all("PRAGMA table_info(account_transactions)");
      const hasReportDate = transactionsInfo.some(col => col.name === 'report_date');
      
      if (!hasReportDate) {
        console.log('Adding missing report_date column to account_transactions table');
        await this.run('ALTER TABLE account_transactions ADD COLUMN report_date TEXT');
        console.log('Successfully added report_date column');
      }
    } catch (error) {
      console.error('Error ensuring report_date column:', error);
    }
  }

  async checkAccountsTableStructure() {
    try {
      const accountsInfo = await this.all("PRAGMA table_info(accounts)");
      console.log('Accounts table structure:');
      accountsInfo.forEach(col => {
        console.log(`  ${col.name}: ${col.type} (${col.notnull ? 'NOT NULL' : 'NULL'}) ${col.dflt_value ? `DEFAULT ${col.dflt_value}` : ''}`);
      });
      return accountsInfo;
    } catch (error) {
      console.error('Error checking accounts table structure:', error);
      return [];
    }
  }

  async insertDefaultCategories() {
    const defaultCategories = [
      { name: 'Housing', color: '#e74c3c' },
      { name: 'Home Insurance', color: '#f39c12' },
      { name: 'Property', color: '#9b59b6' },
      { name: 'Car', color: '#3498db' },
      { name: 'Utility', color: '#2ecc71' },
      { name: 'Extra', color: '#95a5a6' },
      { name: 'Credit', color: '#e67e22' },
      { name: 'Loans', color: '#d35400' },
      { name: 'Investment', color: '#1abc9c' },
      { name: 'Savings', color: '#27ae60' },
      { name: 'Stocks', color: '#8e44ad' },
      { name: 'Crypto', color: '#f1c40f' },
      { name: 'Insurance', color: '#34495e' },
      { name: 'Entertainment', color: '#ff6b9d' }
    ];

    for (const category of defaultCategories) {
      await this.run(
        'INSERT OR IGNORE INTO categories (name, color) VALUES (?, ?)',
        [category.name, category.color]
      );
    }
  }

  async insertDefaultAccounts() {
    const defaultAccounts = [
      // Banking & Savings
      { 
        name: 'BOFA Savings', 
        account_type: 'banking', 
        account_subtype: 'savings',
        category: 'Savings', 
        institution: 'Bank of America',
        description: 'Primary savings account',
        flow_type: 'incoming',
        default_due_date: '15', 
        autopay_enabled: false, 
        autopay_account: null 
      },
      
      // Credit Cards
      { 
        name: 'CHASE Sapphire', 
        account_type: 'credit', 
        account_subtype: 'rewards_card',
        category: 'Credit', 
        institution: 'Chase Bank',
        description: 'Premium rewards credit card',
        flow_type: 'outgoing',
        default_due_date: '04', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'statement_balance'
      },
      { 
        name: 'Chase Amazon', 
        account_type: 'credit', 
        account_subtype: 'rewards_card',
        category: 'Credit', 
        institution: 'Chase Bank',
        description: 'Amazon rewards credit card',
        flow_type: 'outgoing',
        default_due_date: '09', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'statement_balance'
      },
      { 
        name: 'Chase Freedom**', 
        account_type: 'credit', 
        account_subtype: 'cashback_card',
        category: 'Credit', 
        institution: 'Chase Bank',
        description: 'Cashback credit card',
        flow_type: 'outgoing',
        default_due_date: '04', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'statement_balance'
      },
      { 
        name: 'Apple Card', 
        account_type: 'credit', 
        account_subtype: 'rewards_card',
        category: 'Credit', 
        institution: 'Goldman Sachs',
        description: 'Apple rewards credit card',
        flow_type: 'outgoing',
        default_due_date: '26', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'statement_balance'
      },
      
      // Loans & Financing
      { 
        name: 'US Home Mortgage', 
        account_type: 'loan', 
        account_subtype: 'mortgage',
        category: 'Housing', 
        institution: 'Mortgage Lender',
        description: 'Primary residence mortgage',
        flow_type: 'outgoing',
        default_due_date: '01', 
        autopay_enabled: false, 
        autopay_account: null 
      },
      { 
        name: 'Kia Finance', 
        account_type: 'loan', 
        account_subtype: 'auto_loan',
        category: 'Car', 
        institution: 'Kia Motors Finance',
        description: 'Car loan for Kia vehicle',
        flow_type: 'outgoing',
        default_due_date: '26', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'fixed_payment'
      },
      
      // Utilities
      { 
        name: 'PG&E - Gas & Electric', 
        account_type: 'utility', 
        account_subtype: 'electricity',
        category: 'Utility', 
        institution: 'Pacific Gas & Electric',
        description: 'Gas and electricity service',
        flow_type: 'outgoing',
        default_due_date: '05', 
        autopay_enabled: true, 
        autopay_account: 'Chase Sapphire',
        autopay_amount_type: 'full_balance'
      },
      { 
        name: 'AT&T Wireless', 
        account_type: 'utility', 
        account_subtype: 'mobile',
        category: 'Utility', 
        institution: 'AT&T',
        description: 'Mobile phone service',
        flow_type: 'outgoing',
        default_due_date: '21', 
        autopay_enabled: true, 
        autopay_account: 'Chase Sapphire',
        autopay_amount_type: 'full_balance'
      },
      
      // Insurance
      { 
        name: 'Stillwater', 
        account_type: 'insurance', 
        account_subtype: 'home_insurance',
        category: 'Home Insurance', 
        institution: 'Stillwater Insurance',
        description: 'Home insurance policy',
        flow_type: 'outgoing',
        default_due_date: '12', 
        autopay_enabled: false, 
        autopay_account: null 
      },
      { 
        name: 'Geico', 
        account_type: 'insurance', 
        account_subtype: 'auto_insurance',
        category: 'Car', 
        institution: 'Geico',
        description: 'Auto insurance policy',
        flow_type: 'outgoing',
        default_due_date: '18', 
        autopay_enabled: true, 
        autopay_account: 'Chase Freedom',
        autopay_amount_type: 'full_balance'
      },
      
      // Subscriptions
      { 
        name: 'Apple Storage', 
        account_type: 'subscription', 
        account_subtype: 'cloud_storage',
        category: 'Extra', 
        institution: 'Apple Inc.',
        description: 'iCloud storage subscription',
        flow_type: 'outgoing',
        default_due_date: '10', 
        autopay_enabled: true, 
        autopay_account: 'Apple Card',
        autopay_amount_type: 'full_balance'
      },
      { 
        name: 'Canva', 
        account_type: 'subscription', 
        account_subtype: 'software',
        category: 'Extra', 
        institution: 'Canva',
        description: 'Design software subscription',
        flow_type: 'outgoing',
        default_due_date: '24', 
        autopay_enabled: true, 
        autopay_account: 'Apple Card',
        autopay_amount_type: 'full_balance'
      },
      
      // Investments
      { 
        name: 'Fidelity', 
        account_type: 'investment', 
        account_subtype: 'brokerage',
        category: 'Stocks', 
        institution: 'Fidelity Investments',
        description: 'Investment brokerage account',
        flow_type: 'incoming',
        default_due_date: '15', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'fixed_payment'
      },
      { 
        name: 'Coinbase', 
        account_type: 'investment', 
        account_subtype: 'cryptocurrency',
        category: 'Crypto', 
        institution: 'Coinbase',
        description: 'Cryptocurrency exchange account',
        flow_type: 'incoming',
        default_due_date: '15', 
        autopay_enabled: true, 
        autopay_account: 'BOFA Savings',
        autopay_amount_type: 'fixed_payment'
      }
    ];

    for (const account of defaultAccounts) {
      // First try to update existing account
      const updateResult = await this.run(
        `UPDATE accounts SET 
         account_type = ?, account_subtype = ?, institution = ?, description = ?,
         flow_type = ?, autopay_enabled = ?, autopay_account = ?, autopay_amount_type = ?
         WHERE name = ?`,
        [
          account.account_type, account.account_subtype, account.institution, 
          account.description, account.flow_type, account.autopay_enabled ? 1 : 0, 
          account.autopay_account, account.autopay_amount_type, account.name
        ]
      ).catch(() => ({ changes: 0 }));
      
      // If no rows were updated, insert new account
      if (updateResult.changes === 0) {
        await this.run(
          `INSERT OR IGNORE INTO accounts 
           (name, account_type, account_subtype, category, institution, description, 
            flow_type, default_due_date, autopay_enabled, autopay_account, autopay_amount_type) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            account.name, account.account_type, account.account_subtype, account.category,
            account.institution, account.description, account.flow_type, account.default_due_date,
            account.autopay_enabled ? 1 : 0, account.autopay_account, account.autopay_amount_type
          ]
        );
      }
    }
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async getExpenses(filters = {}) {
    let sql = `
      SELECT e.*, c.color as category_color 
      FROM expenses e 
      LEFT JOIN categories c ON e.category = c.name 
      WHERE 1=1
    `;
    const params = [];

    if (filters.category) {
      sql += ' AND e.category = ?';
      params.push(filters.category);
    }

    if (filters.paid !== undefined) {
      sql += ' AND e.paid = ?';
      params.push(filters.paid ? 1 : 0);
    }

    if (filters.dueDateFrom) {
      sql += ' AND e.due_date >= ?';
      params.push(filters.dueDateFrom);
    }

    if (filters.dueDateTo) {
      sql += ' AND e.due_date <= ?';
      params.push(filters.dueDateTo);
    }

    // Add support for item filtering (for duplicate detection)
    if (filters.item) {
      sql += ' AND e.item = ?';
      params.push(filters.item);
    }

    // Add support for payment_amount filtering (for duplicate detection)
    if (filters.payment_amount !== undefined) {
      sql += ' AND e.payment_amount = ?';
      params.push(filters.payment_amount);
    }

    // Add support for due_date exact match (for duplicate detection)
    if (filters.due_date) {
      sql += ' AND e.due_date = ?';
      params.push(filters.due_date);
    }

    sql += ' ORDER BY e.due_date ASC, e.created_at DESC';

    return await this.all(sql, params);
  }

  async addExpense(expense) {
    const sql = `
      INSERT INTO expenses (
        type, item, current_balance, statement_balance, 
        payment_amount, due_date, latest_date, paid, 
        comments, category, autopay_enabled, autopay_account, autopay_date, report_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    return await this.run(sql, [
      expense.type,
      expense.item,
      expense.current_balance,
      expense.statement_balance,
      expense.payment_amount,
      expense.due_date,
      expense.latest_date,
      expense.paid ? 1 : 0,
      expense.comments,
      expense.category,
      expense.autopay_enabled ? 1 : 0,
      expense.autopay_account,
      expense.autopay_date,
      expense.report_id || null
    ]);
  }

  async updateExpense(id, expense) {
    const sql = `
      UPDATE expenses SET 
        type = ?, item = ?, current_balance = ?, statement_balance = ?,
        payment_amount = ?, due_date = ?, latest_date = ?, paid = ?,
        comments = ?, category = ?, autopay_enabled = ?, autopay_account = ?, 
        autopay_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    return await this.run(sql, [
      expense.type,
      expense.item,
      expense.current_balance,
      expense.statement_balance,
      expense.payment_amount,
      expense.due_date,
      expense.latest_date,
      expense.paid ? 1 : 0,
      expense.comments,
      expense.category,
      expense.autopay_enabled ? 1 : 0,
      expense.autopay_account,
      expense.autopay_date,
      id
    ]);
  }

  async deleteExpense(id) {
    return await this.run('DELETE FROM expenses WHERE id = ?', [id]);
  }

  async getCategories() {
    return await this.all('SELECT * FROM categories ORDER BY name');
  }

  async addCategory(name, color = '#3498db') {
    const sql = 'INSERT OR IGNORE INTO categories (name, color) VALUES (?, ?)';
    return await this.run(sql, [name, color]);
  }

  async getAccounts(includeArchived = false) {
    const sql = includeArchived 
      ? 'SELECT * FROM accounts ORDER BY is_archived ASC, name ASC'
      : 'SELECT * FROM accounts WHERE is_archived = 0 ORDER BY name ASC';
    return await this.all(sql);
  }

  async getArchivedAccounts() {
    return await this.all('SELECT * FROM accounts WHERE is_archived = 1 ORDER BY archived_at DESC');
  }

  async getAccountById(id) {
    return await this.get('SELECT * FROM accounts WHERE id = ?', [id]);
  }

  async addAccount(accountData) {
    const sql = `
      INSERT INTO accounts (
        name, account_type, account_subtype, category, description,
        account_number, institution, logo_url, balance, credit_limit,
        interest_rate, monthly_fee, fee_amount, fee_frequency, default_due_date, autopay_enabled, autopay_account,
        autopay_amount_type, flow_type, payment_schedule, payment_frequency,
        website_url, phone_number, notes, priority
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    return await this.run(sql, [
      accountData.name,
      accountData.account_type,
      accountData.account_subtype,
      accountData.category,
      accountData.description,
      accountData.account_number,
      accountData.institution,
      accountData.logo_url,
      accountData.balance || 0,
      accountData.credit_limit,
      accountData.interest_rate,
      accountData.monthly_fee || 0, // Keep for backward compatibility
      accountData.fee_amount || 0,
      accountData.fee_frequency,
      accountData.default_due_date,
      accountData.autopay_enabled ? 1 : 0,
      accountData.autopay_account,
      accountData.autopay_amount_type || 'minimum',
      accountData.flow_type || 'outgoing',
      accountData.payment_schedule || 'monthly',
      accountData.payment_frequency || 1,
      accountData.website_url,
      accountData.phone_number,
      accountData.notes,
      accountData.priority || 0
    ]);
  }

  async updateAccount(id, accountData) {
    // First, check if updated_at column exists
    const accountsInfo = await this.all("PRAGMA table_info(accounts)");
    const hasUpdatedAt = accountsInfo.some(col => col.name === 'updated_at');
    
    const sql = hasUpdatedAt ? `
      UPDATE accounts SET 
        name = ?, account_type = ?, account_subtype = ?, category = ?,
        description = ?, account_number = ?, institution = ?, logo_url = ?,
        balance = ?, credit_limit = ?, interest_rate = ?, monthly_fee = ?, fee_amount = ?, fee_frequency = ?, default_due_date = ?,
        autopay_enabled = ?, autopay_account = ?, autopay_amount_type = ?,
        flow_type = ?, payment_schedule = ?, payment_frequency = ?,
        website_url = ?, phone_number = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    ` : `
      UPDATE accounts SET 
        name = ?, account_type = ?, account_subtype = ?, category = ?,
        description = ?, account_number = ?, institution = ?, logo_url = ?,
        balance = ?, credit_limit = ?, interest_rate = ?, monthly_fee = ?, fee_amount = ?, fee_frequency = ?, default_due_date = ?,
        autopay_enabled = ?, autopay_account = ?, autopay_amount_type = ?,
        flow_type = ?, payment_schedule = ?, payment_frequency = ?,
        website_url = ?, phone_number = ?, notes = ?, priority = ?
      WHERE id = ?
    `;
    
    return await this.run(sql, [
      accountData.name,
      accountData.account_type,
      accountData.account_subtype,
      accountData.category,
      accountData.description,
      accountData.account_number,
      accountData.institution,
      accountData.logo_url,
      accountData.balance || 0,
      accountData.credit_limit,
      accountData.interest_rate,
      accountData.monthly_fee || 0, // Keep for backward compatibility
      accountData.fee_amount || 0,
      accountData.fee_frequency,
      accountData.default_due_date,
      accountData.autopay_enabled ? 1 : 0,
      accountData.autopay_account,
      accountData.autopay_amount_type || 'minimum',
      accountData.flow_type || 'outgoing',
      accountData.payment_schedule || 'monthly',
      accountData.payment_frequency || 1,
      accountData.website_url,
      accountData.phone_number,
      accountData.notes,
      accountData.priority || 0,
      id
    ]);
  }

  async updateAccountField(id, field, value) {
    // Validate the field name to prevent SQL injection
    const allowedFields = [
      'name', 'account_type', 'account_subtype', 'category', 'description',
      'account_number', 'institution', 'logo_url', 'balance', 'credit_limit',
      'interest_rate', 'monthly_fee', 'fee_amount', 'fee_frequency', 'default_due_date', 'autopay_enabled', 'autopay_account',
      'autopay_amount_type', 'flow_type', 'payment_schedule', 'payment_frequency',
      'website_url', 'phone_number', 'notes', 'priority'
    ];
    
    if (!allowedFields.includes(field)) {
      throw new Error(`Invalid field name: ${field}`);
    }
    
    // Check if updated_at column exists
    const accountsInfo = await this.all("PRAGMA table_info(accounts)");
    const hasUpdatedAt = accountsInfo.some(col => col.name === 'updated_at');
    
    const sql = hasUpdatedAt 
      ? `UPDATE accounts SET ${field} = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
      : `UPDATE accounts SET ${field} = ? WHERE id = ?`;
    
    return await this.run(sql, [value, id]);
  }

  async archiveAccount(id) {
    return await this.run(`
      UPDATE accounts 
      SET is_archived = 1, archived_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [id]);
  }

  async restoreAccount(id) {
    return await this.run(`
      UPDATE accounts 
      SET is_archived = 0, archived_at = NULL, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [id]);
  }

  async deleteAccount(id) {
    // Check if account is used in expenses
    const expenseCount = await this.get('SELECT COUNT(*) as count FROM expenses WHERE item = (SELECT name FROM accounts WHERE id = ?)', [id]);
    if (expenseCount.count > 0) {
      throw new Error('Cannot delete account that has associated expenses. Archive it instead.');
    }
    
    return await this.run('DELETE FROM accounts WHERE id = ?', [id]);
  }

  async getSpendingTrends(period = '6months') {
    let dateFilter = '';
    switch (period) {
      case '3months':
        dateFilter = "AND created_at >= date('now', '-3 months')";
        break;
      case '6months':
        dateFilter = "AND created_at >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND created_at >= date('now', '-1 year')";
        break;
    }

    const sql = `
      SELECT 
        category,
        strftime('%Y-%m', created_at) as month,
        SUM(payment_amount) as total_amount,
        COUNT(*) as transaction_count
      FROM expenses 
      WHERE paid = 1 ${dateFilter}
      GROUP BY category, month
      ORDER BY month DESC, total_amount DESC
    `;

    return await this.all(sql);
  }

  async backup(filePath) {
    try {
      await fs.promises.copyFile(this.dbPath, filePath);
      return true;
    } catch (error) {
      console.error('Backup failed:', error);
      return false;
    }
  }

  // Monthly Reports Methods
  async createMonthlyReport(reportName, reportMonth, reportYear) {
    const sql = `
      INSERT INTO monthly_reports (report_name, report_month, report_year, status)
      VALUES (?, ?, ?, 'draft')
    `;
    return await this.run(sql, [reportName, reportMonth, reportYear]);
  }

  async getMonthlyReports() {
    return await this.all(`
      SELECT * FROM monthly_reports 
      WHERE is_archived = 0
      ORDER BY report_year DESC, 
      CASE report_month 
        WHEN 'January' THEN 1 WHEN 'February' THEN 2 WHEN 'March' THEN 3 
        WHEN 'April' THEN 4 WHEN 'May' THEN 5 WHEN 'June' THEN 6 
        WHEN 'July' THEN 7 WHEN 'August' THEN 8 WHEN 'September' THEN 9 
        WHEN 'October' THEN 10 WHEN 'November' THEN 11 WHEN 'December' THEN 12 
      END DESC
    `);
  }

  async getArchivedReports() {
    return await this.all(`
      SELECT * FROM monthly_reports 
      WHERE is_archived = 1
      ORDER BY archived_at DESC
    `);
  }

  async getLatestAccountBalances() {
    const query = `
      SELECT 
        e.item as account_name,
        e.current_balance,
        e.statement_balance,
        e.payment_amount,
        e.due_date,
        mr.report_month,
        mr.report_year,
        mr.created_at as report_date
      FROM expenses e
      INNER JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE e.report_id IN (
        SELECT mr2.id 
        FROM monthly_reports mr2 
        WHERE mr2.status = 'closed' 
        ORDER BY mr2.report_year DESC, 
                 CASE mr2.report_month 
                   WHEN 'January' THEN 1 WHEN 'February' THEN 2 WHEN 'March' THEN 3 
                   WHEN 'April' THEN 4 WHEN 'May' THEN 5 WHEN 'June' THEN 6 
                   WHEN 'July' THEN 7 WHEN 'August' THEN 8 WHEN 'September' THEN 9 
                   WHEN 'October' THEN 10 WHEN 'November' THEN 11 WHEN 'December' THEN 12 
                 END DESC 
        LIMIT 1
      )
      ORDER BY e.item
    `;
    
    return await this.all(query);
  }

  async getAccountBalanceFromLatestReport(accountName) {
    const query = `
      SELECT 
        e.current_balance,
        e.statement_balance,
        mr.report_month,
        mr.report_year
      FROM expenses e
      INNER JOIN monthly_reports mr ON e.report_id = mr.id
      WHERE e.item = ? 
        AND e.report_id IN (
          SELECT mr2.id 
          FROM monthly_reports mr2 
          WHERE mr2.status = 'closed' 
          ORDER BY mr2.report_year DESC, 
                   CASE mr2.report_month 
                     WHEN 'January' THEN 1 WHEN 'February' THEN 2 WHEN 'March' THEN 3 
                     WHEN 'April' THEN 4 WHEN 'May' THEN 5 WHEN 'June' THEN 6 
                     WHEN 'July' THEN 7 WHEN 'August' THEN 8 WHEN 'September' THEN 9 
                     WHEN 'October' THEN 10 WHEN 'November' THEN 11 WHEN 'December' THEN 12 
                   END DESC 
          LIMIT 1
        )
      ORDER BY e.created_at DESC
      LIMIT 1
    `;
    
    return await this.get(query, [accountName]);
  }

  async getMonthlyReport(reportId) {
    return await this.get('SELECT * FROM monthly_reports WHERE id = ?', [reportId]);
  }

  async updateMonthlyReport(reportId, updates) {
    const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(reportId);
    
    const sql = `UPDATE monthly_reports SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
    return await this.run(sql, values);
  }

  async closeMonthlyReport(reportId) {
    try {
      // First, update the report status
      await this.run(`
        UPDATE monthly_reports 
        SET status = 'closed', closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `, [reportId]);

      // Get the report details for history tracking
      const report = await this.get(`
        SELECT id, report_name, report_month, report_year, closed_at 
        FROM monthly_reports 
        WHERE id = ?
      `, [reportId]);

      if (!report) {
        throw new Error(`Report ${reportId} not found`);
      }

      // Create balance history for this report
      await this.createBalanceHistoryForReport(reportId);

      console.log(`✅ Report ${reportId} closed and balance history created`);
      return { success: true };

    } catch (error) {
      console.error('Error closing monthly report:', error);
      throw error;
    }
  }

  async reopenMonthlyReport(reportId) {
    try {
      console.log(`🔄 Reopening monthly report ${reportId}...`);
      
      // First, update the report status back to draft
      await this.run(`
        UPDATE monthly_reports 
        SET status = 'draft', closed_at = NULL, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `, [reportId]);

      // Get the report details
      const report = await this.get(`
        SELECT id, report_name, report_month, report_year 
        FROM monthly_reports 
        WHERE id = ?
      `, [reportId]);

      if (!report) {
        throw new Error(`Report ${reportId} not found`);
      }

      // Remove account transactions created when this report was closed
      // This prevents duplicates when the report is closed again
      const deletedTransactions = await this.run(`
        DELETE FROM account_transactions 
        WHERE transaction_type = 'balance_update'
          AND description LIKE ?
      `, [`%${report.report_name}%`]);

      console.log(`🗑️ Removed ${deletedTransactions.changes} account transactions for report ${reportId}`);
      console.log(`✅ Report ${reportId} reopened successfully`);
      
      return { 
        success: true, 
        transactionsRemoved: deletedTransactions.changes 
      };

    } catch (error) {
      console.error('Error reopening monthly report:', error);
      throw error;
    }
  }

  async createBalanceHistoryForReport(reportId) {
    try {
      console.log(`🔍 Creating balance history for report ID: ${reportId}`);
      
      // Get the report details
      const report = await this.get(`
        SELECT id, report_name, report_month, report_year, closed_at, created_at 
        FROM monthly_reports 
        WHERE id = ?
      `, [reportId]);

      if (!report) {
        console.error(`❌ Report ${reportId} not found`);
        throw new Error(`Report ${reportId} not found`);
      }

      console.log(`📋 Report found: ${report.report_name} (${report.report_month} ${report.report_year})`);

      // Use the same approach as the analytics system - get all expenses first, then filter
      const allExpenses = await this.all(`
        SELECT e.id, e.item, e.current_balance, e.statement_balance, e.payment_amount, 
               a.id as account_id, a.name as account_name, a.flow_type
        FROM expenses e
        LEFT JOIN accounts a ON e.item = a.name
        WHERE e.report_id = ?
      `, [reportId]);

      console.log(`📊 Found ${allExpenses.length} total expenses in report ${reportId}:`);
      allExpenses.forEach(expense => {
        console.log(`  - ${expense.item}: current_balance=${expense.current_balance}, account_id=${expense.account_id}, flow_type=${expense.flow_type}`);
      });

      // Filter for incoming accounts with current_balance (same logic as analytics)
      const accountBalances = allExpenses.filter(expense => {
        return expense.account_id && 
               expense.flow_type === 'incoming' &&
               expense.current_balance && 
               expense.current_balance !== 'N/A' && 
               expense.current_balance !== '' &&
               parseFloat(expense.current_balance) > 0;
      });

      console.log(`💰 Found ${accountBalances.length} accounts with balances in report ${reportId}:`);
      accountBalances.forEach(balance => {
        console.log(`  - ${balance.item}: $${balance.current_balance} (Account ID: ${balance.account_id})`);
      });

      if (accountBalances.length === 0) {
        console.warn(`⚠️ No account balances found in report ${reportId}`);
        return 0;
      }

      // Create balance history entries for each account
      let createdCount = 0;
      for (const balance of accountBalances) {
        // Use current_balance if available, otherwise statement_balance
        const balanceAmount = parseFloat(balance.current_balance) || parseFloat(balance.statement_balance) || 0;
        
        // Check if balance history already exists for this account and report
        const existingHistory = await this.get(`
          SELECT id FROM account_transactions 
          WHERE account_id = ? 
            AND transaction_type = 'balance_update'
            AND description LIKE ?
        `, [balance.account_id, `%${report.report_name}%`]);

        if (!existingHistory) {
          console.log(`📊 Creating balance history entry for ${balance.item}...`);
          
          const transactionData = {
            account_id: balance.account_id,
            transaction_type: 'balance_update',
            amount: 0, // No transaction amount, just balance tracking
            description: `Balance from ${report.report_name} (${report.report_month} ${report.report_year})`,
            transaction_date: report.closed_at || report.created_at || new Date().toISOString(),
            balance_after: balanceAmount,
            report_date: `${report.report_year}-${String(this.getMonthNumber(report.report_month)).padStart(2, '0')}-01`
          };
          
          console.log(`💾 Transaction data:`, transactionData);
          
          await this.addAccountTransaction(transactionData);
          createdCount++;

          console.log(`✅ Balance history created: ${balance.item} = $${balanceAmount}`);
        } else {
          console.log(`⏭️ Balance history already exists for: ${balance.item} (ID: ${existingHistory.id})`);
        }
      }

      console.log(`🎯 Created ${createdCount} new balance history entries for report ${reportId}`);
      return createdCount;
    } catch (error) {
      console.error(`❌ Error creating balance history for report ${reportId}:`, error);
      throw error;
    }
  }

  async backfillAllBalanceHistory() {
    try {
      console.log('🔄 Starting balance history backfill for all closed reports...');
      
      // First, let's debug what we have
      console.log('🔍 DEBUG: Checking database structure...');
      
      // Check closed reports
      const closedReports = await this.all(`
        SELECT id, report_name, report_month, report_year, closed_at, created_at, status
        FROM monthly_reports 
        WHERE status = 'closed' 
          AND is_archived != 1 
        ORDER BY created_at ASC
      `);

      console.log(`📋 Found ${closedReports.length} closed reports:`);
      closedReports.forEach(report => {
        console.log(`  - ID: ${report.id}, Name: ${report.report_name}, Status: ${report.status}`);
      });

      if (closedReports.length === 0) {
        console.warn('❌ No closed reports found!');
        return { success: false, error: 'No closed reports found' };
      }

      // Check expenses in first report using the same approach as analytics fallback
      const firstReport = closedReports[0];
      console.log(`🔍 DEBUG: Checking expenses in report ${firstReport.id} (${firstReport.report_name})...`);
      
      // Use the same data loading approach as the analytics fallback
      const allExpenses = await this.getExpenses();
      const allAccounts = await this.getAccounts();
      const allReports = await this.getMonthlyReports();
      
      console.log(`📊 Total data loaded: ${allExpenses.length} expenses, ${allAccounts.length} accounts, ${allReports.length} reports`);
      
      // Filter expenses for this specific report
      const reportExpenses = allExpenses.filter(expense => expense.report_id === firstReport.id);
      console.log(`💰 Found ${reportExpenses.length} expenses in report ${firstReport.id}:`);
      reportExpenses.forEach(expense => {
        const account = allAccounts.find(acc => acc.name === expense.item);
        console.log(`  - Item: ${expense.item}, Current Balance: ${expense.current_balance}, Account Flow: ${account ? account.flow_type : 'NOT FOUND'}`);
      });

      let totalAccountsProcessed = 0;
      
      for (const report of closedReports) {
        console.log(`📊 Processing report: ${report.report_name} (ID: ${report.id})`);
        const accountCount = await this.createBalanceHistoryForReportUsingFallback(report.id, allExpenses, allAccounts);
        totalAccountsProcessed += accountCount;
      }

      console.log(`✅ Backfill complete! Processed ${totalAccountsProcessed} account balance entries from ${closedReports.length} reports`);
      return { 
        success: true, 
        reportsProcessed: closedReports.length, 
        accountEntriesCreated: totalAccountsProcessed 
      };

    } catch (error) {
      console.error('Error during balance history backfill:', error);
      throw error;
    }
  }

  async createBalanceHistoryForReportUsingFallback(reportId, allExpenses, allAccounts) {
    try {
      console.log(`🔍 Creating balance history for report ID: ${reportId} using fallback method`);
      
      // Get the report details
      const report = await this.get(`
        SELECT id, report_name, report_month, report_year, closed_at, created_at 
        FROM monthly_reports 
        WHERE id = ?
      `, [reportId]);

      if (!report) {
        console.error(`❌ Report ${reportId} not found`);
        return 0;
      }

      console.log(`📋 Report found: ${report.report_name} (${report.report_month} ${report.report_year})`);

      // Filter expenses for this report (same as analytics fallback)
      const reportExpenses = allExpenses.filter(expense => expense.report_id === reportId);
      console.log(`📊 Found ${reportExpenses.length} expenses in report ${reportId}`);

      // Create account flow map (same as analytics)
      const accountFlowMap = {};
      allAccounts.forEach(account => {
        accountFlowMap[account.name] = account.flow_type || 'outgoing';
      });

      // Filter for accounts with current_balance or statement_balance (not just incoming accounts)
      const accountBalances = reportExpenses.filter(expense => {
        const account = allAccounts.find(acc => acc.name === expense.item);
        if (!account) return false;
        
        // Check if expense has any balance data (current_balance or statement_balance)
        const hasCurrentBalance = expense.current_balance && 
                                 expense.current_balance !== 'N/A' && 
                                 expense.current_balance !== '' &&
                                 parseFloat(expense.current_balance) !== 0;
                                 
        const hasStatementBalance = expense.statement_balance && 
                                   expense.statement_balance !== 'N/A' && 
                                   expense.statement_balance !== '' &&
                                   parseFloat(expense.statement_balance) !== 0;
        
        const hasBalance = hasCurrentBalance || hasStatementBalance;
        
        console.log(`  - ${expense.item}: flow_type=${account.flow_type}, current_balance=${expense.current_balance}, statement_balance=${expense.statement_balance}, hasBalance=${hasBalance}`);
        
        return hasBalance;
      });

      console.log(`💰 Found ${accountBalances.length} incoming accounts with balances:`);
      accountBalances.forEach(balance => {
        const account = allAccounts.find(acc => acc.name === balance.item);
        console.log(`  - ${balance.item}: $${balance.current_balance} (Account ID: ${account ? account.id : 'NOT FOUND'})`);
      });

      if (accountBalances.length === 0) {
        console.warn(`⚠️ No incoming account balances found in report ${reportId}`);
        return 0;
      }

      // Create balance history entries for each account
      let createdCount = 0;
      for (const balance of accountBalances) {
        const account = allAccounts.find(acc => acc.name === balance.item);
        if (!account) {
          console.warn(`⚠️ Account not found for item: ${balance.item}`);
          continue;
        }

        // Use current_balance if available, otherwise statement_balance
        const balanceAmount = parseFloat(balance.current_balance) || parseFloat(balance.statement_balance) || 0;
        
        // Check if balance history already exists for this account and report
        const existingHistory = await this.get(`
          SELECT id FROM account_transactions 
          WHERE account_id = ? 
            AND transaction_type = 'balance_update'
            AND description LIKE ?
        `, [account.id, `%${report.report_name}%`]);

        if (!existingHistory) {
          console.log(`📊 Creating balance history entry for ${balance.item}...`);
          
          const transactionData = {
            account_id: account.id,
            transaction_type: 'balance_update',
            amount: 0, // No transaction amount, just balance tracking
            description: `Balance from ${report.report_name} (${report.report_month} ${report.report_year})`,
            transaction_date: report.closed_at || report.created_at || new Date().toISOString(),
            balance_after: balanceAmount,
            report_date: `${report.report_year}-${String(this.getMonthNumber(report.report_month)).padStart(2, '0')}-01`
          };
          
          console.log(`💾 Transaction data:`, transactionData);
          
          await this.addAccountTransaction(transactionData);
          createdCount++;

          console.log(`✅ Balance history created: ${balance.item} = $${balanceAmount}`);
        } else {
          console.log(`⏭️ Balance history already exists for: ${balance.item} (ID: ${existingHistory.id})`);
        }
      }

      console.log(`🎯 Created ${createdCount} new balance history entries for report ${reportId}`);
      return createdCount;
    } catch (error) {
      console.error(`❌ Error creating balance history for report ${reportId}:`, error);
      throw error;
    }
  }

  async deleteMonthlyReport(reportId) {
    // First, delete all expenses associated with this report
    await this.run('DELETE FROM expenses WHERE report_id = ?', [reportId]);
    // Then delete the report
    return await this.run('DELETE FROM monthly_reports WHERE id = ?', [reportId]);
  }

  async archiveMonthlyReport(reportId) {
    return await this.run(`
      UPDATE monthly_reports 
      SET is_archived = 1, archived_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [reportId]);
  }

  async restoreMonthlyReport(reportId) {
    return await this.run(`
      UPDATE monthly_reports 
      SET is_archived = 0, archived_at = NULL, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [reportId]);
  }

  async permanentlyDeleteReport(reportId) {
    // First, remove report_id from associated expenses
    await this.run('UPDATE expenses SET report_id = NULL WHERE report_id = ?', [reportId]);
    // Then permanently delete the report
    return await this.run('DELETE FROM monthly_reports WHERE id = ?', [reportId]);
  }

  async getExpensesByReport(reportId) {
    const sql = `
      SELECT e.*, c.color as category_color 
      FROM expenses e 
      LEFT JOIN categories c ON e.category = c.name 
      WHERE e.report_id = ?
      ORDER BY e.due_date ASC, e.created_at DESC
    `;
    return await this.all(sql, [reportId]);
  }

  async updateReportStats(reportId) {
    const expenses = await this.getExpensesByReport(reportId);
    
    // Get all accounts to filter out income accounts from expense calculations
    const accounts = await this.getAccounts();
    const accountsMap = {};
    accounts.forEach(acc => {
      accountsMap[acc.name] = acc;
    });
    
    // Filter out income accounts from expense calculations
    const expenseEntries = expenses.filter(exp => {
      const account = accountsMap[exp.item];
      return !account || account.flow_type !== 'incoming';
    });
    
    const totalAmount = expenseEntries.reduce((sum, exp) => sum + exp.payment_amount, 0);
    const paidAmount = expenseEntries.filter(exp => exp.paid).reduce((sum, exp) => sum + exp.payment_amount, 0);
    const pendingAmount = totalAmount - paidAmount;
    const expenseCount = expenseEntries.length;

    return await this.updateMonthlyReport(reportId, {
      total_amount: totalAmount,
      paid_amount: paidAmount,
      pending_amount: pendingAmount,
      expense_count: expenseCount
    });
  }

  // Quick Entry Templates Methods
  async createQuickEntryTemplate(templateName, description = '') {
    const sql = `
      INSERT INTO quick_entry_templates (template_name, description)
      VALUES (?, ?)
    `;
    return await this.run(sql, [templateName, description]);
  }

  async getQuickEntryTemplates() {
    return await this.all(`
      SELECT * FROM quick_entry_templates 
      ORDER BY is_default DESC, template_name ASC
    `);
  }

  async getQuickEntryTemplate(templateId) {
    return await this.get('SELECT * FROM quick_entry_templates WHERE id = ?', [templateId]);
  }

  async updateQuickEntryTemplate(templateId, updates) {
    const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(templateId);
    
    const sql = `UPDATE quick_entry_templates SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
    return await this.run(sql, values);
  }

  async deleteQuickEntryTemplate(templateId) {
    // Template items will be deleted automatically due to CASCADE
    return await this.run('DELETE FROM quick_entry_templates WHERE id = ?', [templateId]);
  }

  async setDefaultTemplate(templateId) {
    // First, remove default from all templates
    await this.run('UPDATE quick_entry_templates SET is_default = 0');
    // Then set the new default
    return await this.run('UPDATE quick_entry_templates SET is_default = 1 WHERE id = ?', [templateId]);
  }

  async addTemplateItem(templateId, accountName, category, sortOrder = 0) {
    const sql = `
      INSERT INTO template_items (template_id, account_name, category, sort_order)
      VALUES (?, ?, ?, ?)
    `;
    return await this.run(sql, [templateId, accountName, category, sortOrder]);
  }

  async getTemplateItems(templateId) {
    return await this.all(`
      SELECT * FROM template_items 
      WHERE template_id = ? 
      ORDER BY sort_order ASC, account_name ASC
    `, [templateId]);
  }

  async updateTemplateItem(itemId, updates) {
    const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(itemId);
    
    const sql = `UPDATE template_items SET ${fields} WHERE id = ?`;
    return await this.run(sql, values);
  }

  async deleteTemplateItem(itemId) {
    return await this.run('DELETE FROM template_items WHERE id = ?', [itemId]);
  }

  async clearTemplateItems(templateId) {
    return await this.run('DELETE FROM template_items WHERE template_id = ?', [templateId]);
  }

  // Account Transaction Methods
  async getAccountTransactions(accountId) {
    const sql = `
      SELECT * FROM account_transactions 
      WHERE account_id = ? 
      ORDER BY transaction_date DESC, created_at DESC
      LIMIT 100
    `;
    return await this.all(sql, [accountId]);
  }

  async addAccountTransaction(transactionData) {
    const sql = `
      INSERT INTO account_transactions (
        account_id, transaction_type, amount, description, 
        transaction_date, balance_after, report_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    return await this.run(sql, [
      transactionData.account_id,
      transactionData.transaction_type,
      transactionData.amount,
      transactionData.description,
      transactionData.transaction_date,
      transactionData.balance_after,
      transactionData.report_date || null
    ]);
  }

  async updateAccountTransaction(id, transactionData) {
    const sql = `
      UPDATE account_transactions SET 
        transaction_type = ?, amount = ?, description = ?, 
        transaction_date = ?, balance_after = ?
      WHERE id = ?
    `;
    
    return await this.run(sql, [
      transactionData.transaction_type,
      transactionData.amount,
      transactionData.description,
      transactionData.transaction_date,
      transactionData.balance_after,
      id
    ]);
  }

  async deleteAccountTransaction(id) {
    return await this.run('DELETE FROM account_transactions WHERE id = ?', [id]);
  }

  // Account Balance History Methods
  async getAccountBalanceHistory(accountId, period = '6months') {
    let dateFilter = '';
    switch (period) {
      case '6months':
        dateFilter = "AND transaction_date >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND transaction_date >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND transaction_date >= date('now', '-2 years')";
        break;
    }

    const sql = `
      SELECT 
        id,
        transaction_date,
        balance_after,
        description,
        created_at
      FROM account_transactions 
      WHERE account_id = ? 
        AND transaction_type = 'balance_update'
        ${dateFilter}
      ORDER BY transaction_date ASC
    `;
    
    return await this.all(sql, [accountId]);
  }

  // Statement Upload Methods
  async addStatementUpload(accountId, fileName, fileSize, transactionCount) {
    const sql = `
      INSERT INTO statement_uploads (
        account_id, file_name, file_size, transaction_count, upload_date
      ) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `;
    
    return await this.run(sql, [accountId, fileName, fileSize, transactionCount]);
  }

  async getStatementUploads(accountId) {
    const sql = `
      SELECT * FROM statement_uploads 
      WHERE account_id = ? 
      ORDER BY upload_date DESC
    `;
    return await this.all(sql, [accountId]);
  }

  // Analytics Methods - Delegate to analytics extension
  async getCashFlowAnalytics(filters = {}) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getCashFlowAnalytics(filters);
  }

  async getSubscriptionAnalytics(filters = {}) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getSubscriptionAnalytics(filters);
  }

  async getCategoryTrendAnalytics(filters = {}) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getCategoryTrendAnalytics(filters);
  }

  async getAccountPerformanceAnalytics(filters = {}) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getAccountPerformanceAnalytics(filters);
  }

  async getMonthlyReportComparison(reportId1, reportId2) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getMonthlyReportComparison(reportId1, reportId2);
  }

  async getFinancialHealthMetrics(filters = {}) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getFinancialHealthMetrics(filters);
  }

  async getPredictiveAnalyticsData(filters = {}) {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getPredictiveAnalyticsData(filters);
  }

  async getAccountBalanceHistory(accountName, period = '1year') {
    if (!this.analytics) {
      throw new Error('Analytics extension not initialized');
    }
    return await this.analytics.getAccountBalanceHistory(accountName, period);
  }

  // Data Management Methods
  async cleanupAccountTransactions() {
    try {
      console.log('🧹 Starting account transactions cleanup...');
      
      // First, let's check if the table exists and what data is in it
      const tableInfo = await this.all("PRAGMA table_info(account_transactions)");
      console.log('📋 Account transactions table structure:', tableInfo);
      
      // Get count of transactions before deletion for reporting
      const countResult = await this.get('SELECT COUNT(*) as count FROM account_transactions');
      const totalCount = countResult ? countResult.count : 0;
      
      console.log(`📊 Found ${totalCount} account transactions to delete`);
      
      if (totalCount === 0) {
        console.log('ℹ️ No account transactions found to delete');
        return {
          success: true,
          deletedCount: 0,
          message: 'No account transactions found to delete'
        };
      }
      
      // Show a sample of what we're about to delete
      const sampleData = await this.all('SELECT * FROM account_transactions LIMIT 5');
      console.log('📋 Sample account transactions to be deleted:', sampleData);
      
      // Delete all account transactions
      const deleteResult = await this.run('DELETE FROM account_transactions');
      console.log('🗑️ Delete operation result:', deleteResult);
      
      // Verify deletion worked
      const countAfter = await this.get('SELECT COUNT(*) as count FROM account_transactions');
      const remainingCount = countAfter ? countAfter.count : 0;
      
      console.log(`📊 Remaining account transactions after deletion: ${remainingCount}`);
      
      if (remainingCount > 0) {
        console.warn(`⚠️ Warning: ${remainingCount} transactions still remain after deletion`);
      }
      
      console.log('✅ Account transactions cleanup completed');
      
      return {
        success: true,
        deletedCount: totalCount,
        remainingCount: remainingCount,
        message: `Successfully deleted ${totalCount} account transaction records. ${remainingCount} remaining.`
      };
      
    } catch (error) {
      console.error('❌ Account transactions cleanup failed:', error);
      return {
        success: false,
        error: error.message,
        deletedCount: 0
      };
    }
  }

  // Clean up ALL expenses (including orphaned ones)
  async cleanupAllExpenses() {
    try {
      console.log('🧹 Starting ALL expenses cleanup...');
      
      // Get count of expenses before deletion for reporting
      const countResult = await this.get('SELECT COUNT(*) as count FROM expenses');
      const totalCount = countResult ? countResult.count : 0;
      
      console.log(`📊 Found ${totalCount} expenses to delete`);
      
      if (totalCount === 0) {
        console.log('ℹ️ No expenses found to delete');
        return {
          success: true,
          deletedCount: 0,
          message: 'No expenses found to delete'
        };
      }
      
      // Show breakdown of expenses by report_id status
      const orphanedCount = await this.get('SELECT COUNT(*) as count FROM expenses WHERE report_id IS NULL');
      const linkedCount = await this.get('SELECT COUNT(*) as count FROM expenses WHERE report_id IS NOT NULL');
      
      console.log(`📊 Expense breakdown:`);
      console.log(`  - Orphaned (no report_id): ${orphanedCount.count}`);
      console.log(`  - Linked to reports: ${linkedCount.count}`);
      
      // Show a sample of what we're about to delete
      const sampleData = await this.all('SELECT id, item, report_id, created_at FROM expenses LIMIT 5');
      console.log('📋 Sample expenses to be deleted:', sampleData);
      
      // Delete ALL expenses (including orphaned ones)
      const deleteResult = await this.run('DELETE FROM expenses');
      console.log('🗑️ Delete operation result:', deleteResult);
      
      // Verify deletion worked
      const countAfter = await this.get('SELECT COUNT(*) as count FROM expenses');
      const remainingCount = countAfter ? countAfter.count : 0;
      
      console.log(`📊 Remaining expenses after deletion: ${remainingCount}`);
      
      if (remainingCount > 0) {
        console.warn(`⚠️ Warning: ${remainingCount} expenses still remain after deletion`);
      }
      
      console.log('✅ ALL expenses cleanup completed');
      
      return {
        success: true,
        deletedCount: totalCount,
        orphanedCount: orphanedCount.count,
        linkedCount: linkedCount.count,
        remainingCount: remainingCount,
        message: `Successfully deleted ${totalCount} expense records (${orphanedCount.count} orphaned + ${linkedCount.count} linked). ${remainingCount} remaining.`
      };
      
    } catch (error) {
      console.error('❌ ALL expenses cleanup failed:', error);
      return {
        success: false,
        error: error.message,
        deletedCount: 0
      };
    }
  }

  // Diagnostic method to check account transactions
  async debugAccountTransactions() {
    try {
      console.log('🔍 Debugging account transactions...');
      
      // Check table structure
      const tableInfo = await this.all("PRAGMA table_info(account_transactions)");
      console.log('📋 Table structure:', tableInfo);
      
      // Get total count
      const countResult = await this.get('SELECT COUNT(*) as count FROM account_transactions');
      const totalCount = countResult ? countResult.count : 0;
      console.log(`📊 Total account transactions: ${totalCount}`);
      
      // Get sample data
      const sampleData = await this.all('SELECT * FROM account_transactions LIMIT 10');
      console.log('📋 Sample data:', sampleData);
      
      // Get count by transaction type
      const typeBreakdown = await this.all(`
        SELECT transaction_type, COUNT(*) as count 
        FROM account_transactions 
        GROUP BY transaction_type
      `);
      console.log('📊 Breakdown by type:', typeBreakdown);
      
      return {
        success: true,
        totalCount,
        sampleData,
        typeBreakdown,
        tableInfo
      };
      
    } catch (error) {
      console.error('❌ Debug failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

module.exports = Database;