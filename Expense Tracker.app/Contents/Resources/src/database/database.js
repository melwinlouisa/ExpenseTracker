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
    return await this.run(`
      UPDATE monthly_reports 
      SET status = 'closed', closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `, [reportId]);
  }

  async deleteMonthlyReport(reportId) {
    // First, remove report_id from associated expenses
    await this.run('UPDATE expenses SET report_id = NULL WHERE report_id = ?', [reportId]);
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
        transaction_date, balance_after
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    return await this.run(sql, [
      transactionData.account_id,
      transactionData.transaction_type,
      transactionData.amount,
      transactionData.description,
      transactionData.transaction_date,
      transactionData.balance_after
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
        dateFilter = "AND created_at >= date('now', '-6 months')";
        break;
      case '1year':
        dateFilter = "AND created_at >= date('now', '-1 year')";
        break;
      case '2years':
        dateFilter = "AND created_at >= date('now', '-2 years')";
        break;
    }

    const sql = `
      SELECT 
        strftime('%Y-%m', created_at) as month,
        AVG(balance_after) as avg_balance,
        MIN(balance_after) as min_balance,
        MAX(balance_after) as max_balance
      FROM account_transactions 
      WHERE account_id = ? ${dateFilter}
      GROUP BY month
      ORDER BY month ASC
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

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

module.exports = Database;