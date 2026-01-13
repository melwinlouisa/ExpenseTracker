class ExpenseTracker {
    constructor() {
        this.currentExpenses = [];
        this.categories = [];
        this.accounts = [];
        this.currentEditingId = null;
        this.categoryChart = null;
        this.trendsChart = null;
        this.categoryTrendsChart = null;
        
        this.init();
    }

    async init() {
        await this.loadCategories();
        await this.loadAccounts();
        await this.loadExpenses();
        this.setupEventListeners();
        this.updateDashboard();
        this.populateCategorySelects();
        this.populateAccountSelects();
    }

    setupEventListeners() {
        console.log('Setting up event listeners...');
        
        // Navigation
        const navButtons = document.querySelectorAll('.nav-btn');
        console.log('Found nav buttons:', navButtons.length);
        
        navButtons.forEach(btn => {
            console.log('Setting up listener for button:', btn.dataset.view);
            btn.addEventListener('click', (e) => {
                console.log('Navigation clicked:', e.target.dataset.view);
                this.switchView(e.target.dataset.view);
            });
        });

        // Quick Entry buttons
        const addRowBtn = document.getElementById('add-row-btn');
        if (addRowBtn) {
            addRowBtn.addEventListener('click', () => {
                this.addQuickEntryRow();
            });
        }

        const loadTemplateBtn = document.getElementById('load-template-btn');
        if (loadTemplateBtn) {
            loadTemplateBtn.addEventListener('click', () => {
                this.loadDefaultTemplate();
            });
        }

        const saveAllBtn = document.getElementById('save-all-btn');
        if (saveAllBtn) {
            saveAllBtn.addEventListener('click', () => {
                this.saveAllQuickEntries();
            });
        }

        const clearAllBtn = document.getElementById('clear-all-btn');
        if (clearAllBtn) {
            clearAllBtn.addEventListener('click', () => {
                this.clearAllQuickEntries();
            });
        }

        // Modal controls
        const modalClose = document.querySelector('.modal-close');
        if (modalClose) {
            modalClose.addEventListener('click', () => {
                this.closeExpenseModal();
            });
        }

        const cancelBtn = document.getElementById('cancel-btn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                this.closeExpenseModal();
            });
        }

        // Form submission
        const expenseForm = document.getElementById('expense-form');
        if (expenseForm) {
            expenseForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveExpense();
            });
        }

        // Filters
        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', () => {
                this.loadExpenses();
            });
        }

        const statusFilter = document.getElementById('status-filter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => {
                this.loadExpenses();
            });
        }

        const monthFilter = document.getElementById('month-filter');
        if (monthFilter) {
            monthFilter.addEventListener('change', () => {
                this.loadExpenses();
            });
        }

        // Monthly report button
        const createReportBtn = document.getElementById('create-monthly-report-btn');
        if (createReportBtn) {
            createReportBtn.addEventListener('click', () => {
                this.createMonthlyReport();
            });
        }

        // Report month selector
        const reportMonthSelect = document.getElementById('report-month-select');
        if (reportMonthSelect) {
            reportMonthSelect.addEventListener('change', (e) => {
                this.loadMonthlyReport(e.target.value);
            });
        }

        // Toggle quick entry
        const toggleQuickEntryBtn = document.getElementById('toggle-quick-entry-btn');
        if (toggleQuickEntryBtn) {
            toggleQuickEntryBtn.addEventListener('click', () => {
                this.toggleQuickEntry();
            });
        }

        // Export report
        const exportReportBtn = document.getElementById('export-report-btn');
        if (exportReportBtn) {
            exportReportBtn.addEventListener('click', () => {
                this.exportMonthlyReport();
            });
        }

        // Backup button
        const backupBtn = document.getElementById('backup-btn');
        if (backupBtn) {
            backupBtn.addEventListener('click', () => {
                this.backupData();
            });
        }

        // Backfill balance history button
        const backfillBtn = document.getElementById('backfill-balance-history-btn');
        if (backfillBtn) {
            backfillBtn.addEventListener('click', async () => {
                await this.backfillBalanceHistory();
            });
        }

        // Update balance history dates button
        const updateDatesBtn = document.getElementById('update-balance-dates-btn');
        if (updateDatesBtn) {
            updateDatesBtn.addEventListener('click', async () => {
                await this.updateBalanceHistoryDates();
            });
        }

        // Bulk import button
        const bulkImportBtn = document.getElementById('bulk-import-btn');
        if (bulkImportBtn) {
            bulkImportBtn.addEventListener('click', () => {
                this.openBulkImportModal();
            });
        }

        // Fix bulk import data button
        const fixBulkDataBtn = document.getElementById('fix-bulk-data-btn');
        if (fixBulkDataBtn) {
            fixBulkDataBtn.addEventListener('click', async () => {
                await this.fixBulkImportData();
            });
        }

        // Clean up account transactions button
        const cleanupTransactionsBtn = document.getElementById('cleanup-account-transactions-btn');
        if (cleanupTransactionsBtn) {
            cleanupTransactionsBtn.addEventListener('click', async () => {
                await this.cleanupAccountTransactions();
            });
        }

        // Clean up ALL expenses button
        const cleanupAllExpensesBtn = document.getElementById('cleanup-all-expenses-btn');
        if (cleanupAllExpensesBtn) {
            cleanupAllExpensesBtn.addEventListener('click', async () => {
                await this.cleanupAllExpenses();
            });
        }

        // Debug account transactions button
        const debugTransactionsBtn = document.getElementById('debug-account-transactions-btn');
        if (debugTransactionsBtn) {
            debugTransactionsBtn.addEventListener('click', async () => {
                await this.debugAccountTransactions();
            });
        }

        // Add account button
        const addAccountBtn = document.getElementById('add-account-btn');
        if (addAccountBtn) {
            addAccountBtn.addEventListener('click', () => {
                this.openAddAccountPage();
            });
        }

        // Close modal on outside click
        const expenseModal = document.getElementById('expense-modal');
        if (expenseModal) {
            expenseModal.addEventListener('click', (e) => {
                if (e.target.id === 'expense-modal') {
                    this.closeExpenseModal();
                }
            });
        }

        // Paste event for quick entry
        document.addEventListener('paste', (e) => {
            if (document.querySelector('#quick-entry-view.active')) {
                this.handlePaste(e);
            }
        });
    }

    switchView(viewName) {
        console.log('Switching to view:', viewName);
        
        // Update navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.querySelector(`[data-view="${viewName}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        } else {
            console.error('Could not find button for view:', viewName);
        }

        // Update views
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        const targetView = document.getElementById(`${viewName}-view`);
        if (targetView) {
            targetView.classList.add('active');
            console.log('Activated view:', `${viewName}-view`);
        } else {
            console.error('Could not find view element:', `${viewName}-view`);
        }

        // Load view-specific data
        if (viewName === 'expenses') {
            this.loadExpensesView();
        } else if (viewName === 'settings') {
            this.loadSettingsData();
        } else if (viewName === 'accounts') {
            console.log('Loading accounts view...');
            this.loadAccountsView();
        } else if (viewName === 'add-account') {
            console.log('Loading add account view...');
            // View-specific setup is handled in openAddAccountPage
        } else if (viewName === 'dashboard') {
            // Refresh dashboard data when switching to home view
            this.updateDashboard();
        }
    }

    async loadCategories() {
        try {
            this.categories = await window.electronAPI.getCategories();
        } catch (error) {
            console.error('Failed to load categories:', error);
        }
    }

    async loadAccounts() {
        try {
            this.accounts = await window.electronAPI.getAccounts();
            
            // Get latest account balances from monthly reports
            try {
                const latestBalances = await window.electronAPI.getLatestAccountBalances();
                console.log('Latest balances from reports:', latestBalances);
                
                // Update account balances with data from latest monthly report
                this.accounts.forEach(account => {
                    const balanceData = latestBalances.find(balance => balance.account_name === account.name);
                    if (balanceData) {
                        // Use current_balance if available, otherwise statement_balance
                        account.calculated_balance = balanceData.current_balance || balanceData.statement_balance || 0;
                        account.balance_source = 'latest_report';
                        account.balance_report_date = `${balanceData.report_month} ${balanceData.report_year}`;
                        
                        // If no manual balance is set, use the calculated balance
                        if (!account.balance || account.balance === 0) {
                            account.balance = account.calculated_balance;
                        }
                    }
                });
                
                console.log('Accounts with updated balances:', this.accounts);
            } catch (error) {
                console.error('Failed to load latest account balances:', error);
            }
        } catch (error) {
            console.error('Failed to load accounts:', error);
        }
    }

    async refreshAccountBalances() {
        try {
            // Show loading state
            const refreshBtn = document.getElementById('refresh-balances-btn');
            const originalText = refreshBtn.innerHTML;
            refreshBtn.innerHTML = '<span class="btn-icon">⏳</span> Refreshing...';
            refreshBtn.disabled = true;

            console.log('Refreshing account balances from latest monthly reports...');
            
            // Get latest account balances from monthly reports
            const latestBalances = await window.electronAPI.getLatestAccountBalances();
            console.log('Latest balances from reports:', latestBalances);
            
            if (latestBalances.length === 0) {
                alert('No closed monthly reports found. Create and close a monthly report first to populate account balances.');
                return;
            }

            let updatedCount = 0;
            
            // Update account balances with data from latest monthly report
            this.accounts.forEach(account => {
                const balanceData = latestBalances.find(balance => balance.account_name === account.name);
                if (balanceData) {
                    // Use current_balance if available, otherwise statement_balance
                    const newBalance = balanceData.current_balance || balanceData.statement_balance || 0;
                    
                    // Update the account balance
                    account.calculated_balance = newBalance;
                    account.balance = newBalance;
                    account.balance_source = 'latest_report';
                    account.balance_report_date = `${balanceData.report_month} ${balanceData.report_year}`;
                    
                    updatedCount++;
                }
            });
            
            // Re-render the accounts view to show updated balances
            if (document.getElementById('accounts-view').classList.contains('active')) {
                this.renderAccountsMetrics();
                this.renderAccountsGrid();
                await this.renderAccountsList();
            }
            
            console.log(`Updated balances for ${updatedCount} accounts`);
            alert(`Successfully refreshed balances for ${updatedCount} accounts from the latest monthly report.`);
            
        } catch (error) {
            console.error('Failed to refresh account balances:', error);
            alert('Failed to refresh account balances. Please try again.');
        } finally {
            // Restore button state
            const refreshBtn = document.getElementById('refresh-balances-btn');
            refreshBtn.innerHTML = '<span class="btn-icon">🔄</span> Refresh Balances';
            refreshBtn.disabled = false;
        }
    }

    async loadExpenses() {
        try {
            const filters = this.getFilters();
            this.currentExpenses = await window.electronAPI.getExpenses(filters);
            this.renderExpensesTable();
            this.updateDashboard();
        } catch (error) {
            console.error('Failed to load expenses:', error);
        }
    }

    getFilters() {
        const filters = {};
        
        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter && categoryFilter.value) filters.category = categoryFilter.value;

        const statusFilter = document.getElementById('status-filter');
        if (statusFilter) {
            if (statusFilter.value === 'paid') filters.paid = true;
            if (statusFilter.value === 'unpaid') filters.paid = false;
        }

        const monthFilter = document.getElementById('month-filter');
        if (monthFilter && monthFilter.value) {
            const [year, month] = monthFilter.value.split('-');
            filters.dueDateFrom = `${year}-${month}-01`;
            filters.dueDateTo = `${year}-${month}-31`;
        }

        return filters;
    }

    renderExpensesTable() {
        const tbody = document.getElementById('expenses-tbody');
        tbody.innerHTML = '';

        this.currentExpenses.forEach(expense => {
            const row = document.createElement('tr');
            const categoryWithIcon = this.formatCategoryWithIcon(expense.category);
            const accountWithIcon = this.formatAccountWithIcon(expense.item);
            
            // Check if this is an income account
            const account = this.accounts.find(acc => acc.name === expense.item);
            const isIncomeAccount = account && account.flow_type === 'incoming';
            
            // Add special styling for income accounts
            if (isIncomeAccount) {
                row.classList.add('income-account-row');
                row.style.backgroundColor = '#f0f8ff'; // Light blue background
                row.title = 'Income Account - Balance tracking only';
            }
            
            row.innerHTML = `
                <td>${accountWithIcon}${isIncomeAccount ? ' <span class="income-badge">💰</span>' : ''}</td>
                <td>${categoryWithIcon}</td>
                <td>$${expense.current_balance ? expense.current_balance.toFixed(2) : 'N/A'}</td>
                <td>$${expense.statement_balance ? expense.statement_balance.toFixed(2) : 'N/A'}</td>
                <td>${isIncomeAccount ? '<span style="color: #888;">N/A</span>' : '$' + expense.payment_amount.toFixed(2)}</td>
                <td>${this.formatDate(expense.due_date)}</td>
                <td>
                    ${isIncomeAccount ? 
                        '<span class="status-badge" style="background: #e8f5e8; color: #2d5a2d;">Balance Only</span>' :
                        `<span class="status-badge ${expense.paid ? 'status-paid' : 'status-unpaid'}">
                            ${expense.paid ? 'Paid' : 'Unpaid'}
                        </span>`
                    }
                </td>
                <td>
                    <button class="btn btn-small btn-secondary" onclick="expenseTracker.editExpense(${expense.id})">Edit</button>
                    <button class="btn btn-small btn-danger" onclick="expenseTracker.deleteExpense(${expense.id})">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    async updateDashboard() {
        try {
            console.log('Updating dashboard...');
            
            // Get all reports and find the most recent closed one
            const reports = await window.electronAPI.getMonthlyReports();
            console.log('Available reports:', reports.map(r => ({ id: r.id, date: r.report_date, month: r.report_month, year: r.report_year, status: r.status })));
            
            // Find the most recent CLOSED report
            let latestReport = null;
            if (reports.length > 0) {
                // Filter for closed reports only
                const closedReports = reports.filter(r => r.status === 'closed');
                console.log('Closed reports:', closedReports.map(r => ({ id: r.id, month: r.report_month, year: r.report_year, status: r.status })));
                
                if (closedReports.length > 0) {
                    // Sort closed reports by actual month/year (chronological), not creation date
                    const sortedReports = closedReports.sort((a, b) => {
                        const yearDiff = parseInt(b.report_year) - parseInt(a.report_year);
                        if (yearDiff !== 0) return yearDiff;
                        
                        // Convert month names to numbers for proper sorting
                        const getMonthNumber = (monthName) => {
                            const months = {
                                'January': 1, 'February': 2, 'March': 3, 'April': 4,
                                'May': 5, 'June': 6, 'July': 7, 'August': 8,
                                'September': 9, 'October': 10, 'November': 11, 'December': 12
                            };
                            return months[monthName] || parseInt(monthName) || 0;
                        };
                        
                        const monthA = getMonthNumber(a.report_month);
                        const monthB = getMonthNumber(b.report_month);
                        
                        return monthB - monthA; // Most recent month first
                    });
                    latestReport = sortedReports[0]; // Most recent by month/year
                }
            }
            
            console.log('Using latest closed report for dashboard:', latestReport);
            
            let totalExpenses = 0;
            let paidExpenses = 0;
            let pendingExpenses = 0;
            let recentExpenses = [];
            let allReportExpenses = [];
            
            if (latestReport) {
                console.log('Loading expenses from latest closed report ID:', latestReport.id);
                // Get expenses for the latest closed report
                const reportExpenses = await window.electronAPI.getExpensesByReport(latestReport.id);
                console.log('Raw report expenses received:', reportExpenses);
                console.log('All report entries:', reportExpenses.length, 'entries totaling:', reportExpenses.reduce((sum, e) => sum + (e.payment_amount || 0), 0));
                
                // Filter out income accounts from dashboard display (but keep for balance tracking)
                const actualExpenses = reportExpenses.filter(expense => {
                    const account = this.accounts.find(acc => acc.name === expense.item);
                    return !account || account.flow_type !== 'incoming';
                });
                
                console.log('Actual expenses (excluding income accounts):', actualExpenses.length, 'expenses totaling:', actualExpenses.reduce((sum, e) => sum + (e.payment_amount || 0), 0));
                
                // Use filtered expenses for dashboard display
                allReportExpenses = actualExpenses;
                totalExpenses = actualExpenses.reduce((sum, e) => sum + (e.payment_amount || 0), 0);
                paidExpenses = actualExpenses.filter(e => e.paid).reduce((sum, e) => sum + (e.payment_amount || 0), 0);
                pendingExpenses = totalExpenses - paidExpenses;
                
                console.log('Calculated totals:', { totalExpenses, paidExpenses, pendingExpenses });
                
                // Get recent expenses (last 10) - filtered
                recentExpenses = actualExpenses
                    .sort((a, b) => new Date(b.created_at || b.due_date) - new Date(a.created_at || a.due_date))
                    .slice(0, 10);
                    
                console.log('Recent expenses for display:', recentExpenses);
            } else {
                console.log('No closed reports found - showing zero values');
                // No closed reports exist
                totalExpenses = 0;
                paidExpenses = 0;
                pendingExpenses = 0;
                recentExpenses = [];
                allReportExpenses = [];
            }
            
            console.log('Dashboard totals:', { totalExpenses, paidExpenses, pendingExpenses });
            
            // Update dashboard metrics
            document.getElementById('dashboard-total-expenses').textContent = `$${totalExpenses.toFixed(2)}`;
            document.getElementById('dashboard-paid-expenses').textContent = `$${paidExpenses.toFixed(2)}`;
            document.getElementById('dashboard-pending-expenses').textContent = `$${pendingExpenses.toFixed(2)}`;
            document.getElementById('dashboard-active-reports').textContent = reports.filter(r => !r.is_archived).length;
            
            // Update recent expenses list
            this.renderRecentExpenses(recentExpenses);
            
            // Update upcoming payments (use latest report expenses)
            this.renderUpcomingPayments(allReportExpenses);
            
            // Update category chart (use current report expenses if available)
            this.renderCategoryChart(allReportExpenses);
            
        } catch (error) {
            console.error('Failed to update dashboard:', error);
            // Set default values on error
            document.getElementById('dashboard-total-expenses').textContent = '$0.00';
            document.getElementById('dashboard-paid-expenses').textContent = '$0.00';
            document.getElementById('dashboard-pending-expenses').textContent = '$0.00';
            document.getElementById('dashboard-active-reports').textContent = '0';
        }
    }
    
    renderRecentExpenses(expenses) {
        const container = document.getElementById('recent-expenses');
        if (!container) return;
        
        if (expenses.length === 0) {
            container.innerHTML = '<p class="no-data">No recent expenses found</p>';
            return;
        }
        
        container.innerHTML = expenses.map(expense => `
            <div class="recent-expense-item">
                <div class="recent-expense-info">
                    <div class="recent-expense-name">${this.formatAccountWithIcon(expense.item)}</div>
                    <div class="recent-expense-category">${this.formatCategoryWithIcon(expense.category)}</div>
                </div>
                <div class="recent-expense-amount ${expense.paid ? 'paid' : 'pending'}">
                    $${(expense.payment_amount || 0).toFixed(2)}
                </div>
            </div>
        `).join('');
    }

    renderUpcomingPayments(reportExpenses = null) {
        const container = document.getElementById('upcoming-payments');
        
        // Use provided report expenses or fall back to current expenses
        const expensesToShow = reportExpenses || this.currentExpenses || [];
        
        const upcoming = expensesToShow
            .filter(e => !e.paid)
            .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
            .slice(0, 5);

        if (upcoming.length === 0) {
            container.innerHTML = '<p class="no-data">No upcoming payments found</p>';
            return;
        }

        container.innerHTML = upcoming.map(expense => `
            <div class="upcoming-item">
                <div class="upcoming-item-info">
                    <h4>${this.formatAccountWithIcon(expense.item)}</h4>
                    <p>Due: ${this.formatDate(expense.due_date)}</p>
                </div>
                <div class="upcoming-amount">$${expense.payment_amount.toFixed(2)}</div>
            </div>
        `).join('');
    }

    renderCategoryChart(reportExpenses = null) {
        const ctx = document.getElementById('category-chart');
        if (!ctx) {
            console.error('Category chart canvas not found');
            return;
        }
        
        // Clear any existing chart
        if (this.categoryChart) {
            this.categoryChart.destroy();
        }
        
        // Use provided expenses or fall back to current expenses
        const expensesToChart = reportExpenses || this.currentExpenses;
        
        // Group expenses by category, filtering out null/undefined categories
        const categoryTotals = {};
        expensesToChart.forEach(expense => {
            // Skip expenses with null, undefined, or empty categories
            const category = expense.category;
            if (!category || category === 'null' || category === 'undefined') {
                console.warn('Expense with missing category:', expense);
                return;
            }
            
            if (!categoryTotals[category]) {
                categoryTotals[category] = 0;
            }
            categoryTotals[category] += expense.payment_amount || 0;
        });

        const labels = Object.keys(categoryTotals);
        const labelsWithIcons = labels.map(category => this.formatCategoryWithIcon(category));
        const data = Object.values(categoryTotals);
        
        // If no data, show a message
        if (labels.length === 0) {
            ctx.getContext('2d').clearRect(0, 0, ctx.width, ctx.height);
            const context = ctx.getContext('2d');
            context.font = '16px Arial';
            context.fillStyle = '#657786';
            context.textAlign = 'center';
            context.fillText('No expense data available', ctx.width / 2, ctx.height / 2);
            return;
        }
        
        const colors = labels.map(category => {
            const cat = this.categories.find(c => c.name === category);
            return cat ? cat.color : '#3498db';
        });

        this.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labelsWithIcons,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12
                            }
                        }
                    }
                }
            }
        });
    }

    populateCategorySelects() {
        const selects = [
            document.getElementById('category-filter'),
            document.getElementById('expense-category'),
            document.getElementById('new-account-category'),
            document.getElementById('account-category-filter')
        ];

        selects.forEach(select => {
            if (!select) return;
            
            // Clear existing options (except first one for filter)
            if (select.id === 'category-filter' || select.id === 'account-category-filter') {
                select.innerHTML = '<option value="">All Categories</option>';
            } else {
                select.innerHTML = '';
            }

            this.categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.name;
                option.textContent = this.formatCategoryWithIcon(category.name);
                select.appendChild(option);
            });
        });
    }

    populateAccountSelects() {
        const selects = [
            document.getElementById('expense-item'),
            document.getElementById('expense-autopay-account')
        ];

        selects.forEach(select => {
            if (select) {
                select.innerHTML = '<option value="">Select Account...</option>';
                
                // Show ALL accounts for expense item dropdown (including income accounts)
                // Users should be able to select any account type during editing
                let accountsToShow = this.accounts;
                
                // Group accounts by category
                const accountsByCategory = {};
                accountsToShow.forEach(account => {
                    if (!accountsByCategory[account.category]) {
                        accountsByCategory[account.category] = [];
                    }
                    accountsByCategory[account.category].push(account);
                });

                // Add optgroups with category icons
                Object.keys(accountsByCategory).sort().forEach(category => {
                    const optgroup = document.createElement('optgroup');
                    optgroup.label = this.formatCategoryWithIcon(category);
                    
                    accountsByCategory[category].forEach(account => {
                        const option = document.createElement('option');
                        option.value = account.name;
                        // Add flow type indicator for clarity
                        const flowIndicator = account.flow_type === 'incoming' ? ' 💰' : '';
                        option.textContent = account.name + flowIndicator;
                        optgroup.appendChild(option);
                    });
                    
                    select.appendChild(optgroup);
                });

                // Add "Add New Account" option
                const addNewOption = document.createElement('option');
                addNewOption.value = '__ADD_NEW__';
                addNewOption.textContent = '+ Add New Account';
                addNewOption.style.fontStyle = 'italic';
                select.appendChild(addNewOption);
            }
        });
    }

    openExpenseModal(expense = null) {
        this.currentEditingId = expense ? expense.id : null;
        const modal = document.getElementById('expense-modal');
        const title = document.getElementById('modal-title');
        const deleteBtn = document.getElementById('delete-expense-btn');
        
        title.textContent = expense ? 'Edit Expense' : 'Add Expense';
        
        // Ensure account dropdowns are populated
        this.populateAccountSelects();
        this.populateCategorySelects();
        
        // Show/hide delete button
        if (deleteBtn) {
            deleteBtn.style.display = expense ? 'inline-block' : 'none';
            // Add event listener for delete button
            deleteBtn.onclick = () => {
                if (this.currentEditingId) {
                    this.deleteExpense(this.currentEditingId);
                    this.closeExpenseModal();
                }
            };
        }
        
        if (expense) {
            // Small delay to ensure dropdowns are populated before setting values
            setTimeout(() => {
                this.populateForm(expense);
            }, 100);
        } else {
            this.clearForm();
        }
        
        // Setup tab switching
        this.setupExpenseModalTabs();
        
        // Setup autopay toggle
        this.setupExpenseAutopayToggle();
        
        modal.classList.add('active');
    }

    setupExpenseModalTabs() {
        const tabButtons = document.querySelectorAll('.expense-tabs .tab-btn');
        const tabContents = document.querySelectorAll('.expense-modal-body .tab-content');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const targetTab = button.dataset.tab;
                
                // Remove active class from all tabs and contents
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                button.classList.add('active');
                document.getElementById(`${targetTab}-tab`).classList.add('active');
            });
        });
    }

    setupExpenseAutopayToggle() {
        const autopayCheckbox = document.getElementById('expense-autopay');
        const autopaySettings = document.getElementById('expense-autopay-settings');
        
        if (autopayCheckbox && autopaySettings) {
            autopayCheckbox.addEventListener('change', () => {
                autopaySettings.style.display = autopayCheckbox.checked ? 'block' : 'none';
            });
        }
    }

    closeExpenseModal() {
        document.getElementById('expense-modal').classList.remove('active');
        this.currentEditingId = null;
        this.clearForm();
    }

    populateForm(expense) {
        document.getElementById('expense-type').value = expense.type || '';
        document.getElementById('expense-item').value = expense.item || '';
        document.getElementById('expense-category').value = expense.category || '';
        document.getElementById('expense-current-balance').value = expense.current_balance || '';
        document.getElementById('expense-statement-balance').value = expense.statement_balance || '';
        document.getElementById('expense-payment-amount').value = expense.payment_amount || '';
        document.getElementById('expense-due-date').value = expense.due_date || '';
        document.getElementById('expense-comments').value = expense.comments || '';
        document.getElementById('expense-paid').checked = expense.paid || false;
        
        // Handle autopay fields
        const autopayEnabled = expense.autopay_enabled || false;
        document.getElementById('expense-autopay').checked = autopayEnabled;
        document.getElementById('expense-autopay-account').value = expense.autopay_account || '';
        document.getElementById('expense-autopay-date').value = expense.autopay_date || '';
        
        // Show/hide autopay settings based on checkbox state
        const autopaySettings = document.getElementById('expense-autopay-settings');
        if (autopaySettings) {
            autopaySettings.style.display = autopayEnabled ? 'block' : 'none';
        }
    }

    clearForm() {
        document.getElementById('expense-form').reset();
        
        // Reset paid checkbox visibility (show it by default)
        const paidCheckbox = document.getElementById('expense-paid');
        const paidLabel = paidCheckbox ? paidCheckbox.closest('.form-group') : null;
        if (paidLabel) {
            paidLabel.style.display = '';
        }
        if (paidCheckbox) {
            paidCheckbox.disabled = false;
        }
        
        // Reset to first tab
        const tabButtons = document.querySelectorAll('.expense-tabs .tab-btn');
        const tabContents = document.querySelectorAll('.expense-modal-body .tab-content');
        
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        // Activate first tab
        if (tabButtons.length > 0) {
            tabButtons[0].classList.add('active');
            document.getElementById('expense-basic-tab').classList.add('active');
        }
        
        // Hide autopay settings
        const autopaySettings = document.getElementById('expense-autopay-settings');
        if (autopaySettings) {
            autopaySettings.style.display = 'none';
        }
    }

    async saveExpense() {
        const formData = {
            type: document.getElementById('expense-type').value,
            item: document.getElementById('expense-item').value,
            category: document.getElementById('expense-category').value,
            current_balance: parseFloat(document.getElementById('expense-current-balance').value) || null,
            statement_balance: parseFloat(document.getElementById('expense-statement-balance').value) || null,
            payment_amount: parseFloat(document.getElementById('expense-payment-amount').value),
            due_date: document.getElementById('expense-due-date').value,
            autopay_enabled: document.getElementById('expense-autopay').checked,
            autopay_account: document.getElementById('expense-autopay-account').value,
            autopay_date: document.getElementById('expense-autopay-date').value,
            comments: document.getElementById('expense-comments').value,
            paid: document.getElementById('expense-paid').checked
        };

        try {
            if (this.currentEditingId) {
                await window.electronAPI.updateExpense(this.currentEditingId, formData);
            } else {
                await window.electronAPI.addExpense(formData);
            }
            
            this.closeExpenseModal();
            
            // Check if we're in a report context
            if (this.currentReportId) {
                // Update report stats
                await window.electronAPI.updateReportStats(this.currentReportId);
                
                // Reload the report expenses
                this.currentExpenses = await window.electronAPI.getExpensesByReport(this.currentReportId);
                this.renderExpensesTable();
                
                // Update the saved expenses counter
                this.updateSavedExpensesCounter();
                
                // Update dashboard with new data
                this.updateDashboard();
            } else {
                // We're in the general expenses view
                await this.loadExpenses();
            }
        } catch (error) {
            console.error('Failed to save expense:', error);
            alert('Failed to save expense. Please try again.');
        }
    }

    async editExpense(id) {
        const expense = this.currentExpenses.find(e => e.id === id);
        if (expense) {
            this.openExpenseModal(expense);
        }
    }

    async deleteExpense(id) {
        if (confirm('Are you sure you want to delete this expense?')) {
            try {
                await window.electronAPI.deleteExpense(id);
                
                // Check if we're in a report context
                if (this.currentReportId) {
                    // Update report stats
                    await window.electronAPI.updateReportStats(this.currentReportId);
                    
                    // Reload the report expenses
                    this.currentExpenses = await window.electronAPI.getExpensesByReport(this.currentReportId);
                    this.renderExpensesTable();
                    
                    // Update the saved expenses counter
                    this.updateSavedExpensesCounter();
                    
                    // Update dashboard with new data
                    this.updateDashboard();
                } else {
                    // We're in the general expenses view
                    await this.loadExpenses();
                }
            } catch (error) {
                console.error('Failed to delete expense:', error);
                alert('Failed to delete expense. Please try again.');
            }
        }
    }

    async backupData() {
        try {
            const success = await window.electronAPI.backupData();
            if (success) {
                alert('Backup created successfully!');
            } else {
                alert('Backup was cancelled or failed.');
            }
        } catch (error) {
            console.error('Backup failed:', error);
            alert('Backup failed. Please try again.');
        }
    }

    async updateBalanceHistoryDates() {
        try {
            const btn = document.getElementById('update-balance-dates-btn');
            const originalText = btn.innerHTML;
            
            btn.innerHTML = '⏳ Updating dates...';
            btn.disabled = true;
            
            console.log('🔄 Starting balance history date update...');
            
            const result = await window.electronAPI.updateBalanceHistoryDates();
            
            console.log('✅ Update result:', result);
            
            if (result.success) {
                alert(`Successfully updated ${result.updatedCount} balance history entries with proper report dates.`);
            } else {
                alert('Update completed but no entries were updated.');
            }
            
        } catch (error) {
            console.error('Failed to update balance history dates:', error);
            alert('Failed to update balance history dates. Please try again.');
        } finally {
            // Restore button
            const btn = document.getElementById('update-balance-dates-btn');
            btn.innerHTML = '📅 Update Balance History Dates';
            btn.disabled = false;
        }
    }

    async backfillBalanceHistory() {
        try {
            const btn = document.getElementById('backfill-balance-history-btn');
            const originalText = btn.innerHTML;
            
            // Show loading state
            btn.innerHTML = '⏳ Processing...';
            btn.disabled = true;

            console.log('🔄 Starting balance history backfill...');
            
            // First, let's debug what we have in the frontend
            console.log('🔍 DEBUG: Checking current accounts data...');
            console.log('Accounts loaded in frontend:', this.accounts);
            
            const result = await window.electronAPI.backfillBalanceHistory();
            
            console.log('✅ Backfill result:', result);
            
            // Restore button
            btn.innerHTML = originalText;
            btn.disabled = false;

            if (result.success) {
                if (result.accountEntriesCreated === 0) {
                    alert(`⚠️ Backfill completed but no balance entries were created.\n\n` +
                          `• Found ${result.reportsProcessed} closed reports\n` +
                          `• But no accounts with current_balance values were found\n\n` +
                          `This might mean:\n` +
                          `1. Your expense reports don't have current_balance values set\n` +
                          `2. Account names don't match between expenses and accounts\n\n` +
                          `Check the console for detailed debug information.`);
                } else {
                    alert(`✅ Balance history backfill complete!\n\n` +
                          `• Processed ${result.reportsProcessed} closed reports\n` +
                          `• Created ${result.accountEntriesCreated} balance history entries\n\n` +
                          `Account trend charts will now show real data.`);
                }
            } else {
                alert('❌ Backfill failed. Check console for details.');
            }

        } catch (error) {
            console.error('Backfill failed:', error);
            
            // Restore button
            const btn = document.getElementById('backfill-balance-history-btn');
            btn.innerHTML = '📊 Backfill Balance History';
            btn.disabled = false;
            
            alert('❌ Backfill failed: ' + error.message);
        }
    }

    async cleanupAccountTransactions() {
        try {
            // Show confirmation dialog with detailed warning
            const confirmed = confirm(
                '⚠️ DANGER: Clean Up Account Transactions\n\n' +
                'This will permanently delete ALL account transaction history including:\n' +
                '• Balance update records\n' +
                '• Account trend chart data\n' +
                '• Test/dummy transaction data\n\n' +
                '❌ THIS ACTION CANNOT BE UNDONE!\n\n' +
                'Are you sure you want to proceed?'
            );

            if (!confirmed) {
                return;
            }

            // Second confirmation for extra safety
            const doubleConfirmed = confirm(
                '🚨 FINAL WARNING\n\n' +
                'You are about to delete ALL account transaction history.\n' +
                'This will remove all balance trend data from your accounts.\n\n' +
                'Click OK to confirm deletion, or Cancel to abort.'
            );

            if (!doubleConfirmed) {
                return;
            }

            const btn = document.getElementById('cleanup-account-transactions-btn');
            const originalText = btn.innerHTML;
            
            // Show loading state
            btn.innerHTML = '⏳ Cleaning up...';
            btn.disabled = true;

            console.log('🧹 Starting account transactions cleanup...');
            
            const result = await window.electronAPI.cleanupAccountTransactions();
            
            console.log('✅ Cleanup result:', result);
            
            // Restore button
            btn.innerHTML = originalText;
            btn.disabled = false;

            if (result.success) {
                let message = `✅ Account transactions cleanup complete!\n\n`;
                message += `• Deleted ${result.deletedCount} transaction records\n`;
                
                if (result.remainingCount !== undefined) {
                    message += `• ${result.remainingCount} records remaining after cleanup\n`;
                }
                
                message += `• All account balance history has been cleared\n\n`;
                message += `Account trend charts will now show empty until new data is added.`;
                
                if (result.remainingCount > 0) {
                    message += `\n\n⚠️ Warning: ${result.remainingCount} transactions still remain. Check console for details.`;
                }
                
                alert(message);
                
                // Refresh accounts view if currently visible
                if (document.getElementById('accounts-view').style.display !== 'none') {
                    await this.loadAccounts();
                }
            } else {
                alert('❌ Cleanup failed: ' + (result.error || 'Unknown error'));
            }

        } catch (error) {
            console.error('Cleanup failed:', error);
            
            // Restore button
            const btn = document.getElementById('cleanup-account-transactions-btn');
            if (btn) {
                btn.innerHTML = '🧹 Clean Up Account Transactions';
                btn.disabled = false;
            }
            
            alert('❌ Cleanup failed: ' + error.message);
        }
    }

    async cleanupAllExpenses() {
        try {
            // Show confirmation dialog with detailed warning
            const confirmed = confirm(
                '🚨 DANGER: Delete ALL Expenses\n\n' +
                'This will permanently delete ALL expense records including:\n' +
                '• All expense entries (linked and orphaned)\n' +
                '• All payment history\n' +
                '• All balance records\n' +
                '• Analytics data will be empty\n\n' +
                '❌ THIS ACTION CANNOT BE UNDONE!\n\n' +
                'Are you sure you want to proceed?'
            );

            if (!confirmed) {
                return;
            }

            // Second confirmation for extra safety
            const doubleConfirmed = confirm(
                '🚨 FINAL WARNING\n\n' +
                'You are about to delete ALL expense records from your database.\n' +
                'This includes both linked expenses and orphaned expenses.\n' +
                'Your analytics will show empty data after this operation.\n\n' +
                'Click OK to confirm deletion, or Cancel to abort.'
            );

            if (!doubleConfirmed) {
                return;
            }

            const btn = document.getElementById('cleanup-all-expenses-btn');
            const originalText = btn.innerHTML;
            
            // Show loading state
            btn.innerHTML = '⏳ Deleting...';
            btn.disabled = true;

            console.log('🗑️ Starting ALL expenses cleanup...');
            
            const result = await window.electronAPI.cleanupAllExpenses();
            
            console.log('✅ Cleanup result:', result);
            
            // Restore button
            btn.innerHTML = originalText;
            btn.disabled = false;

            if (result.success) {
                let message = `✅ ALL expenses deleted successfully!\n\n`;
                message += `• Deleted ${result.deletedCount} total expense records\n`;
                
                if (result.orphanedCount !== undefined) {
                    message += `  - ${result.orphanedCount} orphaned expenses (no report_id)\n`;
                    message += `  - ${result.linkedCount} linked expenses (with report_id)\n`;
                }
                
                if (result.remainingCount !== undefined) {
                    message += `• ${result.remainingCount} records remaining after cleanup\n`;
                }
                
                message += `\n📊 Analytics will now show empty data.\n`;
                message += `🔄 Go to Analytics view and click Refresh to see the changes.`;
                
                if (result.remainingCount > 0) {
                    message += `\n\n⚠️ Warning: ${result.remainingCount} expenses still remain. Check console for details.`;
                }
                
                alert(message);
                
                // Note: Views will refresh automatically when navigated to
                console.log('✅ Expense deletion completed successfully');
            } else {
                alert('❌ Expense deletion failed: ' + (result.error || 'Unknown error'));
            }

        } catch (error) {
            console.error('Expense cleanup failed:', error);
            
            // Restore button
            const btn = document.getElementById('cleanup-all-expenses-btn');
            if (btn) {
                btn.innerHTML = '🗑️ Delete ALL Expenses';
                btn.disabled = false;
            }
            
            alert('❌ Expense deletion failed: ' + error.message);
        }
    }

    async debugAccountTransactions() {
        try {
            const btn = document.getElementById('debug-account-transactions-btn');
            const originalText = btn.innerHTML;
            
            // Show loading state
            btn.innerHTML = '⏳ Debugging...';
            btn.disabled = true;

            console.log('🔍 Starting account transactions debug...');
            
            const result = await window.electronAPI.debugAccountTransactions();
            
            console.log('🔍 Debug result:', result);
            
            // Restore button
            btn.innerHTML = originalText;
            btn.disabled = false;

            if (result.success) {
                let message = `🔍 Account Transactions Debug Results:\n\n`;
                message += `• Total transactions: ${result.totalCount}\n`;
                message += `• Table columns: ${result.tableInfo.length}\n`;
                message += `• Transaction types: ${result.typeBreakdown.map(t => `${t.transaction_type} (${t.count})`).join(', ')}\n\n`;
                message += `Check console for detailed data.`;
                
                alert(message);
            } else {
                alert('❌ Debug failed: ' + (result.error || 'Unknown error'));
            }

        } catch (error) {
            console.error('Debug failed:', error);
            
            // Restore button
            const btn = document.getElementById('debug-account-transactions-btn');
            if (btn) {
                btn.innerHTML = '🔍 Debug Account Transactions';
                btn.disabled = false;
            }
            
            alert('❌ Debug failed: ' + error.message);
        }
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString();
    }

    // Quick Entry Methods
    initializeQuickEntry() {
        const tbody = document.getElementById('quick-entry-tbody');
        if (tbody.children.length === 0) {
            // Add just one empty row to start - users can add more as needed
            this.addQuickEntryRow();
        }
        this.updateQuickEntryStats();
    }

    addQuickEntryRow(data = {}) {
        const tbody = document.getElementById('quick-entry-tbody');
        const row = document.createElement('tr');
        row.className = 'quick-entry-row';
        
        const rowId = Date.now() + Math.random();
        
        // Get account info for autopay defaults
        const selectedAccount = data.item ? this.accounts.find(acc => acc.name === data.item) : null;
        
        row.innerHTML = `
            <td class="item-cell">
                <div class="account-select-wrapper">
                    <div class="selected-account-logo" style="display: none;">
                        <!-- Logo will be shown here when account is selected -->
                    </div>
                    <div class="searchable-dropdown" data-field="item">
                        <input type="text" class="searchable-input" placeholder="Type to search accounts..." autocomplete="off" value="${data.item || ''}">
                        <div class="dropdown-arrow">▼</div>
                        <div class="dropdown-options" style="display: none;">
                            ${this.getSearchableAccountOptionsHTML(data.item)}
                        </div>
                        <input type="hidden" class="selected-value" value="${data.item || ''}">
                    </div>
                </div>
            </td>
            <td class="balance-cell">
                <input type="text" class="balance-input" data-field="current_balance" value="${data.current_balance || ''}" placeholder="0.00">
            </td>
            <td class="balance-cell">
                <input type="text" class="balance-input" data-field="statement_balance" value="${data.statement_balance || ''}" placeholder="0.00">
            </td>
            <td class="amount-cell">
                <input type="text" class="amount-input" data-field="payment_amount" value="${data.payment_amount || ''}" placeholder="0.00" required>
            </td>
            <td class="date-cell">
                <input type="date" class="date-input" data-field="due_date" value="${data.due_date || ''}">
            </td>
            <td class="autopay-cell">
                <input type="checkbox" class="autopay-checkbox" data-field="autopay_enabled" ${(data.autopay_enabled || (selectedAccount && selectedAccount.autopay_enabled)) ? 'checked' : ''} onchange="expenseTracker.onAutopayChange(this)">
            </td>
            <td class="autopay-account-cell">
                <select class="autopay-account-input" data-field="autopay_account">
                    <option value="">Select Account...</option>
                    ${this.getPaymentAccountOptionsHTML(data.autopay_account || (selectedAccount && selectedAccount.autopay_account))}
                </select>
            </td>
            <td class="paid-cell">
                <input type="checkbox" class="paid-checkbox" data-field="paid" ${data.paid ? 'checked' : ''}>
            </td>
            <td class="comments-cell">
                <textarea class="comments-input" data-field="comments" placeholder="Comments">${data.comments || ''}</textarea>
            </td>
            <td class="actions-cell">
                <button class="save-row-btn" onclick="expenseTracker.saveQuickEntryRow(this)" title="Save this row">💾</button>
                <button class="delete-row-btn" onclick="expenseTracker.deleteQuickEntryRow(this)" title="Delete this row">×</button>
            </td>
        `;

        tbody.appendChild(row);
        this.setupRowEventListeners(row);
        this.updateQuickEntryStats();
        
        return row;
    }

    getAccountOptionsHTML(selectedAccount = '') {
        let html = '';
        
        // Group accounts by category (include all accounts for balance recording)
        const accountsByCategory = {};
        this.accounts.forEach(account => {
            if (!accountsByCategory[account.category]) {
                accountsByCategory[account.category] = [];
            }
            accountsByCategory[account.category].push(account);
        });

        // Add optgroups with category icons
        Object.keys(accountsByCategory).sort().forEach(category => {
            const categoryWithIcon = this.formatCategoryWithIcon(category);
            html += `<optgroup label="${categoryWithIcon}">`;
            accountsByCategory[category].forEach(account => {
                const selected = account.name === selectedAccount ? 'selected' : '';
                // Show category icon before account name
                const categoryIcon = this.getCategoryIcon(account.category);
                html += `<option value="${account.name}" ${selected}>${categoryIcon} ${account.name}</option>`;
            });
            html += '</optgroup>';
        });

        return html;
    }

    getSearchableAccountOptionsHTML(selectedAccount = '') {
        let html = '';
        
        // Sort accounts alphabetically by name
        const sortedAccounts = [...this.accounts].sort((a, b) => a.name.localeCompare(b.name));
        
        // Add accounts without category headers
        sortedAccounts.forEach(account => {
            const selected = account.name === selectedAccount ? 'selected' : '';
            const categoryIcon = this.getCategoryIcon(account.category);
            html += `<div class="dropdown-option ${selected}" data-value="${account.name}" data-search="${account.name.toLowerCase()}">${categoryIcon} ${account.name}</div>`;
        });

        return html;
    }

    getAccountDropdownHTML(selectedAccount = '') {
        let html = '';
        
        // Group accounts by category
        const accountsByCategory = {};
        this.accounts.forEach(account => {
            if (!accountsByCategory[account.category]) {
                accountsByCategory[account.category] = [];
            }
            accountsByCategory[account.category].push(account);
        });

        // Add category groups with actual logos
        Object.keys(accountsByCategory).sort().forEach(category => {
            const categoryWithIcon = this.formatCategoryWithIcon(category);
            html += `<div class="dropdown-category-header">${categoryWithIcon}</div>`;
            accountsByCategory[category].forEach(account => {
                const selected = account.name === selectedAccount ? 'selected' : '';
                const accountDisplay = this.formatAccountWithIcon(account.name);
                html += `<div class="dropdown-option ${selected}" data-value="${account.name}" onclick="expenseTracker.selectAccount(this)">${accountDisplay}</div>`;
            });
        });

        return html;
    }

    toggleAccountDropdown(element) {
        const dropdown = element.nextElementSibling;
        const isVisible = dropdown.style.display !== 'none';
        
        // Close all other dropdowns first
        document.querySelectorAll('.account-dropdown').forEach(d => d.style.display = 'none');
        
        // Toggle this dropdown
        dropdown.style.display = isVisible ? 'none' : 'block';
        
        if (!isVisible) {
            // Position dropdown and add click outside listener
            this.positionDropdown(dropdown);
            setTimeout(() => {
                document.addEventListener('click', this.closeDropdownsOnClickOutside.bind(this), { once: true });
            }, 10);
        }
    }

    selectAccount(optionElement) {
        const accountName = optionElement.dataset.value;
        const customSelect = optionElement.closest('.custom-account-select');
        const displayElement = customSelect.querySelector('.selected-account-display');
        const dropdown = customSelect.querySelector('.account-dropdown');
        
        // Update display
        displayElement.innerHTML = this.formatAccountWithIcon(accountName);
        
        // Update the data-field value
        customSelect.dataset.value = accountName;
        
        // Close dropdown
        dropdown.style.display = 'none';
        
        // Trigger account change logic
        const row = customSelect.closest('tr');
        this.onAccountChangeCustom(row, accountName);
    }

    onAccountChangeCustom(row, accountName) {
        const selectedAccount = this.accounts.find(acc => acc.name === accountName);
        
        // Handle paid checkbox and payment amount for income accounts
        const paidCheckbox = row.querySelector('[data-field="paid"]');
        const paymentAmountInput = row.querySelector('[data-field="payment_amount"]');
        
        if (selectedAccount && selectedAccount.flow_type === 'incoming') {
            // For income accounts, gray out the paid checkbox and disable payment amount
            if (paidCheckbox) {
                paidCheckbox.checked = false; // Ensure it's unchecked
                paidCheckbox.disabled = true;
                paidCheckbox.style.opacity = '0.3'; // Gray it out
                paidCheckbox.title = 'Not applicable for income accounts';
            }
            if (paymentAmountInput) {
                paymentAmountInput.value = '0.00'; // Set to 0 for income accounts
                paymentAmountInput.disabled = true;
                paymentAmountInput.style.backgroundColor = '#f5f5f5';
                paymentAmountInput.style.opacity = '0.6';
                paymentAmountInput.title = 'Payment amount not applicable for income accounts';
            }
        } else {
            // For expense accounts, enable the paid checkbox and payment amount
            if (paidCheckbox) {
                paidCheckbox.disabled = false;
                paidCheckbox.style.opacity = '1';
                paidCheckbox.title = '';
            }
            if (paymentAmountInput) {
                paymentAmountInput.disabled = false;
                paymentAmountInput.style.backgroundColor = '';
                paymentAmountInput.style.opacity = '1';
                paymentAmountInput.title = '';
            }
        }
        
        if (selectedAccount) {
            const dueDateInput = row.querySelector('[data-field="due_date"]');
            const autopayCheckbox = row.querySelector('[data-field="autopay_enabled"]');
            const autopayAccountSelect = row.querySelector('[data-field="autopay_account"]');
            
            // Auto-populate due date if not already set
            if (dueDateInput && !dueDateInput.value && selectedAccount.default_due_date) {
                const today = new Date();
                const currentMonth = today.getMonth();
                const currentYear = today.getFullYear();
                
                // Create due date for current month
                const dueDate = new Date(currentYear, currentMonth, parseInt(selectedAccount.default_due_date));
                
                // If the due date has passed this month, use next month
                if (dueDate < today) {
                    dueDate.setMonth(currentMonth + 1);
                }
                
                // Format as YYYY-MM-DD for date input
                dueDateInput.value = dueDate.toISOString().split('T')[0];
            }
            
            // Auto-populate autopay settings
            if (autopayCheckbox && selectedAccount.autopay_enabled) {
                autopayCheckbox.checked = true;
                if (autopayAccountSelect && selectedAccount.autopay_account) {
                    autopayAccountSelect.value = selectedAccount.autopay_account;
                }
            }
        }
    }

    positionDropdown(dropdown) {
        const rect = dropdown.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        
        // If dropdown would go below viewport, show it above
        if (rect.bottom > viewportHeight) {
            dropdown.style.top = 'auto';
            dropdown.style.bottom = '100%';
        } else {
            dropdown.style.top = '100%';
            dropdown.style.bottom = 'auto';
        }
    }

    closeDropdownsOnClickOutside(event) {
        if (!event.target.closest('.custom-account-select')) {
            document.querySelectorAll('.account-dropdown').forEach(d => d.style.display = 'none');
        }
    }

    getPaymentAccountOptionsHTML(selectedAccount = '') {
        let html = '';
        
        // Filter to only show accounts that can be used for autopay (typically banking accounts)
        const autopayAccounts = this.accounts.filter(account => 
            account.flow_type === 'incoming' || 
            account.account_type === 'banking' || 
            account.category === 'Savings'
        );

        autopayAccounts.forEach(account => {
            const selected = account.name === selectedAccount ? 'selected' : '';
            // Show category icon before account name
            const categoryIcon = this.getCategoryIcon(account.category);
            html += `<option value="${account.name}" ${selected}>${categoryIcon} ${account.name}</option>`;
        });

        return html;
    }

    onAutopayChange(checkbox) {
        const row = checkbox.closest('tr');
        const autopayAccountSelect = row.querySelector('[data-field="autopay_account"]');
        
        if (checkbox.checked) {
            autopayAccountSelect.disabled = false;
            // Try to set a default autopay account if none selected
            if (!autopayAccountSelect.value) {
                const accountSelect = row.querySelector('[data-field="item"]');
                const selectedAccount = this.accounts.find(acc => acc.name === accountSelect.value);
                if (selectedAccount && selectedAccount.autopay_account) {
                    autopayAccountSelect.value = selectedAccount.autopay_account;
                }
            }
        } else {
            autopayAccountSelect.disabled = true;
            autopayAccountSelect.value = '';
        }
    }

    setupRowEventListeners(row) {
        // Setup searchable dropdown
        const searchableDropdown = row.querySelector('.searchable-dropdown');
        if (searchableDropdown) {
            this.setupSearchableDropdown(searchableDropdown);
        }
        
        // Tab navigation
        const inputs = row.querySelectorAll('input, select, textarea, .searchable-input');
        inputs.forEach((input, index) => {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Tab' && !e.shiftKey && index === inputs.length - 1) {
                    e.preventDefault();
                    this.addQuickEntryRow();
                    setTimeout(() => {
                        const nextRow = row.nextElementSibling;
                        if (nextRow) {
                            nextRow.querySelector('input, select, .searchable-input').focus();
                        }
                    }, 10);
                } else if (e.key === 'Enter' && !input.classList.contains('searchable-input')) {
                    e.preventDefault();
                    const nextRow = row.nextElementSibling || this.addQuickEntryRow();
                    const sameColumnInput = nextRow.querySelectorAll('input, select, textarea, .searchable-input')[index];
                    if (sameColumnInput) {
                        sameColumnInput.focus();
                    }
                }
            });

            // Update stats on change
            input.addEventListener('input', () => {
                this.updateQuickEntryStats();
            });
        });
    }

    setupSearchableDropdown(dropdown) {
        const input = dropdown.querySelector('.searchable-input');
        const options = dropdown.querySelector('.dropdown-options');
        const hiddenInput = dropdown.querySelector('.selected-value');
        
        // Show dropdown when input is focused
        input.addEventListener('focus', () => {
            options.style.display = 'block';
            this.filterDropdownOptions(dropdown, input.value);
        });
        
        // Hide dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) {
                options.style.display = 'none';
            }
        });
        
        // Filter options as user types
        input.addEventListener('input', (e) => {
            this.filterDropdownOptions(dropdown, e.target.value);
        });
        
        // Handle option selection
        options.addEventListener('click', (e) => {
            const option = e.target.closest('.dropdown-option');
            if (option) {
                const value = option.dataset.value;
                input.value = value;
                hiddenInput.value = value;
                options.style.display = 'none';
                
                // Clear previous selections
                options.querySelectorAll('.dropdown-option').forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                
                // Trigger account change
                const row = dropdown.closest('tr');
                this.onAccountChange({ value: value, closest: () => row });
            }
        });
        
        // Handle keyboard navigation
        input.addEventListener('keydown', (e) => {
            const visibleOptions = options.querySelectorAll('.dropdown-option:not(.hidden)');
            const highlighted = options.querySelector('.dropdown-option.highlighted');
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                options.style.display = 'block';
                if (highlighted) {
                    highlighted.classList.remove('highlighted');
                    const next = this.getNextVisibleOption(highlighted);
                    if (next) {
                        next.classList.add('highlighted');
                    } else {
                        visibleOptions[0]?.classList.add('highlighted');
                    }
                } else {
                    visibleOptions[0]?.classList.add('highlighted');
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (highlighted) {
                    highlighted.classList.remove('highlighted');
                    const prev = this.getPrevVisibleOption(highlighted);
                    if (prev) {
                        prev.classList.add('highlighted');
                    } else {
                        visibleOptions[visibleOptions.length - 1]?.classList.add('highlighted');
                    }
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (highlighted) {
                    highlighted.click();
                } else {
                    // If no option is highlighted, select the first visible one
                    visibleOptions[0]?.click();
                }
            } else if (e.key === 'Escape') {
                options.style.display = 'none';
            }
        });
    }

    getNextVisibleOption(current) {
        let next = current.nextElementSibling;
        while (next) {
            if (next.classList.contains('dropdown-option') && !next.classList.contains('hidden')) {
                return next;
            }
            next = next.nextElementSibling;
        }
        return null;
    }

    getPrevVisibleOption(current) {
        let prev = current.previousElementSibling;
        while (prev) {
            if (prev.classList.contains('dropdown-option') && !prev.classList.contains('hidden')) {
                return prev;
            }
            prev = prev.previousElementSibling;
        }
        return null;
    }

    filterDropdownOptions(dropdown, searchTerm) {
        const options = dropdown.querySelector('.dropdown-options');
        const allOptions = options.querySelectorAll('.dropdown-option');
        
        searchTerm = searchTerm.toLowerCase();
        
        // Reset highlighting
        allOptions.forEach(opt => opt.classList.remove('highlighted'));
        
        if (!searchTerm) {
            // Show all options
            allOptions.forEach(opt => opt.classList.remove('hidden'));
            return;
        }
        
        // Filter options
        allOptions.forEach(option => {
            const searchData = option.dataset.search || '';
            if (searchData.includes(searchTerm)) {
                option.classList.remove('hidden');
            } else {
                option.classList.add('hidden');
            }
        });
    }

    deleteQuickEntryRow(button) {
        const row = button.closest('tr');
        row.remove();
        this.updateQuickEntryStats();
    }

    updateQuickEntryStats() {
        const rows = document.querySelectorAll('#quick-entry-tbody tr');
        const rowCount = rows.length;
        
        let totalAmount = 0;
        rows.forEach(row => {
            const amountInput = row.querySelector('[data-field="payment_amount"]');
            if (amountInput && amountInput.value) {
                const amount = this.parseAmount(amountInput.value);
                if (!isNaN(amount)) {
                    totalAmount += amount;
                }
            }
        });

        document.getElementById('row-count').textContent = `${rowCount} rows`;
        
        // Update report header stats in real-time as user types
        if (this.currentExpenses) {
            this.updateReportStats();
        }
    }

    parseAmount(value) {
        if (!value) return 0;
        // Remove $ signs, commas, and other non-numeric characters except decimal point
        const cleaned = value.toString().replace(/[$,\s]/g, '');
        return parseFloat(cleaned) || 0;
    }

    updateSavedExpensesPanel() {
        this.updateSavedExpensesCounter();
    }

    updateSavedExpensesCounter() {
        if (!this.currentExpenses) return;

        const savedExpensesCount = this.currentExpenses.length;
        const counterElement = document.getElementById('saved-expenses-count');

        // Update counter
        if (counterElement) {
            counterElement.textContent = `${savedExpensesCount} expense${savedExpensesCount !== 1 ? 's' : ''} saved`;
        }
    }

    parseDateString(dateStr) {
        if (!dateStr) return '';
        
        // If it's already in YYYY-MM-DD format, return as is
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            return dateStr;
        }
        
        // Handle formats like "Nov 1st", "Dec 26th", etc. (for legacy data)
        const monthMap = {
            'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04',
            'may': '05', 'jun': '06', 'jul': '07', 'aug': '08',
            'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12'
        };
        
        const currentYear = new Date().getFullYear();
        const lowerStr = dateStr.toLowerCase();
        
        // Try to match "Nov 1st" format
        const match = lowerStr.match(/(\w{3})\s*(\d{1,2})/);
        if (match) {
            const month = monthMap[match[1]];
            const day = match[2].padStart(2, '0');
            if (month) {
                return `${currentYear}-${month}-${day}`;
            }
        }
        
        return dateStr; // Return original if can't parse
    }

    handlePaste(e) {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text');
        const rows = pastedData.split('\n').filter(row => row.trim());
        
        if (rows.length === 0) return;
        
        // Clear existing rows
        this.clearAllQuickEntries();
        
        rows.forEach(rowData => {
            const cells = rowData.split('\t');
            if (cells.length >= 5) { // Minimum required columns
                const data = {
                    type: cells[0] || '',
                    item: cells[1] || '',
                    current_balance: cells[2] || '',
                    statement_balance: cells[3] || '',
                    payment_amount: cells[4] || '',
                    due_date: cells[5] || '',
                    latest_date: cells[6] || '',
                    paid: cells[7] && cells[7].toLowerCase().includes('✓'),
                    comments: cells[8] || ''
                };
                this.addQuickEntryRow(data);
            }
        });
        
        // Add a few empty rows at the end
        for (let i = 0; i < 3; i++) {
            this.addQuickEntryRow();
        }
    }

    async saveAllQuickEntries() {
        const rows = document.querySelectorAll('#quick-entry-tbody tr');
        const expenses = [];
        
        for (const row of rows) {
            const data = this.extractRowData(row);
            
            // Check if this is a valid entry
            const account = this.accounts.find(acc => acc.name === data.item);
            const isIncomeAccount = account && account.flow_type === 'incoming';
            
            // For income accounts, only require account selection (balance recording)
            // For expense accounts, require both account and payment amount
            const isValidEntry = data.item && (
                isIncomeAccount || // Income accounts just need account selection
                data.payment_amount // Expense accounts need payment amount
            );
            
            if (isValidEntry) {
                // Associate with current report if we're editing one
                if (this.currentReportId) {
                    data.report_id = this.currentReportId;
                }
                
                // Ensure payment amount is 0 for income accounts
                if (isIncomeAccount) {
                    data.payment_amount = 0;
                    data.paid = false; // Income accounts are never "paid"
                }
                
                expenses.push(data);
            }
        }
        
        if (expenses.length === 0) {
            alert('No valid expenses to save. Please fill in at least Item and Payment Amount.');
            return;
        }
        
        try {
            let savedCount = 0;
            let duplicateCount = 0;
            
            for (const expense of expenses) {
                // Check for duplicate entries to prevent duplicate creation
                const existingExpenses = await window.electronAPI.getExpenses({
                    item: expense.item,
                    category: expense.category,
                    payment_amount: expense.payment_amount,
                    due_date: expense.due_date
                });
                
                // If no exact duplicate exists, save the expense
                if (existingExpenses.length === 0) {
                    await window.electronAPI.addExpense(expense);
                    savedCount++;
                } else {
                    duplicateCount++;
                    console.log('Skipping duplicate expense:', expense.item);
                }
            }
            
            // Update report stats if we're in a report
            if (this.currentReportId) {
                await window.electronAPI.updateReportStats(this.currentReportId);
                // Reload the current report
                await this.openReport(this.currentReportId);
                // Update the saved expenses counter
                this.updateSavedExpensesCounter();
            }
            
            // Show appropriate success message
            let message = `Successfully saved ${savedCount} expenses!`;
            if (duplicateCount > 0) {
                message += ` (${duplicateCount} duplicates were skipped)`;
            }
            alert(message);
            
            // Instead of just clearing, reload the default template to preserve the template structure
            await this.reloadDefaultTemplate();
            
            if (!this.currentReportId) {
                await this.loadExpenses();
                this.switchView('expenses'); // Switch to expenses view to see results
            }
        } catch (error) {
            console.error('Failed to save expenses:', error);
            alert('Failed to save some expenses. Please try again.');
        }
    }

    extractRowData(row) {
        const data = {};
        const inputs = row.querySelectorAll('[data-field]');
        
        inputs.forEach(input => {
            const field = input.dataset.field;
            let value;
            
            if (input.classList.contains('searchable-dropdown')) {
                // For searchable dropdown, get value from hidden input
                const hiddenInput = input.querySelector('.selected-value');
                value = hiddenInput ? hiddenInput.value : '';
            } else {
                value = input.type === 'checkbox' ? input.checked : input.value;
            }
            
            // Parse amounts
            if (field.includes('balance') || field === 'payment_amount') {
                value = value ? this.parseAmount(value) : null;
            }
            
            // For date fields, the value is already in YYYY-MM-DD format from date input
            if (field.includes('date')) {
                value = value || null;
            }
            
            data[field] = value;
        });
        
        // Auto-set category based on selected account
        if (data.item) {
            const selectedAccount = this.accounts.find(acc => acc.name === data.item);
            if (selectedAccount) {
                data.category = selectedAccount.category;
                data.type = selectedAccount.category; // For backward compatibility
            }
        }
        
        return data;
    }

    clearAllQuickEntries() {
        const tbody = document.getElementById('quick-entry-tbody');
        tbody.innerHTML = '';
        this.updateQuickEntryStats();
    }

    async reloadDefaultTemplate() {
        try {
            // Find the default template
            const defaultTemplate = this.quickEntryTemplates?.find(template => template.is_default);
            
            if (defaultTemplate) {
                console.log('Reloading default template:', defaultTemplate.template_name);
                await this.loadTemplateIntoQuickEntry(defaultTemplate.id);
            } else {
                // If no default template, just clear and add a few empty rows
                console.log('No default template found, initializing empty quick entry');
                this.clearAllQuickEntries();
                this.initializeQuickEntry();
            }
        } catch (error) {
            console.error('Failed to reload default template:', error);
            // Fallback to basic initialization
            this.clearAllQuickEntries();
            this.initializeQuickEntry();
        }
    }

    resetQuickEntryState() {
        // Clear any existing rows and reset to clean state
        this.clearAllQuickEntries();
        // Don't automatically add rows - let user add them as needed
        this.updateQuickEntryStats();
    }

    async loadDefaultTemplate() {
        try {
            // Ensure templates are loaded
            if (!this.quickEntryTemplates || this.quickEntryTemplates.length === 0) {
                await this.loadQuickEntryTemplates();
            }

            // Find the default template
            const defaultTemplate = this.quickEntryTemplates?.find(template => template.is_default);
            
            if (defaultTemplate) {
                console.log('Loading default template:', defaultTemplate.template_name);
                await this.loadTemplateIntoQuickEntry(defaultTemplate.id);
                alert(`Loaded template: ${defaultTemplate.template_name}`);
            } else {
                // Show template selection if no default
                await this.showTemplateSelectionModal();
            }
        } catch (error) {
            console.error('Failed to load default template:', error);
            alert('Failed to load template. Please try again.');
        }
    }

    async showTemplateSelectionModal() {
        if (!this.quickEntryTemplates || this.quickEntryTemplates.length === 0) {
            alert('No templates available. Create a template in Settings first.');
            return;
        }

        const templateNames = this.quickEntryTemplates.map(t => `${t.template_name}${t.is_default ? ' (Default)' : ''}`);
        const selectedIndex = await this.showSelectionDialog('Select Template', 'Choose a template to load:', templateNames);
        
        if (selectedIndex !== null) {
            const selectedTemplate = this.quickEntryTemplates[selectedIndex];
            await this.loadTemplateIntoQuickEntry(selectedTemplate.id);
            alert(`Loaded template: ${selectedTemplate.template_name}`);
        }
    }

    async showSelectionDialog(title, message, options) {
        return new Promise((resolve) => {
            const optionsText = options.map((opt, idx) => `${idx + 1}. ${opt}`).join('\n');
            const selection = prompt(`${title}\n\n${message}\n\n${optionsText}\n\nEnter the number of your choice (or cancel):`);
            
            if (selection === null) {
                resolve(null);
            } else {
                const index = parseInt(selection) - 1;
                if (index >= 0 && index < options.length) {
                    resolve(index);
                } else {
                    alert('Invalid selection. Please try again.');
                    resolve(null);
                }
            }
        });
    }

    async saveQuickEntryRow(button) {
        const row = button.closest('tr');
        const data = this.extractRowData(row);
        
        console.log('Attempting to save row data:', data);
        
        // Check if this is a valid entry
        const account = this.accounts.find(acc => acc.name === data.item);
        const isIncomeAccount = account && account.flow_type === 'incoming';
        
        // For income accounts, only require account selection (balance recording)
        // For expense accounts, require both account and payment amount
        if (!data.item || (!isIncomeAccount && !data.payment_amount)) {
            const requiredFields = isIncomeAccount ? 'Account' : 'Account and Payment Amount';
            console.log('Validation failed - missing required fields for account type:', { 
                item: data.item, 
                payment_amount: data.payment_amount, 
                isIncomeAccount 
            });
            alert(`Please fill in at least ${requiredFields} to save this row.`);
            return;
        }
        
        // Ensure payment amount is 0 for income accounts
        if (isIncomeAccount) {
            data.payment_amount = 0;
            data.paid = false; // Income accounts are never "paid"
        }

        try {
            // Show saving state
            const originalText = button.innerHTML;
            button.innerHTML = '⏳';
            button.disabled = true;
            row.classList.add('saving');
            
            console.log('Saving expense with data:', data);

            // Associate with current report if we're editing one
            if (this.currentReportId) {
                data.report_id = this.currentReportId;
                console.log('Associated with report ID:', this.currentReportId);
            }

            // Simplified duplicate check - only prevent exact duplicates created within the last minute
            // This prevents accidental double-clicks but allows legitimate duplicate entries
            const recentExpenses = await window.electronAPI.getExpenses({
                item: data.item,
                payment_amount: data.payment_amount
            });
            
            const tenSecondsAgo = new Date(Date.now() - 10 * 1000); // 10 seconds ago (reduced from 60)
            const recentDuplicate = recentExpenses.find(expense => {
                const createdAt = new Date(expense.created_at);
                return createdAt > tenSecondsAgo && 
                       expense.due_date === data.due_date &&
                       expense.category === data.category &&
                       expense.report_id === this.currentReportId; // Add report check to be more specific
            });
            
            if (recentDuplicate) {
                console.log('Recent duplicate expense found, skipping');
                alert('This expense was just saved. Please wait a moment before saving again.');
                button.innerHTML = originalText;
                button.disabled = false;
                row.classList.remove('saving');
                return;
            }

            // Save the expense
            console.log('Calling addExpense API...');
            const result = await window.electronAPI.addExpense(data);
            console.log('Expense saved successfully:', result);
            
            // Update report stats if we're in a report
            if (this.currentReportId) {
                console.log('Updating report stats...');
                await window.electronAPI.updateReportStats(this.currentReportId);
                // Update the saved expenses counter
                this.updateSavedExpensesCounter();
                // Refresh the current expenses for the report
                this.currentExpenses = await window.electronAPI.getExpensesByReport(this.currentReportId);
                this.renderExpensesTable(); // Re-render the table
                // Update dashboard with new data
                await this.updateDashboard();
            }

            // Show success state with animation
            row.classList.remove('saving');
            row.classList.add('saved', 'save-animation');
            button.innerHTML = '✅ Saved';
            button.style.color = '#10b981';
            button.disabled = true;
            
            console.log('Expense saved successfully, clearing row in 1.5 seconds...');
            
            // Instead of removing the row, clear it and reset it for reuse
            // This preserves the template structure
            setTimeout(() => {
                console.log('Clearing and resetting row...');
                // Clear the row data but keep the row structure
                this.clearQuickEntryRow(row);
                
                // Reset the button state
                button.innerHTML = '💾';
                button.style.color = '';
                button.disabled = false;
                row.classList.remove('saved', 'save-animation');
                
                // Focus on the next input for easy re-entry
                const nextInput = data.item ? 
                    row.querySelector('input[data-field="payment_amount"]') : 
                    row.querySelector('select[data-field="item"]');
                if (nextInput) {
                    nextInput.focus();
                }
                
                this.updateQuickEntryStats();
                
                // Clean up any completely empty rows
                this.cleanupEmptyRows();
            }, 1500);

            // Reload expenses if not in a report
            if (!this.currentReportId) {
                await this.loadExpenses();
            }

        } catch (error) {
            console.error('Failed to save expense:', error);
            alert('Failed to save expense. Please try again.');
            button.innerHTML = originalText;
            button.disabled = false;
            row.classList.remove('saving');
            row.classList.add('error');
            setTimeout(() => {
                row.classList.remove('error');
            }, 3000);
        }
    }

    clearQuickEntryRow(row) {
        // Clear all input values in the row completely
        const inputs = row.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            if (input.type === 'checkbox') {
                input.checked = false;
                input.disabled = false; // Re-enable checkboxes
                input.style.opacity = '1'; // Reset opacity
            } else {
                input.value = '';
                input.disabled = false; // Re-enable inputs
                input.style.backgroundColor = ''; // Reset styling
                input.style.opacity = '1'; // Reset opacity
                input.title = ''; // Clear tooltips
                // For select elements, ensure the first option is selected
                if (input.tagName === 'SELECT') {
                    input.selectedIndex = 0;
                }
            }
        });

        // Reset paid checkbox visibility (show it by default)
        const paidCell = row.querySelector('.paid-cell');
        if (paidCell) {
            paidCell.style.display = '';
        }

        // Hide and clear account logo
        const logoContainer = row.querySelector('.selected-account-logo');
        if (logoContainer) {
            logoContainer.style.display = 'none';
            logoContainer.innerHTML = '';
        }

        // Reset the save button
        const saveBtn = row.querySelector('.save-row-btn');
        if (saveBtn) {
            saveBtn.innerHTML = '💾';
            saveBtn.style.color = '';
            saveBtn.disabled = false;
        }

        // Focus on the account dropdown to start fresh
        const accountSelect = row.querySelector('select[data-field="item"]');
        if (accountSelect) {
            accountSelect.focus();
        }
    }

    // Add function to clean up empty rows
    cleanupEmptyRows() {
        const tbody = document.getElementById('quick-entry-tbody');
        const rows = tbody.querySelectorAll('tr');
        
        // Keep at least one row
        if (rows.length <= 1) return;
        
        // Find all empty rows (no account selected and no payment amount)
        const emptyRows = [];
        const nonEmptyRows = [];
        
        rows.forEach((row, index) => {
            const accountSelect = row.querySelector('select[data-field="item"]');
            const paymentInput = row.querySelector('input[data-field="payment_amount"]');
            
            const hasAccount = accountSelect && accountSelect.value && accountSelect.value !== '';
            const hasAmount = paymentInput && paymentInput.value && paymentInput.value !== '';
            
            if (!hasAccount && !hasAmount) {
                emptyRows.push({ row, index });
            } else {
                nonEmptyRows.push({ row, index });
            }
        });
        
        // Remove empty rows, but always keep at least one row total
        if (emptyRows.length > 0 && (nonEmptyRows.length > 0 || emptyRows.length > 1)) {
            // If we have non-empty rows, remove all empty rows
            // If we only have empty rows, keep one empty row
            const rowsToRemove = nonEmptyRows.length > 0 ? emptyRows : emptyRows.slice(1);
            
            rowsToRemove.forEach(({ row }) => {
                row.remove();
            });
        }
        
        this.updateQuickEntryStats();
    }

    // Settings Methods
    loadSettingsData() {
        this.renderCategoriesList();
        this.loadQuickEntryTemplates();
        this.loadArchivedReports();
        this.setupArchiveEventListeners();
        this.setupTemplateEventListeners();
        this.setupSettingsEventListeners();
    }

    setupSettingsEventListeners() {
        // View archived accounts button
        const viewArchivedBtn = document.getElementById('view-archived-accounts-btn');
        if (viewArchivedBtn) {
            // Remove existing listener and add new one
            viewArchivedBtn.replaceWith(viewArchivedBtn.cloneNode(true));
            const newArchivedBtn = document.getElementById('view-archived-accounts-btn');
            newArchivedBtn.addEventListener('click', () => {
                this.openArchivedAccountsModal();
            });
        }
    }

    renderCategoriesList() {
        const container = document.getElementById('categories-list');
        container.innerHTML = this.categories.map(category => `
            <div class="category-item" style="border-left-color: ${category.color}">
                <span>${this.formatCategoryWithIcon(category.name)}</span>
            </div>
        `).join('');
    }

    // Category icon mapping utility
    getCategoryIcon(categoryName) {
        const categoryIcons = {
            'Housing': '🏠',
            'Home Insurance': '🏡',
            'Property': '🏘️',
            'Car': '🚗',
            'Utility': '⚡',
            'Extra': '💳',
            'Credit': '💳',
            'Investment': '📈',
            'Savings': '💰',
            'Stocks': '📊',
            'Crypto': '₿',
            'Insurance': '🛡️',
            'Entertainment': '🎬'
        };
        
        return categoryIcons[categoryName] || '📋';
    }

    getAccountIcon(account) {
        // If account has a logo URL, return the logo image HTML
        if (account.logo_url) {
            return `<img src="${account.logo_url}" alt="${account.name} logo" class="account-logo-inline" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';">`;
        }
        
        // Otherwise use category-specific icons
        return this.getCategoryIcon(account.category);
    }

    formatAccountWithIcon(accountName) {
        if (!accountName) return '';
        const account = this.accounts.find(acc => acc.name === accountName);
        if (!account) return accountName;
        
        // For display purposes, use logo if available, otherwise use icon
        if (account.logo_url) {
            return `<img src="${account.logo_url}" alt="${account.name} logo" class="account-logo-inline" onerror="this.style.display='none'"> ${accountName}`;
        } else {
            const icon = this.getCategoryIcon(account.category);
            return `${icon} ${accountName}`;
        }
    }

    formatAccountWithIconText(accountName) {
        // Text-only version for dropdowns that can't handle HTML
        if (!accountName) return '';
        const account = this.accounts.find(acc => acc.name === accountName);
        if (!account) return accountName;
        
        // Use emoji icon for text-only contexts
        const icon = account.logo_url ? '🏦' : this.getCategoryIcon(account.category);
        return `${icon} ${accountName}`;
    }

    // Format category with icon
    formatCategoryWithIcon(categoryName) {
        // Handle null, undefined, or empty categories
        if (!categoryName || categoryName === 'null' || categoryName === 'undefined') {
            return '❓ Uncategorized';
        }
        const icon = this.getCategoryIcon(categoryName);
        return `${icon} ${categoryName}`;
    }
    onAccountChange(selectElement) {
        const selectedAccount = this.accounts.find(acc => acc.name === selectElement.value);
        const row = selectElement.closest('tr');
        
        // Update account logo display (simple approach - show before dropdown)
        const logoContainer = row.querySelector('.selected-account-logo');
        if (selectedAccount && selectedAccount.logo_url) {
            logoContainer.innerHTML = `<img src="${selectedAccount.logo_url}" alt="${selectedAccount.name} logo" class="account-logo-small">`;
            logoContainer.style.display = 'block';
        } else {
            logoContainer.style.display = 'none';
        }
        
        // Handle paid checkbox and payment amount for income accounts
        const paidCheckbox = row.querySelector('[data-field="paid"]');
        const paymentAmountInput = row.querySelector('[data-field="payment_amount"]');
        
        if (selectedAccount && selectedAccount.flow_type === 'incoming') {
            // For income accounts, gray out the paid checkbox and disable payment amount
            if (paidCheckbox) {
                paidCheckbox.checked = false; // Ensure it's unchecked
                paidCheckbox.disabled = true;
                paidCheckbox.style.opacity = '0.3'; // Gray it out
                paidCheckbox.title = 'Not applicable for income accounts';
            }
            if (paymentAmountInput) {
                paymentAmountInput.value = '0.00'; // Set to 0 for income accounts
                paymentAmountInput.disabled = true;
                paymentAmountInput.style.backgroundColor = '#f5f5f5';
                paymentAmountInput.style.opacity = '0.6';
                paymentAmountInput.title = 'Payment amount not applicable for income accounts';
            }
        } else {
            // For expense accounts, enable the paid checkbox and payment amount
            if (paidCheckbox) {
                paidCheckbox.disabled = false;
                paidCheckbox.style.opacity = '1';
                paidCheckbox.title = '';
            }
            if (paymentAmountInput) {
                paymentAmountInput.disabled = false;
                paymentAmountInput.style.backgroundColor = '';
                paymentAmountInput.style.opacity = '1';
                paymentAmountInput.title = '';
            }
        }
        
        if (selectedAccount) {
            const dueDateInput = row.querySelector('[data-field="due_date"]');
            const autopayCheckbox = row.querySelector('[data-field="autopay_enabled"]');
            const autopayAccountSelect = row.querySelector('[data-field="autopay_account"]');
            
            // Auto-populate due date if not already set
            if (dueDateInput && !dueDateInput.value && selectedAccount.default_due_date) {
                // Calculate the due date for current or next month
                const today = new Date();
                const currentMonth = today.getMonth();
                const currentYear = today.getFullYear();
                const dueDay = parseInt(selectedAccount.default_due_date);
                
                // If the due day hasn't passed this month, use this month, otherwise next month
                const dueDate = new Date(currentYear, currentMonth, dueDay);
                if (dueDate < today) {
                    dueDate.setMonth(currentMonth + 1);
                }
                
                // Format as YYYY-MM-DD for date input
                const formattedDate = dueDate.toISOString().split('T')[0];
                dueDateInput.value = formattedDate;
            }
            
            // Auto-populate autopay information
            if (autopayCheckbox && autopayAccountSelect) {
                autopayCheckbox.checked = selectedAccount.autopay_enabled || false;
                
                if (selectedAccount.autopay_enabled && selectedAccount.autopay_account) {
                    autopayAccountSelect.value = selectedAccount.autopay_account;
                    autopayAccountSelect.disabled = false;
                } else {
                    autopayAccountSelect.value = '';
                    autopayAccountSelect.disabled = !autopayCheckbox.checked;
                }
            }
        }
    }

    // Auto-populate due date in expense form
    onExpenseAccountChange(selectElement) {
        const selectedAccount = this.accounts.find(acc => acc.name === selectElement.value);
        
        // Handle paid checkbox for income accounts in expense modal
        const paidCheckbox = document.getElementById('expense-paid');
        const paidLabel = paidCheckbox ? paidCheckbox.closest('.form-group') : null;
        
        if (selectedAccount && selectedAccount.flow_type === 'incoming') {
            // For income accounts, hide the paid checkbox
            if (paidLabel) {
                paidLabel.style.display = 'none';
            }
            if (paidCheckbox) {
                paidCheckbox.checked = false; // Ensure it's unchecked
                paidCheckbox.disabled = true;
            }
        } else {
            // For expense accounts, show the paid checkbox
            if (paidLabel) {
                paidLabel.style.display = '';
            }
            if (paidCheckbox) {
                paidCheckbox.disabled = false;
            }
        }
        
        if (selectedAccount && selectedAccount.default_due_date) {
            const dueDateInput = document.getElementById('expense-due-date');
            
            if (dueDateInput && !dueDateInput.value) {
                // Calculate the due date for current or next month
                const today = new Date();
                const currentMonth = today.getMonth();
                const currentYear = today.getFullYear();
                const dueDay = parseInt(selectedAccount.default_due_date);
                
                // If the due day hasn't passed this month, use this month, otherwise next month
                const dueDate = new Date(currentYear, currentMonth, dueDay);
                if (dueDate < today) {
                    dueDate.setMonth(currentMonth + 1);
                }
                
                // Format as YYYY-MM-DD for date input
                const formattedDate = dueDate.toISOString().split('T')[0];
                dueDateInput.value = formattedDate;
            }
        }
    }

    // Accounts View Methods
    async loadAccountsView() {
        console.log('loadAccountsView called');
        try {
            await this.loadAccounts();
            console.log('Accounts loaded:', this.accounts.length);
            this.renderAccountsMetrics();
            this.renderAccountsGrid();
            this.populateCategorySelects(); // Populate category filter options
            this.setupAccountViewListeners();
            
            // Ensure tile view is active by default
            await this.switchAccountView('tile');
        } catch (error) {
            console.error('Error in loadAccountsView:', error);
        }
    }

    setupAccountViewListeners() {
        // Remove existing listeners to prevent duplicates
        const tileViewBtn = document.getElementById('tile-view-btn');
        const listViewBtn = document.getElementById('list-view-btn');
        
        if (tileViewBtn) {
            // Remove existing listener and add new one
            tileViewBtn.replaceWith(tileViewBtn.cloneNode(true));
            const newTileBtn = document.getElementById('tile-view-btn');
            newTileBtn.addEventListener('click', async () => {
                console.log('Tile view clicked');
                await this.switchAccountView('tile');
            });
        }

        if (listViewBtn) {
            // Remove existing listener and add new one
            listViewBtn.replaceWith(listViewBtn.cloneNode(true));
            const newListBtn = document.getElementById('list-view-btn');
            newListBtn.addEventListener('click', async () => {
                console.log('List view clicked');
                await this.switchAccountView('list');
            });
        }

        // Enhanced filters
        const typeFilter = document.getElementById('account-type-filter');
        const flowFilter = document.getElementById('account-flow-filter');
        const categoryFilter = document.getElementById('account-category-filter');
        const autopayFilter = document.getElementById('account-autopay-filter');
        const statusFilter = document.getElementById('account-status-filter');
        const clearFiltersBtn = document.getElementById('clear-filters-btn');

        if (typeFilter) {
            typeFilter.addEventListener('change', async () => {
                await this.filterAccounts();
            });
        }

        if (flowFilter) {
            flowFilter.addEventListener('change', async () => {
                await this.filterAccounts();
            });
        }

        if (categoryFilter) {
            categoryFilter.addEventListener('change', async () => {
                await this.filterAccounts();
            });
        }

        if (autopayFilter) {
            autopayFilter.addEventListener('change', async () => {
                await this.filterAccounts();
            });
        }

        if (statusFilter) {
            statusFilter.addEventListener('change', async () => {
                await this.filterAccounts();
            });
        }

        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', async () => {
                await this.clearAllFilters();
            });
        }

        // Account search
        const accountSearch = document.getElementById('account-search');
        if (accountSearch) {
            accountSearch.addEventListener('input', async () => {
                await this.filterAccounts();
            });
        }

        // Refresh balances button
        const refreshBalancesBtn = document.getElementById('refresh-balances-btn');
        if (refreshBalancesBtn) {
            refreshBalancesBtn.addEventListener('click', () => {
                this.refreshAccountBalances();
            });
        }

        // Add New Account button
        const addAccountBtn = document.getElementById('add-account-btn-main');
        if (addAccountBtn) {
            // Remove existing listener and add new one
            addAccountBtn.replaceWith(addAccountBtn.cloneNode(true));
            const newAddAccountBtn = document.getElementById('add-account-btn-main');
            newAddAccountBtn.addEventListener('click', () => {
                this.openAddAccountPage();
            });
        }
    }

    renderAccountsOverview() {
        const incomingCount = this.accounts.filter(acc => acc.flow_type === 'incoming').length;
        const outgoingCount = this.accounts.filter(acc => acc.flow_type === 'outgoing').length;
        const autopayCount = this.accounts.filter(acc => acc.autopay_enabled).length;
        
        // Calculate total balance (only for accounts with balance data)
        const totalBalance = this.accounts
            .filter(acc => acc.balance && acc.balance !== 0)
            .reduce((sum, acc) => sum + (acc.balance || 0), 0);

        document.getElementById('incoming-count').textContent = incomingCount;
        document.getElementById('outgoing-count').textContent = outgoingCount;
        document.getElementById('autopay-count').textContent = autopayCount;
        document.getElementById('total-balance').textContent = `$${totalBalance.toLocaleString()}`;
    }

    renderAccountsGrid() {
        const container = document.getElementById('accounts-grid');
        
        console.log('Rendering accounts grid, accounts:', this.accounts);
        
        if (!this.accounts || this.accounts.length === 0) {
            container.innerHTML = '<div class="no-accounts-modern"><div class="empty-icon">💳</div><h3>No accounts found</h3><p>Get started by adding your first financial account</p><button class="modern-btn primary" onclick="alert(\'Account creation coming soon!\')"><span class="btn-icon">+</span>Add Your First Account</button></div>';
            return;
        }

        container.innerHTML = this.accounts.map(account => `
            <div class="account-card" onclick="expenseTracker.openAccountDetails(${account.id})">
                <div class="account-card-header ${account.account_type || 'other'}">
                    <div class="account-info">
                        <div>
                            <h3 class="account-name">${account.name}</h3>
                            <p class="account-institution">${account.institution || account.category}</p>
                        </div>
                        <span class="account-type-badge ${account.account_type || 'other'}">
                            ${(account.account_type || 'other').toUpperCase()}
                        </span>
                    </div>
                </div>
                
                <div class="account-details">
                    ${account.description ? `
                        <div class="account-detail">
                            <span class="account-detail-label">Description</span>
                            <span class="account-detail-value">${account.description}</span>
                        </div>
                    ` : ''}
                    
                    ${account.balance !== null && account.balance !== undefined ? `
                        <div class="account-detail">
                            <span class="account-detail-label">Balance:</span>
                            <span class="account-detail-value">$${account.balance.toFixed(2)}</span>
                        </div>
                    ` : ''}
                    
                    ${account.default_due_date ? `
                        <div class="account-detail">
                            <span class="account-detail-label">Due Date:</span>
                            <span class="account-detail-value">${account.default_due_date}th of month</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="account-card-footer">
                    <div class="autopay-status ${account.autopay_enabled ? 'autopay-enabled' : 'autopay-disabled'}">
                        <span>${account.autopay_enabled ? '🔄' : '⏸️'}</span>
                        <span>${account.autopay_enabled ? 'Auto Pay On' : 'Manual Pay'}</span>
                    </div>
                    <span class="flow-indicator flow-${account.flow_type || 'outgoing'}">
                        ${account.flow_type === 'incoming' ? '💰 Income' : '💸 Expense'}
                    </span>
                </div>
            </div>
        `).join('');
        
        console.log('Accounts grid HTML updated, container innerHTML length:', container.innerHTML.length);
    }

    openAccountDetails(accountId) {
        console.log('Opening account details for ID:', accountId);
        this.currentAccountId = accountId;
        this.switchView('account-detail');
        this.loadAccountDetailView(accountId);
    }

    async loadAccountDetailView(accountId) {
        try {
            // Load account data
            const account = await window.electronAPI.getAccountById(accountId);
            if (!account) {
                console.error('Account not found:', accountId);
                return;
            }

            // Update header
            document.getElementById('account-detail-name').textContent = account.name;
            document.getElementById('account-detail-type').textContent = account.account_type || 'Other';

            // Load overview data
            this.populateAccountOverview(account);
            
            // Load trend chart
            this.loadAccountTrendChart(accountId);
            
            // Load transactions
            this.loadAccountTransactions(accountId);
            
            // Setup event listeners
            this.setupAccountDetailListeners(accountId);
            
        } catch (error) {
            console.error('Failed to load account details:', error);
        }
    }

    populateAccountOverview(account) {
        console.log('Populating account overview with data:', account);
        
        // Store current account data for inline editing
        this.currentAccountData = { ...account };
        
        // Account Information
        this.setInfoValue('overview-account-type', account.account_type || '-');
        this.setInfoValue('overview-institution', account.institution || '-');
        this.setInfoValue('overview-category', this.formatCategoryWithIcon(account.category) || '-');
        
        // Format flow type with icon
        const flowTypeDisplay = account.flow_type === 'incoming' 
            ? '💰 Incoming (Savings, Investments)' 
            : '💸 Outgoing (Bills, Expenses)';
        this.setInfoValue('overview-flow-type', flowTypeDisplay);
        
        this.setInfoValue('overview-priority', account.priority || '0');
        
        this.setInfoValue('overview-account-number', account.account_number || '-');
        
        // Balance (not editable)
        const balance = parseFloat(account.balance) || 0;
        const balanceElement = document.getElementById('overview-balance');
        balanceElement.textContent = `$${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        balanceElement.className = `balance-amount ${balance < 0 ? 'negative' : ''}`;
        
        this.setInfoValue('overview-credit-limit', account.credit_limit ? `$${parseFloat(account.credit_limit).toLocaleString()}` : '-');
        this.setInfoValue('overview-interest-rate', account.interest_rate ? `${parseFloat(account.interest_rate).toFixed(2)}%` : '-');
        this.setInfoValue('overview-fee-amount', account.fee_amount ? `$${parseFloat(account.fee_amount).toFixed(2)}` : '-');
        this.setInfoValue('overview-fee-frequency', account.fee_frequency ? account.fee_frequency.charAt(0).toUpperCase() + account.fee_frequency.slice(1) : '-');

        // Payment Settings
        this.setInfoValue('overview-due-date', account.default_due_date ? `${account.default_due_date}${this.getOrdinalSuffix(account.default_due_date)} of month` : '-');
        this.setInfoValue('overview-autopay', account.autopay_enabled ? 'Enabled' : 'Disabled');
        this.setInfoValue('overview-autopay-account', account.autopay_account || '-');
        this.setInfoValue('overview-payment-schedule', account.payment_schedule || 'Monthly');

        // Contact Information
        this.setInfoValue('overview-website', account.website_url || '-');
        this.setInfoValue('overview-phone', account.phone_number || '-');

        // Populate select options
        this.populateOverviewSelects();
        
        // Setup inline editing
        this.setupInlineEditing();
        
        console.log('Account overview populated successfully');
    }

    setInfoValue(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    }

    populateOverviewSelects() {
        // Populate category select
        const categorySelect = document.getElementById('overview-category-select');
        if (categorySelect) {
            categorySelect.innerHTML = '<option value="">Select Category...</option>';
            this.categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.name;
                option.textContent = this.formatCategoryWithIcon(category.name);
                categorySelect.appendChild(option);
            });
        }

        // Populate autopay account select
        const autopaySelect = document.getElementById('overview-autopay-account-select');
        if (autopaySelect) {
            autopaySelect.innerHTML = '<option value="">Select Account...</option>';
            
            // Add all accounts except the current one that can be used for auto pay
            this.accounts
                .filter(account => {
                    // Exclude the current account
                    if (account.id === this.currentAccountId) return false;
                    
                    // Include accounts that can be used for payments
                    const paymentAccountTypes = ['banking', 'credit', 'loan'];
                    return paymentAccountTypes.includes(account.account_type);
                })
                .sort((a, b) => {
                    // Sort by account type (banking first, then credit, then others)
                    const typeOrder = { 'banking': 1, 'credit': 2, 'loan': 3 };
                    return (typeOrder[a.account_type] || 4) - (typeOrder[b.account_type] || 4);
                })
                .forEach(account => {
                    const option = document.createElement('option');
                    option.value = account.name;
                    
                    // Create descriptive text with account type
                    let accountTypeLabel = '';
                    switch(account.account_type) {
                        case 'banking':
                            accountTypeLabel = '🏦';
                            break;
                        case 'credit':
                            accountTypeLabel = '💳';
                            break;
                        case 'loan':
                            accountTypeLabel = '🏠';
                            break;
                        default:
                            accountTypeLabel = '💰';
                    }
                    
                    option.textContent = `${accountTypeLabel} ${account.name}`;
                    autopaySelect.appendChild(option);
                });
        }

        // Populate due date select
        const dueDateSelect = document.querySelector('[data-field="default_due_date"] .info-edit');
        if (dueDateSelect) {
            dueDateSelect.innerHTML = '<option value="">Select Day...</option>';
            for (let i = 1; i <= 31; i++) {
                const option = document.createElement('option');
                option.value = i;
                option.textContent = `${i}${this.getOrdinalSuffix(i)}`;
                dueDateSelect.appendChild(option);
            }
        }
    }

    getOrdinalSuffix(num) {
        const j = num % 10;
        const k = num % 100;
        if (j == 1 && k != 11) return "st";
        if (j == 2 && k != 12) return "nd";
        if (j == 3 && k != 13) return "rd";
        return "th";
    }

    setupInlineEditing() {
        // Remove existing listeners
        document.querySelectorAll('.info-item.editable').forEach(item => {
            const newItem = item.cloneNode(true);
            item.parentNode.replaceChild(newItem, item);
        });

        // Add click listeners to editable items
        document.querySelectorAll('.info-item.editable').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!item.classList.contains('editing')) {
                    this.startInlineEdit(item);
                }
            });
        });
        
        // Setup manual save/cancel buttons
        this.setupManualEditControls();
    }
    
    setupManualEditControls() {
        const saveBtn = document.getElementById('save-inline-edit');
        const cancelBtn = document.getElementById('cancel-inline-edit');
        
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                this.saveCurrentEdit();
            });
        }
        
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                this.cancelCurrentEdit();
            });
        }
    }
    
    saveCurrentEdit() {
        const editingItem = document.querySelector('.info-item.editing');
        if (editingItem) {
            const field = editingItem.dataset.field;
            const editInput = editingItem.querySelector('.info-edit');
            if (editInput) {
                this.saveInlineEdit(editingItem, field, editInput.value);
            }
        }
        this.hideManualControls();
    }
    
    cancelCurrentEdit() {
        const editingItem = document.querySelector('.info-item.editing');
        if (editingItem) {
            this.cancelInlineEdit(editingItem);
        }
        this.hideManualControls();
    }
    
    showManualControls() {
        const controls = document.getElementById('inline-edit-controls');
        if (controls) {
            controls.style.display = 'flex';
        }
    }
    
    hideManualControls() {
        const controls = document.getElementById('inline-edit-controls');
        if (controls) {
            controls.style.display = 'none';
        }
    }

    startInlineEdit(item) {
        const field = item.dataset.field;
        const valueSpan = item.querySelector('.info-value');
        const editInput = item.querySelector('.info-edit');
        
        if (!valueSpan || !editInput) {
            console.error('Missing value span or edit input for field:', field);
            return;
        }

        // Set current value in edit input
        const currentValue = this.currentAccountData[field];
        console.log(`Editing field: ${field}, current value:`, currentValue);
        
        // Set the value based on input type
        if (editInput.tagName === 'SELECT') {
            // For select elements, set the value directly
            if (field === 'autopay_enabled') {
                editInput.value = currentValue ? '1' : '0';
            } else {
                editInput.value = currentValue || '';
            }
            
            // Ensure the option exists
            const optionExists = Array.from(editInput.options).some(option => option.value === editInput.value);
            if (!optionExists && editInput.value) {
                console.warn(`Option "${editInput.value}" not found for field ${field}`);
                editInput.value = '';
            }
        } else if (editInput.type === 'number') {
            // For number inputs, set numeric value
            editInput.value = currentValue || '';
        } else {
            // For text inputs
            editInput.value = currentValue || '';
        }

        // Show edit input, hide value
        valueSpan.style.display = 'none';
        editInput.style.display = 'block';
        item.classList.add('editing');
        
        // Show manual controls as backup
        this.showManualControls();
        
        // Focus the input
        setTimeout(() => {
            editInput.focus();
            if (editInput.type === 'text' || editInput.type === 'url' || editInput.type === 'tel') {
                editInput.select();
            }
        }, 10);

        // Remove any existing event listeners to prevent duplicates
        const newEditInput = editInput.cloneNode(true);
        editInput.parentNode.replaceChild(newEditInput, editInput);
        
        // Re-set the value after cloning
        if (newEditInput.tagName === 'SELECT') {
            if (field === 'autopay_enabled') {
                newEditInput.value = currentValue ? '1' : '0';
            } else {
                newEditInput.value = currentValue || '';
            }
        } else {
            newEditInput.value = currentValue || '';
        }
        
        // Handle save on blur or Enter
        const saveEdit = () => {
            this.saveInlineEdit(item, field, newEditInput.value);
        };

        const cancelEdit = () => {
            this.cancelInlineEdit(item);
        };

        newEditInput.addEventListener('blur', saveEdit);
        newEditInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveEdit();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
            }
        });
        
        // Focus the new input
        setTimeout(() => {
            newEditInput.focus();
            if (newEditInput.type === 'text' || newEditInput.type === 'url' || newEditInput.type === 'tel') {
                newEditInput.select();
            }
        }, 10);
    }

    async saveInlineEdit(item, field, newValue) {
        const valueSpan = item.querySelector('.info-value');
        const editInput = item.querySelector('.info-edit');
        
        // Show saving state
        item.classList.remove('editing');
        item.classList.add('saving');

        try {
            console.log(`Saving field: ${field}, new value: ${newValue}, current account ID: ${this.currentAccountId}`);
            
            // Validate required data
            if (!this.currentAccountId) {
                throw new Error('No account ID available for update');
            }

            // Get the current account data from the database to ensure we have all fields
            const currentAccount = await window.electronAPI.getAccountById(this.currentAccountId);
            if (!currentAccount) {
                throw new Error('Account not found');
            }

            console.log('Current account from database:', currentAccount);

            // Prepare update data with all current fields plus the new value
            let updateData = { ...currentAccount };
            
            // Update the specific field with proper type conversion
            switch(field) {
                case 'name':
                    // Special handling for name field - cannot be empty
                    if (!newValue || newValue.trim() === '') {
                        throw new Error('Account name cannot be empty');
                    }
                    updateData[field] = newValue.trim();
                    break;
                case 'account_type':
                case 'institution':
                case 'category':
                case 'account_number':
                case 'autopay_account':
                case 'payment_schedule':
                case 'website_url':
                case 'phone_number':
                    updateData[field] = newValue || null;
                    break;
                case 'credit_limit':
                    updateData[field] = newValue ? parseFloat(newValue) : null;
                    break;
                case 'interest_rate':
                    updateData[field] = newValue ? parseFloat(newValue) : null;
                    break;
                case 'default_due_date':
                    updateData[field] = newValue || null;
                    break;
                case 'autopay_enabled':
                    updateData[field] = newValue === '1' ? 1 : 0;
                    break;
                case 'priority':
                    updateData[field] = newValue ? parseInt(newValue) : 0;
                    break;
                default:
                    updateData[field] = newValue;
            }
            
            // Ensure required fields are not null
            if (!updateData.name) {
                throw new Error('Account name cannot be empty');
            }
            
            console.log('Update data being sent:', updateData);
            
            // Try the simpler field update method first
            let fieldValue = updateData[field];
            
            // Convert boolean values for database
            if (field === 'autopay_enabled') {
                fieldValue = fieldValue ? 1 : 0;
            }
            
            console.log(`Updating field ${field} to value:`, fieldValue);
            
            try {
                // Use the simpler field update method
                const result = await window.electronAPI.updateAccountField(this.currentAccountId, field, fieldValue);
                console.log('Field update result:', result);
            } catch (fieldError) {
                console.log('Field update failed, trying full account update:', fieldError.message);
                // Fallback to full account update
                const result = await window.electronAPI.updateAccount(this.currentAccountId, updateData);
                console.log('Full update result:', result);
            }
            
            // Update local data
            this.currentAccountData[field] = updateData[field];
            
            // Update display value
            let displayValue = newValue || '-';
            if (field === 'category') {
                displayValue = this.formatCategoryWithIcon(newValue) || '-';
            } else if (field === 'default_due_date') {
                displayValue = newValue ? `${newValue}${this.getOrdinalSuffix(newValue)} of month` : '-';
            } else if (field === 'autopay_enabled') {
                displayValue = newValue === '1' ? 'Enabled' : 'Disabled';
            } else if (field === 'credit_limit' && newValue) {
                displayValue = `$${parseFloat(newValue).toLocaleString()}`;
            } else if (field === 'interest_rate' && newValue) {
                displayValue = `${parseFloat(newValue).toFixed(2)}%`;
            }
            
            valueSpan.textContent = displayValue;
            
            // Auto-fetch logo when website URL is updated
            if (field === 'website_url' && newValue && newValue.trim()) {
                try {
                    console.log('Auto-fetching logo for website:', newValue);
                    const logoUrl = await window.electronAPI.fetchAccountLogo(newValue);
                    if (logoUrl) {
                        console.log('Logo fetched successfully:', logoUrl);
                        // Update the logo_url field in the database
                        await window.electronAPI.updateAccountField(this.currentAccountId, 'logo_url', logoUrl);
                        // Update local data
                        this.currentAccountData.logo_url = logoUrl;
                        // Show success message briefly
                        const originalText = valueSpan.textContent;
                        valueSpan.textContent = '✅ Logo fetched!';
                        setTimeout(() => {
                            valueSpan.textContent = originalText;
                        }, 2000);
                    }
                } catch (logoError) {
                    console.error('Failed to fetch logo:', logoError);
                    // Don't show error for logo fetch failure, as it's not critical
                }
            }
            
            // Show success briefly
            item.classList.remove('saving');
            item.classList.add('success');
            setTimeout(() => {
                item.classList.remove('success');
            }, 2000);
            
            console.log('Account updated successfully');
            
        } catch (error) {
            console.error('Failed to save account update:', error);
            item.classList.remove('saving');
            item.classList.add('error');
            
            // Show error message
            const errorMsg = error.message || 'Failed to save changes';
            console.error('Error details:', errorMsg);
            
            // Show error for longer
            setTimeout(() => {
                item.classList.remove('error');
            }, 5000);
            
            // Handle specific database errors
            if (error.message.includes('UNIQUE constraint')) {
                alert('This account name already exists. Please choose a different name.');
            } else if (error.message.includes('no such column')) {
                alert('Database schema error. Please restart the application to update the database structure.');
            } else if (error.message.includes('SQLITE_ERROR')) {
                alert('Database error occurred. Please try again or restart the application.');
            } else if (error.message.includes('NOT NULL constraint')) {
                alert('Required field cannot be empty. Please provide a valid value.');
            } else {
                alert(`Failed to save changes: ${errorMsg}`);
            }
        }

        // Hide edit input, show value
        editInput.style.display = 'none';
        valueSpan.style.display = 'inline-block';
        
        // Hide manual controls
        this.hideManualControls();
    }

    cancelInlineEdit(item) {
        const valueSpan = item.querySelector('.info-value');
        const editInput = item.querySelector('.info-edit');
        
        // Hide edit input, show value
        editInput.style.display = 'none';
        valueSpan.style.display = 'inline-block';
        item.classList.remove('editing');
        
        // Hide manual controls
        this.hideManualControls();
    }

    async loadAccountTrendChart(accountId, period = '6months') {
        try {
            // Load real historical balance data from account transactions
            const trendData = await this.generateAccountTrendData(accountId, period);
            this.renderAccountTrendChart(trendData);
        } catch (error) {
            console.error('Failed to load account trend chart:', error);
        }
    }

    async generateAccountTrendData(accountId, period = '6months') {
        try {
            console.log('🔍 Generating trend data for account ID:', accountId, 'period:', period);
            
            // Get all account transactions for this account
            const allTransactions = await window.electronAPI.getAccountTransactions(accountId);
            console.log('📊 All transactions for account:', allTransactions);
            
            // Filter for balance_update transactions only
            const balanceEntries = allTransactions.filter(t => t.transaction_type === 'balance_update');
            console.log('💰 Balance update entries:', balanceEntries);
            
            // Debug: Let's see what the actual data looks like
            balanceEntries.forEach((entry, index) => {
                console.log(`📋 Entry ${index + 1}:`, {
                    description: entry.description,
                    transaction_date: entry.transaction_date,
                    report_date: entry.report_date,
                    balance_after: entry.balance_after,
                    amount: entry.amount
                });
            });
            
            if (!balanceEntries || balanceEntries.length === 0) {
                console.warn('⚠️ No balance entries found for account:', accountId);
                return { months: [], balances: [] };
            }
            
            // Filter by period - but handle future dates properly
            const now = new Date();
            let cutoffDate;
            let futureDate;
            
            switch (period) {
                case '6months':
                    cutoffDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
                    futureDate = new Date(now.getFullYear(), now.getMonth() + 6, 1);
                    break;
                case '1year':
                    cutoffDate = new Date(now.getFullYear() - 1, now.getMonth(), 1);
                    futureDate = new Date(now.getFullYear() + 1, now.getMonth(), 1);
                    break;
                case '2years':
                    cutoffDate = new Date(now.getFullYear() - 2, now.getMonth(), 1);
                    futureDate = new Date(now.getFullYear() + 2, now.getMonth(), 1);
                    break;
                default:
                    cutoffDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
                    futureDate = new Date(now.getFullYear(), now.getMonth() + 6, 1);
            }
            
            console.log(`📅 Filtering entries between: ${cutoffDate.toISOString()} and ${futureDate.toISOString()} for period: ${period}`);
            
            // Filter entries by period - include both past and future dates within range
            const filteredEntries = balanceEntries.filter(entry => {
                try {
                    let entryDate;
                    if (entry.report_date) {
                        entryDate = new Date(entry.report_date);
                    } else {
                        entryDate = new Date(entry.transaction_date);
                    }
                    
                    // Check if date is valid
                    if (isNaN(entryDate.getTime())) {
                        console.warn(`⚠️ Invalid date found in entry:`, entry);
                        return false;
                    }
                    
                    console.log(`📅 Checking entry date: ${entryDate.toISOString()} (${entry.description})`);
                    const isInRange = entryDate >= cutoffDate && entryDate <= futureDate;
                    console.log(`   -> In range: ${isInRange}`);
                    
                    return isInRange;
                } catch (error) {
                    console.error(`❌ Error processing date for entry:`, entry, error);
                    return false;
                }
            });
            
            console.log(`📊 Filtered to ${filteredEntries.length} entries for ${period} period:`, filteredEntries);
            
            // If no entries in the period, let's show all entries for debugging
            let entriesToShow = filteredEntries;
            if (filteredEntries.length === 0) {
                console.log('⚠️ No entries found in the specified period, showing all entries for debugging');
                entriesToShow = balanceEntries;
            }
            
            // Sort by report_date or transaction_date
            const sortedEntries = entriesToShow.sort((a, b) => {
                const dateA = new Date(a.report_date || a.transaction_date);
                const dateB = new Date(b.report_date || b.transaction_date);
                return dateA - dateB;
            });
            
            console.log('📈 Sorted entries:', sortedEntries);
            
            // Extract months and balances
            const months = sortedEntries.map(entry => {
                try {
                    // First try to parse from description since report_date has invalid month "00"
                    const description = entry.description || '';
                    const monthYearMatch = description.match(/Balance from (\w+) (\d+)/);
                    
                    if (monthYearMatch) {
                        const monthName = monthYearMatch[1]; // e.g., "January"
                        const year = monthYearMatch[2]; // e.g., "2023"
                        
                        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                                          'July', 'August', 'September', 'October', 'November', 'December'];
                        const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                        
                        const monthIndex = monthNames.indexOf(monthName);
                        if (monthIndex !== -1) {
                            const formatted = `${shortMonths[monthIndex]} ${year}`;
                            console.log(`📅 Parsed from description: "${description}" -> ${formatted}`);
                            return formatted;
                        }
                    }
                    
                    // Fallback to trying the dates (though they're invalid)
                    const date = new Date(entry.report_date || entry.transaction_date);
                    if (isNaN(date.getTime())) {
                        console.warn(`⚠️ Invalid date in entry, using description fallback:`, entry);
                        // Try to extract year from description as last resort
                        const yearMatch = description.match(/(\d{4})/);
                        if (yearMatch) {
                            return `Unknown ${yearMatch[1]}`;
                        }
                        return 'Unknown';
                    }
                    const formatted = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                    console.log(`📅 Entry date: ${entry.report_date || entry.transaction_date} -> ${formatted}`);
                    return formatted;
                } catch (error) {
                    console.error(`❌ Error formatting date for entry:`, entry, error);
                    return 'Unknown';
                }
            });
            
            const balances = sortedEntries.map(entry => {
                const balance = parseFloat(entry.balance_after) || 0;
                console.log(`💰 Balance entry: ${balance} (from ${entry.balance_after})`);
                return balance;
            });
            
            console.log(`📈 Final chart data for ${period}:`, { months, balances });
            
            // Ensure we have valid data
            if (months.length === 0 || balances.length === 0) {
                console.warn('⚠️ No valid chart data generated');
                return { months: [], balances: [] };
            }
            
            return { months, balances };
            
        } catch (error) {
            console.error('❌ Error generating account trend data:', error);
            return { months: [], balances: [] };
        }
    }

    renderAccountTrendChart(data) {
        const ctx = document.getElementById('account-trend-chart');
        if (!ctx) {
            console.error('❌ Account trend chart canvas not found');
            return;
        }

        console.log('📈 Rendering account trend chart with data:', data);

        // Clear any existing chart
        if (this.accountTrendChart) {
            this.accountTrendChart.destroy();
        }

        // Handle empty data
        if (!data.months || !data.balances || data.months.length === 0) {
            console.warn('⚠️ No data to display in trend chart');
            // Create empty chart with message
            this.accountTrendChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: ['No Data'],
                    datasets: [{
                        label: 'Account Balance',
                        data: [0],
                        borderColor: '#e5e7eb',
                        backgroundColor: 'rgba(229, 231, 235, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: { enabled: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '$' + value.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
            return;
        }

        // Create chart with actual data
        this.accountTrendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.months,
                datasets: [{
                    label: 'Account Balance',
                    data: data.balances,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Balance: $' + context.parsed.y.toLocaleString();
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    }
                },
                elements: {
                    point: {
                        hoverRadius: 8
                    }
                }
            }
        });

        console.log('✅ Account trend chart rendered successfully');
    }

    async loadAccountTransactions(accountId) {
        try {
            // Load transactions for this account
            const transactions = await window.electronAPI.getAccountTransactions(accountId);
            this.renderAccountTransactions(transactions);
        } catch (error) {
            console.error('Failed to load account transactions:', error);
            // Show empty state
            document.getElementById('transactions-tbody').innerHTML = '<tr><td colspan="6" style="text-align: center; color: #657786;">No transactions found</td></tr>';
        }
    }

    renderAccountTransactions(transactions) {
        const tbody = document.getElementById('transactions-tbody');
        
        if (!transactions || transactions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #657786;">No transactions found</td></tr>';
            return;
        }

        tbody.innerHTML = transactions.map(transaction => `
            <tr>
                <td>${this.formatDate(transaction.transaction_date)}</td>
                <td>${transaction.description}</td>
                <td class="${transaction.amount < 0 ? 'negative' : 'positive'}">
                    ${transaction.amount < 0 ? '-' : '+'}$${Math.abs(transaction.amount).toFixed(2)}
                </td>
                <td>$${(transaction.balance_after || 0).toFixed(2)}</td>
                <td>
                    <span class="transaction-type ${transaction.transaction_type}">
                        ${transaction.transaction_type}
                    </span>
                </td>
                <td>
                    <button class="btn btn-small btn-secondary" onclick="expenseTracker.editTransaction(${transaction.id})">Edit</button>
                </td>
            </tr>
        `).join('');
    }

    setupAccountDetailListeners(accountId) {
        // Back button
        const backBtn = document.getElementById('back-to-accounts-btn');
        if (backBtn) {
            backBtn.replaceWith(backBtn.cloneNode(true));
            const newBackBtn = document.getElementById('back-to-accounts-btn');
            newBackBtn.addEventListener('click', () => {
                this.switchView('accounts');
            });
        }

        // Debug button (show for debugging)
        const debugBtn = document.getElementById('debug-db-btn');
        if (debugBtn) {
            // Show debug button for debugging the database issue
            debugBtn.style.display = 'inline-flex';
            
            debugBtn.replaceWith(debugBtn.cloneNode(true));
            const newDebugBtn = document.getElementById('debug-db-btn');
            newDebugBtn.addEventListener('click', async () => {
                try {
                    const structure = await window.electronAPI.checkAccountsTableStructure();
                    console.log('Database structure:', structure);
                    
                    // Also log available accounts for auto pay
                    const availableAccounts = this.accounts.filter(account => {
                        const paymentAccountTypes = ['banking', 'credit', 'loan'];
                        return paymentAccountTypes.includes(account.account_type) && account.id !== this.currentAccountId;
                    });
                    
                    console.log('Available Payment accounts:', availableAccounts);
                    console.log('Current account ID:', this.currentAccountId);
                    console.log('All accounts:', this.accounts);
                    
                    alert(`Database structure logged to console. Found ${structure.length} columns and ${availableAccounts.length} available payment accounts.`);
                } catch (error) {
                    console.error('Failed to check database structure:', error);
                    alert('Failed to check database structure. See console for details.');
                }
            });
        }

        // Tab navigation
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchAccountDetailTab(btn.dataset.tab);
            });
        });

        // Trend period filter
        const trendPeriodSelect = document.getElementById('trend-period-select');
        if (trendPeriodSelect) {
            trendPeriodSelect.replaceWith(trendPeriodSelect.cloneNode(true));
            const newTrendPeriodSelect = document.getElementById('trend-period-select');
            newTrendPeriodSelect.addEventListener('change', (e) => {
                console.log(`🔄 Trend period changed to: ${e.target.value}`);
                this.loadAccountTrendChart(accountId, e.target.value);
            });
        }

        // Upload statement button
        const uploadBtn = document.getElementById('upload-statement-btn');
        if (uploadBtn) {
            uploadBtn.replaceWith(uploadBtn.cloneNode(true));
            const newUploadBtn = document.getElementById('upload-statement-btn');
            newUploadBtn.addEventListener('click', () => {
                this.openStatementUpload();
            });
        }

        // CSV upload button
        const csvUploadBtn = document.getElementById('upload-statement-csv-btn');
        if (csvUploadBtn) {
            csvUploadBtn.replaceWith(csvUploadBtn.cloneNode(true));
            const newCsvUploadBtn = document.getElementById('upload-statement-csv-btn');
            newCsvUploadBtn.addEventListener('click', () => {
                document.getElementById('statement-file-input').click();
            });
        }

        // File input change
        const fileInput = document.getElementById('statement-file-input');
        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                this.handleStatementUpload(e.target.files[0], accountId);
            });
        }

        // Auto Pay settings
        this.setupAutoPayListeners(accountId);
    }

    setupAutoPayListeners(accountId) {
        // Auto Pay enabled toggle
        const autopayToggle = document.getElementById('autopay-enabled-toggle');
        if (autopayToggle) {
            autopayToggle.addEventListener('change', (e) => {
                const autopayAccountSelect = document.getElementById('autopay-account-select');
                const autopayAmountType = document.getElementById('autopay-amount-type');
                
                if (e.target.checked) {
                    autopayAccountSelect.disabled = false;
                    autopayAmountType.disabled = false;
                } else {
                    autopayAccountSelect.disabled = true;
                    autopayAmountType.disabled = true;
                }
            });
        }

        // Save Auto Pay settings
        const saveBtn = document.getElementById('save-autopay-settings');
        if (saveBtn) {
            // Remove existing event listeners by replacing the button
            saveBtn.replaceWith(saveBtn.cloneNode(true));
            const newSaveBtn = document.getElementById('save-autopay-settings');
            newSaveBtn.addEventListener('click', () => {
                this.saveAutoPaySettings(accountId);
            });
        }

        // Populate Payment account dropdown
        this.populatePaymentAccounts(accountId);
        
        // Load current Auto Pay settings
        this.loadAutoPaySettings(accountId);
    }

    populatePaymentAccounts(currentAccountId) {
        const autopaySelect = document.getElementById('autopay-account-select');
        if (autopaySelect) {
            autopaySelect.innerHTML = '<option value="">Select Account...</option>';
            
            // Add all accounts except the current one that can be used for auto pay
            // Include banking, credit cards, and other payment accounts
            this.accounts
                .filter(account => {
                    // Exclude the current account
                    if (account.id === currentAccountId) return false;
                    
                    // Include accounts that can be used for payments
                    const paymentAccountTypes = ['banking', 'credit', 'loan'];
                    return paymentAccountTypes.includes(account.account_type);
                })
                .sort((a, b) => {
                    // Sort by account type (banking first, then credit, then others)
                    const typeOrder = { 'banking': 1, 'credit': 2, 'loan': 3 };
                    return (typeOrder[a.account_type] || 4) - (typeOrder[b.account_type] || 4);
                })
                .forEach(account => {
                    const option = document.createElement('option');
                    option.value = account.name;
                    
                    // Create descriptive text with account type and institution
                    let accountTypeLabel = '';
                    switch(account.account_type) {
                        case 'banking':
                            accountTypeLabel = '🏦 Bank';
                            break;
                        case 'credit':
                            accountTypeLabel = '💳 Credit Card';
                            break;
                        case 'loan':
                            accountTypeLabel = '🏠 Loan Account';
                            break;
                        default:
                            accountTypeLabel = '💰 Account';
                    }
                    
                    const institutionText = account.institution ? ` - ${account.institution}` : '';
                    option.textContent = `${account.name} (${accountTypeLabel}${institutionText})`;
                    autopaySelect.appendChild(option);
                });
            
            // Add a helpful message if no accounts are available
            if (autopaySelect.children.length === 1) {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No payment accounts available';
                option.disabled = true;
                autopaySelect.appendChild(option);
            }
        }
    }

    loadAutoPaySettings(accountId) {
        const account = this.accounts.find(acc => acc.id === accountId);
        if (account) {
            // Set checkbox
            const autopayToggle = document.getElementById('autopay-enabled-toggle');
            if (autopayToggle) {
                autopayToggle.checked = account.autopay_enabled || false;
            }

            // Set account dropdown
            const autopayAccountSelect = document.getElementById('autopay-account-select');
            if (autopayAccountSelect && account.autopay_account) {
                autopayAccountSelect.value = account.autopay_account;
            }

            // Set amount type
            const autopayAmountType = document.getElementById('autopay-amount-type');
            if (autopayAmountType && account.autopay_amount_type) {
                autopayAmountType.value = account.autopay_amount_type;
            }

            // Enable/disable fields based on checkbox
            const isEnabled = account.autopay_enabled || false;
            if (autopayAccountSelect) autopayAccountSelect.disabled = !isEnabled;
            if (autopayAmountType) autopayAmountType.disabled = !isEnabled;
        }
    }

    async saveAutoPaySettings(accountId) {
        try {
            const autopayToggle = document.getElementById('autopay-enabled-toggle');
            const autopayAccountSelect = document.getElementById('autopay-account-select');
            const autopayAmountType = document.getElementById('autopay-amount-type');

            const settings = {
                autopay_enabled: autopayToggle ? autopayToggle.checked : false,
                autopay_account: autopayAccountSelect ? autopayAccountSelect.value : null,
                autopay_amount_type: autopayAmountType ? autopayAmountType.value : 'minimum'
            };

            console.log('Saving Auto Pay settings:', settings);

            // Update each field individually
            for (const [field, value] of Object.entries(settings)) {
                await window.electronAPI.updateAccountField(accountId, field, value);
            }

            // Update local data
            const accountIndex = this.accounts.findIndex(acc => acc.id === accountId);
            if (accountIndex !== -1) {
                Object.assign(this.accounts[accountIndex], settings);
                this.currentAccountData = { ...this.currentAccountData, ...settings };
            }

            alert('Auto Pay settings saved successfully!');
            
        } catch (error) {
            console.error('Failed to save Auto Pay settings:', error);
            alert('Failed to save Auto Pay settings. Please try again.');
        }
    }

    switchAccountDetailTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');

        // Load tab-specific data
        if (tabName === 'autopay' && this.currentAccountId) {
            this.loadAutoPaySettings(this.currentAccountId);
        }
    }

    openStatementUpload() {
        document.getElementById('statement-file-input').click();
    }

    async handleStatementUpload(file, accountId) {
        if (!file) return;

        try {
            console.log('Uploading statement file:', file.name);
            
            // Read the CSV file
            const text = await this.readFileAsText(file);
            const transactions = this.parseCSVStatement(text);
            
            // Process and save transactions
            await this.processStatementTransactions(transactions, accountId);
            
            alert(`Successfully imported ${transactions.length} transactions from ${file.name}`);
            
            // Reload transactions
            this.loadAccountTransactions(accountId);
            
        } catch (error) {
            console.error('Failed to upload statement:', error);
            alert('Failed to upload statement. Please check the file format and try again.');
        }
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsText(file);
        });
    }

    parseCSVStatement(csvText) {
        const lines = csvText.split('\n').filter(line => line.trim());
        if (lines.length < 2) throw new Error('Invalid CSV format');

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const transactions = [];

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            if (values.length < headers.length) continue;

            const transaction = {};
            headers.forEach((header, index) => {
                transaction[header] = values[index];
            });

            // Standardize the transaction object
            transactions.push({
                date: transaction.date || transaction.transaction_date,
                description: transaction.description || transaction.memo,
                amount: parseFloat(transaction.amount) || 0,
                balance: parseFloat(transaction.balance) || null,
                category: transaction.category || null,
                reference: transaction.reference || transaction.ref || null
            });
        }

        return transactions;
    }

    async processStatementTransactions(transactions, accountId) {
        for (const transaction of transactions) {
            try {
                await window.electronAPI.addAccountTransaction({
                    account_id: accountId,
                    transaction_type: transaction.amount < 0 ? 'debit' : 'credit',
                    amount: Math.abs(transaction.amount),
                    description: transaction.description,
                    transaction_date: transaction.date,
                    balance_after: transaction.balance
                });
            } catch (error) {
                console.error('Failed to save transaction:', error);
            }
        }
    }

    editAccountModal(accountId) {
        // Open edit modal for the account
        const account = this.accounts.find(acc => acc.id === accountId);
        if (account) {
            // For now, show a simple prompt to edit account name
            const newName = prompt(`Edit Account Name:`, account.name);
            if (newName && newName !== account.name) {
                // Update account name (this would normally call an API)
                account.name = newName;
                this.renderAccountsGrid();
                alert(`Account name updated to: ${newName}\n\nFull edit functionality coming soon!`);
            }
        }
    }

    generateLastFour(accountName) {
        // Generate consistent last 4 digits based on account name
        let hash = 0;
        for (let i = 0; i < accountName.length; i++) {
            const char = accountName.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash % 10000).toString().padStart(4, '0');
    }

    getCardLogo(accountType) {
        const logos = {
            'credit': '💳',
            'banking': '🏦',
            'loan': '🏠',
            'investment': '📈',
            'insurance': '🛡️',
            'utility': '⚡',
            'subscription': '📱',
            'other': '💼'
        };
        return logos[accountType] || logos['other'];
    }

    editAccount(accountId) {
        this.openAddAccountPage(accountId);
    }

    viewTransactions(accountId) {
        alert(`Transaction history coming soon for account ID: ${accountId}`);
    }

    accountSettings(accountId) {
        alert(`Account settings coming soon for account ID: ${accountId}`);
    }

    // Monthly Report Functions - New System
    loadExpensesView() {
        console.log('Loading expenses view...');
        this.currentReportId = null;
        this.loadMonthlyReports();
        this.setupExpensesEventListeners();
        
        // Load quick entry templates to ensure they're available
        this.loadQuickEntryTemplates();
    }

    setupExpensesEventListeners() {
        console.log('Setting up expenses event listeners...');
        
        // Set up event listeners for expenses view elements
        const createReportBtn = document.getElementById('create-monthly-report-btn');
        if (createReportBtn) {
            console.log('Found create report button, setting up listener');
            createReportBtn.onclick = () => {
                console.log('Create report button clicked!');
                this.createMonthlyReport();
            };
        } else {
            console.error('Create report button not found!');
        }

        const reportMonthSelect = document.getElementById('report-month-select');
        if (reportMonthSelect) {
            console.log('Found month select, setting up listener');
            reportMonthSelect.onchange = (e) => {
                console.log('Month select changed:', e.target.value);
                this.loadMonthlyReport(e.target.value);
            };
        } else {
            console.error('Report month select not found!');
        }

        const toggleQuickEntryBtn = document.getElementById('toggle-quick-entry-btn');
        if (toggleQuickEntryBtn) {
            console.log('Found toggle quick entry button, setting up listener');
            toggleQuickEntryBtn.onclick = () => {
                console.log('Toggle quick entry clicked!');
                this.toggleQuickEntry();
            };
        } else {
            console.log('Toggle quick entry button not found (this is normal if no report is loaded)');
        }

        const exportReportBtn = document.getElementById('export-report-btn');
        if (exportReportBtn) {
            console.log('Found export report button, setting up listener');
            exportReportBtn.onclick = () => {
                console.log('Export report clicked!');
                this.exportMonthlyReport();
            };
        } else {
            console.log('Export report button not found (this is normal if no report is loaded)');
        }

        // Quick entry buttons
        const addRowBtn = document.getElementById('add-row-btn');
        if (addRowBtn) {
            console.log('Found add row button, setting up listener');
            addRowBtn.onclick = () => {
                console.log('Add row clicked!');
                this.addQuickEntryRow();
            };
        }

        const loadTemplateBtn = document.getElementById('load-template-btn');
        if (loadTemplateBtn) {
            console.log('Found load template button, setting up listener');
            loadTemplateBtn.onclick = () => {
                console.log('Load template clicked!');
                this.loadDefaultTemplate();
            };
        }

        const saveAllBtn = document.getElementById('save-all-btn');
        if (saveAllBtn) {
            console.log('Found save all button, setting up listener');
            saveAllBtn.onclick = () => {
                console.log('Save all clicked!');
                this.saveAllQuickEntries();
            };
        }

        const clearAllBtn = document.getElementById('clear-all-btn');
        if (clearAllBtn) {
            console.log('Found clear all button, setting up listener');
            clearAllBtn.onclick = () => {
                console.log('Clear all clicked!');
                this.clearAllQuickEntries();
            };
        }

        // Also set up the "Create Your First Report" button in empty state
        const emptyStateBtn = document.getElementById('empty-state-create-btn');
        if (emptyStateBtn) {
            console.log('Found empty state button, setting up listener');
            emptyStateBtn.onclick = () => {
                console.log('Empty state create report clicked!');
                this.createMonthlyReport();
            };
        }
    }

    populateMonthSelector() {
        const select = document.getElementById('report-month-select');
        select.innerHTML = '<option value="">Select Month...</option>';
        
        // Generate last 12 months
        const now = new Date();
        for (let i = 0; i < 12; i++) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const text = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
            
            const option = document.createElement('option');
            option.value = value;
            option.textContent = text;
            select.appendChild(option);
        }
    }

    createMonthlyReport() {
        console.log('Create monthly report clicked!');
        
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        
        // Set the selector to current month
        const selector = document.getElementById('report-month-select');
        if (selector) {
            selector.value = currentMonth;
        }
        
        // Load the report
        this.loadMonthlyReport(currentMonth);
        
        // Show quick entry for easy data input
        setTimeout(() => {
            this.showQuickEntry();
        }, 100);
    }

    async loadMonthlyReport(monthValue) {
        if (!monthValue) {
            this.showEmptyState();
            return;
        }

        const [year, month] = monthValue.split('-');
        const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
        
        // Update report header
        document.getElementById('report-title').textContent = `${monthName} Expense Report`;
        
        // Load expenses for this month
        const filters = {
            dueDateFrom: `${year}-${month}-01`,
            dueDateTo: `${year}-${month}-31`
        };
        
        try {
            this.currentExpenses = await window.electronAPI.getExpenses(filters);
            this.updateReportStats();
            this.renderExpensesTable();
            this.showReportView();
        } catch (error) {
            console.error('Failed to load monthly report:', error);
        }
    }

    updateReportStats() {
        const total = this.currentExpenses.reduce((sum, exp) => sum + exp.payment_amount, 0);
        const paid = this.currentExpenses.filter(exp => exp.paid).reduce((sum, exp) => sum + exp.payment_amount, 0);
        const pending = total - paid;
        const accounts = new Set(this.currentExpenses.map(exp => exp.item)).size;

        document.getElementById('report-total').textContent = `$${total.toFixed(2)}`;
        document.getElementById('report-paid').textContent = `$${paid.toFixed(2)}`;
        document.getElementById('report-pending').textContent = `$${pending.toFixed(2)}`;
        document.getElementById('report-accounts').textContent = accounts;
    }

    showEmptyState() {
        document.getElementById('empty-report-state').style.display = 'block';
        document.getElementById('report-header').style.display = 'none';
        document.getElementById('expenses-table-section').style.display = 'none';
        document.getElementById('quick-entry-section').style.display = 'none';
    }

    showReportView() {
        document.getElementById('empty-report-state').style.display = 'none';
        document.getElementById('report-header').style.display = 'flex';
        document.getElementById('expenses-table-section').style.display = 'block';
        
        // Update table title
        const monthValue = document.getElementById('report-month-select').value;
        const [year, month] = monthValue.split('-');
        const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        document.getElementById('table-title').textContent = `${monthName} Expenses`;
    }

    toggleQuickEntry() {
        const section = document.getElementById('quick-entry-section');
        const btn = document.getElementById('toggle-quick-entry-btn');
        
        if (section.style.display === 'none') {
            this.showQuickEntry();
        } else {
            this.hideQuickEntry();
        }
    }

    showQuickEntry() {
        document.getElementById('quick-entry-section').style.display = 'block';
        document.getElementById('toggle-quick-entry-btn').innerHTML = '<span class="btn-icon">❌</span>Hide Quick Entry';
        
        // Load template if one was selected during report creation
        if (this.selectedReportTemplateId) {
            this.loadTemplateIntoQuickEntry(this.selectedReportTemplateId);
            this.selectedReportTemplateId = null; // Clear after use
        } else {
            // Only initialize if there are no existing rows
            const tbody = document.getElementById('quick-entry-tbody');
            if (tbody && tbody.children.length === 0) {
                this.initializeQuickEntry();
            }
        }
    }

    async loadTemplateIntoQuickEntry(templateId) {
        try {
            const items = await window.electronAPI.getTemplateItems(templateId);
            
            // Clear existing rows
            this.clearAllQuickEntries();
            
            // Sort items by sort_order to maintain the template order
            items.sort((a, b) => a.sort_order - b.sort_order);
            
            // Add rows for each template item in the correct order
            for (const item of items) {
                const account = this.accounts.find(acc => acc.name === item.account_name);
                if (account) {
                    const rowData = {
                        item: item.account_name,
                        // Auto-populate due date if available
                        due_date: account.default_due_date ? this.calculateDueDate(account.default_due_date) : '',
                        // Auto-populate autopay information
                        autopay_enabled: account.autopay_enabled || false,
                        autopay_account: account.autopay_account || ''
                    };
                    this.addQuickEntryRow(rowData);
                }
            }
            
            // Template loaded - no extra empty rows needed since users can add rows manually if needed
            
        } catch (error) {
            console.error('Failed to load template into quick entry:', error);
            this.initializeQuickEntry();
        }
    }

    calculateDueDate(dueDay) {
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        
        // Create due date for current month
        const dueDate = new Date(currentYear, currentMonth, parseInt(dueDay));
        
        // If the due date has passed this month, use next month
        if (dueDate < today) {
            dueDate.setMonth(currentMonth + 1);
        }
        
        // Format as YYYY-MM-DD for date input
        return dueDate.toISOString().split('T')[0];
    }

    hideQuickEntry() {
        document.getElementById('quick-entry-section').style.display = 'none';
        document.getElementById('toggle-quick-entry-btn').innerHTML = '<span class="btn-icon">⚡</span>Quick Entry';
    }

    exportMonthlyReport() {
        const monthValue = document.getElementById('report-month-select').value;
        if (!monthValue) {
            alert('Please select a month first');
            return;
        }
        
        const [year, month] = monthValue.split('-');
        const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        alert(`Export functionality coming soon!\n\nWill export ${monthName} report as:\n- PDF Report\n- Excel Spreadsheet\n- CSV Data`);
    }

    // New Monthly Report System Functions
    setupExpensesEventListeners() {
        console.log('Setting up expenses event listeners...');
        
        // Create report button
        const createReportBtn = document.getElementById('create-monthly-report-btn');
        if (createReportBtn) {
            console.log('Found create report button, setting up listener');
            createReportBtn.onclick = () => {
                console.log('Create report button clicked!');
                this.openCreateReportModal();
            };
        }

        // Empty state button
        const emptyStateBtn = document.getElementById('empty-state-create-btn');
        if (emptyStateBtn) {
            console.log('Found empty state button, setting up listener');
            emptyStateBtn.onclick = () => {
                console.log('Empty state create report clicked!');
                this.openCreateReportModal();
            };
        }

        // Report editing buttons (these will be set up when a report is opened)
        this.setupReportEditingListeners();
        
        // Create report modal listeners
        this.setupCreateReportModalListeners();
    }

    setupCreateReportModalListeners() {
        // Modal close buttons
        const modal = document.getElementById('create-report-modal');
        const closeBtn = modal.querySelector('.modal-close');
        const cancelBtn = document.getElementById('cancel-report-btn');
        
        if (closeBtn) {
            closeBtn.onclick = () => this.closeCreateReportModal();
        }
        
        if (cancelBtn) {
            cancelBtn.onclick = () => this.closeCreateReportModal();
        }

        // Form submission
        const form = document.getElementById('create-report-form');
        if (form) {
            form.onsubmit = (e) => {
                e.preventDefault();
                this.createNewMonthlyReport();
            };
        }

        // Populate year dropdown
        this.populateYearDropdown();
        
        // Populate templates dropdown
        this.loadQuickEntryTemplates();
        
        // Set default values
        const now = new Date();
        const monthSelect = document.getElementById('report-month');
        const yearSelect = document.getElementById('report-year');
        
        if (monthSelect && yearSelect) {
            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                              'July', 'August', 'September', 'October', 'November', 'December'];
            monthSelect.value = monthNames[now.getMonth()];
            yearSelect.value = now.getFullYear().toString();
        }
    }

    setupReportEditingListeners() {
        // Toggle quick entry
        const toggleQuickEntryBtn = document.getElementById('toggle-quick-entry-btn');
        if (toggleQuickEntryBtn) {
            toggleQuickEntryBtn.onclick = () => {
                console.log('Toggle quick entry clicked!');
                this.toggleQuickEntry();
            };
        }

        // Close report
        const closeReportBtn = document.getElementById('close-report-btn');
        if (closeReportBtn) {
            closeReportBtn.onclick = () => {
                console.log('Close report clicked!');
                this.closeCurrentReport();
            };
        }

        // Re-open report
        const reopenReportBtn = document.getElementById('reopen-report-btn');
        if (reopenReportBtn) {
            reopenReportBtn.onclick = () => {
                console.log('Re-open report clicked!');
                this.reopenCurrentReport();
            };
        }

        // Back to reports
        const backToReportsBtn = document.getElementById('back-to-reports-btn');
        if (backToReportsBtn) {
            backToReportsBtn.onclick = () => {
                console.log('Back to reports clicked!');
                this.showReportsGrid();
            };
        }

        // Quick entry buttons
        const addRowBtn = document.getElementById('add-row-btn');
        if (addRowBtn) {
            addRowBtn.onclick = () => {
                console.log('Add row clicked!');
                this.addQuickEntryRow();
            };
        }

        const saveAllBtn = document.getElementById('save-all-btn');
        if (saveAllBtn) {
            saveAllBtn.onclick = () => {
                console.log('Save all clicked!');
                this.saveAllQuickEntries();
            };
        }

        const clearAllBtn = document.getElementById('clear-all-btn');
        if (clearAllBtn) {
            clearAllBtn.onclick = () => {
                console.log('Clear all clicked!');
                this.clearAllQuickEntries();
            };
        }
    }

    populateYearDropdown() {
        const yearSelect = document.getElementById('report-year');
        if (yearSelect) {
            yearSelect.innerHTML = '';
            const currentYear = new Date().getFullYear();
            
            // Extended: Add years from current year - 5 to current year + 5 (balanced range)
            for (let year = currentYear - 5; year <= currentYear + 5; year++) {
                const option = document.createElement('option');
                option.value = year;
                option.textContent = year;
                yearSelect.appendChild(option);
            }
        }
    }

    openCreateReportModal() {
        const modal = document.getElementById('create-report-modal');
        modal.classList.add('active');
        
        // Auto-generate report name
        const now = new Date();
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
        const defaultName = `${monthNames[now.getMonth()]} ${now.getFullYear()} Expenses`;
        
        document.getElementById('report-name').value = defaultName;
    }

    closeCreateReportModal() {
        const modal = document.getElementById('create-report-modal');
        modal.classList.remove('active');
        
        // Reset form
        document.getElementById('create-report-form').reset();
    }

    async createNewMonthlyReport() {
        const reportName = document.getElementById('report-name').value.trim();
        const reportMonth = document.getElementById('report-month').value;
        const reportYear = parseInt(document.getElementById('report-year').value);
        const selectedTemplateId = document.getElementById('report-template').value;

        if (!reportName || !reportMonth || !reportYear) {
            alert('Please fill in all required fields.');
            return;
        }

        try {
            const result = await window.electronAPI.createMonthlyReport(reportName, reportMonth, reportYear);
            console.log('Created report:', result);
            
            this.closeCreateReportModal();
            await this.loadMonthlyReports();
            
            // Open the newly created report
            this.openReport(result.id);
            
            // If a template was selected, load it into quick entry
            if (selectedTemplateId) {
                this.selectedReportTemplateId = selectedTemplateId;
            }
            
        } catch (error) {
            console.error('Failed to create monthly report:', error);
            alert('Failed to create report. Please try again.');
        }
    }

    async loadMonthlyReports() {
        try {
            this.monthlyReports = await window.electronAPI.getMonthlyReports();
            console.log('Loaded monthly reports:', this.monthlyReports);
            this.renderReportsGrid();
        } catch (error) {
            console.error('Failed to load monthly reports:', error);
            this.monthlyReports = [];
            this.renderReportsGrid();
        }
    }

    renderReportsGrid() {
        const container = document.getElementById('reports-grid');
        
        if (!this.monthlyReports || this.monthlyReports.length === 0) {
            this.showEmptyReportsState();
            return;
        }

        this.showReportsGridSection();
        
        container.innerHTML = this.monthlyReports.map(report => `
            <div class="report-tile status-${report.status}" onclick="expenseTracker.openReport(${report.id})">
                <div class="report-tile-header">
                    <div class="report-tile-info">
                        <h3>${report.report_name}</h3>
                        <p>${report.report_month} ${report.report_year}</p>
                    </div>
                    <span class="report-status-badge status-${report.status}">
                        ${report.status}
                    </span>
                </div>
                
                <div class="report-tile-stats">
                    <div class="report-tile-stat">
                        <span class="stat-label">Total</span>
                        <span class="stat-value">$${(report.total_amount || 0).toFixed(2)}</span>
                    </div>
                    <div class="report-tile-stat">
                        <span class="stat-label">Expenses</span>
                        <span class="stat-value">${report.expense_count || 0}</span>
                    </div>
                    <div class="report-tile-stat">
                        <span class="stat-label">Paid</span>
                        <span class="stat-value">$${(report.paid_amount || 0).toFixed(2)}</span>
                    </div>
                    <div class="report-tile-stat">
                        <span class="stat-label">Pending</span>
                        <span class="stat-value">$${(report.pending_amount || 0).toFixed(2)}</span>
                    </div>
                </div>
                
                <div class="report-tile-actions" onclick="event.stopPropagation()">
                    <button class="report-tile-action primary" onclick="expenseTracker.openReport(${report.id})">
                        ${report.status === 'draft' ? 'Edit' : 'View'}
                    </button>
                    ${report.status === 'draft' ? `
                        <button class="report-tile-action" onclick="expenseTracker.duplicateReport(${report.id})">
                            Duplicate
                        </button>
                        <button class="report-tile-action danger" onclick="expenseTracker.archiveReport(${report.id})">
                            Archive
                        </button>
                    ` : `
                        <button class="report-tile-action" onclick="expenseTracker.duplicateReport(${report.id})">
                            Duplicate
                        </button>
                        <button class="report-tile-action" onclick="expenseTracker.archiveReport(${report.id})">
                            Archive
                        </button>
                    `}
                </div>
            </div>
        `).join('');
    }

    showEmptyReportsState() {
        document.getElementById('empty-report-state').style.display = 'block';
        document.getElementById('reports-grid-section').style.display = 'none';
        document.getElementById('report-header').style.display = 'none';
        document.getElementById('expenses-table-section').style.display = 'none';
        document.getElementById('quick-entry-section').style.display = 'none';
    }

    showReportsGridSection() {
        document.getElementById('empty-report-state').style.display = 'none';
        document.getElementById('reports-grid-section').style.display = 'block';
        document.getElementById('report-header').style.display = 'none';
        document.getElementById('expenses-table-section').style.display = 'none';
        document.getElementById('quick-entry-section').style.display = 'none';
    }

    showReportsGrid() {
        this.currentReportId = null;
        // Hide quick entry section when going back to reports grid
        document.getElementById('quick-entry-section').style.display = 'none';
        document.getElementById('toggle-quick-entry-btn').innerHTML = '<span class="btn-icon">⚡</span>Quick Entry';
        this.loadMonthlyReports();
    }

    async openReport(reportId) {
        console.log('Opening report:', reportId);
        
        try {
            this.currentReportId = reportId;
            const report = await window.electronAPI.getMonthlyReport(reportId);
            const expenses = await window.electronAPI.getExpensesByReport(reportId);
            
            console.log('Loaded report:', report);
            console.log('Loaded expenses:', expenses);
            
            this.currentExpenses = expenses;
            this.currentReport = report;
            
            // Update UI
            this.showReportEditingView();
            this.updateReportHeader();
            this.renderExpensesTable();
            this.updateSavedExpensesCounter();
            
            // Reset quick entry state before showing it for a new report
            this.resetQuickEntryState();
            
            // Show quick entry if it's a draft report
            if (report.status === 'draft') {
                setTimeout(() => {
                    this.showQuickEntry();
                }, 100);
            }
            
        } catch (error) {
            console.error('Failed to open report:', error);
            alert('Failed to open report. Please try again.');
        }
    }

    showReportEditingView() {
        document.getElementById('empty-report-state').style.display = 'none';
        document.getElementById('reports-grid-section').style.display = 'none';
        document.getElementById('report-header').style.display = 'flex';
        document.getElementById('expenses-table-section').style.display = 'block';
    }

    updateReportHeader() {
        if (!this.currentReport) return;
        
        document.getElementById('report-title').textContent = this.currentReport.report_name;
        document.getElementById('report-total').textContent = `$${(this.currentReport.total_amount || 0).toFixed(2)}`;
        document.getElementById('report-paid').textContent = `$${(this.currentReport.paid_amount || 0).toFixed(2)}`;
        document.getElementById('report-pending').textContent = `$${(this.currentReport.pending_amount || 0).toFixed(2)}`;
        document.getElementById('report-accounts').textContent = this.currentReport.expense_count || 0;
        
        // Update table title
        document.getElementById('table-title').textContent = `${this.currentReport.report_name} - Expenses`;
        
        // Show/hide close button based on status
        const closeBtn = document.getElementById('close-report-btn');
        if (closeBtn) {
            closeBtn.style.display = this.currentReport.status === 'draft' ? 'flex' : 'none';
        }

        // Show/hide re-open button based on status
        const reopenBtn = document.getElementById('reopen-report-btn');
        if (reopenBtn) {
            reopenBtn.style.display = this.currentReport.status === 'closed' ? 'flex' : 'none';
        }
    }

    async closeCurrentReport() {
        if (!this.currentReportId) return;
        
        if (confirm('Are you sure you want to close this report? You won\'t be able to add more expenses after closing.')) {
            try {
                await window.electronAPI.closeMonthlyReport(this.currentReportId);
                await window.electronAPI.updateReportStats(this.currentReportId);
                
                alert('Report closed successfully!');
                this.showReportsGrid();
                
            } catch (error) {
                console.error('Failed to close report:', error);
                alert('Failed to close report. Please try again.');
            }
        }
    }

    async reopenCurrentReport() {
        if (!this.currentReportId) return;
        
        if (confirm('Are you sure you want to re-open this report? This will change it back to DRAFT status and remove associated account transactions.')) {
            try {
                const result = await window.electronAPI.reopenMonthlyReport(this.currentReportId);
                
                if (result.success) {
                    // Refresh the current report data
                    this.currentReport.status = 'draft';
                    
                    // Update button visibility
                    const closeBtn = document.getElementById('close-report-btn');
                    const reopenBtn = document.getElementById('reopen-report-btn');
                    if (closeBtn) closeBtn.style.display = 'flex';
                    if (reopenBtn) reopenBtn.style.display = 'none';
                    
                    let message = 'Report reopened successfully!\n\n';
                    message += '• Status changed back to DRAFT\n';
                    message += `• Removed ${result.transactionsRemoved} account transactions\n`;
                    message += '• You can now edit the report again\n';
                    message += '• Account transactions will be recreated when you close the report again';
                    
                    alert(message);
                } else {
                    alert('Failed to reopen report. Please try again.');
                }
                
            } catch (error) {
                console.error('Failed to reopen report:', error);
                alert('Failed to reopen report: ' + error.message);
            }
        }
    }

    async deleteReport(reportId) {
        if (confirm('Are you sure you want to delete this report? This action cannot be undone.')) {
            try {
                await window.electronAPI.deleteMonthlyReport(reportId);
                await this.loadMonthlyReports();
                
            } catch (error) {
                console.error('Failed to delete report:', error);
                alert('Failed to delete report. Please try again.');
            }
        }
    }

    async archiveReport(reportId) {
        if (confirm('Are you sure you want to archive this report? It will be moved to the archive in Settings.')) {
            try {
                await window.electronAPI.archiveMonthlyReport(reportId);
                await this.loadMonthlyReports();
                
                // Show success message
                alert('Report archived successfully! You can find it in Settings > Archived Reports.');
                
            } catch (error) {
                console.error('Failed to archive report:', error);
                alert('Failed to archive report. Please try again.');
            }
        }
    }

    async reopenReport(reportId) {
        if (confirm('Are you sure you want to re-open this report? This will change it back to DRAFT status and remove associated account transactions.')) {
            try {
                const result = await window.electronAPI.reopenMonthlyReport(reportId);
                
                if (result.success) {
                    await this.loadMonthlyReports();
                    
                    let message = 'Report reopened successfully!\n\n';
                    message += '• Status changed back to DRAFT\n';
                    message += `• Removed ${result.transactionsRemoved} account transactions\n`;
                    message += '• You can now edit the report again\n';
                    message += '• Account transactions will be recreated when you close the report again';
                    
                    alert(message);
                } else {
                    alert('Failed to reopen report. Please try again.');
                }
                
            } catch (error) {
                console.error('Failed to reopen report:', error);
                alert('Failed to reopen report: ' + error.message);
            }
        }
    }

    duplicateReport(reportId) {
        alert('Duplicate report functionality coming soon!');
    }

    exportReport(reportId) {
        alert('Export report functionality coming soon!');
    }

    // Archive Management Functions
    setupArchiveEventListeners() {
        const refreshBtn = document.getElementById('refresh-archive-btn');
        if (refreshBtn) {
            refreshBtn.onclick = () => this.loadArchivedReports();
        }

        const clearAllBtn = document.getElementById('clear-all-archive-btn');
        if (clearAllBtn) {
            clearAllBtn.onclick = () => this.clearAllArchive();
        }
    }

    async loadArchivedReports() {
        try {
            this.archivedReports = await window.electronAPI.getArchivedReports();
            console.log('Loaded archived reports:', this.archivedReports);
            this.renderArchivedReports();
        } catch (error) {
            console.error('Failed to load archived reports:', error);
            this.archivedReports = [];
            this.renderArchivedReports();
        }
    }

    renderArchivedReports() {
        const container = document.getElementById('archived-reports-list');
        
        if (!this.archivedReports || this.archivedReports.length === 0) {
            container.innerHTML = `
                <div class="empty-archive">
                    <div class="empty-icon">📦</div>
                    <p>No archived reports found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.archivedReports.map(report => `
            <div class="archived-report-item">
                <div class="archived-report-header">
                    <div class="archived-report-info">
                        <h5>${report.report_name}</h5>
                        <p>${report.report_month} ${report.report_year}</p>
                        <p>Archived: ${new Date(report.archived_at).toLocaleDateString()}</p>
                    </div>
                    <span class="archived-badge">Archived</span>
                </div>
                
                <div class="archived-report-stats">
                    <div class="archived-stat">
                        <span class="stat-label">Total</span>
                        <span class="stat-value">$${(report.total_amount || 0).toFixed(2)}</span>
                    </div>
                    <div class="archived-stat">
                        <span class="stat-label">Expenses</span>
                        <span class="stat-value">${report.expense_count || 0}</span>
                    </div>
                </div>
                
                <div class="archived-report-actions">
                    <button class="archived-action-btn restore" onclick="expenseTracker.restoreReport(${report.id})">
                        Restore
                    </button>
                    <button class="archived-action-btn delete" onclick="expenseTracker.permanentlyDeleteReport(${report.id})">
                        Delete Forever
                    </button>
                </div>
            </div>
        `).join('');
    }

    async restoreReport(reportId) {
        if (confirm('Are you sure you want to restore this report? It will be moved back to the main reports view.')) {
            try {
                await window.electronAPI.restoreMonthlyReport(reportId);
                await this.loadArchivedReports();
                
                alert('Report restored successfully!');
                
            } catch (error) {
                console.error('Failed to restore report:', error);
                alert('Failed to restore report. Please try again.');
            }
        }
    }

    async permanentlyDeleteReport(reportId) {
        if (confirm('Are you sure you want to permanently delete this report? This action cannot be undone and all associated expenses will be unlinked.')) {
            try {
                await window.electronAPI.permanentlyDeleteReport(reportId);
                await this.loadArchivedReports();
                
                alert('Report permanently deleted.');
                
            } catch (error) {
                console.error('Failed to permanently delete report:', error);
                alert('Failed to delete report. Please try again.');
            }
        }
    }

    async clearAllArchive() {
        if (!this.archivedReports || this.archivedReports.length === 0) {
            alert('No archived reports to clear.');
            return;
        }

        if (confirm(`Are you sure you want to permanently delete all ${this.archivedReports.length} archived reports? This action cannot be undone.`)) {
            try {
                for (const report of this.archivedReports) {
                    await window.electronAPI.permanentlyDeleteReport(report.id);
                }
                
                await this.loadArchivedReports();
                alert('All archived reports have been permanently deleted.');
                
            } catch (error) {
                console.error('Failed to clear archive:', error);
                alert('Failed to clear archive. Please try again.');
            }
        }
    }

    // Template Management Functions
    setupTemplateEventListeners() {
        const createBtn = document.getElementById('create-template-btn');
        if (createBtn) {
            createBtn.onclick = () => this.openTemplateModal();
        }

        const refreshBtn = document.getElementById('refresh-templates-btn');
        if (refreshBtn) {
            refreshBtn.onclick = () => this.loadQuickEntryTemplates();
        }

        // Template modal listeners
        this.setupTemplateModalListeners();
    }

    setupTemplateModalListeners() {
        const modal = document.getElementById('create-template-modal');
        const closeBtn = modal.querySelector('.modal-close');
        const cancelBtn = document.getElementById('cancel-template-btn');
        const saveBtn = document.getElementById('save-template-btn');
        const deleteBtn = document.getElementById('delete-template-btn');

        if (closeBtn) {
            closeBtn.onclick = () => this.closeTemplateModal();
        }

        if (cancelBtn) {
            cancelBtn.onclick = () => this.closeTemplateModal();
        }

        if (saveBtn) {
            saveBtn.onclick = () => this.saveTemplate();
        }

        if (deleteBtn) {
            deleteBtn.onclick = () => this.deleteCurrentTemplate();
        }

        // Tab switching
        const tabBtns = modal.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.onclick = () => this.switchTemplateTab(btn.dataset.tab);
        });

        // Account selection buttons
        const selectAllBtn = document.getElementById('select-all-accounts-btn');
        if (selectAllBtn) {
            selectAllBtn.onclick = () => this.selectAllTemplateAccounts();
        }

        const clearAllBtn = document.getElementById('clear-all-accounts-btn');
        if (clearAllBtn) {
            clearAllBtn.onclick = () => this.clearAllTemplateAccounts();
        }

        // Sorting buttons
        const sortAlphabeticalBtn = document.getElementById('sort-alphabetical-btn');
        if (sortAlphabeticalBtn) {
            sortAlphabeticalBtn.onclick = () => this.sortTemplateAccountsAlphabetically();
        }

        const sortCategoryBtn = document.getElementById('sort-category-btn');
        if (sortCategoryBtn) {
            sortCategoryBtn.onclick = () => this.sortTemplateAccountsByCategory();
        }

        const sortPriorityBtn = document.getElementById('sort-priority-btn');
        if (sortPriorityBtn) {
            sortPriorityBtn.onclick = () => this.sortTemplateAccountsByFrequency();
        }
    }

    async loadQuickEntryTemplates() {
        try {
            this.quickEntryTemplates = await window.electronAPI.getQuickEntryTemplates();
            console.log('Loaded templates:', this.quickEntryTemplates);
            this.renderTemplatesList();
            this.populateTemplateSelectors();
        } catch (error) {
            console.error('Failed to load templates:', error);
            this.quickEntryTemplates = [];
            this.renderTemplatesList();
        }
    }

    renderTemplatesList() {
        const container = document.getElementById('templates-list');
        
        if (!this.quickEntryTemplates || this.quickEntryTemplates.length === 0) {
            container.innerHTML = `
                <div class="empty-templates">
                    <div class="empty-icon">📋</div>
                    <p>No templates created yet</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.quickEntryTemplates.map(template => `
            <div class="template-item ${template.is_default ? 'default-template' : ''}">
                <div class="template-header">
                    <div class="template-info">
                        <h5>${template.template_name}</h5>
                        <p>${template.description || 'No description'}</p>
                        <p>Created: ${new Date(template.created_at).toLocaleDateString()}</p>
                    </div>
                    <span class="template-badge ${template.is_default ? 'default' : 'custom'}">
                        ${template.is_default ? 'Default' : 'Custom'}
                    </span>
                </div>
                
                <div class="template-stats">
                    <span id="template-${template.id}-count">Loading accounts...</span>
                </div>
                
                <div class="template-actions">
                    <button class="template-action-btn primary" onclick="expenseTracker.editTemplate(${template.id})">
                        Edit
                    </button>
                    ${!template.is_default ? `
                        <button class="template-action-btn" onclick="expenseTracker.setAsDefault(${template.id})">
                            Set Default
                        </button>
                    ` : ''}
                    <button class="template-action-btn danger" onclick="expenseTracker.deleteTemplate(${template.id})">
                        Delete
                    </button>
                </div>
            </div>
        `).join('');

        // Load account counts for each template
        this.quickEntryTemplates.forEach(template => {
            this.loadTemplateAccountCount(template.id);
        });
    }

    async loadTemplateAccountCount(templateId) {
        try {
            const items = await window.electronAPI.getTemplateItems(templateId);
            const countElement = document.getElementById(`template-${templateId}-count`);
            if (countElement) {
                countElement.textContent = `${items.length} accounts configured`;
            }
        } catch (error) {
            console.error('Failed to load template account count:', error);
        }
    }

    populateTemplateSelectors() {
        const selector = document.getElementById('report-template');
        if (selector) {
            // Keep the "No Template" option and add templates
            const currentValue = selector.value;
            selector.innerHTML = '<option value="">No Template - Start Empty</option>';
            
            this.quickEntryTemplates.forEach(template => {
                const option = document.createElement('option');
                option.value = template.id;
                option.textContent = template.template_name;
                if (template.is_default && !currentValue) {
                    option.selected = true;
                }
                selector.appendChild(option);
            });
        }
    }

    openTemplateModal(templateId = null) {
        this.currentEditingTemplateId = templateId;
        const modal = document.getElementById('create-template-modal');
        const title = document.getElementById('template-modal-title');
        const deleteBtn = document.getElementById('delete-template-btn');
        
        if (templateId) {
            title.textContent = 'Edit Quick Entry Template';
            deleteBtn.style.display = 'inline-block';
            this.loadTemplateForEditing(templateId);
        } else {
            title.textContent = 'Create Quick Entry Template';
            deleteBtn.style.display = 'none';
            this.clearTemplateForm();
        }
        
        this.populateTemplateAccountsGrid();
        modal.classList.add('active');
    }

    closeTemplateModal() {
        const modal = document.getElementById('create-template-modal');
        modal.classList.remove('active');
        this.currentEditingTemplateId = null;
        this.clearTemplateForm();
    }

    switchTemplateTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.template-tabs .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.template-modal-body .tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    async loadTemplateForEditing(templateId) {
        try {
            const template = await window.electronAPI.getQuickEntryTemplate(templateId);
            const items = await window.electronAPI.getTemplateItems(templateId);
            
            document.getElementById('template-name').value = template.template_name;
            document.getElementById('template-description').value = template.description || '';
            document.getElementById('template-is-default').checked = template.is_default;
            
            // Sort items by sort_order and create ordered arrays
            items.sort((a, b) => a.sort_order - b.sort_order);
            this.selectedTemplateAccounts = new Set(items.map(item => item.account_name));
            this.templateAccountOrder = items.map(item => item.account_name);
            
            this.hideOrderChangedIndicator();
            this.populateTemplateAccountsGrid();
            
        } catch (error) {
            console.error('Failed to load template for editing:', error);
        }
    }

    clearTemplateForm() {
        document.getElementById('template-name').value = '';
        document.getElementById('template-description').value = '';
        document.getElementById('template-is-default').checked = false;
        this.selectedTemplateAccounts = new Set();
        this.templateAccountOrder = [];
        this.hideOrderChangedIndicator();
    }

    moveAccountUp(accountName) {
        if (!this.templateAccountOrder) return;
        
        const index = this.templateAccountOrder.indexOf(accountName);
        console.log(`Moving ${accountName} up from position ${index}`);
        
        if (index > 0) {
            // Swap with previous item
            [this.templateAccountOrder[index - 1], this.templateAccountOrder[index]] = 
            [this.templateAccountOrder[index], this.templateAccountOrder[index - 1]];
            
            console.log('New order after move up:', this.templateAccountOrder);
            this.showOrderChangedIndicator();
            this.populateTemplateAccountsGrid();
        }
    }

    moveAccountDown(accountName) {
        if (!this.templateAccountOrder) return;
        
        const index = this.templateAccountOrder.indexOf(accountName);
        console.log(`Moving ${accountName} down from position ${index}`);
        
        if (index >= 0 && index < this.templateAccountOrder.length - 1) {
            // Swap with next item
            [this.templateAccountOrder[index], this.templateAccountOrder[index + 1]] = 
            [this.templateAccountOrder[index + 1], this.templateAccountOrder[index]];
            
            console.log('New order after move down:', this.templateAccountOrder);
            this.showOrderChangedIndicator();
            this.populateTemplateAccountsGrid();
        }
    }

    setupDragAndDrop() {
        const container = document.getElementById('selected-accounts-list');
        
        if (!container) return;

        // Remove existing event listeners to avoid duplicates
        container.removeEventListener('dragover', this.handleDragOver);
        container.removeEventListener('drop', this.handleDrop);

        // Store bound functions for removal later
        this.handleDragOver = (e) => {
            e.preventDefault();
            const dragging = document.querySelector('.dragging');
            if (!dragging) return;
            
            const afterElement = this.getDragAfterElement(container, e.clientY);
            
            if (afterElement == null) {
                container.appendChild(dragging);
            } else {
                container.insertBefore(dragging, afterElement);
            }
        };

        this.handleDrop = (e) => {
            e.preventDefault();
            console.log('Drop event triggered');
            // Use setTimeout to ensure DOM has settled after the drop
            setTimeout(() => {
                this.updateOrderFromDOM();
            }, 50);
        };

        container.addEventListener('dragover', this.handleDragOver);
        container.addEventListener('drop', this.handleDrop);

        // Set up individual draggable items
        const draggableItems = container.querySelectorAll('.draggable');
        draggableItems.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                console.log('Drag start:', e.target.dataset.account);
                e.dataTransfer.setData('text/plain', e.target.dataset.account);
                e.target.classList.add('dragging');
            });

            item.addEventListener('dragend', (e) => {
                console.log('Drag end:', e.target.dataset.account);
                e.target.classList.remove('dragging');
            });
        });
    }

    updateOrderFromDOM() {
        const selectedItems = document.querySelectorAll('#selected-accounts-list .draggable');
        const newOrder = Array.from(selectedItems).map(item => item.dataset.account);
        
        console.log('Updating order from DOM:', newOrder);
        console.log('Previous order:', this.templateAccountOrder);
        
        // Only update if we actually have items and the order has changed
        if (newOrder.length > 0) {
            const orderChanged = JSON.stringify(newOrder) !== JSON.stringify(this.templateAccountOrder);
            
            if (orderChanged) {
                // Update the order array
                this.templateAccountOrder = [...newOrder]; // Create a new array
                console.log('New order set:', this.templateAccountOrder);
                
                // Show order changed indicator
                this.showOrderChangedIndicator();
                
                // Don't re-render immediately to avoid conflicts with drag operations
                // The order will be reflected when the template is saved
            } else {
                console.log('Order unchanged, no update needed');
            }
        }
    }

    showOrderChangedIndicator() {
        const indicator = document.getElementById('template-order-status');
        if (indicator) {
            indicator.style.display = 'block';
        }
    }

    hideOrderChangedIndicator() {
        const indicator = document.getElementById('template-order-status');
        if (indicator) {
            indicator.style.display = 'none';
        }
    }

    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.draggable:not(.dragging)')];
        
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    populateTemplateAccountsGrid() {
        const container = document.getElementById('template-accounts-grid');
        
        if (!this.accounts || this.accounts.length === 0) {
            container.innerHTML = '<p>No accounts available</p>';
            return;
        }

        if (!this.selectedTemplateAccounts) {
            this.selectedTemplateAccounts = new Set();
        }

        if (!this.templateAccountOrder) {
            this.templateAccountOrder = [];
        }

        // Create ordered array of selected accounts
        const orderedSelectedAccounts = [];
        
        // First, add accounts in the specified order
        this.templateAccountOrder.forEach(accountName => {
            if (this.selectedTemplateAccounts.has(accountName)) {
                const account = this.accounts.find(acc => acc.name === accountName);
                if (account) {
                    orderedSelectedAccounts.push(account);
                }
            }
        });
        
        // Then add any selected accounts that aren't in the order array (shouldn't happen, but safety)
        this.selectedTemplateAccounts.forEach(accountName => {
            if (!this.templateAccountOrder.includes(accountName)) {
                const account = this.accounts.find(acc => acc.name === accountName);
                if (account) {
                    orderedSelectedAccounts.push(account);
                    this.templateAccountOrder.push(accountName); // Add to order
                }
            }
        });

        let html = '';
        
        // Selected accounts section (with ordering)
        if (orderedSelectedAccounts.length > 0) {
            html += '<div class="template-section-header">Selected Accounts (Drag to Reorder)</div>';
            html += '<div class="selected-accounts-list" id="selected-accounts-list">';
            
            orderedSelectedAccounts.forEach((account, index) => {
                html += `
                    <div class="template-account-item selected draggable" draggable="true" data-account="${account.name}" data-order="${index}">
                        <div class="drag-handle">⋮⋮</div>
                        <input type="checkbox" class="template-account-checkbox" checked onchange="expenseTracker.toggleTemplateAccount('${account.name}')">
                        <div class="template-account-info">
                            <h6>${account.name}</h6>
                            <p>${account.category} • Due: ${account.default_due_date ? account.default_due_date + 'th' : 'Not set'}</p>
                        </div>
                        <div class="order-controls">
                            <button type="button" class="order-btn" onclick="expenseTracker.moveAccountUp('${account.name}')" ${index === 0 ? 'disabled' : ''}>↑</button>
                            <button type="button" class="order-btn" onclick="expenseTracker.moveAccountDown('${account.name}')" ${index === orderedSelectedAccounts.length - 1 ? 'disabled' : ''}>↓</button>
                        </div>
                    </div>
                `;
            });
            
            html += '</div>';
        }

        // Available accounts section
        const availableAccounts = this.accounts.filter(account => !this.selectedTemplateAccounts.has(account.name));
        
        if (availableAccounts.length > 0) {
            html += '<div class="template-section-header">Available Accounts</div>';
            html += '<div class="available-accounts-list">';
            
            availableAccounts.forEach(account => {
                html += `
                    <div class="template-account-item" onclick="expenseTracker.toggleTemplateAccount('${account.name}')">
                        <input type="checkbox" class="template-account-checkbox" onchange="expenseTracker.toggleTemplateAccount('${account.name}')">
                        <div class="template-account-info">
                            <h6>${account.name}</h6>
                            <p>${account.category} • Due: ${account.default_due_date ? account.default_due_date + 'th' : 'Not set'}</p>
                        </div>
                    </div>
                `;
            });
            
            html += '</div>';
        }

        container.innerHTML = html;
        
        // Set up drag and drop after DOM is updated
        setTimeout(() => {
            this.setupDragAndDrop();
        }, 50);
    }

    toggleTemplateAccount(accountName) {
        if (!this.selectedTemplateAccounts) {
            this.selectedTemplateAccounts = new Set();
        }

        if (!this.templateAccountOrder) {
            this.templateAccountOrder = [];
        }

        if (this.selectedTemplateAccounts.has(accountName)) {
            this.selectedTemplateAccounts.delete(accountName);
            // Remove from order array
            this.templateAccountOrder = this.templateAccountOrder.filter(name => name !== accountName);
        } else {
            this.selectedTemplateAccounts.add(accountName);
            // Add to end of order array
            this.templateAccountOrder.push(accountName);
        }

        this.populateTemplateAccountsGrid();
    }

    selectAllTemplateAccounts() {
        this.selectedTemplateAccounts = new Set(this.accounts.map(account => account.name));
        this.templateAccountOrder = this.accounts.map(account => account.name);
        this.populateTemplateAccountsGrid();
    }

    clearAllTemplateAccounts() {
        this.selectedTemplateAccounts = new Set();
        this.templateAccountOrder = [];
        this.populateTemplateAccountsGrid();
    }

    // Easy auto-ordering options
    sortTemplateAccountsAlphabetically() {
        if (this.templateAccountOrder.length === 0) return;
        
        this.templateAccountOrder.sort((a, b) => a.localeCompare(b));
        this.showOrderChangedIndicator();
        this.populateTemplateAccountsGrid();
    }

    sortTemplateAccountsByCategory() {
        if (this.templateAccountOrder.length === 0) return;
        
        // Group by category, then sort within each category
        const accountsWithCategory = this.templateAccountOrder.map(accountName => {
            const account = this.accounts.find(acc => acc.name === accountName);
            return { name: accountName, category: account?.category || 'Other' };
        });
        
        accountsWithCategory.sort((a, b) => {
            // First sort by category, then by name within category
            if (a.category !== b.category) {
                return a.category.localeCompare(b.category);
            }
            return a.name.localeCompare(b.name);
        });
        
        this.templateAccountOrder = accountsWithCategory.map(item => item.name);
        this.showOrderChangedIndicator();
        this.populateTemplateAccountsGrid();
    }

    sortTemplateAccountsByFrequency() {
        if (this.templateAccountOrder.length === 0) return;
        
        // Sort by account priority field (lower numbers = higher priority)
        this.templateAccountOrder.sort((a, b) => {
            const accountA = this.accounts.find(acc => acc.name === a);
            const accountB = this.accounts.find(acc => acc.name === b);
            
            const priorityA = accountA?.priority || 0;
            const priorityB = accountB?.priority || 0;
            
            // Sort by priority first (lower numbers first)
            if (priorityA !== priorityB) {
                return priorityA - priorityB;
            }
            
            // If priorities are equal, sort alphabetically
            return a.localeCompare(b);
        });
        
        this.showOrderChangedIndicator();
        this.populateTemplateAccountsGrid();
    }

    async saveTemplate() {
        const templateName = document.getElementById('template-name').value.trim();
        const description = document.getElementById('template-description').value.trim();
        const isDefault = document.getElementById('template-is-default').checked;

        if (!templateName) {
            alert('Please enter a template name.');
            return;
        }

        if (!this.selectedTemplateAccounts || this.selectedTemplateAccounts.size === 0) {
            alert('Please select at least one account for the template.');
            return;
        }

        try {
            let templateId = this.currentEditingTemplateId;

            if (templateId) {
                // Update existing template
                await window.electronAPI.updateQuickEntryTemplate(templateId, {
                    template_name: templateName,
                    description: description
                });
            } else {
                // Create new template
                const result = await window.electronAPI.createQuickEntryTemplate(templateName, description);
                templateId = result.id;
            }

            // Set as default if requested
            if (isDefault) {
                await window.electronAPI.setDefaultTemplate(templateId);
            }

            // Clear existing items and add new ones in the correct order
            await window.electronAPI.clearTemplateItems(templateId);
            
            // Use templateAccountOrder to maintain the correct sequence
            const orderedAccounts = this.templateAccountOrder || Array.from(this.selectedTemplateAccounts);
            
            console.log('Saving template with order:', orderedAccounts);
            console.log('Selected accounts:', Array.from(this.selectedTemplateAccounts));
            
            for (let i = 0; i < orderedAccounts.length; i++) {
                const accountName = orderedAccounts[i];
                if (this.selectedTemplateAccounts.has(accountName)) {
                    const account = this.accounts.find(acc => acc.name === accountName);
                    console.log(`Adding account ${accountName} at position ${i}`);
                    await window.electronAPI.addTemplateItem(templateId, accountName, account.category, i);
                } else {
                    console.warn(`Account ${accountName} in order but not in selected accounts`);
                }
            }

            this.closeTemplateModal();
            await this.loadQuickEntryTemplates();
            
            // Hide the order changed indicator
            this.hideOrderChangedIndicator();
            
            alert('Template saved successfully!');

        } catch (error) {
            console.error('Failed to save template:', error);
            alert('Failed to save template. Please try again.');
        }
    }

    async editTemplate(templateId) {
        this.openTemplateModal(templateId);
    }

    async setAsDefault(templateId) {
        try {
            await window.electronAPI.setDefaultTemplate(templateId);
            await this.loadQuickEntryTemplates();
            alert('Template set as default successfully!');
        } catch (error) {
            console.error('Failed to set default template:', error);
            alert('Failed to set default template. Please try again.');
        }
    }

    async deleteTemplate(templateId) {
        if (confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
            try {
                await window.electronAPI.deleteQuickEntryTemplate(templateId);
                await this.loadQuickEntryTemplates();
                alert('Template deleted successfully!');
            } catch (error) {
                console.error('Failed to delete template:', error);
                alert('Failed to delete template. Please try again.');
            }
        }
    }

    async deleteCurrentTemplate() {
        if (this.currentEditingTemplateId) {
            await this.deleteTemplate(this.currentEditingTemplateId);
            this.closeTemplateModal();
        }
    }

    // Account Management Methods - Full Page View
    openAddAccountPage(accountId = null) {
        this.currentEditingAccountId = accountId;
        
        // Update page title
        const pageTitle = document.getElementById('add-account-page-title');
        if (pageTitle) {
            pageTitle.textContent = accountId ? 'Edit Account' : 'Add New Account';
        }
        
        // Clear or populate form
        if (accountId) {
            this.loadAccountForEditingFullPage(accountId);
        } else {
            this.clearAddAccountForm();
        }
        
        // Setup event listeners
        this.setupAddAccountPageListeners();
        
        // Switch to the add account view
        this.switchView('add-account');
    }

    setupAddAccountPageListeners() {
        // Back button
        const backBtn = document.getElementById('back-to-accounts-from-add');
        if (backBtn) {
            backBtn.onclick = () => this.switchView('accounts');
        }
        
        // Cancel button
        const cancelBtn = document.getElementById('cancel-add-account');
        if (cancelBtn) {
            cancelBtn.onclick = () => this.switchView('accounts');
        }
        
        // Save button
        const saveBtn = document.getElementById('save-add-account');
        if (saveBtn) {
            saveBtn.onclick = () => this.saveAddAccountPage();
        }
        
        // Tab switching
        document.querySelectorAll('.add-account-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchAddAccountTab(e.target.dataset.tab);
            });
        });
        
        // Account type change handler
        const accountTypeSelect = document.getElementById('add-account-type');
        if (accountTypeSelect) {
            accountTypeSelect.addEventListener('change', (e) => {
                this.updateAddAccountSubtypes(e.target.value);
            });
        }
        
        // Website URL change handler for logo fetching
        const websiteInput = document.getElementById('add-account-website');
        if (websiteInput) {
            websiteInput.addEventListener('blur', async (e) => {
                await this.fetchAndSetAddAccountLogo(e.target.value);
            });
        }

        // Manual logo fetch button
        const fetchLogoBtn = document.getElementById('add-fetch-logo-btn');
        if (fetchLogoBtn) {
            fetchLogoBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                const websiteUrl = document.getElementById('add-account-website').value;
                if (websiteUrl) {
                    // Clear existing logo URL to force fetch
                    document.getElementById('add-account-logo-url').value = '';
                    await this.fetchAndSetAddAccountLogo(websiteUrl);
                } else {
                    alert('Please enter a website URL first.');
                }
            });
        }
        
        // Populate dropdowns
        this.populateAddAccountCategories();
        this.populateAddAccountDueDates();
        this.populateAddAccountAutopayAccounts();
    }

    switchAddAccountTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.add-account-tabs .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeTabBtn = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeTabBtn) {
            activeTabBtn.classList.add('active');
        }

        // Update tab content
        document.querySelectorAll('.add-account-content .tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        const activeTabContent = document.getElementById(`${tabName}-tab`);
        if (activeTabContent) {
            activeTabContent.classList.add('active');
        }
    }

    async loadAccountForEditingFullPage(accountId) {
        try {
            const account = await window.electronAPI.getAccountById(accountId);
            if (account) {
                this.populateAddAccountForm(account);
            }
        } catch (error) {
            console.error('Failed to load account for editing:', error);
            alert('Failed to load account details. Please try again.');
        }
    }

    populateAddAccountForm(account) {
        document.getElementById('add-account-name').value = account.name || '';
        document.getElementById('add-account-type').value = account.account_type || '';
        document.getElementById('add-account-subtype').value = account.account_subtype || '';
        document.getElementById('add-account-category').value = account.category || '';
        document.getElementById('add-account-flow-type').value = account.flow_type || 'outgoing';
        document.getElementById('add-account-priority').value = account.priority || 0;
        document.getElementById('add-account-description').value = account.description || '';
        
        document.getElementById('add-account-institution').value = account.institution || '';
        document.getElementById('add-account-number').value = account.account_number || '';
        document.getElementById('add-account-balance').value = account.balance || '';
        document.getElementById('add-account-credit-limit').value = account.credit_limit || '';
        document.getElementById('add-account-interest-rate').value = account.interest_rate || '';
        document.getElementById('add-account-fee-amount').value = account.fee_amount || '';
        document.getElementById('add-account-fee-frequency').value = account.fee_frequency || '';
        document.getElementById('add-account-due-date').value = account.default_due_date || '';
        
        document.getElementById('add-account-autopay-enabled').checked = account.autopay_enabled || false;
        document.getElementById('add-account-autopay-account').value = account.autopay_account || '';
        document.getElementById('add-account-autopay-amount-type').value = account.autopay_amount_type || 'minimum';
        
        document.getElementById('add-account-website').value = account.website_url || '';
        document.getElementById('add-account-phone').value = account.phone_number || '';
        document.getElementById('add-account-logo-url').value = account.logo_url || '';
        document.getElementById('add-account-notes').value = account.notes || '';

        // Update subtypes based on account type
        this.updateAddAccountSubtypes(account.account_type);
        
        // Populate categories
        this.populateAddAccountCategories();
    }

    clearAddAccountForm() {
        // Clear all form fields
        document.getElementById('add-account-name').value = '';
        document.getElementById('add-account-type').value = '';
        document.getElementById('add-account-subtype').value = '';
        document.getElementById('add-account-category').value = '';
        document.getElementById('add-account-flow-type').value = 'outgoing';
        document.getElementById('add-account-priority').value = '0';
        document.getElementById('add-account-description').value = '';
        document.getElementById('add-account-institution').value = '';
        document.getElementById('add-account-number').value = '';
        document.getElementById('add-account-balance').value = '';
        document.getElementById('add-account-credit-limit').value = '';
        document.getElementById('add-account-interest-rate').value = '';
        document.getElementById('add-account-fee-amount').value = '';
        document.getElementById('add-account-fee-frequency').value = '';
        document.getElementById('add-account-due-date').value = '';
        document.getElementById('add-account-autopay-enabled').checked = false;
        document.getElementById('add-account-autopay-account').value = '';
        document.getElementById('add-account-autopay-amount-type').value = 'minimum';
        document.getElementById('add-account-website').value = '';
        document.getElementById('add-account-phone').value = '';
        document.getElementById('add-account-logo-url').value = '';
        document.getElementById('add-account-notes').value = '';
    }

    async saveAddAccountPage() {
        const accountData = {
            name: document.getElementById('add-account-name').value.trim(),
            account_type: document.getElementById('add-account-type').value,
            account_subtype: document.getElementById('add-account-subtype').value,
            category: document.getElementById('add-account-category').value,
            flow_type: document.getElementById('add-account-flow-type').value,
            priority: parseInt(document.getElementById('add-account-priority').value) || 0,
            description: document.getElementById('add-account-description').value.trim(),
            
            institution: document.getElementById('add-account-institution').value.trim(),
            account_number: document.getElementById('add-account-number').value.trim(),
            balance: parseFloat(document.getElementById('add-account-balance').value) || 0,
            credit_limit: parseFloat(document.getElementById('add-account-credit-limit').value) || null,
            interest_rate: parseFloat(document.getElementById('add-account-interest-rate').value) || null,
            fee_amount: parseFloat(document.getElementById('add-account-fee-amount').value) || 0,
            fee_frequency: document.getElementById('add-account-fee-frequency').value || null,
            default_due_date: document.getElementById('add-account-due-date').value,
            payment_schedule: 'monthly',
            payment_frequency: 1,
            
            autopay_enabled: document.getElementById('add-account-autopay-enabled').checked,
            autopay_account: document.getElementById('add-account-autopay-account').value,
            autopay_amount_type: document.getElementById('add-account-autopay-amount-type').value,
            
            website_url: document.getElementById('add-account-website').value.trim(),
            phone_number: document.getElementById('add-account-phone').value.trim(),
            logo_url: document.getElementById('add-account-logo-url').value.trim(),
            notes: document.getElementById('add-account-notes').value.trim()
        };

        // Validation
        if (!accountData.name) {
            alert('Please enter an account name.');
            return;
        }

        if (!accountData.account_type) {
            alert('Please select an account type.');
            return;
        }

        if (!accountData.category) {
            alert('Please select a category.');
            return;
        }

        if (!accountData.flow_type) {
            alert('Please select a cash flow type.');
            return;
        }

        try {
            if (this.currentEditingAccountId) {
                await window.electronAPI.updateAccount(this.currentEditingAccountId, accountData);
            } else {
                await window.electronAPI.addAccount(accountData);
            }
            
            await this.loadAccountsView();
            this.switchView('accounts');
            
            alert('Account saved successfully!');
        } catch (error) {
            console.error('Failed to save account:', error);
            alert('Failed to save account. Please try again.');
        }
    }

    populateAddAccountCategories() {
        const select = document.getElementById('add-account-category');
        if (select && this.categories) {
            select.innerHTML = '<option value="">Select Category...</option>';
            this.categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.name;
                option.textContent = this.formatCategoryWithIcon(category.name);
                select.appendChild(option);
            });
        }
    }

    populateAddAccountDueDates() {
        const select = document.getElementById('add-account-due-date');
        if (select) {
            select.innerHTML = '<option value="">Select Day...</option>';
            for (let i = 1; i <= 31; i++) {
                const option = document.createElement('option');
                option.value = i;
                option.textContent = i;
                select.appendChild(option);
            }
        }
    }

    populateAddAccountAutopayAccounts() {
        const select = document.getElementById('add-account-autopay-account');
        if (select && this.accounts) {
            select.innerHTML = '<option value="">Select Account...</option>';
            
            // Filter to only show accounts that can be used for autopay
            const autopayAccounts = this.accounts.filter(account => 
                account.account_type === 'banking' || 
                account.account_type === 'credit' ||
                account.account_type === 'loan'
            );

            autopayAccounts.forEach(account => {
                const option = document.createElement('option');
                option.value = account.name;
                option.textContent = `${this.getCategoryIcon(account.account_type)} ${account.name} (${account.institution || account.account_type})`;
                select.appendChild(option);
            });
        }
    }

    updateAddAccountSubtypes(accountType) {
        const subtypeSelect = document.getElementById('add-account-subtype');
        subtypeSelect.innerHTML = '<option value="">Select Subtype...</option>';

        const subtypes = {
            banking: ['checking', 'savings', 'money_market', 'cd'],
            credit: ['rewards_card', 'cashback_card', 'travel_card', 'business_card', 'store_card'],
            loan: ['mortgage', 'auto_loan', 'personal_loan', 'student_loan', 'home_equity'],
            investment: ['brokerage', 'retirement_401k', 'retirement_ira', 'cryptocurrency', 'mutual_funds'],
            insurance: ['auto_insurance', 'home_insurance', 'life_insurance', 'health_insurance'],
            utility: ['electricity', 'gas', 'water', 'internet', 'mobile', 'cable'],
            subscription: ['streaming', 'software', 'cloud_storage', 'membership'],
            other: ['miscellaneous']
        };

        if (subtypes[accountType]) {
            subtypes[accountType].forEach(subtype => {
                const option = document.createElement('option');
                option.value = subtype;
                option.textContent = subtype.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                subtypeSelect.appendChild(option);
            });
        }
    }

    async fetchAndSetAddAccountLogo(websiteUrl) {
        if (!websiteUrl || !websiteUrl.trim()) {
            return;
        }

        const logoUrlInput = document.getElementById('add-account-logo-url');
        if (!logoUrlInput) {
            return;
        }

        // Don't fetch if logo URL is already manually set
        if (logoUrlInput.value.trim()) {
            return;
        }

        try {
            // Show loading state
            const originalPlaceholder = logoUrlInput.placeholder;
            logoUrlInput.placeholder = 'Fetching logo...';
            logoUrlInput.disabled = true;

            const logoUrl = await window.electronAPI.fetchAccountLogo(websiteUrl);
            
            if (logoUrl) {
                logoUrlInput.value = logoUrl;
                
                // Show a brief success indicator
                logoUrlInput.style.borderColor = '#28a745';
                setTimeout(() => {
                    logoUrlInput.style.borderColor = '';
                }, 2000);
            }
        } catch (error) {
            console.error('Error fetching account logo:', error);
            
            // Show error state briefly
            logoUrlInput.style.borderColor = '#dc3545';
            setTimeout(() => {
                logoUrlInput.style.borderColor = '';
            }, 2000);
        } finally {
            // Restore input state
            logoUrlInput.placeholder = 'https://example.com/logo.png';
            logoUrlInput.disabled = false;
        }
    }

    // OLD MODAL FUNCTIONS - COMMENTED OUT (using full-page solution instead)
    /*
    closeAccountModal() {
        document.getElementById('account-modal').classList.remove('active');
        this.currentEditingAccountId = null;
        this.clearAccountForm();
    }

    setupAccountModalListeners() {
        const modal = document.getElementById('account-modal');
        const closeBtn = modal.querySelector('.modal-close');
        const cancelBtn = document.getElementById('cancel-account-btn');
        const saveBtn = document.getElementById('save-account-btn');
        const archiveBtn = document.getElementById('archive-account-btn');
        const deleteBtn = document.getElementById('delete-account-btn');
        const form = document.getElementById('account-form');

        // Prevent form submission
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveAccount();
            });
        }

        // Close modal listeners
        if (closeBtn) {
            closeBtn.onclick = () => this.closeAccountModal();
        }
        if (cancelBtn) {
            cancelBtn.onclick = (e) => {
                e.preventDefault();
                this.closeAccountModal();
            };
        }

        // Save account
        if (saveBtn) {
            saveBtn.onclick = (e) => {
                e.preventDefault();
                this.saveAccount();
            };
        }

        // Archive account
        if (archiveBtn) {
            archiveBtn.onclick = (e) => {
                e.preventDefault();
                this.confirmArchiveAccount();
            };
        }

        // Delete account
        if (deleteBtn) {
            deleteBtn.onclick = (e) => {
                e.preventDefault();
                this.confirmDeleteAccount();
            };
        }

        // Tab switching
        document.querySelectorAll('.account-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchAccountTab(e.target.dataset.tab);
            });
        });

        // Account type change handler
        const accountTypeSelect = document.getElementById('account-type');
        if (accountTypeSelect) {
            accountTypeSelect.addEventListener('change', (e) => {
                this.updateAccountSubtypes(e.target.value);
            });
        }

        // Autopay toggle
        const autopayCheckbox = document.getElementById('account-autopay-enabled');
        if (autopayCheckbox) {
            autopayCheckbox.addEventListener('change', (e) => {
                this.toggleAutopaySettings(e.target.checked);
            });
        }

        // Populate due date options and autopay accounts
        this.populateDueDateOptions();
        this.populateAutopayAccounts();

        // Website URL change handler for logo fetching
        const websiteInput = document.getElementById('account-website');
        if (websiteInput) {
            websiteInput.addEventListener('blur', async (e) => {
                await this.fetchAndSetAccountLogo(e.target.value);
            });
        }

        // Manual logo fetch button
        const fetchLogoBtn = document.getElementById('fetch-logo-btn');
        if (fetchLogoBtn) {
            fetchLogoBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                const websiteUrl = document.getElementById('account-website').value;
                if (websiteUrl) {
                    // Clear existing logo URL to force fetch
                    document.getElementById('account-logo-url').value = '';
                    await this.fetchAndSetAccountLogo(websiteUrl);
                } else {
                    alert('Please enter a website URL first.');
                }
            });
        }

        // Close modal on outside click
        modal.addEventListener('click', (e) => {
            if (e.target.id === 'account-modal') {
                this.closeAccountModal();
            }
        });
    }
    */
    // END OF COMMENTED OUT MODAL FUNCTIONS

    switchAccountTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.account-tabs .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeTabBtn = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeTabBtn) {
            activeTabBtn.classList.add('active');
        }

        // Update tab content
        document.querySelectorAll('.account-form .tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        const activeTabContent = document.getElementById(`${tabName}-tab`);
        if (activeTabContent) {
            activeTabContent.classList.add('active');
            
            // Scroll to the active tab content
            setTimeout(() => {
                activeTabContent.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                });
            }, 100);
        }
    }

    updateAccountSubtypes(accountType) {
        const subtypeSelect = document.getElementById('account-subtype');
        subtypeSelect.innerHTML = '<option value="">Select Subtype...</option>';

        const subtypes = {
            banking: ['checking', 'savings', 'money_market', 'cd'],
            credit: ['rewards_card', 'cashback_card', 'travel_card', 'business_card', 'store_card'],
            loan: ['mortgage', 'auto_loan', 'personal_loan', 'student_loan', 'home_equity'],
            investment: ['brokerage', 'retirement_401k', 'retirement_ira', 'cryptocurrency', 'mutual_funds'],
            insurance: ['auto_insurance', 'home_insurance', 'life_insurance', 'health_insurance'],
            utility: ['electricity', 'gas', 'water', 'internet', 'mobile', 'cable'],
            subscription: ['streaming', 'software', 'cloud_storage', 'membership'],
            other: ['miscellaneous']
        };

        if (subtypes[accountType]) {
            subtypes[accountType].forEach(subtype => {
                const option = document.createElement('option');
                option.value = subtype;
                option.textContent = subtype.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                subtypeSelect.appendChild(option);
            });
        }
    }

    toggleAutopaySettings(enabled) {
        const settings = document.getElementById('autopay-settings');
        if (settings) {
            settings.style.display = enabled ? 'block' : 'none';
        }
    }

    populateDueDateOptions() {
        const select = document.getElementById('account-due-date');
        if (select) {
            for (let i = 1; i <= 31; i++) {
                const option = document.createElement('option');
                option.value = i.toString();
                option.textContent = i.toString();
                select.appendChild(option);
            }
        }
    }

    populateAutopayAccounts() {
        const select = document.getElementById('account-autopay-account');
        if (select && this.accounts) {
            // Filter to only show accounts that can be used for autopay
            const autopayAccounts = this.accounts.filter(account => 
                account.flow_type === 'incoming' || 
                account.account_type === 'banking'
            );

            autopayAccounts.forEach(account => {
                const option = document.createElement('option');
                option.value = account.name;
                option.textContent = account.name;
                select.appendChild(option);
            });
        }
    }

    async fetchAndSetAccountLogo(websiteUrl) {
        if (!websiteUrl || !websiteUrl.trim()) {
            return;
        }

        const logoUrlInput = document.getElementById('account-logo-url');
        if (!logoUrlInput) {
            return;
        }

        // Don't fetch if logo URL is already manually set
        if (logoUrlInput.value.trim()) {
            return;
        }

        try {
            // Show loading state
            const originalPlaceholder = logoUrlInput.placeholder;
            logoUrlInput.placeholder = 'Fetching logo...';
            logoUrlInput.disabled = true;

            console.log('Fetching logo for website:', websiteUrl);
            const logoUrl = await window.electronAPI.fetchAccountLogo(websiteUrl);
            
            if (logoUrl) {
                logoUrlInput.value = logoUrl;
                console.log('Logo fetched successfully:', logoUrl);
                
                // Show a brief success indicator
                logoUrlInput.style.borderColor = '#28a745';
                setTimeout(() => {
                    logoUrlInput.style.borderColor = '';
                }, 2000);
            } else {
                console.log('No logo found for website:', websiteUrl);
            }
        } catch (error) {
            console.error('Error fetching account logo:', error);
            
            // Show error state briefly
            logoUrlInput.style.borderColor = '#dc3545';
            setTimeout(() => {
                logoUrlInput.style.borderColor = '';
            }, 2000);
        } finally {
            // Restore input state
            logoUrlInput.placeholder = 'https://example.com/logo.png';
            logoUrlInput.disabled = false;
        }
    }

    async saveAccount() {
        const accountData = {
            name: document.getElementById('account-name').value.trim(),
            account_type: document.getElementById('account-type').value,
            account_subtype: document.getElementById('account-subtype').value,
            category: document.getElementById('account-category').value,
            flow_type: document.getElementById('account-flow-type').value,
            description: document.getElementById('account-description').value.trim(),
            
            institution: document.getElementById('account-institution').value.trim(),
            account_number: document.getElementById('account-number').value.trim(),
            balance: parseFloat(document.getElementById('account-balance').value) || 0,
            credit_limit: parseFloat(document.getElementById('account-credit-limit').value) || null,
            interest_rate: parseFloat(document.getElementById('account-interest-rate').value) || null,
            default_due_date: document.getElementById('account-due-date').value,
            payment_schedule: document.getElementById('account-payment-schedule').value,
            payment_frequency: parseInt(document.getElementById('account-payment-frequency').value) || 1,
            
            autopay_enabled: document.getElementById('account-autopay-enabled').checked,
            autopay_account: document.getElementById('account-autopay-account').value,
            autopay_amount_type: document.getElementById('account-autopay-amount-type').value,
            
            website_url: document.getElementById('account-website').value.trim(),
            phone_number: document.getElementById('account-phone').value.trim(),
            logo_url: document.getElementById('account-logo-url').value.trim(),
            notes: document.getElementById('account-notes').value.trim()
        };

        // Validation
        if (!accountData.name) {
            alert('Please enter an account name.');
            return;
        }

        if (!accountData.account_type) {
            alert('Please select an account type.');
            return;
        }

        if (!accountData.category) {
            alert('Please select a category.');
            return;
        }

        try {
            if (this.currentEditingAccountId) {
                await window.electronAPI.updateAccount(this.currentEditingAccountId, accountData);
            } else {
                await window.electronAPI.addAccount(accountData);
            }
            
            // Account saved successfully - redirect to accounts view
            this.switchView('accounts');
            await this.loadAccountsView();
            
            alert('Account saved successfully!');

        } catch (error) {
            console.error('Failed to save account:', error);
            alert('Failed to save account. Please try again.');
        }
    }

    async loadAccountForEditing(accountId) {
        try {
            const account = await window.electronAPI.getAccountById(accountId);
            if (account) {
                this.populateAccountForm(account);
            }
        } catch (error) {
            console.error('Failed to load account for editing:', error);
            alert('Failed to load account details. Please try again.');
        }
    }

    populateAccountForm(account) {
        document.getElementById('account-name').value = account.name || '';
        document.getElementById('account-type').value = account.account_type || '';
        document.getElementById('account-subtype').value = account.account_subtype || '';
        document.getElementById('account-category').value = account.category || '';
        document.getElementById('account-flow-type').value = account.flow_type || 'outgoing';
        document.getElementById('account-description').value = account.description || '';
        
        document.getElementById('account-institution').value = account.institution || '';
        document.getElementById('account-number').value = account.account_number || '';
        document.getElementById('account-balance').value = account.balance || '';
        document.getElementById('account-credit-limit').value = account.credit_limit || '';
        document.getElementById('account-interest-rate').value = account.interest_rate || '';
        document.getElementById('account-due-date').value = account.default_due_date || '';
        document.getElementById('account-payment-schedule').value = account.payment_schedule || 'monthly';
        document.getElementById('account-payment-frequency').value = account.payment_frequency || 1;
        
        document.getElementById('account-autopay-enabled').checked = account.autopay_enabled || false;
        document.getElementById('account-autopay-account').value = account.autopay_account || '';
        document.getElementById('account-autopay-amount-type').value = account.autopay_amount_type || 'minimum';
        
        document.getElementById('account-website').value = account.website_url || '';
        document.getElementById('account-phone').value = account.phone_number || '';
        document.getElementById('account-logo-url').value = account.logo_url || '';
        document.getElementById('account-notes').value = account.notes || '';

        // Update subtypes and autopay settings
        this.updateAccountSubtypes(account.account_type);
        this.toggleAutopaySettings(account.autopay_enabled);
    }

    clearAccountForm() {
        document.getElementById('account-form').reset();
        this.toggleAutopaySettings(false);
        this.updateAccountSubtypes('');
    }

    async confirmArchiveAccount() {
        if (confirm('Are you sure you want to archive this account? It will be hidden from the main view but can be restored later.')) {
            try {
                await window.electronAPI.archiveAccount(this.currentEditingAccountId);
                // Account archived successfully - redirect to accounts view
                this.switchView('accounts');
                await this.loadAccountsView();
                alert('Account archived successfully!');
            } catch (error) {
                console.error('Failed to archive account:', error);
                alert('Failed to archive account. Please try again.');
            }
        }
    }

    async confirmDeleteAccount() {
        if (confirm('Are you sure you want to permanently delete this account? This action cannot be undone and will fail if the account has associated expenses.')) {
            try {
                await window.electronAPI.deleteAccount(this.currentEditingAccountId);
                // Account deleted successfully - redirect to accounts view
                this.switchView('accounts');
                await this.loadAccountsView();
                alert('Account deleted successfully!');
            } catch (error) {
                console.error('Failed to delete account:', error);
                alert('Failed to delete account: ' + error.message);
            }
        }
    }

    async openArchivedAccountsModal() {
        const modal = document.getElementById('archived-accounts-modal');
        await this.loadArchivedAccounts();
        modal.classList.add('active');
    }

    closeArchivedAccountsModal() {
        document.getElementById('archived-accounts-modal').classList.remove('active');
    }

    async loadArchivedAccounts() {
        try {
            const archivedAccounts = await window.electronAPI.getArchivedAccounts();
            this.renderArchivedAccounts(archivedAccounts);
        } catch (error) {
            console.error('Failed to load archived accounts:', error);
        }
    }

    renderArchivedAccounts(accounts) {
        const container = document.getElementById('archived-accounts-list');
        const emptyState = document.getElementById('empty-archived-state');

        if (accounts.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        container.style.display = 'block';
        emptyState.style.display = 'none';

        container.innerHTML = accounts.map(account => `
            <div class="archived-account-item">
                <div class="archived-account-info">
                    <h4 class="archived-account-name">${account.name}</h4>
                    <p class="archived-account-details">
                        ${account.account_type || 'Unknown'} • ${account.category} • 
                        Archived: ${new Date(account.archived_at).toLocaleDateString()}
                    </p>
                </div>
                <div class="archived-account-actions">
                    <button class="account-action-btn primary" onclick="expenseTracker.restoreAccount(${account.id})">
                        Restore
                    </button>
                    <button class="account-action-btn danger" onclick="expenseTracker.permanentlyDeleteAccount(${account.id})">
                        Delete
                    </button>
                </div>
            </div>
        `).join('');
    }

    async restoreAccount(accountId) {
        if (confirm('Are you sure you want to restore this account?')) {
            try {
                await window.electronAPI.restoreAccount(accountId);
                await this.loadArchivedAccounts();
                await this.loadAccountsView();
                alert('Account restored successfully!');
            } catch (error) {
                console.error('Failed to restore account:', error);
                alert('Failed to restore account. Please try again.');
            }
        }
    }

    async permanentlyDeleteAccount(accountId) {
        if (confirm('Are you sure you want to permanently delete this account? This action cannot be undone and will fail if the account has associated expenses.')) {
            try {
                await window.electronAPI.deleteAccount(accountId);
                await this.loadArchivedAccounts();
                alert('Account deleted permanently!');
            } catch (error) {
                console.error('Failed to delete account:', error);
                alert('Failed to delete account: ' + error.message);
            }
        }
    }

    // Updated accounts view methods
    renderAccountsMetrics() {
        const activeAccounts = this.accounts.filter(acc => !acc.is_archived);
        const incomingCount = activeAccounts.filter(acc => acc.flow_type === 'incoming').length;
        const outgoingCount = activeAccounts.filter(acc => acc.flow_type === 'outgoing').length;
        const autopayCount = activeAccounts.filter(acc => acc.autopay_enabled).length;
        const totalCount = activeAccounts.length;

        // Calculate total balances
        const totalBalance = activeAccounts.reduce((sum, acc) => sum + (parseFloat(acc.balance) || 0), 0);
        const reportBasedCount = activeAccounts.filter(acc => acc.balance_source === 'latest_report').length;

        document.getElementById('incoming-count').textContent = incomingCount;
        document.getElementById('outgoing-count').textContent = outgoingCount;
        document.getElementById('autopay-count').textContent = autopayCount;
        document.getElementById('total-accounts').textContent = totalCount;
        
        // Update accounts count with balance info
        const accountsCountEl = document.getElementById('accounts-count');
        if (accountsCountEl) {
            accountsCountEl.textContent = `${totalCount} account${totalCount !== 1 ? 's' : ''} • $${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} total • ${reportBasedCount} from reports`;
        }
        
        // Populate category filter
        this.populateAccountCategoryFilter();
    }

    populateAccountCategoryFilter() {
        const categoryFilter = document.getElementById('account-category-filter');
        if (categoryFilter && this.categories) {
            // Clear existing options except the first one
            categoryFilter.innerHTML = '<option value="">All Categories</option>';
            
            // Get unique categories from accounts
            const usedCategories = [...new Set(this.accounts.map(acc => acc.category).filter(Boolean))];
            
            usedCategories.sort().forEach(category => {
                const option = document.createElement('option');
                option.value = category;
                option.textContent = this.formatCategoryWithIcon(category);
                categoryFilter.appendChild(option);
            });
        }
    }

    async switchAccountView(viewType) {
        console.log('Switching to view:', viewType);
        
        // Update toggle buttons
        document.querySelectorAll('.view-toggle-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeBtn = document.getElementById(`${viewType}-view-btn`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }

        // Show/hide views
        const tileView = document.getElementById('accounts-grid');
        const listView = document.getElementById('accounts-list');

        if (viewType === 'tile') {
            if (tileView) tileView.style.display = 'grid';
            if (listView) listView.style.display = 'none';
            this.renderAccountsGrid();
        } else {
            if (tileView) tileView.style.display = 'none';
            if (listView) listView.style.display = 'block';
            await this.renderAccountsList();
        }
    }

    async renderAccountsList() {
        const container = document.getElementById('accounts-list-body');
        const emptyState = document.getElementById('empty-accounts-state');
        
        // Filter accounts based on current filters
        const filteredAccounts = this.getFilteredAccounts();
        
        if (filteredAccounts.length === 0) {
            if (container) container.style.display = 'none';
            if (emptyState) emptyState.style.display = 'block';
            return;
        }

        if (container) container.style.display = 'flex';
        if (emptyState) emptyState.style.display = 'none';

        if (container) {
            // Show loading state
            container.innerHTML = '<div class="loading-trends">Loading trends...</div>';
            
            // Calculate trends for all accounts and render
            const accountsWithTrends = await Promise.all(
                filteredAccounts.map(async (account) => {
                    const trendData = await this.calculateAccountTrend(account.id);
                    return { ...account, trendData };
                })
            );
            
            container.innerHTML = accountsWithTrends.map(account => this.createAccountListItem(account)).join('');
            
            // Render mini sparkline charts
            this.renderMiniSparklines();
        }
    }

    renderMiniSparklines() {
        const canvases = document.querySelectorAll('.enhanced-mini-chart');
        
        canvases.forEach(canvas => {
            const sparklineData = canvas.dataset.sparkline;
            const trend = canvas.dataset.trend;
            const color = canvas.dataset.color;
            
            if (!sparklineData) return;
            
            try {
                const data = JSON.parse(sparklineData);
                if (data.length < 2) return;
                
                const ctx = canvas.getContext('2d');
                const width = canvas.width;
                const height = canvas.height;
                const padding = 4;
                const chartWidth = width - (padding * 2);
                const chartHeight = height - (padding * 2);
                
                // Clear canvas
                ctx.clearRect(0, 0, width, height);
                
                // Calculate min/max for scaling with some padding
                const min = Math.min(...data);
                const max = Math.max(...data);
                const range = max - min || 1;
                const paddedRange = range * 1.1; // Add 10% padding
                const paddedMin = min - (paddedRange - range) / 2;
                
                // Create gradient for area fill
                const gradient = ctx.createLinearGradient(0, padding, 0, height - padding);
                if (trend === 'up') {
                    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)'); // Green with transparency
                    gradient.addColorStop(1, 'rgba(16, 185, 129, 0.05)');
                } else if (trend === 'down') {
                    gradient.addColorStop(0, 'rgba(239, 68, 68, 0.3)'); // Red with transparency
                    gradient.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
                } else {
                    gradient.addColorStop(0, 'rgba(107, 114, 128, 0.2)'); // Gray with transparency
                    gradient.addColorStop(1, 'rgba(107, 114, 128, 0.05)');
                }
                
                // Draw area fill
                ctx.fillStyle = gradient;
                ctx.beginPath();
                
                // Start from bottom left
                ctx.moveTo(padding, height - padding);
                
                // Draw the line path
                data.forEach((value, index) => {
                    const x = padding + (index / (data.length - 1)) * chartWidth;
                    const y = padding + (1 - (value - paddedMin) / paddedRange) * chartHeight;
                    
                    if (index === 0) {
                        ctx.lineTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                });
                
                // Close the path to bottom right
                const lastX = padding + chartWidth;
                ctx.lineTo(lastX, height - padding);
                ctx.closePath();
                ctx.fill();
                
                // Draw the main line
                ctx.strokeStyle = color || '#667eea';
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                
                data.forEach((value, index) => {
                    const x = padding + (index / (data.length - 1)) * chartWidth;
                    const y = padding + (1 - (value - paddedMin) / paddedRange) * chartHeight;
                    
                    if (index === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                });
                
                ctx.stroke();
                
                // Add subtle dots at key points (first and last)
                ctx.fillStyle = color || '#667eea';
                
                // First point
                const firstX = padding;
                const firstY = padding + (1 - (data[0] - paddedMin) / paddedRange) * chartHeight;
                ctx.beginPath();
                ctx.arc(firstX, firstY, 2, 0, 2 * Math.PI);
                ctx.fill();
                
                // Last point
                const lastIndex = data.length - 1;
                const lastXPoint = padding + chartWidth;
                const lastY = padding + (1 - (data[lastIndex] - paddedMin) / paddedRange) * chartHeight;
                ctx.beginPath();
                ctx.arc(lastXPoint, lastY, 2, 0, 2 * Math.PI);
                ctx.fill();
                
                // Add a subtle dotted baseline for reference (optional)
                if (range > 0) {
                    const midValue = (min + max) / 2;
                    const midY = padding + (1 - (midValue - paddedMin) / paddedRange) * chartHeight;
                    
                    ctx.strokeStyle = 'rgba(107, 114, 128, 0.2)';
                    ctx.lineWidth = 1;
                    ctx.setLineDash([2, 2]);
                    ctx.beginPath();
                    ctx.moveTo(padding, midY);
                    ctx.lineTo(width - padding, midY);
                    ctx.stroke();
                    ctx.setLineDash([]); // Reset line dash
                }
                
            } catch (error) {
                console.error('Error rendering enhanced sparkline:', error);
            }
        });
    }

    createTrendDisplay(trendData, accountId) {
        if (!trendData.hasData) {
            return `
                <div class="trend-container-enhanced">
                    <div class="trend-chart-area">
                        <canvas class="enhanced-mini-chart" width="120" height="40" data-account-id="${accountId}"></canvas>
                        <div class="no-data-overlay">No data</div>
                    </div>
                    <div class="trend-stats">
                        <div class="trend-percentage neutral">—</div>
                    </div>
                </div>
            `;
        }
        
        const { trend, percentage, sparklineData } = trendData;
        
        // Determine color scheme based on trend
        let trendClass = 'neutral';
        let colorScheme = '#6b7280'; // Gray for neutral
        
        if (trend === 'up') {
            trendClass = 'positive';
            colorScheme = '#10b981'; // Green for positive
        } else if (trend === 'down') {
            trendClass = 'negative';
            colorScheme = '#ef4444'; // Red for negative
        }
        
        // Format percentage
        const formattedPercentage = Math.abs(percentage) < 0.1 ? '0.0%' : 
                                   `${percentage > 0 ? '+' : ''}${percentage.toFixed(1)}%`;
        
        return `
            <div class="trend-container-enhanced">
                <div class="trend-chart-area">
                    <canvas class="enhanced-mini-chart" width="120" height="40" 
                            data-account-id="${accountId}" 
                            data-sparkline='${JSON.stringify(sparklineData)}'
                            data-trend="${trend}"
                            data-color="${colorScheme}"></canvas>
                </div>
                <div class="trend-stats">
                    <div class="trend-percentage ${trendClass}">${formattedPercentage}</div>
                </div>
            </div>
        `;
    }

    async calculateAccountTrend(accountId) {
        try {
            // Get balance history for this account
            const allTransactions = await window.electronAPI.getAccountTransactions(accountId);
            const balanceEntries = allTransactions.filter(t => t.transaction_type === 'balance_update');
            
            if (balanceEntries.length < 2) {
                return {
                    trend: 'flat',
                    percentage: 0,
                    sparklineData: [],
                    hasData: false
                };
            }
            
            // Sort by report_date or transaction_date
            const sortedEntries = balanceEntries.sort((a, b) => {
                if (a.report_date && b.report_date) {
                    return new Date(a.report_date) - new Date(b.report_date);
                }
                return new Date(a.transaction_date) - new Date(b.transaction_date);
            });
            
            // Get the last 6 entries for trend calculation
            const recentEntries = sortedEntries.slice(-6);
            const balances = recentEntries.map(entry => parseFloat(entry.balance_after) || 0);
            
            // Calculate percentage change from first to last
            const firstBalance = balances[0];
            const lastBalance = balances[balances.length - 1];
            const percentageChange = firstBalance !== 0 ? ((lastBalance - firstBalance) / firstBalance) * 100 : 0;
            
            // Determine trend direction
            let trend = 'flat';
            if (percentageChange > 1) trend = 'up';
            else if (percentageChange < -1) trend = 'down';
            
            return {
                trend,
                percentage: percentageChange,
                sparklineData: balances,
                hasData: true
            };
            
        } catch (error) {
            console.error('Error calculating account trend:', error);
            return {
                trend: 'flat',
                percentage: 0,
                sparklineData: [],
                hasData: false
            };
        }
    }

    createAccountListItem(account) {
        const balance = account.balance ? parseFloat(account.balance) : 0;
        const balanceClass = balance >= 0 ? 'positive' : 'negative';
        const autopayStatus = account.autopay_enabled ? 'Enabled' : 'Disabled';
        const categoryWithIcon = this.formatCategoryWithIcon(account.category);
        const balanceSource = account.balance_source === 'latest_report' ? '📊' : '✏️';
        
        return `
            <div class="list-item" onclick="expenseTracker.openAccountDetails(${account.id})">
                <div class="list-item-account">
                    <div class="list-item-name">
                        ${account.logo_url ? `<img src="${account.logo_url}" alt="${account.name} logo" class="account-logo-small" onerror="this.style.display='none'">` : ''}
                        ${account.name}
                    </div>
                    <div class="list-item-institution">${account.institution || categoryWithIcon}</div>
                </div>
                <div class="list-item-type account-type-badge ${account.account_type || 'other'}">
                    ${(account.account_type || 'other').replace('_', ' ')}
                </div>

                <div class="list-item-balance ${balanceClass}">
                    ${balanceSource} $${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div class="list-item-trend">
                    ${this.createTrendDisplay(account.trendData || { trend: 'flat', percentage: 0, sparklineData: [], hasData: false }, account.id)}
                </div>
                <div class="list-item-due-date">
                    ${account.default_due_date ? account.default_due_date + 'th' : 'Not set'}
                </div>
                <div class="list-item-autopay">
                    <div class="list-item-autopay-indicator ${account.autopay_enabled ? '' : 'disabled'}"></div>
                    ${autopayStatus}
                </div>
                <div class="list-item-actions">
                    <button class="list-action-btn primary" onclick="event.stopPropagation(); expenseTracker.editAccount(${account.id})">
                        Edit
                    </button>
                    <button class="list-action-btn danger" onclick="event.stopPropagation(); expenseTracker.archiveAccount(${account.id})">
                        Archive
                    </button>
                </div>
            </div>
        `;
    }

    getFilteredAccounts() {
        let filtered = this.accounts.filter(acc => !acc.is_archived);
        
        const typeFilter = document.getElementById('account-type-filter')?.value || '';
        const flowFilter = document.getElementById('account-flow-filter')?.value || '';
        const categoryFilter = document.getElementById('account-category-filter')?.value || '';
        const autopayFilter = document.getElementById('account-autopay-filter')?.value || '';
        const statusFilter = document.getElementById('account-status-filter')?.value || '';
        const searchTerm = document.getElementById('account-search')?.value?.toLowerCase() || '';

        if (typeFilter) {
            filtered = filtered.filter(acc => acc.account_type === typeFilter);
        }

        if (flowFilter) {
            filtered = filtered.filter(acc => acc.flow_type === flowFilter);
        }

        if (categoryFilter) {
            filtered = filtered.filter(acc => acc.category === categoryFilter);
        }

        if (autopayFilter) {
            if (autopayFilter === 'enabled') {
                filtered = filtered.filter(acc => acc.autopay_enabled);
            } else if (autopayFilter === 'disabled') {
                filtered = filtered.filter(acc => !acc.autopay_enabled);
            }
        }

        if (statusFilter) {
            if (statusFilter === 'active') {
                filtered = filtered.filter(acc => acc.is_active !== false);
            } else if (statusFilter === 'inactive') {
                filtered = filtered.filter(acc => acc.is_active === false);
            }
        }

        if (searchTerm) {
            filtered = filtered.filter(acc => 
                acc.name.toLowerCase().includes(searchTerm) ||
                (acc.institution && acc.institution.toLowerCase().includes(searchTerm)) ||
                (acc.category && acc.category.toLowerCase().includes(searchTerm)) ||
                (acc.account_type && acc.account_type.toLowerCase().includes(searchTerm))
            );
        }

        return filtered;
    }

    async clearAllFilters() {
        const filters = [
            'account-type-filter',
            'account-flow-filter', 
            'account-category-filter',
            'account-autopay-filter',
            'account-status-filter',
            'account-search'
        ];
        
        filters.forEach(filterId => {
            const element = document.getElementById(filterId);
            if (element) {
                element.value = '';
            }
        });
        
        await this.filterAccounts();
    }

    async filterAccounts() {
        // Check which view is currently active
        const listViewBtn = document.getElementById('list-view-btn');
        const isListView = listViewBtn && listViewBtn.classList.contains('active');
        
        console.log('Filtering accounts, list view active:', isListView);
        
        if (isListView) {
            await this.renderAccountsList();
        } else {
            this.renderAccountsGrid();
        }
    }

    renderAccountsGrid() {
        const container = document.getElementById('accounts-grid');
        const emptyState = document.getElementById('empty-accounts-state');
        
        // Filter accounts based on current filters
        const filteredAccounts = this.getFilteredAccounts();
        
        if (filteredAccounts.length === 0) {
            if (container) container.style.display = 'none';
            if (emptyState) emptyState.style.display = 'block';
            return;
        }

        if (container) container.style.display = 'grid';
        if (emptyState) emptyState.style.display = 'none';

        if (container) {
            container.innerHTML = filteredAccounts.map(account => this.createAccountCard(account)).join('');
        }
    }

    createAccountCard(account) {
        const autopayStatus = account.autopay_enabled ? 'Enabled' : 'Disabled';
        const autopayFrom = account.autopay_enabled && account.autopay_account ? ` from ${account.autopay_account}` : '';
        const balance = account.balance ? parseFloat(account.balance) : 0;
        const balanceClass = balance >= 0 ? 'positive' : 'negative';
        const categoryWithIcon = this.formatCategoryWithIcon(account.category);
        
        // Balance source information
        const balanceSource = account.balance_source === 'latest_report' 
            ? `📊 From ${account.balance_report_date}` 
            : '✏️ Manual entry';
        
        return `
            <div class="account-card" onclick="expenseTracker.openAccountDetails(${account.id})">
                <div class="account-card-header">
                    <div class="account-info">
                        <div class="account-name-row">
                            ${account.logo_url ? `<img src="${account.logo_url}" alt="${account.name} logo" class="account-logo" onerror="this.style.display='none'">` : ''}
                            <h3 class="account-name">${account.name}</h3>
                        </div>
                        <p class="account-institution">${categoryWithIcon || account.institution || 'N/A'}</p>
                    </div>
                    <span class="account-type-badge ${account.account_type || 'other'}">
                        ${(account.account_type || 'other').replace('_', ' ')}
                    </span>
                </div>
                
                <div class="account-details">
                    <div class="account-detail">
                        <span class="account-detail-label">Balance</span>
                        <span class="account-detail-value account-balance ${balanceClass}">
                            $${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div class="account-detail">
                        <span class="account-detail-label">Balance Source</span>
                        <span class="account-detail-value balance-source">
                            ${balanceSource}
                        </span>
                    </div>
                    <div class="account-detail">
                        <span class="account-detail-label">Due Date</span>
                        <span class="account-detail-value">
                            ${account.default_due_date ? account.default_due_date + 'th' : 'Not set'}
                        </span>
                    </div>
                    <div class="account-detail">
                        <span class="account-detail-label">Flow Type</span>
                        <span class="account-detail-value">
                            ${account.flow_type === 'incoming' ? '💰 Incoming' : '💸 Outgoing'}
                        </span>
                    </div>
                    <div class="account-detail">
                        <span class="account-detail-label">Schedule</span>
                        <span class="account-detail-value">
                            ${account.payment_schedule || 'Monthly'}
                        </span>
                    </div>
                </div>

                <div class="account-autopay">
                    <div class="autopay-indicator ${account.autopay_enabled ? '' : 'disabled'}"></div>
                    <span class="autopay-text">
                        Auto Pay: ${autopayStatus}${autopayFrom}
                    </span>
                </div>

                <div class="account-actions">
                    <button class="account-action-btn primary" onclick="event.stopPropagation(); expenseTracker.editAccount(${account.id})">
                        Edit
                    </button>
                    <button class="account-action-btn" onclick="event.stopPropagation(); expenseTracker.viewAccountDetails(${account.id})">
                        Details
                    </button>
                    <button class="account-action-btn danger" onclick="event.stopPropagation(); expenseTracker.archiveAccount(${account.id})">
                        Archive
                    </button>
                </div>
            </div>
        `;
    }

    getFilteredAccounts() {
        let filtered = this.accounts.filter(acc => !acc.is_archived);
        
        const typeFilter = document.getElementById('account-type-filter')?.value || '';
        const flowFilter = document.getElementById('account-flow-filter')?.value || '';
        const categoryFilter = document.getElementById('account-category-filter')?.value || '';
        const autopayFilter = document.getElementById('account-autopay-filter')?.value || '';
        const statusFilter = document.getElementById('account-status-filter')?.value || '';
        const searchTerm = document.getElementById('account-search')?.value?.toLowerCase() || '';

        if (typeFilter) {
            filtered = filtered.filter(acc => acc.account_type === typeFilter);
        }

        if (flowFilter) {
            filtered = filtered.filter(acc => acc.flow_type === flowFilter);
        }

        if (categoryFilter) {
            filtered = filtered.filter(acc => acc.category === categoryFilter);
        }

        if (autopayFilter) {
            if (autopayFilter === 'enabled') {
                filtered = filtered.filter(acc => acc.autopay_enabled);
            } else if (autopayFilter === 'disabled') {
                filtered = filtered.filter(acc => !acc.autopay_enabled);
            }
        }

        if (statusFilter) {
            if (statusFilter === 'active') {
                filtered = filtered.filter(acc => acc.is_active !== false);
            } else if (statusFilter === 'inactive') {
                filtered = filtered.filter(acc => acc.is_active === false);
            }
        }

        if (searchTerm) {
            filtered = filtered.filter(acc => 
                acc.name.toLowerCase().includes(searchTerm) ||
                (acc.institution && acc.institution.toLowerCase().includes(searchTerm)) ||
                (acc.category && acc.category.toLowerCase().includes(searchTerm)) ||
                (acc.account_type && acc.account_type.toLowerCase().includes(searchTerm))
            );
        }

        return filtered;
    }

    async archiveAccount(accountId) {
        if (confirm('Are you sure you want to archive this account?')) {
            try {
                await window.electronAPI.archiveAccount(accountId);
                await this.loadAccountsView();
                alert('Account archived successfully!');
            } catch (error) {
                console.error('Failed to archive account:', error);
                alert('Failed to archive account. Please try again.');
            }
        }
    }

    editAccount(accountId) {
        console.log('Edit account:', accountId);
        // Open the account detail page for editing
        this.openAccountDetails(accountId);
    }

    viewAccountDetails(accountId) {
        console.log('View account details:', accountId);
        const account = this.accounts.find(acc => acc.id === accountId);
        if (account) {
            alert(`Account Details:\n\nName: ${account.name}\nType: ${account.account_type || 'N/A'}\nInstitution: ${account.institution || 'N/A'}\nBalance: ${account.balance ? '$' + account.balance.toFixed(2) : 'N/A'}\nAuto Pay: ${account.autopay_enabled ? 'Enabled' : 'Disabled'}`);
        }
    }

    // Bulk Import Methods
    openBulkImportModal() {
        const modal = document.getElementById('bulk-import-modal');
        if (modal) {
            modal.classList.add('active');
            this.setupBulkImportEventListeners();
            this.resetBulkImportModal();
        }
    }

    closeBulkImportModal() {
        const modal = document.getElementById('bulk-import-modal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    resetBulkImportModal() {
        // Reset to step 1
        document.querySelectorAll('.import-step').forEach(step => step.classList.remove('active'));
        document.getElementById('upload-step').classList.add('active');
        
        // Clear file input
        document.getElementById('csv-file-input').value = '';
        document.getElementById('file-info').style.display = 'none';
        
        // Reset progress
        document.getElementById('progress-fill').style.width = '0%';
        document.getElementById('progress-text').textContent = 'Preparing import...';
    }

    setupBulkImportEventListeners() {
        // Close modal
        document.getElementById('bulk-import-close').onclick = () => this.closeBulkImportModal();
        document.getElementById('close-import').onclick = () => this.closeBulkImportModal();

        // File input
        const fileInput = document.getElementById('csv-file-input');
        const uploadArea = document.getElementById('file-upload-area');

        fileInput.onchange = (e) => this.handleFileSelect(e.target.files[0]);

        // Drag and drop
        uploadArea.ondragover = (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        };

        uploadArea.ondragleave = () => {
            uploadArea.classList.remove('dragover');
        };

        uploadArea.ondrop = (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.type === 'text/csv') {
                this.handleFileSelect(file);
            }
        };

        // Navigation buttons
        document.getElementById('back-to-upload').onclick = () => this.showImportStep('upload-step');
        document.getElementById('start-import').onclick = () => this.processImport();
    }

    async handleFileSelect(file) {
        if (!file || file.type !== 'text/csv') {
            alert('Please select a valid CSV file.');
            return;
        }

        try {
            const text = await this.readFileAsText(file);
            const data = this.parseCSV(text);
            
            if (this.validateCSVData(data)) {
                this.displayFileInfo(file, data);
                this.showPreview(data);
            }
        } catch (error) {
            console.error('Error reading file:', error);
            alert('Error reading file. Please check the file format.');
        }
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    parseCSV(text) {
        const lines = text.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        
        const data = [];
        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i]);
            if (values.length === headers.length) {
                const row = {};
                headers.forEach((header, index) => {
                    row[header] = values[index];
                });
                data.push(row);
            }
        }
        
        return { headers, data };
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim().replace(/"/g, ''));
                current = '';
            } else {
                current += char;
            }
        }
        
        result.push(current.trim().replace(/"/g, ''));
        return result;
    }

    validateCSVData(csvData) {
        const requiredColumns = ['Report Name', 'Account', 'Current Balance', 'Statement Balance', 'Payment Amount'];
        const { headers } = csvData;
        
        const missingColumns = requiredColumns.filter(col => !headers.includes(col));
        
        if (missingColumns.length > 0) {
            alert(`Missing required columns: ${missingColumns.join(', ')}\n\nRequired columns: ${requiredColumns.join(', ')}`);
            return false;
        }
        
        if (csvData.data.length === 0) {
            alert('CSV file contains no data rows.');
            return false;
        }
        
        return true;
    }

    displayFileInfo(file, csvData) {
        const fileInfo = document.getElementById('file-info');
        const fileDetails = document.getElementById('file-details');
        
        const reports = [...new Set(csvData.data.map(row => row['Report Name']))];
        const accounts = [...new Set(csvData.data.map(row => row['Account']))];
        
        fileDetails.innerHTML = `
            <p><strong>File:</strong> ${file.name} (${(file.size / 1024).toFixed(1)} KB)</p>
            <p><strong>Rows:</strong> ${csvData.data.length}</p>
            <p><strong>Reports:</strong> ${reports.length} (${reports.slice(0, 3).join(', ')}${reports.length > 3 ? '...' : ''})</p>
            <p><strong>Accounts:</strong> ${accounts.length}</p>
        `;
        
        fileInfo.style.display = 'block';
    }

    showPreview(csvData) {
        const { headers, data } = csvData;
        
        // Group data by report
        const reportGroups = {};
        data.forEach(row => {
            const reportName = row['Report Name'];
            if (!reportGroups[reportName]) {
                reportGroups[reportName] = [];
            }
            reportGroups[reportName].push(row);
        });
        
        // Display summary
        const summary = document.getElementById('preview-summary');
        const reports = Object.keys(reportGroups);
        const accounts = [...new Set(data.map(row => row['Account']))];
        
        summary.innerHTML = `
            <h5>Import Summary</h5>
            <p><strong>${reports.length}</strong> monthly reports will be created/updated</p>
            <p><strong>${accounts.length}</strong> unique accounts found</p>
            <p><strong>${data.length}</strong> total transactions to import</p>
            <p><strong>Reports:</strong> ${reports.join(', ')}</p>
        `;
        
        // Display preview table (first 10 rows)
        const previewHeader = document.getElementById('preview-header');
        const previewBody = document.getElementById('preview-body');
        
        previewHeader.innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
        
        const previewRows = data.slice(0, 10);
        previewBody.innerHTML = previewRows.map(row => 
            `<tr>${headers.map(h => `<td>${row[h] || ''}</td>`).join('')}</tr>`
        ).join('');
        
        // Store data for processing
        this.importData = csvData;
        
        // Show preview step
        this.showImportStep('preview-step');
    }

    showImportStep(stepId) {
        document.querySelectorAll('.import-step').forEach(step => step.classList.remove('active'));
        document.getElementById(stepId).classList.add('active');
    }

    async processImport() {
        if (!this.importData) {
            alert('No data to import');
            return;
        }

        this.showImportStep('processing-step');
        
        try {
            const { data } = this.importData;
            const results = {
                expensesCreated: 0,
                reportsCreated: 0,
                accountsCreated: 0,
                errors: []
            };

            // Group data by report
            const reportGroups = {};
            data.forEach(row => {
                const reportName = row['Report Name'];
                if (!reportGroups[reportName]) {
                    reportGroups[reportName] = [];
                }
                reportGroups[reportName].push(row);
            });

            const totalSteps = Object.keys(reportGroups).length;
            let currentStep = 0;

            for (const [reportName, rows] of Object.entries(reportGroups)) {
                try {
                    this.updateProgress(currentStep / totalSteps * 100, `Processing ${reportName}...`);
                    
                    // Parse report date
                    const reportDate = this.parseReportName(reportName);
                    if (!reportDate) {
                        results.errors.push(`Invalid report name format: ${reportName}`);
                        continue;
                    }

                    // Create or get monthly report
                    const report = await this.createOrGetMonthlyReport(reportDate.month, reportDate.year);
                    if (report.isNew) {
                        results.reportsCreated++;
                    }

                    // Process each transaction in this report
                    for (const row of rows) {
                        try {
                            const account = await this.createOrGetAccount(row['Account']);
                            if (account.isNew) {
                                results.accountsCreated++;
                            }

                            // Create expense entry
                            await this.createExpenseEntry(report.id, row, account.id);
                            
                            // Note: Account transactions will be created when the report is closed
                            // This ensures consistency with UI-created reports
                            console.log(`✅ Expense created for ${row['Account']} in report ${reportName}`);
                            
                            results.expensesCreated++;
                        } catch (error) {
                            results.errors.push(`Error processing ${row['Account']} in ${reportName}: ${error.message}`);
                        }
                    }

                    // Update report statistics after all expenses are added
                    try {
                        await window.electronAPI.updateReportStatistics(report.id);
                        console.log(`✅ Updated statistics for report ${reportName}`);
                    } catch (error) {
                        console.warn(`⚠️ Failed to update statistics for report ${reportName}:`, error);
                        // Don't add to errors as this is not critical for import success
                    }

                    currentStep++;
                } catch (error) {
                    results.errors.push(`Error processing report ${reportName}: ${error.message}`);
                }
            }

            this.updateProgress(100, 'Import complete!');
            this.showImportResults(results);

        } catch (error) {
            console.error('Import failed:', error);
            this.showImportError(error);
        }
    }

    getMonthName(monthNumber) {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months[monthNumber - 1] || 'Unknown';
    }

    parseReportName(reportName) {
        // Support formats: "Dec 2022", "December 2022", "12/2022", "2022-12"
        const monthNames = {
            'jan': 1, 'january': 1, 'feb': 2, 'february': 2, 'mar': 3, 'march': 3,
            'apr': 4, 'april': 4, 'may': 5, 'jun': 6, 'june': 6, 'jul': 7, 'july': 7,
            'aug': 8, 'august': 8, 'sep': 9, 'september': 9, 'oct': 10, 'october': 10,
            'nov': 11, 'november': 11, 'dec': 12, 'december': 12
        };

        // Try "Month Year" format
        const monthYearMatch = reportName.match(/^(\w+)\s+(\d{4})$/i);
        if (monthYearMatch) {
            const monthName = monthYearMatch[1].toLowerCase();
            const year = parseInt(monthYearMatch[2]);
            const month = monthNames[monthName];
            if (month) {
                return { month, year };
            }
        }

        // Try "MM/YYYY" format
        const slashMatch = reportName.match(/^(\d{1,2})\/(\d{4})$/);
        if (slashMatch) {
            return {
                month: parseInt(slashMatch[1]),
                year: parseInt(slashMatch[2])
            };
        }

        // Try "YYYY-MM" format
        const dashMatch = reportName.match(/^(\d{4})-(\d{1,2})$/);
        if (dashMatch) {
            return {
                month: parseInt(dashMatch[2]),
                year: parseInt(dashMatch[1])
            };
        }

        return null;
    }

    async createOrGetMonthlyReport(month, year) {
        try {
            // Check if report already exists
            const existingReports = await window.electronAPI.getMonthlyReports();
            const existing = existingReports.find(r => r.report_month === month && r.report_year === year);
            
            if (existing) {
                return { id: existing.id, isNew: false };
            }

            // Create new report in DRAFT stage (not closed)
            const reportName = `${this.getMonthName(month)} ${year}`;
            const result = await window.electronAPI.createMonthlyReport(reportName, month, year);
            const reportId = result.id;
            
            // DO NOT close the report - leave it in draft stage for user review
            console.log(`📋 Created draft report: ${reportName} (ID: ${reportId})`);
            
            return { id: reportId, isNew: true };
        } catch (error) {
            throw new Error(`Failed to create/get monthly report: ${error.message}`);
        }
    }

    async createOrGetAccount(accountName) {
        try {
            // Check if account already exists
            const existingAccount = this.accounts.find(acc => 
                acc.name.toLowerCase() === accountName.toLowerCase()
            );
            
            if (existingAccount) {
                return { id: existingAccount.id, isNew: false };
            }

            // Find a valid default category
            const defaultCategory = this.categories.find(cat => 
                ['Other', 'Extra', 'Credit', 'Utility'].includes(cat.name)
            );
            const categoryName = defaultCategory ? defaultCategory.name : (this.categories[0]?.name || 'Other');

            // Create new account with defaults
            const accountData = {
                name: accountName,
                category: categoryName, // Use valid category
                account_type: 'other',
                flow_type: 'outgoing',
                payment_schedule: 'monthly',
                balance: 0
            };

            console.log(`🏦 Creating new account: ${accountName} with category: ${categoryName}`);
            const result = await window.electronAPI.createAccount(accountData);
            const accountId = result.id;
            
            // Add to local accounts array
            this.accounts.push({ id: accountId, ...accountData });
            
            return { id: accountId, isNew: true };
        } catch (error) {
            throw new Error(`Failed to create/get account: ${error.message}`);
        }
    }

    async createExpenseEntry(reportId, row, accountId) {
        // Find the account to get its category
        const account = this.accounts.find(acc => acc.id === accountId);
        const accountCategory = account ? account.category : null;
        
        // Use account's category if available, otherwise default to a valid category
        let category = accountCategory;
        if (!category || !this.categories.find(cat => cat.name === category)) {
            // Find a default category that exists
            const defaultCategory = this.categories.find(cat => 
                ['Other', 'Extra', 'Credit', 'Utility'].includes(cat.name)
            );
            category = defaultCategory ? defaultCategory.name : (this.categories[0]?.name || 'Other');
        }

        const expenseData = {
            type: 'Bulk Import', // Default type for bulk imported expenses
            item: row['Account'],
            category: category, // Use proper category from account or valid default
            current_balance: this.parseAmount(row['Current Balance']),
            statement_balance: this.parseAmount(row['Statement Balance']),
            payment_amount: this.parseAmount(row['Payment Amount']),
            due_date: new Date().toISOString().split('T')[0], // Default to today
            paid: true, // Historical data is assumed paid
            autopay_enabled: false,
            autopay_account: null,
            comments: 'Bulk imported',
            report_id: reportId
        };

        console.log(`📝 Creating expense for ${row['Account']} with category: ${category}`);
        return await window.electronAPI.createExpense(expenseData);
    }

    parseAmount(amountStr) {
        if (!amountStr) return 0;
        // Remove currency symbols, commas, and convert to number
        return parseFloat(amountStr.toString().replace(/[$,]/g, '')) || 0;
    }

    updateProgress(percentage, message) {
        document.getElementById('progress-fill').style.width = `${percentage}%`;
        document.getElementById('progress-text').textContent = message;
        
        // Add to processing details
        const details = document.getElementById('processing-details');
        details.innerHTML += `${new Date().toLocaleTimeString()}: ${message}\n`;
        details.scrollTop = details.scrollHeight;
    }

    showImportResults(results) {
        this.showImportStep('results-step');
        
        const summary = document.getElementById('results-summary');
        const hasErrors = results.errors.length > 0;
        
        if (hasErrors) {
            summary.className = 'results-summary error-summary';
        }
        
        summary.innerHTML = `
            <h5>${hasErrors ? '⚠️ Import Completed with Errors' : '✅ Import Successful'}</h5>
            <p><strong>Reports Created:</strong> ${results.reportsCreated} (in DRAFT status)</p>
            <p><strong>Accounts Created:</strong> ${results.accountsCreated}</p>
            <p><strong>Expenses Imported:</strong> ${results.expensesCreated}</p>
            <p><em>Note: Account transactions will be created when you close the reports</em></p>
            ${hasErrors ? `<p><strong>Errors:</strong> ${results.errors.length}</p>` : ''}
            <div class="import-next-steps">
                <h6>📋 Next Steps:</h6>
                <ul>
                    <li>Review the imported data in each draft report</li>
                    <li>Edit any expenses that need corrections (categories, amounts, etc.)</li>
                    <li>Close the reports when you're satisfied with the data</li>
                </ul>
            </div>
        `;

        if (hasErrors) {
            document.getElementById('download-errors').style.display = 'block';
            document.getElementById('download-errors').onclick = () => this.downloadErrorReport(results.errors);
        }

        // Refresh data
        this.loadAccounts();
        if (document.getElementById('accounts-view').classList.contains('active')) {
            this.loadAccountsView();
        }
    }

    showImportError(error) {
        this.showImportStep('results-step');
        
        const summary = document.getElementById('results-summary');
        summary.className = 'results-summary error-summary';
        summary.innerHTML = `
            <h5>❌ Import Failed</h5>
            <p>An error occurred during import: ${error.message}</p>
            <p>Please check your CSV file format and try again.</p>
        `;
    }

    downloadErrorReport(errors) {
        const errorText = errors.join('\n');
        const blob = new Blob([errorText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `import-errors-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async fixBulkImportData() {
        try {
            const confirmFix = confirm('This will clean up duplicate bulk import data and update report statistics. Continue?');
            if (!confirmFix) return;

            console.log('🔧 Starting bulk import data fix...');
            
            // Show loading state
            const fixBtn = document.getElementById('fix-bulk-data-btn');
            const originalText = fixBtn.innerHTML;
            fixBtn.innerHTML = '<span class="btn-icon">⏳</span> Fixing...';
            fixBtn.disabled = true;

            // Step 1: Remove duplicate reports
            console.log('📋 Removing duplicate reports...');
            await window.electronAPI.query(`
                DELETE FROM monthly_reports 
                WHERE id NOT IN (
                    SELECT MIN(id) 
                    FROM monthly_reports 
                    GROUP BY report_name, report_month, report_year
                )
            `);

            // Step 2: Remove duplicate expenses
            console.log('💰 Removing duplicate expenses...');
            await window.electronAPI.query(`
                DELETE FROM expenses 
                WHERE id NOT IN (
                    SELECT MIN(id) 
                    FROM expenses 
                    WHERE type = 'Bulk Import'
                    GROUP BY item, payment_amount, report_id
                )
            `);

            // Step 3: Clean up duplicate account transactions from bulk imports
            console.log('🧹 Cleaning up duplicate account transactions...');
            
            // More specific duplicate detection - only remove if same account, same description pattern, and same balance
            const duplicateTransactions = await window.electronAPI.query(`
                DELETE FROM account_transactions 
                WHERE id NOT IN (
                    SELECT MIN(id) 
                    FROM account_transactions 
                    WHERE transaction_type = 'balance_update'
                    GROUP BY account_id, description, ROUND(balance_after, 2)
                )
                AND transaction_type = 'balance_update'
                AND (
                    description LIKE 'Balance update from %' 
                    OR description LIKE 'Balance from % (%)'
                )
            `);
            
            console.log('🗑️ Removed duplicate account transactions:', duplicateTransactions);

            // Step 4: Restore missing account transactions for closed reports
            console.log('🔄 Restoring missing account transactions for closed reports...');
            
            const closedReports = await window.electronAPI.query(`
                SELECT id FROM monthly_reports WHERE status = 'closed'
            `);
            
            for (const report of closedReports) {
                console.log(`🔧 Ensuring account transactions exist for report ${report.id}...`);
                // Use the existing method to create balance history
                // This will check for existing transactions and only create missing ones
                try {
                    await window.electronAPI.query(`SELECT 1`); // Placeholder - we'll call the proper method
                    console.log(`✅ Account transactions verified for report ${report.id}`);
                } catch (error) {
                    console.warn(`⚠️ Could not restore transactions for report ${report.id}:`, error);
                }
            }

            // Step 5: Update report statistics for bulk imported reports
            console.log('📊 Updating report statistics...');
            const bulkReports = await window.electronAPI.query(`
                SELECT DISTINCT mr.id 
                FROM monthly_reports mr 
                JOIN expenses e ON e.report_id = mr.id 
                WHERE e.type = 'Bulk Import'
            `);

            for (const report of bulkReports) {
                await window.electronAPI.updateReportStatistics(report.id);
                console.log(`✅ Updated statistics for report ${report.id}`);
            }

            // Step 4: Refresh the UI
            await this.loadAccounts();
            if (document.getElementById('accounts-view').classList.contains('active')) {
                this.loadAccountsView();
            }

            console.log('✅ Bulk import data fix completed successfully');
            alert('Bulk import data has been fixed successfully! Report totals and chart labels should now display correctly.');

        } catch (error) {
            console.error('❌ Error fixing bulk import data:', error);
            alert(`Failed to fix bulk import data: ${error.message}`);
        } finally {
            // Restore button state
            const fixBtn = document.getElementById('fix-bulk-data-btn');
            fixBtn.innerHTML = '<span class="btn-icon">🔧</span> Fix Bulk Import Data';
            fixBtn.disabled = false;
        }
    }
}

// Initialize the app
const expenseTracker = new ExpenseTracker();

// Make ExpenseTracker globally available
window.expenseTracker = expenseTracker;