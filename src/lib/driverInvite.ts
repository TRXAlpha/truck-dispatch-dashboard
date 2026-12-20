import type { Driver } from '../types';

/** Where drivers download the Android app. Override with VITE_DRIVER_APP_URL. */
export const DRIVER_APP_URL =
  (import.meta.env.VITE_DRIVER_APP_URL as string | undefined)?.trim() ||
  'https://github.com/TRXAlpha/truck-dispatch-dashboard/releases/latest';

/** The message a dispatcher sends a new driver. */
export function inviteMessage(driver: Driver, companyCode: string): string {
  const firstName = driver.name.trim().split(/\s+/)[0];
  return [
    `Hi ${firstName}, please install the TruckTrack driver app:`,
    DRIVER_APP_URL,
    '',
    `Sign in with company code ${companyCode} and your phone ${driver.phone}.`,
    'Allow location when the app asks. Your trips will show in the app.',
  ].join('\n');
}

