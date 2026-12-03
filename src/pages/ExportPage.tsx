import React, { useMemo, useState } from 'react';
import { IonContent, IonPage } from '@ionic/react';
import {
  Alert,
  Box,
  Button,
  Container,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DateRangeIcon from '@mui/icons-material/DateRange';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import TableChartIcon from '@mui/icons-material/TableChart';
import TodayIcon from '@mui/icons-material/Today';
import { BrandHeader } from '../components/BrandHeader';
import { DUMMY_EMPLOYEES } from '../data/employees';
import {
  ExportScope,
  exportAttendanceToExcel,
  filterRecordsForExport,
  getWeekBounds
} from '../services/excelService';
import { formatDateYmd, isBreakLimitExceeded } from '../services/storageService';
import { AttendanceRecord } from '../types/attendance';

interface ExportPageProps {
  records: AttendanceRecord[];
  onNavigateDashboard: () => void;
  onAdminSignOut: () => void;
}

export const ExportPage: React.FC<ExportPageProps> = ({
  records,
  onNavigateDashboard,
  onAdminSignOut
}) => {
  const todayYmd = formatDateYmd(new Date());
  const currentMonth = todayYmd.slice(0, 7);

  const [scope, setScope] = useState<ExportScope>('daily');
  const [date, setDate] = useState(todayYmd);
  const [month, setMonth] = useState(currentMonth);
  const [employeeCode, setEmployeeCode] = useState('ALL');
  const [exportStatus, setExportStatus] = useState<{ severity: 'success' | 'error'; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  const alertCount = useMemo(
    () => records.filter((r) => isBreakLimitExceeded(r)).length,
    [records]
  );

  const previewRecords = useMemo(
    () =>
      filterRecordsForExport(records, {
        scope,
        date,
        month,
        employeeCode
      }),
    [records, scope, date, month, employeeCode]
  );

  const weekBounds = useMemo(() => getWeekBounds(date), [date]);

  const handleExport = async () => {
    setExporting(true);
    setExportStatus(null);
    try {
      const result = await exportAttendanceToExcel(records, {
        scope,
        date,
        month,
        employeeCode
      });
      setExportStatus({
        severity: 'success',
        text: `Excel exported: ${result.filename} (${result.exportedRows} attendance row(s), including Over-45m Break Report & Break Sessions sheets).`
      });
    } catch (err) {
      setExportStatus({
        severity: 'error',
        text: err instanceof Error ? err.message : 'Failed to generate Excel export.'
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <IonPage>
      <BrandHeader
        subtitle="Excel (.xlsx) Attendance Reports"
        alertCount={alertCount}
        onAlertClick={onNavigateDashboard}
        onAdminSignOut={onAdminSignOut}
      />
      <IonContent className="hcl-gradient-content">
        <Container maxWidth="md" sx={{ py: 2.5, pb: 6 }}>
          <Stack spacing={2.25}>
            <Paper className="hcl-glass-card" sx={{ p: 2.5 }}>
              <Stack spacing={2.25}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <TableChartIcon sx={{ color: '#33d6e8', fontSize: 28 }} />
                  <Box>
                    <Typography variant="subtitle1" fontWeight={800} color="#fff">
                      Export Employee Attendance to Excel
                    </Typography>
                    <Typography variant="caption" color="#bae6fd">
                      Daily (All Employees), Weekly (All / Particular Employee), Monthly (All / Particular Employee), or Complete Workbook
                    </Typography>
                  </Box>
                </Stack>

                <ToggleButtonGroup
                  value={scope}
                  exclusive
                  onChange={(_, val: ExportScope | null) => {
                    if (val) setScope(val);
                  }}
                  fullWidth
                  color="primary"
                >
                  <ToggleButton value="daily">
                    <TodayIcon sx={{ mr: 0.75, fontSize: 18 }} /> Daily
                  </ToggleButton>
                  <ToggleButton value="weekly">
                    <DateRangeIcon sx={{ mr: 0.75, fontSize: 18 }} /> Weekly
                  </ToggleButton>
                  <ToggleButton value="monthly">
                    <CalendarMonthIcon sx={{ mr: 0.75, fontSize: 18 }} /> Monthly
                  </ToggleButton>
                  <ToggleButton value="all">All Data</ToggleButton>
                </ToggleButtonGroup>

                <Grid container spacing={2}>
                  {(scope === 'daily' || scope === 'weekly') && (
                    <Grid item xs={12} sm={6}>
                      <TextField
                        type="date"
                        label={scope === 'daily' ? 'Select Date' : 'Select Any Date in Target Week'}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        fullWidth
                        InputLabelProps={{ shrink: true }}
                        helperText={
                          scope === 'weekly'
                            ? `Week range: ${weekBounds.startYmd} to ${weekBounds.endYmd}`
                            : undefined
                        }
                      />
                    </Grid>
                  )}

                  {scope === 'monthly' && (
                    <Grid item xs={12} sm={6}>
                      <TextField
                        type="month"
                        label="Select Month"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        fullWidth
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>
                  )}

                  {scope !== 'all' && (
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Employee Filter</InputLabel>
                        <Select
                          label="Employee Filter"
                          value={employeeCode}
                          onChange={(e) => setEmployeeCode(e.target.value)}
                        >
                          <MenuItem value="ALL">All Employees</MenuItem>
                          {DUMMY_EMPLOYEES.map((emp) => (
                            <MenuItem key={emp.employeeCode} value={emp.employeeCode}>
                              {emp.employeeCode} — {emp.name} ({emp.band})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                  )}
                </Grid>

                {exportStatus && (
                  <Alert severity={exportStatus.severity}>{exportStatus.text}</Alert>
                )}

                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'rgba(2, 10, 34, 0.65)',
                    border: '1px solid rgba(51, 214, 232, 0.25)'
                  }}
                >
                  <Typography variant="body2" color="#e2e8f0">
                    Matching Records Ready for Excel: <strong>{previewRecords.length}</strong>
                  </Typography>
                  <Typography variant="caption" color="#94a3b8" display="block">
                    Workbook includes 4 sheets: <strong>Attendance_Log</strong>,{' '}
                    <strong>Break_Over_45m_Report</strong>, <strong>Break_Sessions</strong>, and{' '}
                    <strong>Employee_Directory</strong>.
                  </Typography>
                </Box>

                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  fullWidth
                  startIcon={<FileDownloadIcon />}
                  disabled={exporting}
                  onClick={handleExport}
                  sx={{ py: 1.5, fontWeight: 800, fontSize: '1rem' }}
                >
                  {exporting ? 'Generating Excel (.xlsx)...' : 'Export to Excel (.xlsx)'}
                </Button>
              </Stack>
            </Paper>

            {/* Quick Preview of Filtered Records */}
            <Paper className="hcl-glass-card" sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="#67e8f9" mb={1.25}>
                Export Preview ({previewRecords.length} record{previewRecords.length === 1 ? '' : 's'})
              </Typography>
              {previewRecords.length === 0 ? (
                <Typography variant="body2" color="#94a3b8">
                  No records match the selected date/range/employee filter.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {previewRecords.slice(0, 10).map((rec) => (
                    <Box
                      key={`prev_${rec.id}`}
                      sx={{
                        p: 1.25,
                        borderRadius: 1.5,
                        bgcolor: 'rgba(2, 10, 34, 0.5)',
                        border: '1px solid rgba(51, 214, 232, 0.16)'
                      }}
                    >
                      <Typography variant="body2" fontWeight={600} color="#fff">
                        {rec.employeeCode} • {rec.name} ({rec.band}) — {rec.date} ({rec.day})
                      </Typography>
                      <Typography variant="caption" color="#cbd5e1">
                        In: {rec.loginTime} | Break: {rec.totalBreakMinutes}m
                        {rec.breakLimitExceeded ? ' (>45m ALERT)' : ''} | Out: {rec.logoutTime ?? 'Active'}
                      </Typography>
                    </Box>
                  ))}
                  {previewRecords.length > 10 && (
                    <Typography variant="caption" color="#94a3b8">
                      Showing first 10 of {previewRecords.length} records. All {previewRecords.length} rows will be exported.
                    </Typography>
                  )}
                </Stack>
              )}
            </Paper>
          </Stack>
        </Container>
      </IonContent>
    </IonPage>
  );
};
