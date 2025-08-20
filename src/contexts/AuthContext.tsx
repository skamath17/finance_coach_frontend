import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/router';
import { authAPI, debugTokens } from '@/services/api';
import axios, { AxiosError } from 'axios';

interface User {
  id: number;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
}

interface UserProfile {
  monthly_income?: number;
  currency?: string;
  risk_tolerance?: string;
  financial_literacy?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  testLogin: (email: string, password: string) => Promise<boolean>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  updateProfile: (profileData: any) => Promise<void>;
}

// Define a custom interface for API error responses
interface APIErrorResponse {
  error: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Initialize auth state once after mount (client-side only)
  useEffect(() => {
    const initializeAuth = async () => {
      setLoading(true);
      
      try {
        const token = localStorage.getItem('accessToken');
        
        if (token) {
          console.log("Initializing with stored token");
          
          try {
            const response = await authAPI.getProfile();
            console.log("Profile fetched successfully");
            setUser(response.data.user);
            setProfile(response.data.profile);
          } catch (err) {
            console.error('Failed to fetch user profile:', err);
            
            // Clear tokens on auth errors and reload without redirecting
            if (axios.isAxiosError(err) && err.response && 
                (err.response.status === 401 || err.response.status === 422)) {
              console.log("Auth error during initialization, clearing tokens");
              localStorage.removeItem('accessToken');
              localStorage.removeItem('refreshToken');
              setUser(null);
              setProfile(null);
            }
          }
        } else {
          console.log("No token found during initialization");
        }
      } catch (e) {
        console.error("Unexpected error during auth initialization:", e);
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    initializeAuth();
  }, []);

  // Login function
  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null); // Clear any previous errors
    
    try {
      const response = await authAPI.login({ email, password });
      console.log("Login response:", response.data);
      
      const { access_token, refresh_token, user } = response.data;
      console.log("Received tokens - Access:", access_token, "Refresh:", refresh_token);
      
      // Store tokens directly - backend doesn't include Bearer prefix
      localStorage.setItem('accessToken', access_token);
      localStorage.setItem('refreshToken', refresh_token);
      
      // Debug token information
      debugTokens();
      
      // Set user from login response instead of fetching profile
      setUser(user);
      
      // Create empty profile
      setProfile({});
      
      // Navigate to dashboard immediately
      router.push('/dashboard');
      return true; // Indicate successful login
    } catch (err) {
      console.error('Login error:', err);
      let errorMessage = 'Failed to login';
      
      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<APIErrorResponse>;
        errorMessage = axiosError.response?.data?.error || errorMessage;
        
        // Log more details to help with debugging
        console.log('Error status:', axiosError.response?.status);
        console.log('Error data:', axiosError.response?.data);
      }
      
      setError(errorMessage);
      return false; // Indicate failed login
    } finally {
      setLoading(false);
    }
  };

  // Test login function - uses the test endpoint with direct JWT key setting
  const testLogin = async (email: string, password: string) => {
    setLoading(true);
    setError(null); // Clear any previous errors
    
    try {
      console.log("Using test login endpoint");
      const response = await authAPI.testLogin({ email, password });
      console.log("Test login response:", response.data);
      
      const { access_token, refresh_token, user } = response.data;
      console.log("Received tokens from test login - Access:", access_token, "Refresh:", refresh_token);
      
      // Store tokens directly - backend doesn't include Bearer prefix
      localStorage.setItem('accessToken', access_token);
      localStorage.setItem('refreshToken', refresh_token);
      
      // Debug token information
      debugTokens();
      
      // Set user from login response instead of fetching profile
      setUser(user);
      
      // Create empty profile
      setProfile({});
      
      // Navigate to dashboard immediately
      router.push('/dashboard');
      return true; // Indicate successful login
    } catch (err) {
      console.error('Test login error:', err);
      let errorMessage = 'Failed to login using test endpoint';
      
      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<APIErrorResponse>;
        errorMessage = axiosError.response?.data?.error || errorMessage;
        
        // Log more details to help with debugging
        console.log('Error status:', axiosError.response?.status);
        console.log('Error data:', axiosError.response?.data);
      }
      
      setError(errorMessage);
      return false; // Indicate failed login
    } finally {
      setLoading(false);
    }
  };

  // Register function
  const register = async (userData: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authAPI.register(userData);
      const { access_token, refresh_token, user } = response.data;
      
      localStorage.setItem('accessToken', access_token);
      localStorage.setItem('refreshToken', refresh_token);
      
      setUser(user);
      setProfile({});
      
      router.push('/dashboard');
    } catch (err: any) {
      const axiosError = err as AxiosError<APIErrorResponse>;
      setError(axiosError.response?.data?.error || 'Failed to register');
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
    setProfile(null);
    router.push('/auth/login');
  };

  // Update profile function
  const updateProfile = async (profileData: any) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authAPI.updateProfile(profileData);
      setUser(response.data.user);
      setProfile(response.data.profile);
    } catch (err: any) {
      const axiosError = err as AxiosError<APIErrorResponse>;
      setError(axiosError.response?.data?.error || 'Failed to update profile');
      console.error('Profile update error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Don't render children until authentication is initialized
  if (!initialized) {
    return null;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        error,
        login,
        testLogin,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
