import { AdminCredentials } from '../types/attendance';

/**
 * Single Admin Login configuration for HCL Quest Attendance software.
 * Update these credentials here once final admin login details are provided.
 */
export const ADMIN_AUTH_CONFIG: AdminCredentials = {
  username: 'admin@hclquest.com',
  password: 'HCLAdmin@2026',
  displayName: 'HCL Quest Admin',
  roleLabel: 'Admin / Gatekeeper Supervisor'
};

export const BREAK_ALERT_THRESHOLD_MINUTES = 45;
