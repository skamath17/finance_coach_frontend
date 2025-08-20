import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Register from '@/components/auth/Register';

export default function RegisterPage() {
  const router = useRouter();
  
  // Redirect to dashboard if already logged in
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

  return <Register />;
}
