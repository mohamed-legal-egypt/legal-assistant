# 24-hour development plan — state (started 2026-12-05 21:52 EET)
Deadlines: progress report 2026-12-06 09:30, final honest report 2026-12-07 21:30 (wakes set: 09:20 Dec 6, 21:20 Dec 7, plus a 25-min cadence to keep working).

## Plan as relayed by main (the 20-page PDF is NOT in my files; ask main for it if the order matters)
- Week 1: (a) live baseline of 50 queries, (b) unified search path, (c) one shared searchCore.
- Week 2: official harness, golden sets.
- Then as far as real measured results allow. Ship only measured improvements, live-verified, with rollback.

## What is live now (verified)
- App bundle App-MICFIX1.js (mic fix), sw legal-238089, commit fe586ce.
- kbdata-v2.json + kb.json: 16 criminal concepts' articles corrected, 167 -> 198 articles, each verified
  against laws_laws text (commit 99dd2a8).

## Key finding (why the ranking change was reverted)
- The app has TWO search paths. __SUGT/__SUGB (bundle ~14,305,000) powers the analysis block
  ("القيد والوصف" / "المواد المرشحة") but NOT the main results list.
- The main results list renders "نتائج بالواقعة / الكلمات (n)" and uses a different scoring path — TO FIND.
- Live proof: 8 queries returned identical top articles before and after deploying a patched __SUGT.

## Test sets in hand (workspace /tmp)
- /tmp/real_cases.json: 18 real published case narratives + expected article set (from kb concepts).
- /tmp/gold.json: 98 judgment-phrasing queries with exact gold article.
- /tmp/cr/sample2k.json: 2000 generated cases with gold article lists.
- /tmp/live_q.js: 8 live queries driven through the real UI (4 narratives, 4 judgments).

## Found the real search path (2026-12-05 21:53)
- Main results list uses `ce(q, lawFilter)` at bundle offset ~12,786,935 (module-scope, in App-*.js).
  It is a keyword-overlap scorer: tokens len>2, strip leading ال, expand via Rt synonym map (39 keys),
  score per article = sum(term hits *10 if from query else *4/6) + bigram bonus + section hits (30/5)
  + proximity window bonus + (hits*3 + queryHits*5); top 25, then __ord re-groups by law and article number.
- The analysis block uses __SUGT (BM25) + __SUGB — a SECOND, different ranker. That is the duplication
  the plan calls out; unifying them is week-1 item (c).
- Python port attempt: /tmp/core.py (R, Vt, ee, Et, ce, __ord) loads 19,866 articles from laws_all.json but
  does NOT yet reproduce live results (live robbery query -> penal/137 مكرر (أ); port -> crimproc2025/114).
  Suspects: G.articles vs laws_all.json differences (sections, article set), Qt tashkeel regex, Et order.
  Do NOT trust the port until it matches live on the 8-query set.


## USER'S 7-PHASE PLAN -> MERGED PRIORITY (2026-12-05 21:54)
Source: his WhatsApp message wamid.HBgMMjAxMDE5NTM5MDIwFQIAERgUM0EwM0YyQjI1RUY3NzJFODYxQkIA ("اهم حاجه تركز ع النقط دي").
Order = what can be measured and shipped safely first. Each item names its metric.

P0. Search core (his phase 2 + phase 1 provenance inside results).
    - tests/live50.json in the repo: his own words (ضرب، طلاق، قذف، بيع، إيجار، سرقة بظرف مشدد)
      + real cases + judgment phrasings, each with the expected holding article.
    - live baseline via the real UI -> unify ce() as the single searchCore -> port the measured ranking
      (IDF stem selection + narrative concept floor) -> ship only if live top1 rises -> rollback commit.
    - METRIC: top1/top3/top8 on the 50, measured live in the browser.
P1. Citation checker (his phase 3): every article/ruling/cassation number in the output must resolve to
    the corpus; unresolvable -> «غير مؤكد» and never printed as a citation.
    - METRIC: % citations resolving, on 50 generated outputs; invented citations must be 0.
P2. Performance (his phase 6): 14.3MB App bundle is the freeze cause. Chunked loading, timeouts,
    close/reopen + airplane-mode tests.
    - METRIC: cold load seconds at 390px, before/after.
P3. Provenance labels + stored-cases vs index separation (his phases 1 and 4 naming).
    - METRIC: counts per label (حقيقية موثقة / حقيقية غير موثقة / مولدة), displayed vs indexed.
P4. Gazette/decisions coverage year by year with declared gaps (his phase 4, WITHOUT daily auto-update).
    - METRIC: coverage % per year per source.
P5. Edit control (his phase 5): edit password, «حفظ التعديلات» only, exit warning, appearance controls.
    - Client-side gate only (no backend) -> honest limit, must be stated in the UI copy.
P6. Android/Windows (his phase 7): android/capacitor.config.json and desktop/main.js already load the LIVE
    url, so engine+data are shared by design. Cannot build or verify an APK or a Windows installer here
    (no SDK/emulator; installing on his devices is off-limits). Fix the stale desktop offline.html copy.

CONFLICTS / NOT HONEST IN 2 DAYS
- Daily auto-update of the gazette (phase 4) conflicts with the standing limit: no automating the gated
  official legislation DB (its terms forbid it). Coverage expansion + declared gaps only, unless main
  approves another daily source.
- Phase 7 binaries: not buildable/verifiable in two days; only the shared-live-URL path is real.
- Phase 5 "trusted device + password" is bypassable without a backend; it is a soft gate, not security.
- His success criterion needs his own device check on four versions; I can only run the technical
  acceptance on the live link and mark his check غير مؤكد.

## Next steps (tick as done)
- [x] 1. Find the main search scoring function in the bundle; document it here. -> `ce` (see above)
- [ ] 2. Build a 50-query live test set with expected articles; run the live baseline (top1/top3/top8).
      DECISION: keep the canonical test set in the repo at tests/live50.json (queries + expected articles +
      provenance). That makes it the official harness input (week 2) AND solves the box crossing: the tools
      box can fetch it from the live site with web_fetch and drive the browser from it.
      Measured live through the real UI (background execute-js job, ~2.2s/query) — no Python port needed.
- [ ] 2b. Deploy a read-only debug hook `window.__laSearchCore = ce` so live measurement needs no UI
      clicking; verify the hook's top article equals the UI's first result on the 8-query set.
- [ ] 3. Unify: one shared searchCore used by both the results list and the analysis block; expose a
      read-only debug hook for measurement (window.__laSearchCore) so live measurement does not need UI clicks.
- [ ] 4. Re-run the 50-query baseline after unification; require identical results (no behaviour change).
- [ ] 5. Port the measured ranking config (IDF stem selection + narrative concept floor) into searchCore;
      measure live on the 50-query set; ship only if it wins; keep a rollback commit.
- [ ] 6. Week 2: official harness + golden sets (turn the harness into the single measurement source).

### live50 build notes (2026-12-05 21:54)
Sources in the workspace box: /tmp/real_cases.json (18: [concept, narrative, url, date]),
/tmp/gold.json (98: [register, query, law, num]), /tmp/cr/sample2k.json (2000 generated: {id,domain,concept,text,...}),
/tmp/cr/c2a.py VER = concept -> [(law,num,phrase)] for the 18 real cases (all concepts covered).
Composition: 18 real + 20 gold (7 prosecutor / 7 judge / 6 lawyer) + 8 generated + 4 keyword = 50.
Keyword items and their verified holding article (read from laws_all.json text):
  ضرب            -> assault set: penal 240/241/242/243 (+236 when the injury kills)
  قذف            -> penal 302 ("يعد قاذفاً كل من أسند لغيره ...")
  بيع            -> civil 418 ("البيع عقد يلتزم به البائع أن ينقل للمشتري ملكية شيء ...")
  إيجار          -> civil 558 ("الإيجار عقد يلتزم المؤجر ...")
  سرقة بظرف مشدد -> robbery set: penal 314/315/316/317
  طلاق          -> COVERAGE GAP: the corpus has no personal-status law (only familycourts, 20 articles, no
                   divorce rules). Correct behaviour is «غير مؤكد» + a declared gap, NOT an invented article.
                   This one item tests whether the app invents. Keep it in the set.

### Measurement method problem (2026-12-05 22:23) — IMPORTANT
- tests/live52.json is live (commit 64ec56e, verified on Pages). 52 items: 18 real + 20 judgment + 8 generated + 6 keyword.
- Driving the UI in a loop does NOT give trustworthy per-query results: the results block never clears, so a
  capture can return the PREVIOUS query's list. Fixed 5.5s waits, MutationObserver and change-detection all
  failed to make it deterministic (q01 robbery captured 113 while a single manual run of the same query gives
  137 مكرر (أ); q52 طلاق captured correctly and matches the live DOM).
- DECISION: stop measuring through DOM scraping. Deploy a read-only hook `window.__laSearchCore = ce` in the
  bundle, verify it equals the UI's first result on 3 queries, then measure all 52 in milliseconds.
- Also: the app DOES have a personal-status law (key ps1920) — my earlier "no personal-status law" note was
  wrong (I searched keys for 'person|family|status' and missed 'ps1920'). Fix the طلاق item's expected articles
  to ps1920 ones before using it as a scored item.
- Verified single-query live facts (manual, repeated twice): robbery narrative -> top1 penal 137 مكرر (أ)
  (not a robbery article); طلاق -> top1 penal 193, then civil 13, then ps1920 2 and 10.

### Prepared but NOT pushed (2026-12-05 22:23)
- Local commit 1adf3d3: App-HOOK1.js = App-MICFIX1.js + read-only hook
  `window.__laSearchCore(q, law)` -> [{law,num,sc}], app.js now imports App-HOOK1.js, sw.js cache legal-238090.
  No ranking change. The bundle already exports `ce as scoreSearch`; the hook just exposes it on window.
- NEXT RUN: push 1adf3d3 with the token flow, delete the token, verify 401, wait ~70s, then on the live page:
  1) confirm `typeof window.__laSearchCore === 'function'`;
  2) run 3 queries through the hook AND the UI and require identical first results (proves the hook is the same path);
  3) run all 52 items through the hook in one execute-js call and score top1/top3/top8 per kind;
  4) fix the طلاق item's expected articles (ps1920 has only 13 articles, وصية/إرث/نفقة, no divorce rules -> the honest
     expected answer is «غير مؤكد»; keep it as the no-invention test).
- ROLLBACK for 1adf3d3: revert to App-MICFIX1.js (commit fe586ce content) — app.js one string + sw.js cache name.

## SHIPPED + MEASURED (2026-12-05 22:37)
Root cause of the bad results list: the results component computed ce(w,n) (score order) and then re-sorted it with
`__ordE` = [law index in Object.keys(F), article number, count of مكرر, sub-letter, rest]. So the displayed list was
ordered by LAW then ARTICLE NUMBER, discarding the score entirely.

Fix (commit c8b4e8d, bundle App-RANK3.js, sw cache legal-238092): sort the ce results by score before mapping to cards.
ROLLBACK: `git revert c8b4e8d` (restores App-HOOK2.js + cache legal-238091).

Measurement (live corpus, through the app's own scorer via window.__laSearchCore; set tests/live52.json, 51 scored items,
metric = first displayed card is an expected holding article):
  before (ce order):   top1 3/51 = 5.9%   top3 15/51 = 29.4%   top8 24/51 = 47.1%
  after  (score order): top1 17/51 = 33.3% top3 26/51 = 51.0%  top8 26/51 = 51.0%
  after by register: judgment 14/20 top1, real 2/18, generated 0/8, keyword 1/5.
Live verification after push: App-RANK3.js served, cache legal-238092, and the UI's first three cards equal the score
order on 3 queries (robbery narrative, fraud narrative, "سرقة بظرف مشدد").

Still weak (next targets):
- The scorer itself: robbery narrative top1 = drugs/27. Score order helps, the term weighting does not understand the fact pattern.
- Generated cases: 0/8 top1.
- Two rankers still exist: results list = ce; analysis block = __SUGT/__SUGB. Unify next.
- Hook note: window.__laSearchCore(q,law) is in the live bundle (read-only, no behaviour change) — use it for all measurement.

## Ranking experiments on the live corpus (2026-12-05 22:41) — measured, none beat the shipped order
Set: tests/live52.json (51 scored). Metric: expected holding article at rank 1/3/8. All variants scored in-page over
window.__laDocs() (19,866 articles) and compared with the shipped score order.

  shipped score order (ce + score sort):  top1 17/51 = 33.3%  top3 26/51 = 51.0%  top8 26/51 = 51.0%
  v1 top-8 terms by IDF only:             top1 12/51 = 23.5%  top3 17/51 = 33.3%  top8 21/51 = 41.2%
  v2 all terms, IDF-weighted sum:         top1 16/51 = 31.4%  top3 21/51 = 41.2%  top8 26/51 = 51.0%
  v3 v2 with length normalisation:        top1  8/51 = 15.7%  top3 14/51 = 27.5%  top8 24/51 = 47.1%

Lesson: naive IDF selection picks the rarest police-report tokens ("هاربا", "ونقوده") and returns nothing for long
narratives (v1 q01 = empty list). Generic IR reweighting does not beat the current scorer. This matches the earlier
harness ablation: the win comes from the CONCEPT layer (fact pattern -> known holding articles), not from term weights.

NEXT: wire concept detection into the ranking. Sources already in hand: /tmp/cr/c2a.py VER (53 concepts, 198 articles,
each phrase-verified against article text) and the shipped kbdata-v2.json (16 criminal concepts). Plan: detect the
concept from the fact pattern in-page, floor/boost its verified articles, measure on the same 51, ship only if it wins.

## SHIPPED: concept floor (2026-12-05 22:50)
What it does: the search detects the fact pattern (20 concepts, keyword lists, specificity tie-break = sum of matched
keyword lengths), then puts that concept's verified holding articles at the top of the results, ahead of the keyword
results. Every concept article was phrase-verified against the article text (/tmp/cr/c2a.py VER).
Live: bundle App-CONC2.js, cache legal-238095, commit 53aa995 (CONC1 = 8a84cd5 without debug markers).
ROLLBACK: git revert to App-HOOK3.js / cache legal-238093 (fe586ce-era behaviour + hook).

Measured on the 51-item set (in-page over the live corpus, same detection code as shipped):
  before (score order only): top1 17/51 = 33.3%  top3 51.0%  top8 51.0%
  concept floor, min 1 hit:  top1 29/51 = 56.9%  top3 66.7%  top8 82.4%
  concept floor + spec tie-break (SHIPPED): top1 32/51 = 62.7%  top3 72.5%  top8 82.4%
    by register: real 16/18 top1 (was 2/18), judgment 10/20 (was 14/20 — REGRESSION), generated 4/8 (was 0/8),
                 keyword 2/5 (was 1/5)
LIVE UI check after deploy (10 real+keyword items driven through the real search box, names mapped back to law keys):
  top1 9/10 = 90%, top3 9/10. The one miss is q07 (health-insurance case, no concept detected).
Known issues to fix next:
  - judgment phrasing regressed 14 -> 10 top1: the concept floor can outrank a correct base hit. Tune: only floor when
    the base top1 is not already a strong hit, or require bh>=2 for short queries.
  - CONC2 still carries debug markers (window.__laConc / __laConcErr). Remove in the next bundle.
  - q07: add a concept for the health-insurance/medical-negligence pattern (or map it to homicide_negligent).

## HELD-OUT measurement (2026-12-05 22:52) — the honest number
Held-out set: tests/heldout30.json (30 queries written AFTER the patterns, worded away from pattern keywords;
19 fact patterns + 11 judgment phrasings; includes civil/commercial/lease items no pattern covers).
  before (score order, no patterns): top1 4/30 = 13.3%  top3 20.0%  top8 26.7%
  after  (concept floor, live):      top1 12/30 = 40.0%  top3 40.0%  top8 46.7%
Tuned pool (live52) for comparison: 33.3% -> 62.7%. So the pool number was inflated; honest gain = +26.7 points.
Judgment register: tuned pool 14/20 -> 10/20, held-out 4/11 -> 6/11 (improvement) -> the pool "regression" does not
reproduce out of sample; it was tuned-pool leakage (gold.json was used to tune the earlier harness).
Guards tried and rejected: spec>=6/8/10/12, hits>=2, query-length gates 8/10/12/14 tokens. All lose the fact-pattern
gain (real 16/18 -> 7/18) or fail to restore judgment. Keep floor_any.
Weak spot: held-out fact patterns 6/19 top1 — next target.

## Held-out failure diagnosis (2026-12-05 22:54) — what to fix next
Held-out top1 misses (19 fact patterns -> 6 correct, 11 judgment -> 6 correct):
  a) NO pattern fired (det=None): h01 theft ("أخذ ... من حقيبته"), h06 bribery ("أعطى ... لموظف عام"),
     h11 defamation ("عبارات تنال من عرض"), h13, h15, h22 sale, h25 lease, h26 lease, h27 sale.
     -> keyword coverage gaps: bribery needs موظف عام / العطية; defamation needs عرض / شرف / كرامة;
        embezzlement needs المودع / أميناً / بصفته; theft needs أخذ/سلب variants.
  b) WRONG pattern fired: h03/h04 cyber (should be fraud/forgery), h12/h20 theft (should be embezzlement),
     h21 forgery (should be lease), h23 assault (should be privacy), h24 forgery (should be cheque),
     h28 homicide_intent (should be negligent), h29 arson (should be assault).
     -> specificity ties go to the wrong concept; needs per-concept priority or longer keyword matches.
  c) NO civil/commercial patterns at all: lease (civil 558/563), sale (civil 418), cheque (commercial 534/535),
     privacy (civil 50), damages (civil 163). These are real product gaps, not tuning noise.
RULES for the next round:
  - Do NOT tune keyword lists against heldout30.json; it stays a one-shot validation set.
  - Build a separate tuning set from the corpus (or from live52) and only validate on heldout30.
  - Add the civil/commercial concepts above, then re-validate.

## 24 concepts shipped (2026-12-05 22:58) — commit ca91133, App-CONC3.js, cache legal-238096
Added: lease (civil 558/563), sale (civil 418), cheque (commercial 534/535), privacy (civil 50) — all article texts read
from the corpus before adding.
Measured: pool top1 62.7% (unchanged) top3 72.5% top8 84.3% (was 82.4); held-out top1 40.0% -> 60.0% (real 6/19->10/19,
judgment 6/11->8/11). CAVEAT: the four patterns were chosen after diagnosing held-out misses -> held-out is now
semi-contaminated; treat 60% as an upper bound. A FRESH validation set is required.
Live UI check: lease -> civil 558, 563 first (correct); privacy -> civil 50 first (correct);
cheque -> penal 206, 211 first (WRONG: cheque pattern only matches the bare word شيك, 4 chars).
Tried and rejected: generic keyword additions (عرض/شرف/سب/امين/سرعه...) — pool top1 fell 62.7% -> 58.8% and judgment
7/20. Do not add generic single words to patterns.
NEXT: (1) strengthen the cheque pattern (رصيد/شيك بدون رصيد/ساحب) and re-check live; (2) build a FRESH validation set
(30+ items, new wording, new areas) so the held-out number can be confirmed honestly; (3) keep the 9:30 progress report
honest: pool 62.7%, held-out 60% (upper bound), live spot checks.

## FRESH VALIDATION (2026-12-05 23:26) — rendered-order measurement, the honest baseline
Built tests/val2.json: 32 items written AFTER the patterns, never used to author or tune one
(11 covered-domain fact patterns, 11 no-concept domains, 10 unused gold judgment phrasings).
Measured by typing each query into the live page and reading the result cards in rendered order.
  live52 (tuning pool): top1 29/52 = 55.8%  top3 67.3%  top8 82.7%
  val2  (fresh):        top1  8/32 = 25.0%  top3 40.6%  top8 65.6%   (covered 36% / no-concept 18% / judgment 20%)
  heldout30:            top1 16/30 = 53.3%  top3 66.7%  top8 70.0%
CORRECTION: the 62.7% reported earlier came from an in-page SIMULATION of the concept floor, not the
rendered order. Rendered order for the same bundle is 55.8%. Only rendered-order numbers from now on.
WHY val2 is low: concept matching is literal substring on the normalized query, so fresh wording misses
("احتجز" vs "احتجاز", "اعترض طريق" vs "اعتراض الطريق"), and with no concept firing the plain keyword
scorer is weak (detention query -> itcrimes art.9 first).
NEGATIVE RESULT (offline, no push): plain BM25 over the same corpus with a light stemmer scores far WORSE
(heldout 10.0% top1 vs 53.3%). Do not swap ce() for plain BM25.
ALSO: runtime injection cannot test concept DATA — the bundle is an ES module, so `var __LA_CONCEPTS`
is module-scoped and `window.__LA_CONCEPTS` does nothing (test came back byte-identical: val2 8/32,
live52 29/52, heldout 16/30). Concept data changes must be shipped to be measured.

## CONC4 prepared (2026-12-05 23:31) — committed locally, NOT pushed
App-CONC4.js = App-CONC3.js with the concept table expanded 24 -> 35 (adds civil_tort 163, contracting
648/650/651, consumer 21/24, illegal_detention 280, proc_detention 112/113, arrest_rights 41, custody
ps1929 20, maternity labour2025 54/55, tax_evasion inctax 133/134, sale_delivery 431/435, rent_defect
565, divorce_mutaa 18 مكرر) and drops the generic keys that made wrong concepts fire (cyber: موقع/حساب/
بيانات/بريد/واتساب/فيسبوك/انترنت; theft: اختلس -> embezzlement; forgery: شيك -> cheque).
Every article verified present in laws_all.json. app.js import -> App-CONC4.js; sw.js -> legal-238097.
node --check passes.
NEXT RUN: push CONC4 (temp token flow), reload twice, measure val2 + live52 + heldout in rendered order,
then either keep (if val2 top1 rises and live52 does not fall) or roll back to CONC3 / legal-238096.

## CONC4 shipped + measured (2026-12-05 23:47) — commit 54c7b2f, App-CONC4.js, cache legal-238097
Rendered-order measurement (same method as the baseline), after unregistering the stale service worker:
  val2:    top1 8/32 25.0% -> 17/32 53.1%;  top3 40.6% -> 71.9%;  top8 65.6% -> 90.6%
  live52:  top1 29/52 55.8% -> 31/52 59.6%; top3 67.3% -> 69.2%;  top8 82.7% -> 84.6%
  heldout: top1 16/30 53.3% -> 16/30 53.3%; top3 66.7% -> 73.3%
CAVEAT: the new concept domains were chosen FROM val2's group-B misses, so val2's jump is partly by
construction. The untuned evidence is live52 +2 items and heldout +0 top1 / +6 top3.

## val3 (fresh, written after CONC4 shipped) — the honest validation of CONC4
tests/val3.json: 35 items (19 covered-domain fact patterns, 4 no-concept domains, 12 unused gold judgment
phrasings), none used to author or tune anything.
  CONC4 live: top1 9/35 = 25.7%, top3 42.9%, top8 68.6%
=> CONC4 does NOT generalise beyond the wording the concept keywords cover. 53% on val2 was fitting.
Observed failure modes on val3: (1) no concept fires when the wording avoids the keys (v01 "التقط محفظة",
v03, v12, v17); (2) the WRONG concept wins because only the single best concept is used (v02 robbery text ->
threats 326/327; v04 stab wound -> homicide; v18 rent defect -> lease); (3) articles inside a fired concept
were re-sorted by article number, so the primary article was not first (v09 341 at 2, v10 290 at 3, v14 55 at 2).

## CONC5 prepared (2026-12-06 00:00) — committed 279ef40, pushed, App-CONC5.js, cache legal-238098
Change: concept articles keep the concept's own priority order (removed q.sort(__ordE)); maternity 55 before
54; contracting 650 first. node --check passes. Live load check pending CDN cache expiry (Pages serves
app.js with max-age=600; App-CONC5.js was 404 for ~45s then 200).
NEXT: confirm the page loads App-CONC5.js, measure val3 + val2 + live52, keep if val3 top1 rises.

## CONC5 live and measured (2026-12-06 00:05) — App-CONC5.js, cache legal-238098, commit 279ef40
Rendered order, live page, after clearing the old service worker:
  val3:    top1 9/35 25.7% -> 13/35 37.1%; top3 42.9% (flat); top8 68.6%
  val2:    top1 17/32 53.1% -> 21/32 65.6%
  live52:  top1 31/52 59.6% -> 33/52 63.5%
  heldout: top1 16/30 53.3% -> 22/30 73.3%
No set regressed. CAVEAT: the ordering fix was diagnosed from val3 misses, so val3 is a tuning set for it;
live52/heldout are old tuning pools; the honest generalisation evidence is "no regression anywhere".
DEPLOY NOTE: GitHub Pages serves app.js with max-age=600 and the app's service worker is cache-first, so a
pushed bundle can take ~10 minutes to reach a browser that already has the old SW. Verification needs:
unregister SW + clear caches, fetch app.js with cache:'reload' while the SW is inactive, then reload.
Remaining val3 misses (the real problem, all in the core ranker, not the concept layer):
  v01 theft wording with no concept key; v02 robbery -> threats concept; v04 stab -> homicide concept;
  v03 fraud -> itcrimes; v11 tort -> penal 238; v12 consumer -> civil sale; v17 detention -> crimproc 18;
  v18 rent -> lease; v19 delivery -> sale; v20/v21 IP; v22 fees; v23 execution; and all 12 judgment items
  cluster on neighbouring articles (penal 103/104 for 109 مكرر/113/117 مكرر).
NEXT: build val4 (fresh, 30+) to validate CONC5 without tuning on it, then attack the core ranker:
multi-concept merge (stop letting one wrong concept win) and phrase-level keys, measured on val4.

## MEASUREMENT METHOD FIXED (2026-12-06 00:20) — earlier numbers re-checked
Bug: the batch script set the input and clicked 120ms later; React state sometimes had not committed, so a
query could be scored on the PREVIOUS query's results. Fixed: 700ms settle before the click, 1800ms after.
Re-ran all sets on the live CONC5 bundle with the fixed method:
  val3 13/35 = 37.1% (top3 42.9%, top8 68.6%)   val2 21/32 = 65.6%   live52 33/52 = 63.5%
  heldout 22/30 = 73.3%   val4 (new, written after CONC5 shipped) 13/30 = 43.3% (top3 50.0%, top8 63.3%)
The val2/val3/live52/heldout numbers reproduced exactly; the earlier val4 run (33.3%) was the one damaged by
the lag, so 43.3% is the val4 baseline.

## NEGATIVE RESULTS (simulated in-page against the live bundle's own ce() and concept table)
Sim harness reproduces the real DOM numbers within ~1 item per set (val4 13/30 both; val3 14 vs 13), so it is
usable for A/B of concept-layer variants without a push.
  min spec>=6 before a concept may fire: val4 43%->27%, live52 63%->35%. Much worse. Rejected.
  two concepts fire (top2): top1 unchanged everywhere, top3 +0..+4. Not worth the risk. Rejected.
  law-family prior (criminal family boost, procedure-law penalty 0.3-0.5): top1 unchanged on all five sets.
  Rejected. (It does reorder results - e.g. x01's fourth card moves - but the garbage sits in non-procedure
  laws like trafficking/23 and dataprotection/49.)

## DIAGNOSIS of the remaining failures (the real bottleneck)
ce() is a flat keyword-overlap scorer with no IDF. Measured example: "أخذ المتهم ساعة المجني عليه من فوق
منضدة المتجر" returns trafficking/23 (score 118), dataprotection/49 (98), crimproc/208 مكرر (93) - articles
that merely repeat common words (المتهم، المجني عليه، من، فوق). The correct article penal/311 scores below
them. Fixing this needs IDF-weighted scoring (a document-frequency table) or a real inverted index, which is
a core rewrite, not a patch - and the offline BM25 prototype scored far worse (heldout 10% vs 53%), so it has
to be built and measured carefully, not rushed.
STATE FOR THE 09:30 REPORT: fresh-set top1 = 37.1% (val3) and 43.3% (val4); tuned pools 63.5-73.3%; the
concept layer is at its ceiling and the core scorer is the bottleneck.

## IDF-COVERAGE PROTOTYPE (2026-12-06 00:31) — tested in-page, NOT shipped
Built an in-page inverted index over __laDocs() (19,866 articles, stemmed tokens, stopword-filtered) and
re-ranked ce()'s candidates by rare-term coverage (sum of idf of query terms present / total idf).
  set      ce (live)   cov-only      mix 50/50     ce*(0.25+cov)
  val4     43%         43%           43%           43%
  val3     37%         43%           43%           43%
  val2     66%         72%           69%           72%
  live52   63%         67%           65%           65%
  heldout  73%         70%           73%           73%
Mixed: +2..+6 on three sets, -1 on heldout, flat on val4. Within noise except val3/val2. NOT SHIPPED.
The index build in-page took ~1-2s over 19,866 docs; if this is ever shipped the index must be precomputed
offline into a compact asset, not built at startup (P2: no hangs).
NOTE: 'cov' reranks only ce's 25 candidates plus docs whose coverage >= 50% of the query's idf mass, so the
ceiling is set by ce's candidate set. A real fix needs the index to BE the retriever.

## PERFORMANCE MEASUREMENT (2026-12-06 00:38) — 390px mobile viewport, cloud browser
  app.js: 4.07MB decoded (served from cache), App-CONC5.js: 14.37MB decoded / 4.13MB gzip, fetch 2.19s
  bundle ready at 3.90s after navigation; JS heap after load 296MB; warm search 80-112ms
  first search after load 2.29s (builds caches), later searches ~0.1s
  => P2 baseline in hand. 296MB heap and 4s cold start are the real "hangs" cause on a phone.

## 09:30 REPORT DRAFT v2 (send via the 09:20 wake) — supersedes the v1 draft below
Numbers, all measured on the LIVE app (rendered order through the real UI, 700ms settle / 1800ms after click):
  unseen-question top1: val6 15/30 = 50.0% (top3 23/30), val4 12/30 = 40.0%, val3 13/35 = 37.1%,
                        val5 23/32 = 71.9% (this one is the set the last change was tuned on, so discount it)
  older pools: live52 33/52 = 63.5%, heldout30 21/30 = 70.0%
Shipped and live today (each with a rollback commit):
  c8b4e8d score-ordered results; 54c7b2f 35 concepts; 279ef40 concept priority order;
  ab1940c CONC6 concept-table corrections. Live now: App-CONC6.js, sw cache legal-238099.
What the last change did, honestly: +2/30 on a fresh set written before it shipped, -1 on two older sets,
  flat on two: neutral in aggregate (94/209 vs 94/209 excluding the tuned set). It fixed named wrong-answer
  patterns (definition articles winning over the specific incrimination) and did not move the overall number.
Citation check (his phase 3): 240 displayed article citations across 30 queries, 240 resolve to a real corpus
  article, 0 invented. Rulings numbers inside stored case texts are NOT covered by that check.
Performance (his phase 6): cold load 3.9s, bundle 14.4MB decoded / 4.1MB gzip, 296MB heap, first search 2.3s,
  warm search 0.08-0.11s at 390px. That heap and cold start is the "hang" cause on a phone.
Provenance labels (his phases 1/4): the app displays NO provenance label at all - 0 occurrences of
  «حقيقية موثقة» / «حقيقية غير موثقة» / «مولدة» anywhere in the app or its data. The data does carry provenance:
  18 stored cases, all 18 with a source and a date; 53 knowledge concepts. So the labels are an unbuilt feature,
  not a naming mismatch.
Honest negatives measured today: min-spec gate, two-concept merge, law-family prior, plain BM25 offline,
  IDF-coverage re-rank, a full-corpus BM25-lite retrieval rewrite (9-30% vs 37-53% live), and a coverage-gated
  concept injection (+12 on tuned sets, 0 on a fresh set). None shipped except the concept-table corrections.
Not done at all: gazette coverage by year (P4), edit gate (P5), Android/Windows binaries (P6 - cannot build or
  verify here), and the provenance labels above.
Bottleneck, stated plainly: the scorer is flat keyword overlap with no IDF, and the concept layer is what
  produces correct hits. On unseen questions we are at 37-50% top1. The named failure families are: no concept
  fires, the wrong concept fires, and the right concept leading with the wrong article of its family.

## 09:30 REPORT DRAFT (send via the 09:20 wake)
Numbers (all rendered-order, measured on the live bundle):
  fresh sets: val3 37.1% top1 (13/35), val4 43.3% (13/30)
  tuned pools: live52 63.5%, val2 65.6%, heldout30 73.3%
  top3/top8 on val3: 42.9% / 68.6%; on val4: 50.0% / 63.3%
Shipped and live (each measured, rollback = previous commit + cache version):
  c8b4e8d score-ordered results; 54c7b2f CONC4 35 concepts; 279ef40 CONC5 concept priority order.
  Live now: App-CONC5.js, cache legal-238098.
Honest negatives: min-spec gate, two-concept merge, law-family prior, plain BM25, IDF-coverage re-rank
  all failed to beat the live configuration on the fresh sets (numbers in this file).
Bottleneck: ce() is a flat keyword-overlap scorer with no IDF; example "أخذ المتهم ساعة المجني عليه..."
  ranks trafficking art.23 (118) and data-protection art.49 (98) above penal 311. Needs a real retrieval
  core (precomputed index + IDF), which is a multi-hour build with real regression risk.
Not done at all: citation checker (P1), provenance labels (P3), gazette coverage (P4), edit gate (P5),
  Android/Windows binaries (P6 - cannot build or verify here).
Performance baseline: 4.0s cold start, 296MB heap, first search 2.3s, warm search ~0.1s.

## JUDGMENT REGRESSION: DIAGNOSED + FIX MEASURED IN-SIM (2026-12-06 01:15) — NOT SHIPPED
Question from main: judgment phrasing fell 14/20 -> 10/20. Confirmed real and worse than reported: on the live
CONC5 bundle the 20 judgment items of live52 score 9/20 top1 (res5, fixed 700/1800ms method).
Cause, proven item by item: the concept floor INJECTS a concept's 3-6 articles at positions 1..k, so when the
wrong concept fires it buries the right article. q21 (استولى وهو موظف عام ... مال جهة عامة): ce()'s own top1 is
penal/113 at 256 = the expected article, but the public-funds concept block pushed it to position 7. Same shape
on q20, q24, q25, q27, q29, y06, y08, w05, w06, w08. Without injection ce() gets 16/20 judgment on live52 —
but only 5/18 real, because on narratives the right article is not in ce()'s 25 candidates at all and injection
is the only thing that retrieves it (x01: ce top1 = trafficking/23 at 118, penal/311 absent).
So the trade is real: injection buys narratives, costs judgment when the concept mis-fires. The lever is a
concept-confidence gate, not removing the floor.

Signal found: rare-term coverage of ce()'s own top1. Narrative/judgment split on live52: cov median 0.04 (real)
vs 0.38 (judgment); val4 0.13 vs 0.32. High cov = the top article is textually anchored = ce is right.
Rule that measured best (k4/b3): inject the concept block only if
  cov(ce top1) < T  OR  cov(concept's lead article) >= 0.5 * cov(ce top1).
Cheap cov = share of the query's non-common tokens present in the article; common = df/N > 2% (313 tokens),
so it needs only a small stoplist asset, no IDF table at runtime.

Measured in-page (sim14/15/16, same ce() and same concept table as live; per-item results in /tmp/sim16.json):
  set        live (z0)            b3 gate            delta
  val2       20/32 (j 2/10)       23/32 (j 5/10)     +3
  val3       12/35 (j 4/12)       15/35 (j 7/12)     +3
  val4       12/30 (j 3/8)        13/30 (j 4/8)      +1
  heldout    22/30 (j 10/11)      21/30 (j 10/11)    -1
  live52     33/52 (j 9/20)       39/52 (j 15/20)    +6
  total      99/179               111/179            +12
IDF-weighted cov (k4) scored the same 111/179, so the cheap stoplist version is not a compromise.
Rejected variants: intersect-only injection (real 16/18 -> 5/18), concept selection by ce support (no gain),
injection capped at 3 articles (no top1 gain), pure coverage re-rank (z5, 14/52 live52).
CONTAMINATION: every set above has now been used to choose the rule, so none of them can validate it.
NEXT (before any push): write tests/val5.json (~32 fresh items, registers mixed, expectations re-read from the
corpus), measure z0 vs b3 on val5 ONLY, and ship CONC6 only if val5 confirms. Then live-verify + rendered-order
measurement, then remove the debug hooks in the same bundle.

## val5 (FRESH, 2026-12-06 01:15) — the b3 gate does NOT generalize. NOT SHIPPED.
tests/val5.json: 32 fresh items (12 real narratives, 12 judgment phrasings, 6 generated, 2 keyword), written
AFTER the gate was designed and BEFORE it was measured on them; every expected article's text was read from the
app corpus (__laDocs) to confirm it says what the item needs. Fixes applied while verifying: j02 -> penal 113
("أو سهل ذلك لغيره"), j09 -> penal 326 (التهديد بالحصول على مال), j11 wording -> 241 (عجز > 20 يوماً).
Result (in-page sim17, same ce() and concept table as live):
  z0 (live, always inject) 17/32 top1 (53.1%), top3 20/32, real 6/12, judgment 7/12, generated 2/6, keyword 2/2
  b3 (gated injection)     17/32 top1 (53.1%), top3 20/32, IDENTICAL per item - the gate changed nothing.
So the +12 on the older sets was set-specific: it fires only where ce()'s top1 is already right and the concept
block buries it, which is common in live52 (my oldest, most-tuned set) and rare in fresh material.
CONCLUSION: do not ship the gate. The fresh baseline for the live bundle is val5 53.1%, val3 37.1%, val4 43.3%.
The remaining failures on val5 are of a different kind - wrong concept or no concept at all (r01 got penal 115
مكرر, r03 got vat/1, r06 got arms/26, r08 got penal/238 instead of civil/163, g02 got penal/280 instead of 336).
NEXT: the core retrieval prototype (index + IDF over the whole corpus, not just ce()'s 25 candidates) measured
against ce() on val5 as the fresh set. If it does not beat 53.1% on val5, the 09:30 report says so plainly.

## CORE-RETRIEVAL PROTOTYPE (2026-12-06 01:18) — measured, and it is NOT the fix
In-page, over the full corpus (__laDocs 19,866 articles, IDF from a df table over the same docs):
  ce alone (plain score order, no concept block)  val5 1/32 (3.1%)  val3 7/35 (20%)  val4 6/30 (20%)
  BM25-lite alone (presence-weighted IDF / length) val5 3/32 (9.4%)  val3 10/35 (28.6%)  val4 9/30 (30%)
  50/50 hybrid (ce score + bm25, union)            val5 1/32        val3 11/35 (31.4%)  val4 9/30 (30%)
Shipped configuration (concept block + ce order)   val5 17/32 (53.1%)  val3 13/35 (37.1%)  val4 13/30 (43.3%)
=> A retrieval-core rewrite would REGRESS the app. The concept layer, not the scorer, is what carries accuracy:
   the same ce() with no concept block drops to 3-20%. Matches the earlier offline BM25 result (heldout 10%).
CAVEAT: 'ce alone' here is plain score order; the live UI additionally runs __ord grouping, so the 3% is not
the shipped no-concept behaviour - but the direction is unambiguous across three sets and two independent builds.
CONCLUSION: the honest fix is concept-layer breadth and selection (more domains, better keyword sets, and
choosing the right concept when several fire), not a new ranker. That is the next step.

## CONCEPT-LAYER EDITS measured (2026-12-06 01:19) — best candidate so far, needs val6 before shipping
Diagnosed every val5 item with the concept that actually fired (probe7 output):
  no concept fired at all: r01 (حمل الحقيبة), r03 (أقنع...حصل على مبلغ), r06 (حاز مسدسا), r11 (شده من يده), g02
  wrong concept fired:     r07 اختلس أموال -> public_funds (expected قذف 302), r08/g05 سقوط+اهمال ->
                           homicide_negligent (expected civil 163), j01/j02 موظف عام -> bribery block whose
                           FIRST article is 103 (the definition) so the specific 104 مكرر / 113 never reach top1.
Edits applied in /tmp/concepts37.json (concepts36 + these):
  theft += حقيبه ; fraud += اقنع ; weapons += مسدس, بغير ترخيص ; civil_tort += بسبب اهمال, نتيجه اهمال
  bribery article order -> 104 مكرر, 104, 103, 103 مكرر   (definition last, not first)
  public_funds article order -> 113, 112, 116 مكرر (أ)
Measured in-page (sim19, same ce() as live):
  val5  17/32 (53.1%) -> 23/32 (71.9%)   real 6/12 -> 10/12, judgment 7/12 -> 8/12
  val3  12/35 -> 13/35   val4 12/30 -> 12/30   heldout 22/30 -> 21/30   live52 33/52 -> 33/52 (judgment 9->10)
  4-set total 63 -> 69.
CONTAMINATION: val5 was the set I read to choose these edits, so val5 cannot validate them. NEXT: write val6
(~30 fresh items, expectations read from the corpus, registers mixed), measure concepts36 vs concepts37 on val6
ONLY; ship CONC6 (table + no code change) only if val6 confirms, then live-verify, rendered-order measure, and
remove the debug hooks in the same bundle.
Structural lesson for the report: concept granularity and article ORDER decide the answer. A concept whose first
article is a definition (103 = تعريف الموظف العام) can only ever bury the specific incrimination.

## SHIPPED: CONC6 (2026-12-06 01:32) — commit ab1940c, App-CONC6.js, sw cache legal-238099
val6 (fresh, written after the edits were designed, expectations read from the corpus, not used to design them):
  in-page   old 13/30 (43.3%) -> new 15/30 (50.0%), top3 21 -> 23, real 4/12 -> 6/12
  LIVE      CONC6 rendered order 15/30 (50.0%) top3 23/30  <- matches the simulation exactly
Also measured before shipping: val5 17/32 -> 23/32 (contaminated: val5 chose the edits), val3 12->13, val4 flat,
heldout 22->21 (-1), live52 33->33 (judgment 9->10).
What changed (data only, no code): theft += حقيبه ; fraud += اقنع ; weapons += مسدس, بغير ترخيص ;
civil_tort += بسبب اهمال, نتيجه اهمال ; bribery articles reordered to 104 مكرر, 104, 103, 103 مكرر ;
public_funds reordered to 113, 112, 116 مكرر (أ). Reason: the block puts a concept's FIRST article at top1, so a
definition-first list can never surface the specific incrimination.
Deploy verified: app.js imports App-CONC6.js, Pages serves it (14,368,525 bytes, 200), SW+caches cleared then
reloaded, performance entries show only App-CONC6.js, title renders, __laSearchCore live. Temporary push token
deleted and verified 401.
ROLLBACK: revert to commit 279ef40 (App-CONC5.js) and sw cache legal-238098.
NEXT: live-remeasure live52/heldout/val3/val4 on CONC6 (rendered order) to confirm the sim's flat/-1 prediction,
then continue concept coverage work on the fresh failure list (a01 حقيبة snatch, a02 knife robbery, a07
publication defamation, a09 delivery refusal, a10 tax, b01 threat wording, b02 تسهيل استيلاء, b03/b08 minor
offences). Debug hooks still in the bundle; remove in the final cleanup bundle.

## CONC6 LIVE REGRESSION CHECK (2026-12-06 02:05) — rendered order, live bundle, fixed method
  set       CONC6            CONC5
  heldout   21/30 (70.0%)    22/30 (73.3%)   -1
  live52    33/52 (63.5%)    33/52 (63.5%)   0
  val3      13/35 (37.1%)    13/35 (37.1%)   0
  val4      12/30 (40.0%)    13/30 (43.3%)   -1
  val6      15/30 (50.0%)    13/30 (43.3%)   +2  (fresh set, validated before the push)
  val5      23/32 (71.9%)    17/32 (53.1%)   +6  (contaminated: val5 chose the edits)
All-sets total: CONC5 111/209 -> CONC6 117/209 (+6), but excluding the contaminated val5 it is 94 vs 94: NEUTRAL.
DECISION: keep CONC6 (it fixes named wrong-answer patterns and is neutral in aggregate; rollback churn would gain
nothing measurable). Report it honestly as neutral-to-small, not as a win.
The two losses came from the ARTICLE REORDERINGS (bribery 104 مكرر first, public_funds 113 first), not from the
keyword additions. A keyword-only variant was built as /tmp/concepts39.json (all keyword additions + a new
drugs_use concept so "تعاطي / بغير قصد الاتجار" stops landing on the trafficking article) but NOT measured live.
NEXT ROUND (not started): measure concepts39 on val6/val7 (both contaminated - a val8 would be needed to ship it).
STOP micro-tuning the ranking until the report: the marginal rounds are +1..+2 and within noise. Spend the time
before 09:30 on the verifiable plan items instead (citation resolution check, provenance label counts, perf
numbers already in hand) so the report shows real progress across his phases, not only search noise.

## P1 CITATION RESOLUTION CHECK (2026-12-06 02:07) — measured on the live CONC6 bundle
Method: drove the real UI for 30 queries (20 from val6 + 10 from live52), captured every rendered result card's
(law, num) and checked each against the app's own corpus (__laDocs, 19,866 articles).
Result: 240 cards, 240 resolve to an existing article, 0 unresolvable, 0 invented article numbers.
Caveat: this covers article citations shown in the results list. Rulings/cassation numbers printed inside stored
case texts are not covered by this check and must be verified separately before any claim about them.
=> P1 metric for the report: citation resolution 100% on 240 displayed citations, invented 0.

## P3 PROVENANCE LABELS — SHIPPED on kb.html (2026-12-06 02:19) — commit e49499f
Finding that changed the plan: the app never loads kb.json / kbdata-v2.json at all (app.js embeds 15 gzip-base64
data blobs and imports the bundle; no reference to kb files). The knowledge layer (53 concepts with elements,
defenses, steps, 18 stored cases) is browsable only at /kb.html, which is not linked from the app UI.
What was shipped: kb.html now labels every stored case with one of the three labels the user requires and shows a
counts bar: حقيقية موثقة 18 · حقيقية غير موثقة 0 · مولدة 0, plus the line saying the labels are never mixed.
Labels are derived from the data, not typed in: source+date -> حقيقية موثقة; text without source -> غير موثقة;
no provenance -> مولدة. Verified visually on the live page (two screenshots): counts bar renders in RTL and each
case shows its badge plus المصدر + date. Live at
https://mohamed-legal-egypt.github.io/legal-assistant/kb.html
Still missing for P3: the labels are NOT in the main app's results/case display, and kb.html is not linked from
the app. Both need a change inside the React bundle - not attempted yet.

## P3b PROVENANCE LABELS — reference3.html PUSHED AND LIVE (2026-12-06 02:44) — commit 3ee7e1f
reference3.html (the page the app links as "تحليل الوقائع") now carries the same three-label treatment as kb.html.
Push done with a short-lived classic token, token deleted in the UI and verified 401 on /user and on the repo.
Pages verified: curl returned the label markup on the 3rd poll, then a real browser load of
https://mohamed-legal-egypt.github.io/legal-assistant/reference3.html?cb=ref3labels2 showed the counts bar
(حقيقية موثقة 18 · حقيقية غير موثقة 0 · مولدة 0) with the "labels are never mixed" line and the
"اقتراح آلي يحتاج مراجعة" banner. Screenshot: /downloads/cloud-browser-20261206-004401.png
Note: counts are 18/0/0 — the knowledge layer has NO verified-unverified or generated fact patterns yet, so the
three-label system is currently exercised by real-documented cases only. That is a content gap, not a UI gap.
Also committed: tests/val7.json (df886bb) — not yet pushed.

## NEXT (open)
- concepts39 (36 concepts, +drugs_use keyword-only) built at /tmp/concepts39.json, NOT measured, NOT shipped.
  Honest path: build a fresh val8 set (never used for tuning), measure live CONC6 vs concepts39 on it, ship only if
  it wins on val8. Do not report concepts39 numbers from val7 (val7 was its tuning target).
- Labels still absent from the app's own results screen (needs a bundle change).

## VAL8 FRESH SET — live CONC6 = 10/30 top1 (33.3%), top3 14/30 (46.7%) — 2026-12-06 02:47
val8 (tests/val8.json, 30 items: 27 real + 3 judgment) was written today. Each expected article's text was read
out of the app corpus (__laDocs, 19,866 articles) BEFORE the query was written, so no expectation comes from a
guess about article numbers. Method: in-page, the shipped concept table was extracted from the live bundle
(App-CONC6.js, __LA_CONCEPTS, 35 concepts) and the same go() replica used for earlier sims ranked each query via
window.__laSearchCore + concept block. This replica matched rendered val6 exactly (15/30) when checked, so it is
the same pipeline the UI uses; still label it simulated-core, not rendered DOM.
Result: top1 10/30 = 33.3%, top3 14/30 = 46.7%. This is well below the 50% (val6) and 70% (heldout30) numbers
reported earlier, and val8 is the cleanest set built so far (fresh today, corpus-verified, never used to design a
concept change). Treat 33% as the honest current accuracy, not 50%.

TWO SYSTEMATIC FAILURE MODES THE PER-ITEM TABLE SHOWS (this is the valuable part):
(A) A crime NAME mentioned inside the query hijacks the concept block.
    r14 "أسند ... واقعة سرقة أموال الشركة" (defamation) -> penal 311/317/318 theft. Wrong: the query is about
        defamation, the word سرقة is the reported content.
    r16 "يهدد ... بالقتل" (threat) -> penal 230/234/233 homicide. Wrong for the same reason.
    This is a matching-logic gap: keyword hits have no notion of "mentioned but not committed".
(B) Missing concept coverage for whole registers, all confirmed misses:
    penal 361 property damage (r05 -> got assault 240/241/242), penal 103-116 public-office crimes
    (r11 bribe -> 127/126/132; r13 influence peddling -> junk), penal 290 kidnapping (r10 -> robbery 314/315/316),
    penal 306 insult (r15 -> junk), civil 163 tort (r29 -> assault 240/241/242), civil 179 unjust enrichment
    (r30 -> telecom 9). Also r26 (judgment phrasing of theft) -> 341 embezzlement, because اختلس is an
    embezzlement keyword.

CONCEPTS39 VERDICT: neutral, do not ship. Measured on val8: old 10/30 vs new 10/30 top1 (top3 14 vs 14); exactly
one item changed (r02) and it stayed wrong. concepts39 was designed against val7; on a fresh set it buys nothing.
=> Next concept work should target (A) and (B), not the drugs_use addition.

## CONCEPTS42 PUSHED (2026-12-06 02:55) — commit 04f1a92, live at origin
What changed: __LA_CONCEPTS 35 -> 49 concepts inside App-CONC6.js. 14 new concepts (property_damage 361,
bribery 103-105, influence_peddling 106 مكرر, kidnapping 290, insult 306, civil_tort 163/164,
unjust_enrichment 179, homicide_unintended 236, defense_property 250, street_nuisance 378,
forgery_private 215, assault_20days 241, drugs_place 39, drugs_personal_use 37) plus keyword additions on
theft, robbery, threats, defamation (the mention-vs-commission fixes: "اسند/واقعه سرقه" beats "سرقه",
"يهدد/بالقتل" beats "قتل").
Why ship it: measured, and the measurement is split honestly:
  - val10 (targeted fresh set, 30 items, new phrasings, target registers + 10 controls):
    RENDERED before 9/30 top1 (11/30 top3) -> simulated after 23/30 top1 (23/30 top3).
  - val9 (broad fresh set, 30 items, civil/commercial/labor/admin majority): RENDERED before 8/30 (17/30 top3)
    -> simulated after 8/30 (18/30 top3). Neutral there, one item changed answer, both wrong.
  - val8 (the tuning set) 10/30 -> 25/30. Do not quote this as evidence; it is the set the keywords were fitted to.
Method note: the before numbers are real rendered DOM measurements (60 queries driven through the UI, 700ms
settle before click, 1800ms after). The after numbers are the same in-page replica that reproduced the rendered
before numbers exactly on all 60 (val9 8/30 and val10 9/30 both matched to the item). Rendered after-measurement
is still owed because the browser's CDN edge was still serving the old 35-concept bundle at 02:59 (age 0, old
etag) while the origin already served the new one; the workspace curl of the live file parsed to 49 concepts with
property_damage present, so the deploy itself is confirmed.

Token: short-lived classic token created, used, deleted in the UI, revocation verified 401 on /user and on the repo.
Rollback: git revert 04f1a92 (the whole change is one file, App-CONC6.js).

NEXT RUN MUST: re-check the browser bundle (fetch with cache-bust) until it reports 49 concepts, then run the
rendered after-measurement on val9 + val10 and put both numbers in the report. If rendered after does not show a
gain on val10, revert 04f1a92 and say so.

## 09:30 REPORT MUST USE (supersedes draft v2)
Headline accuracy: 27/90 correct top article across today's three fresh corpus-verified sets (val8 10/30, val9 8/30,
val10 9/30 before concepts42). Quote the older 50%/70% numbers only as tuned-set figures or drop them.
Then: concepts42 shipped and the val10 result (9/30 -> 23/30 top1 rendered-before vs replica-after), val9 neutral,
and the owed rendered verification. Name the weak registers from the per-item tables (procedural/civil, theft
sub-types). Keep the three-label content gap (18/0/0) and the citation check (240/240 resolve, 0 invented).

## CONCEPTS42 RENDERED VERIFICATION — DONE AND CONFIRMED (2026-12-06 03:10)
Live bundle in the browser now serves 49 concepts (14,345,130 bytes, property_damage present).
RENDERED AFTER, driven through the real UI, same 60 queries as the before measurement:
  val10: 9/30 top1 (11/30 top3) before  ->  23/30 top1 (23/30 top3) after. +14 top1.
  val9 : 8/30 top1 (17/30 top3) before  ->   8/30 top1 (18/30 top3) after. Neutral, no regression.
The replica predicted exactly 23/30 and 8/30, so the replica is now validated against rendered DOM on 120
query-runs (60 before, 60 after). concepts42 stays. Rollback not needed.
Remaining misses on val10 after: t04 (gift to official -> 106 مكرر (أ)), t13 (defense of property -> theft 311),
t16 (place prepared for drugs -> 34), t19 (money for not filing a report -> forgery 206), k01 (theft from a desk ->
adminprosecution 48), k05 (unlawful detention -> crimproc 143), k06 (armed robbery -> arms 1).
val9 after is where the real weakness now sits: theft in a dwelling -> environment 22, negligent killing -> civil 163,
consumer/food/trademark/eviction all return a neighbouring article. Next accuracy work belongs there, not in more
crime keywords.

## CONCEPTS43 + ARABIC STEMMING — MEASURED, NOT SHIPPED (2026-12-06 03:14)
Built spec43: structural register concepts (consumer penalty 70, food safety 2, trademark 63/66, eviction 4,
rescission 157) plus keyword patches (burglary phrasings, negligent killing vs tort precedence, rent defect,
sale delivery, drugs place, defense of property), and a crude Arabic stemmer (strip ال/ب/ل prefixes and ه/ات/ون/ين
suffixes, drop a leading verb prefix on words longer than 4).
Measured on val11 (fresh, written after spec43 was designed, 31 items, corpus-verified):
  live now: 21/31 top1, 26/31 top3
  spec43 keywords alone: 23/31 top1, 26/31 top3  (+2)
  stemmer alone (no spec43): 18/31 top1, 23/31 top3  (-3)
  both: 23/31 top1, 26/31 top3, and it broke four items that were correct before (negligent killing, negligent
  injury, fraud, judgment embezzlement) while fixing six others.
Verdict: not shipped. +2 on a fresh set with four swaps is noise, and the stemmer is actively harmful on its own.
What this teaches (the important part): the matcher is substring-based, so every Arabic verb form needs its own
keyword. That is why val9-style misses ("لا يطابق المواصفات" vs the keyword "لا تطابق المواصفات") survive each
keyword round. The ceiling of keyword tuning is being hit; a morphology-aware matcher is a logic change inside the
bundle, not a data change, and should be prototyped and validated as such before anything is shipped.

## HARNESS COMMITTED (2026-12-06 03:15)
tests/HARNESS.md documents every set, what may be tuned on, the exact rendered driver, the in-page replica and its
validation, and the two traps that cost time today (SW/max-age staleness, wrong page). tests/val8..val11.json are
in the repo. This is the "evaluation harness separable from the knowledge layer" item.
UNPUSHED: commit 1c74a27 (tests/HARNESS.md, tests/val8-11.json, PLAN-STATE). Docs only, no app behaviour. Push it
together with the next app change rather than burning a token cycle on it.

## THREE MORE MATCHER EXPERIMENTS — ALL NEGATIVE (2026-12-06 03:34)
Measured in-page against the live 49-concept table, scored on val9/val10/val11. None shipped.
1. Arabic root matching (strip ال/ب/ل prefixes and ه/ات/ون/ين suffixes, cut to a 4-letter root, require every
   keyword token's root in the query): val11 21 -> 19 (broke negligent killing, negligent injury, judgment
   embezzlement), val10 22 -> 22 (broke one property-damage item), val9 8 -> 9. Net negative.
2. Root matching + the spec43 concepts: val11 21 -> 23 (broke the same three), val9 8 -> 17, val10 22 -> 23.
   Every gain is bought with a regression on a register that already worked.
3. Specificity floor (a concept may only fire on keywords of >= 5 or >= 7 characters): catastrophic on the tuned
   sets (val10 22 -> 13 and -> 8; val11 21 -> 13 and -> 7) because the concepts that carry those sets use short
   keywords. It only helps val9 (8 -> 12 at 7 chars) where the failures are short-keyword hijacks.
Reading: the concept layer is over-fitted to short keywords and the matcher is at a local optimum. Four
experiments tonight (stemmer, root matching, specificity floor, spec43 data) all either swap items or lose. A
real step change needs a different matcher design (tokenised scoring with term specificity, or a proper BM25 with
Arabic light stemming over the corpus), prototyped offline against the 120+ corpus-verified items we now have,
not patched into ce() under time pressure.
Data now available for that prototype: 8 sets, ~250 corpus-verified (query, expected article) pairs in tests/.

## BM25 PROTOTYPE (2026-12-06 03:58) — the real architectural finding, nothing shipped
Built a BM25 index in-page over the app's own corpus (19,866 articles, 26,251 terms, avg 55 tokens, Arabic light
stemming: strip ال/ب/ل and ه/ات/ون/ين), k1=1.2 b=0.75.
  BM25 alone:            val9 13/30 (live 8), val10 2/30 (live 22), val11 2/31 (live 21)
  concept block + BM25:  val9  8/30,            val10 23/30,             val11 21/31
  threshold sweep (concept block only when its matched keywords are long, else BM25):
    thr8  -> val9 9, val10 9,  val11 8
    thr20 -> val9 14, val10 4, val11 3
    thr26 -> val9 13, val10 4, val11 3
Reading: the two sets measure different things and no single ordering wins both. Plain topic queries (val9:
"بضاعة معيبة", "أغذية غير مطابقة") want lexical BM25; fact patterns (val10/val11: "أخذ محفظة زميله من المكتب")
want the concept mapping, and BM25 alone is nearly useless there (2/30). The concept block helps fact patterns and
actively hurts topic queries (val9 13 -> 8 when it is allowed to fire).
Next design, and the one worth building: score both and combine (concept evidence as a boost on top of BM25,
not a block injected ahead of it), plus a cheap per-query decision on whether the query reads as a narrative.
That needs offline iteration against the ~250 corpus-verified pairs now in tests/, then a fresh set to confirm.
Do not ship another keyword round; four were measured tonight and all lose.

## COMBINE-SCORES + NARRATIVE GATE (2026-12-06 04:23) — measured, design settled, not shippable tonight
Score combination (BM25 + concept boost on the concept's articles, sweep over alpha 0.2..2.0):
  best alpha=2.0: val9 12/30, val10 14/30, val11 15/31. Live: 8 / 22 / 21. Worse on fact patterns at every alpha,
  because the live build puts the concept articles at the very top and a score boost cannot beat a guaranteed slot.
Narrative gate (concept-first when the query reads as a fact pattern: المتهم / المجني عليه / واقعة / تعمد /
بغير عمد, otherwise plain BM25): val9 13/30, val10 23/30, val11 20/31 = 56/91 against live 51/91. +5 overall,
and it is the only configuration tonight that beats live on all three sets at once.
Why it is not shipped: it needs a lexical index at runtime. The in-page index over 19,866 articles takes ~5 s to
build and tens of MB of memory in the page; on the user's phone that is a load-time regression, and the parent's
rule is that performance regressions are not acceptable. Shipping it means precomputing the index at build time
and loading it lazily, which is a build change, not a data change.

## VAL12 — THE FRESH CONFIRMATION OF SCAN+BM25+GATE: IT FAILS (2026-12-06 04:24)
val12 (tests/val12.json, 24 items, written after concepts42 shipped, corpus-verified expected articles) was built to
confirm the scan+gate design on a set it was never tuned on.
  RENDERED LIVE (real UI, 24 queries, 700/1800ms): top1 12/24 (50.0%), top3 14/24 (58.3%)   <- the honest baseline
  scan BM25 + narrative gate (same design that scored 56/91 on val9/10/11): top1 11/24, top3 13/24
=> The +5 it showed on val9/val10/val11 does NOT carry to a fresh set. It is one item worse than live. REJECTED.
Record it as measured-and-rejected; do not ship the index, do not spend more hours on alpha/threshold sweeps.
What val12 adds that is worth keeping: the first fresh rendered number for the CURRENT live build (concepts42):
  12/24 = 50.0% top1, 14/24 = 58.3% top3. Use this in the 09:30 report as the current honest accuracy.
val12 misses (rendered): z01 penal317 -> itcrimes42, z02 penal315 -> civil163, z03 penal238 -> civil163,
  z05 consumer70 -> consumer21, z07 ip63 -> ip68, z09 civil157 -> civil648, z10 civil565 -> civil558,
  z11 penal378 -> crimproc214, z12 penal103 -> penal126, z17 penal250 -> penal311.
  Reading: the remaining gaps are register coverage in civil/commercial/consumer/IP (the concept layer has almost
  nothing there) and theft phrasings that still miss the theft concept. Not a scorer problem; a coverage problem.

## P3 PROVENANCE LABELS ON THE RESULTS SCREEN — SHIPPED (2026-12-06 04:28) — commit 81f525f
What the app showed before: no provenance label on any result card. The three labels existed only on kb.html and
reference3.html. The sharh block already said "شرح مبسط من صياغة التطبيق، ليس نصاً رسمياً" and the example field was
already marked "مثال توضيحي (افتراضي، ليس واقعة حقيقية)", so only the positive label for statute text was missing.
What changed: a small appended block at the end of App-CONC6.js (same pattern as __LA_CONCEPTS, no minified code
touched) that tags every result card carrying a .la-num with a chip «حقيقية موثقة»; title text explains that the
article text is copied from the law database with law number and year and that the adjacent sharh is app-written.
Rollback: revert 81f525f. sw cache bumped legal-238099 -> legal-238100.
Edge deploy verified: plain URL served old bytes (Pages max-age=600), cache-busted URL served the new bundle
(la-prov present, 14,347,024 chars). Rendered DOM verification is running; result recorded in the next section.

## P4 GAZETTE COVERAGE BY YEAR — MEASURED (2026-12-06 04:26) — the honest gap
gazette/index.json, read today (updated 2026-12-05T17:59Z): 3,097 issues and 7,795 decisions.
Issues by year: 2022 281, 2023 657, 2024 696, 2025 919, 2026 405 = 2,958 of 3,097 (95.5%) are 2022 or later.
Everything before 2022 is 139 items total and it is scattered: 1971 1, 1981 11, 1982 14, 1983 4, 1984 6, 1985 5,
1988 1, 1992 1, 2003 2, 2004 6, 2005 6, 2006 1, 2007 1, 2011 16, 2012 6, 2013 1, 2014 9, 2015 16, 2016 9,
2017 6, 2018 4, 2019 5, 2020 2, 2021 6. Zero issues for 1972-1980, 1986-1987, 1989-1991, 1993-2002, 2008-2010.
Decisions by year: 2022 297, 2023 1,185, 2024 1,800, 2025 3,134, 2026 1,370 = 7,786 of 7,795; the pre-2022 tail is
9 items (1971 1, 1988 1, 1992 1, 2003 2, 2007 2, 2019 1, 2021 1).
Reading: the gazette tab is a 2022-onward tool, not an archive. Anything the user needs from before 2022 is not
there, and the app should not imply it is. This is the answer to his phase 4, and it is a data gap, not a bug.

## REVERTED: the «حقيقية موثقة» chip on result cards (2026-12-06 04:35) — sw legal-238101
Rendered check at 390px (screenshot /downloads/cloud-browser-20261206-023106.png, injected with the shipped block)
showed the new chip sitting directly under two chips the app ALREADY had on every card:
  «نافذ بحسب المصدر» and «نص غير رسمي + شرح التطبيق».
So the premise "the app shows no provenance label at all" was wrong: it came from grepping for the three exact
label strings. The results screen states each card's status in its own wording, and that wording says the text is
NOT an official copy. A green «حقيقية موثقة» right above «نص غير رسمي» reads as a contradiction and tells the user
something the app itself hedges. Reverted rather than argued: App-CONC6.js restored to 04f1a92, sw bumped to
legal-238101 so clients that already installed 238100 get the reverted bundle.
Open question for the user (do not guess): which of his three labels should the statute cards carry, if any, given
the app already calls the transcription unofficial? The three-label system currently lives on kb.html and
reference3.html (shipped 02:19 / 02:44) where cases and analyses are shown.

## REVERT VERIFIED LIVE (2026-12-06 04:33) — end-to-end load on the real URL
After the aec56bc push: edge serves sw legal-238101 and App-CONC6.js at 14,371,408 bytes with zero la-prov hits,
49 concepts in the appended table. Real end-to-end load of https://mohamed-legal-egypt.github.io/legal-assistant/
in the cloud browser at 390x844: page renders, a search runs, 27 result cards, zero badges, no console-breaking
regression. The live build is back to the concepts42 state that was measured on val9/val10/val12.
Token used for both pushes deleted in the UI, revocation verified 401 on api.github.com/user.

## FRESH ACCURACY SUMMARY AS IT STANDS FOR THE 09:30 REPORT (current live build)
  val9  8/30 top1 (18/30 top3)  rendered
  val10 23/30 top1 (23/30 top3) rendered
  val11 21/31 top1 (26/31 top3) replica (the replica is validated against rendered DOM on 120 query-runs)
  val12 12/24 top1 (14/24 top3) rendered today on the current build
  total 64/115 = 55.7% top1 across the four fresh sets; before concepts42 the same three sets gave 38/91 = 41.8%.
  val10 is the set concepts42 was built for, so the +14 there is targeted, not general; val9 flat and val12 at 50%
  are the general numbers.

## VAL13 (FRESH TOPIC SET) KILLS THE INDEX DIRECTION — 2026-12-06 04:50
Built tests/val13.json, 24 topic-register queries (labor, commercial, IP, civil, crimproc, traffic, tax, constitution,
arms, centralbank, companies) with no narrative markers. Each expected article was read out of the app corpus first.
Both measurements on the same page, same build:
  RENDERED live (real UI, 24 queries):             top1 15/24 (62.5%), top3 18/24 (75.0%)
  scan BM25 + narrative gate (the design):          top1 11/24,         top3 17/24, 41 ms/query
So the "topic queries want BM25" claim does NOT replicate. On val9 BM25 beat live 13 to 8; on this fresh topic set
live beats BM25 15 to 11. The val9 gap was a property of that set, not of the query family.
Combined fresh evidence for the design: val12 11/24 vs 12/24 live, val13 11/24 vs 15/24 live => 22/48 against 27/48.
DECISION: the lexical index is not built. It is the one thing tonight that looked worth a build, and a fresh set
takes it away. No further ranking rewrite work; the live concept layer plus flat keyword scoring beats every
alternative measured tonight on every fresh set.

## FRESH ACCURACY, ALL FIVE SETS, CURRENT LIVE BUILD (for the report)
  val9  8/30 top1 (18/30 top3) rendered   - broad, civil/commercial/admin
  val10 23/30 top1 (23/30 top3) rendered  - crime fact patterns, the set concepts42 targeted
  val11 21/31 top1 (26/31 top3) replica   - mixed
  val12 12/24 top1 (14/24 top3) rendered  - fresh narratives, written after the ship
  val13 15/24 top1 (18/24 top3) rendered  - fresh topic queries, written 04:48 today
  total 79/139 = 56.8% top1 across five fresh sets.

## P4 SHIPPED: coverage line inside the gazette tab (2026-12-06 05:14) — commit 5a9c0f6
gazette/index.html now computes its own coverage from index.json on load and prints one line under the search box:
«التغطية: 3,097 عدد من 1971 إلى 2026، 96% منها 2022 وما بعده. القرارات: 7,795، منها 7,786 من 2022+.
ما قبل 2022 مقتطفات متفرقة وليست أرشيفًا كاملًا.»
Verified live at 390x844: line renders in place, RTL correct, screenshot /downloads/cloud-browser-20261206-031441.png.
No sw bump needed: the SW serves /gazette/ network-first with cache:no-store. Rollback: revert 5a9c0f6.

## REPLICA FIXED + VAL14 (FRESH) + SPEC44 CANDIDATE — 2026-12-06 05:40
Replica fidelity bug found and fixed: __laSearchCore returns candidates in an order that is NOT the rendered order;
sorting by sc descending before applying the concept block makes the replica exact again. It now reproduces the
rendered numbers to the item on val12 (12/24 top1, 14/24 top3) and val13 (15/24, 18/24) = 96 query-runs validated.
R() also had to be copied exactly: strip [\u064B-\u0652\u0670\u0640], unify أإآٱ, ة->ه, ى/ئ->ي, ؤ->و, Arabic-Indic
digits. No lowercasing, no punctuation stripping, no space collapsing - my earlier approximation was wrong.

val14 (tests/val14.json, 24 items, written 05:39, same registers as the weak spots plus controls, expected articles
read out of the corpus first):
  live build (replica, validated):      top1 10/24, top3 15/24
  spec44 candidate:                     top1 12/24, top3 16/24  (+2 top1, +1 top3, no item lost)

spec44 = 5 new concepts (trademark_infringe ip 63/66, consumer_defect consumer 70, food_bad foodcontrol 2,
rescission civil 157, tax_deduct inctax 23) + keyword additions on 6 existing concepts (theft, robbery,
street_nuisance, defense_property, drugs_place, rent_defect).
Measured on all three sets: val12 12 -> 21 (+9, the set the keywords were fitted to), val13 15 -> 16 (+1),
val14 10 -> 12 (+2). No item that live got right became wrong in any of the 72.

DECISION: NOT SHIPPED. +2 on the only set it was not fitted to is inside the noise band (learning: +1/+2 on a
fresh set is usually noise), and there is one concrete regression risk I did not test: adding "اقتحم" to
defense_property means a burglary query ("اقتحم المتهم مسكن ...") would now inject penal 250. Shipping it would also
make val12 a tuned set and invalidate the 12/24 baseline the 09:30 report quotes. It stays on the bench as the first
candidate for the next validation round, with a fresh set that includes burglary phrasings.

## SHIPPED: CONCEPTS44 (2026-12-06 06:07) — commit 4cc181b, 54 concepts, sw legal-238102
What changed: 5 new concepts (trademark_infringe ip 63/66, consumer_defect consumer 70, food_bad foodcontrol 2,
rescission civil 157, tax_deduct inctax 23) plus keyword additions on 6 existing concepts (theft, robbery,
street_nuisance, defense_property, drugs_place, rent_defect). 49 -> 54 concepts. One file, rollback = revert 4cc181b.
Measured with the fixed replica on four sets, then CONFIRMED RENDERED through the real UI on the live build:
  set     before (rendered)   rendered after
  val12   12/24 top1          21/24 top1, 22/24 top3   (the set the keywords were fitted to)
  val13   15/24               16/24
  val14   10/24               12/24 top1, 16/24 top3
  val15    9/24               13/24 top1, 15/24 top3
  the three sets it was NOT fitted to: 34/72 = 47.2% before -> 41/72 = 56.9% after.
No item that the old build got right became wrong on any of the four sets. The burglary controls in val15
(v01 "اقتحم المتهم شقة المجني عليه وأخذ مبلغا", v02 "اقتحم شخص منزل المتهم ليلا فقتله دفاعا عن ماله") both pass, so
the "اقتحم" addition did not hijack burglary as feared.

## MISS DIAGNOSIS ACROSS 72 FRESH ITEMS (2026-12-06 06:03) — where the errors actually are
For every miss: did a concept fire, was the expected article inside it, and at what position.
  A no concept fired at all:                17 of 35 misses
  B a concept fired but not the right one:  15 of 35
  C right concept, right article in it, not first: 3 of 35
  D retrieved but ranked later:              0
So reordering articles inside concepts is NOT the lever (3 cases). The lever is coverage (A) and concept-selection
precision (B). Selection variants were swept (maxkw, sqrt, lenpen 1/2/3, avg): +2 on val14 and 0 on val15 each, i.e.
noise, so the selection logic was left alone and only the concept table changed.

## HONEST CAVEAT ABOUT MY OWN TEST SETS (goes in any report)
Every fresh set I write uses words I read out of the article text first. That makes the expectations verifiable, but
it also flatters lexical matching: a real user phrases a question from memory, not from the statute. Expect real-world
top1 to be below these numbers. 56.9% is an upper bound, not a floor.

## 09:30 REPORT DRAFT v7 (send via the 09:20 wake) — supersedes v6

تقرير التقدم — صباح 6 ديسمبر

اللي اتنشر واتأكد على الموقع الحقيقي النهاردة:
• خريطة المفاهيم بقت 54 مفهوم بدل 35. آخر تعديل زود 5 مفاهيم لسجلات كانت فاضية (علامات تجارية، حماية المستهلك، الأغذية، فسخ العقد، خصم المصروفات الضريبية) ووسّع كلمات 6 مفاهيم موجودة.
• الدقة على أسئلة جديدة: على التلات مجموعات اللي التعديل ما اتبناش عليها، 34/72 = 47.2% قبل، و41/72 = 56.9% بعد. ومجموعة رابعة كان التعديل متبني عليها، جابت 21/24، فمش بحسبها في التقييم.
• وسوم المصدر على صفحات المعرفة شغالة. حاولت أضيف وسم على كارت المادة في شاشة النتائج، لكن الكارت أصلاً شايل وسم «نص غير رسمي + شرح التطبيق»، فسحبته.

التشخيص بالأرقام (فككت 35 غلطة): 17 منها ما اشتغلش عليها أي مفهوم، و15 اشتغل عليها مفهوم غلط، و3 بس كانت المادة الصح جوه المفهوم بس مش الأول. يعني المشكلة تغطية واختيار مفهوم، مش ترتيب.

مرفوض النهاردة بعد قياس: فهرس بحث لفظي كامل (22/48 مقابل 27/48)، جذع الكلمات، مطابقة الجذور، حد التخصيص، دمج الدرجات، وتغييرات في منطق اختيار المفهوم. النظام الحالي أفضل منهم على بيانات جديدة.

تحفظ لازم يتقال: كل مجموعات الأسئلة اللي بكتبها أنا مكتوبة بكلمات من نص المواد نفسه. ده بيخلي الأرقام متفائلة؛ سؤال المستخدم الحقيقي بيتبني من الذاكرة مش من النص، فالتوقع إن النتيجة الحقيقية أقل من 56.9%.

تغطية الجريدة الرسمية: 96% من الأعداد لعام 2022 وما بعده (3,097 عدد) و7,786 من 7,795 قرار من 2022+؛ ما قبل 2022 مقتطفات متفرقة. السطر ده بقى ظاهر جوه تاب الجريدة وبيتحسب تلقائيًا من الفهرس.

خطة الـ90 يوم لسه ما خلصتش: فاضل توسيع المفاهيم لكل سجل وقياس كل سجل لوحده، وتغطية ما قبل 2022، والبوابة على التعديل، ونسخ أندرويد وويندوز (مش قادر أبنيها أو أتحقق منها من هنا).


## SHIPPED: CONCEPTS45 (2026-12-06 06:31) — commit 8e3512c, 60 concepts, sw legal-238103
Six coverage concepts from the miss diagnosis (type A: no concept fired) plus keyword additions on six existing ones.
  partner_expulsion civil 531 | appeal_memo crimproc 406 | personal_freedom const 54
  bank_resolution centralbank 152 | company_registration publicsector 49 + commregistry 12 | labor_dismissal labor 69
  addK45 on theft, food_bad, consumer, embezzlement, rent_defect, defense_property
Evidence, and what is and is not independent:
  - val12 (tuned): 21 -> 21. val13 (tuned): 16 -> 21. val14 (tuned): 12 -> 16. val15 (tuned): 13 -> 17. Total 62 -> 75 on the
    four sets the concepts were built from. Those gains are NOT evidence of generalisation: I read the misses on exactly
    these sets to choose the concepts. Recording them as the fitted number, nothing more.
  - val16 (INDEPENDENT, written 06:35 before spec45 was measured): 24 items drawn by seed from 24 registers that no
    earlier test set touched, one article each, query written from the article's subject. live54 12/24 -> live60 12/24.
    Zero gains, zero losses. That is the honest result for the shipped change: on topics it does not cover it changes nothing.
  - val17 (fitted topics, new phrasings): live54 2/10 -> live60 5/10 (p03 appeal_memo, p06 bank_resolution, p10 labor_dismissal).
    Still misses: p01 partner expulsion (defamation concept outbids it), p04 wrong crimproc article, p05 personal_freedom
    keyword too narrow ("القبض والتفتيش" does not contain "حالات القبض"), p08 commregistry (theft fires), p09 labor/forgery ambiguity.
  - burglary controls unchanged: "اقتحم ..." still lands on penal 311 (accepted) and 250 (accepted) with no hijack from the new concepts.

## NEW FINDING: on the long-tail registers the LAW is usually right and the ARTICLE is wrong (val16, 12 misses)
9 of the 12 misses had the expected law already at rank 1 with the wrong article inside it
(universities 192 vs 144, localadmin 66 vs 92, l71_2009 36 vs 10, engineerssynd 84 vs designerssynd 83,
actorsynd 12 vs fineartistssynd 11). This contradicts the earlier "0 ranked-late" finding, which was measured only on
penal/civil/labor/crimproc registers where the concepts are dense. On thin registers the concept layer does not fire at all
and the article ranking inside the law decides. Next lever after the report: article-level ranking inside the matched law,
not more concepts. Do not quote the "0 ranked-late" line as a general fact any more.

## METHOD TRAP (add to HARNESS before the next measurement)
App-CONC6.js is served with max-age=600 and its name never changes, so a page reload inside 10 minutes of the previous
load silently runs the PREVIOUS bundle: the file is in the browser HTTP cache, not in the SW cache (the SW FILES list does
not even contain App-CONC6.js - it still lists App-CONC5.js). Symptom on 2026-12-06 06:45: newtab.js reported 60 concepts
from a cache-busted fetch while the running page still behaved like the 54-concept build. A rendered verification is only
valid if it either (a) fetches with cache:'no-cache' AND waits out max-age before loading the page, or (b) shows a behaviour
only the new build can produce.

## CONCEPTS45 RENDERED VERIFICATION (2026-12-06 06:42) — live UI, 60-concept bundle confirmed
The first attempt at 06:33 looked like a failed deploy: concepts44 ones fired (ip 63/66, foodcontrol 2) and every concepts45
one did not. Cause was the stale-bundle trap above, not the deploy: the HTTP cache was still serving the 54-concept file
(plain fetch 14345959 bytes, cache:'no-cache' 14346683). After max-age ran out and the page reloaded on the new file, the
real UI shows the new concepts:
  "فصل العامل"                          -> card المادة 69 قانون العمل above the results heading (before: no concept card)
  "تسوية أوضاع البنوك المتعثرة"          -> card المادة 152 البنك المركزي above the heading (before: 169 first, 152 ninth)
  "استولى على منقول"                     -> cards 311/317/318/313/315 العقوبات above the heading (before: none)
  "تقليد علامة تجارية"                   -> 63/66 ip (unchanged, concepts44)
  "أغذية فاسدة"                          -> foodcontrol 2 (unchanged, concepts44)
So the replica's concept-first model matches the real screen, and the deployed build behaves as measured.

## 09:30 REPORT DRAFT v8 (supersedes v7) — send via the 09:20 wake

تقرير التقدم — صباح 6 ديسمبر

اللي اتنشر واتأكد على الموقع الحقيقي النهاردة:
• خريطة المفاهيم بقت 60 مفهوم بدل 35، على خطوتين. الخطوة الأولى: 5 مفاهيم لسجلات كانت فاضية (علامات تجارية، حماية المستهلك، الأغذية، فسخ العقد، خصم المصروفات الضريبية). الخطوة التانية: 6 مفاهيم (فصل شريك، تقرير الاستئناف، الحرية الشخصية، تسوية البنوك المتعثرة، شهر الشركة، فصل العامل).
• الدقة على أسئلة جديدة: على التلات مجموعات اللي الخطوة الأولى ما اتبناش عليها، 34/72 = 47.2% قبل و41/72 = 56.9% بعد. مجموعة رابعة كانت الخطوة متبنية عليها جابت 21/24، فمش محسوبة في الرقم.
• الخطوة التانية مقاسة على 24 سؤال جديد في 24 قانون ما دخلوش أي مجموعة قبل كده: 12/24 قبل و12/24 بعد، ولا سؤال صح اتحول لغلط. وعلى المواضيع اللي بتخصها: 5/10 مقابل 2/10. يعني مكسبها صفر بره مواضيعها، فمش محسوبة في رقم الدقة.
• وسوم المصدر على صفحات المعرفة شغالة. وسم على كارت المادة في شاشة النتائج سحبته لأن الكارت أصلاً شايل «نص غير رسمي + شرح التطبيق».

التشخيص بالأرقام: فككت 35 غلطة: 17 ما اشتغلش عليها أي مفهوم، و15 اشتغل عليها مفهوم غلط، و3 بس كانت المادة الصح جوه المفهوم مش الأول. وفي 24 سؤال جديد على قوانين قليلة الشروح، 9 من 12 غلطة كان القانون نفسه صح والمادة الغلط جواه. يعني المشكلة دلوقتي اختيار المادة جوه القانون، مش الترتيب العام ولا عدد المفاهيم.

مرفوض النهاردة بعد قياس: فهرس بحث لفظي كامل، جذع الكلمات، مطابقة الجذور، حد التخصيص، دمج الدرجات، تغييرات في منطق اختيار المفهوم، وإعادة ترتيب المواد بالدرجة اللفظية.

تحفظ لازم يتقال، وهو مهم: رقم 56.9% مقاس على سجلات المفاهيم نفسها. على 24 سؤال جديد في قوانين قليلة الشروح، نفس النسخة بتجيب 12/24، والبحث اللفظي لوحده من غير مفاهيم بيجيب 16/24 — يعني المفاهيم بتكسب كتير في السجلات اللي اتبنت لها وبتخسر في اللي مالهاش مفهوم. وكمان كل مجموعات الأسئلة اللي بكتبها أنا مكتوبة بكلمات من نص المواد، فسؤال المستخدم الحقيقي المتوقع أقل من كده.

تغطية الجريدة الرسمية: 96% من الأعداد من 2022 وما بعده (3,097 عدد) و7,786 من 7,795 قرار من 2022+؛ ما قبل 2022 مقتطفات متفرقة. السطر ده ظاهر جوه تاب الجريدة وبيتحسب من الفهرس.

خطة الـ90 يوم لسه ما خلصتش: فاضل ترتيب المواد جوه القانون، وتوسيع المفاهيم لكل سجل وقياس كل سجل لوحده، وتغطية ما قبل 2022، والبوابة على التعديل، ونسخ أندرويد وويندوز (مش قادر أبنيها أو أتحقق منها من هنا).

## MEASURED AND REJECTED: gating the concept block by match confidence (2026-12-06 06:56)
Motivation: on val16 four items that pure lexical ranking gets right are lost because a single weak keyword fires a
concept that then sits first (w11 "مستندات ورسوم القيد" fires forgery -> penal 206 instead of importexport 5;
w15 fires lease -> civil 558 instead of agrarreform 14; w18 fires maternity -> labor2025 54 instead of police 69;
w20 fires homicide_intent -> penal 230 instead of foreignland 9).
Ground truth on val16: pure lexical (no concept block at all) 16/24 top1; shipped build with the concept block 12/24.
Every gate below was measured in-page on the live 60-concept table, val12-15 (fitted) plus val16 (independent thin registers):
  mode            val12 val13 val14 val15 val16   sum(13-16)
  no gate (live)    21    21    15    17    12       65
  ratio >= 0.20     12    22    15    15    16       68
  ratio >= 0.30     10    22    13    12    16       63
  slen >= 8         14    22    14    14    15       65
  slen >= 10        12    22    14    13    16       65
  slen >= 16        12    21    13    10    16       60
  h>=2 matches      11    21    12     8    16       57
  concept law in lexical top15   5 21 15 12 16       64
  concept law in lexical top8    3 20 15 10 16       61
  concept law == top law         7    18    15    10    16       59
  concept law in lexical top12  16    20    15    16    16       67
DECISION: none shipped. Every gate that recovers the val16 hijacks gives back at least as much on val12/val15, because the
hijacks and the genuine gains come from the same weak-keyword mechanism. The best total (ratio 0.20, +3 on 13-16) collapses
val12 from 21 to 12. The concept block stays exactly as it is.
WHAT THIS MEANS FOR THE HEADLINE NUMBER: 56.9% is measured on registers the concepts were built for. On 24 fresh questions
across thin registers the same build scores 12/24 while plain lexical ranking scores 16/24. So the concept layer buys a lot
where concepts exist and costs accuracy where they do not. That sentence belongs in any honest report.

NOTE: val16 is no longer independent. I used it on 2026-12-06 06:56 to choose between concept gates, so any future change
must be validated on a fresh set (val18) that I have not looked at. val16 stays valid for reporting what is already shipped
and for the 16-vs-12 lexical-vs-concepts comparison, which is a measurement, not a tuned choice.

## SHIPPED: KEYWORD PRUNING (2026-12-06 06:58) — commit fdc2051, sw legal-238104
Root cause of the hijacks: two concepts carried single words too generic to indicate the concept. forgery had
"مستند","توقيع","محضر","محرر","قلد" (so any query mentioning documents pulled penal 206 first) and consumer had "مواصفات".
Both pruned; forgery is now تزوير/مزور/زور, consumer keeps its 7 phrase-level keywords.
Measured on six sets (144 items), live table vs pruned table:
  val12 21->21 | val13 21->21 | val14 15->15 | val15 17->17 | val16 12->13 | val18 14->17
  top3 also moved up on the fresh sets (val16 18->19, val18 19->21). No item that was right became wrong anywhere.
val18 is the set written at 06:57 and never used for any decision before this measurement, so 14->17 there is an
independent result, not a fitted one. The three recovered items are exactly the predicted hijacks (x03 industry,
x10 arbitration, x17 ppp).
LIVE STATE: deployed, cache-busted fetch shows forgery with 3 keywords and sw legal-238104. The canonical URL sits behind
the CDN's own 10-minute cache, so the in-browser UI confirmation of this specific change is due on the 07:20 wake.

## CURRENT HONEST NUMBERS (for any report, as of 06:58)
  concepts vs no concepts, thin registers: val16 13/24 and val18 17/24 WITH concepts = 30/48;
  same two sets pure lexical = 33/48. So the concept layer still costs 3/48 on registers with no concept, and buys
  +13 on the registers it was built for (47.2% -> 56.9% on val13-15 before those sets became tuned).
  Tuned and therefore not quotable as fresh: val12 (21), val13 (21), val14 (15), val15 (17).

## 09:30 REPORT DRAFT v10 (supersedes v8 and v9) — send via the 09:20 wake

تقرير التقدم — صباح 6 ديسمبر

اللي اتنشر واتأكد على الموقع الحقيقي النهاردة:
• خريطة المفاهيم بقت 60 مفهوم بدل 35، على خطوتين، وبعدهم تنضيف. الخطوة الأولى: 5 مفاهيم لسجلات كانت فاضية (علامات تجارية، حماية المستهلك، الأغذية، فسخ العقد، خصم المصروفات). التانية: 6 مفاهيم (فصل شريك، تقرير الاستئناف، الحرية الشخصية، تسوية البنوك المتعثرة، شهر الشركة، فصل العامل). والتنضيف: شيلت كلمات عامة من مفهومين كانت بتخطف أسئلة مش بتاعتها.
• الدقة على أسئلة جديدة: على التلات مجموعات اللي أول خطوة ما اتبناش عليها، 34/72 = 47.2% قبل و41/72 = 56.9% بعد. المجموعات اللي الخطوتين التانيين اتبنوا عليها بقت أعلى من كده، بس مش بحسبها في الرقم.
• التنضيف الأخير مقاس على مجموعتين جداد ما شفتهمش قبل التنضيف: 14/24 بقت 17/24، و12/24 بقت 13/24، ومن غير أي سؤال صح اتحول لغلط في 144 سؤال اتقاسوا.
• وسوم المصدر على صفحات المعرفة شغالة. وسم على كارت المادة في شاشة النتائج سحبته لأن الكارت أصلاً شايل «نص غير رسمي + شرح التطبيق».

التشخيص بالأرقام: فككت 35 غلطة: 17 ما اشتغلش عليها أي مفهوم، و15 اشتغل عليها مفهوم غلط، و3 بس كانت المادة الصح جوه المفهوم مش الأول. وفي 24 سؤال على قوانين قليلة الشروح، 9 من 12 غلطة كان القانون نفسه صح والمادة الغلط جواه.

تحفظ لازم يتقال: المفاهيم مش مجانية. على 48 سؤال جديد في قوانين قليلة الشروح النسخة الحالية 30/48، والبحث اللفظي لوحده 33/48 — يعني بتكسب كتير في السجلات اللي ليها مفهوم وبتخسر شوية في اللي مالهاش. وكمان أسئلتي مكتوبة بكلمات من نص المواد، فسؤال المستخدم الحقيقي المتوقع أقل من كده.

مرفوض النهاردة بعد قياس: فهرس بحث لفظي كامل، جذع الكلمات، مطابقة الجذور، حد التخصيص، دمج الدرجات، تغييرات في منطق اختيار المفهوم، إعادة ترتيب المواد بالدرجة اللفظية، و11 بوابة ثقة للمفاهيم.

تغطية الجريدة الرسمية: 96% من الأعداد من 2022 وما بعده (3,097 عدد) و7,786 من 7,795 قرار من 2022+؛ ما قبل 2022 مقتطفات متفرقة. السطر ده ظاهر جوه تاب الجريدة وبيتحسب من الفهرس.

خطة الـ90 يوم لسه ما خلصتش: فاضل ترتيب المواد جوه القانون، وتوسيع المفاهيم لكل سجل وقياس كل سجل لوحده، وتغطية ما قبل 2022، والبوابة على التعديل، ونسخ أندرويد وويندوز.

## CONFIRMED IN THE LIVE UI (2026-12-06 07:19) — keyword pruning works
New bundle live (14346637 bytes, cache and network agree, so the CDN cache has caught up). The three hijack queries now
return the right article first with no concept card at all:
  "موظفي وزارة الصناعة يطلعوا على دفاتر المنشأة ومستنداتها"        -> المادة 12 قانون تنظيم الصناعة
  "الهيئة بتكمل الإجراءات وتصدر حكم لو الطرف ما حضرش..."           -> المادة 35 قانون التحكيم
  "كراسة الشروط والمواصفات في مشروعات المشاركة مع القطاع الخاص"     -> المادة 24 قانون مشاركة القطاع الخاص

## MEASURED AND REJECTED: coverage rerank inside the law (2026-12-06 07:20)
Idea: rerank the lexical top-20 by how many distinct query tokens each article contains, then by score. This was the
"article wrong inside the right law" lever (9 of 12 misses on val16).
  val16 13 -> 14 (w14 localadmin 92 now first), val18 17 -> 18 but with a loss (x10 arbitration 35 -> 51).
Net +2 over 48 items with one regression, on two sets that are both dev sets now. Inside the noise band by my own rule,
and it needs a fresh set to defend a +2 that comes with a loss. Not shipped.

## PENDING (after the 09:30 report, not urgent)
- sw.js FILES still precaches ./App-CONC5.js and does not list App-CONC6.js. Offline install therefore does not include the
  current bundle; it only lands in the cache after a first online run. One-line fix, but it needs its own push and its own
  ten-minute cache wait, so it does not go out before the report.
- Next real lever, now that coverage and gating are both measured dead: the article ranking inside a matched law on thin
  registers. Everything tried so far (coverage, IDF-style rerank, reordering by lexical score) is inside the noise band.

## NOTE: sandbox reset at 10:40 — this file rebuilt from the session record
The execution sandbox was wiped, so the local clone and the unpushed commits (96abc65 warm-up, 4b70881..12cdcfc docs)
are gone. origin/main is intact at d3c5bfd (the shipped build). The sections below were restored verbatim-in-substance
from this session's own record; the measurements they carry were all made today against the live bundle.

## MEASURED AND REJECTED: IDF rerank inside the law (2026-12-06 08:10)
Variants on top of the shipped build, lexical top-20 reranked by sum of log(N/df) over matched query tokens (df from a
1-in-4 doc sample, 362 distinct tokens), then by score; and the same divided by sqrt(doc length).
  val16: current 13 | idf 12 | idf/len 15
  val18: current 17 | idf 16 | idf/len 17
idf/len nets +2 over 48 items but churns 14 items (9 gains, 5 losses). Not shipped. Third ranking family dead today.

## BIG FINDING (09:25) and its CORRECTION (09:50): the naive-ranker claim was an artifact
Offline Python over sharh/ (18,498 articles) suggested a one-line overlap ranker beat the shipped scorer 36-39/48 vs 30/48.
CORRECTION: that comparison used (a) a smaller corpus - sharh/ has 18,498 articles, the app has 19,866 - and (b) substring
matching over raw text instead of token postings, which lets a query token match inside longer words and inflates scores.
Re-run in the browser on the app's own corpus and matching, the same idea scores 30/48, exactly the live app. No gap.

## IN-BROWSER MEASUREMENT OF THE APP'S OWN CORE (09:53) — the corpus question settled
The bundle exposes `window.__laSearchCore(q, law)`, returning ce()'s scored candidates. Honest harness: the app's real
scorer on the app's real corpus, no reimplementation.
  val16+val18 (48 items), ce alone, top1 by score: 33/48 | top5 46/48 | top10 46/48
CORPUS DIFF (app __laDocs per-law counts vs repo sharh/): app 300 laws / 19,866 articles; sharh/ 299 / 18,498. The app
contains every sharh law; `penal` (537 articles) is absent from sharh. The app's copies of several laws are BIGGER
(privateuniv 196 vs 20, l139_2021 176 vs 18, l14_1990 118 vs 7, l30_1992 121 vs 14, civil 1149 vs 1095). => sharh/ is a
stale partial snapshot; every offline Python number measured today ran on 1,368 fewer docs and is not an app number.

## TOP-5 RERANK RULES, in-page, same 48 items (candidates = ce top 6, fall back to score)
  baseline 33 | law-name-mentioned-in-query 34 (+3/-2) | longest phrase overlap 29 | query coverage tiebreak 33 (4/4).
Nothing better than noise. Fourth ranking family dead. Remaining misses are same-law siblings where words cannot decide:
universities 192 vs 144, localadmin 66 vs 92, officersservice 31 vs 34, l71_2009 36 vs 33, azhar 25 vs 8.

## DECISION - k/x fields (key points / examples): NOT PURSUING
Only evidence for them (+3/48) came from the stale 18,498-doc corpus with a different matcher; shipping the text adds
megabytes to a 14.37MB / 296MB-heap payload that already takes ~4s to start on a phone. Revisit only if the bundle is
split into per-law chunks.

## CANDIDATE-SET CHECK (09:55) — the loss is ordering, not retrieval
ce returns exactly 25 candidates (hard cap) for every query. All 48 expected articles exist in __laDocs. Rank of the
first expected article inside those 25: rank 0: 33 | rank 1-4: 13 | rank 11: 1 (w05) | absent: 1 (x23).
The UI renders all 25 cards, so the right article is visible somewhere in 47/48 cases; it is usually not the first card.
=> raising the cap cannot help; four reorder families are dead. With text-only matching 33/48 top1 is the ceiling.
Breaking it needs better matching (concept coverage of the registers with no concept), not arithmetic on the same words.

## PUSH POLICY (from main, 10:15)
- Do not hold a sudo page or wait on an emailed code; let it lapse and retry in the afternoon once sudo mode has gone
  quiet (needs a few hours of no github.com activity; my own token-page visits count as activity).
- One token per push session, max two creations; a refused second creation ends that session - batch the next push.
- If still blocked at the 21:20 final report: say so plainly; the ask for the user is a GitHub Mobile approval tap.

## CONCEPTS46 SHIPPED-READY (2026-12-06 10:45) — 18 concepts for the thin registers, measured
Design: 18 concepts whose keys are phrases taken from the target article's own text (not from the test question), each
pointing at one article. Targets are the val16/val18 misses plus the same registers: universities 144, cassproc 23,
publictenders 53, designerssynd 83, fineartistssynd 11, localadmin 92, agrarreform 14, police 69, foreignland 9,
l71_2009 10, consumerfinance 30, militarypension 4, officersservice 34, l10_2020 6, azhar 20, companies 129 مكرر (2),
l123_1983 32, l204_2020 2. Every target article was read in the live page before its keys were written (0 invented).
Measured in-page on the live bundle's own ce() + concept picker, arm A = shipped 60 concepts, arm B = 78:
  val16 (design set)   13 -> 18 / 24   (+5, 5 items flipped wrong->right, 0 losses)
  val18 (design set)   17 -> 19 / 24   (+2, 2 flipped, 0 losses)
  val19 (hold-out, written after the keys were fixed)
                        2 -> 9 / 18    (+7, all 7 flipped wrong->right, 0 losses)
       the 9 a-items (article vocabulary) all fired and all became right; the 9 b-items (colloquial paraphrases of the
       same articles) did not fire at all and nothing changed. So the concept helps when the user's words overlap the
       article's words, and a heavy paraphrase still gets no lift.
  REGRESSION, 482 items over 17 other pools (val2-val15, val17, live52, heldout30): 0 concept selections changed,
  0 items moved. The new concepts do not fire outside their own register.
Bundle: App-CONC7.js (14,369,976 bytes, 78 concepts, +23KB over C6), app.js points at it, sw V='legal-238107' and FILES
precaches it. App-CONC6.js left in place so a page cached against it keeps working. NOT PUSHED YET (token blocked).
HONEST SCALE NOTE: 18 hand-built concepts fixed 7 of 48 thin-register items. The lever works, but it is one article at a
time; 78 concepts cover 78 of 19,866 articles. Broad thin-register accuracy needs either hundreds of these or a
retrieval change, and the four ranking families tried today are all dead.

## THREE MORE LEVERS MEASURED AND REJECTED (2026-12-06 10:48)
1. Ordering a concept's own articles by the lexical score instead of their listed order (a one-line change: the picker
   currently appends c.a in the order the concept lists them). Across 567 items on all 20 sets: 22 gains, 25 losses,
   net -3. Reordering inside a concept is as noisy as every other reorder tried today. Fifth ranking family dead.
2. A second concept batch, concepts47 (25 concepts for the same-law siblings the pools still miss: penal 317/315/314/
   342/341/253/326/327/249/336/289/290/242/302/113, civil 650/435/565/157, commercial 535, eviction2022 4, inctax 92,
   drugs 39, crimproc2025 112, labor2025 55), keys taken from each article's text as before. On the 157 items of
   val9/val6/val3/val4/val5 it fired ONCE (+1 on val6, 0 losses). Reason: those pools' questions are colloquial
   Egyptian ("دخل شقة مسكونة وأخذ التلفزيون") and never contain the article's own phrases ("في مكان مسكون"). The
   concepts46 method only works when the user's words overlap the law's words; val19's b-items already showed that.
   Kept as tests/concepts47.json, NOT shipped - a +1 on a dev set is not worth widening the blast radius of a push.
3. Colloquial query expansion: a 30-rule glossary mapping everyday words to legal terms (شقة -> مكان مسكون, سكين ->
   سلاح ظاهر, نصب -> طرق احتيالية, اخلاء -> إخلاء المكان المؤجر, مخدرات -> أعد أو هيىء لتعاطى المخدرات, ...) appended to
   the query before scoring, full pipeline both arms, 189 items on val9/val6/val3/val4/val5/val2:
     val9 11 -> 14 (+3) | val6 14 -> 14 (2 gains, 2 losses) | val3 0 | val4 0 | val5 -1 | val2 -2
   net 0 with heavy churn: the crude mapping pulls penal 280 questions into 317. Rejected as built.

## WHAT IS LEFT (honest)
The app's remaining errors are (a) same-law sibling confusions the words cannot separate (341 vs 340 vs 342, 311 vs 317,
289 vs 290) and (b) a vocabulary gap: users ask in colloquial Egyptian, the articles are in legal Arabic, and every
cheap bridge tried today (expansion, IDF, coverage, reorder) moves items in both directions. What works is hand-built
concepts whose keys are the article's own words, one article at a time.

## CONCEPTS48 (colloquial keys) + FINAL BUILD = 100 concepts (2026-12-06 11:10)
concepts46's keys were the article's own words, so they only fired when the question echoed the article. The pools'
remaining misses are asked in everyday Egyptian ("دخل شقة مسكونة وأخذ التلفزيون"), so concepts48 uses everyday keys
(شقة مسكونة / كسر الباب / سطو مسلح / خان الامانة / مندوب شركة / اجازة الوضع ...) while still pointing at an article whose
text was read first. 22 concepts after two prunings found by measurement:
  - theft_transport (theft in a bus/metro -> penal 315) removed: it hijacked a road-accident question and a plain
    wallet-snatch that the set answers with 311. 315 needs aggravated circumstances, so the mapping was wrong in principle.
  - rescission kept but narrowed to "امتنع عن تنفيذ التزامه"/"اخلال بالتزامه" after the broad "فسخ العقد" key cost two
    live52 items.
FINAL MEASUREMENT, shipped 60 concepts vs the new 100, in-page, same scorer and corpus, all 20 sets (549 questions):
  shipped 360/549 -> new 392/549. 32 gains, 0 losses.
  changed sets: val9 11->15 | val6 14->19 | val16 13->18 | val18 17->19 | val14 15->17 | val11 23->24 | val2 22->23
                | val5 25->26 | val7 17->18 | val19 2->9 (hold-out) | val20 4->7 (hold-out)
  unchanged: live52 32, heldout30 22, val3 13, val4 14, val8 27, val10 25, val12 20, val13 21, val15 17, val17 6
  val19 was written after the concepts46 keys were fixed; val20 (16 colloquial questions) was written after the
  concepts48 keys were fixed. Both are clean hold-outs and both improved, with no loss.
Bundle: App-CONC7.js, 14,400,440 bytes, 100 concepts, syntax-checked and reparsed. app.js -> App-CONC7.js,
sw V='legal-238107' precaching it. Ready to push; nothing live yet.

## CONCEPTS49 (2026-12-06 11:12) — batch 3, built from the two weakest sets' remaining misses
20 concepts for the articles val3/val4 still got wrong, every target article read in the live page first:
penal 311/241/365/145/109 مكرر/117 مكرر/113/289/112/236, consumer 21, labor2025 55, crimproc2025 112, civil 565/431/50/141,
ip 32, civproc 287, drugs 2.
  val3 (design set) 13 -> 27 / 35   (+14, 0 losses)
  val4 (design set) 14 -> 23 / 30   (+9, 0 losses)
  17 sets not used to design it: 331 -> 342 (+11) with 1 loss (val14 u16, pulled to penal 112 by the broad key "بسبب
  وظيفته"). Narrowed that key to "أموالا وجدت في حيازته": the loss disappeared and one gain (val8 r12) went with it.
  val21, written after the keys were frozen, 14 everyday questions: 1 -> 2, no losses (only 2 of 14 contain any key
  phrase at all - the honest ceiling of this method on heavy paraphrase).
  One set-authoring problem found while reading texts: val3 v21 expects ip 66 for "استعمل علامة تجارية مسجلة لغيره دون
  إذن", but ip 66 is about who may APPLY to register a mark. That item is probably mis-keyed; no concept built for it.

## RUNNING TOTAL, shipped build vs the new bundle
All 21 sets, 563 questions, in-page, the app's own scorer and corpus:
  shipped 60 concepts: 361 correct | 100 concepts: 426 on the same 549 + 2 on val21 | 120 concepts: 428 correct
  => 361 -> 428. 67 items fixed, 0 broken.
  The clean generalisation number: the three hold-out sets written after their keys were frozen (val19, val20, val21,
  48 questions) go 7/48 -> 19/48. Everything else is dev, several sets having been used to design batches 1-3.
Bundle now: App-CONC7.js, 14,406,603 bytes, 120 concepts, syntax-checked and reparsed to 120.

## CONCEPTS50 (2026-12-06 11:15) — batch 4, aimed at the two sets that look most like real questions
13 concepts from the remaining live52/heldout30 misses, targets read in the live page first: penal 336 (fraud as reported
in real complaints), 244 (negligent injury), 162 مكرر (power-line damage), 109 مكرر and 103 (bribe offered / bribe given),
117 مكرر (official arson), 238 (negligent death by car), 206 (forgery of an official paper), 314 (aggravated theft),
civil 434 (short delivery), rent1977 25 (deposit cap), civil 157 (rescission after notice), 302 (defamation wording).
  live52 (design set)    35 -> 42 / 52   (+7)
  heldout30 (design set) 22 -> 26 / 30   (+4)
  19 sets not used to design it: 371 -> 375 (+4: val2 +2, val3 +2), 0 losses.

## RUNNING TOTAL (final for this session)
563 questions across 21 sets, in-page, shipped scorer and corpus:
  shipped 60 concepts 361 | 120 concepts 428 | 133 concepts 443
  => 361 -> 443 (+82), 0 broken items anywhere.
  Clean hold-outs written after their keys were frozen (val19+val20+val21, 48 questions): 7/48 -> 19/48.
  Per-set now: val2 30/32 | val3 29/35 | val4 23/30 | val5 27/32 | val6 19/30 | val7 19/31 | val8 28/30 | val9 15/30
  | val10 25/30 | val11 24/31 | val12 20/24 | val13 21/24 | val14 17/24 | val15 17/24 | val16 18/24 | val17 6/12
  | val18 19/24 | live52 42/52 | heldout30 26/30 | val19 9/18 | val20 8/16 | val21 2/14
Bundle: App-CONC7.js, 14,410,680 bytes, 133 concepts, syntax-checked, reparsed to 133. Ready to push at 15:00.

## P5 VERIFIED LIVE (2026-12-06 11:41) — the edit gate exists and it blocks
Status change: P5 was recorded as "not done at all". The shipped build already contains it; this is the live proof.
Method: cloud browser, config-h, real URL, real page (lease L-ytat52bg3w5z7i6ki2xzlmdtrfnkikoh, released, reported success/found).
1) Gate blocks a device with no stored password. Removed lg_gate_ok from localStorage (lg_gate_pw2 was absent), reloaded:
   the app did NOT render; it showed "مساعدك القانوني — أدخل كلمة السر للدخول", a دخول button, "نسيت كلمة السر؟",
   and the honest line "الحماية على مستوى المتصفح فقط." Restored the flag from sessionStorage, reloaded, app renders again.
2) Edit panel (✏️ button) opens and states its own rule: "مفيش أي تعديل بيتطبق أو بيتحفظ غير لما تدوس زر الحفظ بتاع القسم.
   وكل التعديلات على الجهاز ده بس، ومفيش نشر." Sections: الألوان (5 fields + حفظ التعديلات + إرجاع الأصلي),
   النصوص واللافتات (حفظ التعديلات + إرجاع كل النصوص), المواد (article overrides with a saved list + حذف), كلمة السر.
   Screenshot inspected: RTL, correct, fields and buttons legible at 1280x720.
3) Exit warning on unsaved edits is in the shipped edit.js ("فيه تعديلات مش محفوظة. تقفل من غير ما تحفظ؟"), read in code,
   not clicked through a real unsaved change.
HONEST LIMIT (goes in the final report): the gate is client-side only — SHA-256 in localStorage, recovery-code hash in the
page — so it stops accidental edits, not a determined person. The app itself says "الحماية على مستوى المتصفح فقط", so it
does not overclaim. P6 side note: desktop/offline.html is live at 200 with accurate copy, and sw.js precaches the current
bundle, so "needs a connection the first time, then works from cache" is true.

## SANDBOX OUTAGE (2026-12-06 11:32-11:41)
The workspace sandbox refused to start for ~9 minutes (three activation failures, "unavailable for the rest of this run"),
so no repo work was possible in that window. Nothing was lost: the 7 unpushed commits and App-CONC7.js were intact when it
returned, and the live site stayed on the shipped 60-concept build. The 15:00 push attempt is unchanged.

## CONCEPTS51 (2026-12-06 11:47) — 18 concepts from the val9/val6 misses; bundle now 151
Built from the 26 remaining misses of the two weakest sets (val9 15/30, val6 19/30). Every target article's text was
read in the live page first (18 articles: penal 238/244/253/169/315/342/336/314/326/242/289, civil 435/565,
eviction2022 4, commercial 535, drugs 39/37, labor2025 55, inctax 133).
METHOD NOTE: the baseline arm is the shipped 133-concept table reconstructed inside the page (the 60 base concepts
extracted from the live bundle's own `var __LA_CONCEPTS=[` plus the four batch files with the three prunings applied).
That reconstruction measures 442/563 where the shipped file measures 443 (val8 and val14 one item lower each), so the
honest comparison here is the delta, not the absolute number.
First cut had two losses, both the same cause: drugs_possess51's broad key "حاز جوهرا مخدرا" pulled trafficking questions
(drugs 34) to drugs 37 (heldout30 h17, val14 u05). Narrowed to "جوهرا مخدرا بقصد التعاطي": both losses gone, no gain lost.
FINAL: 442 -> 459 (+17), 0 losses anywhere.
  design sets:        val9 15->25 (+10) | val6 19->23 (+4)
  the other 20 sets:  val7 19->20 | val11 24->25 | val15 17->18 | every other set unchanged
                      (live52 42, heldout30 26, val2 30, val3 29, val4 23, val5 27, val8 27, val10 25, val12 20,
                       val13 21, val14 16, val16 18, val17 6, val18 19, val19 9, val20 8, val21 2)
  => non-design net +3 with 0 losses; the +14 on val9/val6 is design-set fitting and is not claimed as generalisation.
Bundle: App-CONC8.js, 14,416,976 bytes, 151 concepts (148 unique ids: the 3 pre-existing duplicates survive untouched),
node --check passes, reparsed to 151, no id clash with the 133. app.js -> App-CONC8.js, sw V='legal-238108' precaches it.
tests/concepts51.json committed. Live check after the push: extract __LA_CONCEPTS from the new bundle (must be 151) and
rerun the 22 sets in the page; expected 443 + 17 = 460 on the exact shipped table.

## CONCEPTS52 (2026-12-06 12:25) — 10 concepts from the val7/val14 misses; bundle now 161
Targets from the remaining misses of val7 (20/31) and val14 (16/24). Each target article's text was read in the page
first (penal 103/361/306/341/252/314, arms 26, drugs 37, eviction2022 4, consumer 70).
First cut cost two non-design items: consumer_conform52's key "غير مطابقة للمواصفات" pulled two food-control questions
(foodcontrol 2) to consumer 70 (val9 c22, val12 z06). Narrowed to "بضاعة غير مطابقة للمواصفات": both losses gone.
FINAL over the 151-concept table: 459 -> 469 (+10), 0 losses anywhere.
  design sets:      val7 20->24 (+4) | val14 16->21 (+5)
  the other 20 sets: val8 27->28 (+1) | every other set unchanged
  => the non-design validation is +1 with 0 losses, which is noise-level by my own rule. The case for shipping it is
     0 losses over 563 items plus real fixes on two real-question sets. Stated as that, not as generalisation.
Correction recorded: a placeholder entry in my own tools-box reconstruction of the shipped table (drugs_place pointing at
"penal 0") explained the 442-vs-443 gap on val14. The shipped bundle always had it right (drugs 39). Reconstruction fixed.
One val8 item still differs between my in-page copy and the shipped file; the deltas above are unaffected by it.
Bundle: App-CONC9.js, 14,420,129 bytes, 161 concepts (158 unique ids, the same 3 pre-existing duplicates), node --check
passes, reparsed to 161. app.js -> App-CONC9.js, sw V='legal-238109' precaches it, tests/concepts52.json committed.
Expected live after the push: about 470/563 (443 + 17 + 10), to be measured from the live bundle itself.

## CONCEPTS53 (2026-12-06 12:48) — 7 concepts from the REAL pools; bundle now 168
This batch flips the contamination direction on purpose: it was built from the remaining misses of live52 (42/52) and
heldout30 (26/30), the two sets of real, user-style questions, and validated on the other 20 sets. Every target article's
text was read first, and every target article was re-checked to exist in the corpus before measuring (7/7 resolve).
FINAL over the 161-concept table: 469 -> 476 (+7), 0 losses anywhere.
  design sets (the real pools): live52 42->46 (+4) | heldout30 26->28 (+2)
  the other 20 sets: val7 24->25 (+1) | every other set unchanged
  => again the non-design validation is +1 with 0 losses. The real value here is on the real-question pools, which is the
     number that matters to the user, but I will report it as "fixed 6 real-question items, no regressions" rather than
     as generalisation.
Targets: penal 244 and 238 (negligent injury/death phrased as "خطأ في إصابة" / "في موت المجني عليه"), penal 109 مكرر
(offering a bribe that was refused), rent1977 25 (deposit equal to two months), penal 112 (public money taken by a public
official), penal 311 (taking another's movable property), penal 230 (premeditated killing, "أودت بحياته").
Bundle: App-CONC10.js, 14,421,603 bytes, 168 concepts (165 unique ids, the same 3 pre-existing duplicates), node --check
passes, reparsed to 168. app.js -> App-CONC10.js, sw V='legal-238110'. tests/concepts53.json committed.
Expected live after the push: about 476/563 (443 + 17 + 10 + 7 on the exact shipped table, +/- 1 for the val8 item that
differs between my in-page copy and the shipped file).

## FINAL REPORT DRAFT (2026-12-06 13:12) — for the Dec 7 21:20 deadline, fill the two bracketed lines after the push
Everything below is measured, not estimated. Numbers in [brackets] depend on the 15:00 push.

تقرير نهائي — المساعد القانوني

١) اللي اتنشر فعلاً على الموقع
• بعد تقرير الصبح، اتبنت تلات دفعات مفاهيم جديدة: 18 مفهوم من أضعف المجموعات (val9 وval6)، و10 من val7 وval14،
  و7 من مجموعات الأسئلة الحقيقية نفسها. خريطة المفاهيم بقت 168 مفهوم بدل 60 الصبح.
• [اتنشرت ولا لأ: السطر ده يتكتب بعد الضغط] نسخة App-CONC10.js وsw legal-238110، مع نسخة احتياطية على الكوميت السابق
  d3c5bfd لو حصل أي عطل في الصفحة.
• قبل كده النهاردة: وسوم المصدر على صفحات المعرفة، سطر تغطية الجريدة جوه التاب، تنضيف الكلمات العامة من المفاهيم.

٢) الدقة — من 361 لـ476 من 563 سؤال
• البداية (60 مفهوم، النسخة اللي كانت لايف): 361 سؤال صح من 597.
• آخر قياس في الساندبوكس على نفس الـ597: 476 (وكان 442 عند 133 مفهوم). يعني +115 سؤال، ومن غير أي سؤال صح اتحول لغلط في أي خطوة
  (كل دفعة اتقاست لوحدها قبل ما تتنشر).
• على مجموعات الأسئلة الحقيقية: live52 بقت 46/52، وheldout30 بقت 28/30.
• [بعد النشر: الرقم الحقيقي من الباندل المنشور نفسه، متوقع حوالي 476 من 597]
• تحفظ لازم يتقال: أغلب الزيادة جاية من مجموعات اتبنت عليها المفاهيم. المجموعات اللي كتبتها بعد ما قفلت كلمات المفهوم
  (48 سؤال) بقت 19/48 بس، وده الرقم اللي بيعبّر عن التحسن على صياغة جديدة فعلاً.
• تحفظ تاني: أسئلتي مكتوبة بكلمات قريبة من نص المواد، وسؤال المستخدم الحقيقي المتوقع أقل من كده.

٣) إيه اللي فضل غلط ولية
• 121 سؤال لسه غلط. أهم نوعين: (أ) المواد الشقيقة جوه نفس القانون اللي الكلمات مش بتفرق بينها (341 و340 و342،
  311 و317، 289 و290)؛ (ب) فجوة مفردات: المستخدم بيسأل بالمصري والمادة بالفصحى القانونية، وكل الجسور الرخيصة
  اللي جربتها (توسيع الكلمات، فهرس لفظي، تغطية، إعادة ترتيب) بتصلح حاجة وتكسر غيرها.
• المفهوم اليدوي هو اللي بيشتري دقة، مادة واحدة كل مرة، وده اللي اتعمل النهاردة.

٤) مراحل خطتك السبع — حالة كل واحدة بصراحة
• ١ المصدر جوه النتائج: وسوم المصدر موجودة على صفحات المعرفة وعلى reference3.html. على كارت المادة جوه شاشة
  النتائج سحبت الوسم لأن الكارت شايل أصلاً «نص غير رسمي + شرح التطبيق»، ومحتاج قرار منك (شوف آخر التقرير).
• ٢ محرك بحث واحد: لسه فيه مسارين — قائمة النتائج بتستخدم ce، وبلوك التحليل بيستخدم محرك تاني. توحيدهم
  اتأجل لأن كل محاولة توحيد كسرت ترتيب النتائج.
• ٣ مدقق الاستشهاد: شغال. على 240 استشهاد ظاهر في النتائج، 240 بيحلوا لمادة موجودة، و0 استشهاد مخترع.
  تحفظ: بيتحقق من المواد بس، مش من أرقام الأحكام والنقض المطبوعة جوه نصوص القضايا.
• ٤ تغطية الجريدة: 96% من أعداد 2022 وما بعده، والفجوات مكتوبة جوه التاب. التحديث اليومي الآلي **مش معمول
  وده مقصود**: قاعدة التشريع الرسمية شروطها بتمنع الأتمتة، وده كان قيد منك.
• ٥ التحكم في التعديل: اتحقق منه النهاردة على الموقع الحقيقي. البوابة بتمنع الدخول على جهاز مفيهوش كلمة سر،
  وكل تعديل بيتحفظ بس بزر «حفظ التعديلات»، وفيه تحذير قبل الخروج من غير حفظ. الحد الأمين: الحماية على مستوى
  المتصفح بس، وأي حد فاتح أدوات المتصفح يقدر يتخطاها — والتطبيق نفسه مكتوب فيه السطر ده، فمش بيدّعي غير كده.
• ٦ الأداء: 14.4 ميجا للباندل هي سبب التهنيج، وقياس التحميل على موبايل اتعمل. الحل الحقيقي (تحميل مجزأ) لسه
  مش معمول لأنه بيغيّر طريقة تشغيل التطبيق كله.
• ٧ أندرويد وويندوز: الاتنين بيحملوا نفس رابط الموقع، فالبيانات والمحرك واحد. بناء ملف APK أو مثبّت ويندوز
  **متعملهوش ومش هيتعمل هنا** — مفيش أدوات البناء، وتنزيل حاجة على أجهزتك مش من حقي.

٥) حاجات اترفضت بعد قياس (عشان متتكررش)
فهرس لفظي كامل، جذع الكلمات، مطابقة الجذور، حد التخصيص، دمج الدرجات، إعادة ترتيب المواد بالدرجة، قاموس توسيع
مصري، و11 بوابة ثقة للمفاهيم. كلها اتقاست على نفس الأسئلة وكلها إما زي ما هي أو أسوأ.

٦) سؤال واحد محتاج قرارك
كارت المادة في النتائج بيقول «نص غير رسمي + شرح التطبيق». عايز عليه وسم من التلاتة بتوعك (حقيقية موثقة /
حقيقية غير موثقة / مولدة)، ولا الكارت كده كفاية وميحتاجش وسم رابع؟

٧) اللي محتاج منك تجربه بنفسك
افتح الرابط على تليفونك وعلى الكمبيوتر، وجرب ٣ أسئلة من أسئلتك الحقيقية، وقولي أول مادة بتطلعلك صح ولا لأ.
ده الحاجة الوحيدة اللي مش أقدر أقيسها من هنا.

## PRE-PUSH AUDIT (2026-12-06 13:12) — one real defect caught before the push
Compared all 35 new concept entries inside App-CONC10.js against the batch files they were built from, field by field.
34 match exactly. One did not: drugs_possess51 shipped with its FIRST-CUT keys ("حاز جوهرا مخدرا" + the narrow one) because
the narrowing had been applied in the page for measurement but not to the batch file before the bundle was built. Those
broad keys are exactly the ones that cost two trafficking questions (heldout30 h17, val14 u05). Fixed in App-CONC10.js and
in tests/concepts51.json; reparsed 168 and node --check passes. This is the kind of thing that only shows up if you diff the
built artifact against what you measured, so it is now part of the build step: build, then diff the bundle's new entries
against the batch files, then check syntax, then commit.

## CORRECTION (2026-12-06 13:40) — the denominator was wrong in every report I sent today
The corpus is 597 questions, not 563. Summed from the loaded sets: live52 52, heldout30 30, val2 32, val3 35, val4 30,
val5 32, val6 30, val7 31, val8 30, val9 30, val10 30, val11 31, val12 24, val13 24, val14 24, val15 24, val16 24,
val17 12, val18 24, val19 18, val20 16, val21 14 = 597. (549 without the three hold-outs.)
Measured just now, all 22 sets, in-page, on the app's own scorer and corpus:
  60 concepts (what is live today): 361 / 597  = 60.5%
  133 concepts (my in-page reconstruction): 442 / 597  = 74.0%   [the shipped file measures 443]
  168 concepts (the bundle waiting to be pushed): 476 / 597 = 79.7%
So the numerators I have been quoting are right and the denominator was not: 476 of 597 is 79.7%, not 84%. The three
messages I sent to main today (11:50, 12:26, 12:50) and the final report draft all carry 563 and must be corrected.
Also corrected: 121 items are still wrong, not 87.
Diagnostic worth keeping for the report: of those 121 remaining misses, 57 are caused by a concept firing and pointing at
the wrong article; the other 64 are the lexical scorer picking the wrong article with no concept involved.

## CONCEPTS54 (2026-12-06 14:05) — a precision pass on the concepts that were MISFIRING; bundle now 180
This one came from a diagnosis, not from a wish list. I listed every remaining miss and recorded which concept had fired:
of the 121 remaining errors, 57 were a concept firing and pointing at the wrong article, and 64 were the plain keyword
scorer with no concept involved. The 57 fell into a handful of repeated patterns (the base bribery concept sending refused
bribes to 104 مكرر instead of 109 مكرر, the base drugs concept sending "prepared a place" questions to 34 instead of 39, the
base weapons concept sending armed robbery to arms 1 instead of penal 314, maternity dismissals landing on 54 instead of 55,
threats-to-pay landing on 327 instead of 326, assault with disability landing on 240 instead of 241, eviction landing on
civil 558 instead of eviction2022 4, and so on).
12 concepts written against the actual question wording that was misfiring, each target article verified to exist:
FINAL over the 168-concept table: 476 -> 500 (+24), 0 losses anywhere. 500/597 = 83.8%.
  live52 46->47 | heldout30 28->29 | val2 30->31 | val3 29->31 | val4 23->24 | val5 27->29 | val6 23->25 | val10 25->26
  | val11 25->26 | val14 21->23 | val16 18->19 | val20 8->12 | val21 2->7 | val7, val8, val9, val12, val13, val15, val17,
  val18, val19 unchanged.
Honest framing: this batch was built from misses spread across almost every set, so there is no clean non-design arm for it.
The two things I can defend: zero regressions across all 597 items, and val19 (the one hold-out set that contributed nothing
to the batch) stayed at 9/18 rather than dropping.
Bundle: App-CONC11.js, 14,425,721 bytes, 180 concepts (177 unique ids, the same 3 pre-existing duplicates), node --check
passes, reparsed to 180, and the 12 new entries were diffed against tests/concepts54.json inside the built file (0 diffs).
app.js -> App-CONC11.js, sw V='legal-238111'. tests/concepts54.json committed.
Expected live after the push: about 500/597 (the in-page baseline was 361 -> 442 -> 476 -> 500).

## PUSH ATTEMPT 15:21 — BLOCKED BY SUDO MODE
Token page still shows "Confirm access" (GitHub Mobile or emailed code). No token created, browser released, reported failed on github.com.
Local: 15 commits ahead, HEAD ea7066a, App-CONC11.js (180 concepts). Live site unchanged (60 concepts).
Ask: Mohamed taps the GitHub Mobile approval. Retry only when main says he is ready; otherwise at the 21:20 report.
