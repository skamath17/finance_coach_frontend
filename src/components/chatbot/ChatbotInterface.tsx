import { useState, useEffect, useRef } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  TextField, 
  Button, 
  List, 
  ListItem, 
  ListItemText, 
  Divider, 
  Chip,
  Avatar,
  IconButton,
  Grid,
  Card,
  CardContent,
  CircularProgress
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import SavingsIcon from '@mui/icons-material/Savings';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { chatbotAPI } from '@/services/api';

// Message type definition
interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  data?: any;
  type?: string;
}

// Suggested question type
interface SuggestedQuestion {
  text: string;
  icon?: React.ReactElement;
}

const ChatbotInterface = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hello! I'm your AI Financial Coach. How can I help you today?",
      sender: 'bot',
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Suggested questions
  const suggestedQuestions: SuggestedQuestion[] = [
    { 
      text: "What's my current balance?", 
      icon: <AccountBalanceWalletIcon fontSize="small" /> 
    },
    { 
      text: "How much did I spend this month?", 
      icon: <ShowChartIcon fontSize="small" /> 
    },
    { 
      text: "How much have I saved?", 
      icon: <SavingsIcon fontSize="small" /> 
    },
    { 
      text: "What can you help me with?", 
      icon: <HelpOutlineIcon fontSize="small" /> 
    }
  ];

  // Scroll to bottom of messages
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  // Handle sending a message
  const handleSendMessage = async () => {
    if (!input.trim()) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    
    try {
      const response = await chatbotAPI.sendQuery(input);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.data.message,
        sender: 'bot',
        timestamp: new Date(),
        data: response.data.data,
        type: response.data.type
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      console.error('Error sending message to chatbot:', err);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "I'm sorry, I couldn't process your request. Please try again later.",
        sender: 'bot',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  // Handle pressing Enter key
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle clicking a suggested question
  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
    // Focus the input field
    const inputField = document.getElementById('chat-input');
    if (inputField) {
      inputField.focus();
    }
  };

  // Render message content based on type
  const renderMessageContent = (message: Message) => {
    if (message.sender === 'user') {
      return <Typography>{message.text}</Typography>;
    }
    
    // For bot messages, check if there's special content to render
    switch (message.type) {
      case 'balance':
        return (
          <Box>
            <Typography gutterBottom>{message.text}</Typography>
            {message.data && (
              <Card variant="outlined" sx={{ mt: 1, mb: 1 }}>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={4}>
                      <Typography variant="subtitle2" color="textSecondary">Balance</Typography>
                      <Typography variant="h6">${message.data.balance.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="subtitle2" color="textSecondary">Income</Typography>
                      <Typography variant="h6">${message.data.income.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="subtitle2" color="textSecondary">Expenses</Typography>
                      <Typography variant="h6">${message.data.expenses.toFixed(2)}</Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            )}
          </Box>
        );
        
      case 'spending':
        return (
          <Box>
            <Typography gutterBottom>{message.text}</Typography>
            {message.data && message.data.top_categories && message.data.top_categories.length > 0 && (
              <Box sx={{ mt: 1, mb: 1 }}>
                <Typography variant="subtitle2" gutterBottom>Top Categories:</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {message.data.top_categories.map((category: any, index: number) => (
                    <Chip 
                      key={index}
                      label={`${category.name}: $${category.amount.toFixed(2)}`}
                      size="small"
                    />
                  ))}
                </Box>
              </Box>
            )}
          </Box>
        );
        
      case 'savings':
        return (
          <Box>
            <Typography gutterBottom>{message.text}</Typography>
            {message.data && (
              <Card variant="outlined" sx={{ mt: 1, mb: 1 }}>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" color="textSecondary">Savings</Typography>
                      <Typography variant="h6">${message.data.savings.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" color="textSecondary">Savings Rate</Typography>
                      <Typography variant="h6">{message.data.savings_rate.toFixed(1)}%</Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            )}
          </Box>
        );
        
      case 'help':
        return (
          <Box>
            <Typography gutterBottom>{message.text}</Typography>
            {message.data && message.data.suggestions && (
              <Box sx={{ mt: 1 }}>
                <List dense>
                  {message.data.suggestions.map((suggestion: string, index: number) => (
                    <ListItem key={index} button onClick={() => handleSuggestedQuestion(suggestion)}>
                      <ListItemText primary={suggestion} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
          </Box>
        );
        
      default:
        return <Typography>{message.text}</Typography>;
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        AI Financial Coach
      </Typography>
      
      <Paper sx={{ height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column' }}>
        {/* Messages Area */}
        <Box sx={{ 
          flexGrow: 1, 
          overflow: 'auto', 
          p: 2,
          display: 'flex',
          flexDirection: 'column'
        }}>
          {messages.map((message) => (
            <Box
              key={message.id}
              sx={{
                display: 'flex',
                justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                mb: 2,
              }}
            >
              {message.sender === 'bot' && (
                <Avatar sx={{ bgcolor: 'primary.main', mr: 1 }}>AI</Avatar>
              )}
              
              <Paper
                sx={{
                  p: 2,
                  maxWidth: '70%',
                  backgroundColor: message.sender === 'user' ? 'primary.main' : 'background.paper',
                  color: message.sender === 'user' ? 'white' : 'text.primary',
                  borderRadius: message.sender === 'user' ? '20px 20px 0 20px' : '20px 20px 20px 0',
                }}
              >
                {renderMessageContent(message)}
                <Typography variant="caption" display="block" sx={{ 
                  mt: 1,
                  color: message.sender === 'user' ? 'rgba(255,255,255,0.7)' : 'text.secondary',
                  textAlign: 'right'
                }}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Typography>
              </Paper>
              
              {message.sender === 'user' && (
                <Avatar sx={{ bgcolor: 'secondary.main', ml: 1 }}>You</Avatar>
              )}
            </Box>
          ))}
          
          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main', mr: 1 }}>AI</Avatar>
              <Paper
                sx={{
                  p: 2,
                  backgroundColor: 'background.paper',
                  borderRadius: '20px 20px 20px 0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 100
                }}
              >
                <CircularProgress size={20} sx={{ mr: 1 }} />
                <Typography>Thinking...</Typography>
              </Paper>
            </Box>
          )}
          
          <div ref={messagesEndRef} />
        </Box>
        
        {/* Suggested Questions */}
        <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" gutterBottom>
            Suggested Questions:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {suggestedQuestions.map((question, index) => (
              <Chip
                key={index}
                icon={question.icon}
                label={question.text}
                onClick={() => handleSuggestedQuestion(question.text)}
                clickable
              />
            ))}
          </Box>
        </Box>
        
        {/* Input Area */}
        <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex' }}>
          <TextField
            id="chat-input"
            fullWidth
            placeholder="Ask me anything about your finances..."
            variant="outlined"
            value={input}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            disabled={loading}
            InputProps={{
              endAdornment: (
                <IconButton 
                  color="primary" 
                  onClick={handleSendMessage}
                  disabled={!input.trim() || loading}
                >
                  <SendIcon />
                </IconButton>
              ),
            }}
          />
        </Box>
      </Paper>
    </Box>
  );
};

export default ChatbotInterface;
