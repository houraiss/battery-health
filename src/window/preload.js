const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('app', {
  platform: process.platform,
  isFromStore: process.windowsStore === true,
  read: () => ipcRenderer.invoke('reading'),
  startsAtLogin: () => ipcRenderer.invoke('startup:get'),
  setStartsAtLogin: (on) => ipcRenderer.invoke('startup:set', on),
  openStartupSettings: () => ipcRenderer.invoke('startup:settings'),
  fit: (height) => ipcRenderer.send('fit', height),
});
