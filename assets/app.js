/* EGYLEX AI — واجهة التطبيق القانوني */
(function () {
'use strict';

/* ===================== إعدادات ===================== */
var GATE_HASH = "pbkdf2$310000$2f0c7efc7e95a0f8d79dfbee2275fe2f$a9067b79b739692dca8271116869dac946e563b26bd84e14ed8aacd25298b5e4";
var REC_HASH  = "12888fa08c6bc7ee5617a734c0bac05ef2f77c961cd7a77425725cc9734d6d39";
var KEY = 'lg_gate_ok', KEY2 = 'lg_gate_pw2';

var S = {
  cat: null, laws: [], lawById: {}, cats: [],
  chunks: [], entries: [], norms: [], chunkLoaded: 0, chunkTotal: 4,
  kb: null, lex: null, rulings: null, gaz: null, corr: null,
  role: 'wakil', searchReady: false, q: ''
};
var CACHE = {};

/* ===================== أدوات ===================== */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function num(n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function arDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
function toast(msg) {
  var box = $('#toasts');
  var t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  box.appendChild(t);
  setTimeout(function () { t.remove(); }, 2200);
}
function getJSON(path) {
  if (CACHE[path]) return CACHE[path];
  CACHE[path] = fetch(path, { cache: 'force-cache' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + path);
    return r.json();
  }).then(function (j) { CACHE[path] = Promise.resolve(j); return j; })
    .catch(function (e) { delete CACHE[path]; throw e; });
  return CACHE[path];
}
var TASHKEEL = /[\u064B-\u0652\u0670\u0640]/g;
function norm(s) {
  if (!s) return '';
  return String(s).toLowerCase()
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
    .replace(/[^\w\u0621-\u064A0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }

/* ===================== أيقونات ===================== */
var I = {
  shield: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  gavel: '<path d="M14 3l7 7-2.5 2.5-7-7z"/><path d="M9.5 7.5l7 7"/><path d="M3 21l7-7"/><path d="M3 21h6"/>',
  folderSearch: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v3"/><path d="M3 7v10a2 2 0 0 0 2 2h5"/><circle cx="16.5" cy="15.5" r="3"/><path d="M18.8 17.8L21 20"/>',
  bank: '<path d="M3 9l9-5 9 5"/><path d="M5 9v8M9.5 9v8M14.5 9v8M19 9v8"/><path d="M3 20h18"/>',
  bookOpen: '<path d="M12 6c-2-1.5-4-2-8-2v13c4 0 6 .5 8 2 2-1.5 4-2 8-2V4c-4 0-6 .5-8 2z"/><path d="M12 6v13"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/><path d="M3 12h18"/>',
  sitemap: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M5 16v-2h14v2"/>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9"/><path d="M17 12v3M20 12v2"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v1.5M12 14.5V16"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2z"/><path d="M6 4a2 2 0 0 0-2 2v2h2"/><path d="M10 9h6M10 13h6"/>',
  pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  cap: '<path d="M2 9l10-4 10 4-10 4z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
  news: '<path d="M4 5h13v14H4z"/><path d="M17 8h3v9a2 2 0 0 1-3 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
  scales: '<path d="M12 3v17"/><path d="M8 20h8"/><path d="M4 7h16"/><path d="M6 7l-3 6a3 3 0 0 0 6 0z"/><path d="M18 7l-3 6a3 3 0 0 0 6 0z"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/><path d="M10 21v-3h4v3"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.5a3 3 0 0 1 0 5.8"/><path d="M18 20c0-2.6-1-4.4-2.5-5.2"/>',
  heart: '<path d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.6 12 20 12 20z"/>',
  dollar: '<path d="M12 3v18"/><path d="M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.7 4.5 3.2 4.5 1.5 4.5 3.3-2 3-4.5 3-4.5-1.3-4.5-3"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  leaf: '<path d="M4 20c0-8 5-14 16-15 0 11-6 15-13 15"/><path d="M4 20c2-4 5-7 10-9"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 15h4"/>',
  pulse: '<path d="M2 12h4l2-5 3 10 2.5-6 1.5 3h7"/>',
  copyright: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5a3.6 3.6 0 1 0 0 5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9V16h-7v-2.1A6 6 0 0 1 12 3z"/>',
  check: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  star: '<path d="M12 4l2.4 5 5.6.8-4 4 1 5.6L12 16.8 6.9 19.4l1-5.6-4-4L9.6 9z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  back: '<path d="M9 6l6 6-6 6"/>'
};
function ic(name, cls) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"' + (cls ? ' class="' + cls + '"' : '') + '>' + (I[name] || '') + '</svg>';
}

/* ===================== بيانات ===================== */
var DATA = 'data/';
function loadCatalog() {
  if (S.cat) return Promise.resolve(S.cat);
  return getJSON(DATA + 'catalog.json').then(function (c) {
    S.cat = c; S.laws = c.laws; S.cats = c.categories;
    c.laws.forEach(function (l) { S.lawById[l.id] = l; });
    return c;
  });
}
function loadKB() {
  if (S.kb) return Promise.resolve(S.kb);
  return getJSON(DATA + 'kb.json').then(function (k) { S.kb = k; return k; });
}
function loadLex() {
  if (S.lex) return Promise.resolve(S.lex);
  return getJSON(DATA + 'lexicon.json').then(function (k) { S.lex = k; return k; }).catch(function () { S.lex = {}; return {}; });
}
function loadRulings() {
  if (S.rulings) return Promise.resolve(S.rulings);
  return getJSON(DATA + 'rulings.json').then(function (r) { S.rulings = r; return r; });
}
function loadGaz() {
  if (S.gaz) return Promise.resolve(S.gaz);
  return Promise.all([getJSON(DATA + 'gazette-issues.json'), getJSON(DATA + 'gazette-decisions.json')])
    .then(function (a) { S.gaz = { issues: a[0].issues, counts: a[0].counts, updated: a[0].updated, decs: a[1].decisions }; return S.gaz; });
}
function loadCorr() {
  if (S.corr) return Promise.resolve(S.corr);
  return getJSON(DATA + 'corrections.json').then(function (c) { S.corr = c; return c; });
}

/* فهرس البحث: يُحمَّل تدريجياً في الخلفية */
function loadSearchChunk(i) {
  if (S.chunks[i]) return S.chunks[i];
  S.chunks[i] = getJSON(DATA + 'search-' + (i + 1) + '.json').then(function (d) {
    var base = S.entries.length;
    d.e.forEach(function (e) {
      S.entries.push(e);
      S.norms.push(norm(e[3]));
    });
    S.chunkLoaded++;
    updateSearchBadge();
    return d;
  }).catch(function (e) { S.chunks[i] = null; throw e; });
  return S.chunks[i];
}
function primeSearch() {
  loadLex();
  loadSearchChunk(0).then(function () {
    S.searchReady = true;
    setTimeout(function () { loadSearchChunk(1).catch(function () {}); }, 1200);
    setTimeout(function () { loadSearchChunk(2).catch(function () {}); }, 4000);
    setTimeout(function () { loadSearchChunk(3).catch(function () {}); }, 8000);
  }).catch(function () {});
}
function updateSearchBadge() {
  var el = $('#idxState');
  if (el) el.textContent = 'فهرس البحث: ' + Math.round(100 * S.chunkLoaded / S.chunkTotal) + '%';
}

/* ===================== البحث ===================== */
function expandQuery(q) {
  var n = norm(q);
  var tokens = n.split(' ').filter(function (t) { return t.length > 1 && !/^(في|من|على|عن|الي|الى|او|و|ثم|هل|ما|هو|هي|ال)$/.test(t); });
  var lex = S.lex || {};
  var extra = [];
  (lex.syn || []).forEach(function (p) {
    var a = norm(p[0]), b = norm(p[1]);
    if (n.indexOf(a) >= 0 && tokens.indexOf(b) < 0) extra.push(b);
    if (n.indexOf(b) >= 0 && tokens.indexOf(a) < 0) extra.push(a);
  });
  (lex.ali || []).forEach(function (p) {
    var a = norm(p[0]), b = norm(p[1]);
    if (n.indexOf(a) >= 0 && tokens.indexOf(b) < 0) extra.push(b);
  });
  var concepts = [];
  (lex.conc || []).forEach(function (c) {
    var hits = (c.k || []).filter(function (k) { return n.indexOf(norm(k)) >= 0; }).length;
    if (hits >= 2) concepts.push(c);
  });
  return { raw: q, norm: n, tokens: tokens.concat(extra.filter(function (t) { return tokens.indexOf(t) < 0; })), concepts: concepts };
}

function lawWeight(lawId) {
  var w = { penal: 1.35, crimproc: 1.25, crimproc2025: 1.2, civil: 1.15, const: 1.1, arms: 1.1, drugs: 1.1 };
  return w[lawId] || 1;
}

function searchArticles(q, opts) {
  opts = opts || {};
  var ex = expandQuery(q);
  var toks = ex.tokens.slice();
  var res = [];
  if (!toks.length && !opts.law) return { ex: ex, rows: [] };
  var limit = opts.limit || 80;
  var m = /^\s*(?:الماده|ماده|م)\s*(\d+)/.exec(ex.norm);
  var wantLabel = m ? m[1] : null;
  for (var i = 0; i < S.entries.length; i++) {
    var e = S.entries[i];
    if (opts.law != null && e[0] !== opts.law) continue;
    var text = S.norms[i] || '';
    var score = 0, hit = 0;
    if (wantLabel && arDigits(e[1]).replace(/[^\d]/g, '') === wantLabel) score += 60;
    for (var t = 0; t < toks.length; t++) {
      var tok = toks[t];
      if (tok.length < 2) continue;
      if (text.indexOf(tok) >= 0) { hit++; score += 3 + Math.min(3, text.split(tok).length - 1); }
      if (norm(e[1]) === tok) score += 25;
    }
    if (!hit && !(wantLabel && score)) continue;
    if (hit && toks.length > 1) score += hit === toks.length ? 8 : 0;
    if (ex.norm.length > 4 && text.indexOf(ex.norm) >= 0) score += 14;
    score *= lawWeight(S.laws[e[0]] && S.laws[e[0]].id);
    if (e[2]) score += 1.5;
    res.push({ e: e, i: i, score: score, hit: hit });
  }
  res.sort(function (a, b) { return b.score - a.score; });
  return { ex: ex, rows: res.slice(0, limit), total: res.length };
}

function snippet(text, tokens, len) {
  len = len || 190;
  var t = String(text || '').replace(/\s+/g, ' ');
  var pos = -1;
  for (var i = 0; i < tokens.length; i++) {
    if (tokens[i].length < 3) continue;
    var p = t.indexOf(tokens[i]);
    if (p >= 0 && (pos < 0 || p < pos)) pos = p;
  }
  if (pos <= 40) return t.slice(0, len) + (t.length > len ? '…' : '');
  var start = Math.max(0, pos - 40);
  return '…' + t.slice(start, start + len) + (t.length > start + len ? '…' : '');
}
function highlight(text, tokens) {
  var out = esc(text);
  tokens.forEach(function (t) {
    if (t.length < 3) return;
    try {
      out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>');
    } catch (e) {}
  });
  return out;
}

/* ===================== توجيه ===================== */
var ROUTES = {};
var CURRENT = { name: 'home', title: 'EGYLEX AI', sub: 'مساعدك في القانون المصري' };

function parseHash() {
  var h = (location.hash || '').replace(/^#\/?/, '');
  var qi = h.indexOf('?');
  var qs = '';
  if (qi >= 0) { qs = h.slice(qi + 1); h = h.slice(0, qi); }
  var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
  var params = {};
  qs.split('&').forEach(function (kv) {
    if (!kv) return;
    var p = kv.split('=');
    params[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
  });
  return { name: parts[0] || 'home', args: parts.slice(1), params: params };
}

function go(hash, replace) {
  if (replace) location.replace('#' + hash); else location.hash = hash;
}

function render() {
  var r = parseHash();
  var view = $('#view');
  var fn = ROUTES[r.name] || ROUTES.home;
  CURRENT = { name: r.name, title: 'EGYLEX AI', sub: '' };
  $('#brandbar').style.display = r.name === 'home' ? '' : 'none';
  $('#btnBack').style.visibility = r.name === 'home' ? 'hidden' : 'visible';
  view.innerHTML = '<div class="loading"><div class="spinner"></div><div class="loading-t">بيحمّل…</div></div>';
  window.scrollTo(0, 0);
  Promise.resolve(fn(r)).then(function (html) {
    if (html == null) return;
    view.innerHTML = html;
    $('#hdrTitle').innerHTML = esc(CURRENT.title) + (CURRENT.sub ? '<small>' + esc(CURRENT.sub) + '</small>' : '');
    if (CURRENT.after) CURRENT.after();
    drawTabs(r);
  }).catch(function (e) {
    view.innerHTML = '<div class="empty">تعذّر تحميل الشاشة.<br>' + esc(e && e.message) + '</div>';
  });
}

var TABS = [
  { id: 'home', icon: 'chat', label: 'الرئيسية', hash: '/' },
  { id: 'laws', icon: 'bookOpen', label: 'الموسوعة', hash: '/laws' },
  { id: 'search', icon: 'bulb', label: 'البحث', hash: '/search' },
  { id: 'cases', icon: 'check', label: 'القضايا', hash: '/cases' },
  { id: 'more', icon: 'grid', label: 'المزيد', hash: '/more' }
];
function drawTabs(r) {
  var cur = r.name;
  var map = { home: 'home', laws: 'laws', law: 'laws', cat: 'laws', art: 'laws', search: 'search', analyze: 'search',
    cases: 'cases', kb: 'search', rulings: 'search', gaz: 'search', dash: 'more', verify: 'more', agents: 'more',
    plans: 'more', saved: 'more', sharh: 'more', memos: 'more', study: 'more', owner: 'more', corrections: 'more', more: 'more' };
  var active = map[cur] || '';
  $('#tabbar').innerHTML = TABS.map(function (t) {
    return '<button class="tab' + (t.id === active ? ' on' : '') + '" data-go="' + t.hash + '" aria-label="' + t.label + '">' + ic(t.icon) + '</button>';
  }).join('');
}

/* ===================== الشاشة الرئيسية ===================== */
var TILES = [
  ['التحقق', 'shield', '/verify'],
  ['الوكلاء', 'gavel', '/agents'],
  ['القضايا', 'folderSearch', '/cases'],
  ['الأحكام', 'bank', '/rulings'],
  ['الموسوعة', 'bookOpen', '/laws'],
  ['العقل', 'briefcase', '/kb'],
  ['القيادة', 'sitemap', '/dash', 1],
  ['المالك', 'key', '/owner'],
  ['الخطط', 'crown', '/plans'],
  ['الخزنة', 'vault', '/saved'],
  ['الفقهاء', 'scroll', '/sharh'],
  ['المذكرات', 'pen', '/memos'],
  ['الجامعة', 'cap', '/study'],
  ['الجريدة', 'news', '/gaz']
];
var CAT_ICON = {
  dustori: 'bank', genai: 'scales', ijraat: 'gavel', madani: 'bookOpen', murafaat: 'file',
  tijari: 'briefcase', idari: 'building', amal: 'users', usra: 'heart', darayeb: 'dollar',
  shahr: 'home', biah: 'leaf', ma3lomatia: 'cpu', bunuk: 'card', tibbi: 'pulse', fikriya: 'copyright'
};
var ROLES = [['wakil', 'وكيل نيابة', 'shield'], ['qadi', 'قاضي', 'scales'], ['muhami', 'محامي', 'gavel'],
  ['bahith', 'باحث', 'search'], ['ustaz', 'أستاذ/طالب', 'cap']];

ROUTES.home = function () {
  CURRENT.title = 'EGYLEX AI'; CURRENT.sub = 'مساعدك في القانون المصري';
  return loadCatalog().then(function (c) {
    var tiles = TILES.map(function (t) {
      return '<button class="tile' + (t[3] ? ' on' : '') + '" data-go="' + t[2] + '">' + ic(t[1]) + '<span>' + t[0] + '</span></button>';
    }).join('');
    var cats = c.categories.map(function (k) {
      return '<button class="cat" data-go="/cat/' + k.id + '">' + ic(CAT_ICON[k.id] || 'file') +
        '<b>' + k.name + '</b><i>' + num(k.articles) + ' مادة</i></button>';
    }).join('');
    var roles = ROLES.map(function (r) {
      return '<button class="role' + (S.role === r[0] ? ' on' : '') + '" data-role="' + r[0] + '">' + ic(r[2]) + '<span>' + r[1] + '</span></button>';
    }).join('');
    CURRENT.after = function () {
      var q = $('#homeQ');
      if (q) q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doSearch(); });
      var g = $('#btnGo'); if (g) g.onclick = doSearch;
      var a = $('#btnAnalyze'); if (a) a.onclick = function () {
        var v = (q && q.value || '').trim();
        go('/agents' + (v ? '?t=' + encodeURIComponent(v) : ''));
      };
      updateSearchBadge();
    };
    return '' +
      '<div class="tiles">' + tiles + '</div>' +
      '<div class="card gold">' +
        '<div class="search-title">ابحث كما تفكر: واقعة، مادة، رقم قرار أو سؤال قانوني</div>' +
        '<div class="search-row">' +
          '<input class="search-input" id="homeQ" placeholder="سرقة بظرف مشدد… المادة 241 ر…" autocomplete="off">' +
          '<button class="btn gold" id="btnGo">' + ic('search') + 'بحث</button>' +
          '<button class="btn ghost" id="btnAnalyze">حلّل</button>' +
        '</div>' +
        '<div class="roles">' + roles + '</div>' +
        '<div class="hint">مساعد المحقق: محاضر، خط زمني، أسئلة استجواب، أدلة وتناقضات، قيد ووصف - دون تقرير إدانة</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><h2>تصنيف القانون</h2>' + ic('bookOpen') + '</div>' +
        '<div class="cats">' + cats + '</div>' +
      '</div>';
  });
};

function doSearch() {
  var q = ($('#homeQ') && $('#homeQ').value || '').trim();
  if (!q) { toast('اكتب كلمة أو رقم مادة'); return; }
  go('/search?q=' + encodeURIComponent(q));
}

/* ===================== نتائج البحث ===================== */
function lawName(i) { var l = S.laws[i]; return l ? l.name : ''; }
function lawNum(i) { var l = S.laws[i]; return l ? l.number : ''; }
function artHref(lawIdx, label) {
  var l = S.laws[lawIdx];
  return '/art/' + l.id + '/' + encodeURIComponent(label);
}

ROUTES.search = function (r) {
  var q = r.params.q || '';
  CURRENT.title = 'البحث'; CURRENT.sub = q;
  return loadCatalog().then(function () {
    return loadSearchChunk(0).catch(function () {});
  }).then(function () {
    var res = searchArticles(q, { limit: 60 });
    var tokens = res.ex.tokens;
    var rows = res.rows.map(function (x) {
      var e = x.e, l = S.laws[e[0]];
      return '<button class="row-item" data-go="' + artHref(e[0], e[1]) + '">' +
        '<div class="ri-t">المادة ' + esc(e[1]) + ' — ' + esc(l.name) + '</div>' +
        '<div class="ri-s">' + highlight(snippet(e[3], tokens), tokens) + '</div>' +
        '<div class="ri-m"><span class="badge">' + esc(l.number) + '</span>' +
        (e[2] ? '<span class="badge ok">نص رسمي</span>' : '<span class="badge mut">نسخة غير رسمية</span>') +
        (l.sharh ? '<span class="badge gold">شرح</span>' : '') + '</div></button>';
    }).join('');
    CURRENT.after = function () {
      var box = $('#sq');
      if (box) {
        box.value = q;
        box.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') go('/search?q=' + encodeURIComponent(box.value.trim())); });
      }
      updateSearchBadge();
    };
    var concepts = res.ex.concepts.map(function (c) { return c.t; }).slice(0, 4);
    return '<div class="card">' +
        '<div class="search-row"><input class="search-input" id="sq" placeholder="ابحث في ' + num(S.cat.counts.articles) + ' مادة" autocomplete="off">' +
        '<button class="btn gold" id="btnGo2">' + ic('search') + 'بحث</button></div>' +
        (concepts.length ? '<div class="ri-m" style="margin-top:10px">' + concepts.map(function (t) { return '<span class="badge gold">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="progress" id="idxState"></div>' +
      '</div>' +
      (rows ? '<div class="sect-title"><b>' + num(res.total) + ' نتيجة</b> — مرتبة بالأقرب</div>' + rows
            : '<div class="empty">لا نتائج لهذا البحث بعد.<br>' + (S.chunkLoaded < S.chunkTotal ? 'الفهرس لسه بيتحمّل… جرّب تاني بعد ثانية.' : 'جرّب كلمة أخرى أو رقم مادة.') + '</div>');
  });
};

/* ===================== صفحة المادة ===================== */
function loadLawFull(law) {
  var p = law.official ? DATA + 'official/' + law.official + '.json' : DATA + 'laws/' + law.id + '.json';
  return getJSON(p);
}
/* دمج الطبقة الرسمية مع المواد غير المشمولة بها، مع تعليم مصدر كل مادة */
function loadLawMerged(law) {
  var jobs = [loadLawFull(law)];
  if (law.official) jobs.push(getJSON(DATA + 'laws/' + law.id + '.json').catch(function () { return null; }));
  return Promise.all(jobs).then(function (a) {
    var main = a[0] || { articles: [] };
    var arts = (main.articles || []).map(function (x) { x = Object.assign({}, x); x.off = !!law.official; return x; });
    if (law.official && a[1]) {
      var seen = {};
      arts.forEach(function (x) { seen[norm(x.label)] = 1; });
      var byNorm = {};
      arts.forEach(function (x) { byNorm[norm(x.label)] = x; });
      (a[1].articles || []).forEach(function (x) {
        var k = norm(x.label);
        if (seen[k]) { if (x.aliases && byNorm[k] && !byNorm[k].aliases) byNorm[k].aliases = x.aliases; return; }
        var c = Object.assign({}, x); c.off = false; arts.push(c);
      });
    }
    return { articles: arts, main: main };
  });
}
function findArticle(lawData, label) {
  var want = norm(label);
  var list = lawData.articles || [];
  for (var i = 0; i < list.length; i++) {
    var a = list[i];
    if (norm(a.label) === want || norm(String(a.label)) === want) return a;
    if (a.n != null && norm(String(a.n)) === want) return a;
    if (a.aliases) { for (var q = 0; q < a.aliases.length; q++) { if (norm(String(a.aliases[q])) === want) return a; } }
  }
  return null;
}

/* تنبيه النفاذ: مادة لسه ما دخلتش حيز النفاذ */
var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function effFuture(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return false;
  var d = new Date(+m[1], (+m[2]) - 1, +m[3]);
  var t = new Date(); t.setHours(0, 0, 0, 0);
  return d.getTime() > t.getTime();
}
function effAr(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return String(s || '');
  return (+m[3]) + ' ' + AR_MONTHS[(+m[2]) - 1] + ' ' + m[1];
}

ROUTES.art = function (r) {
  var slug = r.args[0], label = r.args[1] || '';
  var law = S.lawById[slug];
  return loadCatalog().then(function () {
    law = S.lawById[slug];
    if (!law) throw new Error('قانون غير معروف: ' + slug);
    CURRENT.title = 'المادة ' + label; CURRENT.sub = law.name;
    return Promise.all([
      loadLawMerged(law),
      getJSON(DATA + 'sharh/' + slug + '.json').catch(function () { return null; })
    ]);
  }).then(function (a) {
    var data = a[0], sharh = a[1];
    var art = findArticle(data, label);
    if (!art) {
      return '<div class="empty">لم تُوجد المادة ' + esc(label) + ' في ' + esc(law.name) + '.<br><button class="btn gold" style="margin-top:14px" data-go="/law/' + slug + '">كل مواد القانون</button></div>';
    }
    var official = art.off === true;
    var repealed = art.repealed === true || art.status === 'repealed';
    var repNote = art.repeal_note || (repealed ? ('ملغاة بحسب ' + (art.repealed_basis || 'نسخة مركز معلومات محكمة النقض')) : '');
    var bodyRaw = String(art.text || '').trim();
    var bodyStub = !bodyRaw || /^ملغاة[\s.۔]*$/.test(bodyRaw);
    var histNote = art.historical_note || (repealed && !bodyStub ? bodyRaw : '');
    var sh = sharh && (sharh[art.label] || sharh[String(art.n)] || sharh[norm(art.label)]);
    var html = '<div class="art-head">' +
      '<div class="law">' + esc(law.name) + ' — ' + esc(law.number) + '</div>' +
      '<h1>المادة ' + esc(art.label) + '</h1>' +
      '<div class="art-meta">' +
        (official ? '<span class="badge ok">نص رسمي متحقق</span>' : '<span class="badge warn">نسخة غير رسمية — قيد المراجعة</span>') +
        (sh ? '<span class="badge gold">شرح</span>' : '') +
        (art.amended ? '<span class="badge warn">معدّلة</span>' : '') +
        (art.eff && effFuture(art.eff) ? '<span class="badge warn">غير نافذ — يبدأ العمل به في ' + esc(effAr(art.eff)) + '</span>' : '') +
        (repealed ? '<span class="badge del">ملغاة</span>' : '') +
      '</div>' +
      '</div>' +
      (art.section_title ? '<div class="sec-h"><span class="sec-k">باب/فصل</span>' + esc(art.section_title) + '</div>' : '') +
      '<div class="card">' +
      (repealed ? '<div class="rep-banner"><b>مادة ملغاة.</b> مش سارية — الحاشية الرسمية تحت، والنص القديم للعلم فقط.</div>' : '<div class="art-text">' + esc(art.text || '—') + '</div>') +
      (repealed && histNote ? '<details class="hist"><summary>النص التاريخي — غير ساري (للعلم فقط)</summary><div class="hist-body">' + esc(histNote) + '</div></details>' : '') +
      (art.extra_paragraph_text ? '<div class="extra-para"><div class="extra-para-h">فقرة إضافية غير مؤكدة — مش من صورة المصدر</div><div style="opacity:.85">' + esc(art.extra_paragraph_text) + '</div></div>' : '') +
      (art.risk_note ? '<div class="note"><b>تنبيه الترقيم:</b> ' + esc(art.risk_note) + '</div>' : '') +
      (repealed && repNote ? '<div class="note"><b>حالة المادة:</b> ' + esc(repNote) + '</div>' : '') +
      (art.text_note ? '<div class="note">' + esc(art.text_note) + '</div>' : '') +
      (art.paragraph_note ? '<div class="note">' + esc(art.paragraph_note) + '</div>' : '') +
      (art.partial_repeal_note ? '<div class="note">' + esc(art.partial_repeal_note) + '</div>' : '') +
      (art.missing_paragraph ? '<div class="note"><b>فقرة ناقصة:</b> ' + esc(art.missing_paragraph.note || '') + (art.missing_paragraph.law ? ' (القانون ' + esc(art.missing_paragraph.law) + ')' : '') + '</div>' : '') +
      (official ? '<div class="kv">' +
        '<div><b>المستند:</b> ' + esc(art.doc || '—') + (art.page ? ' — ص ' + esc(art.page) : '') + '</div>' +
        (art.verification ? '<div><b>التحقق:</b> ' + esc(art.verification) + '</div>' : '') +
        (art.amendment_status ? '<div><b>التعديلات:</b> ' + esc(art.amendment_status) + '</div>' : '') +
        (art.notes && art.notes !== repNote ? '<div><b>حواشٍ:</b> ' + esc(art.notes) + '</div>' : '') +
        (art.eff ? '<div><b>النفاذ:</b> ' + esc(art.eff) + (art.eff_basis ? ' — ' + esc(art.eff_basis) : '') + '</div>' : '') +
        (art.url ? '<div><b>المصدر:</b> <a href="' + esc(art.url) + '" target="_blank" rel="noopener">فتح الصفحة الرسمية</a></div>' : '') +
        (art.page_image ? '<div><b>صورة الصفحة:</b> <a href="' + esc(DATA + art.page_image) + '" target="_blank" rel="noopener">عرض صورة ص ' + esc(art.page || '') + '</a></div>' : '') +
        (art.page_image_status && !art.page_image ? '<div><b>صورة الصفحة:</b> النص الرسمي من الهيئة العامة لشئون المطابع الأميرية، صورة الصفحة غير متاحة</div>' : '') +
        '</div>' : '<div class="kv"><div><b>المصدر:</b> ' + esc(law.source || 'نسخة غير رسمية') + '</div><div>' + esc(law.status || '') + '</div></div>') +
      '</div>' +
      (sh ? '<div class="card"><div class="card-h"><h2>الشرح</h2>' + ic('scroll') + '</div>' +
        (sh.d ? '<div class="sharh-block"><h3>المعنى</h3><p>' + esc(sh.d) + '</p></div>' : '') +
        (sh.p ? '<div class="sharh-block"><h3>العقوبة</h3><p>' + esc(sh.p) + '</p></div>' : '') +
        (sh.k && sh.k.length ? '<div class="sharh-block"><h3>أركان ومحاور</h3><ul>' + sh.k.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
        (sh.x ? '<div class="sharh-block"><h3>مثال</h3><p>' + esc(sh.x) + '</p></div>' : '') +
        '</div>' : '') +
      '<div class="art-actions">' +
        '<button class="btn" id="btnCopy">' + ic('copy') + 'نسخ النص</button>' +
        '<button class="btn" id="btnSave">' + ic('star') + 'حفظ</button>' +
        '<button class="btn" data-go="/law/' + slug + '">كل المواد</button>' +
      '</div>' +
      '<div class="note">النصوص تُراجع مع الجريدة الرسمية؛ وما لم يُتحقق من أصله الرسمي معلَّم بذلك. راجع الأصل قبل الاستشهاد أمام جهة قضائية.</div>';

    CURRENT.after = function () {
      var b = $('#btnCopy');
      if (b) b.onclick = function () {
        var t = 'المادة ' + art.label + ' — ' + law.name + ' (' + law.number + ')\n' + (repealed ? ('ملغاة — ' + repNote + (histNote ? '\n\nالنص التاريخي (غير ساري):\n' + histNote : '')) : (art.text || ''));
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('تم النسخ'); });
        else toast('النسخ غير متاح');
      };
      var sv = $('#btnSave');
      if (sv) sv.onclick = function () {
        var list = load('ex_saved', []);
        list.unshift({ t: 'المادة ' + art.label, s: law.name, h: '#/art/' + slug + '/' + encodeURIComponent(art.label), d: new Date().toISOString().slice(0, 10) });
        store('ex_saved', list.slice(0, 200)); toast('اتحفظت في الخزنة');
      };
    };
    return html;
  });
};

/* ===================== صفحة القانون ===================== */
ROUTES.law = function (r) {
  var slug = r.args[0];
  return loadCatalog().then(function () {
    var law = S.lawById[slug];
    if (!law) throw new Error('قانون غير معروف');
    CURRENT.title = law.name; CURRENT.sub = law.number;
    var annexP = law.official ? getJSON(DATA + 'official/' + law.official + '-annexes.json').catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([loadLawMerged(law), annexP]).then(function (r) { return { law: law, data: r[0], annex: r[1] }; });
  }).then(function (o) {
    var law = o.law, list = o.data.articles || [], annex = o.annex;
    var nOfficial = list.filter(function (x) { return x.off; }).length;
    CURRENT.after = function () {
      var box = $('#lawQ');
      if (box) box.addEventListener('input', function () {
        var v = norm(box.value);
        $$('#lawList .row-item').forEach(function (el) {
          var t = norm(el.getAttribute('data-k'));
          el.style.display = (!v || t.indexOf(v) >= 0) ? '' : 'none';
        });
      });
    };
    var prevSec = null;
    var rows = list.map(function (a) {
      var secH = '';
      if (a.section_title && a.section_title !== prevSec) { secH = '<div class="sec-row">' + esc(a.section_title) + '</div>'; }
      prevSec = a.section_title || prevSec;
      return secH + '<button class="row-item" data-k="' + esc(a.label + ' ' + (a.text || '').slice(0, 120)) + '" data-go="/art/' + slug + '/' + encodeURIComponent(a.label) + '">' +
        '<div class="ri-t">المادة ' + esc(a.label) + (a.off ? '' : ' <span class="badge warn" style="font-size:9.5px">غير رسمي</span>') + (a.risk_note ? ' <span class="badge warn" style="font-size:9.5px">ترقيم مشكوك</span>' : '') + ((a.repealed || a.status === 'repealed') ? ' <span class="badge del" style="font-size:9.5px">ملغاة</span>' : '') + '</div>' +
        '<div class="ri-s">' + esc((a.text || '').slice(0, 150)) + '</div></button>';
    }).join('');
    return '<div class="card"><div class="card-h"><h2>' + esc(law.name) + '</h2>' + ic('bookOpen') + '</div>' +
      '<div class="ri-m"><span class="badge">' + esc(law.number) + '</span>' +
      '<span class="badge">' + num(list.length) + ' مادة</span>' +
      (law.official ? '<span class="badge ok">نص رسمي</span>' : '<span class="badge warn">نسخة غير رسمية</span>') +
      (law.pending_official ? '<span class="badge warn">النص الرسمي قيد الاستكمال</span>' : '') +
      (law.official ? '<span class="badge">رسمي ' + num(nOfficial) + '/' + num(list.length) + '</span>' : '') +
      (law.sharh ? '<span class="badge gold">شرح متاح</span>' : '') + '</div>' +
      '<div style="margin-top:10px;font-size:12.5px;color:var(--muted)">' + esc(law.status || '') + '</div>' +
      '<input class="field" id="lawQ" placeholder="ابحث داخل مواد القانون" style="margin-top:11px" autocomplete="off">' +
      '</div>' + annexHtml(annex) + '<div id="lawList">' + rows + '</div>';
  });
};

function annexHtml(annex) {
  if (!annex || !annex.tables || !annex.tables.length) return '';
  var tables = annex.tables.map(function (t) {
    var secs = (t.sections || []).map(function (sec) {
      var head = sec.columns && sec.columns.length
        ? '<div class="ri-m" style="margin:6px 0">' + sec.columns.map(function (c) { return '<span class="badge">' + esc(c) + '</span>'; }).join('') + '</div>' : '';
      var intro = sec.intro ? '<div class="kv" style="border:0;padding-top:0;margin-top:4px">' + esc(sec.intro) + '</div>' : '';
      var rows = (sec.rows || []).map(function (r) {
        return '<li>' + esc((Array.isArray(r) ? r.join(' — ') : String(r))) + '</li>';
      }).join('');
      return '<div class="annex-sec">' + (sec.name ? '<h4>' + esc(sec.name) + '</h4>' : '') +
        (sec.pages && sec.pages.length ? '<span class="badge">ص ' + esc(sec.pages.join('-')) + '</span>' : '') +
        intro + head + (rows ? '<ul>' + rows + '</ul>' : '') + '</div>';
    }).join('');
    var notes = (t.notes || []).map(function (x) { return '<div class="kv">' + esc(x) + '</div>'; }).join('');
    return '<details class="annex"><summary><b>' + esc(t.t) + '</b></summary>' + secs + notes + '</details>';
  }).join('');
  var memo = '';
  if (annex.memo && annex.memo.paragraphs && annex.memo.paragraphs.length) {
    memo = '<details class="annex"><summary><b>' + esc(annex.memo.title) + '</b> <span class="badge warn">غير ملزمة</span></summary>' +
      (annex.memo.status ? '<div class="kv" style="border:0">' + esc(annex.memo.status) + '</div>' : '') +
      annex.memo.paragraphs.map(function (x) { return '<p style="font-size:13.5px;line-height:1.95;color:var(--text-2)">' + esc(x) + '</p>'; }).join('') +
      '</details>';
  }
  var gaps = '';
  if (annex.data_gaps && annex.data_gaps.length) {
    gaps = '<div class="rep-banner" style="margin:0 0 10px"><b>الجداول ناقصة.</b> ' +
      annex.data_gaps.map(function (g) { return esc(g.where || '') + (g.pages && g.pages.length ? ' (ص ' + esc(g.pages.join('-')) + ')' : '') + ' — ' + esc(g.note || ''); }).join('<br>') +
      '</div>';
  }
  return '<div class="card"><div class="card-h"><h2>الجداول والمرفقات</h2>' + ic('file') + '</div>' + gaps + tables + memo + '</div>';
}

/* ===================== تصنيف ===================== */
ROUTES.cat = function (r) {
  var cid = r.args[0];
  return loadCatalog().then(function () {
    var c = S.cats.filter(function (x) { return x.id === cid; })[0];
    if (!c) throw new Error('تصنيف غير معروف');
    CURRENT.title = c.name; CURRENT.sub = num(c.articles) + ' مادة';
    var rows = c.laws.map(function (id) {
      var l = S.lawById[id];
      if (!l) return '';
      return '<button class="row-item" data-go="/law/' + l.id + '">' +
        '<div class="ri-t">' + esc(l.name) + '</div>' +
        '<div class="ri-s">' + esc(l.number) + ' — ' + num(l.articles) + ' مادة' + (l.status ? ' — ' + esc(l.status) : '') + '</div>' +
        '<div class="ri-m">' + (l.official ? '<span class="badge ok">نص رسمي</span>' : '') + (l.sharh ? '<span class="badge gold">شرح</span>' : '') + '</div></button>';
    }).join('');
    return '<div class="sect-title"><b>' + esc(c.name) + '</b> — ' + c.laws.length + ' قانون</div>' + rows;
  });
};

/* ===================== الموسوعة ===================== */
ROUTES.laws = function () {
  CURRENT.title = 'الموسوعة القانونية'; CURRENT.sub = '';
  return loadCatalog().then(function (c) {
    CURRENT.sub = num(c.counts.laws) + ' قانون — ' + num(c.counts.articles) + ' مادة';
    CURRENT.after = function () {
      var box = $('#encQ');
      box.addEventListener('input', function () {
        var v = norm(box.value);
        $$('#encList .row-item').forEach(function (el) {
          el.style.display = (!v || norm(el.getAttribute('data-k')).indexOf(v) >= 0) ? '' : 'none';
        });
      });
    };
    var rows = c.laws.map(function (l) {
      return '<button class="row-item" data-k="' + esc(l.name + ' ' + l.number) + '" data-go="/law/' + l.id + '">' +
        '<div class="ri-t">' + esc(l.name) + '</div>' +
        '<div class="ri-s">' + esc(l.number) + ' — ' + num(l.articles) + ' مادة</div>' +
        '<div class="ri-m">' + (l.official ? '<span class="badge ok">نص رسمي</span>' : '') +
        (l.pending_official ? '<span class="badge warn">قيد الاستكمال</span>' : '') +
        (l.sharh ? '<span class="badge gold">شرح</span>' : '') +
        (l.status && l.status.indexOf('ملغ') >= 0 ? '<span class="badge warn">ملغي</span>' : '') + '</div></button>';
    }).join('');
    return '<div class="card"><input class="field" id="encQ" placeholder="ابحث باسم القانون أو رقمه" style="margin:0" autocomplete="off"></div>' +
      '<div class="sect-title"><b>' + num(c.counts.laws) + '</b> قانون متاح — منها ' + c.counts.official_laws + ' بالنص الرسمي الكامل</div>' +
      '<div id="encList">' + rows + '</div>';
  });
};

/* ===================== الأحكام ===================== */
ROUTES.rulings = function (r) {
  CURRENT.title = 'الأحكام والمبادئ'; CURRENT.sub = 'محكمة النقض';
  return loadRulings().then(function (list) {
    var q = r.params.q || '';
    var rows = list.map(function (x, i) {
      return { x: x, i: i, k: norm(x.title + ' ' + x.appeal + ' ' + x.text.slice(0, 400)) };
    });
    var nq = norm(q);
    if (nq) rows = rows.filter(function (o) { return o.k.indexOf(nq) >= 0 || o.x.text.indexOf(q) >= 0; });
    var html = rows.slice(0, 60).map(function (o) {
      return '<button class="row-item" data-go="/ruling/' + o.i + '">' +
        '<div class="ri-t">' + esc(o.x.title || 'حكم نقض') + '</div>' +
        '<div class="ri-s">' + esc(o.x.text.replace(/\s+/g, ' ').slice(0, 160)) + '</div>' +
        (o.x.appeal ? '<div class="ri-m"><span class="badge">الطعن ' + esc(o.x.appeal) + '</span></div>' : '') + '</button>';
    }).join('');
    CURRENT.after = function () {
      var b = $('#rq');
      if (b) b.addEventListener('keydown', function (e) { if (e.key === 'Enter') go('/rulings?q=' + encodeURIComponent(b.value.trim())); });
    };
    return '<div class="card"><div class="search-row"><input class="search-input" id="rq" placeholder="كلمة، مبدأ، أو رقم طعن" autocomplete="off">' +
      '<button class="btn gold" data-go="/rulings?q=" id="rgo">' + ic('search') + 'بحث</button></div>' +
      '<div class="progress">' + num(list.length) + ' حكم نقض — لقطة مختارة</div></div>' +
      (html || '<div class="empty">لا نتائج</div>');
  });
};

ROUTES.ruling = function (r) {
  var idx = parseInt(r.args[0], 10);
  return loadRulings().then(function (list) {
    var x = list[idx];
    if (!x) throw new Error('حكم غير موجود');
    CURRENT.title = 'حكم نقض'; CURRENT.sub = x.appeal ? 'طعن ' + x.appeal : '';
    CURRENT.after = function () {
      var b = $('#btnCopyR');
      if (b) b.onclick = function () {
        if (navigator.clipboard) navigator.clipboard.writeText(x.text).then(function () { toast('تم النسخ'); });
      };
    };
    return '<div class="card"><div class="card-h"><h2>' + esc(x.title || 'حكم') + '</h2>' + ic('bank') + '</div>' +
      (x.appeal ? '<div class="ri-m"><span class="badge">الطعن ' + esc(x.appeal) + '</span><span class="badge mut">حقيقية غير موثقة</span></div>' : '') +
      '<div class="art-text" style="margin-top:12px;font-size:15px">' + esc(x.text) + '</div></div>' +
      '<div class="art-actions"><button class="btn" id="btnCopyR">' + ic('copy') + 'نسخ</button>' +
      '<button class="btn" data-go="/rulings">كل الأحكام</button></div>' +
      '<div class="note">نصوص أحكام مضمّنة منشورة؛ لم تُقابل بنسخة رسمية من المحكمة في هذه النسخة.</div>';
  });
};

/* ===================== العقل (قاعدة المعرفة) ===================== */
ROUTES.kb = function (r) {
  CURRENT.title = 'العقل'; CURRENT.sub = 'قاعدة معرفة الجرائم';
  return loadKB().then(function (list) {
    var q = r.params.q || '';
    var nq = norm(q);
    var rows = list.filter(function (e) {
      if (!nq) return true;
      return norm(e.t + ' ' + (e.q || '') + ' ' + (e.k || []).join(' ')).indexOf(nq) >= 0;
    }).map(function (e) {
      var arts = (e.articles || []).map(function (a) { return (a.n || a.num || a.article || ''); }).filter(Boolean);
      return '<button class="row-item" data-go="/kbi/' + encodeURIComponent(e.id) + '">' +
        '<div class="ri-t">' + esc(e.t) + '</div>' +
        '<div class="ri-s">' + esc(e.q || '') + '</div>' +
        '<div class="ri-m">' + arts.slice(0, 5).map(function (n) { return '<span class="badge">م ' + esc(n) + '</span>'; }).join('') +
        ((e.elements || []).length ? '<span class="badge gold">' + e.elements.length + ' ركن</span>' : '') + '</div></button>';
    }).join('');
    CURRENT.after = function () {
      var b = $('#kbq');
      if (b) b.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') go('/kb?q=' + encodeURIComponent(b.value.trim())); });
    };
    return '<div class="card"><div class="search-row"><input class="search-input" id="kbq" placeholder="ابحث في ' + list.length + ' بطاقة جريمة" autocomplete="off">' +
      '<button class="btn gold" id="kbg">' + ic('search') + '</button></div></div>' + (rows || '<div class="empty">لا نتائج</div>');
  });
};

ROUTES.kbi = function (r) {
  var id = r.args[0];
  return loadKB().then(function (list) {
    var e = list.filter(function (x) { return x.id === id; })[0];
    if (!e) throw new Error('بطاقة غير موجودة');
    CURRENT.title = e.t; CURRENT.sub = 'قاعدة المعرفة';
    var qs = e.questions || {};
    var sec = function (title, icon, body) {
      return body ? '<div class="card"><div class="card-h"><h2>' + title + '</h2>' + ic(icon) + '</div>' + body + '</div>' : '';
    };
    var arts = (e.articles || []).map(function (a) {
      var n = a.n || a.num || a.article || '';
      var law = S.lawById[a.l] || S.lawById[a.law];
      var href = law ? '#/art/' + law.id + '/' + encodeURIComponent(n) : '';
      return '<button class="row-item" ' + (href ? 'data-go="' + href + '"' : '') + '><div class="ri-t">المادة ' + esc(n) + (law ? ' — ' + esc(law.name) : '') + '</div>' +
        '<div class="ri-s">' + esc((a.text || '').slice(0, 160)) + '</div></button>';
    }).join('');
    var qhtml = '';
    ['witness', 'accused'].forEach(function (k) {
      if (qs[k] && qs[k].length) {
        qhtml += '<div class="sharh-block"><h3>' + (k === 'witness' ? 'أسئلة الشهود' : 'أسئلة المتهم') + '</h3><ul>' +
          qs[k].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      }
    });
    return '<div class="card"><div class="card-h"><h2>' + esc(e.t) + '</h2>' + ic('briefcase') + '</div>' +
        '<div class="art-text" style="font-size:15px">' + esc(e.q || '') + '</div>' +
        '<div class="ri-m">' + (e.elements || []).map(function (x) { return '<span class="badge gold">' + esc(x) + '</span>'; }).join('') + '</div></div>' +
      sec('المواد', 'bookOpen', arts) +
      sec('أسئلة التحقيق', 'chat', qhtml) +
      sec('أدلة مطلوبة', 'shield', (e.steps || []).length ? '<ul class="art-text" style="font-size:14.5px">' + e.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      sec('دفوع', 'gavel', (e.defenses || []).length ? '<ul class="art-text" style="font-size:14.5px">' + e.defenses.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      sec('قرارات النيابة', 'check', (e.decisions || []).length ? '<ul class="art-text" style="font-size:14.5px">' + e.decisions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
  });
};

/* ===================== الجريدة ===================== */
ROUTES.gaz = function (r) {
  CURRENT.title = 'الجريدة الرسمية'; CURRENT.sub = '';
  var tab = r.params.tab || 'waqai';
  return loadGaz().then(function (g) {
    var issues = g.issues.filter(function (x) { return tab === 'waqai' ? (x[3] === 'waqai' || !x[3]) : x[3] === tab; });
    var decs = g.decs.filter(function (d) { return d[3] === tab || (tab === 'waqai' && !d[3]); });
    var rows = issues.slice(0, 40).map(function (x) {
      return '<button class="row-item" data-go="/gazi/' + encodeURIComponent(x[0]) + '">' +
        '<div class="ri-t">' + esc(gazTitle(x)) + '</div>' +
        '<div class="ri-s">' + esc(x[2]) + (x[5] ? ' — ' + esc(x[5]) : '') + '</div>' +
        (x[7] ? '<div class="ri-m"><span class="badge ok">PDF متاح</span></div>' : '') + '</button>';
    }).join('');
    var drows = decs.slice(0, 20).map(function (d) {
      return '<button class="row-item" ' + (d[7] ? 'data-link="' + esc(d[7]) + '"' : '') + '>' +
        '<div class="ri-t">' + esc(d[0] || 'قرار') + '</div>' +
        '<div class="ri-s">أرقام ' + esc(d[1]) + ' لسنة ' + esc(d[2]) + ' — ' + esc(d[4]) + '</div></button>';
    }).join('');
    var tabs = [['waqai', 'الوقائع'], ['official', 'الجريدة الرسمية'], ['ministerial', 'قرارات وزارية'], ['presidential', 'قرارات رئاسية']]
      .map(function (t) { return '<button class="chip' + (tab === t[0] ? ' on' : '') + '" data-go="/gaz?tab=' + t[0] + '">' + t[1] + '</button>'; }).join('');
    return '<div class="chips">' + tabs + '</div>' +
      '<div class="sect-title"><b>' + num(g.counts.issues) + ' عدد</b> — ' + num(g.counts.decisions) + ' قرار — آخر تحديث ' + esc(g.updated.slice(0, 10)) + '</div>' +
      '<div class="screen-pad">' + (rows || '<div class="empty">لا أعداد في هذا التصنيف</div>') + '</div>' +
      (drows ? '<div class="sect-title"><b>قرارات مرتبطة</b></div><div class="screen-pad">' + drows + '</div>' : '') +
      '<div class="note">الأرشيف الكامل والتصفح بالسنوات في صفحة الجريدة: <a href="gazette/" target="_blank">فتح أرشيف الجريدة</a></div>';
  });
};

function gazTitle(x) {
  var t = String(x[1] || '');
  t = t.replace(/\|\s*بتاريخ[^-]*/g, ' ').replace(/\d{4}-\d{2}-\d{2}/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) t = 'عدد الجريدة الرسمية';
  if (x[4] && t.indexOf(x[4]) < 0) t += ' — العدد ' + x[4];
  if (x[5]) t += ' (' + x[5] + ')';
  return t;
}
ROUTES.gazi = function (r) {
  var id = r.args[0];
  return loadGaz().then(function (g) {
    var x = g.issues.filter(function (i) { return i[0] === id; })[0];
    if (!x) throw new Error('عدد غير موجود');
    CURRENT.title = 'عدد الجريدة'; CURRENT.sub = x[2];
    var decs = g.decs.filter(function (d) { return d[5] === id; });
    return '<div class="card"><div class="card-h"><h2>' + esc(gazTitle(x)) + '</h2>' + ic('news') + '</div>' +
      '<div class="ri-m"><span class="badge">' + esc(x[2]) + '</span>' + (x[4] ? '<span class="badge">العدد ' + esc(x[4]) + '</span>' : '') + '</div>' +
      (x[7] ? '<div class="art-actions" style="margin:12px 0 0"><a class="btn gold" href="' + esc(x[7]) + '" target="_blank" rel="noopener">فتح PDF</a></div>' : '') +
      (x[6] ? '<div class="kv"><b>الصفحة:</b> <a href="' + esc(x[6]) + '" target="_blank" rel="noopener">' + esc(x[6]) + '</a></div>' : '') +
      '</div>' +
      (decs.length ? '<div class="sect-title"><b>قرارات هذا العدد</b></div><div class="screen-pad">' + decs.map(function (d) {
        return '<div class="row-item"><div class="ri-t">' + esc(d[0]) + '</div><div class="ri-s">' + esc(d[1]) + ' لسنة ' + esc(d[2]) + '</div></div>';
      }).join('') + '</div>' : '');
  });
};

/* ===================== القيادة (إحصاءات) ===================== */
ROUTES.dash = function () {
  CURRENT.title = 'القيادة'; CURRENT.sub = 'لوحة الأرقام الحقيقية';
  return loadCatalog().then(function (c) {
    var officialPct = Math.round(100 * c.counts.official_laws / c.counts.laws);
    var cats = c.categories.map(function (k) {
      var pct = Math.round(100 * k.articles / c.counts.articles);
      return '<div class="stat"><b>' + num(k.articles) + '</b><span>' + esc(k.name) + ' — ' + k.laws.length + ' قانون</span>' +
        '<div class="bar"><i style="width:' + Math.max(2, pct) + '%"></i></div></div>';
    }).join('');
    return '<div class="card"><div class="card-h"><h2>حالة المكتبة</h2>' + ic('sitemap') + '</div>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + num(c.counts.laws) + '</b><span>قانون</span></div>' +
        '<div class="stat"><b>' + num(c.counts.articles) + '</b><span>مادة</span></div>' +
        '<div class="stat"><b>' + c.counts.official_laws + '</b><span>قانون بالنص الرسمي</span></div>' +
        '<div class="stat"><b>' + num(c.counts.official_articles) + '</b><span>مادة بنص رسمي متحقق</span></div>' +
      '</div>' +
      '<div class="kv"><b>تغطية النص الرسمي:</b> ' + officialPct + '% من القوانين (أولوية للعقوبات والإجراءات الجنائية والأسلحة والمخدرات).</div></div>' +
      '<div class="card"><div class="card-h"><h2>توزيع المواد على التصنيفات</h2>' + ic('bookOpen') + '</div><div class="stats">' + cats + '</div></div>' +
      '<div class="card"><div class="card-h"><h2>مصادر أخرى</h2>' + ic('news') + '</div>' +
      '<div class="ri-m"><span class="badge">200 حكم نقض</span><span class="badge">3,131 عدد جريدة</span><span class="badge">7,792 قرار</span><span class="badge">53 بطاقة معرفة</span></div>' +
      '<div class="kv"><a href="#/corrections">سجل التصحيحات ومصادره</a></div></div>';
  });
};

/* ===================== التحقق من الاستشهاد ===================== */
ROUTES.verify = function () {
  CURRENT.title = 'التحقق'; CURRENT.sub = 'مدقق الاستشهاد';
  return loadCatalog().then(function () {
    CURRENT.after = function () {
      var b = $('#vgo');
      if (b) b.onclick = runVerify;
      var inp = $('#vq');
      if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') runVerify(); });
    };
    return '<div class="card"><div class="card-h"><h2>تحقق من مادة قبل الاستشهاد</h2>' + ic('shield') + '</div>' +
      '<input class="field" id="vq" placeholder="مثال: المادة 336 عقوبات — أو 234 إجراءات جنائية" autocomplete="off">' +
      '<button class="btn gold" id="vgo" style="width:100%">' + ic('shield') + 'تحقق</button>' +
      '<div class="hint">يقارن رقم المادة بنصها المحمّل، ويبيّن هل النص رسمي متحقق أم نسخة غير رسمية.</div></div>' +
      '<div id="vres"></div>';
  });
};

function runVerify() {
  var q = ($('#vq').value || '').trim();
  var out = $('#vres');
  if (!q) { out.innerHTML = '<div class="empty">اكتب رقم المادة واسم القانون</div>'; return; }
  var n = norm(q);
  var m = /(?:الماده|ماده)?\s*([0-9]+)/.exec(n);
  var label = m ? m[1] : null;
  if (!label) { out.innerHTML = '<div class="empty">مش لاقي رقم مادة في النص</div>'; return; }
  var rest = n.replace(/[0-9]+/, ' ').replace(/(الماده|ماده|رقم|من|في|قانون|لسنه)/g, ' ').trim();
  var cands = S.laws.map(function (l) { return { l: l, s: norm(l.name + ' ' + l.number).indexOf(rest) >= 0 ? 2 : (rest ? 0 : 1) }; })
    .filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
  if (!cands.length) cands = [{ l: S.lawById.penal, s: 1 }, { l: S.lawById.crimproc, s: 1 }];
  out.innerHTML = '<div class="spinner"></div>';
  Promise.all(cands.slice(0, 3).map(function (c) { return loadLawFull(c.l).then(function (d) { return { l: c.l, d: d }; }).catch(function () { return null; }); }))
    .then(function (arr) {
      var html = arr.filter(Boolean).map(function (o) {
        var a = findArticle(o.d, label);
        if (!a) return '<div class="row-item"><div class="ri-t">' + esc(o.l.name) + '</div><div class="ri-s">لا توجد مادة ' + esc(label) + ' في هذا القانون</div></div>';
        var official = !!o.l.official;
        return '<button class="row-item" data-go="/art/' + o.l.id + '/' + encodeURIComponent(a.label) + '">' +
          '<div class="ri-t">المادة ' + esc(a.label) + ' — ' + esc(o.l.name) + '</div>' +
          '<div class="ri-s">' + esc((a.text || '').slice(0, 150)) + '</div>' +
          '<div class="ri-m">' + (official ? '<span class="badge ok">نص رسمي متحقق</span>' : '<span class="badge warn">نسخة غير رسمية — قيد المراجعة</span>') +
          (official && a.doc ? '<span class="badge">' + esc(a.doc.slice(0, 40)) + '</span>' : '') + '</div></button>';
      }).join('');
      out.innerHTML = html || '<div class="empty">لم أجد المادة في القوانين المحمّلة</div>';
    });
}

/* ===================== سجل التصحيحات ===================== */
ROUTES.corrections = function () {
  CURRENT.title = 'سجل التصحيحات'; CURRENT.sub = 'مصادر رسمية فقط';
  return loadCorr().then(function (c) {
    var rows = (c.corrections || []).map(function (x) {
      return '<div class="row-item"><div class="ri-t">' + esc(x.law_name) + ' — ' + esc(x.article) + '</div>' +
        '<div class="ri-s">' + esc(x.action) + ' — ' + esc(x.detail) + '</div>' +
        '<div class="ri-m"><span class="badge">' + esc(x.checked) + '</span>' +
        (x.gazette ? '<span class="badge mut">' + esc(x.gazette.slice(0, 46)) + '</span>' : '') + '</div>' +
        (x.official_source ? '<div class="kv"><a href="' + esc(x.official_source) + '" target="_blank" rel="noopener">المصدر الرسمي</a></div>' : '') +
        '</div>';
    }).join('');
    var pend = (c.pending || []).length ? '<div class="note">' + c.pending.length + ' بندًا قيد المراجعة.</div>' : '';
    return '<div class="card"><div class="card-h"><h2>تصحيحات مسجّلة</h2>' + ic('check') + '</div>' +
      '<div class="art-text" style="font-size:14px">' + esc(c.note || '') + '</div>' +
      '<div class="progress">آخر تحديث: ' + esc((c.generated_at || '').slice(0, 10)) + '</div></div>' + pend +
      '<div class="screen-pad">' + (rows || '<div class="empty">لا تصحيحات مسجّلة</div>') + '</div>';
  });
};

/* ===================== الوكلاء: تحليل واقعة ===================== */
function matchKB(text) {
  var n = norm(text);
  var out = [];
  (S.kb || []).forEach(function (e) {
    var hits = 0;
    (e.k || []).forEach(function (k) { if (n.indexOf(norm(k)) >= 0) hits += 2; });
    (e.articles || []).forEach(function (a) { if (a.text && n.indexOf(norm(a.text.slice(0, 30))) >= 0) hits += 1; });
    if (hits > 0) out.push({ e: e, s: hits });
  });
  out.sort(function (a, b) { return b.s - a.s; });
  return out;
}

function renderAnalysis(text, role) {
  var matches = matchKB(text);
  if (!matches.length) {
    return '<div class="empty">مفيش مطابقة واضحة لبطاقة جريمة معروفة.<br>جرّب تكتب الواقعة بتفاصيل الفعل (ضرب، سرقة، تزوير، رشوة…).</div>';
  }
  var roleTitle = { wakil: 'وكيل نيابة', qadi: 'قاضي', muhami: 'محامي', bahith: 'باحث', ustaz: 'أستاذ/طالب' }[role] || '';
  var html = matches.slice(0, 3).map(function (m, idx) {
    var e = m.e;
    var arts = (e.articles || []).map(function (a) {
      var n = a.n || a.num || a.article || '';
      var law = S.lawById[a.l] || S.lawById[a.law];
      return '<button class="row-item" ' + (law ? 'data-go="/art/' + law.id + '/' + encodeURIComponent(n) + '"' : '') + '>' +
        '<div class="ri-t">المادة ' + esc(n) + (law ? ' — ' + esc(law.name) : '') + '</div>' +
        '<div class="ri-s">' + esc((a.text || '').slice(0, 140)) + '</div></button>';
    }).join('');
    var qs = e.questions || {};
    var qList = (qs.witness || []).slice(0, 5);
    var block = function (t, body) { return body ? '<div class="sharh-block"><h3>' + t + '</h3>' + body + '</div>' : ''; };
    var roleBody = '';
    if (role === 'wakil') {
      roleBody = block('قيد ووصف مبدئي', '<p>' + esc(e.q || '') + '</p>') +
        block('أسئلة استجواب', qList.length ? '<ul>' + qList.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        block('أدلة مطلوبة', (e.steps || []).length ? '<ul>' + e.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        block('قرارات متوقعة', (e.decisions || []).length ? '<ul>' + e.decisions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    } else if (role === 'muhami') {
      roleBody = block('خط الدفاع', (e.defenses || []).length ? '<ul>' + e.defenses.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        block('أركان يجب مناقشتها', (e.elements || []).length ? '<ul>' + e.elements.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    } else if (role === 'qadi') {
      roleBody = block('محاور الفصل', (e.elements || []).length ? '<ul>' + e.elements.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        block('ما يجب أن يثبت', (e.steps || []).length ? '<ul>' + e.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    } else {
      roleBody = block('الوصف القانوني', '<p>' + esc(e.q || '') + '</p>') +
        block('المواد والأركان', (e.elements || []).length ? '<ul>' + e.elements.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    }
    return '<div class="card gold"><div class="card-h"><h2>' + (idx === 0 ? 'الأقرب: ' : '') + esc(e.t) + '</h2>' + ic('gavel') + '</div>' +
      '<div class="art-text" style="font-size:14.5px">' + esc(e.q || '') + '</div>' +
      '<div class="ri-m">' + (e.elements || []).map(function (x) { return '<span class="badge gold">' + esc(x) + '</span>'; }).join('') + '</div>' +
      roleBody + (arts ? '<div style="margin-top:10px">' + arts + '</div>' : '') + '</div>';
  }).join('');
  return '<div class="note">العرض لـ«' + roleTitle + '» — تحليل آلي من قاعدة المعرفة، وليس تقرير إدانة. راجع النصوص قبل الاستشهاد.</div>' + html;
}

ROUTES.agents = function (r) {
  CURRENT.title = 'الوكلاء'; CURRENT.sub = 'تحليل واقعة بأدوار';
  return loadKB().then(function () {
    var text = r.params.t ? decodeURIComponent(r.params.t) : '';
    CURRENT.after = function () {
      var b = $('#anGo');
      if (b) b.onclick = function () {
        var t = $('#anTxt').value.trim();
        if (!t) { toast('اكتب الواقعة'); return; }
        $('#anRes').innerHTML = renderAnalysis(t, S.role);
      };
      $$('[data-role]').forEach(function (el) {
        el.onclick = function () {
          S.role = el.getAttribute('data-role');
          $$('[data-role]').forEach(function (x) { x.classList.toggle('on', x === el); });
          var t = $('#anTxt').value.trim();
          if (t) $('#anRes').innerHTML = renderAnalysis(t, S.role);
        };
      });
    };
    var roles = ROLES.map(function (x) {
      return '<button class="role' + (S.role === x[0] ? ' on' : '') + '" data-role="' + x[0] + '">' + ic(x[2]) + '<span>' + x[1] + '</span></button>';
    }).join('');
    return '<div class="card"><div class="card-h"><h2>اكتب الواقعة</h2>' + ic('pen') + '</div>' +
      '<textarea class="field" id="anTxt" placeholder="مثال: المتهم دخل محل المجني عليه ليلاً وكسر الباب وأخذ مبلغاً نقدياً وهاتفه، واعترف في التحقيقات…">' + esc(text) + '</textarea>' +
      '<div class="roles">' + roles + '</div>' +
      '<button class="btn gold" id="anGo" style="width:100%;margin-top:11px">' + ic('gavel') + 'حلّل الواقعة</button></div>' +
      '<div id="anRes">' + (text ? renderAnalysis(text, S.role) : '') + '</div>';
  });
};

ROUTES.analyze = function (r) { return ROUTES.agents(r); };

/* ===================== الخطط: حساب المواعيد والخط الزمني ===================== */
ROUTES.plans = function () {
  CURRENT.title = 'الخطط'; CURRENT.sub = 'المواعيد والخط الزمني';
  CURRENT.after = function () {
    var b = $('#plGo');
    if (b) b.onclick = function () {
      var d = $('#plDate').value, days = parseInt($('#plDays').value || '0', 10), months = parseInt($('#plMonths').value || '0', 10);
      if (!d) { toast('حدد تاريخ البداية'); return; }
      var dt = new Date(d + 'T00:00:00');
      dt.setMonth(dt.getMonth() + months);
      dt.setDate(dt.getDate() + days);
      var fmt = dt.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      $('#plOut').innerHTML = '<div class="stat"><b>' + esc(fmt) + '</b><span>الموعد المحسوب (' + days + ' يوم + ' + months + ' شهر)</span></div>';
    };
    var addBtn = $('#tlAdd');
    if (addBtn) addBtn.onclick = function () {
      var t = $('#tlTxt').value.trim(), d = $('#tlDate').value;
      if (!t || !d) { toast('اكتب الحدث والتاريخ'); return; }
      var items = load('ex_timeline', []);
      items.push({ t: t, d: d });
      items.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
      store('ex_timeline', items);
      $('#tlList').innerHTML = tlHtml(items);
    };
    var list = $('#tlList');
    if (list) list.addEventListener('click', function (ev) {
      var del = ev.target.closest('[data-del]');
      if (!del) return;
      var items = load('ex_timeline', []);
      items.splice(parseInt(del.getAttribute('data-del'), 10), 1);
      store('ex_timeline', items);
      $('#tlList').innerHTML = tlHtml(items);
    });
  };
  var items = load('ex_timeline', []);
  return '<div class="card"><div class="card-h"><h2>حساب مدة</h2>' + ic('clock') + '</div>' +
    '<label class="lbl">تاريخ البداية</label><input class="field" type="date" id="plDate">' +
    '<div class="split"><div><label class="lbl">أيام</label><input class="field" type="number" id="plDays" value="0"></div>' +
    '<div><label class="lbl">شهور</label><input class="field" type="number" id="plMonths" value="0"></div></div>' +
    '<button class="btn gold" id="plGo" style="width:100%">' + ic('clock') + 'احسب</button>' +
    '<div id="plOut" style="margin-top:10px"></div>' +
    '<div class="hint">حساب حسابي فقط — المدد القانونية تراجع من قانون الإجراءات الجنائية أو المرافعات.</div></div>' +
    '<div class="card"><div class="card-h"><h2>الخط الزمني للقضية</h2>' + ic('file') + '</div>' +
    '<input class="field" id="tlTxt" placeholder="حدث: معاينة، استجواب، حجز للحكم…">' +
    '<input class="field" type="date" id="tlDate">' +
    '<button class="btn" id="tlAdd" style="width:100%">إضافة حدث</button>' +
    '<div id="tlList">' + tlHtml(items) + '</div></div>';
};
function tlHtml(items) {
  if (!items.length) return '<div class="empty"><b>لسه مفيش مواعيد</b>ضيف ميعاد من الفورم فوق، أو احسب مدة من الأداة.</div>';
  return items.map(function (x, i) {
    return '<div class="row-item"><div class="ri-t">' + esc(x.t) + '</div><div class="ri-s">' + esc(x.d) + '</div>' +
      '<div class="ri-m"><span class="badge" data-del="' + i + '">حذف</span></div></div>';
  }).join('');
}

/* ===================== الخزنة ===================== */
ROUTES.saved = function () {
  CURRENT.title = 'الخزنة'; CURRENT.sub = 'المحفوظات على الجهاز';
  var items = load('ex_saved', []);
  CURRENT.after = function () {
    var box = $('#svList');
    if (box) box.addEventListener('click', function (ev) {
      var del = ev.target.closest('[data-del]');
      if (!del) return;
      ev.stopPropagation();
      var list = load('ex_saved', []);
      list.splice(parseInt(del.getAttribute('data-del'), 10), 1);
      store('ex_saved', list);
      go('/saved', true);
    });
  };
  return (items.length ? '<div class="screen-pad" id="svList">' + items.map(function (x, i) {
    return '<div class="row-item" data-go="' + esc(x.h) + '"><div class="ri-t">' + esc(x.t) + '</div>' +
      '<div class="ri-s">' + esc(x.s) + ' — ' + esc(x.d) + '</div>' +
      '<div class="ri-m"><span class="badge mut" data-del="' + i + '">حذف</span></div></div>';
  }).join('') + '</div>' : '<div class="empty">الخزنة فاضية.<br>من صفحة أي مادة اضغط «حفظ».</div>') +
    '<div class="note">المحفوظات تتخزن على المتصفح على جهازك فقط.</div>';
};

/* ===================== الفقهاء: الشروح ===================== */
ROUTES.sharh = function (r) {
  if (r && r.args && r.args.length) {
    if (r.args[0] === 'j') return ROUTES.sharh_jurist(r);
    if (r.args[0] === 'b') return ROUTES.sharh_book(r);
    return ROUTES.sharh_law(r);
  }
  return ROUTES.fiqh_home().then(function (html) {
    return html ? html : '';
  }).then(function (fiqhHtml) {
    return sharhLawList().then(function (lawHtml) {
      return (fiqhHtml || '') + lawHtml;
    });
  });
};

function sharhLawList() {
  CURRENT.title = 'فقهاء القانون'; CURRENT.sub = 'مؤلفات وشروح';
  return loadCatalog().then(function (c) {
    var list = c.laws.filter(function (l) { return l.sharh; });
    var rows = list.map(function (l) {
      return '<button class="row-item" data-go="/sharh/' + l.id + '"><div class="ri-t">' + esc(l.name) + '</div>' +
        '<div class="ri-s">' + esc(l.number) + ' — شرح مبسّط لكل مادة: المعنى، العقوبة، الأركان، مثال</div></button>';
    }).join('');
    return '<div class="sect-title"><b>' + list.length + '</b> قانون فيه شرح</div><div class="screen-pad">' + (rows || '<div class="empty">لا شروح</div>') +
      '<div class="empty" style="padding:18px 20px 6px">الشروح المتاحة دلوقتي ' + list.length + ' قوانين فقط.<br>باقي القوانين شغّالين عليها.<span class="tag-pending">قيد الاستكمال</span></div></div>';
  });
};
ROUTES.sharh_law = function (r) {
  var slug = r.args[0];
  return loadCatalog().then(function () {
    var law = S.lawById[slug];
    CURRENT.title = 'شرح ' + law.name; CURRENT.sub = law.number;
    return getJSON(DATA + 'sharh/' + slug + '.json').then(function (sh) {
      var keys = Object.keys(sh);
      var rows = keys.map(function (k) {
        var v = sh[k];
        var line = v.d || (v.k && v.k[0]) || v.p || '';
        return '<button class="row-item" data-go="/art/' + slug + '/' + encodeURIComponent(k) + '">' +
          '<div class="ri-t">المادة ' + esc(k) + '</div><div class="ri-s">' + esc(String(line).slice(0, 150)) + '</div></button>';
      }).join('');
      return '<div class="sect-title"><b>' + keys.length + '</b> مادة مشروحة</div><div class="screen-pad">' + rows + '</div>';
    });
  });
};

/* ===================== فقهاء القانون (داتا lawfiqh) ===================== */
var FQ = { jurists: null, books: null, pending: [], byId: {} };

function fqLoad() {
  if (FQ.jurists) return Promise.resolve(FQ);
  var base = DATA + 'lawfiqh/';
  return Promise.all([
    getJSON(base + 'jurists.json').catch(function () { return null; }),
    getJSON(base + 'catalog.json').catch(function () { return null; })
  ]).then(function (r) {
    var jr = (r[0] && r[0].jurists) || [];
    var bc = (r[1] && r[1].books_catalog) || [];
    FQ.pending = (r[1] && r[1].pending_jurists) || [];

    FQ.jurists = jr.map(function (j) {
      return {
        id: j.id, name: j.name_ar || j.name || j.id,
        full: j.full_name || '', specialty: j.specialty || '',
        role: j.role || '', bio: j.bio_ar || '',
        verified: !!j.verified_identity, bookIds: j.books || []
      };
    });
    FQ.books = bc.map(function (b) {
      return {
        id: b.book_id || b.id,
        title: b.title_ar || b.title || b.book_id,
        volume: b.volume_label || '',
        juristId: b.author_id || '',
        units: b.units || 0, chars: b.chars || 0, tocEntries: b.toc_entries || 0,
        ocr: b.ocr === true || (r[1] && r[1].all_ocr === true),
        ocrRatio: typeof b.ocr_arabic_ratio === 'number' ? b.ocr_arabic_ratio : null,
        quality: b.quality || '', bytes: b.bytes || 0,
        qualityLevel: b.quality_level || '', quoteReady: b.quote_ready || '',
        quoteReason: b.quote_ready_reason || '', pages: b.pages_done ? (b.pages_done + (b.pages_total ? '/' + b.pages_total : '')) : '',
        source: b.source || null,
        file: b.file || ('lawfiqh/books/' + (b.book_id || b.id) + '.json')
      };
    });
    FQ.books.forEach(function (b) { FQ.byId[b.id] = b; });
    FQ.jurists.forEach(function (j) {
      j.books = FQ.books.filter(function (b) { return b.juristId === j.id || j.bookIds.indexOf(b.id) >= 0; });
    });
    return FQ;
  });
}
function fqBookOf(id) { return FQ.byId[id] || null; }
function fqJuristOf(id) {
  for (var i = 0; i < FQ.jurists.length; i++) if (FQ.jurists[i].id === id) return FQ.jurists[i];
  return null;
}
function fqOcrNote(b) {
  if (!b || !b.ocr) return '';
  var extra = (b.ocrRatio !== null && b.ocrRatio < 0.8) ? ' جودة الاستخراج متوسطة — راجع الأصل قبل النقل الحرفي.' : '';
  return '<div class="ocr-note">نص مستخرج آليًا من نسخة مصورة — للمراجعة قبل الاقتباس.' + extra + '</div>';
}
function fqUnits(raw) {
  var arr = (raw && Object.prototype.toString.call(raw.units) === '[object Array]') ? raw.units : [];
  return arr.map(function (u, i) {
    var text = u.text || u.body || u.content || '';
    var title = u.heading || u.title || '';
    var meta = [];
    if (u.volume !== undefined && u.volume !== '') meta.push('ج ' + u.volume);
    if (u.page !== undefined && u.page !== '') meta.push('ص ' + u.page);
    text = String(text).replace(/<<<\s*PAGE\s*(\d+)\s*>>>/gi, '\n— ص $1 —\n');
    return { i: i, title: String(title), text: String(text), meta: meta.join(' · ') };
  });
}
function fqLevelOf(title, prev) {
  var t = String(title || '').replace(/^[\s\-—•]+/, '');
  if (/^(القسم|الجزء)(\s|$)/.test(t)) return 1;
  if (/^الباب(\s|$)/.test(t)) return 1;
  if (/^الفصل(\s|$)/.test(t)) return 2;
  if (/^المبحث(\s|$)/.test(t)) return 3;
  if (/^المطلب(\s|$)/.test(t)) return 4;
  if (/^(التمهيد|تمهيد|المقدمة|مقدمة|التصدير)(\s|$)/.test(t)) return 0;
  return prev;
}
// تنضيف عناوين الفهرس: أقصى 45 حرف، واستبعاد اللي فيه أرقام أو أقواس أو جملة كاملة.
// العنوان المشوّش ما يختفيش الفرع: يتسمّى «تابع: <أقرب عنوان أب>» بنفس مكان القراءة.
function fqCleanToc(list) {
  var out = [], i, j;
  function tidyTitle(s) { return String(s).replace(/[\s.،؛:؟!»\u200f]+$/, '').trim(); }
  function badTitle(s) {
    if (s.length > 45) return true;
    if (/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(s)) return true;
    if (/[()\[\]{}«»"“”<>]/.test(s)) return true;
    if (s.split(/\s+/).length > 9) return true;
    return false;
  }
  for (i = 0; i < list.length; i++) {
    var e = list[i];
    var tid = tidyTitle(e.title);
    if (tid && !badTitle(tid)) { out.push({ idx: e.idx, title: tid, level: e.level }); continue; }
    var label = null;
    for (j = out.length - 1; j >= 0; j--) if (out[j].level < e.level) { label = out[j].title; break; }
    if (!label) for (j = out.length - 1; j >= 0; j--) { label = out[j].title; break; }
    if (!label) continue;
    out.push({ idx: e.idx, title: 'تابع: ' + label, level: e.level });
  }
  return out;
}
function fqToc(raw, units) {
  var t = (raw && Object.prototype.toString.call(raw.toc) === '[object Array]') ? raw.toc : [];
  var out = [];
  if (t.length) {
    var prev = 1;
    for (var k = 0; k < t.length; k++) {
      var e = t[k];
      var idx = (typeof e.chunk === 'number') ? e.chunk : parseInt(e.chunk, 10);
      if (isNaN(idx) || idx < 0 || idx >= units.length) idx = 0;
      var title = String(e.heading || '').trim();
      if (!title) continue;
      var lvl = fqLevelOf(title, prev);
      if (lvl > prev + 1) lvl = prev + 1;   // مفيش قفزات غريبة في الشجرة
      if (lvl < 0) lvl = 0;
      prev = lvl;
      out.push({ idx: idx, title: title, level: lvl });
    }
    return fqCleanToc(out);
  }
  for (var i = 0; i < units.length; i++) {
    if (units[i].title) out.push({ idx: i, title: units[i].title, level: 1 });
  }
  return fqCleanToc(out);
}
var FQ_STOP = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;
function fqTokens(t) {
  var parts = String(t || '').split(/\s+/), out = [];
  for (var i = 0; i < parts.length; i++) {
    var w = parts[i].replace(FQ_STOP, '').replace(/[^\u0621-\u064AA-Za-z0-9]/g, '');
    if (w) out.push(w);
  }
  return out;
}
// درجة جودة تقريبية لكل مقطع: نسبة الكلمات اللي بتتكرر في الكتاب (النص المشوّه كلماته شبه فريدة)
function fqQuality(units) {
  var freq = {}, i, j, toks = [], t;
  for (i = 0; i < units.length; i++) {
    t = fqTokens(units[i].text);
    toks.push(t);
    for (j = 0; j < t.length; j++) freq[t[j]] = (freq[t[j]] || 0) + 1;
  }
  var scores = [];
  for (i = 0; i < units.length; i++) {
    t = toks[i];
    if (!t.length) { scores.push(null); continue; }
    var good = 0;
    for (j = 0; j < t.length; j++) if (freq[t[j]] >= 3) good++;
    scores.push(t.length >= 40 ? good / t.length : null);
  }
  var vals = scores.filter(function (v) { return v !== null; }).sort(function (a, b) { return a - b; });
  var cut = vals.length ? vals[Math.floor(vals.length * 0.10)] : 0;
  // نسبة الحروف الفارسية/الغريبة (مؤشر OCR بمحرك أو لغة غلط)
  var JUNK = /[\u06A9\u06CC\u06D2\u06BA\u06C1\u06BE\u06D5\u06D0\u06C0]/g;
  var junk = [], jvals = [];
  for (i = 0; i < units.length; i++) {
    var tx = units[i].text || '';
    var m = tx.match(JUNK);
    var r = tx.length ? (m ? m.length / tx.length : 0) : 0;
    junk.push(r);
    if (tx.length > 200) jvals.push(r);
  }
  jvals.sort(function (a, b) { return a - b; });
  var bookJunk = jvals.length ? jvals[Math.floor(jvals.length / 2)] : 0;
  return { scores: scores, weakBelow: cut, junk: junk, bookJunk: bookJunk };
}
function fqFirstGood(units, toc, q) {
  var start = 0;
  if (toc && toc.length) {
    var min = units.length;
    for (var i = 0; i < toc.length; i++) if (toc[i].idx < min) min = toc[i].idx;
    if (min > 0 && min < units.length) start = min;
  }
  var guard = 0;
  while (start < units.length - 1 && guard < 12) {
    var txt = (units[start].text || '').trim();
    var sc = q.scores[start];
    var lines = txt.split('\n').filter(function (l) { return l.trim(); });
    var words = txt.split(/\s+/).filter(Boolean);
    var wpl = lines.length ? words.length / lines.length : 0;
    // صفحات العنوان والمقدمات: سطور قصيرة كتير، أو نص قصير، أو من أضعف المقاطع
    var head = txt.slice(0, 260);
    var fmWords = /(حقوق الطبع|الطبع والنشر|جميع الحقوق|دار النشر|الناشر|الطبعة|مقدمة الطبعة|بسم الله|الفهرس|المحتويات|ISBN)/;
    var front = (txt.length < 140) || (wpl < 9) || (sc !== null && sc <= q.weakBelow) ||
                (fmWords.test(head) && (q.junk[start] || 0) > 0.005);
    if (!front) break;
    start++; guard++;
  }
  return start;
}

function fqBookCard(b) {
  var bits = [];
  if (b.volume) bits.push(b.volume);
  if (b.units) bits.push(num(b.units) + ' مقطع');
  if (b.ocr) bits.push('نص OCR');
  return '<button class="row-item" data-go="/sharh/b/' + encodeURIComponent(b.id) + '">' +
    '<div class="ri-t">' + esc(b.title) + '</div>' +
    '<div class="ri-s">' + esc(bits.join(' · ')) + '</div></button>';
}

ROUTES.fiqh_home = function () {
  return fqLoad().then(function (f) {
    if (!f.jurists.length && !f.pending.length) return '';
    var cards = f.jurists.map(function (j) {
      return '<button class="row-item" data-go="/sharh/j/' + encodeURIComponent(j.id) + '">' +
        '<div class="ri-t">' + esc(j.name) + (j.verified ? '' : ' <span class="badge warn">تحقق جزئي</span>') + '</div>' +
        '<div class="ri-s">' + (j.specialty ? esc(j.specialty) : '') +
        (j.specialty ? ' — ' : '') + j.books.length + ' مؤلف</div></button>';
    }).join('');
    var pending = '';
    if (f.pending.length) {
      pending = '<div class="sect-title" style="margin-top:14px"><b>' + f.pending.length + '</b> فقيه لسه من غير نص</div>' +
        '<div class="screen-pad">' + f.pending.map(function (p) {
          return '<div class="row-item pending"><div class="ri-t">' + esc(p.name || '') +
            (p.specialty ? ' <span class="badge">' + esc(p.specialty) + '</span>' : '') + '</div>' +
            '<div class="ri-s">' + esc(p.note || 'لم يُعثر بعد على نسخة بنص قابل للقراءة') +
            ' <span class="tag-pending">قيد الاستكمال</span></div></div>';
        }).join('') + '</div>';
    }
    return '<div class="sect-title"><b>' + f.jurists.length + '</b> فقيه قانون · ' + f.books.length + ' مؤلف</div>' +
      '<div class="screen-pad">' + cards + '</div>' + pending;
  }).catch(function () { return ''; });
};

ROUTES.sharh_jurist = function (r) {
  var id = r.args[1];
  return fqLoad().then(function () {
    var j = fqJuristOf(id);
    if (!j) return '<div class="empty"><b>الفقيه مش موجود</b><button class="btn gold" data-go="/sharh" style="margin-top:12px">رجوع للمكتبة</button></div>';
    CURRENT.title = j.name; CURRENT.sub = j.specialty || 'فقهاء القانون';
    var head = '<div class="card">' +
      (j.full ? '<div class="card-h"><h2>' + esc(j.full) + '</h2></div>' : '') +
      (j.specialty ? '<div class="hint" style="padding:0 2px">' + esc(j.specialty) + '</div>' : '') +
      (j.role ? '<div class="book-t" style="margin-top:8px;font-size:14.5px">' + esc(j.role) + '</div>' : '') +
      (j.bio ? '<div class="book-t" style="margin-top:8px">' + esc(j.bio) + '</div>' : '') + '</div>';
    var list = j.books.length ? j.books.map(fqBookCard).join('') : '<div class="empty">مفيش مؤلفات مضافة للفقيه ده بعد.<span class="tag-pending">قيد الاستكمال</span></div>';
    return head + '<div class="sect-title"><b>' + j.books.length + '</b> مؤلف</div><div class="screen-pad">' + list + '</div>';
  });
};

ROUTES.sharh_book = function (r) {
  var id = r.args[1];
  var explicitIdx = (r.args.length > 2 && r.args[2] !== undefined && r.args[2] !== '');
  var idx = parseInt(r.args[2] || '0', 10);
  if (isNaN(idx) || idx < 0) idx = 0;
  var units = [], toc = [];
  return fqLoad().then(function () {
    var b = fqBookOf(id);
    CURRENT.title = b ? b.title : 'كتاب';
    CURRENT.sub = b ? ((fqJuristOf(b.juristId) || {}).name || '') : '';
    var path = DATA + (b && b.file ? b.file : ('lawfiqh/books/' + id + '.json'));
    return getJSON(path).then(function (raw) {
      units = fqUnits(raw);
      if (!units.length) return '<div class="empty"><b>الكتاب فاضي</b>الملف اتفتح بس مفيش مقاطع نصية جواه.</div>';
      toc = fqToc(raw, units);
      var q = fqQuality(units);
      if (!explicitIdx) idx = fqFirstGood(units, toc, q);
      if (idx >= units.length) idx = units.length - 1;
      var weak = (q.bookJunk <= 0.01) && (q.scores[idx] !== null && q.scores[idx] <= q.weakBelow);
      var u = units[idx];
      var prev = idx > 0 ? '<button class="btn" data-go="/sharh/b/' + encodeURIComponent(id) + '/' + (idx - 1) + '">السابق</button>' : '<span></span>';
      var next = idx < units.length - 1 ? '<button class="btn gold" data-go="/sharh/b/' + encodeURIComponent(id) + '/' + (idx + 1) + '">التالي</button>' : '<span></span>';
      var badges = '';
      if (b && b.volume) badges += '<span class="badge">' + esc(b.volume) + '</span>';
      if (b && b.ocr) badges += '<span class="badge warn">نص OCR</span>';
      return '<div class="card" style="margin-top:8px">' +
        '<div class="card-h"><h2>' + esc((b && b.title) || '') + '</h2>' + badges + '</div>' +
        fqOcrNote(b) +
        (q.bookJunk > 0.01 ? '<div class="ocr-note weak">جودة استخراج الكتاب ده أقل من باقي الكتب — فيه خلط حروف فارسية/عربية في النص كله. استخدمه للبحث والقراءة فقط.</div>' : '') +
        (b && (b.qualityLevel || b.quoteReady) ? '<div class="meta-rows">' +
          (b.qualityLevel ? '<div><span class="k">جودة النص</span><span class="v">' + esc(b.qualityLevel) + '</span></div>' : '') +
          (b.quoteReady ? '<div><span class="k">الاقتباس الحرفي</span><span class="v">' + esc(b.quoteReady) +
            (b.quoteReason ? ' — ' + esc(b.quoteReason) : '') + '</span></div>' : '') +
          (b.pages ? '<div><span class="k">الصفحات</span><span class="v">' + esc(b.pages) + '</span></div>' : '') +
          '</div>' : '') +
        '<div class="book-h2">' + esc(u.title || ('مقطع ' + (idx + 1))) + (u.meta ? ' <span class="badge">' + esc(u.meta) + '</span>' : '') + '</div>' +
        (weak ? '<div class="ocr-note weak">النص في المقطع ده أضعف من باقي الكتاب — استخراج آلي، راجعه في الأصل قبل الاعتماد عليه.</div>' : '') +
        '<div class="book-t">' + esc(u.text) + '</div>' +
        '<div class="book-nav">' + prev + '<span class="hint">' + num(idx + 1) + ' / ' + num(units.length) + '</span>' + next + '</div>' +
        '</div>' +
        (toc.length ? '<details class="toc" id="tocBox" style="margin:12px"><summary>الفهرس (' + num(toc.length) + ')</summary>' +
        '<input class="field toc-q" id="tocQ" placeholder="دوّر في الفهرس…" autocomplete="off">' +
        '<div class="toc-list" id="tocList"></div></details>' : '');
    }).then(function (html) {
      CURRENT.after = function () {
        var box = $('#tocBox'), q = $('#tocQ'), list = $('#tocList');
        if (!box || !list) return;
        var LIMIT = 200;
        function paint(filter) {
          var f = norm(filter || '');
          var shown = 0, out = '';
          for (var i = 0; i < toc.length && shown < LIMIT; i++) {
            if (f && norm(toc[i].title).indexOf(f) < 0) continue;
            shown++;
            var lv = toc[i].level || 1;
            var lbl = toc[i].title.length > 110 ? toc[i].title.slice(0, 108) + '…' : toc[i].title;
            out += '<button class="toc-i lvl' + lv + (toc[i].idx === idx ? ' on' : '') + '" style="padding-right:' + (6 + lv * 13) + 'px" data-go="/sharh/b/' + encodeURIComponent(id) + '/' + toc[i].idx + '">' +
              esc(lbl) + '</button>';
          }
          if (!shown) out = '<div class="empty" style="padding:14px">مفيش نتائج في الفهرس.</div>';
          else if (shown >= LIMIT) out += '<div class="hint" style="padding:8px 4px">بيتم عرض أول ' + LIMIT + ' نتيجة — اكتب في البحث لتضييق النتائج.</div>';
          list.innerHTML = out;
        }
        box.addEventListener('toggle', function () { if (box.open) paint(q ? q.value : ''); });
        if (q) q.addEventListener('input', function () { paint(q.value); });
      };
      return html;
    }).catch(function () {
      return '<div class="empty"><b>ملف الكتاب لسه مش منزّل</b>الكتاب ده بيتحمّل لوحده لما يتفتح.<span class="tag-pending">قيد الاستكمال</span></div>';
    });
  });
};

/* ===================== المذكرات ===================== */
ROUTES.memos = function () {
  CURRENT.title = 'المذكرات'; CURRENT.sub = 'مسودة على الجهاز';
  CURRENT.after = function () {
    var b = $('#memoSave');
    if (b) b.onclick = function () {
      var t = $('#mT').value.trim(), f = $('#mF').value.trim(), a = $('#mA').value.trim();
      if (!t) { toast('اكتب العنوان'); return; }
      var list = load('ex_memos', []);
      list.unshift({ t: t, f: f, a: a, d: new Date().toISOString().slice(0, 10) });
      store('ex_memos', list.slice(0, 50));
      toast('اتحفظت');
      go('/memos', true);
    };
    var c = $('#memoCopy');
    if (c) c.onclick = function () {
      var txt = memoText();
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('تم النسخ'); });
    };
  };
  var list = load('ex_memos', []);
  var rows = list.map(function (x, i) {
    return '<div class="row-item"><div class="ri-t">' + esc(x.t) + '</div><div class="ri-s">' + esc((x.f || '').slice(0, 120)) + '</div>' +
      '<div class="ri-m"><span class="badge">' + esc(x.d) + '</span><span class="badge mut" data-md="' + i + '">مسح</span></div></div>';
  }).join('');
  return '<div class="card"><div class="card-h"><h2>مذكرة جديدة</h2>' + ic('pen') + '</div>' +
    '<label class="lbl">العنوان</label><input class="field" id="mT" placeholder="مذكرة بدفاع… / مذكرة نيابة في…">' +
    '<label class="lbl">الوقائع</label><textarea class="field" id="mF" placeholder="سرد الوقائع والتحقيقات"></textarea>' +
    '<label class="lbl">المواد والدفوع</label><textarea class="field" id="mA" placeholder="المواد: 336 عقوبات…&#10;الدفوع: …"></textarea>' +
    '<div class="split"><button class="btn gold" id="memoSave">حفظ</button><button class="btn" id="memoCopy">' + ic('copy') + 'نسخ</button></div>' +
    '</div>' + (rows ? '<div class="sect-title"><b>محفوظات</b></div><div class="screen-pad">' + rows + '</div>' : '');
};
function memoText() {
  var t = ($('#mT') && $('#mT').value) || '', f = ($('#mF') && $('#mF').value) || '', a = ($('#mA') && $('#mA').value) || '';
  return t + '\n\nأولاً: الوقائع\n' + f + '\n\nثانياً: الأسباب القانونية\n' + a + '\n\nثالثاً: الطلبات\n—\n';
}

/* ===================== الجامعة: اختبار ===================== */
ROUTES.study = function () {
  CURRENT.title = 'الجامعة'; CURRENT.sub = 'اختبر معرفتك بالمواد';
  return loadKB().then(function (list) {
    CURRENT.after = function () {
      var b = $('#stNew');
      if (b) b.onclick = function () { $('#stBox').innerHTML = quizCard(); bindQuiz(); };
      bindQuiz();
    };
    return '<div class="card"><div class="card-h"><h2>سؤال من بطاقات الجرائم</h2>' + ic('cap') + '</div>' +
      '<div id="stBox">' + quizCard() + '</div>' +
      '<button class="btn" id="stNew" style="width:100%;margin-top:10px">سؤال جديد</button></div>';
  });
};
function quizCard() {
  var list = S.kb || [];
  if (!list.length) return '<div class="empty">لا بطاقات</div>';
  var e = list[Math.floor(Math.random() * list.length)];
  var arts = (e.articles || []).map(function (a) { return (a.n || a.num || a.article || ''); }).filter(Boolean);
  if (!arts.length) return '<div class="empty"><b>بطاقة بلا مواد</b>الاختبارات على المواد لسه بتتبني.<span class="tag-pending">قيد الاستكمال</span></div>';
  var right = arts[0];
  var pool = ['100', '234', '336', '378', '241', '311', '40', '112'].filter(function (x) { return x !== right; });
  var opts = [right, pool[0], pool[1], pool[2]].sort(function () { return Math.random() - 0.5; });
  return '<div class="art-text" style="font-size:14.5px">' + esc(e.q || e.t) + '</div>' +
    '<div class="lbl" style="margin-top:10px">إيه المادة الأقرب للوصف؟</div>' +
    opts.map(function (o) {
      return '<button class="row-item" data-ans="' + esc(o) + '" data-right="' + esc(right) + '"><div class="ri-t">المادة ' + esc(o) + '</div></button>';
    }).join('');
}
function bindQuiz() {
  $$('[data-ans]').forEach(function (b) {
    b.onclick = function () {
      var ok = b.getAttribute('data-ans') === b.getAttribute('data-right');
      b.style.borderColor = ok ? 'var(--ok)' : 'var(--danger)';
      toast(ok ? 'صح' : 'الصح: المادة ' + b.getAttribute('data-right'));
    };
  });
}

/* ===================== القضايا ===================== */
var CASE_FIELDS = {
  wakil: [['q_no', 'رقم المحضر'], ['station', 'القسم/المركز'], ['date', 'تاريخ الواقعة'], ['charge', 'التهمة والمواد'], ['custody', 'الحبس الاحتياطي'], ['notes', 'ملاحظات']],
  qadi: [['case_no', 'رقم الدعوى'], ['parties', 'الخصوم'], ['requests', 'الطلبات'], ['reserved', 'تاريخ الحجز للحكم'], ['notes', 'ملاحظات المداولة']],
  muhami: [['opponent', 'الخصم'], ['poa', 'رقم التوكيل'], ['fees', 'الأتعاب'], ['missing', 'مستندات ناقصة'], ['notes', 'ملاحظات']]
};
ROUTES.cases = function () {
  CURRENT.title = 'القضايا'; CURRENT.sub = 'ملفات على الجهاز';
  var cases = load('ex_cases', []);
  CURRENT.after = function () {
    var b = $('#csAdd');
    if (b) b.onclick = function () {
      var title = $('#csT').value.trim();
      if (!title) { toast('اكتب عنوان القضية'); return; }
      var rec = { id: 'c' + Date.now(), title: title, role: $('#csRole').value, fields: {} };
      $$('[data-cf]').forEach(function (inp) { rec.fields[inp.getAttribute('data-cf')] = inp.value; });
      cases.unshift(rec); store('ex_cases', cases); toast('اتحفظت'); go('/cases', true);
    };
    var sel = $('#csRole');
    if (sel) sel.onchange = function () {
      $('#csFields').innerHTML = CASE_FIELDS[sel.value].map(function (f) {
        return '<label class="lbl">' + f[1] + '</label><input class="field" data-cf="' + f[0] + '">';
      }).join('');
    };
  };
  var rows = cases.map(function (c, i) {
    return '<div class="row-item"><div class="ri-t">' + esc(c.title) + '</div>' +
      '<div class="ri-s">' + (c.role === 'wakil' ? 'وكيل نيابة' : c.role === 'qadi' ? 'قاضي' : 'محامي') + ' — ' +
      esc(Object.keys(c.fields || {}).map(function (k) { return c.fields[k]; }).filter(Boolean).slice(0, 2).join(' / ')) + '</div>' +
      '<div class="ri-m"><span class="badge mut" data-cd="' + i + '">حذف</span></div></div>';
  }).join('');
  return '<div class="card"><div class="card-h"><h2>قضية جديدة</h2>' + ic('folderSearch') + '</div>' +
    '<input class="field" id="csT" placeholder="عنوان القضية">' +
    '<select class="field" id="csRole"><option value="wakil">وكيل نيابة</option><option value="qadi">قاضي</option><option value="muhami">محامي</option></select>' +
    '<div id="csFields">' + CASE_FIELDS.wakil.map(function (f) {
      return '<label class="lbl">' + f[1] + '</label><input class="field" data-cf="' + f[0] + '">';
    }).join('') + '</div>' +
    '<button class="btn gold" id="csAdd" style="width:100%">حفظ القضية</button></div>' +
    (rows ? '<div class="sect-title"><b>' + cases.length + ' قضية</b></div><div class="screen-pad" id="csList">' + rows + '</div>' : '<div class="empty"><b>لسه مفيش قضايا محفوظة</b>ضيف أول قضية من الفورم فوق، وبتتخزن على جهازك.</div>');
};

/* ===================== المالك ===================== */
ROUTES.owner = function () {
  CURRENT.title = 'المالك'; CURRENT.sub = 'إعدادات ولوحة التعديل';
  if (!S.ownerOk) {
    CURRENT.after = function () {
      var b = $('#owGo');
      if (b) b.onclick = function () {
        var v = $('#owPw').value;
        if (!v) { $('#owErr').textContent = 'اكتب كلمة السر'; return; }
        verifyGate(v).then(function (h) {
          if (h === GATE_HASH || h === localStorage.getItem(KEY2)) { S.ownerOk = true; go('/owner', true); }
          else $('#owErr').textContent = 'كلمة السر غير صحيحة';
        });
      };
    };
    return '<div class="card"><div class="card-h"><h2>لوحة المالك</h2>' + ic('key') + '</div>' +
      '<input class="field" id="owPw" type="password" placeholder="كلمة السر">' +
      '<div class="err" id="owErr" style="color:#e58b7f;font-size:12.5px;min-height:18px"></div>' +
      '<button class="btn gold" id="owGo" style="width:100%">دخول</button>' +
      '<div class="hint">الحماية على مستوى المتصفح فقط.</div></div>';
  }
  CURRENT.after = function () {
    $('#owDark').onclick = function () { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); };
    $('#owBig').onclick = function () {
      var cur = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--fs')) || 16;
      var nx = cur >= 19 ? 15 : cur + 1;
      document.documentElement.style.setProperty('--fs', nx + 'px');
      store('ex_fs', nx);
    };
  };
  return '<div class="card"><div class="card-h"><h2>المالك</h2>' + ic('key') + '</div>' +
    '<div class="split"><button class="btn" id="owDark">الوضع الليلي/النهاري</button><button class="btn" id="owBig">تكبير الخط</button></div>' +
    '<div class="kv"><a href="verification.html" target="_blank">سجل التصحيحات الكامل</a><br>' +
    '<a href="one-file.html" target="_blank">النسخة أوفلاين (ملف واحد)</a><br>' +
    '<a href="gazette/" target="_blank">أرشيف الجريدة الرسمية</a><br>' +
    '<a href="reference3.html" target="_blank">تحليل الوقائع (الأداة القديمة)</a></div></div>' +
    '<div class="note">التعديل الكامل للنصوص والألوان في لوحة التعديل القديمة (edit.js) — سيتم دمجها هنا في خطوة تالية.</div>';
};

/* ===================== المزيد ===================== */
ROUTES.more = function () {
  CURRENT.title = 'المزيد'; CURRENT.sub = '';
  var items = [
    ['/laws', 'الموسوعة القانونية', 'bookOpen'], ['/rulings', 'الأحكام والمبادئ', 'bank'],
    ['/kb', 'العقل — قاعدة المعرفة', 'briefcase'], ['/gaz', 'الجريدة الرسمية', 'news'],
    ['/sharh', 'الفقهاء — الشروح', 'scroll'], ['/verify', 'التحقق من الاستشهاد', 'shield'],
    ['/agents', 'الوكلاء — تحليل واقعة', 'gavel'], ['/memos', 'المذكرات', 'pen'],
    ['/plans', 'الخطط والمواعيد', 'crown'], ['/study', 'الجامعة — اختبار', 'cap'],
    ['/saved', 'الخزنة', 'vault'], ['/dash', 'القيادة — الأرقام', 'sitemap'],
    ['/corrections', 'سجل التصحيحات', 'check'], ['/owner', 'المالك', 'key']
  ];
  return '<div class="screen-pad">' + items.map(function (i) {
    return '<button class="row-item" data-go="' + i[0] + '"><div class="ri-t">' + ic(i[2]) + ' ' + i[1] + '</div></button>';
  }).join('') + '</div>';
};

/* ===================== الوضع الليلي + البوابة ===================== */
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  store('ex_theme', t);
}
function sha(txt) {
  if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('no crypto'));
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (b) {
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('00' + x.toString(16)).slice(-2); }).join('');
  });
}
function pbkdf2hex(pw, saltHex, iters) {
  var salt = new Uint8Array(saltHex.match(/../g).map(function (h) { return parseInt(h, 16); }));
  return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), { name: 'PBKDF2' }, false, ['deriveBits'])
    .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iters, hash: 'SHA-256' }, k, 256); })
    .then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('00' + x.toString(16)).slice(-2); }).join('');
    });
}
function verifyGate(pw) {
  if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('no crypto'));
  var p = String(GATE_HASH || '');
  if (p.indexOf('pbkdf2$') === 0) {
    var a = p.split('$');
    return pbkdf2hex(pw, a[2], parseInt(a[1], 10)).then(function (h) { return h === a[3] ? p : ''; });
  }
  return sha(pw).then(function (h) { return h === p ? h : ''; });
}
function gate() {
  var host = $('#gate');
  if (!GATE_HASH) { host.remove(); return true; }
  var ok = localStorage.getItem(KEY);
  if (ok && (ok === GATE_HASH || ok === localStorage.getItem(KEY2))) { host.remove(); return true; }
  host.className = 'gate';
  host.innerHTML = '<div class="g-in"><h1>EGYLEX AI</h1><p>أدخل كلمة السر للدخول</p>' +
    '<input class="field" id="gPw" type="password" placeholder="كلمة السر">' +
    '<div class="err" id="gErr"></div>' +
    '<button class="btn gold" id="gGo" style="width:100%">دخول</button>' +
    (REC_HASH ? '<div style="margin-top:14px"><a href="#" id="gForgot">نسيت كلمة السر؟</a></div>' : '') +
    '<div class="hint">الحماية على مستوى المتصفح فقط.</div></div>';
  var go = function () {
    var v = $('#gPw').value;
    if (!v) { $('#gErr').textContent = 'اكتب كلمة السر'; return; }
    verifyGate(v).then(function (h) {
      if (h === GATE_HASH || h === localStorage.getItem(KEY2)) {
        localStorage.setItem(KEY, h); host.remove(); boot();
      } else $('#gErr').textContent = 'كلمة السر غير صحيحة';
    }).catch(function () { $('#gErr').textContent = 'المتصفح لا يدعم التحقق هنا'; });
  };
  $('#gGo').onclick = go;
  $('#gPw').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  var f = $('#gForgot');
  if (f) f.onclick = function (ev) { ev.preventDefault(); recovery(); };
  return false;

  function recovery() {
    host.innerHTML = '<div class="g-in"><h1>استرجاع كلمة السر</h1><p>اكتب كود الاسترجاع الطويل اللي حفظته</p>' +
      '<input class="field" id="gCode" dir="ltr" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off">' +
      '<div class="err" id="gErr"></div>' +
      '<button class="btn gold" id="gOk" style="width:100%">تحقق</button>' +
      '<div style="margin-top:14px"><a href="#" id="gBack">رجوع</a></div></div>';
    $('#gBack').onclick = function (ev) { ev.preventDefault(); gate(); };
    $('#gOk').onclick = function () {
      var v = ($('#gCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
      if (v.length < 8) { $('#gErr').textContent = 'الكود قصير'; return; }
      sha(v).then(function (h) {
        if (h === REC_HASH) newPw();
        else $('#gErr').textContent = 'الكود غير صحيح';
      }).catch(function () { $('#gErr').textContent = 'المتصفح لا يدعم التحقق هنا'; });
    };
  }

  function newPw() {
    host.innerHTML = '<div class="g-in"><h1>كلمة سر جديدة</h1><p>اكتبها مرتين (8 حروف على الأقل)</p>' +
      '<input class="field" id="gN1" type="password" placeholder="كلمة السر الجديدة">' +
      '<input class="field" id="gN2" type="password" placeholder="تأكيد كلمة السر">' +
      '<div class="err" id="gErr"></div>' +
      '<button class="btn gold" id="gSave" style="width:100%">حفظ ودخول</button>' +
      '<div class="hint">كلمة السر الجديدة تتحفظ على الجهاز ده بس.</div></div>';
    $('#gSave').onclick = function () {
      var a = $('#gN1').value || '', b = $('#gN2').value || '';
      if (a.length < 8) { $('#gErr').textContent = 'كلمة السر لازم 8 حروف أو أرقام'; return; }
      if (a !== b) { $('#gErr').textContent = 'كلمتا السر غير متطابقتين'; return; }
      sha(a).then(function (h) {
        localStorage.setItem(KEY2, h); localStorage.setItem(KEY, h);
        host.remove(); boot();
      });
    };
  }
}

/* ===================== تشغيل ===================== */
function boot() {
  var t = load('ex_theme', 'dark');
  document.documentElement.setAttribute('data-theme', t);
  var fs = load('ex_fs', 0);
  if (fs) document.documentElement.style.setProperty('--fs', fs + 'px');
  if (location.hash.indexOf('/sharh/') === 0) {}
  render();
  primeSearch();
  if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(function () {}); }
}

document.addEventListener('click', function (ev) {
  var el = ev.target.closest('[data-go]');
  if (el) { ev.preventDefault(); go(el.getAttribute('data-go')); return; }
  var link = ev.target.closest('[data-link]');
  if (link) { window.open(link.getAttribute('data-link'), '_blank'); return; }
  var role = ev.target.closest('[data-role]');
  if (role && !role.closest('#anTxt')) {
    S.role = role.getAttribute('data-role');
    $$('[data-role]').forEach(function (x) { x.classList.toggle('on', x === role); });
  }
});
$('#btnBack').addEventListener('click', function () { history.length > 1 ? history.back() : go('/'); });
$('#btnMore').addEventListener('click', function () { go('/more'); });
$('#btnTheme').addEventListener('click', function () {
  setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});
window.addEventListener('hashchange', render);

if (gate()) boot();
})();
