/* لوحة التعديل المحلية — كل التعديلات تتحفظ على الجهاز ده بس (localStorage). مفيش نشر. */
(function () {
  var LS = 'la_edits_v1';
  var KEY = 'lg_gate_ok', KEY2 = 'lg_gate_pw2';
  var GATE_HASH = 'pbkdf2$310000$2f0c7efc7e95a0f8d79dfbee2275fe2f$a9067b79b739692dca8271116869dac946e563b26bd84e14ed8aacd25298b5e4';

  function load() {
    try { var d = JSON.parse(localStorage.getItem(LS) || '{}') || {}; return d; } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(LS, JSON.stringify(E)); } catch (e) {}
  }
  var E = load();
  E.colors = E.colors || {};
  E.texts = E.texts || {};
  E.articles = E.articles || {};

  var DEF = { page: '#0a1124', panel: '#141e41', tiles: '#1c2b56', input: '#22335f', border: '#2a3a6b' };
  var dirty = false;
  function markDirty() { dirty = true; }

  /* ---------- الألوان ---------- */
  function applyColors() {
    var c = E.colors, st = document.getElementById('la-ed-css');
    if (!st) { st = document.createElement('style'); st.id = 'la-ed-css'; document.head.appendChild(st); }
    var r = [];
    if (c.page) r.push('html,body,#root,.la-page{background:' + c.page + '!important}');
    if (c.panel) r.push('.la-app{background:' + c.panel + '!important}');
    if (c.tiles) r.push('.la-nav,.la-card,.la-role:not(.la-on){background:' + c.tiles + '!important}');
    if (c.input) r.push('.la-input{background:' + c.input + '!important}');
    if (c.border) r.push('.la-card,.la-role:not(.la-on),.la-input,.la-nav{border-color:' + c.border + '!important}');
    st.textContent = r.join('');
  }

  /* ---------- النصوص ---------- */
  function inPanel(n) {
    var p = n.parentNode;
    while (p) { if (p.id === 'la-ed-ov') return true; p = p.parentNode; }
    return false;
  }
  function applyTexts() {
    var map = E.texts, keys = Object.keys(map).filter(function (k) { return map[k]; });
    if (!keys.length) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    for (var i = 0; i < list.length; i++) {
      n = list[i];
      var t = n.nodeValue;
      if (!t) continue;
      var k = t.trim();
      if (!k || !map[k]) continue;
      if (n.__laDone) continue;
      if (inPanel(n)) continue;
      var at = t.indexOf(k);
      if (at < 0) continue;
      n.nodeValue = t.slice(0, at) + map[k] + t.slice(at + k.length);
      n.__laDone = 1;
    }
  }

  /* ---------- المواد ---------- */
  function cardKey(card) {
    var num = card.querySelector('.la-num');
    if (!num) return null;
    return (num.textContent || '').replace(/\s+/g, ' ').trim() || null;
  }
  function bodyOf(card) {
    var best = null, bl = 0, w = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue) continue;
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('.la-num')) continue;
      var l = n.nodeValue.trim().length;
      if (l > bl) { bl = l; best = n; }
    }
    return bl >= 20 ? best : null;
  }
  function applyArticles() {
    var keys = Object.keys(E.articles);
    if (!keys.length) return;
    var cards = document.querySelectorAll('.la-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i], k = cardKey(card);
      if (!k || !E.articles[k]) continue;
      var tn = bodyOf(card);
      if (!tn) continue;
      var ov = E.articles[k];
      if (tn.__laApplied === ov.stamp) continue;
      tn.nodeValue = ov.text;
      tn.__laApplied = ov.stamp;
      if (!card.querySelector('.la-ed-badge')) {
        var b = document.createElement('div');
        b.className = 'la-badge la-ed-badge';
        b.textContent = 'نص معدّل يدويًا';
        b.style.cssText = 'display:inline-block;margin-top:6px;background:#7a4a00;color:#ffe9b0;border-radius:8px;padding:2px 8px;font-size:11px';
        card.appendChild(b);
      }
    }
  }
  function applyAll() { applyColors(); applyTexts(); applyArticles(); }

  /* ---------- المراقبة ---------- */
  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; try { applyAll(); } catch (e) {} }, 250);
  }
  function observe() {
    var root = document.getElementById('root');
    if (!root) return false;
    if (root.__laObs) return true;
    try {
      new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
      root.__laObs = 1;
    } catch (e) {}
    schedule();
    return true;
  }

  /* ---------- اللوحة ---------- */
  var S = {
    ov: 'position:fixed;inset:0;z-index:100002;background:#071a3f;color:#f4f6fb;display:none;flex-direction:column;font-family:system-ui,-apple-system,Tahoma,sans-serif',
    bar: 'flex:0 0 auto;display:flex;align-items:center;gap:10px;background:#0d2550;padding:10px 14px;padding-top:calc(10px + env(safe-area-inset-top,0px));box-shadow:0 2px 10px rgba(0,0,0,.35)',
    body: 'flex:1 1 auto;overflow:auto;padding:16px 14px calc(28px + env(safe-area-inset-bottom,0px))',
    h: 'font-size:14px;font-weight:700;margin:18px 0 8px;color:#ffd166',
    row: 'display:flex;align-items:center;gap:10px;margin:8px 0',
    lab: 'flex:1;font-size:13px;opacity:.85',
    inp: 'width:96px;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #2b4272;background:#0d2550;color:#fff;font-size:14px',
    txt: 'width:100%;box-sizing:border-box;padding:11px;border-radius:10px;border:1px solid #2b4272;background:#0d2550;color:#fff;font-size:14px',
    area: 'width:100%;box-sizing:border-box;min-height:120px;padding:11px;border-radius:10px;border:1px solid #2b4272;background:#0d2550;color:#fff;font-size:13px;line-height:1.9',
    btn: 'border:0;border-radius:10px;padding:11px 16px;background:#2f6fed;color:#fff;font-size:14px;font-weight:600;cursor:pointer',
    btn2: 'border:1px solid #2b4272;border-radius:10px;padding:11px 16px;background:#122c5c;color:#dfe8ff;font-size:13px;cursor:pointer',
    note: 'font-size:12px;line-height:1.9;opacity:.65;margin-top:10px'
  };

  function el(tag, style, text) {
    var e = document.createElement(tag);
    if (style) e.setAttribute('style', style);
    if (text != null) e.textContent = text;
    return e;
  }

  function build() {
    if (document.getElementById('la-ed-ov')) return document.getElementById('la-ed-ov');
    var ov = el('div', S.ov); ov.id = 'la-ed-ov'; ov.dir = 'rtl';
    var bar = el('div', S.bar);
    var t = el('span', 'flex:1;font-size:15px;font-weight:700', 'تعديل التطبيق');
    var x = el('button', S.btn, 'رجوع'); x.type = 'button';
    x.onclick = function () {
      if (dirty && !confirm('فيه تعديلات مش محفوظة. تقفل من غير ما تحفظ؟')) return;
      dirty = false; ov.style.display = 'none';
    };
    bar.appendChild(t); bar.appendChild(x);

    var body = el('div', S.body);
    body.id = 'la-ed-body';
    ov.appendChild(bar); ov.appendChild(body);
    document.body.appendChild(ov);
    return ov;
  }

  function sectionColors(body) {
    body.appendChild(el('div', S.h, 'الألوان'));
    var map = [['page', 'خلفية الصفحة'], ['panel', 'اللوحة'], ['tiles', 'المربعات والبطاقات'], ['input', 'حقول الإدخال'], ['border', 'الحدود']];
    var inputs = {};
    map.forEach(function (m) {
      var row = el('div', S.row);
      row.appendChild(el('span', S.lab, m[1]));
      var c = document.createElement('input'); c.type = 'color'; c.value = E.colors[m[0]] || DEF[m[0]];
      c.setAttribute('style', 'width:46px;height:38px;border:1px solid #2b4272;border-radius:10px;background:#0d2550;padding:2px');
      var hx = el('input', S.inp); hx.value = c.value; hx.dir = 'ltr'; hx.spellcheck = false;
      c.oninput = function () { hx.value = c.value; markDirty(); };
      hx.oninput = function () { if (/^#[0-9a-fA-F]{6}$/.test(hx.value)) c.value = hx.value; markDirty(); };
      row.appendChild(c); row.appendChild(hx);
      body.appendChild(row);
      inputs[m[0]] = { c: c, h: hx };
    });
    var row2 = el('div', S.row);
    var b1 = el('button', S.btn, 'حفظ التعديلات'); b1.type = 'button';
    b1.onclick = function () {
      Object.keys(inputs).forEach(function (k) { E.colors[k] = inputs[k].h.value || DEF[k]; });
      save(); applyColors(); dirty = false; flash(b1, 'اتحفظ');
    };
    var b2 = el('button', S.btn2, 'إرجاع الأصلي'); b2.type = 'button';
    b2.onclick = function () {
      E.colors = {}; save(); applyColors(); dirty = false;
      Object.keys(inputs).forEach(function (k) { inputs[k].c.value = DEF[k]; inputs[k].h.value = DEF[k]; });
      flash(b2, 'اترجعت');
    };
    row2.appendChild(b1); row2.appendChild(b2);
    body.appendChild(row2);
  }

  function textCandidates() {
    var sel = '.la-title,.la-tab,.la-grp,.la-role,.la-note,option';
    var out = [], seen = {};
    var nodes = document.querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) {
      var w = document.createTreeWalker(nodes[i], NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) {
        var k = (n.nodeValue || '').trim();
        if (!k || k.length > 90 || seen[k]) continue;
        seen[k] = 1; out.push(k);
      }
    }
    return out.slice(0, 60);
  }

  function sectionTexts(body) {
    body.appendChild(el('div', S.h, 'النصوص واللافتات'));
    body.appendChild(el('div', S.note, 'العنوان وأسماء التابات والمربعات والملاحظات. سيب الخانة فاضية لو مش عايز تغيّر النص.'));
    var list = textCandidates();
    if (!list.length) { body.appendChild(el('div', S.note, 'مفيش نصوص ظاهرة دلوقتي. افتح شاشة فيها نصوص وبعدين ارجع هنا.')); return; }
    var inputs = [];
    list.forEach(function (k) {
      var wrap = el('div', 'margin:10px 0;border-top:1px solid #1c2b56;padding-top:8px');
      wrap.appendChild(el('div', 'font-size:12px;opacity:.6;margin-bottom:4px', k));
      var i = el('input', S.txt); i.value = E.texts[k] || ''; i.placeholder = k; i.oninput = markDirty;
      wrap.appendChild(i);
      body.appendChild(wrap);
      inputs.push({ k: k, i: i });
    });
    var row = el('div', S.row);
    var b1 = el('button', S.btn, 'حفظ التعديلات'); b1.type = 'button';
    b1.onclick = function () {
      inputs.forEach(function (o) {
        var v = (o.i.value || '').trim();
        if (v && v !== o.k) E.texts[o.k] = v;
        else if (!v) delete E.texts[o.k];
      });
      save();
      dirty = false;
      location.reload();
    };
    var b2 = el('button', S.btn2, 'إرجاع كل النصوص'); b2.type = 'button';
    b2.onclick = function () { E.texts = {}; save(); location.reload(); };
    row.appendChild(b1); row.appendChild(b2);
    body.appendChild(row);
  }

  function sectionArticles(body) {
    body.appendChild(el('div', S.h, 'نصوص المواد'));
    body.appendChild(el('div', S.note, 'افتح نتيجة بحث فيها المادة اللي عايز تعدّلها، وبعدين افتح اللوحة دي. التعديل بيظهر على جهازك ومعلّم «نص معدّل يدويًا».'));
    var cards = document.querySelectorAll('.la-card'), found = [];
    for (var i = 0; i < cards.length; i++) {
      var k = cardKey(cards[i]);
      if (k) found.push({ key: k, card: cards[i] });
    }
    if (!found.length) {
      body.appendChild(el('div', S.note, 'مفيش مادة ظاهرة دلوقتي. اعمل بحث يظهر فيه نص المادة الأول.'));
    } else {
      var sel = document.createElement('select');
      sel.setAttribute('style', S.txt + ';margin-bottom:8px');
      found.forEach(function (f, ix) {
        var o = document.createElement('option'); o.value = String(ix); o.textContent = f.key; sel.appendChild(o);
      });
      body.appendChild(sel);
      var area = el('textarea', S.area);
      body.appendChild(area);
      function fill() {
        var f = found[parseInt(sel.value, 10) || 0];
        var tn = f ? bodyOf(f.card) : null;
        area.value = tn ? tn.nodeValue : '';
      }
      sel.onchange = function () { fill(); };
      fill();
      area.oninput = markDirty;
      var row = el('div', S.row);
      var b1 = el('button', S.btn, 'حفظ التعديلات'); b1.type = 'button';
      b1.onclick = function () {
        var f = found[parseInt(sel.value, 10) || 0];
        if (!f) return;
        var v = (area.value || '').trim();
        if (v.length < 10) { flash(b1, 'النص قصير'); return; }
        E.articles[f.key] = { text: v, stamp: String(Date.now()) };
        save(); applyArticles(); dirty = false; flash(b1, 'اتحفظ');
      };
      row.appendChild(b1);
      body.appendChild(row);
    }
    var keys = Object.keys(E.articles);
    if (keys.length) {
      body.appendChild(el('div', 'font-size:13px;font-weight:700;margin:16px 0 6px', 'مواد معدّلة (' + keys.length + ')'));
      keys.forEach(function (k) {
        var row = el('div', S.row);
        row.appendChild(el('span', S.lab + ';font-size:12px', k));
        var d = el('button', S.btn2, 'حذف'); d.type = 'button';
        d.onclick = function () { delete E.articles[k]; save(); location.reload(); };
        row.appendChild(d);
        body.appendChild(row);
      });
    }
  }

  function sectionPassword(body) {
    body.appendChild(el('div', S.h, 'كلمة السر'));
    body.appendChild(el('div', S.note, 'بتتغير هنا على الجهاز ده بس، ومش بتتبعت لأي حد.'));
    var a = el('input', S.txt); a.type = 'password'; a.placeholder = 'كلمة السر الحالية'; a.autocomplete = 'current-password';
    var b = el('input', S.txt); b.type = 'password'; b.placeholder = 'كلمة السر الجديدة'; b.autocomplete = 'new-password';
    var c = el('input', S.txt); c.type = 'password'; c.placeholder = 'تأكيد كلمة السر الجديدة'; c.autocomplete = 'new-password';
    [a, b, c].forEach(function (i) { i.setAttribute('style', S.txt + ';margin:6px 0'); i.oninput = markDirty; body.appendChild(i); });
    var msg = el('div', 'font-size:12px;min-height:18px;margin:6px 0;color:#ff8a8a');
    body.appendChild(msg);
    var go = el('button', S.btn, 'حفظ كلمة السر الجديدة'); go.type = 'button';
    go.onclick = function () {
      msg.style.color = '#ff8a8a';
      var v0 = a.value || '', v1 = b.value || '', v2 = c.value || '';
      if (!v0) { msg.textContent = 'اكتب كلمة السر الحالية'; return; }
      if (v1.length < 8) { msg.textContent = 'الجديدة لازم 8 حروف أو أرقام على الأقل'; return; }
      if (v1 !== v2) { msg.textContent = 'الجديدتان غير متطابقتين'; return; }
      verify(v0).then(function (h) {
        var p2 = null; try { p2 = localStorage.getItem(KEY2); } catch (e) {}
        if (h !== GATE_HASH && !(p2 && h === p2)) { msg.textContent = 'كلمة السر الحالية غير صحيحة'; return; }
        return digest(v1).then(function (h2) {
          try { localStorage.setItem(KEY2, h2); localStorage.setItem(KEY, h2); } catch (e) {}
          msg.style.color = '#7cf0a5'; msg.textContent = 'اتغيرت. استخدمها المرة الجاية عند الفتح.'; dirty = false;
          a.value = ''; b.value = ''; c.value = '';
        });
      }).catch(function () { msg.textContent = 'المتصفح لا يدعم التحقق هنا'; });
    };
    body.appendChild(go);
  }

  function verify(pw) {
    var p = String(GATE_HASH || '');
    if (p.indexOf('pbkdf2$') !== 0) {
      return digest(pw).then(function (h) { return h === p ? h : ''; });
    }
    var a = p.split('$');
    var salt = new Uint8Array(a[2].match(/../g).map(function (h) { return parseInt(h, 16); }));
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: parseInt(a[1], 10), hash: 'SHA-256' }, k, 256); })
      .then(function (b) {
        var u = new Uint8Array(b), o = '';
        for (var i = 0; i < u.length; i++) o += ('00' + u[i].toString(16)).slice(-2);
        return o === a[3] ? p : '';
      });
  }
  function digest(txt) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
        var b = new Uint8Array(buf), o = '';
        for (var i = 0; i < b.length; i++) o += ('00' + b[i].toString(16)).slice(-2);
        return o;
      });
    }
    return Promise.reject(new Error('no-subtle'));
  }

  function flash(btn, txt) {
    var old = btn.textContent;
    btn.textContent = txt;
    setTimeout(function () { btn.textContent = old; }, 1200);
  }

  function openPanel() {
    var ov = build();
    var body = document.getElementById('la-ed-body');
    body.innerHTML = '';
    body.appendChild(el('div', 'font-size:12.5px;line-height:1.9;background:#122c5c;border:1px solid #2b4272;border-radius:10px;padding:10px 12px;margin-bottom:6px', 'مفيش أي تعديل بيتطبق أو بيتحفظ غير لما تدوس زر الحفظ بتاع القسم. وكل التعديلات على الجهاز ده بس، ومفيش نشر.'));
    dirty = false;
    try { sectionColors(body); } catch (e) {}
    try { sectionTexts(body); } catch (e) {}
    try { sectionArticles(body); } catch (e) {}
    try { sectionPassword(body); } catch (e) {}
    ov.style.display = 'flex';
    body.scrollTop = 0;
  }

  /* ---------- الزر ---------- */
  function mountButton() {
    if (document.getElementById('la-edit')) return true;
    if (!document.querySelector('.la-top')) return false;
    var b = document.createElement('button');
    b.id = 'la-edit'; b.type = 'button';
    b.title = 'تعديل التطبيق';
    b.setAttribute('aria-label', 'تعديل التطبيق');
    b.textContent = '✏️';
    b.setAttribute('style', 'position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:calc(14px + env(safe-area-inset-left,0px));z-index:99990;width:46px;height:46px;border-radius:50%;border:1px solid #2b4272;background:#122c5c;color:#fff;font-size:20px;line-height:1;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,.4);cursor:pointer;padding:0');
    b.onclick = openPanel;
    document.body.appendChild(b);
    return true;
  }

  var n = 0;
  var t = setInterval(function () {
    n++;
    if (mountButton() && observe()) clearInterval(t);
    if (n > 1200) clearInterval(t);
  }, 400);

  try { applyAll(); } catch (e) {}
  document.addEventListener('DOMContentLoaded', function () { try { applyAll(); } catch (e) {} });
  window.__laEdit = { open: openPanel, apply: applyAll, state: E };
})();
