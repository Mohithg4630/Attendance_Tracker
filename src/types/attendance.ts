export interface EmployeeProfile {
  employeeCode: string;
  name: string;
  phoneNumber: string;
  band: string;
  department: string;
}

export interface GeoLocationRecord {
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  addressLabel: string;
  capturedAtIso: string;
}

export interface BreakSession {
  id: string;
  breakStartIso: string;
  breakStartTime: string;
  breakStartLocation: GeoLocationRecord;
  breakEndIso: string | null;
  breakEndTime: string | null;
  breakEndLocation: GeoLocationRecord | null;
  durationMinutes: number;
}

export type AttendanceStatus = 'NOT_LOGGED_IN' | 'LOGGED_IN' | 'ON_BREAK' | 'LOGGED_OUT';

export interface AttendanceRecord {
  id: string;
  employeeCode: string;
  name: string;
  phoneNumber: string;
  band: string;
  department: string;
  date: string; // YYYY-MM-DD
  day: string;  // Monday, Tuesday, ...
  loginIso: string;
  loginTime: string;
  loginLocation: GeoLocationRecord;
  photoDataUrl: string | null;
  photoCapturedAt: string | null;
  breaks: BreakSession[];
  totalBreakMinutes: number;
  breakLimitExceeded: boolean; // true when totalBreakMinutes > 45
  logoutIso: string | null;
  logoutTime: string | null;
  logoutLocation: GeoLocationRecord | null;
  totalWorkedMinutes: number | null;
  status: AttendanceStatus;
}

export interface AdminCredentials {
  username: string;
  password: string;
  displayName: string;
  roleLabel: string;
}
