import React, { useMemo, useState } from 'react';
import { IonContent, IonPage } from '@ionic/react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import CoffeeIcon from '@mui/icons-material/Coffee';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import GroupsIcon from '@mui/icons-material/Groups';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { BrandHeader } from '../components/BrandHeader';
import { BREAK_ALERT_THRESHOLD_MINUTES } from '../config/authConfig';
import { DUMMY_EMPLOYEES } from '../data/employees';
import {
  clearAllAttendanceRecords,
  formatDateYmd,
  getLiveBreakMinutes,
  isBreakLimitExceeded,
  resetToSampleData
} from '../services/storageService';
import { AttendanceRecord } from '../types/attendance';

interface AdminDashboardPageProps {
  records: AttendanceRecord[];
  onRecordsChange: (updated: AttendanceRecord[]) => void;
  onAdminSignOut: () => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  records,
  onRecordsChange,
  onAdminSignOut
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showDirectory, setShowDirectory] = useState(false);

  const todayYmd = formatDateYmd(new Date());
  const now = new Date();

  const stats = useMemo(() => {
    const todayRecs = records.filter((r) => r.date === todayYmd);
    const activeLoggedIn = todayRecs.filter((r) => r.status === 'LOGGED_IN').length;
    const onBreak = todayRecs.filter((r) => r.status === 'ON_BREAK').length;
    const loggedOut = todayRecs.filter((r) => r.status === 'LOGGED_OUT').length;
    const breakAlerts = records.filter((r) => isBreakLimitExceeded(r, now));
    return {
      todayTotal: todayRecs.length,
      activeLoggedIn,
      onBreak,
      loggedOut,
      breakAlerts
    };
  }, [records, todayYmd]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.employeeCode.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.band.toLowerCase().includes(q) ||
        r.date.includes(q)
    );
  }, [records, searchQuery]);

  return (
    <IonPage>
      <BrandHeader
        subtitle="Admin Dashboard & Break >45m Reports"
        alertCount={stats.breakAlerts.length}
        onAdminSignOut={onAdminSignOut}
      />
      <IonContent className="hcl-gradient-content">
        <Container maxWidth="md" sx={{ py: 2.5, pb: 6 }}>
          <Stack spacing={2.25}>
            {/* KPI Summary Grid */}
            <Grid container spacing={1.5}>
              <Grid item xs={6} sm={3}>
                <Paper className="hcl-glass-card" sx={{ p: 2, textAlign: 'center' }}>
                  <LoginIcon sx={{ color: '#22c55e', fontSize: 26 }} />
                  <Typography variant="h5" fontWeight={800} color="#fff">
                    {stats.activeLoggedIn}
                  </Typography>
                  <Typography variant="caption" color="#cbd5e1">
                    Active Today
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="hcl-glass-card" sx={{ p: 2, textAlign: 'center' }}>
                  <CoffeeIcon sx={{ color: '#f59e0b', fontSize: 26 }} />
                  <Typography variant="h5" fontWeight={800} color="#fff">
                    {stats.onBreak}
                  </Typography>
                  <Typography variant="caption" color="#cbd5e1">
                    On Break Now
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="hcl-glass-card" sx={{ p: 2, textAlign: 'center' }}>
                  <LogoutIcon sx={{ color: '#38bdf8', fontSize: 26 }} />
                  <Typography variant="h5" fontWeight={800} color="#fff">
                    {stats.loggedOut}
                  </Typography>
                  <Typography variant="caption" color="#cbd5e1">
                    Logged Out Today
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper
                  className="hcl-glass-card"
                  sx={{
                    p: 2,
                    textAlign: 'center',
                    border: '1px solid rgba(245, 158, 11, 0.6)'
                  }}
                >
                  <WarningAmberIcon sx={{ color: '#f59e0b', fontSize: 26 }} />
                  <Typography variant="h5" fontWeight={800} color="#fbbf24">
                    {stats.breakAlerts.length}
                  </Typography>
                  <Typography variant="caption" color="#fde68a">
                    Break &gt; {BREAK_ALERT_THRESHOLD_MINUTES}m Alerts
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Admin Break > 45 Mins Alert Report */}
            <Paper
              className="hcl-glass-card"
              sx={{
                p: 2.5,
                border: '1px solid rgba(245, 158, 11, 0.55)',
                bgcolor: 'rgba(28, 18, 10, 0.45)'
              }}
            >
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <WarningAmberIcon sx={{ color: '#fbbf24' }} />
                  <Typography variant="subtitle1" fontWeight={800} color="#fde68a">
                    Admin Report: Employees Exceeding 45 Mins Daily Break
                  </Typography>
                </Stack>

                {stats.breakAlerts.length === 0 ? (
                  <Alert severity="success">
                    No employees have exceeded 45 minutes of daily break.
                  </Alert>
                ) : (
                  <Stack spacing={1.25}>
                    {stats.breakAlerts.map((rec) => {
                      const mins = getLiveBreakMinutes(rec, now);
                      const excess = mins - BREAK_ALERT_THRESHOLD_MINUTES;
                      return (
                        <Paper
                          key={`alert_${rec.id}`}
                          sx={{
                            p: 1.5,
                            bgcolor: 'rgba(2, 10, 34, 0.72)',
                            border: '1px solid rgba(245, 158, 11, 0.45)'
                          }}
                        >
                          <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent="space-between"
                            alignItems={{ sm: 'center' }}
                            spacing={1}
                          >
                            <Box>
                              <Typography variant="body1" fontWeight={700} color="#fff">
                                {rec.name} ({rec.employeeCode}) • Band {rec.band}
                              </Typography>
                              <Typography variant="caption" color="#cbd5e1" display="block">
                                {rec.date} ({rec.day}) • Phone: {rec.phoneNumber}
                              </Typography>
                              <Typography variant="caption" color="#93c5fd" display="block">
                                Breaks:{' '}
                                {rec.breaks
                                  .map((b) => `${b.breakStartTime} - ${b.breakEndTime ?? 'Ongoing'} (${b.durationMinutes}m)`)
                                  .join(' | ')}
                              </Typography>
                            </Box>

                            <Chip
                              icon={<WarningAmberIcon />}
                              label={`${mins} mins (+${excess}m over)`}
                              color="warning"
                              sx={{ fontWeight: 800 }}
                            />
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Stack>
                )}
              </Stack>
            </Paper>

            {/* Controls + Attendance Log */}
            <Paper className="hcl-glass-card" sx={{ p: 2.5 }}>
              <Stack spacing={2}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ sm: 'center' }}
                  spacing={1.25}
                >
                  <Typography variant="subtitle1" fontWeight={700} color="#fff">
                    Attendance Activity Log ({filteredRecords.length})
                  </Typography>

                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<GroupsIcon />}
                      onClick={() => setShowDirectory((v) => !v)}
                    >
                      {showDirectory ? 'Hide Directory' : 'Employee Directory'}
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<RefreshIcon />}
                      onClick={() => onRecordsChange(resetToSampleData())}
                    >
                      Reset Sample
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteSweepIcon />}
                      onClick={() => onRecordsChange(clearAllAttendanceRecords())}
                    >
                      Clear All
                    </Button>
                  </Stack>
                </Stack>

                {showDirectory && (
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: 'rgba(2, 10, 34, 0.72)',
                      border: '1px solid rgba(51, 214, 232, 0.3)'
                    }}
                  >
                    <Typography variant="caption" color="#67e8f9" fontWeight={700} display="block" mb={1}>
                      Pre-configured Employee Directory ({DUMMY_EMPLOYEES.length} Employees)
                    </Typography>
                    <Grid container spacing={1}>
                      {DUMMY_EMPLOYEES.map((emp) => (
                        <Grid item xs={12} sm={6} key={emp.employeeCode}>
                          <Typography variant="caption" color="#e2e8f0" display="block">
                            <strong>{emp.employeeCode}</strong> — {emp.name} ({emp.band}) • {emp.phoneNumber}
                          </Typography>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}

                <TextField
                  placeholder="Search by Employee Code, Name, Band, or Date (YYYY-MM-DD)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  size="small"
                  fullWidth
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: '#33d6e8' }} />
                      </InputAdornment>
                    )
                  }}
                />

                {filteredRecords.length === 0 ? (
                  <Typography variant="body2" color="#94a3b8" textAlign="center" py={2}>
                    No attendance records found. Use Gatekeeper tab to capture employee Login/Break/Logout.
                  </Typography>
                ) : (
                  <Stack spacing={1.25}>
                    {filteredRecords.map((rec) => {
                      const mins = getLiveBreakMinutes(rec, now);
                      const exceeded = isBreakLimitExceeded(rec, now);
                      return (
                        <Paper
                          key={rec.id}
                          sx={{
                            p: 1.75,
                            bgcolor: 'rgba(2, 10, 34, 0.65)',
                            border: '1px solid rgba(51, 214, 232, 0.22)'
                          }}
                        >
                          <Stack direction="row" spacing={1.5} alignItems="flex-start">
                            <Avatar
                              src={rec.photoDataUrl ?? undefined}
                              sx={{
                                width: 48,
                                height: 48,
                                bgcolor: '#0c358f',
                                border: '1px solid rgba(51, 214, 232, 0.45)',
                                fontWeight: 700
                              }}
                            >
                              {rec.name
                                .split(' ')
                                .map((p) => p[0])
                                .join('')
                                .slice(0, 2)}
                            </Avatar>

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                flexWrap="wrap"
                                gap={1}
                              >
                                <Typography variant="body1" fontWeight={700} color="#fff">
                                  {rec.name} ({rec.employeeCode})
                                </Typography>
                                <Stack direction="row" spacing={0.75}>
                                  <Chip label={`Band ${rec.band}`} size="small" color="primary" variant="outlined" />
                                  <Chip
                                    label={rec.status.replace(/_/g, ' ')}
                                    size="small"
                                    color={
                                      rec.status === 'LOGGED_IN'
                                        ? 'success'
                                        : rec.status === 'ON_BREAK'
                                          ? 'warning'
                                          : 'info'
                                    }
                                  />
                                </Stack>
                              </Stack>

                              <Typography variant="caption" color="#cbd5e1" display="block" mt={0.5}>
                                {rec.date} ({rec.day}) • Phone: {rec.phoneNumber}
                              </Typography>
                              <Typography variant="caption" color="#67e8f9" display="block">
                                In: {rec.loginTime} ({rec.loginLocation.addressLabel})
                              </Typography>
                              <Typography variant="caption" color={exceeded ? '#fbbf24' : '#94a3b8'} display="block">
                                Break: {mins} min(s) ({rec.breaks.length} session{rec.breaks.length === 1 ? '' : 's'})
                                {exceeded ? ' — EXCEEDS 45m!' : ''}
                                {rec.logoutTime ? ` • Out: ${rec.logoutTime}` : ''}
                              </Typography>
                            </Box>
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Stack>
                )}
              </Stack>
            </Paper>
          </Stack>
        </Container>
      </IonContent>
    </IonPage>
  );
};
