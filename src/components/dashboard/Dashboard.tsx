import { useState, useEffect } from 'react';
import { 
  Card, 
  CardContent, 
  Typography, 
  Grid, 
  Paper, 
  Box, 
  Divider,
  List,
  ListItem,
  ListItemText,
  Chip,
  Avatar,
  Button,
  CircularProgress,
  Alert,
  Skeleton
} from '@mui/material';
import { 
  PieChart, 
  Pie, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import InfoIcon from '@mui/icons-material/Info';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ChatIcon from '@mui/icons-material/Chat';
import { dashboardAPI, transactionsAPI } from '../../services/api';
import { useCurrency } from '../../contexts/CurrencyContext';

// Color palette for charts
const CHART_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#8dd1e1'];

interface DashboardData {
  summary: {
    current_balance: number;
    monthly_income: number;
    monthly_expenses: number;
    savings_amount: number;
    savings_rate: number;
    total_transactions: number;
  };
  spending_by_category: Array<{
    category: string;
    amount: number;
    percentage: number;
  }>;
  monthly_trend: Array<{
    month: string;
    income: number;
    expenses: number;
    savings: number;
  }>;
  insights: Array<{
    type: 'info' | 'warning' | 'positive';
    title: string;
    description: string;
  }>;
}

interface Transaction {
  id: number;
  date: string;
  description: string;
  amount: number;
  transaction_type: 'income' | 'expense';
  category: {
    name: string;
  };
}

const Dashboard = () => {
  const { formatAmount, currency, currencySymbol } = useCurrency();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Debug logging for currency
  useEffect(() => {
    console.log('Dashboard Currency Debug:', {
      currency,
      currencySymbol,
      formatAmountTest: formatAmount(1000)
    });
  }, [currency, currencySymbol, formatAmount]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all dashboard data in parallel
      const [summaryRes, spendingRes, trendRes, insightsRes, transactionsRes] = await Promise.all([
        dashboardAPI.getSummary(),
        dashboardAPI.getSpendingByCategory(),
        dashboardAPI.getMonthlyTrend(),
        dashboardAPI.getInsights(),
        transactionsAPI.getTransactions({ limit: 5 })
      ]);

      // Extract and map the summary data to the expected format
      const summaryData = summaryRes.data.summary;
      const monthlyIncome = summaryData.current_month?.income || 0;
      const monthlyExpenses = summaryData.current_month?.expenses || 0;
      const savingsAmount = summaryData.current_month?.savings || 0;
      const currentBalance = summaryData.balance || 0;
      
      // Calculate savings rate
      const savingsRate = monthlyIncome > 0 ? (savingsAmount / monthlyIncome) * 100 : 0;
      
      setDashboardData({
        summary: {
          current_balance: currentBalance,
          monthly_income: monthlyIncome,
          monthly_expenses: monthlyExpenses,
          savings_amount: savingsAmount,
          savings_rate: savingsRate,
          total_transactions: summaryData.recent_transactions?.length || 0
        },
        spending_by_category: spendingRes.data.spending_by_category || [],
        monthly_trend: trendRes.data.monthly_trend || [],
        insights: insightsRes.data.insights || []
      });

      setRecentTransactions(transactionsRes.data.transactions || []);
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      setError(error.response?.data?.error || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatSpendingDataForChart = (categories: any[]) => {
    return categories.map((cat, index) => ({
      name: cat.name,
      value: Math.abs(cat.amount),
      color: CHART_COLORS[index % CHART_COLORS.length]
    }));
  };

  const calculateTrendChange = (current: number, previous: number) => {
    if (previous === 0) return { percentage: 0, direction: 'neutral' };
    const change = ((current - previous) / previous) * 100;
    return {
      percentage: Math.abs(change),
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'
    };
  };

  if (loading) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>
          Financial Dashboard
        </Typography>
        
        {/* Loading Summary Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {[1, 2, 3, 4].map((i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Card>
                <CardContent>
                  <Skeleton variant="text" width="60%" />
                  <Skeleton variant="text" width="80%" height={40} />
                  <Skeleton variant="text" width="40%" />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Loading Charts */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 2 }}>
              <Skeleton variant="text" width="30%" height={30} />
              <Skeleton variant="rectangular" width="100%" height={300} />
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 2 }}>
              <Skeleton variant="text" width="30%" height={30} />
              <Skeleton variant="circular" width={200} height={200} sx={{ mx: 'auto' }} />
            </Paper>
          </Grid>
        </Grid>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>
          Financial Dashboard
        </Typography>
        <Alert severity="error" action={
          <Button color="inherit" size="small" onClick={fetchDashboardData}>
            Retry
          </Button>
        }>
          {error}
        </Alert>
      </Box>
    );
  }

  if (!dashboardData) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>
          Financial Dashboard
        </Typography>
        <Alert severity="info">
          No dashboard data available. Start by adding some transactions!
        </Alert>
      </Box>
    );
  }

  const { summary, spending_by_category, monthly_trend, insights } = dashboardData;
  const chartData = formatSpendingDataForChart(spending_by_category);

  // Calculate trends for summary cards
  const previousMonth = monthly_trend.length > 1 ? monthly_trend[monthly_trend.length - 2] : null;
  const currentMonth = monthly_trend.length > 0 ? monthly_trend[monthly_trend.length - 1] : null;

  const incomeChange = previousMonth && currentMonth ? 
    calculateTrendChange(currentMonth.income, previousMonth.income) : null;
  const expenseChange = previousMonth && currentMonth ? 
    calculateTrendChange(currentMonth.expenses, previousMonth.expenses) : null;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Financial Dashboard
      </Typography>
      
      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Monthly Income
              </Typography>
              <Typography variant="h5" component="div">
                {formatAmount(summary.monthly_income)}
              </Typography>
              {incomeChange && (
                <Typography color="textSecondary" sx={{ fontSize: 14 }}>
                  {incomeChange.direction === 'up' ? (
                    <TrendingUpIcon fontSize="small" color="success" />
                  ) : incomeChange.direction === 'down' ? (
                    <TrendingDownIcon fontSize="small" color="error" />
                  ) : null}
                  {incomeChange.percentage.toFixed(1)}% from last month
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Monthly Expenses
              </Typography>
              <Typography variant="h5" component="div">
                {formatAmount(summary.monthly_expenses)}
              </Typography>
              {expenseChange && (
                <Typography color="textSecondary" sx={{ fontSize: 14 }}>
                  {expenseChange.direction === 'up' ? (
                    <TrendingUpIcon fontSize="small" color="error" />
                  ) : expenseChange.direction === 'down' ? (
                    <TrendingDownIcon fontSize="small" color="success" />
                  ) : null}
                  {expenseChange.percentage.toFixed(1)}% from last month
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Savings
              </Typography>
              <Typography variant="h5" component="div">
                {formatAmount(summary.savings_amount)}
              </Typography>
              <Typography color="textSecondary" sx={{ fontSize: 14 }}>
                {summary.savings_rate.toFixed(1)}% of income
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Current Balance
              </Typography>
              <Typography variant="h5" component="div">
                {formatAmount(summary.current_balance)}
              </Typography>
              <Typography color="textSecondary" sx={{ fontSize: 14 }}>
                {summary.total_transactions} transactions this month
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Charts */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Financial Trend ({monthly_trend.length} Months)
            </Typography>
            {monthly_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={monthly_trend}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => formatAmount(value)} />
                  <Legend />
                  <Line type="monotone" dataKey="income" stroke="#8884d8" activeDot={{ r: 8 }} name="Income" />
                  <Line type="monotone" dataKey="expenses" stroke="#ff7300" name="Expenses" />
                  <Line type="monotone" dataKey="savings" stroke="#82ca9d" name="Savings" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="textSecondary">
                  Not enough data to show trend. Add more transactions!
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Spending by Category
            </Typography>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => formatAmount(value)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="textSecondary">
                  No spending data available
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
      
      {/* Recent Transactions and Insights */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Recent Transactions
              </Typography>
              <Button variant="text" size="small" href="/transactions">
                View All
              </Button>
            </Box>
            <Divider />
            {recentTransactions.length > 0 ? (
              <List>
                {recentTransactions.map((transaction) => (
                  <ListItem key={transaction.id} divider>
                    <ListItemText
                      primary={transaction.description}
                      secondary={`${transaction.date} • ${transaction.category.name}`}
                    />
                    <Typography 
                      variant="body2" 
                      color={transaction.transaction_type === 'income' ? 'success.main' : 'error.main'}
                    >
                      {transaction.transaction_type === 'income' ? '+' : '-'}
                      {formatAmount(Math.abs(transaction.amount))}
                    </Typography>
                  </ListItem>
                ))}
              </List>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="textSecondary">
                  No recent transactions
                </Typography>
                <Button variant="outlined" size="small" href="/transactions" sx={{ mt: 1 }}>
                  Add Transaction
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              AI Financial Insights
            </Typography>
            <Divider />
            {insights.length > 0 ? (
              <List>
                {insights.map((insight, index) => (
                  <ListItem key={index} alignItems="flex-start">
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          {insight.type === 'positive' && <CheckCircleIcon color="success" sx={{ mr: 1 }} />}
                          {insight.type === 'warning' && <WarningIcon color="warning" sx={{ mr: 1 }} />}
                          {insight.type === 'info' && <InfoIcon color="info" sx={{ mr: 1 }} />}
                          <Typography variant="subtitle1">{insight.title}</Typography>
                        </Box>
                      }
                      secondary={insight.description}
                    />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Box sx={{ textAlign: 'center', py: 2 }}>
                <Typography color="textSecondary" gutterBottom>
                  No insights available yet
                </Typography>
              </Box>
            )}
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
              <Button variant="outlined" startIcon={<ChatIcon />} href="/ai-coach">
                Ask AI Coach
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
