# Reztra Kiosk (Android)

Self-service ordering kiosk for Reztra POS. Customers browse the menu, customize,
and place an order — **no payment**. The order gets a **code**; the cashier enters
that code at the counter and invoices it (it shows in the POS under a new **Kiosk**
tab next to Self / Online orders).

Built as a separate app from the POS, reusing the POS app's catalog, theme and
**device-key activation** — but a kiosk only accepts a **Kiosk** device key.

## Customer flow
1. **Welcome** — outlet name/details, Reztra footer, choose **English / العربية**.
2. **Menu** — categories + **Veg / Beverages / Offers / Combo** filters + search; tap an
   item (variations, combo options, add-ons, quantity) → **Add**.
3. **Floating cart** → review → **Proceed**.
4. **Dine In / Take Away** → optional **name + phone** (or continue walk-in).
5. **Order code** shown full-screen. Idle resets back to Welcome.

## This package = Phase 1 (the app UI + flow)
The JS app is complete and reuses your real catalog model. It talks to these
endpoints (added in Phase 3 on the server):

| Call | Endpoint | Auth |
|------|----------|------|
| Activate (kiosk) | `POST /v1/devices/preview`, `POST /v1/devices/activate` — body includes `app:"kiosk"` | device key |
| Menu | `GET /v1/kiosk/menu` (same shape as POS bootstrap) | device token |
| Submit order | `POST /v1/kiosk/orders` → `{ code }` | device token |

`src/lib/config.js` → set **KEY_SECRET** to the SAME secret as the POS app and the
web app that generates device keys.

## Turning this into a buildable APK
This folder has the JS + configs. It needs a React Native **android/** project:

1. Copy the `android/` folder from your **POS** native app into this `kiosk/` folder.
2. In `android/app/build.gradle` set a new `applicationId`, e.g. `com.reztra.kiosk`.
3. In `android/app/src/main/res/values/strings.xml` set `app_name` to **Reztra Kiosk**.
4. Make sure `app.json` → `"name": "ReztraKiosk"` matches `MainActivity.getMainComponentName()`.
5. `npm install` then `npm run android` (USB device) or `npm run build:apk`.

> Kiosk hardening (optional): lock the tablet to this app with Android **screen
> pinning / kiosk mode**, keep `StatusBar hidden` (already set), and set the launcher
> to this app so it reopens on boot.

## What Phase 2 & 3 add on the server
- **Phase 2 — Devices:** a **Kiosk** device type/tab, so `preview`/`activate` accept a
  kiosk key only for this app (and reject POS keys).
- **Phase 3 — Orders:** `GET /v1/kiosk/menu`, `POST /v1/kiosk/orders`, and the cashier's
  **Kiosk** tab. These mirror your existing **self-order** submit + Self/Online orders
  list — share those files and I'll wire them to match exactly.
