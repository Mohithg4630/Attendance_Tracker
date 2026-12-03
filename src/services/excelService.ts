import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as XLSX from 'xlsx';
import { DUMMY_EMPLOYEES } from '../data/employees';
import { AttendanceRecord } from '../types/attendance';
import { formatDateYmd, getLiveBreakMinutes, isBreakLimitExceeded } from './storageService';

export type ExportScope = 'daily' | 'weekly' | 'monthly' | 'all';

export interface ExportOptions {
  scope: ExportScope;
  date: string;         // YYYY-MM-DD (used for daily & weekly anchor)
  month: string;        // YYYY-MM (used for monthly)
  employeeCode: string; // 'ALL' or specific code
}

export function getWeekBounds(anchorYmd: string): { startYmd: string; endYmd: string } {
  const [y, m, d] = anchorYmd.split('-').map(Number);
  const anchor = new Date(y, (m || 1) - 1, d || 1);
  const dayOfWeek = anchor.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    startYmd: formatDateYmd(monday),
    endYmd: formatDateYmd(sunday)
  };
}

export function filterRecordsForExport(
  records: AttendanceRecord[],
  options: ExportOptions
): AttendanceRecord[] {
  const codeFilter = options.employeeCode.trim().toUpperCase();

  return records.filter((rec) => {
    if (options.scope !== 'daily' && codeFilter && codeFilter !== 'ALL') {
      if (rec.employeeCode.toUpperCase() !== codeFilter) return false;
    }

    if (options.scope === 'daily') {
      if (codeFilter && codeFilter !== 'ALL' && rec.employeeCode.toUpperCase() !== codeFilter) {
        return false;
      }
      return rec.date === options.date;
    }

    if (options.scope === 'weekly') {
      const { startYmd, endYmd } = getWeekBounds(options.date);
      return rec.date >= startYmd && rec.date <= endYmd;
    }

    if (options.scope === 'monthly') {
      return rec.date.startsWith(options.month);
    }

    return true;
  });
}

export function buildAttendanceWorkbook(
  records: AttendanceRecord[],
  options: ExportOptions
): { workbook: XLSX.WorkBook; filteredCount: number; filename: string } {
  const filtered = filterRecordsForExport(records, options);
  const now = new Date();

  const summaryRows = filtered.map((rec) => {
    const breakMins = getLiveBreakMinutes(rec, now);
    const exceeded = isBreakLimitExceeded(rec, now);
    const breakLocations = rec.breaks
      .map((b, idx) => `B${idx + 1}: ${b.breakStartTime}-${b.breakEndTime ?? 'Active'} (${b.breakStartLocation.addressLabel})`)
      .join(' | ');

    const workedHours =
      rec.totalWorkedMinutes !== null
        ? `${Math.floor(rec.totalWorkedMinutes / 60)}h ${rec.totalWorkedMinutes % 60}m`
        : rec.status === 'LOGGED_OUT'
          ? '0h 0m'
          : 'In Progress';

    return {
      'Employee Code': rec.employeeCode,
      'Employee Name': rec.name,
      'Phone Number': rec.phoneNumber,
      'Employee Band': rec.band,
      Department: rec.department,
      Date: rec.date,
      Day: rec.day,
      'Login Time': rec.loginTime,
      'Login Location': rec.loginLocation.addressLabel,
      'Photo Captured': rec.photoDataUrl ? 'Yes' : 'Recorded at Gate',
      'Photo Timestamp': rec.photoCapturedAt ?? rec.loginTime,
      'Break Count': rec.breaks.length,
      'Total Break (Mins)': breakMins,
      'Break > 45 Mins Alert': exceeded ? 'YES - EXCEEDED' : 'No',
      'Break Details & Locations': breakLocations || 'No Breaks',
      'Logout Time': rec.logoutTime ?? 'Still Active',
      'Logout Location': rec.logoutLocation?.addressLabel ?? 'Not Logged Out',
      'Total Worked Hours': workedHours,
      Status: rec.status
    };
  });

  const exceededRows = filtered
    .filter((rec) => isBreakLimitExceeded(rec, now))
    .map((rec) => {
      const breakMins = getLiveBreakMinutes(rec, now);
      return {
        'Employee Code': rec.employeeCode,
        'Employee Name': rec.name,
        'Phone Number': rec.phoneNumber,
        Band: rec.band,
        Date: rec.date,
        Day: rec.day,
        'Total Break (Mins)': breakMins,
        'Excess Over 45m (Mins)': Math.max(0, breakMins - 45),
        'Break Sessions': rec.breaks
          .map((b) => `${b.breakStartTime} to ${b.breakEndTime ?? 'Ongoing'} (${b.durationMinutes}m)`)
          .join('; '),
        'Login Time': rec.loginTime,
        'Logout Time': rec.logoutTime ?? 'Active'
      };
    });

  const breakSessionRows = filtered.flatMap((rec) =>
    rec.breaks.map((b, idx) => ({
      'Employee Code': rec.employeeCode,
      'Employee Name': rec.name,
      Date: rec.date,
      Day: rec.day,
      'Break #': idx + 1,
      'Break Start Time': b.breakStartTime,
      'Break Start Location': b.breakStartLocation.addressLabel,
      'Break End Time': b.breakEndTime ?? 'Ongoing',
      'Break End Location': b.breakEndLocation?.addressLabel ?? 'Ongoing',
      'Duration (Mins)': b.durationMinutes
    }))
  );

  const directoryRows = DUMMY_EMPLOYEES.map((emp) => ({
    'Employee Code': emp.employeeCode,
    Name: emp.name,
    'Phone Number': emp.phoneNumber,
    Band: emp.band,
    Department: emp.department
  }));

  const workbook = XLSX.utils.book_new();
  const summarySheet = XLSX.utils.json_to_sheet(
    summaryRows.length > 0
      ? summaryRows
      : [{ Info: 'No attendance records found for the selected filter criteria.' }]
  );
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Attendance_Log');

  const exceededSheet = XLSX.utils.json_to_sheet(
    exceededRows.length > 0
      ? exceededRows
      : [{ Info: 'No employees exceeded 45 minutes of daily break in this selection.' }]
  );
  XLSX.utils.book_append_sheet(workbook, exceededSheet, 'Break_Over_45m_Report');

  const breakSheet = XLSX.utils.json_to_sheet(
    breakSessionRows.length > 0
      ? breakSessionRows
      : [{ Info: 'No break sessions recorded in this selection.' }]
  );
  XLSX.utils.book_append_sheet(workbook, breakSheet, 'Break_Sessions');

  const directorySheet = XLSX.utils.json_to_sheet(directoryRows);
  XLSX.utils.book_append_sheet(workbook, directorySheet, 'Employee_Directory');

  const tag =
    options.scope === 'daily'
      ? `Daily_${options.date}_${options.employeeCode}`
      : options.scope === 'weekly'
        ? `Weekly_${options.date}_${options.employeeCode}`
        : options.scope === 'monthly'
          ? `Monthly_${options.month}_${options.employeeCode}`
          : 'All_Attendance';

  const filename = `HCL_Quest_${tag}.xlsx`;
  return { workbook, filteredCount: filtered.length, filename };
}

export async function exportAttendanceToExcel(
  records: AttendanceRecord[],
  options: ExportOptions
): Promise<{ filename: string; exportedRows: number; savedPath?: string }> {
  const { workbook, filteredCount, filename } = buildAttendanceWorkbook(records, options);

  if (Capacitor.isNativePlatform()) {
    const base64Data = XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' }) as string;
    const writeRes = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache
    });
    await Share.share({
      title: 'HCL Quest Attendance Export',
      text: `Exported ${filteredCount} attendance record(s) in Excel format.`,
      url: writeRes.uri,
      dialogTitle: 'Share or Save Attendance Excel'
    });
    return { filename, exportedRows: filteredCount, savedPath: writeRes.uri };
  }

  XLSX.writeFile(workbook, filename);
  return { filename, exportedRows: filteredCount };
}
