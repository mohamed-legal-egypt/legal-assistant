/* تنبيه المراجعة — إشعار واضح بأن النصوص القانونية تحت المراجعة */
(function () {
  var KEY = 'lg_review_seen_v1';
  var css = ''
    + '#lg-rev-chip{position:fixed;bottom:calc(10px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:99997;'
    + 'background:#8a6d24;color:#fff;border:1px solid #c8a84a;border-radius:999px;padding:7px 14px;'
    + 'font:600 12px/1 system-ui,Tahoma,sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35);white-space:nowrap}'
    + '#lg-rev-chip:active{background:#6d5518}'
    + '#lg-rev-ov{position:fixed;inset:0;z-index:1000000;background:rgba(3,10,25,.78);display:flex;align-items:center;justify-content:center;padding:16px}'
    + '#lg-rev-card{max-width:430px;width:100%;max-height:86vh;overflow:auto;background:#0d2550;color:#e6eeff;border:1px solid #2b4272;'
    + 'border-radius:16px;padding:18px 16px;direction:rtl;text-align:right;font:15px/1.75 system-ui,Tahoma,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)}'
    + '#lg-rev-card h2{margin:0 0 10px;font-size:17px;color:#ffd977}'
    + '#lg-rev-card p{margin:0 0 10px;font-size:14px;line-height:1.8;opacity:.95}'
    + '#lg-rev-card ul{margin:0 0 12px;padding-inline-start:18px;font-size:13.5px;line-height:1.8;opacity:.95}'
    + '#lg-rev-card .lg-rev-btns{display:flex;gap:8px;margin-top:14px}'
    + '#lg-rev-card a,#lg-rev-card button{flex:1;display:block;text-align:center;text-decoration:none;border:0;border-radius:12px;'
    + 'padding:12px 10px;font:700 14px system-ui,Tahoma,sans-serif;cursor:pointer}'
    + '#lg-rev-open{background:#9a7b2f;color:#fff}'
    + '#lg-rev-ok{background:#2f6fed;color:#fff}';

  function addCss() {
    if (document.getElementById('lg-rev-css')) return;
    var st = document.createElement('style');
    st.id = 'lg-rev-css'; st.textContent = css;
    document.head.appendChild(st);
  }

  function openBox() {
    if (document.getElementById('lg-rev-ov')) return;
    var ov = document.createElement('div');
    ov.id = 'lg-rev-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = ''
      + '<div id="lg-rev-card">'
      + '<h2>⚠️ النصوص القانونية تحت المراجعة</h2>'
      + '<p>هذه المكتبة مبنية على نسخ غير رسمية، وهي الآن <b>تحت المراجعة</b>. الطبقة الرسمية الجديدة (نص كل مادة من الجريدة الرسمية مع تاريخ النفاذ والتعديلات وحالة الإلغاء) <b>قيد البناء</b>.</p>'
      + '<ul>'
      + '<li>صُحِّحت المواد المؤكَّد خطؤها، ولكل تصحيح مصدر رسمي مسجل.</li>'
      + '<li>حالة القانون (نافذ / ملغي) تُعرض مع القانون، وقد تُصحَّح تباعًا.</li>'
      + '<li>أي مادة لم يُعثر على أصلها الرسمي تُعلَّم «قيد التحقق» ولا يُخمَّن نصها.</li>'
      + '<li>عند التعارض، ارجع دائمًا إلى النص المنشور في الجريدة الرسمية.</li>'
      + '</ul>'
      + '<div class="lg-rev-btns">'
      + '<a id="lg-rev-open" href="verification.html">سجل التصحيحات ومصادرها</a>'
      + '<button id="lg-rev-ok" type="button">حسنًا</button>'
      + '</div>'
      + '</div>';
    document.body.appendChild(ov);
    ov.querySelector('#lg-rev-ok').onclick = function () { ov.remove(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
  }

  function chip() {
    if (document.getElementById('lg-rev-chip')) return;
    var b = document.createElement('button');
    b.id = 'lg-rev-chip';
    b.type = 'button';
    b.textContent = '⚠ النصوص تحت المراجعة';
    b.onclick = openBox;
    document.body.appendChild(b);
  }

  function start() {
    addCss(); chip();
    var seen = false;
    try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
    if (!seen) {
      openBox();
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
