import React, { useEffect, useMemo, useState } from 'react';
import { IonContent, IonPage } from '@ionic/react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import BadgeIcon from '@mui/icons-material/Badge';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CoffeeIcon from '@mui/icons-material/Coffee';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import PhoneIcon from '@mui/icons-material/Phone';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import { BrandHeader } from '../components/BrandHeader';
import { CameraCaptureModal } from '../components/CameraCaptureModal';
import { BREAK_ALERT_THRESHOLD_MINUTES } from '../config/authConfig';
import { DUMMY_EMPLOYEES, findEmployeeByCode } from '../data/employees';
import { captureNativePhotoIfAvailable } from '../services/cameraService';
import { capturePreciseLocation } from '../services/locationService';
import {
  formatDateYmd,
  formatDayName,
  formatTimeDisplay,
  getLiveBreakMinutes,
  isBreakLimitExceeded,
  performEmployeeBreakToggle,
  performEmployeeLogin,
  performEmployeeLogout
} from '../services/storageService';
import { AttendanceRecord, GeoLocationRecord } from '../types/attendance';

interface GatekeeperPageProps {
  records: AttendanceRecord[];
  alertCount: number;
  onRecordsChange: (updated: AttendanceRecord[]) => void;
  onNavigateDashboard: () => void;
  onAdminSignOut: () => void;
}

export const GatekeeperPage: React.FC<GatekeeperPageProps> = ({
  records,
  alertCount,
  onRecordsChange,
  onNavigateDashboard,
  onAdminSignOut
}) => {
  const [employeeCode, setEmployeeCode] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoCapturedAt, setPhotoCapturedAt] = useState<string | null>(null);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [lastLocation, setLastLocation] = useState<GeoLocationRecord | null>(null);
  const [busyAction, setBusyAction] = useState<'login' | 'break' | 'logout' | null>(null);
  const [feedback, setFeedback] = useState<{ severity: 'success' | 'error' | 'warning' | 'info'; text: string } | null>(null);
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const matchedEmployee = useMemo(() => findEmployeeByCode(employeeCode), [employeeCode]);
  const todayYmd = formatDateYmd(clock);

  const todayRecord = useMemo(() => {
    if (!matchedEmployee) return undefined;
    return records.find(
      (r) =>
        r.employeeCode.toUpperCase() === matchedEmployee.employeeCode.toUpperCase() &&
        r.date === todayYmd
    );
  }, [records, matchedEmployee, todayYmd]);

  const liveBreakMins = todayRecord ? getLiveBreakMinutes(todayRecord, clock) : 0;
  const breakExceededToday = todayRecord ? isBreakLimitExceeded(todayRecord, clock) : false;

  const handleSelectEmployee = (code: string) => {
    setEmployeeCode(code);
    setFeedback(null);
    const existing = records.find(
      (r) => r.employeeCode.toUpperCase() === code.toUpperCase() && r.date === todayYmd
    );
    setPhotoDataUrl(existing?.photoDataUrl ?? null);
    setPhotoCapturedAt(existing?.photoCapturedAt ?? null);
  };

  const handleCapturePhoto = async () => {
    setFeedback(null);
    try {
      const nativePhoto = await captureNativePhotoIfAvailable();
      if (nativePhoto) {
        setPhotoDataUrl(nativePhoto.dataUrl);
        setPhotoCapturedAt(nativePhoto.capturedAt);
        return;
      }
      setCameraModalOpen(true);
    } catch {
      setCameraModalOpen(true);
    }
  };

  const handleLoginAction = async () => {
    if (!matchedEmployee) {
      setFeedback({ severity: 'error', text: 'Enter a valid Employee Code first (e.g. HCL1001).' });
      return;
    }

    if (!photoDataUrl) {
      setFeedback({
        severity: 'warning',
        text: 'Please capture the employee photo before clicking Login.'
      });
      await handleCapturePhoto();
      return;
    }

    setBusyAction('login');
    try {
      const location = await capturePreciseLocation();
      setLastLocation(location);
      const result = performEmployeeLogin(records, matchedEmployee, photoDataUrl, location, new Date());
      onRecordsChange(result.records);
      setFeedback({
        severity: result.ok ? 'success' : 'warning',
        text: result.message
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleBreakAction = async () => {
    if (!matchedEmployee) {
      setFeedback({ severity: 'error', text: 'Enter a valid Employee Code first.' });
      return;
    }

    setBusyAction('break');
    try {
      const location = await capturePreciseLocation();
      setLastLocation(location);
      const result = performEmployeeBreakToggle(records, matchedEmployee.employeeCode, location, new Date());
      onRecordsChange(result.records);
      const isAlert = Boolean(result.record?.breakLimitExceeded);
      setFeedback({
        severity: !result.ok ? 'warning' : isAlert ? 'warning' : 'info',
        text: result.message
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogoutAction = async () => {
    if (!matchedEmployee) {
      setFeedback({ severity: 'error', text: 'Enter a valid Employee Code first.' });
      return;
    }

    setBusyAction('logout');
    try {
      const location = await capturePreciseLocation();
      setLastLocation(location);
      const result = performEmployeeLogout(records, matchedEmployee.employeeCode, location, new Date());
      onRecordsChange(result.records);
      setFeedback({
        severity: result.ok ? 'success' : 'warning',
        text: result.message
      });
    } finally {
      setBusyAction(null);
    }
  };

  const currentStatus = todayRecord?.status ?? 'NOT_LOGGED_IN';

  return (
    <IonPage>
      <BrandHeader
        subtitle="Gatekeeper Attendance Terminal"
        alertCount={alertCount}
        onAlertClick={onNavigateDashboard}
        onAdminSignOut={onAdminSignOut}
      />
      <IonContent className="hcl-gradient-content">
        <Container maxWidth="md" sx={{ py: 2.5, pb: 6 }}>
          <Stack spacing={2.25}>
            {/* Live Date / Day / Clock Banner */}
            <Paper className="hcl-glass-card" sx={{ p: 2 }}>
              <Grid container spacing={1.5} alignItems="center">
                <Grid item xs={12} sm={6}>
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <AccessTimeIcon sx={{ color: '#33d6e8', fontSize: 28 }} />
                    <Box>
                      <Typography variant="h6" fontWeight={800} color="#fff" lineHeight={1.15}>
                        {formatTimeDisplay(clock)}
                      </Typography>
                      <Typography variant="caption" color="#bae6fd">
                        {formatDayName(clock)} • {todayYmd}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Stack direction="row" spacing={1} alignItems="center" justifyContent={{ sm: 'flex-end' }}>
                    <LocationOnIcon sx={{ color: '#33d6e8', fontSize: 20 }} />
                    <Typography variant="caption" color="#cbd5e1" noWrap>
                      {lastLocation ? lastLocation.addressLabel : 'GPS auto-captures on Login / Break / Logout'}
                    </Typography>
                  </Stack>
                </Grid>
              </Grid>
            </Paper>

            {feedback && (
              <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>
                {feedback.text}
              </Alert>
            )}

            {/* Employee Code Lookup & Quick Directory Chips */}
            <Paper className="hcl-glass-card" sx={{ p: 2.5 }}>
              <Stack spacing={2}>
                <Typography variant="subtitle1" fontWeight={700} color="#fff">
                  1. Enter Employee Code (Auto-fills Profile)
                </Typography>

                <TextField
                  label="Employee Code"
                  placeholder="Enter code e.g. HCL1001"
                  value={employeeCode}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setEmployeeCode(val);
                    setFeedback(null);
                    const emp = findEmployeeByCode(val);
                    if (emp) {
                      const rec = records.find(
                        (r) => r.employeeCode.toUpperCase() === emp.employeeCode.toUpperCase() && r.date === todayYmd
                      );
                      setPhotoDataUrl(rec?.photoDataUrl ?? null);
                      setPhotoCapturedAt(rec?.photoCapturedAt ?? null);
                    }
                  }}
                  fullWidth
                  InputProps={{
                    startAdornment: <BadgeIcon sx={{ color: '#33d6e8', mr: 1 }} />
                  }}
                />

                <Box>
                  <Typography variant="caption" color="#94a3b8" display="block" mb={0.75}>
                    Quick Select Employee IDs (Dummy Directory):
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {DUMMY_EMPLOYEES.map((emp) => {
                      const selected = matchedEmployee?.employeeCode === emp.employeeCode;
                      return (
                        <Chip
                          key={emp.employeeCode}
                          label={`${emp.employeeCode} • ${emp.name.split(' ')[0]}`}
                          size="small"
                          color={selected ? 'primary' : 'default'}
                          variant={selected ? 'filled' : 'outlined'}
                          onClick={() => handleSelectEmployee(emp.employeeCode)}
                          sx={{
                            borderColor: 'rgba(51, 214, 232, 0.35)',
                            color: selected ? '#021024' : '#e2e8f0',
                            fontWeight: selected ? 700 : 500
                          }}
                        />
                      );
                    })}
                  </Stack>
                </Box>

                <Divider sx={{ borderColor: 'rgba(51, 214, 232, 0.2)' }} />

                {/* Auto-filled Read-only Fields */}
                <Grid container spacing={1.5}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Employee Name"
                      value={matchedEmployee?.name ?? ''}
                      placeholder="Auto-captured"
                      fullWidth
                      InputProps={{
                        readOnly: true,
                        startAdornment: <PersonIcon sx={{ color: '#33d6e8', mr: 1 }} />
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Phone Number"
                      value={matchedEmployee?.phoneNumber ?? ''}
                      placeholder="Auto-captured"
                      fullWidth
                      InputProps={{
                        readOnly: true,
                        startAdornment: <PhoneIcon sx={{ color: '#33d6e8', mr: 1 }} />
                      }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={4}>
                    <TextField
                      label="Employee Band"
                      value={matchedEmployee?.band ?? ''}
                      placeholder="Band"
                      fullWidth
                      InputProps={{
                        readOnly: true,
                        startAdornment: <WorkspacePremiumIcon sx={{ color: '#33d6e8', mr: 1 }} />
                      }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={4}>
                    <TextField
                      label="Department"
                      value={matchedEmployee?.department ?? ''}
                      placeholder="Department"
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Login / Today Status"
                      value={
                        todayRecord
                          ? `${currentStatus.replace(/_/g, ' ')} (${todayRecord.loginTime})`
                          : matchedEmployee
                            ? 'NOT LOGGED IN'
                            : ''
                      }
                      placeholder="Status"
                      fullWidth
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>
                </Grid>

                {todayRecord && (
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: breakExceededToday ? 'rgba(245, 158, 11, 0.16)' : 'rgba(2, 10, 34, 0.55)',
                      border: `1px solid ${breakExceededToday ? '#f59e0b' : 'rgba(51, 214, 232, 0.25)'}`
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                      <Typography variant="body2" color="#e2e8f0">
                        Today&apos;s Break: <strong>{liveBreakMins} min(s)</strong> / {BREAK_ALERT_THRESHOLD_MINUTES} min limit
                        {todayRecord.logoutTime ? ` • Logged out at ${todayRecord.logoutTime}` : ''}
                      </Typography>
                      {breakExceededToday && (
                        <Chip
                          icon={<WarningAmberIcon />}
                          label=">45 MIN BREAK ALERT"
                          color="warning"
                          size="small"
                          sx={{ fontWeight: 700 }}
                        />
                      )}
                    </Stack>
                  </Box>
                )}
              </Stack>
            </Paper>

            {/* Photo Capture + 3 Gatekeeper Action Buttons */}
            <Paper className="hcl-glass-card" sx={{ p: 2.5 }}>
              <Stack spacing={2}>
                <Typography variant="subtitle1" fontWeight={700} color="#fff">
                  2. Capture Employee Photo &amp; Record Action
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
                  <Avatar
                    src={photoDataUrl ?? undefined}
                    variant="rounded"
                    sx={{
                      width: 96,
                      height: 96,
                      bgcolor: 'rgba(2, 10, 34, 0.8)',
                      border: '2px solid rgba(51, 214, 232, 0.45)'
                    }}
                  >
                    <CameraAltIcon sx={{ fontSize: 36, color: '#33d6e8' }} />
                  </Avatar>

                  <Stack spacing={1} sx={{ flex: 1, width: '100%' }}>
                    <Typography variant="body2" color="#cbd5e1">
                      {photoDataUrl
                        ? `Photo captured${photoCapturedAt ? ` at ${photoCapturedAt}` : ''}. Ready for gatekeeper log.`
                        : 'Capture employee photo at Login using device camera / webcam.'}
                    </Typography>
                    <Button
                      variant="outlined"
                      color="primary"
                      startIcon={<CameraAltIcon />}
                      onClick={handleCapturePhoto}
                      disabled={!matchedEmployee}
                    >
                      {photoDataUrl ? 'Retake Employee Photo' : 'Capture Employee Photo'}
                    </Button>
                  </Stack>
                </Stack>

                <Divider sx={{ borderColor: 'rgba(51, 214, 232, 0.2)' }} />

                {/* The 3 required buttons: Login, Break, Logout */}
                <Grid container spacing={1.5}>
                  <Grid item xs={12} sm={4}>
                    <Button
                      variant="contained"
                      color="success"
                      size="large"
                      fullWidth
                      startIcon={<LoginIcon />}
                      disabled={
                        !matchedEmployee ||
                        busyAction !== null ||
                        currentStatus === 'LOGGED_IN' ||
                        currentStatus === 'ON_BREAK' ||
                        currentStatus === 'LOGGED_OUT'
                      }
                      onClick={handleLoginAction}
                      sx={{ py: 1.5, fontWeight: 800 }}
                    >
                      {busyAction === 'login' ? 'Capturing...' : 'Login'}
                    </Button>
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <Button
                      variant="contained"
                      color="warning"
                      size="large"
                      fullWidth
                      startIcon={<CoffeeIcon />}
                      disabled={
                        !matchedEmployee ||
                        busyAction !== null ||
                        currentStatus === 'NOT_LOGGED_IN' ||
                        currentStatus === 'LOGGED_OUT'
                      }
                      onClick={handleBreakAction}
                      sx={{ py: 1.5, fontWeight: 800, color: '#021024' }}
                    >
                      {busyAction === 'break'
                        ? 'Capturing...'
                        : currentStatus === 'ON_BREAK'
                          ? 'End Break'
                          : 'Break'}
                    </Button>
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <Button
                      variant="contained"
                      color="error"
                      size="large"
                      fullWidth
                      startIcon={<LogoutIcon />}
                      disabled={
                        !matchedEmployee ||
                        busyAction !== null ||
                        currentStatus === 'NOT_LOGGED_IN' ||
                        currentStatus === 'LOGGED_OUT'
                      }
                      onClick={handleLogoutAction}
                      sx={{ py: 1.5, fontWeight: 800 }}
                    >
                      {busyAction === 'logout' ? 'Capturing...' : 'Logout'}
                    </Button>
                  </Grid>
                </Grid>

                {lastLocation && (
                  <Typography variant="caption" color="#67e8f9">
                    Last Captured Location: {lastLocation.addressLabel}
                  </Typography>
                )}
              </Stack>
            </Paper>
          </Stack>
        </Container>

        <CameraCaptureModal
          open={cameraModalOpen}
          employeeName={matchedEmployee ? `${matchedEmployee.name} (${matchedEmployee.employeeCode})` : ''}
          onClose={() => setCameraModalOpen(false)}
          onCapture={(dataUrl, capturedAt) => {
            setPhotoDataUrl(dataUrl);
            setPhotoCapturedAt(capturedAt);
            setCameraModalOpen(false);
          }}
        />
      </IonContent>
    </IonPage>
  );
};
