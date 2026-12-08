const { contextBridge, ipcRenderer } = require('electron');

// الواجهة الوحيدة المتاحة للصفحة: زرار «حاول تاني» في شاشة الخطأ.
contextBridge.exposeInMainWorld('laShell', {
  retry: () => ipcRenderer.send('la-retry')
});
