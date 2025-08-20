import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Login from '@/components/auth/Login';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { user, error } = useAuth();
  
  // Redirect to dashboard if already logged in
  useEffect(() => {
    // Only redirect if user is logged in and there's no error
    if (user && !error) {
      router.push('/dashboard');
    }
  }, [user, error, router]);

  return <Login />;
}
