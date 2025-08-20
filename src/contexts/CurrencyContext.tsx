import React, { createContext, useContext, useState, useEffect } from 'react';
import { settingsAPI } from '../services/api';
import { formatCurrency, getCurrencyByCode, Currency } from '../utils/currency';

interface CurrencyContextType {
  currency: string;
  currencySymbol: string;
  currencyInfo: Currency;
  formatAmount: (amount: number | null | undefined) => string;
  updateCurrency: (newCurrency: string) => Promise<void>;
  refreshCurrency: () => Promise<void>;
  loading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

interface CurrencyProviderProps {
  children: React.ReactNode;
}

export const CurrencyProvider: React.FC<CurrencyProviderProps> = ({ children }) => {
  const [currency, setCurrency] = useState<string>('USD');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Add a small delay to ensure authentication is loaded first
    const timer = setTimeout(() => {
      fetchUserCurrency();
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  const fetchUserCurrency = async () => {
    try {
      console.log('CurrencyContext: Fetching user currency...');
      const response = await settingsAPI.getUserCurrency();
      console.log('CurrencyContext: Currency response:', response.data);
      setCurrency(response.data.currency);
      console.log('CurrencyContext: Set currency to:', response.data.currency);
    } catch (error) {
      console.error('CurrencyContext: Error fetching user currency:', error);
      // Default to USD if user is not logged in or error occurs
      console.log('CurrencyContext: Defaulting to USD due to error');
      setCurrency('USD');
    } finally {
      setLoading(false);
    }
  };

  const updateCurrency = async (newCurrency: string) => {
    try {
      console.log('CurrencyContext: Updating currency to:', newCurrency);
      await settingsAPI.updateUserCurrency({ currency: newCurrency });
      setCurrency(newCurrency);
      console.log('CurrencyContext: Successfully updated currency to:', newCurrency);
    } catch (error) {
      console.error('CurrencyContext: Error updating currency:', error);
      throw error;
    }
  };

  const refreshCurrency = async () => {
    console.log('CurrencyContext: Refreshing currency...');
    await fetchUserCurrency();
  };

  const currencyInfo = getCurrencyByCode(currency);
  
  const formatAmount = (amount: number | null | undefined) => {
    return formatCurrency(amount, currency);
  };

  const value: CurrencyContextType = {
    currency,
    currencySymbol: currencyInfo.symbol,
    currencyInfo,
    formatAmount,
    updateCurrency,
    refreshCurrency,
    loading
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}; 