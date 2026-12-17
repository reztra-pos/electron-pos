// Kiosk online API client. Reuses the POS device activation, but:
//  - sends app:'kiosk' on preview/activate so the server only accepts KIOSK device keys
//  - has NO cashier login: every call is device-authed (Bearer device_token)
//  - menu + order submit use kiosk endpoints (no payment)
import { Platform } from 'react-native';
import { loadDevice, saveDevice, clearDevice } from './storage';
import { decryptApiKey } from './crypto';
import { APP_VERSION, APP_TYPE, CLIENT, TIMEOUT_MS } from './config';
import { uuid } from './bytes';

export class ApiError extends Error {
    constructor(message, { status = 0, code = '', errors = null, network = false } = {}) {
        super(message);
        this.status = status; this.code = code; this.errors = errors; this.network = network;
    }
}

let device = null;
const handlers = { revoked: () => {} };
export const setHandlers = (h) => Object.assign(handlers, h);

export async function getDevice() {
    if (!device) device = await loadDevice();
    return device;
}

const netReason = (e) => (e?.name === 'AbortError' ? 'The server did not answer in time.' : 'Check the Wi-Fi / internet connection.');

async function fetchJson(url, { method = 'GET', headers = {}, body, timeout = TIMEOUT_MS } = {}) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
        const res = await fetch(url, { method, headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers }, body, signal: ctrl.signal });
        const text = await res.text().catch(() => '');
        let json = null; try { json = JSON.parse(text); } catch {}
        return { res, json, text };
    } finally { clearTimeout(t); }
}

// every kiosk call is device-authed
export async function request(method, path, body, { idempotencyKey = null, timeout = TIMEOUT_MS } = {}) {
    const d = await getDevice();
    if (!d) throw new ApiError('This kiosk is not activated.', { code: 'DEVICE_NOT_ACTIVATED' });
    const headers = { 'X-Device-Id': d.device_id, Authorization: `Bearer ${d.device_token}`, 'X-App': APP_TYPE };
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    let r;
    try {
        r = await fetchJson(`${d.url}${path}`, { method, headers, timeout, body: body != null && method !== 'GET' ? JSON.stringify(body) : undefined });
    } catch (e) { throw new ApiError(`No connection to the server. ${netReason(e)}`, { network: true, code: 'NETWORK' }); }
    const { res, json, text } = r;
    if (!res.ok || (json && json.success === false)) {
        const code = json?.code || '';
        const message = json?.message || `Server error (HTTP ${res.status}).`;
        if (res.status === 401 && /^DEVICE_/.test(code)) handlers.revoked(message);
        throw new ApiError(message, { status: res.status, code, errors: json?.errors || null });
    }
    return json && 'data' in json ? json.data : json;
}

export const newKey = () => uuid();

/* ---------------- device activation (kiosk) ---------------- */

export async function previewKey(apiKey) {
    const k = decryptApiKey(apiKey);
    const out = { device_id: k.device_id, device_name: '', outlet_id: k.outlet_id, outlet_name: '', expires: k.exp ? new Date(k.exp * 1000).toISOString() : null, checked: false };
    let r;
    try { r = await fetchJson(`${k.url}/v1/devices/preview`, { method: 'POST', timeout: 10000, body: JSON.stringify({ device_id: k.device_id, code: k.code, app: APP_TYPE }) }); }
    catch (e) { throw new Error(`Can't reach the server. ${netReason(e)}`); }
    const raw = r.json || {};
    if (r.res.status === 404 && !raw.code) return out;
    if (!r.res.ok) throw new Error(raw.message || `The server refused this key (HTTP ${r.res.status}).`);
    const b = 'data' in raw ? raw.data : raw;
    return { ...out, device_name: b.device?.name || '', outlet_name: b.outlet?.name || '', device_type: b.device?.type || '', access_days: b.access_days ?? null, checked: true };
}

export async function activate(apiKey, machine = {}) {
    const k = decryptApiKey(apiKey);
    let r;
    try {
        r = await fetchJson(`${k.url}/v1/devices/activate`, {
            method: 'POST', timeout: 15000,
            body: JSON.stringify({ device_id: k.device_id, code: k.code, app: APP_TYPE,
                machine: { hostname: machine.model || 'android-kiosk', platform: Platform.OS, arch: machine.manufacturer || '' }, app_version: APP_VERSION }),
        });
    } catch (e) { throw new Error(`Can't reach the server at ${k.url}. ${netReason(e)}`); }
    const raw = r.json || {};
    if (!r.res.ok) throw new Error(raw.message || `The server refused the activation (HTTP ${r.res.status}).`);
    const b = 'success' in raw && 'data' in raw ? raw.data : raw;
    if (!b.device_token) throw new Error('The server response is missing the device token.');
    const data = {
        url: k.url, device_id: k.device_id,
        device_name: b.device?.name || k.device_id,
        outlet_id: b.outlet?.id || k.outlet_id, outlet_name: b.outlet?.name || '',
        device_token: b.device_token, activated_at: new Date().toISOString(), access_until: b.access_until || null,
    };
    await saveDevice(data); device = data; return data;
}

export async function resetDevice() { await clearDevice(); device = null; }

export async function checkDevice() {
    if (!(await getDevice())) return { active: false };
    try { await request('GET', '/v1/ping', null, { timeout: 10000 }); return { active: true }; }
    catch (e) {
        if (/^DEVICE_/.test(e.code || '')) return { active: false, message: e.message };
        return { active: true, offline: !!e.network, message: e.message };
    }
}

/* ---------------- kiosk menu + order ---------------- */

/** outlet menu for the kiosk (device-authed, no cashier). Same shape as POS bootstrap. */
export async function loadMenu() {
    const d = await getDevice();
    const boot = await request('GET', '/v1/kiosk/menu', null, { timeout: 25000 });
    // images are served from <host>/images/... — strip the trailing /api off the device url
    if (boot && boot.settings) boot.settings.asset_base = (d?.url || '').replace(/\/api\/?$/, '');
    return boot;
}

/** submit a kiosk order. Returns { code, order_id }. No payment — the counter invoices it later. */
export async function submitOrder(payload, idempotencyKey) {
    return request('POST', '/v1/kiosk/orders', payload, { idempotencyKey });
}