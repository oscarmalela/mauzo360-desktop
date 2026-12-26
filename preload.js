const { contextBridge, ipcRenderer } = require('electron');
// lets the page know it runs inside the desktop app (the web "install" prompt and service worker are not needed there)
contextBridge.exposeInMainWorld('mauzoDesktop', { platform: process.platform });
// used only by settings.html, the app's own local Mipangilio/Settings window
contextBridge.exposeInMainWorld('mauzoSettings', {
  info: () => ipcRenderer.invoke('settings:info'),
  checkForUpdates: () => ipcRenderer.invoke('settings:check-updates'),
  getUpdateStatus: () => ipcRenderer.invoke('settings:update-status'),
  installNow: () => ipcRenderer.invoke('settings:install-now'),
  openDownloadPage: () => ipcRenderer.invoke('settings:open-download'),
  reloadApp: () => ipcRenderer.invoke('settings:reload-app'),
  onUpdateStatus: cb => ipcRenderer.on('update-status', (_e, status) => cb(status)),
});
