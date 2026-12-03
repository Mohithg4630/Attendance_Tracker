import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  Alert
} from '@mui/material';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import CloseIcon from '@mui/icons-material/Close';
import hclLogo from '../assets/hcl-logo.png';
import { readImageFileAsDataUrl } from '../services/cameraService';

interface CameraCaptureModalProps {
  open: boolean;
  employeeName: string;
  onClose: () => void;
  onCapture: (dataUrl: string, capturedAt: string) => void;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  open,
  employeeName,
  onClose,
  onCapture
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Live webcam preview is unavailable in this browser. Use "Select / Capture Image" below.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        setCameraError(
          'Could not access webcam directly. Please allow camera permission or use "Select / Capture Image" below.'
        );
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open]);

  const handleSnap = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    const capturedAt = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    stopStream();
    onCapture(dataUrl, capturedAt);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await readImageFileAsDataUrl(file);
      stopStream();
      onCapture(res.dataUrl, res.capturedAt);
    } catch {
      setCameraError('Failed to read selected photo.');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        stopStream();
        onClose();
      }}
      fullWidth
      maxWidth="xs"
      PaperProps={{
        sx: {
          background: 'linear-gradient(155deg, #030d2b 0%, #09256e 60%, #148fa8 100%)',
          border: '1px solid rgba(51, 214, 232, 0.35)'
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
        <img src={hclLogo} alt="HCL Logo" width={34} height={34} className="hcl-logo-badge" />
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color="#fff">
            Capture Employee Photo
          </Typography>
          <Typography variant="caption" color="#bae6fd">
            {employeeName || 'Gatekeeper Verification'}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          {cameraError && (
            <Alert severity="info" sx={{ bgcolor: 'rgba(3, 13, 43, 0.7)', color: '#e0f2fe' }}>
              {cameraError}
            </Alert>
          )}

          <Box
            sx={{
              width: '100%',
              aspectRatio: '4 / 3',
              borderRadius: 2,
              overflow: 'hidden',
              bgcolor: 'rgba(2, 8, 27, 0.85)',
              border: '1px solid rgba(51, 214, 232, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: cameraReady ? 'block' : 'none'
              }}
            />
            {!cameraReady && (
              <Typography variant="body2" color="#94a3b8" textAlign="center" px={2}>
                {cameraError ? 'Use image upload / device camera below' : 'Initializing camera...'}
              </Typography>
            )}
          </Box>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            hidden
            onChange={handleFileChange}
          />

          <Button
            variant="outlined"
            color="primary"
            startIcon={<UploadFileIcon />}
            onClick={() => fileInputRef.current?.click()}
            fullWidth
          >
            Select / Capture Image File
          </Button>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button
          onClick={() => {
            stopStream();
            onClose();
          }}
          color="inherit"
          startIcon={<CloseIcon />}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSnap}
          variant="contained"
          color="primary"
          disabled={!cameraReady}
          startIcon={<CameraAltIcon />}
        >
          Snap Photo
        </Button>
      </DialogActions>
    </Dialog>
  );
};
