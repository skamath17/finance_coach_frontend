import axios, { AxiosRequestHeaders } from 'axios';

// Helper function to ensure trailing slashes on URLs
const ensureTrailingSlash = (url: string): string => {
  if (!url.endsWith('/') && !url.includes('?')) {
    return `${url}/`;
  }
  return url;
};

// Create axios instance with default config
const api = axios.create({
  baseURL: 'http://localhost:5000/api',  // Direct backend URL instead of proxy
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
  withCredentials: true
});

// Helper to ensure consistent token format
const formatToken = (token: string | null): string | null => {
  if (!token || token === 'null' || token === 'undefined') return null;
  // Remove any existing Bearer prefix
  token = token.replace(/^Bearer\s+/i, '');
  // Add Bearer prefix
  return `Bearer ${token}`;
};

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    if (config.url) {
      config.url = ensureTrailingSlash(config.url);
    }

    if (!config.headers) {
      config.headers = {} as AxiosRequestHeaders;
    }

    const callIdentifier = `${config.method?.toUpperCase()} ${config.url}`; 
    console.log(`[FE REQ INT - ${callIdentifier}] Starting request:`, {
      url: config.url,
      method: config.method,
      currentHeaders: Object.keys(config.headers)
    });

    // Skip auth header for public endpoints
    if (config.url?.includes('/auth/login') || config.url?.includes('/auth/register') || config.url?.includes('/categories/public')) {
      console.log(`[FE REQ INT - ${callIdentifier}] Skipping auth header for public endpoint`);
      return config;
    }

    // Get and validate token
    const rawToken = localStorage.getItem('accessToken');
    console.log(`[FE REQ INT - ${callIdentifier}] Token state:`, {
      hasToken: !!rawToken,
      tokenLength: rawToken?.length,
      rawToken: rawToken?.substring(0, 20) + '...',
      allStorageKeys: Object.keys(localStorage)
    });

    if (!rawToken || rawToken.length < 20) {
      console.warn(`[FE REQ INT - ${callIdentifier}] Invalid or missing token`);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login')) {
        window.location.href = '/auth/login';
        return Promise.reject('No valid token');
      }
      return config;
    }

    // Format token with Bearer prefix
    const formattedToken = formatToken(rawToken);
    if (formattedToken) {
      // Set Authorization header
      config.headers.Authorization = formattedToken;  // Use dot notation instead of bracket
      
      console.log(`[FE REQ INT - ${callIdentifier}] Request headers after auth:`, {
        allHeaders: Object.keys(config.headers),
        authHeader: formattedToken.substring(0, 30) + '...',
        hasAuthHeader: 'Authorization' in config.headers,
        headerType: typeof config.headers.Authorization
      });
    } else {
      console.warn(`[FE REQ INT - ${callIdentifier}] Failed to format token`);
    }

    // Final check of request config
    console.log(`[FE REQ INT - ${callIdentifier}] Final request config:`, {
      url: config.url,
      method: config.method,
      hasAuthHeader: 'Authorization' in config.headers,
      allHeaders: Object.keys(config.headers)
    });
    
    return config;
  },
  (error) => {
    console.error(`[FE REQ INT] Error in request interceptor:`, error);
    return Promise.reject(error);
  }
);

// Add response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) {
      console.error('[FE RES INT] No config in error object');
      return Promise.reject(error);
    }

    const callIdentifier = `${originalRequest.method?.toUpperCase()} ${originalRequest.url}`;
    console.log(`[FE RES INT - ${callIdentifier}] Response error:`, {
      status: error.response?.status,
      isRetry: !!originalRequest._retry,
      hasAuthHeader: 'Authorization' in (originalRequest.headers || {}),
      errorMessage: error.message
    });
    
    // Skip retry for certain endpoints
    if (originalRequest.url?.includes('/auth/login') || 
        originalRequest.url?.includes('/auth/refresh') ||
        originalRequest.url?.includes('/categories/public')) {
      return Promise.reject(error);
    }

    // Handle 401 and token refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      console.log(`[FE RES INT - ${callIdentifier}] Attempting token refresh`);
      originalRequest._retry = true;
      
      try {
        // Get and format refresh token
        const rawRefreshToken = localStorage.getItem('refreshToken');
        console.log(`[FE RES INT - ${callIdentifier}] Refresh token state:`, {
          hasToken: !!rawRefreshToken,
          tokenLength: rawRefreshToken?.length
        });

        if (!rawRefreshToken || rawRefreshToken.length < 20) {
          throw new Error('No valid refresh token');
        }

        const formattedRefreshToken = formatToken(rawRefreshToken);
        if (!formattedRefreshToken) {
          throw new Error('Failed to format refresh token');
        }
        
        console.log(`[FE RES INT - ${callIdentifier}] Calling refresh endpoint`);
        const response = await axios.post('http://localhost:5000/api/auth/refresh/', {}, {
          headers: { 
            'Authorization': formattedRefreshToken,
            'X-Requested-With': 'XMLHttpRequest'
          }
        });
        
        // Validate and store new token
        const { access_token } = response.data;
        if (!access_token || access_token.length < 20) {
          throw new Error('Invalid access token received');
        }

        // Store raw token (without Bearer)
        const rawNewToken = access_token.replace(/^Bearer\s+/i, '');
        localStorage.setItem('accessToken', rawNewToken);
        console.log(`[FE RES INT - ${callIdentifier}] Stored new access token, retrying request`);
        
        // Add formatted token to request
        const newAuthHeader = formatToken(rawNewToken);
        if (!newAuthHeader) {
          throw new Error('Failed to format new access token');
        }

        originalRequest.headers = {
          ...originalRequest.headers,
          'Authorization': newAuthHeader,
          'X-Requested-With': 'XMLHttpRequest'
        };

        console.log(`[FE RES INT - ${callIdentifier}] Retrying with new token:`, {
          hasAuthHeader: 'Authorization' in originalRequest.headers,
          headerStart: newAuthHeader.substring(0, 30) + '...'
        });
        
        // Retry original request
        return api(originalRequest);
      } catch (refreshError) {
        console.error(`[FE RES INT - ${callIdentifier}] Token refresh failed:`, refreshError);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login')) {
          window.location.href = '/auth/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: any) => api.post(API_ROUTES.REGISTER, data),
  login: (data: any) => api.post(API_ROUTES.LOGIN, data),
  testLogin: (data: any) => api.post(API_ROUTES.LOGIN_TEST, data),
  getProfile: () => api.get(API_ROUTES.PROFILE),
  updateProfile: (data: any) => api.put(API_ROUTES.PROFILE, data),
  forgotPassword: (data: { email: string }) => api.post('/auth/forgot-password/', data),
  resetPassword: (data: { token: string; password: string }) => api.post('/auth/reset-password/', data),
};

// Transactions API
export const transactionsAPI = {
  getTransactions: (params = {}) => {
    console.log('[TRANS API] Starting getTransactions call with params:', params);
    console.log('[TRANS API] Current tokens:', {
      accessToken: localStorage.getItem('accessToken')?.substring(0, 20) + '...',
      refreshToken: localStorage.getItem('refreshToken') ? 'present' : 'missing'
    });
    
    const token = localStorage.getItem('accessToken');
    if (!token) {
      console.error('[TRANS API] No access token found');
      return Promise.reject('No access token');
    }

    return api.get(API_ROUTES.TRANSACTIONS, { 
      params,
      headers: {
        'Authorization': formatToken(token),
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      withCredentials: true
    }).catch(error => {
      console.error('[TRANS API] Error in getTransactions:', {
        status: error.response?.status,
        message: error.message,
        responseData: error.response?.data,
        requestHeaders: error.config?.headers
      });
      throw error;
    });
  },
  getTransaction: (id: number) => api.get(`${API_ROUTES.TRANSACTIONS}${id}/`),
  createTransaction: (data: any) => api.post(API_ROUTES.TRANSACTIONS, data),
  updateTransaction: (id: number, data: any) => api.put(`${API_ROUTES.TRANSACTIONS}${id}/`, data),
  deleteTransaction: (id: number) => api.delete(`${API_ROUTES.TRANSACTIONS}${id}/`),
  importTransactions: (formData: FormData) => api.post(API_ROUTES.IMPORT_TRANSACTIONS, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getCategories: () => api.get(API_ROUTES.CATEGORIES),
  getPublicCategories: () => api.get(API_ROUTES.PUBLIC_CATEGORIES),
};

// Dashboard API
export const dashboardAPI = {
  getSummary: () => api.get(API_ROUTES.DASHBOARD + 'summary/'),
  getSpendingByCategory: () => api.get(API_ROUTES.DASHBOARD + 'spending-by-category/'),
  getMonthlyTrend: () => api.get(API_ROUTES.DASHBOARD + 'monthly-trend/'),
  getInsights: () => api.get(API_ROUTES.DASHBOARD + 'insights/'),
};

// Budget API
export const budgetAPI = {
  getBudgets: (params = {}) => api.get(API_ROUTES.BUDGETS, { params }),
  getBudget: (id: number) => api.get(`${API_ROUTES.BUDGETS}${id}/`),
  createBudget: (data: any) => api.post(API_ROUTES.BUDGETS, data),
  updateBudget: (id: number, data: any) => api.put(`${API_ROUTES.BUDGETS}${id}/`, data),
  deleteBudget: (id: number) => api.delete(`${API_ROUTES.BUDGETS}${id}/`),
  getBudgetSummary: () => api.get(API_ROUTES.BUDGETS + 'summary/'),
  getAvailableCategories: () => api.get(API_ROUTES.BUDGETS + 'categories/available/'),
};

// Settings API
export const settingsAPI = {
  getUserProfile: () => api.get('/settings/profile/'),
  updateUserProfile: (data: any) => api.put('/settings/profile/', data),
  // Add aliases for Settings component compatibility
  getProfile: () => api.get('/settings/profile/'),
  updateProfile: (data: any) => api.put('/settings/profile/', data),
  getUserCurrency: () => api.get('/settings/currency/'),
  updateUserCurrency: (data: { currency: string }) => api.put('/settings/currency/', data),
  getSupportedCurrencies: () => api.get('/settings/currencies/'),
};

// Chatbot API
export const chatbotAPI = {
  sendChatMessage: (query: string, useLLM: boolean = true) => 
    api.post('/chatbot/query/', { query, use_llm: useLLM }),
  getConfig: () => api.get('/chatbot/config/'),
  testLLM: () => api.post('/chatbot/test-llm/'),
};

// Analytics API
export const analyticsAPI = {
  getMonthlyTrends: () => api.get('/reports/monthly-trends/'),
  getCategoryBreakdown: (params = {}) => api.get('/reports/category-breakdown/', { params }),
  getSpendingPatterns: () => api.get('/reports/spending-patterns/'),
  getBudgetPerformance: () => api.get('/reports/budget-performance/'),
  getFinancialHealth: () => api.get('/reports/financial-health/'),
  getExpenseInsights: () => api.get('/reports/expense-insights/'),
};

// Ensure all API URLs have trailing slashes to match Flask routes
export const API_ROUTES = {
    // Auth endpoints
    LOGIN: '/auth/login/',
    LOGIN_TEST: '/auth/login-test/',
    REGISTER: '/auth/register/',
    REFRESH: '/auth/refresh/',
    PROFILE: '/auth/profile/',
    
    // Transaction endpoints
    TRANSACTIONS: '/transactions/',
    CATEGORIES: '/transactions/categories/',
    PUBLIC_CATEGORIES: '/transactions/categories/public/',
    IMPORT_TRANSACTIONS: '/transactions/import/',
    
    // Dashboard endpoints
    DASHBOARD: '/dashboard/',
    
    // Budget endpoints
    BUDGETS: '/budgets/',
    
    // Goals endpoints
    GOALS: '/goals/',
    
    // Reports endpoints (for Analytics page)
    REPORTS: '/reports/',
    
    // Debug endpoints
    DEBUG_ENV: '/auth/debug-env/',
    
    // Settings endpoints
    SETTINGS: '/settings/'
};

// Debug function to check token format
export const debugTokens = () => {
  const accessToken = localStorage.getItem('accessToken');
  const refreshToken = localStorage.getItem('refreshToken');
  
  console.log('--- Token Debug Info ---');
  console.log('Access Token Present:', !!accessToken);
  if (accessToken) {
    console.log('Access Token Length:', accessToken.length);
    console.log('Access Token Format:', accessToken.startsWith('Bearer ') ? 'Has Bearer prefix' : 'No Bearer prefix');
    console.log('Access Token Start:', accessToken.substring(0, 15) + '...');
  }
  
  console.log('Refresh Token Present:', !!refreshToken);
  if (refreshToken) {
    console.log('Refresh Token Length:', refreshToken.length);
    console.log('Refresh Token Format:', refreshToken.startsWith('Bearer ') ? 'Has Bearer prefix' : 'No Bearer prefix');
    console.log('Refresh Token Start:', refreshToken.substring(0, 15) + '...');
  }
  
  return {
    accessToken: accessToken ? {
      present: true,
      length: accessToken.length,
      hasPrefix: accessToken.startsWith('Bearer ')
    } : { present: false },
    refreshToken: refreshToken ? {
      present: true,
      length: refreshToken.length,
      hasPrefix: refreshToken.startsWith('Bearer ')
    } : { present: false }
  };
};

export default api;
