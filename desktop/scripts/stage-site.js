// يجهّز نسخة الموقع اللي بتتحط جوه تطبيق ويندوز/أندرويد.
// المصدر: جذر الريبو. الهدف: desktop/site (و android/www/site لو موجود).
// بياخد الملفات اللي الـservice worker بيعرفها + ملفات مساندة، وسايب الملفات القديمة.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'site');

function readSwFiles() {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const list = [];
  const re = /"\.\/([^"]*)"/g;
  let m;
  while ((m = re.exec(sw)) !== null) {
    const rel = m[1];
    if (!rel || rel === '' || rel === './') continue;
    if (/^App-CONC\d+\.js$/.test(rel)) continue; // بناخد الملف الحالي بس
    list.push(rel);
  }
  return list;
}

const EXTRA = ['gazette/index.html', 'gazette/index.json', 'kb.json', 'kbdata-v2.json', 'reference.html', 'kb.html', 'pass.html'];

// الملف الحالي اللي app.js بيستورده
function currentAppBundle() {
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const m = appJs.match(/\.\/(App-CONC\d+\.js)/);
  return m ? m[1] : null;
}

function main() {
  const files = new Set(readSwFiles());
  const bundle = currentAppBundle();
  if (bundle) files.add(bundle);
  EXTRA.forEach((f) => files.add(f));

  // لو فيه نسخة الملف الواحد في جذر الريبو، هي اللي تتجهّز: ملف واحد بكل حاجة جواه.
  const ONE = path.join(ROOT, 'one-file.html');
  if (fs.existsSync(ONE)) {
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.mkdirSync(OUT, { recursive: true });
    const buf = fs.readFileSync(ONE);
    fs.writeFileSync(path.join(OUT, 'index.html'), buf);
    const v = require('crypto').createHash('sha256').update(buf).digest('hex').slice(0, 16);
    fs.writeFileSync(path.join(OUT, 'site-manifest.json'), JSON.stringify({ v: v, files: { 'index.html': buf.length } }));
    console.log('staged one-file build', (buf.length / 1048576).toFixed(1), 'MB v', v, 'into', OUT);
    return;
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  let total = 0;
  let copied = 0;
  const missing = [];
  for (const rel of files) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) { missing.push(rel); continue; }
    const dst = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    total += fs.statSync(dst).size;
    copied += 1;
  }

  // manifest محلي: بيستخدمه التطبيق عشان يعرف إيه اللي عنده
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const vMatch = swSrc.match(/const V='([^']+)'/);
  const manifest = { v: vMatch ? vMatch[1] : String(Date.now()), files: {} };
  for (const rel of files) {
    const p = path.join(OUT, rel);
    if (fs.existsSync(p)) manifest.files[rel] = fs.statSync(p).size;
  }
  fs.writeFileSync(path.join(OUT, 'site-manifest.json'), JSON.stringify(manifest));

  console.log('staged', copied, 'files,', (total / 1048576).toFixed(1), 'MB into', OUT);
  if (missing.length) console.log('missing (skipped):', missing.join(', '));
  if (!fs.existsSync(path.join(OUT, 'index.html'))) {
    console.error('ERROR: index.html not staged');
    process.exit(1);
  }
}

main();
