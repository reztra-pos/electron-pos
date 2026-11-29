# Reztra POS — Electron + React (Windows)

Desktop POS app: PIN login → POS main screen. React 19 + Vite, packaged with Electron.

## 1. Requirements (install once on Windows)
- **Node.js 20 LTS or newer** — https://nodejs.org (tick "Add to PATH")
- **Git** (optional) — https://git-scm.com
- **VS Code** (recommended) — https://code.visualstudio.com

Check in PowerShell:
```powershell
node -v
npm -v
```

## 2. Install
```powershell
cd reztra-pos
npm install
copy .env.example .env
```

## 3. Run in development
```powershell
npm run dev
```
Starts the Vite dev server and opens the Electron window with hot reload and DevTools.
Demo logins: **PIN 1234**, or **admin / admin**.

To work in a normal browser instead: `npm run dev:web` and open http://127.0.0.1:5173

## 4. Build the Windows installer (.exe)

Raise `"version"` in `package.json` first (e.g. `2.0.0` -> `2.1.0`): the installer is named after it and a higher
version upgrades the installed app cleanly.

### On Windows, signed (the normal way)
Needs the "Sign Solution EST" code-signing certificate installed on that PC.
```powershell
npm install
npm run dist          # production
npm run dist:trial    # testing build: stops working 7 days after it is built
```
Creates `release\Reztra POS Setup <version>.exe`.

### On Linux, unsigned (for testing)
`npm run dist` signs the installer, and signing only works on Windows. On Linux use the unsigned config:
```bash
node scripts/make-trial.mjs off && npx vite build && node scripts/protect.mjs && npx electron-builder --win -c eb-nosign.json
```
(For a testing build start with `node scripts/make-trial.mjs 7` instead.)
If it stops with a "wine" error, install Wine once:
`sudo dpkg --add-architecture i386 && sudo apt update && sudo apt install -y wine64 wine32`

### How the build works
1. `scripts/make-trial.mjs` - production (`off`) or testing (`7` days) build.
2. `vite build` - the React screen into `dist/`.
3. `scripts/protect.mjs` - obfuscates `electron/*.cjs` into `build/app-electron/` (this is what goes in the installer).
   A new file in `electron/` must show up in its list (`main  printer-routes.cjs` ...), otherwise the app fails at start
   with "Cannot find module".
4. `electron-builder --win` - the NSIS installer in `release/`.

### After installing, check once
- PIN login, place an order (KOT prints), Quick Invoice (invoice prints, ZATCA status shows).
- Main menu -> **Printers on this PC** -> Test print on each printer.

## Scripts
| Command            | What it does                                         |
|--------------------|------------------------------------------------------|
| `npm run dev`      | Vite + Electron with hot reload                      |
| `npm run dev:web`  | React only, in the browser                           |
| `npm run build`    | Build the React app into `dist/`                     |
| `npm start`        | Run Electron against the built `dist/`               |
| `npm run dist`     | Build + create the signed Windows installer in `release/` (Windows only) |
| `npm run dist:trial` | Same, as a 7-day testing build                     |

## Project structure
```
reztra-pos/
├─ electron/
│  ├─ main.cjs        Electron window, IPC handlers, startup
│  ├─ preload.cjs     window.electronAPI (device, auth, api, print, printers…)
│  ├─ api.cjs         Calls to the server API (device + user tokens)
│  ├─ crypto.cjs      Device key encrypt/decrypt (AES-256-GCM)
│  ├─ key-secret.cjs  Shared secret for device keys — change before shipping
│  ├─ device.cjs      Activation + encrypted device storage (DPAPI)
│  ├─ net-error.cjs   Readable network error messages
│  ├─ printer.cjs     Raw ESC/POS printing (network, Windows printer, shared printer), finding printers
│  ├─ printer-routes.cjs  This PC's own printer for invoice / bill / each kitchen (printers.json)
│  └─ trial.cjs       Testing builds (end date)
├─ scripts/          mock-api.mjs (test backend), make-key.mjs, mock-data.json
├─ docs/             DEVICE-AND-SYNC.md, API-CONTRACT.md
├─ src/
│  ├─ main.jsx        React entry
│  ├─ App.jsx         Routes: /login → /pos (HashRouter, works from file://)
│  ├─ session.js      Logged-in user + token
│  ├─ api/
│  │  ├─ client.js    Axios instance (base URL, token header, error messages)
│  │  └─ auth.js      PIN / password login (mock or real API)
│  └─ pages/
│     ├─ Activate.jsx First-run device activation
│     ├─ Login.jsx    PIN login screen
│     └─ PosMain.jsx  POS main screen
├─ index.html
├─ vite.config.js
├─ .env.example
├─ build/icon.png     app icon (replace with your logo, 512×512 PNG)
└─ package.json       scripts + electron-builder config
```

## Printers on this PC
Main menu -> **Printers on this PC**: Invoice, Bill / Draft and each kitchen's KOT (plus a default for this PC) can print
on this till's own printer instead of the one set in the web app:
- **Network** - IP + port, or **Search network** (finds printers on port 9100 in this PC's network)
- **Windows printer** - any printer installed in Windows (USB, Bluetooth, LPT...), raw ESC/POS, no sharing needed
- **Shared printer** - `//localhost/<share name>`
Not set = the printer from the web app. Saved in `%APPDATA%\Reztra POS\printers.json`, nothing changes on the server.

## Devices, offline mode and sync
First launch asks for a **device API key** from the web app. Data is stored in SQLite so the POS keeps
billing offline and uploads invoices when the connection is back.
See **docs/DEVICE-AND-SYNC.md** (flow, key format, PHP key generator, security) and
**docs/API-CONTRACT.md** (endpoints your backend must provide).

Try it without a backend:
```powershell
npm run mock-api      # in one terminal
npm run make-key      # copy the printed key
npm run dev           # paste the key, then PIN 1234
```

## Connecting your API
1. In `.env` set `VITE_API_URL` to your backend and `VITE_USE_MOCK=false`.
2. Login calls are in `src/api/auth.js` — adjust the URLs and response mapping to your backend.
3. Add more API files next to it (e.g. `src/api/menu.js`, `src/api/orders.js`) using the shared `api` client;
   the token is attached automatically and a 401 sends the user back to the login screen.

## Electron options (environment variables)
| Variable              | Effect                                                      |
|-----------------------|-------------------------------------------------------------|
| `POS_KIOSK=1`         | Full-screen kiosk mode (no Windows title bar or taskbar)     |
| `POS_FRAMELESS=1`     | Hide the Windows title bar; the login shows its own buttons |
| `POS_TERMINAL_ID=POS-02` | Terminal name shown on login and sent with PIN logins    |

Example (PowerShell): `$env:POS_KIOSK="1"; npm start`