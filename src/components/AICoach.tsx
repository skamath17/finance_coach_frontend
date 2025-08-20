import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
  Alert,
  CircularProgress,
  Button,
  Card,
  CardContent,
  Grid,
  Divider,
} from '@mui/material';
import {
  Send as SendIcon,
  Psychology as PsychologyIcon,
  TipsAndUpdates as TipsIcon,
  SmartToy as BotIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { chatbotAPI } from '../services/api';
import { useCurrency } from '../contexts/CurrencyContext';

interface ChatMessage {
  id: string;
  type: 'user' | 'bot';
  message: string;
  timestamp: Date;
  data?: any;
  suggestions?: string[];
  messageType?: string;
}

const AICoach: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [llmConfig, setLlmConfig] = useState<any>(null);
  const [useLLM, setUseLLM] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { formatAmount } = useCurrency();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    // Load LLM configuration
    const loadConfig = async () => {
      try {
        const response = await chatbotAPI.getConfig();
        setLlmConfig(response.data);
      } catch (err) {
        console.warn('Could not load LLM config:', err);
      }
    };
    
    loadConfig();
    
    // Welcome message
    const welcomeMessage: ChatMessage = {
      id: 'welcome',
      type: 'bot',
      message: "👋 Hi! I'm your AI Financial Coach. I can help you understand your spending, manage budgets, and provide personalized financial advice. What would you like to know?",
      timestamp: new Date(),
      suggestions: [
        "What's my current balance?",
        "How are my budgets performing?",
        "Give me financial advice",
        "How much did I spend this month?",
        "Show me my spending alerts",
        "Compare this month to last month"
      ]
    };
    setMessages([welcomeMessage]);
  }, []);

  const sendMessage = async (query: string) => {
    if (!query.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      message: query,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setError(null);

    try {
      const response = await chatbotAPI.sendChatMessage(query, useLLM);
      
      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        message: response.data.message,
        timestamp: new Date(),
        data: response.data.data,
        suggestions: response.data.suggestions,
        messageType: response.data.type,
      };

      // Add metadata about response type
      if (response.data.llm_powered) {
        botMessage.message = `🤖 ${botMessage.message}`;
      } else if (response.data.fallback_used) {
        botMessage.message = `📋 ${botMessage.message}`;
      }

      setMessages(prev => [...prev, botMessage]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to get response from AI Coach');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleSuggestionClick = (suggestion: string) => {
    sendMessage(suggestion);
  };

  const formatMessageContent = (message: ChatMessage) => {
    const { message: text, data, messageType } = message;
    
    return (
      <Box>
        <Typography variant="body1" sx={{ whiteSpace: 'pre-line', mb: 1 }}>
          {text}
        </Typography>
        
        {/* Render data visualizations based on message type */}
        {data && messageType === 'budget' && (
          <Box sx={{ mt: 2 }}>
            {data.over_budget && data.over_budget.length > 0 && (
              <Alert severity="error" sx={{ mb: 1 }}>
                <Typography variant="subtitle2">Over Budget Categories:</Typography>
                {data.over_budget.map((budget: any, index: number) => (
                  <Typography key={index} variant="body2">
                    • {budget.category}: Over by {formatAmount(budget.over_by)}
                  </Typography>
                ))}
              </Alert>
            )}
            
            {data.at_risk && data.at_risk.length > 0 && (
              <Alert severity="warning" sx={{ mb: 1 }}>
                <Typography variant="subtitle2">Categories at Risk:</Typography>
                {data.at_risk.map((budget: any, index: number) => (
                  <Typography key={index} variant="body2">
                    • {budget.category}: {budget.percentage.toFixed(0)}% used
                  </Typography>
                ))}
              </Alert>
            )}
            
            {data.on_track && data.on_track.length > 0 && (
              <Alert severity="success" sx={{ mb: 1 }}>
                <Typography variant="subtitle2">On Track:</Typography>
                {data.on_track.map((budget: any, index: number) => (
                  <Typography key={index} variant="body2">
                    • {budget.category}: {budget.percentage.toFixed(0)}% used
                  </Typography>
                ))}
              </Alert>
            )}
          </Box>
        )}

        {data && messageType === 'spending' && data.top_categories && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>Top Categories:</Typography>
            <Grid container spacing={1}>
              {data.top_categories.map((category: any, index: number) => (
                <Grid item key={index}>
                  <Chip 
                    label={`${category.name}: ${formatAmount(category.amount)}`}
                    variant="outlined"
                    size="small"
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {data && messageType === 'advice' && (
          <Box sx={{ mt: 2 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" gutterBottom>
                  Financial Summary:
                </Typography>
                <Typography variant="body2">
                  Savings Rate: {data.savings_rate.toFixed(1)}%
                </Typography>
                {data.top_categories && data.top_categories.length > 0 && (
                  <Typography variant="body2">
                    Top Expense: {data.top_categories[0].name} ({formatAmount(data.top_categories[0].amount)})
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Box>
        )}

        {data && messageType === 'comparison' && (
          <Box sx={{ mt: 2 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" gutterBottom>Monthly Comparison:</Typography>
                <Typography variant="body2">
                  Current Month: {formatAmount(data.current_expenses)}
                </Typography>
                <Typography variant="body2">
                  Previous Month: {formatAmount(data.previous_expenses)}
                </Typography>
                <Typography variant="body2" color={data.change_percentage > 0 ? 'error' : 'success'}>
                  Change: {data.change_percentage > 0 ? '+' : ''}{data.change_percentage.toFixed(1)}%
                </Typography>
              </CardContent>
            </Card>
          </Box>
        )}

        {/* Suggestions */}
        {message.suggestions && message.suggestions.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" color="text.secondary" gutterBottom>
              Try asking:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
              {message.suggestions.map((suggestion, index) => (
                <Chip
                  key={index}
                  label={suggestion}
                  variant="outlined"
                  size="small"
                  clickable
                  onClick={() => handleSuggestionClick(suggestion)}
                  sx={{ fontSize: '0.75rem' }}
                />
              ))}
            </Box>
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <PsychologyIcon sx={{ fontSize: 32, mr: 2, color: 'primary.main' }} />
        <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
          AI Financial Coach
        </Typography>
        
        {/* LLM Status Indicator */}
        {llmConfig && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Chip
              size="small"
              label={
                llmConfig.llm_enabled 
                  ? `🤖 Claude Enabled` 
                  : '📋 Rule-based Mode'
              }
              color={llmConfig.llm_enabled ? 'success' : 'default'}
              variant="outlined"
            />
            
            <Button
              size="small"
              variant="outlined"
              onClick={() => setUseLLM(!useLLM)}
              startIcon={useLLM ? <PsychologyIcon /> : <TipsIcon />}
            >
              {useLLM ? 'Claude Mode' : 'Rules Mode'}
            </Button>
          </Box>
        )}
      </Box>

      {/* LLM Status Alert */}
      {llmConfig && !llmConfig.llm_enabled && (
        <Alert 
          severity="info" 
          sx={{ mb: 2 }}
          action={
            <Button size="small" color="inherit">
              Setup Guide
            </Button>
          }
        >
          <Typography variant="subtitle2">Enhanced Claude AI Mode Available</Typography>
          <Typography variant="body2">
            Add Anthropic API key to enable conversational Claude responses. Currently using rule-based intelligence.
          </Typography>
        </Alert>
      )}

      <Paper 
        elevation={3} 
        sx={{ 
          height: '70vh', 
          display: 'flex', 
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Messages Area */}
        <Box sx={{ 
          flex: 1, 
          overflow: 'auto', 
          p: 2,
          backgroundColor: 'grey.50'
        }}>
          {messages.map((message) => (
            <Box
              key={message.id}
              sx={{
                display: 'flex',
                justifyContent: message.type === 'user' ? 'flex-end' : 'flex-start',
                mb: 2,
                alignItems: 'flex-start'
              }}
            >
              {message.type === 'bot' && (
                <BotIcon sx={{ 
                  color: 'primary.main', 
                  mr: 1, 
                  mt: 0.5,
                  fontSize: 20 
                }} />
              )}
              
              <Paper
                elevation={1}
                sx={{
                  p: 2,
                  maxWidth: '75%',
                  backgroundColor: message.type === 'user' 
                    ? 'primary.main' 
                    : 'white',
                  color: message.type === 'user' ? 'white' : 'text.primary',
                  borderRadius: 2,
                }}
              >
                {formatMessageContent(message)}
                
                <Typography 
                  variant="caption" 
                  sx={{ 
                    display: 'block', 
                    mt: 1, 
                    opacity: 0.7,
                    textAlign: message.type === 'user' ? 'right' : 'left'
                  }}
                >
                  {message.timestamp.toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </Typography>
              </Paper>

              {message.type === 'user' && (
                <PersonIcon sx={{ 
                  color: 'grey.600', 
                  ml: 1, 
                  mt: 0.5,
                  fontSize: 20 
                }} />
              )}
            </Box>
          ))}
          
          {isLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
              <BotIcon sx={{ color: 'primary.main', mr: 1, mt: 0.5 }} />
              <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CircularProgress size={16} sx={{ mr: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    AI Coach is thinking...
                  </Typography>
                </Box>
              </Paper>
            </Box>
          )}
          
          <div ref={messagesEndRef} />
        </Box>

        <Divider />

        {/* Input Area */}
        <Box sx={{ p: 2, backgroundColor: 'white' }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}
          
          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Ask me about your finances..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isLoading}
                size="small"
                multiline
                maxRows={3}
              />
              <IconButton
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                color="primary"
                sx={{ alignSelf: 'flex-end' }}
              >
                <SendIcon />
              </IconButton>
            </Box>
          </form>

          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            💡 Try asking about budgets, spending patterns, financial advice, or comparisons
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default AICoach; 