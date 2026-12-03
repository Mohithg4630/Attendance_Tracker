import { createTheme } from '@mui/material/styles';

export const hclMuiTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#25c2dc',
      light: '#4ad8ee',
      dark: '#0f8ca6',
      contrastText: '#021024'
    },
    secondary: {
      main: '#1e54c7',
      contrastText: '#ffffff'
    },
    background: {
      default: '#030d2b',
      paper: 'rgba(7, 20, 58, 0.84)'
    },
    success: {
      main: '#22c55e'
    },
    warning: {
      main: '#f59e0b'
    },
    error: {
      main: '#ef4444'
    },
    text: {
      primary: '#f8fafc',
      secondary: '#cbd5e1'
    }
  },
  shape: {
    borderRadius: 12
  },
  typography: {
    fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    button: {
      textTransform: 'none',
      fontWeight: 600
    }
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(51, 214, 232, 0.25)',
          backdropFilter: 'blur(12px)'
        }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(2, 10, 34, 0.55)',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: 'rgba(51, 214, 232, 0.32)'
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#33d6e8'
          }
        }
      }
    }
  }
});
