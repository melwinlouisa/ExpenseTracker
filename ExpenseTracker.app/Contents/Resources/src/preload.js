const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Expense operations
  getExpenses: (filters) => ipcRenderer.invoke('get-expenses', filters),
  addExpense: (expense) => ipcRenderer.invoke('add-expense', expense),
  createExpense: (expenseData) => ipcRenderer.invoke('create-expense', expenseData), // Bulk import
  updateExpense: (id, expense) => ipcRenderer.invoke('update-expense', id, expense),
  deleteExpense: (id) => ipcRenderer.invoke('delete-expense', id),
  
  // Categories
  getCategories: () => ipcRenderer.invoke('get-categories'),
  addCategory: (name, color) => ipcRenderer.invoke('add-category', name, color),
  
  // Accounts
  getAccounts: (includeArchived) => ipcRenderer.invoke('get-accounts', includeArchived),
  getAccountById: (id) => ipcRenderer.invoke('get-account-by-id', id),
  addAccount: (accountData) => ipcRenderer.invoke('add-account', accountData),
  createAccount: (accountData) => ipcRenderer.invoke('create-account', accountData), // Bulk import
  updateAccount: (id, accountData) => ipcRenderer.invoke('update-account', id, accountData),
  updateAccountField: (id, field, value) => ipcRenderer.invoke('update-account-field', id, field, value),
  archiveAccount: (id) => ipcRenderer.invoke('archive-account', id),
  restoreAccount: (id) => ipcRenderer.invoke('restore-account', id),
  deleteAccount: (id) => ipcRenderer.invoke('delete-account', id),
  getArchivedAccounts: () => ipcRenderer.invoke('get-archived-accounts'),
  
  // Analytics
  getSpendingTrends: (period) => ipcRenderer.invoke('get-spending-trends', period),
  
  // Backup
  backupData: () => ipcRenderer.invoke('backup-data'),
  
  // Monthly Reports
  createMonthlyReport: (reportName, reportMonth, reportYear) => ipcRenderer.invoke('create-monthly-report', reportName, reportMonth, reportYear),
  getMonthlyReports: () => ipcRenderer.invoke('get-monthly-reports'),
  getMonthlyReport: (reportId) => ipcRenderer.invoke('get-monthly-report', reportId),
  updateMonthlyReport: (reportId, updates) => ipcRenderer.invoke('update-monthly-report', reportId, updates),
  updateReportStatistics: (reportId) => ipcRenderer.invoke('update-report-statistics', reportId),
  query: (sql, params) => ipcRenderer.invoke('database-query', sql, params),
  closeMonthlyReport: (reportId) => ipcRenderer.invoke('close-monthly-report', reportId),
  reopenMonthlyReport: (reportId) => ipcRenderer.invoke('reopen-monthly-report', reportId),
  backfillBalanceHistory: () => ipcRenderer.invoke('backfill-balance-history'),
  cleanupAccountTransactions: () => ipcRenderer.invoke('cleanup-account-transactions'),
  cleanupAllExpenses: () => ipcRenderer.invoke('cleanup-all-expenses'),
  debugAccountTransactions: () => ipcRenderer.invoke('debug-account-transactions'),
  updateBalanceHistoryDates: () => ipcRenderer.invoke('update-balance-history-dates'),
  debugAccountData: () => ipcRenderer.invoke('debug-account-data'),
  deleteMonthlyReport: (reportId) => ipcRenderer.invoke('delete-monthly-report', reportId),
  archiveMonthlyReport: (reportId) => ipcRenderer.invoke('archive-monthly-report', reportId),
  getArchivedReports: () => ipcRenderer.invoke('get-archived-reports'),
  restoreMonthlyReport: (reportId) => ipcRenderer.invoke('restore-monthly-report', reportId),
  permanentlyDeleteReport: (reportId) => ipcRenderer.invoke('permanently-delete-report', reportId),
  getExpensesByReport: (reportId) => ipcRenderer.invoke('get-expenses-by-report', reportId),
  updateReportStats: (reportId) => ipcRenderer.invoke('update-report-stats', reportId),
  
  // Quick Entry Templates
  createQuickEntryTemplate: (templateName, description) => ipcRenderer.invoke('create-quick-entry-template', templateName, description),
  getQuickEntryTemplates: () => ipcRenderer.invoke('get-quick-entry-templates'),
  getQuickEntryTemplate: (templateId) => ipcRenderer.invoke('get-quick-entry-template', templateId),
  updateQuickEntryTemplate: (templateId, updates) => ipcRenderer.invoke('update-quick-entry-template', templateId, updates),
  deleteQuickEntryTemplate: (templateId) => ipcRenderer.invoke('delete-quick-entry-template', templateId),
  setDefaultTemplate: (templateId) => ipcRenderer.invoke('set-default-template', templateId),
  addTemplateItem: (templateId, accountName, category, sortOrder) => ipcRenderer.invoke('add-template-item', templateId, accountName, category, sortOrder),
  getTemplateItems: (templateId) => ipcRenderer.invoke('get-template-items', templateId),
  updateTemplateItem: (itemId, updates) => ipcRenderer.invoke('update-template-item', itemId, updates),
  deleteTemplateItem: (itemId) => ipcRenderer.invoke('delete-template-item', itemId),
  clearTemplateItems: (templateId) => ipcRenderer.invoke('clear-template-items', templateId),
  
  // Account balance methods
  getLatestAccountBalances: () => ipcRenderer.invoke('get-latest-account-balances'),
  getAccountBalanceFromLatestReport: (accountName) => ipcRenderer.invoke('get-account-balance-from-latest-report', accountName),
  
  // Account Transaction methods
  getAccountTransactions: (accountId) => ipcRenderer.invoke('get-account-transactions', accountId),
  addAccountTransaction: (transactionData) => ipcRenderer.invoke('add-account-transaction', transactionData),
  createAccountTransaction: (transactionData) => ipcRenderer.invoke('create-account-transaction', transactionData), // Bulk import
  updateAccountTransaction: (id, transactionData) => ipcRenderer.invoke('update-account-transaction', id, transactionData),
  deleteAccountTransaction: (id) => ipcRenderer.invoke('delete-account-transaction', id),
  getAccountBalanceHistory: (accountId, period) => ipcRenderer.invoke('get-account-balance-history', accountId, period),
  
  // Statement Upload methods
  addStatementUpload: (accountId, fileName, fileSize, transactionCount) => ipcRenderer.invoke('add-statement-upload', accountId, fileName, fileSize, transactionCount),
  getStatementUploads: (accountId) => ipcRenderer.invoke('get-statement-uploads', accountId),
  
  // Debug methods
  checkAccountsTableStructure: () => ipcRenderer.invoke('check-accounts-table-structure'),
  
  // Logo fetching
  fetchAccountLogo: (websiteUrl) => ipcRenderer.invoke('fetch-account-logo', websiteUrl)
});