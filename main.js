// Mauzo360 desktop: a window around the live system, so the shop gets an icon, its own window, receipts printing and updates by themselves
const { app, BrowserWindow, Menu, shell, session, dialog, ipcMain, Notification, screen } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

const URL_APP = process.env.MAUZO_URL || 'https://www.flxmauzo360.co.tz';
const ORIGIN = new URL(URL_APP).origin;
let win = null, settingsWin = null;

// ---------- updates: fully automatic — downloads in the background and restarts itself to finish installing ----------
autoUpdater.autoDownload = true; // start pulling an update down as soon as one is found, no "go to the website" step
autoUpdater.autoInstallOnAppQuit = true; // if it's ready and the shop just closes the app normally, apply it then
const RESTART_DELAY_MS = 20000; // give the cashier a few seconds' notice before the app restarts itself
let updateStatus = { state: 'idle' }; // idle | checking | available | downloading | downloaded | not-available | error
let restartTimer = null;

function sendUpdateStatus() { settingsWin && settingsWin.webContents.send('update-status', updateStatus); }
function notifyOnce(body) { if (Notification.isSupported()) { const n = new Notification({ title: 'Mauzo360', body }); n.on('click', () => openSettings()); n.show(); } }

// ---------- small on-screen toast: shows the live download percentage, automatically, with no window to open ----------
let toastWin = null, toastHideTimer = null, lastToast = null;
function toastSend(state, data) {
  lastToast = { state, data };
  toastWin && !toastWin.isDestroyed() && toastWin.webContents.send('toast-state', state, data);
}
function openToast() {
  if (toastWin) return;
  const area = screen.getPrimaryDisplay().workArea;
  const W = 300, H = 76;
  toastWin = new BrowserWindow({
    width: W, height: H, x: area.x + area.width - W - 16, y: area.y + area.height - H - 16,
    frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, closable: false,
    alwaysOnTop: true, skipTaskbar: true, transparent: true, hasShadow: false, focusable: false, show: false,
    webPreferences: { preload: path.join(__dirname, 'toast-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  toastWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  toastWin.loadFile(path.join(__dirname, 'update-toast.html'));
  toastWin.once('ready-to-show', () => toastWin && toastWin.showInactive());
  // the page's own listener may not be wired up yet when the first status arrives — replay it once loaded
  toastWin.webContents.on('did-finish-load', () => { if (lastToast && toastWin) toastWin.webContents.send('toast-state', lastToast.state, lastToast.data); });
  toastWin.on('closed', () => { toastWin = null; });
}
function closeToastSoon(ms) {
  clearTimeout(toastHideTimer);
  toastHideTimer = setTimeout(() => { if (toastWin && !toastWin.isDestroyed()) toastWin.close(); }, ms);
}

autoUpdater.on('checking-for-update', () => { updateStatus = { state: 'checking' }; sendUpdateStatus(); });
autoUpdater.on('update-not-available', () => { updateStatus = { state: 'not-available' }; sendUpdateStatus(); });
autoUpdater.on('update-available', info => {
  updateStatus = { state: 'available', version: info.version };
  sendUpdateStatus();
  clearTimeout(toastHideTimer); openToast(); toastSend('available', { version: info.version });
});
autoUpdater.on('download-progress', p => {
  updateStatus = { state: 'downloading', percent: Math.round(p.percent || 0) };
  sendUpdateStatus();
  openToast(); toastSend('downloading', { percent: Math.round(p.percent || 0) });
});
autoUpdater.on('update-downloaded', info => {
  updateStatus = { state: 'downloaded', version: info.version, restartIn: RESTART_DELAY_MS };
  sendUpdateStatus();
  openToast(); toastSend('downloaded', { version: info.version });
  notifyOnce(`Version ${info.version} has downloaded. Mauzo360 will restart in a few seconds to finish installing it.`);
  clearTimeout(restartTimer);
  restartTimer = setTimeout(() => autoUpdater.quitAndInstall(), RESTART_DELAY_MS);
});
autoUpdater.on('error', err => {
  // common on an unsigned Mac build: the OS won't let an unsigned update verify itself, so the shop keeps the
  // version they have — they can still get the next one the normal way from the download page as a fallback
  updateStatus = { state: 'error', message: String((err && err.message) || err) };
  sendUpdateStatus();
  if (toastWin) { toastSend('error'); closeToastSoon(6000); }
});
function backgroundCheck() { autoUpdater.checkForUpdates().catch(() => { /* offline, or GitHub unreachable right now — try again next time */ }); }

function openSettings() {
  if (settingsWin) { settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 420, height: 480, resizable: false, minimizable: false, maximizable: false, title: 'Mauzo360 — Settings',
    icon: path.join(__dirname, 'build', 'icon.png'), parent: win || undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

ipcMain.handle('settings:info', () => ({ name: 'Mauzo360', version: app.getVersion(), url: URL_APP }));
ipcMain.handle('settings:check-updates', () => { backgroundCheck(); return updateStatus; });
ipcMain.handle('settings:update-status', () => updateStatus);
ipcMain.handle('settings:install-now', () => { clearTimeout(restartTimer); autoUpdater.quitAndInstall(); });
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
      { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win && win.webContents.reload() },
      { label: 'Print page', accelerator: 'CmdOrCtrl+P', click: () => win && win.webContents.print() },
      { type: 'separator' }, { label: 'Settings', accelerator: 'CmdOrCtrl+,', click: openSettings },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Full screen' }, { type: 'separator' },
      mac ? { role: 'close', label: 'Close window' } : { role: 'quit', label: 'Quit' }
    ] },
    { role: 'editMenu', label: 'Edit' },
    { label: 'Zoom', submenu: [{ role: 'zoomIn', label: 'Zoom in' }, { role: 'zoomOut', label: 'Zoom out' }, { role: 'resetZoom', label: 'Reset' }] },
    { label: 'Help', submenu: [
      { label: 'Mauzo360 website', click: () => shell.openExternal(URL_APP) },
      { label: 'Settings / About', click: openSettings }
    ] }
  ]));
  create();
  app.on('activate', () => { if (!win) create(); });
  // quietly look for a newer installer once things have settled, then every 6 hours — never while offline, never noisy
  setTimeout(backgroundCheck, 15000);
  setInterval(backgroundCheck, 6 * 3600e3).unref();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
