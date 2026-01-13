const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const Database = require('./database/database');

let mainWindow;
let database;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    show: false
  });

  mainWindow.loadFile('src/renderer/index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(async () => {
  try {
    // Initialize database
    database = new Database();
    await database.initialize();
    console.log('Database initialized successfully');
    
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  } catch (error) {
    console.error('Failed to initialize application:', error);
    // Show error dialog
    const { dialog } = require('electron');
    dialog.showErrorBox('Database Error', 
      'Failed to initialize database. The app may not work properly.\n\nError: ' + error.message);
    createWindow(); // Still create window so user can see the error
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for database operations
ipcMain.handle('get-expenses', async (event, filters) => {
  return await database.getExpenses(filters);
});

ipcMain.handle('add-expense', async (event, expense) => {
  return await database.addExpense(expense);
});

// Bulk import specific method for creating expenses
ipcMain.handle('create-expense', async (event, expenseData) => {
  return await database.addExpense(expenseData);
});

ipcMain.handle('update-expense', async (event, id, expense) => {
  return await database.updateExpense(id, expense);
});

ipcMain.handle('delete-expense', async (event, id) => {
  return await database.deleteExpense(id);
});

ipcMain.handle('get-categories', async () => {
  return await database.getCategories();
});

ipcMain.handle('add-category', async (event, name, color) => {
  return await database.addCategory(name, color);
});

ipcMain.handle('get-accounts', async (event, includeArchived = false) => {
  return await database.getAccounts(includeArchived);
});

ipcMain.handle('get-account-by-id', async (event, id) => {
  return await database.getAccountById(id);
});

ipcMain.handle('add-account', async (event, accountData) => {
  return await database.addAccount(accountData);
});

// Bulk import specific method for creating accounts
ipcMain.handle('create-account', async (event, accountData) => {
  return await database.addAccount(accountData);
});

ipcMain.handle('update-account', async (event, id, accountData) => {
  return await database.updateAccount(id, accountData);
});

ipcMain.handle('update-account-field', async (event, id, field, value) => {
  return await database.updateAccountField(id, field, value);
});

ipcMain.handle('archive-account', async (event, id) => {
  return await database.archiveAccount(id);
});

ipcMain.handle('restore-account', async (event, id) => {
  return await database.restoreAccount(id);
});

ipcMain.handle('delete-account', async (event, id) => {
  return await database.deleteAccount(id);
});

ipcMain.handle('get-archived-accounts', async () => {
  return await database.getArchivedAccounts();
});

ipcMain.handle('get-spending-trends', async (event, period) => {
  return await database.getSpendingTrends(period);
});

ipcMain.handle('backup-data', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: `expense-backup-${new Date().toISOString().split('T')[0]}.db`,
    filters: [{ name: 'Database', extensions: ['db'] }]
  });
  
  if (!result.canceled) {
    return await database.backup(result.filePath);
  }
  return false;
});

// Monthly Reports IPC handlers
ipcMain.handle('create-monthly-report', async (event, reportName, reportMonth, reportYear) => {
  return await database.createMonthlyReport(reportName, reportMonth, reportYear);
});

ipcMain.handle('get-monthly-reports', async () => {
  return await database.getMonthlyReports();
});

ipcMain.handle('get-monthly-report', async (event, reportId) => {
  return await database.getMonthlyReport(reportId);
});

ipcMain.handle('update-monthly-report', async (event, reportId, updates) => {
  return await database.updateMonthlyReport(reportId, updates);
});

ipcMain.handle('update-report-statistics', async (event, reportId) => {
  return await database.updateReportStats(reportId);
});

ipcMain.handle('database-query', async (event, sql, params = []) => {
  return await database.all(sql, params);
});

ipcMain.handle('close-monthly-report', async (event, reportId) => {
  return await database.closeMonthlyReport(reportId);
});

ipcMain.handle('reopen-monthly-report', async (event, reportId) => {
  return await database.reopenMonthlyReport(reportId);
});

ipcMain.handle('backfill-balance-history', async (event) => {
  return await database.backfillAllBalanceHistory();
});

ipcMain.handle('cleanup-account-transactions', async (event) => {
  return await database.cleanupAccountTransactions();
});

ipcMain.handle('cleanup-all-expenses', async (event) => {
  return await database.cleanupAllExpenses();
});

ipcMain.handle('debug-account-transactions', async (event) => {
  return await database.debugAccountTransactions();
});

ipcMain.handle('update-balance-history-dates', async (event) => {
  return await database.updateExistingBalanceHistoryWithReportDates();
});

ipcMain.handle('debug-account-data', async (event) => {
  return await database.debugAccountData();
});

ipcMain.handle('delete-monthly-report', async (event, reportId) => {
  return await database.deleteMonthlyReport(reportId);
});

ipcMain.handle('archive-monthly-report', async (event, reportId) => {
  return await database.archiveMonthlyReport(reportId);
});

ipcMain.handle('get-archived-reports', async () => {
  return await database.getArchivedReports();
});

ipcMain.handle('restore-monthly-report', async (event, reportId) => {
  return await database.restoreMonthlyReport(reportId);
});

ipcMain.handle('permanently-delete-report', async (event, reportId) => {
  return await database.permanentlyDeleteReport(reportId);
});

ipcMain.handle('get-expenses-by-report', async (event, reportId) => {
  return await database.getExpensesByReport(reportId);
});

ipcMain.handle('update-report-stats', async (event, reportId) => {
  return await database.updateReportStats(reportId);
});

// Quick Entry Templates IPC handlers
ipcMain.handle('create-quick-entry-template', async (event, templateName, description) => {
  return await database.createQuickEntryTemplate(templateName, description);
});

ipcMain.handle('get-quick-entry-templates', async () => {
  return await database.getQuickEntryTemplates();
});

ipcMain.handle('get-quick-entry-template', async (event, templateId) => {
  return await database.getQuickEntryTemplate(templateId);
});

ipcMain.handle('update-quick-entry-template', async (event, templateId, updates) => {
  return await database.updateQuickEntryTemplate(templateId, updates);
});

ipcMain.handle('delete-quick-entry-template', async (event, templateId) => {
  return await database.deleteQuickEntryTemplate(templateId);
});

ipcMain.handle('set-default-template', async (event, templateId) => {
  return await database.setDefaultTemplate(templateId);
});

ipcMain.handle('add-template-item', async (event, templateId, accountName, category, sortOrder) => {
  return await database.addTemplateItem(templateId, accountName, category, sortOrder);
});

ipcMain.handle('get-template-items', async (event, templateId) => {
  return await database.getTemplateItems(templateId);
});

// Get latest account balances from monthly reports
ipcMain.handle('get-latest-account-balances', async () => {
  return await database.getLatestAccountBalances();
});

ipcMain.handle('get-account-balance-from-latest-report', async (event, accountName) => {
  return await database.getAccountBalanceFromLatestReport(accountName);
});

ipcMain.handle('update-template-item', async (event, itemId, updates) => {
  return await database.updateTemplateItem(itemId, updates);
});

ipcMain.handle('delete-template-item', async (event, itemId) => {
  return await database.deleteTemplateItem(itemId);
});

ipcMain.handle('clear-template-items', async (event, templateId) => {
  return await database.clearTemplateItems(templateId);
});
// Account Transaction IPC handlers
ipcMain.handle('get-account-transactions', async (event, accountId) => {
  return await database.getAccountTransactions(accountId);
});

ipcMain.handle('add-account-transaction', async (event, transactionData) => {
  return await database.addAccountTransaction(transactionData);
});

// Bulk import specific method for creating account transactions
ipcMain.handle('create-account-transaction', async (event, transactionData) => {
  return await database.addAccountTransaction(transactionData);
});

ipcMain.handle('update-account-transaction', async (event, id, transactionData) => {
  return await database.updateAccountTransaction(id, transactionData);
});

ipcMain.handle('delete-account-transaction', async (event, id) => {
  return await database.deleteAccountTransaction(id);
});

ipcMain.handle('get-account-balance-history', async (event, accountId, period) => {
  return await database.getAccountBalanceHistory(accountId, period);
});

// Statement Upload IPC handlers
ipcMain.handle('add-statement-upload', async (event, accountId, fileName, fileSize, transactionCount) => {
  return await database.addStatementUpload(accountId, fileName, fileSize, transactionCount);
});

ipcMain.handle('get-statement-uploads', async (event, accountId) => {
  return await database.getStatementUploads(accountId);
});

// Debug method to check database structure
ipcMain.handle('check-accounts-table-structure', async () => {
  return await database.checkAccountsTableStructure();
});

// Logo fetching IPC handler
ipcMain.handle('fetch-account-logo', async (event, websiteUrl) => {
  try {
    if (!websiteUrl) return null;
    
    // Clean up the URL to get the domain
    let domain = websiteUrl;
    try {
      const url = new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`);
      domain = url.hostname;
    } catch (e) {
      // If URL parsing fails, try to extract domain manually
      domain = websiteUrl.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    }
    
    // Try multiple favicon services
    const faviconServices = [
      `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
      `https://favicon.yandex.net/favicon/${domain}`,
      `https://icons.duckduckgo.com/ip3/${domain}.ico`,
      `https://${domain}/favicon.ico`
    ];
    
    // For Electron main process, we'll use the first Google favicon service URL
    // since we can't easily test HTTP requests in the main process without additional dependencies
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    
  } catch (error) {
    console.error('Error fetching account logo:', error);
    return null;
  }
});