import React, { useState } from 'react';
import { IonContent, IonPage } from '@ionic/react';
import {
  Alert,
  Box,
  Button,
  Container,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LockIcon from '@mui/icons-material/Lock';
import PersonIcon from '@mui/icons-material/Person';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import hclLogo from '../assets/hcl-logo.png';
import { ADMIN_AUTH_CONFIG } from '../config/authConfig';

interface LoginPageProps {
  onLoginSuccess: (username: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedUser = username.trim().toLowerCase();
    const expectedUser = ADMIN_AUTH_CONFIG.username.trim().toLowerCase();

    if (
      (normalizedUser === expectedUser || normalizedUser === 'admin') &&
      password === ADMIN_AUTH_CONFIG.password
    ) {
      onLoginSuccess(ADMIN_AUTH_CONFIG.username);
      return;
    }

    setError('Invalid admin credentials. Please check your username and password.');
  };

  const handleFillDemo = () => {
    setUsername(ADMIN_AUTH_CONFIG.username);
    setPassword(ADMIN_AUTH_CONFIG.password);
    setError(null);
  };

  return (
    <IonPage>
      <IonContent fullscreen className="hcl-gradient-content">
        <Container
          maxWidth="xs"
          sx={{
            minHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            py: 4
          }}
        >
          <Paper
            elevation={8}
            sx={{
              p: 3.5,
              borderRadius: 4,
              background: 'rgba(5, 16, 48, 0.82)',
              border: '1px solid rgba(51, 214, 232, 0.32)',
              boxShadow: '0 20px 48px rgba(0, 0, 0, 0.5)'
            }}
          >
            <Stack spacing={2.5} alignItems="center">
              <Box
                component="img"
                src={hclLogo}
                alt="HCL Software Logo"
                sx={{
                  width: 112,
                  height: 112,
                  borderRadius: 3,
                  border: '2px solid rgba(51, 214, 232, 0.45)',
                  boxShadow: '0 10px 28px rgba(2, 8, 27, 0.6)',
                  objectFit: 'cover'
                }}
              />

              <Box textAlign="center">
                <Typography variant="h5" fontWeight={800} color="#ffffff" letterSpacing={0.3}>
                  HCL Quest Attendance
                </Typography>
                <Typography variant="body2" color="#67e8f9" fontWeight={600} mt={0.5}>
                  HCL Quest Attendance software • Static Mobile Suite
                </Typography>
              </Box>

              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{
                  px: 1.5,
                  py: 0.75,
                  borderRadius: 2,
                  bgcolor: 'rgba(37, 194, 220, 0.14)',
                  border: '1px solid rgba(37, 194, 220, 0.35)'
                }}
              >
                <AdminPanelSettingsIcon sx={{ color: '#33d6e8', fontSize: 18 }} />
                <Typography variant="caption" color="#e0f2fe" fontWeight={600}>
                  Single Admin Login Portal
                </Typography>
              </Stack>

              {error && (
                <Alert severity="error" sx={{ width: '100%' }}>
                  {error}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
                <Stack spacing={2}>
                  <TextField
                    label="Admin Username / Email"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    fullWidth
                    required
                    placeholder="admin@hclquest.com"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonIcon sx={{ color: '#33d6e8' }} />
                        </InputAdornment>
                      )
                    }}
                  />

                  <TextField
                    label="Admin Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    fullWidth
                    required
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockIcon sx={{ color: '#33d6e8' }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword((prev) => !prev)}
                            edge="end"
                            aria-label="Toggle password visibility"
                          >
                            {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                          </IconButton>
                        </InputAdornment>
                      )
                    }}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    fullWidth
                    startIcon={<VerifiedUserIcon />}
                    sx={{
                      py: 1.35,
                      fontWeight: 700,
                      fontSize: '1rem',
                      boxShadow: '0 8px 20px rgba(37, 194, 220, 0.32)'
                    }}
                  >
                    Sign In as Admin
                  </Button>

                  <Button
                    type="button"
                    variant="outlined"
                    color="primary"
                    size="small"
                    fullWidth
                    onClick={handleFillDemo}
                  >
                    Auto-Fill Temporary Admin Credentials
                  </Button>
                </Stack>
              </Box>

              <Typography variant="caption" color="#94a3b8" textAlign="center">
                No external database • Offline-ready local storage &amp; Excel (.xlsx) export
              </Typography>
            </Stack>
          </Paper>
        </Container>
      </IonContent>
    </IonPage>
  );
};
