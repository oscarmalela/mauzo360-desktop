// Mauzo360 desktop: a window around the live system, so the shop gets an icon, its own window, receipts printing and updates by themselves
const { app, BrowserWindow, Menu, shell, session, dialog } = require('electron');
const path = require('path');

const URL_APP = process.env.MAUZO_URL || 'https://www.flxmauzo360.co.tz';
const ORIGIN = new URL(URL_APP).origin;
let win = null;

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
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Skrini nzima' }, { type: 'separator' },
      mac ? { role: 'close', label: 'Funga dirisha' } : { role: 'quit', label: 'Toka' }
    ] },
    { role: 'editMenu', label: 'Hariri' },
    { label: 'Ukubwa', submenu: [{ role: 'zoomIn', label: 'Kuza' }, { role: 'zoomOut', label: 'Punguza' }, { role: 'resetZoom', label: 'Kawaida' }] },
    { label: 'Msaada', submenu: [
      { label: 'Tovuti ya Mauzo360', click: () => shell.openExternal(URL_APP) },
      { label: 'Kuhusu app hii', click: () => dialog.showMessageBox({ title: 'Mauzo360', message: 'Mauzo360 Desktop ' + app.getVersion(), detail: 'Inafungua mfumo wa ' + URL_APP + '. Inahitaji intaneti.' }) }
    ] }
  ]));
  create();
  app.on('activate', () => { if (!win) create(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
