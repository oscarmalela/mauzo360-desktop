const { contextBridge } = require('electron');
// lets the page know it runs inside the desktop app (the web "install" prompt and service worker are not needed there)
contextBridge.exposeInMainWorld('mauzoDesktop', { platform: process.platform });
