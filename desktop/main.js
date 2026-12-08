const { app, BrowserWindow, shell, Menu, ipcMain, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');

// بعض كروت الرسوميات على ويندوز (Intel Iris Xe وغيرها) بتطلع نافذة بيضا مع Electron
// لما يكون تسريع الرسوميات شغال. تعطيله بيخلي الرسم بالمحاكاة وبيحل المشكلة دي.
app.disableHardwareAcceleration();

const LIVE = 'https://mohamed-legal-egypt.github.io/legal-assistant/';
const LOCAL_URL = 'app://legal/index.html';
const MAX_TRIES = 3;

let win = null;
let attempt = 0;
let logPath = '';
let dataDir = '';
let siteRoot = '';

// لازم قبل ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
  }
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8'
};

function mimeFor(p) {
  return MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';
}

function log() {
  const line = '[' + new Date().toISOString() + '] ' + Array.prototype.slice.call(arguments).join(' ') + '\n';
  try { fs.appendFileSync(logPath, line); } catch (e) { /* ignore */ }
}

// النسخة المحدّثة (لو موجودة في بيانات المستخدم) وإلا النسخة المدمجة مع التثبيت
function resolveSiteRoot() {
  const updated = path.join(dataDir, 'site');
  if (fs.existsSync(path.join(updated, 'index.html'))) return updated;
  const packaged = path.join(process.resourcesPath, 'site');
  if (fs.existsSync(path.join(packaged, 'index.html'))) return packaged;
  return path.join(__dirname, 'site');
}

function registerProtocol() {
  protocol.handle('app', async (req) => {
    try {
      const u = new URL(req.url);
      let rel = decodeURIComponent(u.pathname);
      if (!rel || rel === '/') rel = '/index.html';
      let full = path.normalize(path.join(siteRoot, rel));
      if (!full.startsWith(path.normalize(siteRoot))) {
        return new Response('forbidden', { status: 403 });
      }
      // مجلد بدون اسم ملف (زي /gazette/) يخدم index.html بتاعه
      try {
        const st = await fs.promises.stat(full);
        if (st.isDirectory()) full = path.join(full, 'index.html');
      } catch (e) { /* مش موجود: نسيبها للاحتياطي تحت */ }
      const data = await fs.promises.readFile(full);
      return new Response(data, { headers: { 'content-type': mimeFor(full) } });
    } catch (e) {
      try {
        const u2 = new URL(req.url);
        const ext = path.extname(decodeURIComponent(u2.pathname)).toLowerCase();
        if (ext && ext !== '.html') {
          return new Response('not found: ' + u2.pathname, { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
        }
        const idx = await fs.promises.readFile(path.join(siteRoot, 'index.html'));
        return new Response(idx, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      } catch (e2) {
        log('protocol read failed', String(e && e.message || e));
        return new Response('not found', { status: 404 });
      }
    }
  });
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
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('did-finish-load', () => {
    win.webContents.executeJavaScript('({t:document.title,n:(document.body?document.body.innerText.length:0),u:location.href})')
      .then((r) => {
        log('did-finish-load title=' + r.t + ' textLen=' + r.n + ' url=' + r.u);
        if (!r.n || r.n < 50) log('WARNING: page rendered almost empty');
        migrateIfNeeded();
        if (!updateChecked) { updateChecked = true; setTimeout(() => checkForUpdate(false), 5000); }
      })
      .catch((e) => log('did-finish-load probe failed', String(e && e.message || e)));
  });

  win.webContents.on('did-fail-load', (e, code, desc, url, isMainFrame) => {
    if (!isMainFrame) return;
    if (code === -3) return;
    log('did-fail-load code=' + code + ' desc=' + desc + ' url=' + url);
    retryOrShowError(code, desc);
  });

  win.webContents.on('render-process-gone', (e, details) => {
    log('render-process-gone ' + JSON.stringify(details));
    retryOrShowError('renderer', details && details.reason);
  });

  win.webContents.on('unresponsive', () => log('unresponsive'));

  loadLocal();
}

function retryOrShowError(code, desc) {
  attempt += 1;
  if (attempt <= MAX_TRIES) {
    const delay = 700 * attempt;
    log('retry in ' + delay + 'ms (attempt ' + attempt + ' of ' + MAX_TRIES + ')');
    setTimeout(loadLocal, delay);
    return;
  }
  log('giving up after ' + MAX_TRIES + ' tries');
  showError(code, desc);
}

function loadLocal() {
  if (!win || win.isDestroyed()) return;
  log('load ' + LOCAL_URL + ' from ' + siteRoot);
  win.loadURL(LOCAL_URL).catch((err) => {
    log('loadURL rejected: ' + String(err && err.message || err));
    retryOrShowError('loadURL', String(err && err.message || err));
  });
}

function showError(code, desc) {
  if (!win || win.isDestroyed()) return;
  const q = { code: String(code || ''), desc: String(desc || ''), log: logPath };
  win.loadFile(path.join(__dirname, 'error.html'), { query: q });
}

// ---- نقل بيانات النسخة القديمة (قضاياي + كلمة السر المحفوظة) مرة واحدة ----

const MIGRATED_FLAG = () => path.join(dataDir, 'migrated.json');

async function migrateIfNeeded() {
  try {
    if (fs.existsSync(MIGRATED_FLAG())) return;
    if (!win || win.isDestroyed()) return;
    if (!/^app:/.test(win.webContents.getURL())) return;

    const dump = await readOldStorage();
    if (dump === null) {
      log('migration: old origin not reachable yet, will retry next launch');
      return;
    }
    const keys = Object.keys(dump);
    if (!keys.length) {
      fs.writeFileSync(MIGRATED_FLAG(), JSON.stringify({ at: new Date().toISOString(), keys: 0 }));
      log('migration: nothing to migrate');
      return;
    }
    const payload = JSON.stringify(dump);
    await win.webContents.executeJavaScript(
      '(()=>{const d=' + payload + ';for(const k in d){try{localStorage.setItem(k,d[k]);}catch(e){}}return Object.keys(d).length;})()'
    );
    fs.writeFileSync(MIGRATED_FLAG(), JSON.stringify({ at: new Date().toISOString(), keys: keys.length }));
    log('migration: copied ' + keys.length + ' keys, reloading');
    win.webContents.reload();
  } catch (e) {
    log('migration failed: ' + String(e && e.message || e));
  }
}

function readOldStorage() {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; try { hidden.destroy(); } catch (e) {} resolve(v); } };
    const hidden = new BrowserWindow({
      show: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    const timer = setTimeout(() => finish(null), 8000);
    hidden.webContents.on('did-finish-load', () => {
      hidden.webContents.executeJavaScript(
        '(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;})()'
      ).then((o) => { clearTimeout(timer); finish(o || {}); })
       .catch(() => { clearTimeout(timer); finish(null); });
    });
    hidden.webContents.on('did-fail-load', () => { clearTimeout(timer); finish(null); });
    hidden.loadURL(LIVE).catch(() => { clearTimeout(timer); finish(null); });
  });
}

// ---- تحديث المحتوى من غير إعادة تثبيت ----

let updating = false;
let updateChecked = false;

function readLocalManifest() {
  try { return JSON.parse(fs.readFileSync(path.join(siteRoot, 'site-manifest.json'), 'utf8')); }
  catch (e) { return { v: '', files: {} }; }
}

async function checkForUpdate(force) {
  if (updating) return;
  updating = true;
  try {
    const res = await net.fetch(LIVE + 'sw.js', { cache: 'no-store' });
    if (!res.ok) { log('update: sw.js http ' + res.status); return; }
    const src = await res.text();
    const vm = src.match(/const V='([^']+)'/);
    const fm = src.match(/const FILES=\[([\s\S]*?)\];/);
    if (!vm || !fm) { log('update: cannot parse sw.js'); return; }
    const remoteV = vm[1];
    const files = [];
    const re = /"\.\/([^"]+)"/g;
    let m;
    while ((m = re.exec(fm[1])) !== null) { if (m[1]) files.push(m[1]); }
    const EXTRA_FILES = ['gazette/index.html', 'gazette/index.json', 'kb.json', 'kbdata-v2.json', 'reference.html', 'kb.html', 'pass.html'];
    EXTRA_FILES.forEach((f) => { if (files.indexOf(f) === -1) files.push(f); });
    const local = readLocalManifest();
    if (!force && local.v === remoteV) { log('update: up to date ' + remoteV); return; }
    log('update: ' + (local.v || 'none') + ' -> ' + remoteV + ' (' + files.length + ' files)');

    const next = path.join(dataDir, 'site.next');
    fs.rmSync(next, { recursive: true, force: true });
    fs.mkdirSync(next, { recursive: true });
    let bytes = 0;
    for (const rel of files) {
      const url = LIVE + rel.split('/').map(encodeURIComponent).join('/');
      const r = await net.fetch(url, { cache: 'no-store' });
      if (!r.ok) {
        if (EXTRA_FILES.indexOf(rel) !== -1) { log('update: skip missing optional ' + rel); continue; }
        throw new Error('http ' + r.status + ' for ' + rel);
      }
      const buf = Buffer.from(await r.arrayBuffer());
      const dst = path.join(next, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, buf);
      bytes += buf.length;
    }
    if (!fs.existsSync(path.join(next, 'index.html'))) throw new Error('downloaded copy has no index.html');
    const manifest = { v: remoteV, files: {} };
    for (const rel of files) {
      const p = path.join(next, rel);
      if (fs.existsSync(p)) manifest.files[rel] = fs.statSync(p).size;
    }
    fs.writeFileSync(path.join(next, 'site-manifest.json'), JSON.stringify(manifest));

    const cur = path.join(dataDir, 'site');
    const old = path.join(dataDir, 'site.old');
    fs.rmSync(old, { recursive: true, force: true });
    if (fs.existsSync(cur)) fs.renameSync(cur, old);
    fs.renameSync(next, cur);
    fs.rmSync(old, { recursive: true, force: true });
    siteRoot = resolveSiteRoot();
    log('update: installed ' + remoteV + ' (' + (bytes / 1048576).toFixed(1) + ' MB)');
    if (win && !win.isDestroyed()) win.webContents.reload();
  } catch (e) {
    log('update failed: ' + String(e && e.message || e));
    try { fs.rmSync(path.join(dataDir, 'site.next'), { recursive: true, force: true }); } catch (e2) { /* ignore */ }
  } finally {
    updating = false;
  }
}

// ---- قائمة ----

function buildMenu() {
  const template = [
    {
      label: 'عرض',
      submenu: [
        { label: 'إعادة تحميل', accelerator: 'CmdOrCtrl+R', click: () => { attempt = 0; loadLocal(); } },
        { label: 'فتح الموقع على الإنترنت', click: () => { if (win) win.loadURL(LIVE); } },
        { label: 'تحديث المحتوى الآن', click: () => { checkForUpdate(true); } },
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

ipcMain.on('la-retry', () => {
  log('manual retry from error page');
  attempt = 0;
  loadLocal();
});

app.whenReady().then(() => {
  dataDir = app.getPath('userData');
  logPath = path.join(dataDir, 'main.log');
  siteRoot = resolveSiteRoot();
  log('=== start version ' + app.getVersion() + ' electron ' + process.versions.electron + ' site=' + siteRoot + ' ===');
  registerProtocol();
  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) { attempt = 0; createWindow(); } });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
