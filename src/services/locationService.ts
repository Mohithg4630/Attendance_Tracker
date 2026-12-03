import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { GeoLocationRecord } from '../types/attendance';

function formatCoordLabel(lat: number, lng: number, accuracy: number | null): string {
  const accPart = accuracy !== null ? ` (±${Math.round(accuracy)}m)` : '';
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}${accPart}`;
}

async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      }
    );
    window.clearTimeout(timer);
    if (!response.ok) return null;
    const data = (await response.json()) as { display_name?: string };
    if (data.display_name) {
      return data.display_name.split(',').slice(0, 3).join(',').trim();
    }
    return null;
  } catch {
    return null;
  }
}

async function getBrowserPosition(): Promise<{ latitude: number; longitude: number; accuracy: number | null }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? null
        });
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  });
}

export async function capturePreciseLocation(): Promise<GeoLocationRecord> {
  const capturedAtIso = new Date().toISOString();

  try {
    let latitude: number;
    let longitude: number;
    let accuracyMeters: number | null = null;

    if (Capacitor.isNativePlatform()) {
      const perm = await Geolocation.checkPermissions();
      if (perm.location !== 'granted') {
        await Geolocation.requestPermissions();
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
      latitude = pos.coords.latitude;
      longitude = pos.coords.longitude;
      accuracyMeters = pos.coords.accuracy ?? null;
    } else {
      const pos = await getBrowserPosition();
      latitude = pos.latitude;
      longitude = pos.longitude;
      accuracyMeters = pos.accuracy;
    }

    const coordText = formatCoordLabel(latitude, longitude, accuracyMeters);
    const placeName = await reverseGeocode(latitude, longitude);
    const addressLabel = placeName ? `${placeName} [${coordText}]` : `GPS: ${coordText}`;

    return {
      latitude,
      longitude,
      accuracyMeters,
      addressLabel,
      capturedAtIso
    };
  } catch {
    return {
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      addressLabel: 'Gate Terminal (GPS permission unavailable / offline fallback)',
      capturedAtIso
    };
  }
}
