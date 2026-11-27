// Safe bridge between Electron and React — available as window.electronAPI
const { contextBridge, ipcRenderer } = require("electron");

// unwrap { ok, data, error, code } from main.cjs into a normal promise.
// Errors are rejected as PLAIN objects { message, code, status, errors, network }: Electron's contextBridge copies
// only .message of an Error object, so the server's code / field errors / "offline" flag would be lost.
const call = (channel, ...args) => ipcRenderer.invoke(channel, ...args).then((r) => {
  if (r && r.ok === false) {
    // eslint-disable-next-line no-throw-literal
    throw { name: "ApiError", message: r.error, code: r.code || "", status: r.status || 0, errors: r.errors || null, network: !!r.network,
      toString() { return this.message; } };
  }
  return r && "data" in r ? r.data : r;
});
const on = (channel, cb) => {
  const listener = (_e, payload) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

contextBridge.exposeInMainWorld("electronAPI", {
  online: true,
  isFrameless: process.env.POS_FRAMELESS === "1",
  minimize: () => ipcRenderer.send("win:minimize"),
  maximize: () => ipcRenderer.send("win:maximize"),
  close: () => ipcRenderer.send("win:close"),
  getAppInfo: () => ipcRenderer.invoke("app:info"),
  // ask before the window closes (cashier with an open register). onRequest returns a function that stops asking.
  closeGuard: {
    onRequest: (cb) => { ipcRenderer.send("app:close-guard", true); const off = on("app:close-request", cb); return () => { off(); ipcRenderer.send("app:close-guard", false); }; },
    confirm: () => ipcRenderer.send("app:close-confirmed"),   // close the window now
  },
  trial: {
    get: () => call("app:trial"),                 // { enabled, until, days_left, hours_left, expired }
    onExpired: (cb) => on("trial:expired", cb),
  },

  device: {
    get: () => call("device:get"),
    preview: (key) => call("device:preview", key),
    activate: (key) => call("device:activate", key),
    check: () => call("device:check"),
    reset: () => call("device:reset"),
    onRevoked: (cb) => on("device:revoked", cb),
  },
  auth: {
    pin: (pin) => call("auth:pin", pin),
    password: (email, password) => call("auth:password", email, password),
    logout: () => call("auth:logout"),
    active: () => call("auth:active"),
    onSessionEnded: (cb) => on("session:ended", cb),
  },
  api: {
    call: (method, path, body, opts) => call("api:call", method, path, body, opts),
    newKey: () => call("api:newKey"),
  },
  print: {
    html: (html, opts) => call("print:html", html, opts),
    raw: (job) => call("print:raw", job),
    pdf: (html, opts) => call("print:pdf", html, opts),     // save an A4 PDF (asks where), returns { saved, path }
  },
  // this PC's own printer for invoice / bill / each kitchen (replaces the web app's printer on this till)
  printers: {
    routes: () => call("printers:routes"),                   // { default, "role:invoice", "role:bill", "role:kot:<id>" }
    set: (key, route) => call("printers:set", key, route),   // route null = use the web app's printer
    windows: () => call("printers:windows"),                 // printers installed in Windows (USB, Bluetooth, ...)
    scan: (opts) => call("printers:scan", opts),             // { networks, printers: [{ ip, port }] } on port 9100
    test: (route, label) => call("printers:test", route, label),
  },
});