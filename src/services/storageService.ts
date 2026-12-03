import { BREAK_ALERT_THRESHOLD_MINUTES } from '../config/authConfig';
import { DUMMY_EMPLOYEES } from '../data/employees';
import { AttendanceRecord, BreakSession, EmployeeProfile, GeoLocationRecord } from '../types/attendance';

const RECORDS_STORAGE_KEY = 'hcl_quest_attendance_records_v1';
const ADMIN_SESSION_KEY = 'hcl_quest_admin_session_v1';

export function formatDateYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDayName(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

export function formatTimeDisplay(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

export function getAdminSession(): { username: string; loggedInAt: string } | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? (JSON.parse(raw) as { username: string; loggedInAt: string }) : null;
  } catch {
    return null;
  }
}

export function setAdminSession(username: string): void {
  localStorage.setItem(
    ADMIN_SESSION_KEY,
    JSON.stringify({ username, loggedInAt: new Date().toISOString() })
  );
}

export function clearAdminSession(): void {
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

export function loadAttendanceRecords(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialSampleRecords();
      saveAttendanceRecords(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as AttendanceRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttendanceRecords(records: AttendanceRecord[]): void {
  localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
}

export function getLiveBreakMinutes(record: AttendanceRecord, now = new Date()): number {
  const completedMinutes = record.breaks.reduce((sum, b) => sum + (b.breakEndIso ? b.durationMinutes : 0), 0);
  const openBreak = record.breaks.find((b) => !b.breakEndIso);
  if (!openBreak) {
    return completedMinutes;
  }
  const elapsed = Math.max(0, Math.round((now.getTime() - new Date(openBreak.breakStartIso).getTime()) / 60000));
  return completedMinutes + elapsed;
}

export function isBreakLimitExceeded(record: AttendanceRecord, now = new Date()): boolean {
  return getLiveBreakMinutes(record, now) > BREAK_ALERT_THRESHOLD_MINUTES;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  record?: AttendanceRecord;
  records: AttendanceRecord[];
}

export function performEmployeeLogin(
  records: AttendanceRecord[],
  employee: EmployeeProfile,
  photoDataUrl: string | null,
  location: GeoLocationRecord,
  now = new Date()
): ActionResult {
  const dateStr = formatDateYmd(now);
  const existing = records.find(
    (r) => r.employeeCode.toUpperCase() === employee.employeeCode.toUpperCase() && r.date === dateStr
  );

  if (existing && (existing.status === 'LOGGED_IN' || existing.status === 'ON_BREAK')) {
    return {
      ok: false,
      message: `${employee.name} (${employee.employeeCode}) is already logged in today.`,
      records
    };
  }

  if (existing && existing.status === 'LOGGED_OUT') {
    return {
      ok: false,
      message: `${employee.name} (${employee.employeeCode}) has already completed shift logout for ${dateStr}.`,
      records
    };
  }

  const loginTime = formatTimeDisplay(now);
  const newRecord: AttendanceRecord = {
    id: `${employee.employeeCode}_${dateStr}_${now.getTime()}`,
    employeeCode: employee.employeeCode,
    name: employee.name,
    phoneNumber: employee.phoneNumber,
    band: employee.band,
    department: employee.department,
    date: dateStr,
    day: formatDayName(now),
    loginIso: now.toISOString(),
    loginTime,
    loginLocation: location,
    photoDataUrl,
    photoCapturedAt: photoDataUrl ? loginTime : null,
    breaks: [],
    totalBreakMinutes: 0,
    breakLimitExceeded: false,
    logoutIso: null,
    logoutTime: null,
    logoutLocation: null,
    totalWorkedMinutes: null,
    status: 'LOGGED_IN'
  };

  const updated = [newRecord, ...records];
  saveAttendanceRecords(updated);

  return {
    ok: true,
    message: `Login captured for ${employee.name} at ${loginTime} (${formatDayName(now)}).`,
    record: newRecord,
    records: updated
  };
}

export function performEmployeeBreakToggle(
  records: AttendanceRecord[],
  employeeCode: string,
  location: GeoLocationRecord,
  now = new Date()
): ActionResult {
  const dateStr = formatDateYmd(now);
  const normalizedCode = employeeCode.trim().toUpperCase();
  const idx = records.findIndex(
    (r) => r.employeeCode.toUpperCase() === normalizedCode && r.date === dateStr
  );

  if (idx === -1) {
    return {
      ok: false,
      message: `No active login found today for ${normalizedCode}. Please record Login first.`,
      records
    };
  }

  const current = records[idx];
  if (current.status === 'LOGGED_OUT') {
    return {
      ok: false,
      message: `${current.name} has already logged out for today.`,
      records
    };
  }

  const timeStr = formatTimeDisplay(now);
  let updatedRecord: AttendanceRecord;
  let message: string;

  if (current.status === 'LOGGED_IN') {
    const newBreak: BreakSession = {
      id: `brk_${now.getTime()}`,
      breakStartIso: now.toISOString(),
      breakStartTime: timeStr,
      breakStartLocation: location,
      breakEndIso: null,
      breakEndTime: null,
      breakEndLocation: null,
      durationMinutes: 0
    };
    updatedRecord = {
      ...current,
      breaks: [...current.breaks, newBreak],
      status: 'ON_BREAK'
    };
    message = `Break started for ${current.name} at ${timeStr}.`;
  } else {
    // End active break
    const breaks = current.breaks.map((b, i) => {
      if (i !== current.breaks.length - 1 || b.breakEndIso) return b;
      const mins = Math.max(
        1,
        Math.round((now.getTime() - new Date(b.breakStartIso).getTime()) / 60000)
      );
      return {
        ...b,
        breakEndIso: now.toISOString(),
        breakEndTime: timeStr,
        breakEndLocation: location,
        durationMinutes: mins
      };
    });
    const totalBreakMinutes = breaks.reduce((sum, b) => sum + b.durationMinutes, 0);
    const exceeded = totalBreakMinutes > BREAK_ALERT_THRESHOLD_MINUTES;
    updatedRecord = {
      ...current,
      breaks,
      totalBreakMinutes,
      breakLimitExceeded: exceeded,
      status: 'LOGGED_IN'
    };
    message = exceeded
      ? `Break ended for ${current.name} (${totalBreakMinutes} mins total — EXCEEDS 45 min limit! Admin alert logged).`
      : `Break ended for ${current.name} at ${timeStr}. Total break today: ${totalBreakMinutes} mins.`;
  }

  const updated = records.map((r, i) => (i === idx ? updatedRecord : r));
  saveAttendanceRecords(updated);

  return {
    ok: true,
    message,
    record: updatedRecord,
    records: updated
  };
}

export function performEmployeeLogout(
  records: AttendanceRecord[],
  employeeCode: string,
  location: GeoLocationRecord,
  now = new Date()
): ActionResult {
  const dateStr = formatDateYmd(now);
  const normalizedCode = employeeCode.trim().toUpperCase();
  const idx = records.findIndex(
    (r) => r.employeeCode.toUpperCase() === normalizedCode && r.date === dateStr
  );

  if (idx === -1) {
    return {
      ok: false,
      message: `No active login found today for ${normalizedCode}. Please record Login first.`,
      records
    };
  }

  const current = records[idx];
  if (current.status === 'LOGGED_OUT') {
    return {
      ok: false,
      message: `${current.name} is already logged out for today.`,
      records
    };
  }

  const logoutTime = formatTimeDisplay(now);
  // Close any open break automatically on logout
  const closedBreaks = current.breaks.map((b) => {
    if (b.breakEndIso) return b;
    const mins = Math.max(
      1,
      Math.round((now.getTime() - new Date(b.breakStartIso).getTime()) / 60000)
    );
    return {
      ...b,
      breakEndIso: now.toISOString(),
      breakEndTime: logoutTime,
      breakEndLocation: location,
      durationMinutes: mins
    };
  });

  const totalBreakMinutes = closedBreaks.reduce((sum, b) => sum + b.durationMinutes, 0);
  const breakLimitExceeded = totalBreakMinutes > BREAK_ALERT_THRESHOLD_MINUTES;
  const totalSpanMins = Math.max(
    1,
    Math.round((now.getTime() - new Date(current.loginIso).getTime()) / 60000)
  );
  const totalWorkedMinutes = Math.max(0, totalSpanMins - totalBreakMinutes);

  const updatedRecord: AttendanceRecord = {
    ...current,
    breaks: closedBreaks,
    totalBreakMinutes,
    breakLimitExceeded,
    logoutIso: now.toISOString(),
    logoutTime,
    logoutLocation: location,
    totalWorkedMinutes,
    status: 'LOGGED_OUT'
  };

  const updated = records.map((r, i) => (i === idx ? updatedRecord : r));
  saveAttendanceRecords(updated);

  return {
    ok: true,
    message: `Logout captured for ${current.name} at ${logoutTime}. Worked: ${Math.floor(totalWorkedMinutes / 60)}h ${totalWorkedMinutes % 60}m.`,
    record: updatedRecord,
    records: updated
  };
}

export function resetToSampleData(): AttendanceRecord[] {
  const seeded = createInitialSampleRecords();
  saveAttendanceRecords(seeded);
  return seeded;
}

export function clearAllAttendanceRecords(): AttendanceRecord[] {
  saveAttendanceRecords([]);
  return [];
}

/**
 * Creates realistic pre-populated dummy attendance records for recent days and today
 * so Admin Dashboard, Break >45 min alerts, and Daily/Weekly/Monthly Excel exports work immediately.
 * Leaves HCL1001..HCL1007 free today for live Gatekeeper entry testing.
 */
export function createInitialSampleRecords(referenceDate = new Date()): AttendanceRecord[] {
  const mkDate = (daysAgo: number, hour: number, minute: number): Date => {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  const makeLoc = (label: string, lat: number, lng: number, iso: string): GeoLocationRecord => ({
    latitude: lat,
    longitude: lng,
    accuracyMeters: 12,
    addressLabel: `${label} [${lat.toFixed(6)}, ${lng.toFixed(6)} (±12m)]`,
    capturedAtIso: iso
  });

  const buildCompleteDay = (
    empIndex: number,
    daysAgo: number,
    inH: number,
    inM: number,
    brkStartH: number,
    brkStartM: number,
    brkMins: number,
    outH: number,
    outM: number,
    activeToday = false
  ): AttendanceRecord => {
    const emp = DUMMY_EMPLOYEES[empIndex];
    const loginDt = mkDate(daysAgo, inH, inM);
    const dateStr = formatDateYmd(loginDt);
    const dayStr = formatDayName(loginDt);
    const brkStartDt = mkDate(daysAgo, brkStartH, brkStartM);
    const brkEndDt = new Date(brkStartDt.getTime() + brkMins * 60000);
    const logoutDt = mkDate(daysAgo, outH, outM);

    const loginLoc = makeLoc('HCL Tech Park Main Gate, Bengaluru', 12.971599, 77.594563, loginDt.toISOString());
    const brkLoc = makeLoc('HCL Quest Cafeteria Wing B', 12.971821, 77.594912, brkStartDt.toISOString());
    const outLoc = makeLoc('HCL Tech Park Exit Gate 2', 12.971510, 77.594490, logoutDt.toISOString());

    const totalWorked = activeToday
      ? null
      : Math.max(0, Math.round((logoutDt.getTime() - loginDt.getTime()) / 60000) - brkMins);

    return {
      id: `${emp.employeeCode}_${dateStr}_seed`,
      employeeCode: emp.employeeCode,
      name: emp.name,
      phoneNumber: emp.phoneNumber,
      band: emp.band,
      department: emp.department,
      date: dateStr,
      day: dayStr,
      loginIso: loginDt.toISOString(),
      loginTime: formatTimeDisplay(loginDt),
      loginLocation: loginLoc,
      photoDataUrl: null,
      photoCapturedAt: formatTimeDisplay(loginDt),
      breaks: [
        {
          id: `brk_seed_${emp.employeeCode}_${dateStr}`,
          breakStartIso: brkStartDt.toISOString(),
          breakStartTime: formatTimeDisplay(brkStartDt),
          breakStartLocation: brkLoc,
          breakEndIso: brkEndDt.toISOString(),
          breakEndTime: formatTimeDisplay(brkEndDt),
          breakEndLocation: brkLoc,
          durationMinutes: brkMins
        }
      ],
      totalBreakMinutes: brkMins,
      breakLimitExceeded: brkMins > BREAK_ALERT_THRESHOLD_MINUTES,
      logoutIso: activeToday ? null : logoutDt.toISOString(),
      logoutTime: activeToday ? null : formatTimeDisplay(logoutDt),
      logoutLocation: activeToday ? null : outLoc,
      totalWorkedMinutes: totalWorked,
      status: activeToday ? 'LOGGED_IN' : 'LOGGED_OUT'
    };
  };

  return [
    // Today (HCL1008 & HCL1009 & HCL1010 seeded; HCL1001-HCL1007 open for live demo!)
    buildCompleteDay(7, 0, 9, 5, 13, 0, 30, 18, 15, true),
    buildCompleteDay(8, 0, 8, 52, 13, 10, 58, 18, 5, true), // >45 min break today!
    buildCompleteDay(9, 0, 9, 15, 13, 30, 52, 18, 25, false), // >45 min break & logged out today
    // Past days this week & month
    buildCompleteDay(0, 1, 9, 2, 13, 15, 35, 18, 10, false),
    buildCompleteDay(1, 1, 9, 12, 13, 0, 55, 18, 30, false), // >45 min break
    buildCompleteDay(2, 1, 8, 58, 13, 20, 28, 17, 55, false),
    buildCompleteDay(0, 2, 9, 8, 13, 10, 40, 18, 20, false),
    buildCompleteDay(3, 2, 9, 0, 13, 5, 62, 18, 40, false), // >45 min break
    buildCompleteDay(4, 3, 9, 18, 13, 30, 30, 18, 15, false)
  ];
}
