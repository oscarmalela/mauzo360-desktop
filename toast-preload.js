const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mauzoToast', {
  onState: cb => ipcRenderer.on('toast-state', (_e, state, data) => cb(state, data)),
});
