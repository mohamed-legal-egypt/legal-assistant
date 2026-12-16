const V='legal-238117';const FILES=["./edit.js","./review-notice.js","./verification.html","./verification.json","./tools/tools.css","./tools/cases.html","./tools/cite.html","./tools/calc.html","./tools/db.html","./","./fonts/noto-naskh.woff2","./App-CONC12.js","./app.css","./app.js","./apple-touch-icon.png","./chunk-7JA2NDNT.js","./chunk-O2XFH626.js","./favicon-32.png","./icon-192.png","./icon-512.png","./gazette/index.html","./index.html","./manifest.webmanifest","./reference3.html","./reference2.html","./rulingsText_c0-36DZHAGP.js","./rulingsText_c1-XWNUFLM6.js","./rulingsText_c10-ZI66OD7V.js","./rulingsText_c11-YUMRTVIE.js","./rulingsText_c12-WRMOBWV7.js","./rulingsText_c13-GIATZUNO.js","./rulingsText_c14-PXFGPXH6.js","./rulingsText_c15-WTCVLRCI.js","./rulingsText_c16-IRT6G6YD.js","./rulingsText_c17-XMCQWVHG.js","./rulingsText_c18-BNFQ75NK.js","./rulingsText_c19-2HXJTWP4.js","./rulingsText_c2-SMH4SOVG.js","./rulingsText_c20-CH7ZJWWO.js","./rulingsText_c21-WAYPWU5L.js","./rulingsText_c22-Q2FCQPQ4.js","./rulingsText_c23-IL572ARD.js","./rulingsText_c24-MQL5HTZZ.js","./rulingsText_c25-YPAHG7FG.js","./rulingsText_c26-JZVSCPCC.js","./rulingsText_c27-JH5KZ2R7.js","./rulingsText_c3-FDH6X2FK.js","./rulingsText_c4-XGEQANGS.js","./rulingsText_c5-YYQLFMHU.js","./rulingsText_c6-53KEOJ5Y.js","./rulingsText_c7-YZHOHJZ6.js","./rulingsText_c8-ZH7UOHXW.js","./rulingsText_c9-W2RYNG3A.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  const nav=e.request.mode==='navigate';
  if(nav){
    e.respondWith(fetch(e.request,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp));}return res;}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
    return;
  }
  if(/\/gazette\//.test(u.pathname)){
    e.respondWith(fetch(e.request,{cache:'no-store'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp));}return res;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp));}return res;})));
});
