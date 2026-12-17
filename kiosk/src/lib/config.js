// Reztra Kiosk settings. KEY_SECRET MUST match the web app that generates device keys
// (Settings -> POS Devices) and the POS app. APP_TYPE 'kiosk' is sent on activation so the
// server only lets a KIOSK device key activate this app (POS keys are rejected, and vice-versa).
export const KEY_SECRET = 'change-me-reztra-device-key-secret-2026';
export const APP_VERSION = '1.0.0';
export const APP_TYPE = 'kiosk';
export const CLIENT = `android-kiosk ${APP_VERSION}`;
export const TIMEOUT_MS = 20000;

// return to the welcome screen after this long with no touch (self-service idle reset)
export const IDLE_RESET_MS = 60000;
