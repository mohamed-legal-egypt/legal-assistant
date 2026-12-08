// يجهّز نسخة الموقع اللي بتتحط جوه تطبيق الأندرويد (android/www/site).
// نفس منطق نسخة ويندوز: ملفات الـservice worker الحالية + ملفات مساندة.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'www', 'site');

// لو فيه نسخة الملف الواحد في جذر الريبو، هي اللي تتحط كصفحة التطبيق: ملف واحد بكل حاجة جواه.
function stageOneFile() {
  const one = path.join(ROOT, 'one-file.html');
  if (!fs.existsSync(one)) return false;
  const www = path.resolve(__dirname, '..', 'www');
  fs.mkdirSync(www, { recursive: true });
  fs.copyFileSync(one, path.join(www, 'index.html'));
  console.log('staged one-file build into', path.join(www, 'index.html'));
  return true;
}

function readSwFiles() {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const list = [];
  const re = /"\.\/([^"]*)"/g;
  let m;
  while ((m = re.exec(sw)) !== null) {
    const rel = m[1];
    if (!rel) continue;
    if (/^App-CONC\d+\.js$/.test(rel)) continue;
    list.push(rel);
  }
  return list;
}

const EXTRA = ['gazette/index.html', 'gazette/index.json', 'kb.json', 'kbdata-v2.json', 'reference.html', 'kb.html', 'pass.html'];

function currentAppBundle() {
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const m = appJs.match(/\.\/(App-CONC\d+\.js)/);
  return m ? m[1] : null;
}

function main() {
  if (stageOneFile()) return;
  const files = new Set(readSwFiles());
  const bundle = currentAppBundle();
  if (bundle) files.add(bundle);
  EXTRA.forEach((f) => files.add(f));

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  let total = 0;
  let copied = 0;
  for (const rel of files) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue;
    const dst = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    total += fs.statSync(dst).size;
    copied += 1;
  }

  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const vMatch = swSrc.match(/const V='([^']+)'/);
  const manifest = { v: vMatch ? vMatch[1] : String(Date.now()), files: {} };
  for (const rel of files) {
    const p = path.join(OUT, rel);
    if (fs.existsSync(p)) manifest.files[rel] = fs.statSync(p).size;
  }
  fs.writeFileSync(path.join(OUT, 'site-manifest.json'), JSON.stringify(manifest));

  console.log('android: staged', copied, 'files,', (total / 1048576).toFixed(1), 'MB into', OUT);
  if (!fs.existsSync(path.join(OUT, 'index.html'))) {
    console.error('ERROR: android site index.html missing');
    process.exit(1);
  }
}

main();
