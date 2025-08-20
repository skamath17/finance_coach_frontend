import { useState } from 'react';
import { 
  Box, 
  TextField, 
  Button, 
  Typography, 
  Paper, 
  Avatar,
  CircularProgress,
  Alert,
  Collapse,
  IconButton,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CloseIcon from '@mui/icons-material/Close';
import Link from 'next/link';
import { authAPI } from '@/services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAlert, setShowAlert] = useState(false);

  const validateEmail = (email: string) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      setShowAlert(true);
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      await authAPI.forgotPassword({ email });
      setEmailSent(true);
    } catch (err: any) {
      console.error('Password reset error:', err);
      setError(err.response?.data?.error || 'An error occurred. Please try again later.');
      setShowAlert(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 'calc(100vh - 64px)',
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
            Reset Password
          </Typography>
          
          {emailSent ? (
            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Alert severity="success" sx={{ mb: 2 }}>
                Password reset email sent
              </Alert>
              <Typography variant="body1" sx={{ mb: 3 }}>
                If an account exists with email <strong>{email}</strong>, you will receive an email with instructions on how to reset your password.
              </Typography>
              <Link href="/auth/login" passHref>
                <Button variant="contained" color="primary">
                  Return to Login
                </Button>
              </Link>
            </Box>
          ) : (
            <>
              <Typography variant="body1" sx={{ mb: 2, textAlign: 'center' }}>
                Enter your email address and we'll send you a link to reset your password.
              </Typography>
              
              <Collapse in={showAlert && !!error}>
                <Alert 
                  severity="error" 
                  sx={{ mt: 1, mb: 2, width: '100%' }}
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
                  {error}
                </Alert>
              </Collapse>
              
              <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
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
                  disabled={isSubmitting}
                  InputProps={{
                    spellCheck: false,
                  }}
                />
                
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{ 
                    mt: 3, 
                    mb: 2,
                    height: 48,
                  }}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <CircularProgress size={24} /> : 'Reset Password'}
                </Button>
                
                <Box sx={{ textAlign: 'center', mt: 2 }}>
                  <Link href="/auth/login" passHref>
                    <Typography variant="body2" component="a" sx={{ cursor: 'pointer' }}>
                      Back to Login
                    </Typography>
                  </Link>
                </Box>
              </Box>
            </>
          )}
        </Box>
      </Paper>
    </Box>
  );
} 