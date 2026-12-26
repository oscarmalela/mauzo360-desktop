// Mauzo360 desktop: a window around the live system, so the shop gets an icon, its own window, receipts printing and updates by themselves
const { app, BrowserWindow, Menu, shell, session, dialog, ipcMain, Notification } = require('electron');
const https = require('https');
const path = require('path');

const URL_APP = process.env.MAUZO_URL || 'https://www.flxmauzo360.co.tz';
const ORIGIN = new URL(URL_APP).origin;
const REPO = 'oscarmalela/mauzo360-desktop'; // where new installers get published; see .github/workflows/build.yml
let win = null, settingsWin = null;

// compares two "1.2.3"-style versions; >0 means a is newer than b
function cmpVer(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(Number), pb = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}
// asks GitHub (no login needed, it's a public repo) what the newest published installer is
function latestRelease() {
  return new Promise((resolve, reject) => {
    const req = https.get(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'Mauzo360-Desktop', Accept: 'application/vnd.github+json' }, timeout: 10000 }, res => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('status ' + res.statusCode)); }
      let body = ''; res.on('data', c => body += c); res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject);
  });
}
// true (and the newer tag) when a newer installer than the one running now has been published
async function checkForUpdate() {
  const rel = await latestRelease();
  const tag = String(rel.tag_name || '').trim();
  return { hasUpdate: tag && cmpVer(tag, app.getVersion()) > 0, tag, notes: rel.body || '' };
}
let notifiedTag = null; // so the quiet background check doesn't nag about the same release twice
async function backgroundCheck() {
  try {
    const r = await checkForUpdate();
    if (r.hasUpdate && r.tag !== notifiedTag && Notification.isSupported()) {
      notifiedTag = r.tag;
      const n = new Notification({ title: 'Mauzo360', body: 'Toleo jipya la programu linapatikana. Bofya kufungua Mipangilio.' });
      n.on('click', () => openSettings());
      n.show();
    }
  } catch (_) { /* offline, or GitHub unreachable right now — try again next time */ }
}

function openSettings() {
  if (settingsWin) { settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 420, height: 480, resizable: false, minimizable: false, maximizable: false, title: 'Mauzo360 — Mipangilio',
    icon: path.join(__dirname, 'build', 'icon.png'), parent: win || undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

ipcMain.handle('settings:info', () => ({ name: 'Mauzo360', version: app.getVersion(), url: URL_APP }));
ipcMain.handle('settings:check-updates', async () => { try { return await checkForUpdate(); } catch (e) { return { error: String(e.message || e) }; } });
ipcMain.handle('settings:open-download', () => shell.openExternal(URL_APP.replace(/\/$/, '') + '/download.html'));
ipcMain.handle('settings:reload-app', () => { if (win) win.webContents.reload(); });

if (!app.requestSingleInstanceLock()) app.quit();
else app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

function create() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 900, minHeight: 600, show: false, backgroundColor: '#f4f7f7', title: 'Mauzo360',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadURL(URL_APP);
  // no internet: show a friendly page with a retry instead of a blank window
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => {
    if (!isMain || code === -3) return;
    win.loadFile(path.join(__dirname, 'offline.html'), { query: { u: URL_APP } });
  });
  // links to other sites open in the normal browser; pop-ups from Mauzo360 itself (receipts, reports) open in a small window
  win.webContents.setWindowOpenHandler(({ url }) => {
    try { if (new URL(url).origin === ORIGIN || url === 'about:blank') return { action: 'allow' }; } catch (_) {}
    shell.openExternal(url); return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    try { if (new URL(url).origin !== ORIGIN && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } } catch (_) {}
  });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  // only Mauzo360 itself may use the camera (QR / photos) and location (attendance)
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    let ok = false; try { ok = new URL(wc.getURL()).origin === ORIGIN && ['media', 'geolocation', 'notifications', 'clipboard-sanitized-write'].includes(permission); } catch (_) {}
    cb(ok);
  });
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { label: 'Mauzo360', submenu: [
      { label: 'Pakia upya', accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reload() },
      { label: 'Chapa ukurasa', accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.print() },
      { type: 'separator' }, { label: 'Mipangilio', accelerator: 'CmdOrCtrl+,', click: openSettings },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Skrini nzima' }, { type: 'separator' },
      mac ? { role: 'close', label: 'Funga dirisha' } : { role: 'quit', label: 'Toka' }
    ] },
    { role: 'editMenu', label: 'Hariri' },
    { label: 'Ukubwa', submenu: [{ role: 'zoomIn', label: 'Kuza' }, { role: 'zoomOut', label: 'Punguza' }, { role: 'resetZoom', label: 'Kawaida' }] },
    { label: 'Msaada', submenu: [
      { label: 'Tovuti ya Mauzo360', click: () => shell.openExternal(URL_APP) },
      { label: 'Mipangilio / Kuhusu', click: openSettings }
    ] }
  ]));
  create();
  app.on('activate', () => { if (!win) create(); });
  // quietly look for a newer installer once things have settled, then every 6 hours — never while offline, never noisy
  setTimeout(backgroundCheck, 15000);
  setInterval(backgroundCheck, 6 * 3600e3).unref();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
