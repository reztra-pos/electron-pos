// Sends raw ESC/POS bytes (made on the server by Escposbuilder) straight to the printer,
// the same way the web app's print server (server.js, node-thermal-printer .raw()) does:
//
//   type "network"    -> tcp://printer_ip_address:printer_port      (default port 9100)
//   type "windows"    -> the shared printer //localhost/<path>      (share name of the printer in Windows)
//   type "winprinter" -> a printer installed in Windows, by its name (USB, Bluetooth, LPT, network...):
//                        raw bytes through the Windows print spooler, the printer does not need to be shared
//   any other type with a path (e.g. /dev/usb/lp0, COM port, \\server\share) -> written to that path
//
// printer = { type, printer_ip_address, printer_port, path, name }   (tbl_printers as sent by the API, or this PC's own choice)
//
// Also finds printers: listWindows() = printers installed in Windows, scanNetwork() = printers answering on port 9100
// in this PC's local network(s).
const tcp = require("net");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");

const TIMEOUT_MS = 8000;

function sendTcp(host, port, buf) {
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (err) => { if (done) return; done = true; err ? reject(err) : resolve(true); };
    const sock = tcp.createConnection({ host, port });
    sock.setTimeout(TIMEOUT_MS);
    sock.on("connect", () => sock.end(buf));
    sock.on("close", (hadError) => { if (!hadError) finish(); });
    sock.on("timeout", () => { sock.destroy(); finish(new Error(`Printer ${host}:${port} did not answer. Is it switched on and on the network?`)); });
    sock.on("error", (e) => finish(new Error(`Printer ${host}:${port}: ${e.code === "ECONNREFUSED" ? "connection refused" : e.code === "EHOSTUNREACH" || e.code === "ENETUNREACH" ? "not reachable on the network" : e.message}`)));
  });
}

// "//localhost/POS80", "\\\\localhost\\POS80" or just "POS80" (share name) -> \\localhost\POS80
function windowsTarget(p) {
  const v = String(p || "").trim();
  if (/^(\\\\|\/\/)/.test(v)) return v.replace(/\//g, "\\");
  return `\\\\localhost\\${v}`;
}

/* ---------- PowerShell (Windows only) ---------- */
function powershell(script, env = {}, timeout = 30000) {
  return new Promise((resolve, reject) => {
    if (process.platform !== "win32") return reject(new Error("Windows printers are only available on Windows."));
    const encoded = Buffer.from(script, "utf16le").toString("base64");     // no quoting problems with names / paths
    execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
      { env: { ...process.env, ...env }, windowsHide: true, timeout, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) return reject(new Error((stderr || err.message || "").trim().split(/\r?\n/)[0] || "PowerShell failed"));
        resolve(String(stdout || "").trim());
      });
  });
}

// raw bytes to an installed printer through the spooler (winspool.drv: OpenPrinter / StartDocPrinter "RAW" / WritePrinter)
const RAW_PRINT_PS = `
$ErrorActionPreference = 'Stop'
if (-not ('ReztraRawPrinter' -as [type])) {
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class ReztraRawPrinter {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DOCINFO { [MarshalAs(UnmanagedType.LPWStr)] public string pDocName; [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile; [MarshalAs(UnmanagedType.LPWStr)] public string pDataType; }
  [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode)] static extern bool OpenPrinter(string name, out IntPtr h, IntPtr d);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode)] static extern int StartDocPrinter(IntPtr h, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFO di);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] static extern bool WritePrinter(IntPtr h, byte[] b, int n, out int written);
  public static string Send(string name, byte[] data) {
    IntPtr h;
    if (!OpenPrinter(name, out h, IntPtr.Zero)) return "Windows can't open the printer (error " + Marshal.GetLastWin32Error() + ")";
    try {
      DOCINFO di = new DOCINFO(); di.pDocName = "Reztra POS"; di.pDataType = "RAW";
      if (StartDocPrinter(h, 1, di) == 0) return "Windows refused the print job (error " + Marshal.GetLastWin32Error() + ")";
      try {
        StartPagePrinter(h);
        int w;
        if (!WritePrinter(h, data, data.Length, out w) || w != data.Length) return "Sending to the printer failed (error " + Marshal.GetLastWin32Error() + ")";
        EndPagePrinter(h);
      } finally { EndDocPrinter(h); }
    } finally { ClosePrinter(h); }
    return "OK";
  }
}
"@
}
[ReztraRawPrinter]::Send($env:RZ_PRINTER, [IO.File]::ReadAllBytes($env:RZ_FILE))
`;

async function sendWindowsPrinter(name, buf) {
  if (!name) throw new Error("Choose a Windows printer.");
  const file = path.join(os.tmpdir(), `reztra-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`);
  await fs.writeFile(file, buf);
  try {
    const out = await powershell(RAW_PRINT_PS, { RZ_PRINTER: name, RZ_FILE: file });
    const last = out.split(/\r?\n/).pop();
    if (last !== "OK") throw new Error(`Windows printer "${name}": ${last || "not printed"}`);
    return true;
  } catch (e) {
    throw new Error(/Windows printer "/.test(e.message) ? e.message : `Windows printer "${name}": ${e.message}`);
  } finally { fs.unlink(file).catch(() => {}); }
}

async function printRaw(printer, base64) {
  if (!base64) throw new Error("Nothing to print.");
  if (!printer) throw new Error("No printer is set for this receipt in the web app.");
  const buf = Buffer.from(base64, "base64");
  const type = String(printer.type || "").toLowerCase();
  const ip = String(printer.printer_ip_address || "").trim();
  const pth = String(printer.path || "").trim();

  if (type === "network" || (!type && ip)) {
    if (!ip) throw new Error(`Printer "${printer.title || ""}" has no IP address (Printers, in the web app).`);
    return sendTcp(ip, Number(printer.printer_port) || 9100, buf);
  }
  if (type === "winprinter") return sendWindowsPrinter(String(printer.name || "").trim(), buf);
  if (type === "windows") {
    if (!pth) throw new Error(`Printer "${printer.title || ""}" has no share name (Printers -> path, in the web app).`);
    try { await fs.writeFile(windowsTarget(pth), buf); return true; }
    catch (e) { throw new Error(`Windows printer "${pth}" could not be reached (${e.code || e.message}). Share the printer in Windows with exactly this name.`); }
  }
  if (pth) {
    await fs.writeFile(pth, buf);
    return true;
  }
  throw new Error(`Printer "${printer.title || ""}" has no type / address set (Printers, in the web app).`);
}

/* ---------- finding printers ---------- */

/** printers installed in Windows: [{ name, port, driver, shared, share, usb, isDefault }] */
async function listWindows(webContents) {
  try {
    const out = await powershell("Get-Printer | Select-Object Name,PortName,DriverName,Shared,ShareName | ConvertTo-Json -Compress", {}, 20000);
    let rows = out ? JSON.parse(out) : [];
    if (!Array.isArray(rows)) rows = [rows];
    let def = "";
    try { def = (await webContents?.getPrintersAsync?.() || []).find((p) => p.isDefault)?.name || ""; } catch { /* no default */ }
    return rows.filter((r) => r && r.Name).map((r) => ({
      name: r.Name, port: r.PortName || "", driver: r.DriverName || "", shared: !!r.Shared, share: r.ShareName || "",
      usb: /^USB/i.test(r.PortName || ""), isDefault: r.Name === def,
    }));
  } catch (e) {
    // no Get-Printer (old Windows): Chromium's list, without ports
    const list = await webContents?.getPrintersAsync?.().catch(() => null);
    if (!list) throw e;
    return list.map((p) => ({ name: p.name, port: "", driver: "", shared: false, share: "", usb: false, isDefault: !!p.isDefault }));
  }
}

function probe(host, port, timeout) {
  return new Promise((resolve) => {
    const s = tcp.createConnection({ host, port });
    const done = (ok) => { s.destroy(); resolve(ok); };
    s.setTimeout(timeout);
    s.once("connect", () => done(true));
    s.once("timeout", () => done(false));
    s.once("error", () => done(false));
  });
}

/** this PC's IPv4 networks as "192.168.1." prefixes (a /24 around each address) */
function localPrefixes() {
  const out = new Map();
  for (const [ifName, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family !== "IPv4" && a.family !== 4) continue;
      if (a.internal || /^169\.254\./.test(a.address)) continue;          // loopback / no DHCP
      if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V|docker/i.test(ifName)) continue;
      const p = a.address.split(".").slice(0, 3).join(".") + ".";
      if (!out.has(p)) out.set(p, { prefix: p, self: a.address, adapter: ifName });
    }
  }
  return [...out.values()];
}

/**
 * Printers on the local network: every address of this PC's /24 network(s) that accepts a connection on the port
 * (9100 = raw ESC/POS on almost every receipt printer). ~2-3 s per network.
 * @param {{ port?: number, prefix?: string }} opts  prefix: scan this network instead, e.g. "192.168.10."
 */
async function scanNetwork({ port = 9100, prefix = "" } = {}) {
  const nets = prefix ? [{ prefix: String(prefix).replace(/\.?$/, "."), self: "", adapter: "" }] : localPrefixes();
  if (!nets.length) throw new Error("This PC is not connected to a network.");
  const targets = [];
  for (const n of nets) for (let i = 1; i <= 254; i++) { const ip = `${n.prefix}${i}`; if (ip !== n.self) targets.push(ip); }
  const found = [];
  let next = 0;
  const worker = async () => {
    while (next < targets.length) {
      const ip = targets[next++];
      if (await probe(ip, Number(port) || 9100, 700)) found.push({ ip, port: Number(port) || 9100 });
    }
  };
  await Promise.all(Array.from({ length: 96 }, worker));
  const num = (ip) => ip.split(".").reduce((s, x) => s * 256 + Number(x), 0);
  return { networks: nets.map((n) => `${n.prefix}0/24`), printers: found.sort((a, b) => num(a.ip) - num(b.ip)) };
}

module.exports = { printRaw, listWindows, scanNetwork };