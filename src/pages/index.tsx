import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { Box, Typography, Button } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

export default function Home() {
  const router = useRouter();
  
  // Redirect to dashboard if logged in, otherwise to login page
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      minHeight: 'calc(100vh - 200px)',
      py: 8
    }}>
      <Typography variant="h2" component="h1" gutterBottom>
        AI Financial Coach
      </Typography>
      
      <Typography variant="h5" color="text.secondary" paragraph>
        Your personal AI-powered financial advisor
      </Typography>
      
      <Typography variant="body1" paragraph sx={{ maxWidth: 600, mb: 4 }}>
        Take control of your finances with intelligent insights, automated tracking, and personalized guidance.
        Our AI coach helps you make smarter financial decisions and achieve your goals.
      </Typography>
      
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button 
          variant="contained" 
          size="large" 
          endIcon={<ArrowForwardIcon />}
          onClick={() => router.push('/auth/login')}
        >
          Get Started
        </Button>
        
        <Button 
          variant="outlined" 
          size="large"
          onClick={() => router.push('/auth/register')}
        >
          Create Account
        </Button>
      </Box>
    </Box>
  );
}
