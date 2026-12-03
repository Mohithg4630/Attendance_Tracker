import { execSync } from 'node:child_process';

console.log('Building HCL Quest Attendance software...');
execSync('npm run build', { stdio: 'inherit' });
console.log('Syncing Capacitor mobile platforms...');
execSync('npx cap sync', { stdio: 'inherit' });
console.log('Build and Capacitor sync completed.');
