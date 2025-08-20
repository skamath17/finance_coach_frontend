import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Grid, 
  Paper, 
  Card, 
  CardContent, 
  CircularProgress, 
  Alert, 
  Chip,
  List,
  ListItem,
  ListItemText,
  LinearProgress,
  Divider,
  Tab,
  Tabs,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Assessment,
  PieChart as PieChartIcon,
  Timeline,
  Warning,
  CheckCircle,
  Info
} from '@mui/icons-material';
import { analyticsAPI } from '@/services/api';
import { useCurrency } from '@/contexts/CurrencyContext';
import { format, startOfMonth, endOfMonth } from 'date-fns';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analytics-tabpanel-${index}`}
      aria-labelledby={`analytics-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const Analytics = () => {
  const { formatAmount, currencySymbol } = useCurrency();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Data states
  const [monthlyTrends, setMonthlyTrends] = useState<any[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<any>({});
  const [spendingPatterns, setSpendingPatterns] = useState<any>({});
  const [budgetPerformance, setBudgetPerformance] = useState<any>({});
  const [financialHealth, setFinancialHealth] = useState<any>({});
  const [expenseInsights, setExpenseInsights] = useState<any>({});

  // Date range for category breakdown
  const [dateRange, setDateRange] = useState({
    start_date: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end_date: format(endOfMonth(new Date()), 'yyyy-MM-dd')
  });

  useEffect(() => {
    loadAnalyticsData();
  }, []);

  const loadAnalyticsData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [trends, categories, patterns, budgets, health, insights] = await Promise.all([
        analyticsAPI.getMonthlyTrends(),
        analyticsAPI.getCategoryBreakdown(dateRange),
        analyticsAPI.getSpendingPatterns(),
        analyticsAPI.getBudgetPerformance(),
        analyticsAPI.getFinancialHealth(),
        analyticsAPI.getExpenseInsights()
      ]);

      setMonthlyTrends(trends.data.trends);
      setCategoryBreakdown(categories.data);
      setSpendingPatterns(patterns.data);
      setBudgetPerformance(budgets.data);
      setFinancialHealth(health.data);
      setExpenseInsights(insights.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleDateRangeChange = () => {
    analyticsAPI.getCategoryBreakdown(dateRange).then(response => {
      setCategoryBreakdown(response.data);
    }).catch(err => {
      console.error('Error updating category breakdown:', err);
    });
  };

  // Chart colors
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658'];

  const renderFinancialHealthScore = () => {
    const score = financialHealth.overall_score || 0;
    const getScoreColor = (score: number) => {
      if (score >= 80) return '#4CAF50'; // Green
      if (score >= 60) return '#FF9800'; // Orange
      return '#F44336'; // Red
    };

    const getScoreLabel = (score: number) => {
      if (score >= 80) return 'Excellent';
      if (score >= 60) return 'Good';
      if (score >= 40) return 'Fair';
      return 'Needs Improvement';
    };

    return (
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Financial Health Score
          </Typography>
          <Box sx={{ position: 'relative', display: 'inline-flex', mb: 2 }}>
            <CircularProgress
              variant="determinate"
              value={score}
              size={120}
              thickness={8}
              sx={{ color: getScoreColor(score) }}
            />
            <Box
              sx={{
                top: 0,
                left: 0,
                bottom: 0,
                right: 0,
                position: 'absolute',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column'
              }}
            >
              <Typography variant="h4" component="div" sx={{ color: getScoreColor(score) }}>
                {Math.round(score)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {getScoreLabel(score)}
              </Typography>
            </Box>
          </Box>
          
          {financialHealth.recommendations && financialHealth.recommendations.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Recommendations:
              </Typography>
              <List dense>
                {financialHealth.recommendations.map((rec: string, index: number) => (
                  <ListItem key={index} sx={{ pl: 0 }}>
                    <ListItemText
                      primary={rec}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderMonthlyTrends = () => (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Monthly Financial Trends
        </Typography>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={monthlyTrends}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(value) => formatAmount(value)} />
            <Tooltip 
              formatter={(value: any) => [formatAmount(value), '']}
              labelFormatter={(label) => `Month: ${label}`}
            />
            <Line type="monotone" dataKey="income" stroke="#4CAF50" strokeWidth={3} name="Income" />
            <Line type="monotone" dataKey="expenses" stroke="#F44336" strokeWidth={3} name="Expenses" />
            <Line type="monotone" dataKey="savings" stroke="#2196F3" strokeWidth={3} name="Savings" />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );

  const renderCategoryBreakdown = () => (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            Category Breakdown
          </Typography>
          <Button variant="outlined" size="small" onClick={handleDateRangeChange}>
            Refresh
          </Button>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            type="date"
            label="Start Date"
            value={dateRange.start_date}
            onChange={(e) => setDateRange({...dateRange, start_date: e.target.value})}
            InputLabelProps={{ shrink: true }}
            size="small"
          />
          <TextField
            type="date"
            label="End Date"
            value={dateRange.end_date}
            onChange={(e) => setDateRange({...dateRange, end_date: e.target.value})}
            InputLabelProps={{ shrink: true }}
            size="small"
          />
        </Box>

        {categoryBreakdown.categories && categoryBreakdown.categories.length > 0 ? (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryBreakdown.categories}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }) => `${name}: ${percentage}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="amount"
                  >
                    {categoryBreakdown.categories.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [formatAmount(value), 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <List>
                {categoryBreakdown.categories.slice(0, 8).map((category: any, index: number) => (
                  <ListItem key={index}>
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        backgroundColor: category.color || COLORS[index % COLORS.length],
                        mr: 2,
                        borderRadius: '50%'
                      }}
                    />
                    <ListItemText
                      primary={category.name}
                      secondary={`${formatAmount(category.amount)} (${category.percentage}%)`}
                    />
                  </ListItem>
                ))}
              </List>
            </Grid>
          </Grid>
        ) : (
          <Typography variant="body2" color="text.secondary">
            No category data available for the selected period.
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  const renderSpendingPatterns = () => (
    <Grid container spacing={3}>
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Spending by Day of Week
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={spendingPatterns.day_of_week_patterns || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis tickFormatter={(value) => formatAmount(value)} />
                <Tooltip formatter={(value: any) => [formatAmount(value), 'Total Spending']} />
                <Bar dataKey="total_spending" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </Grid>
      
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Spending by Time of Month
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={spendingPatterns.time_of_month_patterns || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis tickFormatter={(value) => formatAmount(value)} />
                <Tooltip formatter={(value: any) => [formatAmount(value), 'Total Spending']} />
                <Bar dataKey="total_spending" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderBudgetPerformance = () => (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Budget Performance
        </Typography>
        
        {budgetPerformance.summary && (
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={3}>
              <Chip 
                icon={<CheckCircle />} 
                label={`${budgetPerformance.summary.on_track_count} On Track`} 
                color="success" 
              />
            </Grid>
            <Grid item xs={3}>
              <Chip 
                icon={<Warning />} 
                label={`${budgetPerformance.summary.at_risk_count} At Risk`} 
                color="warning" 
              />
            </Grid>
            <Grid item xs={3}>
              <Chip 
                icon={<TrendingDown />} 
                label={`${budgetPerformance.summary.over_budget_count} Over Budget`} 
                color="error" 
              />
            </Grid>
            <Grid item xs={3}>
              <Chip 
                icon={<Assessment />} 
                label={`${budgetPerformance.summary.total_budgets} Total`} 
                variant="outlined" 
              />
            </Grid>
          </Grid>
        )}

        {budgetPerformance.budgets && budgetPerformance.budgets.length > 0 ? (
          <List>
            {budgetPerformance.budgets.slice(0, 10).map((budget: any, index: number) => (
              <ListItem key={index} divider>
                <ListItemText
                  primary={budget.category}
                  secondary={
                    <Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">
                          {formatAmount(budget.spent_amount)} / {formatAmount(budget.budget_amount)}
                        </Typography>
                        <Typography 
                          variant="body2" 
                          color={budget.is_over_budget ? 'error' : 'primary'}
                        >
                          {budget.percentage_used}%
                        </Typography>
                      </Box>
                      <LinearProgress 
                        variant="determinate" 
                        value={Math.min(budget.percentage_used, 100)}
                        color={budget.is_over_budget ? 'error' : budget.percentage_used > 80 ? 'warning' : 'primary'}
                      />
                      {budget.projected_overage > 0 && (
                        <Typography variant="caption" color="error">
                          Projected overage: {formatAmount(budget.projected_overage)}
                        </Typography>
                      )}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography variant="body2" color="text.secondary">
            No budget data available.
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  const renderExpenseInsights = () => (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Expense Insights
        </Typography>
        
        {expenseInsights.insights && expenseInsights.insights.length > 0 ? (
          <List>
            {expenseInsights.insights.map((insight: any, index: number) => (
              <ListItem key={index} alignItems="flex-start">
                <Box sx={{ mr: 2, mt: 0.5 }}>
                  {insight.type === 'large_expense' && <TrendingUp color="primary" />}
                  {insight.type === 'spending_increase' && <Warning color="warning" />}
                  {insight.type === 'budget_exceeded' && <TrendingDown color="error" />}
                </Box>
                <ListItemText
                  primary={insight.title}
                  secondary={insight.description}
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography variant="body2" color="text.secondary">
            No insights available at the moment.
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Assessment />
        Analytics
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label="Overview" />
          <Tab label="Trends" />
          <Tab label="Categories" />
          <Tab label="Patterns" />
          <Tab label="Budgets" />
          <Tab label="Insights" />
        </Tabs>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            {renderFinancialHealthScore()}
          </Grid>
          <Grid item xs={12} md={6}>
            {renderExpenseInsights()}
          </Grid>
        </Grid>
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        {renderMonthlyTrends()}
      </TabPanel>

      <TabPanel value={tabValue} index={2}>
        {renderCategoryBreakdown()}
      </TabPanel>

      <TabPanel value={tabValue} index={3}>
        {renderSpendingPatterns()}
      </TabPanel>

      <TabPanel value={tabValue} index={4}>
        {renderBudgetPerformance()}
      </TabPanel>

      <TabPanel value={tabValue} index={5}>
        {renderExpenseInsights()}
      </TabPanel>
    </Box>
  );
};

export default Analytics; 