import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Alert,
  Divider,
  CircularProgress
} from '@mui/material';
import {
  Save as SaveIcon,
  AttachMoney as MoneyIcon,
  Person as PersonIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { settingsAPI } from '../../services/api';
import { useCurrency } from '../../contexts/CurrencyContext';
import { CURRENCIES } from '../../utils/currency';

interface UserProfile {
  user: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  profile: {
    currency: string;
    monthly_income: number | null;
    risk_tolerance: string | null;
    financial_literacy: string | null;
  };
}

const Settings = () => {
  const { currency, updateCurrency, formatAmount, refreshCurrency } = useCurrency();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form data
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    currency: 'USD',
    monthly_income: '',
    risk_tolerance: '',
    financial_literacy: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setFormData({
        first_name: profile.user.first_name || '',
        last_name: profile.user.last_name || '',
        email: profile.user.email || '',
        currency: profile.profile.currency || 'USD',
        monthly_income: profile.profile.monthly_income?.toString() || '',
        risk_tolerance: profile.profile.risk_tolerance || '',
        financial_literacy: profile.profile.financial_literacy || ''
      });
    }
  }, [profile]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await settingsAPI.getProfile();
      setProfile(response.data);
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      setError(error.response?.data?.error || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const updateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        currency: formData.currency,
        monthly_income: formData.monthly_income ? parseFloat(formData.monthly_income) : null,
        risk_tolerance: formData.risk_tolerance || null,
        financial_literacy: formData.financial_literacy || null
      };

      await settingsAPI.updateProfile(updateData);
      
      // Update currency context if changed
      if (formData.currency !== currency) {
        await updateCurrency(formData.currency);
      }

      // Refresh currency context to ensure it's up to date
      await refreshCurrency();

      setSuccess('Settings updated successfully!');
      fetchProfile(); // Refresh data
    } catch (error: any) {
      console.error('Error updating profile:', error);
      setError(error.response?.data?.error || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string) => (event: any) => {
    setFormData({
      ...formData,
      [field]: event.target.value
    });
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
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Personal Information */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <PersonIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Personal Information</Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="First Name"
                    value={formData.first_name}
                    onChange={handleInputChange('first_name')}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Last Name"
                    value={formData.last_name}
                    onChange={handleInputChange('last_name')}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange('email')}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Financial Settings */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <MoneyIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Financial Settings</Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Currency</InputLabel>
                    <Select
                      value={formData.currency}
                      onChange={handleInputChange('currency')}
                      label="Currency"
                    >
                      {CURRENCIES.map((curr) => (
                        <MenuItem key={curr.code} value={curr.code}>
                          <Box display="flex" alignItems="center">
                            <Typography sx={{ mr: 1, fontWeight: 'bold' }}>
                              {curr.symbol}
                            </Typography>
                            <Typography>
                              {curr.name} ({curr.code})
                            </Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Monthly Income"
                    type="number"
                    value={formData.monthly_income}
                    onChange={handleInputChange('monthly_income')}
                    inputProps={{ min: 0, step: 0.01 }}
                    helperText="Optional: Used for budgeting insights"
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Financial Profile */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <SettingsIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Financial Profile</Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Risk Tolerance</InputLabel>
                    <Select
                      value={formData.risk_tolerance}
                      onChange={handleInputChange('risk_tolerance')}
                      label="Risk Tolerance"
                    >
                      <MenuItem value="">
                        <em>Not specified</em>
                      </MenuItem>
                      <MenuItem value="conservative">Conservative</MenuItem>
                      <MenuItem value="moderate">Moderate</MenuItem>
                      <MenuItem value="aggressive">Aggressive</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Financial Literacy</InputLabel>
                    <Select
                      value={formData.financial_literacy}
                      onChange={handleInputChange('financial_literacy')}
                      label="Financial Literacy"
                    >
                      <MenuItem value="">
                        <em>Not specified</em>
                      </MenuItem>
                      <MenuItem value="beginner">Beginner</MenuItem>
                      <MenuItem value="intermediate">Intermediate</MenuItem>
                      <MenuItem value="advanced">Advanced</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Preview Section */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Preview
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Here's how currency amounts will be displayed:
            </Typography>
            <Box mt={2}>
              <Typography variant="body1">
                <strong>Sample amounts:</strong>
              </Typography>
              <Typography variant="body2">
                • Small: {formatAmount(25.99)}
              </Typography>
              <Typography variant="body2">
                • Medium: {formatAmount(1500.50)}
              </Typography>
              <Typography variant="body2">
                • Large: {formatAmount(125000)}
              </Typography>
              {formData.currency === 'INR' && (
                <Typography variant="body2">
                  • Very Large: {formatAmount(10000000)} (1 Crore)
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Save Button */}
      <Box mt={3} display="flex" justifyContent="flex-end">
        <Button
          variant="contained"
          size="large"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </Box>
    </Box>
  );
};

export default Settings; 