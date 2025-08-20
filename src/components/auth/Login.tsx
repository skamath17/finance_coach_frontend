import { useState, useEffect } from 'react';
import { 
  Box, 
  TextField, 
  Button, 
  Typography, 
  Paper, 
  Grid, 
  Avatar,
  CircularProgress,
  Alert,
  Collapse,
  IconButton,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/router';
import Link from 'next/link';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState<{email?: string; password?: string}>({});
  const [showAlert, setShowAlert] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const { login, testLogin, loading, error: authError } = useAuth();
  const router = useRouter();

  // Reset error state when inputs change
  useEffect(() => {
    if (showAlert) {
      setShowAlert(false);
    }
    if (localError) {
      setLocalError(null);
    }
  }, [email, password]);

  // Show alert when auth error occurs
  useEffect(() => {
    if (authError) {
      setLocalError(authError);
      setShowAlert(true);
    }
  }, [authError]);

  const validateForm = () => {
    const errors: {email?: string; password?: string} = {};
    let isValid = true;

    if (!email) {
      errors.email = 'Email is required';
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Email is invalid';
      isValid = false;
    }

    if (!password) {
      errors.password = 'Password is required';
      isValid = false;
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous errors
    setShowAlert(false);
    setLocalError(null);
    
    if (validateForm()) {
      try {
        // First try normal login
        console.log("Attempting normal login");
        const loginSuccess = await login(email, password);
        
        if (!loginSuccess) {
          console.log("Normal login failed, trying test login");
          // If normal login fails, try the test login endpoint
          const testLoginSuccess = await testLogin(email, password);
          
          if (!testLoginSuccess) {
            // Show the error alert if both login methods failed
            setShowAlert(true);
          }
        }
      } catch (err) {
        // Error should be handled by the useAuth hook and set in authError
        console.error('Login submission error:', err);
        setShowAlert(true);
      }
    }
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
  };

  // Display either the local form error or the auth error from context
  const displayError = localError || authError;

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 'calc(100vh - 64px)', // Account for app bar
        backgroundColor: 'background.default',
        p: 2,
      }}
    >
      <Paper elevation={3} sx={{ p: 4, maxWidth: 400, width: '100%' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Avatar sx={{ m: 1, bgcolor: 'primary.main' }}>
            <LockOutlinedIcon />
          </Avatar>
          <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
            Sign in
          </Typography>
          
          <Collapse in={showAlert && !!displayError}>
            <Alert 
              severity="error" 
              sx={{ mt: 2, mb: 2, width: '100%' }}
              action={
                <IconButton
                  aria-label="close"
                  color="inherit"
                  size="small"
                  onClick={handleCloseAlert}
                >
                  <CloseIcon fontSize="inherit" />
                </IconButton>
              }
            >
              {displayError === 'Invalid email or password' 
                ? 'The email or password you entered is incorrect' 
                : displayError || 'An error occurred during sign in'}
            </Alert>
          </Collapse>
          
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email Address"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!formErrors.email}
              helperText={formErrors.email}
              disabled={loading}
              InputProps={{
                spellCheck: false,
              }}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={!!formErrors.password}
              helperText={formErrors.password}
              disabled={loading}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ 
                mt: 3, 
                mb: 2,
                height: 48, // Fixed height to prevent layout shift during loading
              }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Sign In'}
            </Button>
            <Grid container justifyContent="space-between" alignItems="center">
              <Grid item>
                <Link href="/auth/forgot-password" passHref>
                  <Typography variant="body2" component="a" sx={{ cursor: 'pointer' }}>
                    Forgot password?
                  </Typography>
                </Link>
              </Grid>
              <Grid item>
                <Link href="/auth/register" passHref>
                  <Typography variant="body2" component="a" sx={{ cursor: 'pointer' }}>
                    {"Don't have an account? Sign Up"}
                  </Typography>
                </Link>
              </Grid>
            </Grid>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default Login;
