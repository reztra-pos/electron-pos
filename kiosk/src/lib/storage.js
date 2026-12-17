// Kiosk device registration (server address + device token) and screen preferences, in AsyncStorage.
// (The POS app keeps the token in the Android Keystore; a fixed, physically-controlled kiosk doesn't
//  need that extra native module, so everything is in AsyncStorage here.)
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_KEY = 'reztra.kiosk.device';

export async function loadDevice() {
  try {
    const v = await AsyncStorage.getItem(DEVICE_KEY);
    return v ? JSON.parse(v) : null;
  } catch { return null; }
}
export async function saveDevice(data) {
  try { await AsyncStorage.setItem(DEVICE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
}
export async function clearDevice() {
  try { await AsyncStorage.removeItem(DEVICE_KEY); } catch { /* nothing saved */ }
}

export async function getPref(key, fallback) {
  try { const v = await AsyncStorage.getItem(`reztra.${key}`); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
export async function setPref(key, value) {
  try { await AsyncStorage.setItem(`reztra.${key}`, JSON.stringify(value)); } catch { /* ignore */ }
}