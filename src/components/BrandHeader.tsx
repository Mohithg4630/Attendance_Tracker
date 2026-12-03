import React from 'react';
import { IonHeader, IonToolbar } from '@ionic/react';
import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import hclLogo from '../assets/hcl-logo.png';

interface BrandHeaderProps {
  subtitle: string;
  alertCount: number;
  onAlertClick?: () => void;
  onAdminSignOut: () => void;
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({
  subtitle,
  alertCount,
  onAlertClick,
  onAdminSignOut
}) => {
  return (
    <IonHeader>
      <IonToolbar className="hcl-toolbar">
        <Box
          sx={{
            px: 1.5,
            py: 0.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
            <img
              src={hclLogo}
              alt="HCL Software"
              width={40}
              height={40}
              className="hcl-logo-badge"
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="subtitle1"
                fontWeight={700}
                color="#ffffff"
                noWrap
                sx={{ lineHeight: 1.2 }}
              >
                HCL Quest Attendance
              </Typography>
              <Typography variant="caption" color="#67e8f9" noWrap display="block">
                {subtitle}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.75} alignItems="center">
            {alertCount > 0 && (
              <Chip
                icon={<WarningAmberIcon sx={{ fontSize: 16 }} />}
                label={`${alertCount} >45m`}
                size="small"
                color="warning"
                onClick={onAlertClick}
                sx={{ fontWeight: 700, cursor: 'pointer' }}
              />
            )}
            <Tooltip title="Admin Sign Out">
              <IconButton
                size="small"
                onClick={onAdminSignOut}
                aria-label="Admin Sign Out"
                sx={{
                  color: '#e2e8f0',
                  border: '1px solid rgba(51, 214, 232, 0.3)',
                  bgcolor: 'rgba(12, 53, 143, 0.35)'
                }}
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>
      </IonToolbar>
    </IonHeader>
  );
};
