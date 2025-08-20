import { useState, useEffect } from 'react';
import type { AppProps } from 'next/app';
import { LocalizationProvider } from '@mui/x-date-pickers';
import DateAdapter from '@date-io/date-fns';
import Layout from '@/components/layout/Layout';
import { AuthProvider } from '@/contexts/AuthContext';
import { CurrencyProvider } from '@/contexts/CurrencyContext';
import { useRouter } from 'next/router';

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [isAuthPage, setIsAuthPage] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Handle client-side only code after component mounts
  useEffect(() => {
    setMounted(true);
    
    // Check if current route is an auth page
    const pathname = window.location.pathname;
    setIsAuthPage(
      pathname === '/auth/login' || 
      pathname === '/auth/register' ||
      pathname === '/auth/forgot-password'
    );
  }, [router.pathname]);

  // Prevent hydration errors by showing nothing until client-side rendering
  if (!mounted) {
    return null;
  }

  return (
    <AuthProvider>
      <CurrencyProvider>
        <LocalizationProvider dateAdapter={DateAdapter}>
          <Layout showSidebar={!isAuthPage}>
            <Component {...pageProps} />
          </Layout>
        </LocalizationProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}
