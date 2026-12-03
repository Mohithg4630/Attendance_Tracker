import { describe, expect, it, beforeEach } from 'vitest';
import { findEmployeeByCode } from '../../data/employees';
import { buildAttendanceWorkbook, filterRecordsForExport } from '../excelService';
import {
  clearAllAttendanceRecords,
  performEmployeeBreakToggle,
  performEmployeeLogin,
  performEmployeeLogout
} from '../storageService';
import { GeoLocationRecord } from '../../types/attendance';

const mockLocation: GeoLocationRecord = {
  latitude: 12.971599,
  longitude: 77.594563,
  accuracyMeters: 10,
  addressLabel: 'HCL Quest Gate 1 [12.971599, 77.594563 (±10m)]',
  capturedAtIso: '2026-12-03T09:00:00.000Z'
};

describe('HCL Quest Attendance core workflows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('auto-populates employee profile from dummy directory by Employee Code', () => {
    const emp = findEmployeeByCode('hcl1001');
    expect(emp).toBeDefined();
    expect(emp?.name).toBe('Aarav Sharma');
    expect(emp?.band).toBe('E2');
    expect(emp?.phoneNumber).toContain('+91');
  });

  it('captures Login, Break > 45 mins alert, and Logout accurately', () => {
    const emp = findEmployeeByCode('HCL1001')!;
    let records = clearAllAttendanceRecords();

    const loginAt = new Date(2026, 11, 3, 9, 0, 0);
    const loginRes = performEmployeeLogin(records, emp, 'data:image/png;base64,abc', mockLocation, loginAt);
    expect(loginRes.ok).toBe(true);
    expect(loginRes.record?.day).toBe('Thursday');
    expect(loginRes.record?.status).toBe('LOGGED_IN');
    records = loginRes.records;

    const breakStartAt = new Date(2026, 11, 3, 13, 0, 0);
    const brkStartRes = performEmployeeBreakToggle(records, emp.employeeCode, mockLocation, breakStartAt);
    expect(brkStartRes.ok).toBe(true);
    expect(brkStartRes.record?.status).toBe('ON_BREAK');
    records = brkStartRes.records;

    // 52 minute break -> exceeds 45 minute daily threshold
    const breakEndAt = new Date(2026, 11, 3, 13, 52, 0);
    const brkEndRes = performEmployeeBreakToggle(records, emp.employeeCode, mockLocation, breakEndAt);
    expect(brkEndRes.ok).toBe(true);
    expect(brkEndRes.record?.totalBreakMinutes).toBe(52);
    expect(brkEndRes.record?.breakLimitExceeded).toBe(true);
    records = brkEndRes.records;

    const logoutAt = new Date(2026, 11, 3, 18, 0, 0);
    const logoutRes = performEmployeeLogout(records, emp.employeeCode, mockLocation, logoutAt);
    expect(logoutRes.ok).toBe(true);
    expect(logoutRes.record?.status).toBe('LOGGED_OUT');
    expect(logoutRes.record?.totalWorkedMinutes).toBe(488); // 9h span (540m) - 52m break
  });

  it('filters and generates multi-sheet Excel workbooks for Daily, Weekly, and Monthly exports', () => {
    const emp1 = findEmployeeByCode('HCL1001')!;
    const emp2 = findEmployeeByCode('HCL1002')!;
    let records = clearAllAttendanceRecords();

    records = performEmployeeLogin(records, emp1, null, mockLocation, new Date(2026, 11, 3, 9, 0, 0)).records;
    records = performEmployeeLogin(records, emp2, null, mockLocation, new Date(2026, 11, 2, 9, 0, 0)).records;

    const daily = filterRecordsForExport(records, {
      scope: 'daily',
      date: '2026-12-03',
      month: '2026-12',
      employeeCode: 'ALL'
    });
    expect(daily).toHaveLength(1);
    expect(daily[0].employeeCode).toBe('HCL1001');

    const weeklyForEmp2 = filterRecordsForExport(records, {
      scope: 'weekly',
      date: '2026-12-03',
      month: '2026-12',
      employeeCode: 'HCL1002'
    });
    expect(weeklyForEmp2).toHaveLength(1);

    const { workbook, filteredCount } = buildAttendanceWorkbook(records, {
      scope: 'monthly',
      date: '2026-12-03',
      month: '2026-12',
      employeeCode: 'ALL'
    });
    expect(filteredCount).toBe(2);
    expect(workbook.SheetNames).toEqual([
      'Attendance_Log',
      'Break_Over_45m_Report',
      'Break_Sessions',
      'Employee_Directory'
    ]);
  });
});
