const { app, BrowserWindow, shell, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// بعض كروت الرسوميات على ويندوز (Intel Iris Xe وغيرها) بتطلع نافذة بيضا مع Electron
// لما يكون تسريع الرسوميات شغال. تعطيله بيخلي الرسم بالمحاكاة وبيحل المشكلة دي.
app.disableHardwareAcceleration();

const LIVE = 'https://mohamed-legal-egypt.github.io/legal-assistant/?src=desktop';
const MAX_TRIES = 4;

let win = null;
let attempt = 0;
let logPath = '';

function log() {
  const line = '[' + new Date().toISOString() + '] ' + Array.prototype.slice.call(arguments).join(' ') + '\n';
  try { fs.appendFileSync(logPath, line); } catch (e) { /* ignore */ }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 860,
    show: false,
    backgroundColor: '#071a3f',
    autoHideMenuBar: true,
    title: 'مساعدك في القانون المصري',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.once('ready-to-show', () => { win.show(); });

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('did-finish-load', () => {
    win.webContents.executeJavaScript('({t:document.title,n:(document.body?document.body.innerText.length:0)})')
      .then((r) => {
        log('did-finish-load title=' + r.t + ' textLen=' + r.n);
        if (!r.n || r.n < 50) log('WARNING: page rendered almost empty');
      })
      .catch((e) => log('did-finish-load probe failed', String(e && e.message || e)));
  });

  win.webContents.on('did-fail-load', (e, code, desc, url, isMainFrame) => {
    if (!isMainFrame) return;
    if (code === -3) return; // ERR_ABORTED: التنقل اتلغى، مش خطأ حقيقي
    log('did-fail-load code=' + code + ' desc=' + desc + ' url=' + url);
    retryOrShowError(code, desc);
  });

  win.webContents.on('render-process-gone', (e, details) => {
    log('render-process-gone ' + JSON.stringify(details));
    retryOrShowError('renderer', details && details.reason);
  });

  win.webContents.on('unresponsive', () => log('unresponsive'));

  loadSite();
}

function retryOrShowError(code, desc) {
  attempt += 1;
  if (attempt <= MAX_TRIES) {
    const delay = 800 * attempt;
    log('retry in ' + delay + 'ms (attempt ' + attempt + ' of ' + MAX_TRIES + ')');
    setTimeout(loadSite, delay);
    return;
  }
  log('giving up after ' + MAX_TRIES + ' tries');
  showError(code, desc);
}

function loadSite() {
  if (!win || win.isDestroyed()) return;
  log('load ' + LIVE);
  win.loadURL(LIVE).catch((err) => {
    log('loadURL rejected: ' + String(err && err.message || err));
    retryOrShowError('loadURL', String(err && err.message || err));
  });
}

function showError(code, desc) {
  if (!win || win.isDestroyed()) return;
  const q = { code: String(code || ''), desc: String(desc || ''), log: logPath };
  win.loadFile(path.join(__dirname, 'error.html'), { query: q });
}

ipcMain.on('la-retry', () => {
  log('manual retry from error page');
  attempt = 0;
  loadSite();
});

function buildMenu() {
  const template = [
    {
      label: 'عرض',
      submenu: [
        { label: 'إعادة تحميل', accelerator: 'CmdOrCtrl+R', click: () => { attempt = 0; loadSite(); } },
        { label: 'أدوات المطوّر', accelerator: 'CmdOrCtrl+Shift+I', click: () => { if (win) win.webContents.toggleDevTools(); } },
        { type: 'separator' },
        { label: 'تكبير', role: 'zoomIn' },
        { label: 'تصغير', role: 'zoomOut' },
        { label: 'الحجم الطبيعي', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'إغلاق', role: 'quit' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  logPath = path.join(app.getPath('userData'), 'main.log');
  log('=== start version ' + app.getVersion() + ' electron ' + process.versions.electron + ' ===');
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) { attempt = 0; createWindow(); } });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
