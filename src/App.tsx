import React, { useMemo, useState } from 'react';
import { Redirect, Route, useHistory } from 'react-router-dom';
import {
  IonApp,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Badge, CssBaseline, ThemeProvider } from '@mui/material';
import BadgeIcon from '@mui/icons-material/Badge';
import DashboardIcon from '@mui/icons-material/Dashboard';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './theme/variables.css';

import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ExportPage } from './pages/ExportPage';
import { GatekeeperPage } from './pages/GatekeeperPage';
import { LoginPage } from './pages/LoginPage';
import {
  clearAdminSession,
  getAdminSession,
  isBreakLimitExceeded,
  loadAttendanceRecords,
  setAdminSession
} from './services/storageService';
import { hclMuiTheme } from './theme/muiTheme';
import { AttendanceRecord } from './types/attendance';

setupIonicReact({
  mode: 'md'
});

const AuthenticatedShell: React.FC<{
  records: AttendanceRecord[];
  onRecordsChange: (updated: AttendanceRecord[]) => void;
  onAdminSignOut: () => void;
}> = ({ records, onRecordsChange, onAdminSignOut }) => {
  const history = useHistory();

  const alertCount = useMemo(
    () => records.filter((r) => isBreakLimitExceeded(r)).length,
    [records]
  );

  const goDashboard = () => {
    history.push('/dashboard');
  };

  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route exact path="/gatekeeper">
          <GatekeeperPage
            records={records}
            alertCount={alertCount}
            onRecordsChange={onRecordsChange}
            onNavigateDashboard={goDashboard}
            onAdminSignOut={onAdminSignOut}
          />
        </Route>
        <Route exact path="/dashboard">
          <AdminDashboardPage
            records={records}
            onRecordsChange={onRecordsChange}
            onAdminSignOut={onAdminSignOut}
          />
        </Route>
        <Route exact path="/export">
          <ExportPage
            records={records}
            onNavigateDashboard={goDashboard}
            onAdminSignOut={onAdminSignOut}
          />
        </Route>
        <Route exact path="/">
          <Redirect to="/gatekeeper" />
        </Route>
        <Route>
          <Redirect to="/gatekeeper" />
        </Route>
      </IonRouterOutlet>

      <IonTabBar slot="bottom" className="hcl-tab-bar">
        <IonTabButton tab="gatekeeper" href="/gatekeeper">
          <BadgeIcon fontSize="small" />
          <IonLabel>Gatekeeper</IonLabel>
        </IonTabButton>
        <IonTabButton tab="dashboard" href="/dashboard">
          <Badge badgeContent={alertCount} color="warning" max={99}>
            <DashboardIcon fontSize="small" />
          </Badge>
          <IonLabel>Dashboard</IonLabel>
        </IonTabButton>
        <IonTabButton tab="export" href="/export">
          <FileDownloadIcon fontSize="small" />
          <IonLabel>Export Excel</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
};

export const App: React.FC = () => {
  const [adminUser, setAdminUser] = useState<string | null>(() => getAdminSession()?.username ?? null);
  const [records, setRecords] = useState<AttendanceRecord[]>(() => loadAttendanceRecords());

  const handleLoginSuccess = (username: string) => {
    setAdminSession(username);
    setAdminUser(username);
  };

  const handleSignOut = () => {
    clearAdminSession();
    setAdminUser(null);
  };

  return (
    <ThemeProvider theme={hclMuiTheme}>
      <CssBaseline />
      <IonApp>
        {!adminUser ? (
          <LoginPage onLoginSuccess={handleLoginSuccess} />
        ) : (
          <IonReactRouter>
            <AuthenticatedShell
              records={records}
              onRecordsChange={setRecords}
              onAdminSignOut={handleSignOut}
            />
          </IonReactRouter>
        )}
      </IonApp>
    </ThemeProvider>
  );
};

export default App;
