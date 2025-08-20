export interface Currency {
  code: string;
  name: string;
  symbol: string;
}

export const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' }
];

export const getCurrencyByCode = (code: string): Currency => {
  return CURRENCIES.find(c => c.code === code) || CURRENCIES[0];
};

export const formatCurrency = (amount: number | null | undefined, currencyCode: string = 'USD'): string => {
  // Handle null, undefined, or invalid amounts
  if (amount === null || amount === undefined || isNaN(amount)) {
    const currency = getCurrencyByCode(currencyCode);
    return `${currency.symbol}0.00`;
  }

  const currency = getCurrencyByCode(currencyCode);
  
  // Handle different formatting for different currencies
  switch (currencyCode) {
    case 'INR':
      // Indian numbering system (lakhs, crores)
      return `${currency.symbol}${formatIndianNumber(amount)}`;
    case 'JPY':
      // Japanese Yen typically doesn't have decimal places
      return `${currency.symbol}${Math.round(amount).toLocaleString()}`;
    default:
      // Default formatting (US style)
      return `${currency.symbol}${amount.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,')}`;
  }
};

export const formatIndianNumber = (amount: number | null | undefined): string => {
  // Handle null, undefined, or invalid amounts
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '0.00';
  }

  // Indian numbering system: 1,00,000 (1 lakh), 1,00,00,000 (1 crore)
  const numStr = amount.toFixed(2);
  const [integerPart, decimalPart] = numStr.split('.');
  
  if (integerPart.length <= 3) {
    return `${integerPart}.${decimalPart}`;
  }
  
  // First 3 digits from right
  let result = integerPart.slice(-3);
  let remaining = integerPart.slice(0, -3);
  
  // Then groups of 2 digits
  while (remaining.length > 0) {
    if (remaining.length <= 2) {
      result = remaining + ',' + result;
      break;
    } else {
      result = remaining.slice(-2) + ',' + result;
      remaining = remaining.slice(0, -2);
    }
  }
  
  return `${result}.${decimalPart}`;
};

export const parseCurrencyInput = (input: string): number => {
  // Remove currency symbols and commas, then parse
  const cleaned = input.replace(/[₹$€£¥,]/g, '').trim();
  return parseFloat(cleaned) || 0;
};

export const getCurrencySymbol = (currencyCode: string): string => {
  return getCurrencyByCode(currencyCode).symbol;
}; 