// Printers chosen on THIS PC (POS screen -> Main menu -> Printers). They replace the web app's printer for the
// receipt type on this till only; nothing is changed on the server.
//
//   key "default"            every receipt type without its own choice
//   key "role:invoice"       invoice, credit note, pre-order draft, register report
//   key "role:bill"          bill / draft of a running order
//   key "role:kot:<id>"      KOT of kitchen <id>
//
//   route = { mode: "network", ip, port } | { mode: "winprinter", name } | { mode: "share", path }
//           + type: "normal" | "ezpos"  (how the server draws images for this printer, see Escposbuilder::typeFor)
//   no route (or mode "server") = the printer set in the web app, as before.
// Saved in %APPDATA%\Reztra POS\printers.json
const { app } = require("electron");
const fs = require("fs");
const path = require("path");

const file = () => path.join(app.getPath("userData"), "printers.json");
let cache = null;

function all() {
    if (cache) return cache;
    try { cache = JSON.parse(fs.readFileSync(file(), "utf8")) || {}; } catch { cache = {}; }
    return cache;
}

function set(key, route) {
    if (typeof key !== "string" || !/^(default|role:invoice|role:bill|role:kot:\d+)$/.test(key)) throw new Error("Unknown receipt type.");
    const next = { ...all() };
    if (!route || route.mode === "server") delete next[key];
    else next[key] = clean(route);
    fs.writeFileSync(file(), JSON.stringify(next, null, 2));
    cache = next;
    return next;
}

function clean(r) {
    const mode = String(r.mode || "");
    const type = String(r.type || "").toLowerCase() === "ezpos" ? "ezpos" : "normal";
    if (mode === "network") {
        const ip = String(r.ip || "").trim();
        if (!/^[\w.-]+$/.test(ip)) throw new Error("Enter the printer's IP address.");
        const port = Number(r.port) || 9100;
        if (port < 1 || port > 65535) throw new Error("The port must be between 1 and 65535.");
        return { mode, ip, port, type };
    }
    if (mode === "winprinter") {
        const name = String(r.name || "").trim();
        if (!name) throw new Error("Choose a Windows printer.");
        return { mode, name, type };
    }
    if (mode === "share") {
        const p = String(r.path || "").trim();
        if (!p) throw new Error("Enter the printer's share name.");
        return { mode, path: p, type };
    }
    throw new Error("Choose how this receipt prints.");
}

/** which receipt type a print job from the API is (same rule as the Android app) */
function roleOf(job) {
    const title = String(job?.title || "");
    if (job?.kitchen_id != null) return `role:kot:${job.kitchen_id}`;
    if (/^KOT\b/i.test(title)) return "role:kot";
    if (/^(Draft|Bill)\b/i.test(title)) return "role:bill";
    return "role:invoice";
}

/** the printer to use for a job: this PC's choice for its type, else this PC's default, else the web app's printer */
function printerFor(job) {
    const r = all();
    const route = r[roleOf(job)] || r.default;
    if (!route) return job?.printer || null;
    const title = job?.printer?.title || "";
    if (route.mode === "network") return { type: "network", title, printer_ip_address: route.ip, printer_port: route.port };
    if (route.mode === "winprinter") return { type: "winprinter", title, name: route.name };
    if (route.mode === "share") return { type: "windows", title, path: route.path };
    return job?.printer || null;
}

/**
 * "X-Printer-Type" header for the server: the printer type of every receipt that prints on this PC's own printer,
 * e.g. {"default":"ezpos","invoice":"normal","kot_id":{"3":"ezpos"}}. Same fallback as printerFor(): a receipt
 * without its own printer uses "default". null = nothing chosen on this PC (the web app's printer_type is used).
 */
function typeHeader() {
    const r = all();
    const out = {};
    const typeOf = (route) => (route.type === "ezpos" ? "ezpos" : "normal");
    if (r.default) out.default = typeOf(r.default);
    if (r["role:invoice"]) out.invoice = typeOf(r["role:invoice"]);
    if (r["role:bill"]) out.bill = typeOf(r["role:bill"]);
    for (const [k, v] of Object.entries(r)) {
        const m = /^role:kot:(\d+)$/.exec(k);
        if (m) (out.kot_id = out.kot_id || {})[m[1]] = typeOf(v);
    }
    return Object.keys(out).length ? JSON.stringify(out) : null;
}

/** a route -> printer object (test print) */
function printerOf(route) {
    const r = clean(route);
    if (r.mode === "network") return { type: "network", printer_ip_address: r.ip, printer_port: r.port };
    if (r.mode === "winprinter") return { type: "winprinter", name: r.name };
    return { type: "windows", path: r.path };
}

module.exports = { all, set, roleOf, printerFor, printerOf, typeHeader };