import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export interface CapturedPhotoResult {
  dataUrl: string;
  capturedAt: string;
}

/**
 * Captures an employee photo using native Capacitor Camera on Android/iOS.
 * On web, returns null so the UI opens the integrated live webcam / file capture modal.
 */
export async function captureNativePhotoIfAvailable(): Promise<CapturedPhotoResult | null> {
  if (!Capacitor.isNativePlatform()) {
    return null;
  }

  const photo = await Camera.getPhoto({
    quality: 75,
    allowEditing: false,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Camera,
    width: 640
  });

  if (!photo.dataUrl) {
    throw new Error('Camera did not return image data.');
  }

  return {
    dataUrl: photo.dataUrl,
    capturedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };
}

export function readImageFileAsDataUrl(file: File): Promise<CapturedPhotoResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Failed to read image file.'));
        return;
      }
      resolve({
        dataUrl: reader.result,
        capturedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
