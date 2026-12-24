const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__CADENCE_NATIVE__', true);

contextBridge.exposeInMainWorld('__CADENCE_DESKTOP__', {
  platform: process.platform,
  isAppImage: Boolean(process.env.APPIMAGE),
  downloadAndInstallUpdate: (url, fileName) =>
    ipcRenderer.invoke('cadence:download-and-install', { url, fileName }),
  onUpdateProgress: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('cadence:update-progress', listener);
    return () => ipcRenderer.removeListener('cadence:update-progress', listener);
  },
});
