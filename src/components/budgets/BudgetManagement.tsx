import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  LinearProgress,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Warning as WarningIcon,
  TrendingUp as TrendingUpIcon,
  AccountBalance as AccountBalanceIcon,
  Assessment as AssessmentIcon
} from '@mui/icons-material';
import { budgetAPI } from '../../services/api';
import { useCurrency } from '../../contexts/CurrencyContext';

interface Budget {
  id: number;
  category_id: number;
  category: {
    id: number;
    name: string;
    icon: string;
    color: string;
  };
  amount: number;
  period: string;
  start_date: string;
  end_date: string;
  spent_amount: number;
  remaining_amount: number;
  percentage_used: number;
  is_over_budget: boolean;
}

interface BudgetSummary {
  total_budgets: number;
  total_budget_amount: number;
  total_spent: number;
  total_remaining: number;
  overall_percentage: number;
  over_budget_count: number;
  budgets_with_alerts: Array<{
    budget_id: number;
    category_name: string;
    type: string;
    message: string;
    percentage: number;
  }>;
}

interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
}

const BudgetManagement = () => {
  const { formatAmount } = useCurrency();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [availableCategories, setAvailableCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    category_id: '',
    amount: '',
    period: 'monthly'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [budgetsResponse, summaryResponse, categoriesResponse] = await Promise.all([
        budgetAPI.getBudgets({ include_spending: true, period: 'current' }),
        budgetAPI.getBudgetSummary(),
        budgetAPI.getAvailableCategories()
      ]);
      
      setBudgets(budgetsResponse.data.budgets);
      setSummary(summaryResponse.data.summary);
      setAvailableCategories(categoriesResponse.data.categories);
    } catch (error: any) {
      console.error('Error fetching budget data:', error);
      setError(error.response?.data?.error || 'Failed to load budget data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBudget = async () => {
    try {
      if (!formData.category_id || !formData.amount) {
        setError('Please fill in all required fields');
        return;
      }

      await budgetAPI.createBudget({
        category_id: parseInt(formData.category_id),
        amount: parseFloat(formData.amount),
        period: formData.period
      });

      setCreateDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error('Error creating budget:', error);
      setError(error.response?.data?.error || 'Failed to create budget');
    }
  };

  const handleEditBudget = async () => {
    try {
      if (!editingBudget || !formData.amount) {
        setError('Please fill in all required fields');
        return;
      }

      await budgetAPI.updateBudget(editingBudget.id, {
        amount: parseFloat(formData.amount),
        period: formData.period
      });

      setEditDialogOpen(false);
      setEditingBudget(null);
      resetForm();
      fetchData();
    } catch (error: any) {
      console.error('Error updating budget:', error);
      setError(error.response?.data?.error || 'Failed to update budget');
    }
  };

  const handleDeleteBudget = async (budgetId: number) => {
    if (!window.confirm('Are you sure you want to delete this budget?')) {
      return;
    }

    try {
      await budgetAPI.deleteBudget(budgetId);
      fetchData();
    } catch (error: any) {
      console.error('Error deleting budget:', error);
      setError(error.response?.data?.error || 'Failed to delete budget');
    }
  };

  const openEditDialog = (budget: Budget) => {
    setEditingBudget(budget);
    setFormData({
      category_id: budget.category_id.toString(),
      amount: budget.amount.toString(),
      period: budget.period
    });
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      category_id: '',
      amount: '',
      period: 'monthly'
    });
  };

  const getProgressColor = (percentage: number, isOverBudget: boolean) => {
    if (isOverBudget) return 'error';
    if (percentage >= 80) return 'warning';
    return 'primary';
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'over_budget':
        return <WarningIcon color="error" />;
      case 'warning':
        return <WarningIcon color="warning" />;
      default:
        return <WarningIcon />;
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" gutterBottom>
          Budget Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCreateDialogOpen(true)}
          disabled={availableCategories.length === 0}
        >
          Create Budget
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Budget Summary */}
      {summary && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Budget Overview
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={1}>
                    <AccountBalanceIcon color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">{formatAmount(summary.total_budget_amount)}</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Total Budget
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={1}>
                    <TrendingUpIcon color="secondary" sx={{ mr: 1 }} />
                    <Typography variant="h6">{formatAmount(summary.total_spent)}</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Total Spent
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={1}>
                    <AssessmentIcon color="success" sx={{ mr: 1 }} />
                    <Typography variant="h6">{formatAmount(summary.total_remaining)}</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Remaining
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="h6" mb={1}>
                    {summary.overall_percentage.toFixed(1)}%
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(summary.overall_percentage, 100)}
                    color={summary.overall_percentage > 100 ? 'error' : summary.overall_percentage > 80 ? 'warning' : 'primary'}
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    Overall Usage
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Budget Alerts */}
          {summary.budgets_with_alerts.length > 0 && (
            <Box mt={3}>
              <Typography variant="h6" gutterBottom>
                Budget Alerts
              </Typography>
              {summary.budgets_with_alerts.map((alert, index) => (
                <Alert
                  key={index}
                  severity={alert.type === 'over_budget' ? 'error' : 'warning'}
                  icon={getAlertIcon(alert.type)}
                  sx={{ mb: 1 }}
                >
                  <strong>{alert.category_name}:</strong> {alert.message}
                </Alert>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {/* Budget List */}
      <Paper sx={{ mb: 3 }}>
        <Box p={2}>
          <Typography variant="h6" gutterBottom>
            Your Budgets
          </Typography>
        </Box>
        <Divider />
        
        {budgets.length === 0 ? (
          <Box p={3} textAlign="center">
            <Typography variant="body1" color="text.secondary">
              You haven't set up any budgets yet. Create your first budget to start tracking your spending!
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Category</TableCell>
                  <TableCell align="right">Budget</TableCell>
                  <TableCell align="right">Spent</TableCell>
                  <TableCell align="right">Remaining</TableCell>
                  <TableCell align="center">Progress</TableCell>
                  <TableCell align="center">Period</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {budgets.map((budget) => (
                  <TableRow key={budget.id}>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        <Box
                          sx={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            backgroundColor: budget.category.color,
                            mr: 1
                          }}
                        />
                        {budget.category.name}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      {formatAmount(budget.amount)}
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        color={budget.is_over_budget ? 'error' : 'inherit'}
                        fontWeight={budget.is_over_budget ? 'bold' : 'normal'}
                      >
                        {formatAmount(budget.spent_amount)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        color={budget.remaining_amount < 0 ? 'error' : 'success.main'}
                        fontWeight={budget.remaining_amount < 0 ? 'bold' : 'normal'}
                      >
                        {formatAmount(budget.remaining_amount)}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ minWidth: 120 }}>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(budget.percentage_used, 100)}
                          color={getProgressColor(budget.percentage_used, budget.is_over_budget)}
                          sx={{ mb: 0.5 }}
                        />
                        <Typography variant="body2">
                          {budget.percentage_used.toFixed(1)}%
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={budget.period}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        onClick={() => openEditDialog(budget)}
                        size="small"
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        onClick={() => handleDeleteBudget(budget.id)}
                        size="small"
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Create Budget Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Budget</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  label="Category"
                >
                  {availableCategories.map((category) => (
                    <MenuItem key={category.id} value={category.id}>
                      <Box display="flex" alignItems="center">
                        <Box
                          sx={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            backgroundColor: category.color,
                            mr: 1
                          }}
                        />
                        {category.name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Budget Amount"
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                inputProps={{ min: 0, step: 0.01 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Period</InputLabel>
                <Select
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                  label="Period"
                >
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                  <MenuItem value="yearly">Yearly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateBudget} variant="contained">
            Create Budget
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Budget Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Budget</DialogTitle>
        <DialogContent>
          {editingBudget && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" p={2} bgcolor="grey.100" borderRadius={1}>
                  <Box
                    sx={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      backgroundColor: editingBudget.category.color,
                      mr: 1
                    }}
                  />
                  <Typography variant="h6">{editingBudget.category.name}</Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Budget Amount"
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  inputProps={{ min: 0, step: 0.01 }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Period</InputLabel>
                  <Select
                    value={formData.period}
                    onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                    label="Period"
                  >
                    <MenuItem value="weekly">Weekly</MenuItem>
                    <MenuItem value="monthly">Monthly</MenuItem>
                    <MenuItem value="yearly">Yearly</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleEditBudget} variant="contained">
            Update Budget
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BudgetManagement; 