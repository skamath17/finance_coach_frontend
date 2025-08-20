import { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  TablePagination,
  Button,
  IconButton,
  TextField,
  InputAdornment,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import { useDropzone } from 'react-dropzone';
import { transactionsAPI } from '@/services/api';
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import { useCurrency } from '@/contexts/CurrencyContext';

// Transaction type definition
interface Transaction {
  id: number;
  date: string;
  amount: number;
  description: string;
  category_id?: number;
  category?: {
    id: number;
    name: string;
    icon?: string;
    color?: string;
  };
  transaction_type: string;
  account?: string;
  is_recurring?: boolean;
  notes?: string;
}

// Category type definition
interface Category {
  id: number;
  name: string;
  icon?: string;
  color?: string;
  is_income: boolean;
}

const TransactionList = () => {
  const { formatAmount, currencySymbol } = useCurrency();
  
  // Month navigation state
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  // State for transactions
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filter state - now includes automatic month filtering
  const [filters, setFilters] = useState({
    search: '',
    category_id: '',
    start_date: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end_date: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
    transaction_type: ''
  });
  
  // Dialog state
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'add' | 'edit'>('add');
  const [currentTransaction, setCurrentTransaction] = useState<Partial<Transaction>>({
    date: format(new Date(), 'yyyy-MM-dd'),
    amount: 0,
    description: '',
    category_id: undefined,
    transaction_type: 'expense',
    account: '',
    is_recurring: false,
    notes: ''
  });
  
  // Import dialog state
  const [openImportDialog, setOpenImportDialog] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<{
    loading: boolean;
    success: boolean;
    message: string;
    details?: any;
  }>({
    loading: false,
    success: false,
    message: ''
  });
  
  // Dropzone setup
  const { getRootProps, getInputProps } = useDropzone({
    accept: {
      'text/csv': ['.csv']
    },
    maxFiles: 1,
    onDrop: (acceptedFiles) => {
      setImportFile(acceptedFiles[0]);
    }
  });

  // Fetch transactions on component mount and when filters change
  useEffect(() => {
    fetchTransactions();
    fetchCategories();
  }, [page, rowsPerPage, filters]);

  // Fetch transactions from API
  const fetchTransactions = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: page + 1,
        per_page: rowsPerPage,
        ...filters
      };
      
      const response = await transactionsAPI.getTransactions(params);
      setTransactions(response.data.transactions);
      setTotalCount(response.data.pagination.total_items);
    } catch (err: any) {
      console.error('Error fetching transactions:', err);
      setError(err.response?.data?.error || 'Failed to fetch transactions');
      
      // Set empty transactions list if error occurs
      setTransactions([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  // Fetch categories from API
  const fetchCategories = async () => {
    try {
      const response = await transactionsAPI.getCategories();
      setCategories(response.data.categories);
    } catch (err) {
      console.error('Error fetching categories:', err);
      
      // Try to get public categories instead
      try {
        console.log('Attempting to fetch public categories');
        const response = await transactionsAPI.getPublicCategories();
        setCategories(response.data.categories);
      } catch (publicErr) {
        console.error('Error fetching public categories:', publicErr);
        
        // Use hardcoded fallback categories if all API calls fail
        setCategories([
          { id: 1, name: 'Housing', icon: 'home', color: '#4CAF50', is_income: false },
          { id: 2, name: 'Food', icon: 'restaurant', color: '#2196F3', is_income: false },
          { id: 3, name: 'Transportation', icon: 'directions_car', color: '#FF9800', is_income: false },
          { id: 4, name: 'Entertainment', icon: 'movie', color: '#9C27B0', is_income: false },
          { id: 5, name: 'Healthcare', icon: 'local_hospital', color: '#F44336', is_income: false },
          { id: 6, name: 'Utilities', icon: 'power', color: '#607D8B', is_income: false },
          { id: 7, name: 'Income', icon: 'attach_money', color: '#4CAF50', is_income: true },
          { id: 8, name: 'Salary', icon: 'work', color: '#8BC34A', is_income: true },
          { id: 9, name: 'Investment', icon: 'trending_up', color: '#00BCD4', is_income: true },
        ]);
      }
    }
  };

  // Handle page change
  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  // Handle rows per page change
  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Handle filter changes
  const handleFilterChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFilters({
      ...filters,
      [name]: value
    });
    setPage(0);
  };

  // Handle transaction type filter change
  const handleTypeFilterChange = (event: any) => {
    setFilters({
      ...filters,
      transaction_type: event.target.value
    });
    setPage(0);
  };

  // Handle category filter change
  const handleCategoryFilterChange = (event: any) => {
    setFilters({
      ...filters,
      category_id: event.target.value
    });
    setPage(0);
  };

  // Month navigation functions
  const handlePreviousMonth = () => {
    const prevMonth = subMonths(currentMonth, 1);
    setCurrentMonth(prevMonth);
    setFilters({
      ...filters,
      start_date: format(startOfMonth(prevMonth), 'yyyy-MM-dd'),
      end_date: format(endOfMonth(prevMonth), 'yyyy-MM-dd')
    });
    setPage(0);
  };

  const handleNextMonth = () => {
    const nextMonth = addMonths(currentMonth, 1);
    setCurrentMonth(nextMonth);
    setFilters({
      ...filters,
      start_date: format(startOfMonth(nextMonth), 'yyyy-MM-dd'),
      end_date: format(endOfMonth(nextMonth), 'yyyy-MM-dd')
    });
    setPage(0);
  };

  const handleCurrentMonth = () => {
    const now = new Date();
    setCurrentMonth(now);
    setFilters({
      ...filters,
      start_date: format(startOfMonth(now), 'yyyy-MM-dd'),
      end_date: format(endOfMonth(now), 'yyyy-MM-dd')
    });
    setPage(0);
  };

  // Open add transaction dialog
  const handleAddTransaction = () => {
    setCurrentTransaction({
      date: format(new Date(), 'yyyy-MM-dd'),
      amount: 0,
      description: '',
      category_id: undefined,
      transaction_type: 'expense',
      account: '',
      is_recurring: false,
      notes: ''
    });
    setDialogMode('add');
    setOpenDialog(true);
  };

  // Open edit transaction dialog
  const handleEditTransaction = (transaction: Transaction) => {
    setCurrentTransaction({
      ...transaction,
      category_id: transaction.category?.id
    });
    setDialogMode('edit');
    setOpenDialog(true);
  };

  // Handle dialog close
  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  // Handle transaction form input change
  const handleTransactionChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setCurrentTransaction({
      ...currentTransaction,
      [name]: value
    });
  };

  // Handle transaction type change
  const handleTransactionTypeChange = (event: any) => {
    setCurrentTransaction({
      ...currentTransaction,
      transaction_type: event.target.value
    });
  };

  // Handle category change
  const handleCategoryChange = (event: any) => {
    setCurrentTransaction({
      ...currentTransaction,
      category_id: event.target.value
    });
  };

  // Handle date change
  const handleDateChange = (date: any): void => {
    if (date) {
      setCurrentTransaction({
        ...currentTransaction,
        date: format(new Date(date), 'yyyy-MM-dd')
      });
    }
  };

  // Save transaction (create or update)
  const handleSaveTransaction = async () => {
    try {
      // Ensure amount is a number before saving
      const transactionToSave = {
        ...currentTransaction,
        amount: typeof currentTransaction.amount === 'number' 
          ? currentTransaction.amount 
          : parseFloat(currentTransaction.amount as unknown as string) || 0
      };

      if (dialogMode === 'add') {
        await transactionsAPI.createTransaction(transactionToSave);
      } else {
        await transactionsAPI.updateTransaction(currentTransaction.id as number, transactionToSave);
      }
      setOpenDialog(false);
      fetchTransactions();
    } catch (err) {
      console.error('Error saving transaction:', err);
      setError('Failed to save transaction. Please try again.');
      // Keep the dialog open so user can try again
    }
  };

  // Delete transaction
  const handleDeleteTransaction = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await transactionsAPI.deleteTransaction(id);
        fetchTransactions();
      } catch (err) {
        console.error('Error deleting transaction:', err);
        setError('Failed to delete transaction. Please try again.');
      }
    }
  };

  // Open import dialog
  const handleOpenImportDialog = () => {
    setImportFile(null);
    setImportStatus({
      loading: false,
      success: false,
      message: ''
    });
    setOpenImportDialog(true);
  };

  // Close import dialog
  const handleCloseImportDialog = () => {
    setOpenImportDialog(false);
  };

  // Import transactions from CSV
  const handleImportTransactions = async () => {
    if (!importFile) {
      setImportStatus({
        loading: false,
        success: false,
        message: 'Please select a CSV file to import'
      });
      return;
    }

    setImportStatus({
      loading: true,
      success: false,
      message: 'Importing transactions...'
    });

    try {
      const formData = new FormData();
      formData.append('file', importFile);
      
      const response = await transactionsAPI.importTransactions(formData);
      
      setImportStatus({
        loading: false,
        success: true,
        message: `Successfully imported ${response.data.successful_imports} transactions`,
        details: response.data
      });
      
      // Refresh transactions list
      fetchTransactions();
    } catch (err: any) {
      setImportStatus({
        loading: false,
        success: false,
        message: err.response?.data?.error || 'Failed to import transactions'
      });
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Transactions
      </Typography>
      
      {/* Month Navigation */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Month Navigation Controls */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton onClick={handlePreviousMonth} color="primary">
              <ChevronLeftIcon />
            </IconButton>
            
            <Typography variant="h6" sx={{ minWidth: '200px', textAlign: 'center' }}>
              {format(currentMonth, 'MMMM yyyy')}
            </Typography>
            
            <IconButton onClick={handleNextMonth} color="primary">
              <ChevronRightIcon />
            </IconButton>
            
            <Button
              variant="outlined"
              startIcon={<TodayIcon />}
              onClick={handleCurrentMonth}
              size="small"
            >
              Current Month
            </Button>
          </Box>
          
          {/* Month Summary */}
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="body2" color="text.secondary">
              {totalCount} transaction{totalCount !== 1 ? 's' : ''}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total: ${transactions.reduce((sum, t) => 
                sum + (t.transaction_type === 'income' ? t.amount : -t.amount), 0
              ).toFixed(2)}
            </Typography>
          </Box>
        </Box>
      </Paper>
      
      {/* Filters and Actions */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              name="search"
              label="Search"
              value={filters.search}
              onChange={handleFilterChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          
          <Grid item xs={12} sm={3}>
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={filters.category_id}
                label="Category"
                onChange={handleCategoryFilterChange}
              >
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={3}>
            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                value={filters.transaction_type}
                label="Type"
                onChange={handleTypeFilterChange}
              >
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="income">Income</MenuItem>
                <MenuItem value="expense">Expense</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={2}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleAddTransaction}
              >
                Add
              </Button>
              <Button
                variant="outlined"
                startIcon={<UploadFileIcon />}
                onClick={handleOpenImportDialog}
              >
                Import
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>
      
      {/* Transactions Table */}
      <Paper>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Account</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No transactions found
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>{transaction.date}</TableCell>
                    <TableCell>{transaction.description}</TableCell>
                    <TableCell>
                      {transaction.category ? (
                        <Chip
                          label={transaction.category.name}
                          style={{
                            backgroundColor: transaction.category.color || '#e0e0e0',
                            color: '#fff'
                          }}
                          size="small"
                        />
                      ) : (
                        'Uncategorized'
                      )}
                    </TableCell>
                    <TableCell>{transaction.account || '-'}</TableCell>
                    <TableCell align="right" sx={{
                      color: transaction.transaction_type === 'income' ? 'success.main' : 'error.main',
                      fontWeight: 'bold'
                    }}>
                      {transaction.transaction_type === 'income' ? '+' : '-'}
                      {formatAmount(typeof transaction.amount === 'number' ? transaction.amount : 0)}
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => handleEditTransaction(transaction)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteTransaction(transaction.id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </Paper>
      
      {/* Add/Edit Transaction Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {dialogMode === 'add' ? 'Add Transaction' : 'Edit Transaction'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Date"
                type="date"
                name="date"
                value={currentTransaction.date || ''}
                onChange={handleTransactionChange}
                fullWidth
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Amount"
                name="amount"
                type="number"
                value={currentTransaction.amount}
                onChange={handleTransactionChange}
                InputProps={{
                  startAdornment: <InputAdornment position="start">{currencySymbol}</InputAdornment>,
                }}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={currentTransaction.description}
                onChange={handleTransactionChange}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Type</InputLabel>
                <Select
                  value={currentTransaction.transaction_type}
                  label="Type"
                  onChange={handleTransactionTypeChange}
                >
                  <MenuItem value="income">Income</MenuItem>
                  <MenuItem value="expense">Expense</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={currentTransaction.category_id || ''}
                  label="Category"
                  onChange={handleCategoryChange}
                >
                  <MenuItem value="">Uncategorized</MenuItem>
                  {categories
                    .filter(cat => 
                      (currentTransaction.transaction_type === 'income' && cat.is_income) || 
                      (currentTransaction.transaction_type === 'expense' && !cat.is_income)
                    )
                    .map((category) => (
                      <MenuItem key={category.id} value={category.id}>
                        {category.name}
                      </MenuItem>
                    ))
                  }
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Account"
                name="account"
                value={currentTransaction.account || ''}
                onChange={handleTransactionChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Notes"
                name="notes"
                multiline
                rows={2}
                value={currentTransaction.notes || ''}
                onChange={handleTransactionChange}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveTransaction} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Import Transactions Dialog */}
      <Dialog open={openImportDialog} onClose={handleCloseImportDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Import Transactions</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary" paragraph>
            Upload a CSV file with your transactions. The file should have columns for date, amount, description, and optionally category and account.
          </Typography>
          
          <Box sx={{ mt: 2, mb: 3 }}>
            <Paper
              {...getRootProps()}
              sx={{
                p: 3,
                border: '2px dashed #ccc',
                borderRadius: 2,
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: '#fafafa',
                '&:hover': {
                  borderColor: 'primary.main',
                  backgroundColor: 'rgba(25, 118, 210, 0.04)'
                }
              }}
            >
              <input {...getInputProps()} />
              <UploadFileIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
              <Typography variant="body1" gutterBottom>
                Drag and drop a CSV file here, or click to select a file
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Only CSV files are accepted
              </Typography>
            </Paper>
          </Box>
          
          {importFile && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Selected file: {importFile.name}
            </Alert>
          )}
          
          {importStatus.message && (
            <Alert 
              severity={importStatus.success ? 'success' : 'error'} 
              sx={{ mb: 2 }}
            >
              {importStatus.message}
            </Alert>
          )}
          
          {importStatus.details && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2">
                Total rows: {importStatus.details.total_rows}
              </Typography>
              <Typography variant="body2">
                Successfully imported: {importStatus.details.successful_imports}
              </Typography>
              <Typography variant="body2">
                Failed imports: {importStatus.details.failed_imports}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseImportDialog}>Close</Button>
          <Button 
            onClick={handleImportTransactions} 
            variant="contained"
            disabled={!importFile || importStatus.loading}
          >
            {importStatus.loading ? <CircularProgress size={24} /> : 'Import'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TransactionList;
