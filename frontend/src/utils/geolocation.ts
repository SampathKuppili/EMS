/**
 * Geolocation Utility for Attendance Check-in
 * Captures high-accuracy GPS coordinates from the user's browser.
 */

export interface CapturedLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

/**
 * Attempts to capture exact GPS coordinates using the browser Geolocation API.
 * Uses high accuracy mode (GPS / Wi-Fi triangulation).
 * Gracefully returns null if denied or unavailable within timeout.
 */
export const captureExactLocation = (timeoutMs: number = 8000): Promise<CapturedLocation | null> => {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by this browser.');
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(7)),
          longitude: Number(position.coords.longitude.toFixed(7)),
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        console.warn('Geolocation capture failed or was denied:', error.message);
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 0,
      }
    );
  });
};

/**
 * Generates a direct Google Maps URL for a given latitude and longitude.
 */
export const getGoogleMapsUrl = (
  latitude: number | string,
  longitude: number | string
): string => {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
};
