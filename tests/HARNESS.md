# Measurement harness (how every accuracy number in this repo was produced)

Purpose: make the measurement repeatable and keep it separate from the knowledge layer. Nothing here is loaded
by the app; the app never reads tests/.

## Sets
| file | n | what it is | may be used to tune? |
|---|---|---|---|
| live52.json | 52 | first live set | no (tuned on early) |
| heldout30.json | 30 | one-shot held-out | no |
| val3..val7 | 30-35 | early validation rounds | no for later changes |
| val8.json | 30 | crime-heavy, corpus-verified, fresh 2026-12-06 | it was the concepts41/42 tuning set |
| val9.json | 30 | broad registers (civil/commercial/labor/admin) | it was the concepts43 tuning set |
| val10.json | 30 | target registers of concepts42 + 10 controls | no (it is the concepts42 confirmation set) |
| val11.json | 31 | structural registers + controls + judgments | no (concepts43 confirmation set) |

Rule that has held every time: a gain on the set a change was tuned on does not transfer. concepts39 +0, concepts43
+2 on a fresh set after +9 on its tuning set. Always confirm on a set written after the change was designed.

## How to run it
1. Open the live app in a browser you control.
2. For each item, drive the real UI: type the query, wait 700 ms, click "ابحث وأجب", wait 1800 ms, then read the
   rendered cards and parse `المادة <num> — <law>` from each card's innerText (the law label maps to the law key
   through the `select.la-input` option text).
3. Score top1 = the first rendered card matches any expected (law, num); top3 = any of the first three does.
4. Report top1 and top3, and always name the set. Never quote a number without its set.

The exact driver used for the 2026-12-06 numbers is reproduced in `tests/driver.js` (a page-context function that
takes `{q:[{id,q,exp}]}` and returns rows). It must be run inside the page, chunked to ~10 queries per call so the
call stays under the 30 s synchronous limit; background jobs are unreliable because the app can navigate itself.

## Fast pre-ship check (in-page replica)
The shipped concept table can be read out of the deployed bundle: the last `__LA_CONCEPTS` in App-*.js is the live
table. Applying a candidate edit to that table and re-ranking with the live `window.__laSearchCore` reproduces the
rendered result exactly: it predicted 23/30 and 8/30 on val10/val9 before the concepts42 deploy, and the rendered
measurement after the deploy returned exactly 23/30 and 8/30. Use it for speed, then confirm rendered at least once
per shipped change.

## Known traps
- Service worker + `max-age=600` on the bundle: after a push, the browser can keep serving the old bundle for
  minutes. Verify the bundle by fetching `App-*.js` with a cache-busting query and parsing the concept count, not by
  reloading the page and trusting it.
- Two configs of the same app (index page vs /reference3.html) are different documents; measurements must run on
  the app index.

## TRAP: the running page can be one bundle behind (2026-12-06)
`App-CONC6.js` is served with `max-age=600` and its filename never changes. The service worker's FILES list does not even
contain it (it still lists `App-CONC5.js`), so the bundle is cached by the browser HTTP cache only. Consequences:
- A page reload within 10 minutes of the previous load silently runs the PREVIOUS bundle. On 2026-12-06 06:45 a
  cache-busted fetch reported 60 concepts while the running page still behaved like the 54-concept build, and the UI test
  looked like a failed deploy.
- Diagnostic that settles it in one call: from the page,
  `fetch('./App-CONC6.js').then(r=>r.text()).then(t=>t.length)` vs `{cache:'no-cache'}`. If the two lengths differ, the
  page is on the old file.
- A rendered verification is valid only if it (a) fetches with `cache:'no-cache'`, waits out max-age, then loads the page,
  or (b) shows behaviour only the new build can produce. Behavioural proof (a concept card appearing above the
  "نتائج بالواقعة / الكلمات" heading that the previous build could not produce) is the strongest check.
