import { EmployeeProfile } from '../types/attendance';

/**
 * Static dummy employee directory (no backend database).
 * Entering any Employee Code automatically populates Name, Phone Number, Band, and Department.
 */
export const DUMMY_EMPLOYEES: EmployeeProfile[] = [
  {
    employeeCode: 'HCL1001',
    name: 'Aarav Sharma',
    phoneNumber: '+91 98765 43210',
    band: 'E2',
    department: 'Digital Engineering'
  },
  {
    employeeCode: 'HCL1002',
    name: 'Priya Nair',
    phoneNumber: '+91 98112 34567',
    band: 'E3',
    department: 'Cloud Operations'
  },
  {
    employeeCode: 'HCL1003',
    name: 'Rohan Verma',
    phoneNumber: '+91 99001 22334',
    band: 'E1',
    department: 'Quality Assurance'
  },
  {
    employeeCode: 'HCL1004',
    name: 'Sneha Iyer',
    phoneNumber: '+91 97410 55678',
    band: 'E4',
    department: 'Product Architecture'
  },
  {
    employeeCode: 'HCL1005',
    name: 'Karthik Reddy',
    phoneNumber: '+91 98490 11223',
    band: 'E2',
    department: 'Platform Security'
  },
  {
    employeeCode: 'HCL1006',
    name: 'Ananya Deshmukh',
    phoneNumber: '+91 98204 77889',
    band: 'B1',
    department: 'Enterprise Support'
  },
  {
    employeeCode: 'HCL1007',
    name: 'Vikramjit Singh',
    phoneNumber: '+91 98180 66554',
    band: 'E3',
    department: 'AI & Automation'
  },
  {
    employeeCode: 'HCL1008',
    name: 'Meera Krishnan',
    phoneNumber: '+91 94440 88990',
    band: 'E1',
    department: 'Frontend Delivery'
  },
  {
    employeeCode: 'HCL1009',
    name: 'Siddharth Joshi',
    phoneNumber: '+91 97654 33211',
    band: 'B2',
    department: 'Site Operations'
  },
  {
    employeeCode: 'HCL1010',
    name: 'Divya Menon',
    phoneNumber: '+91 98950 44321',
    band: 'E2',
    department: 'Data Engineering'
  }
];

export function findEmployeeByCode(code: string): EmployeeProfile | undefined {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return undefined;
  return DUMMY_EMPLOYEES.find((emp) => emp.employeeCode.toUpperCase() === normalized);
}
