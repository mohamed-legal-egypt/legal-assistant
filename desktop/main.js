const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const LIVE = 'https://mohamed-legal-egypt.github.io/legal-assistant/';

function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 860, backgroundColor: '#071a3f',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.js') }
  });
  win.loadURL(LIVE).catch(() => {
    win.loadFile(path.join(__dirname, 'offline.html'));
  });
  // if the page fails to load (no internet) fall back to the bundled copy
  win.webContents.on('did-fail-load', () => { win.loadFile(path.join(__dirname, 'offline.html')); });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
