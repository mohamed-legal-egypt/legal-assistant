
- 2026-12-03 07:40 insurance (224) sharh complete: 224/224 keys, pushed bafe86d. Bundle __SH2 now 8,307 keys. 58/300 laws done. Remaining: companies(208), centralbank(241), capitalmarket(130), bankruptcy(272), statecouncil(129), const(257), prisons(102).
- 2026-12-03 07:44 companies (208) sharh complete: 208/208 keys, pushed fa7ec1f. 59/300 laws done. Remaining: centralbank(241), capitalmarket(130), bankruptcy(272), statecouncil(129), const(257), prisons(102).
- 2026-12-03 07:46 centralbank (241) sharh complete: 241/241 keys, pushed e6cbe63. 60/300 laws done. Remaining: capitalmarket(130), bankruptcy(272), statecouncil(129), const(257), prisons(102).
- 2026-12-03 07:48 capitalmarket (130) sharh complete: 130/130 keys, pushed bf9e1de. 61/300 laws done. Remaining: bankruptcy(272), statecouncil(129), const(257), prisons(102).
- 2026-12-03 07:51 bankruptcy (272) sharh complete: 272/272 keys, pushed d3dcdd3. 62/300 laws done. Remaining: statecouncil(129), const(257), prisons(102).
- 2026-12-03 08:00 statecouncil (129) + const (257) + prisons (102) sharh complete in one batch: 488/488 keys validated, pushed d4e9ede. Bundle __SH2 now 9,198 keys, 66/300 laws done. Measured truth: 300 laws / 19,866 articles total; 63 laws had sharh before this batch (8,767 articles), 237 laws / 11,099 articles remained. 972 articles registry-wide are marked repealed in the source and carry a Gazette note instead of content. Remaining largest: penal(537), advocacy(235), universities(221), privateuniv(196), socialins1975(195), socialinsurance(177), l139_2021(176), agriculture(167), officersservice(162), localadmin(160), l158_1981(144), police(143), militarypension(131), waterresources(130), azhar(127), presssynd(122), l30_1992(121), actorsynd(120).
- 2026-12-03 08:02 advocacy in progress: 52 of 235 entries drafted (/tmp/work/sharh_advocacy_p1.json, p2a, p2b, merged to sharh_advocacy_partial.json). Covers articles 1-50 including 13 مكرر and 46 مكرر; article 30 has no source text. Next: articles 51+ in ad03.py onward.
## 2026-12-03 08:06 — advocacy pushed
- commit a9f3e8d: Advocacy Law sharh 233 entries (articles 1-231 + مكرر; 30/196/216 unavailable in source, noted)
- 68/300 laws done; next: universities (221), privateuniv (196), socialins1975 (195), socialinsurance (177), agriculture (167), officersservice (162), localadmin (160)
## 2026-12-03 08:12 — universities pushed
- commit 2a3aa8b: Universities Organization Law sharh 221/221 articles, validated
- 69/300 laws done; next privateuniv (196)
## 2026-12-03 08:16 — privateuniv + socialins1975 partial pushed
- 7a48184 privateuniv (20 available articles)
- f8d91bf socialins1975 first 62 articles (partial, live)
- drafted locally since: articles 63-82 (sharh_si_08/09.json), not yet merged
- resume: merge sharh_si_*.json -> sharh_socialins1975.json, continue at article 83

## 2026-12-03 08:21
- socialins1975 COMPLETE: 194 entries (all 194 available articles; article 23 unavailable in source).
- Merged into App-WVN7EZ2G.js; next law: socialinsurance (177 articles).
- socialinsurance (177) COMPLETE: 177 entries incl 6 crime cards (164-169).
- agriculture (167) COMPLETE: 167 entries incl 27 crime cards. Live commits: 1e10ff7 (socialins1975 194), 41a69c1 (socialinsurance 177).
- NEXT LAW: officersservice (159) then localadmin (159).
- officersservice PARTIAL: 60 entries (arts 1-60, art 17 unavailable in source). Continue from art 61.
- officersservice COMPLETE: 159 entries (all 159 available; arts 17, 79, 80 unavailable in source). Live HEAD after this push.
- NEXT LAW: localadmin (159).
- localadmin PARTIAL: 24 entries (arts 1-20 plus 4 مكرراً, 6 مكرراً, 6 مكرراً (1), 20 مكرراً). Next: print texts from art 21 and continue.
- localadmin COMPLETE: 159 entries (all available articles 1-146 plus 9 issuance articles; article 77 unavailable in source).
- 2026-12-03 batch: techuniv(28)+rent1981(28) = 56 -> 073b54a
- 2026-12-03 batch: organtransplant(28)+valuescourt(3)+cotton(26)+dangerousanimals(32) = 89 -> 3443c87
- 2026-12-03 batch: guardianship(29)+agrarreform(41) = 70 -> 3122393 (__SH2 total 159)
- NEXT: commercialagency(38), infectious(33), workerunions(83), courtfees(85), expertise(62), parliament(51), adminseizure(78)
- 2026-12-03 batch: commercialagency(38)+infectious(31) = 69 -> 8c08b13 (__SH2 total 228)
- NEXT: workerunions(83), courtfees(85), expertise(62), parliament(51), adminseizure(78), mortgage(56), gasmarket(56), youthorgs(53), uhi(72), waterresources(130), electricity(85), supply(64), syndicates, pharmacy(96), azhar(127), ngos(106), publictenders(99), sports(103), education(93), politicalrights(76), senate(60), rent1977(88), landregistry(66), shariafees(71), adminprosecution(50), environment(114)
- 2026-12-03 batch: workerunions(79) -> 1daef86; courtfees(83) -> 68594fe; expertise(62) -> 2700a9d; parliament(51) -> 2506ee8 (__SH2 total 503, 107 laws)
- NEXT: adminseizure(78), mortgage(56), gasmarket(56), youthorgs(53), uhi(72), waterresources(130), electricity(85), supply(64), syndicates, pharmacy, azhar, ngos, publictenders, sports, education, politicalrights, senate, rent1977, landregistry, shariafees, adminprosecution, environment

## Run 2026-12-03 ~9:17-9:23
- 56b72f6 adminseizure 78
- 19945d1 mortgage 56 + gasmarket 56
- d0141de youthorgs 53
- d198138 uhi 72
- __SH2 total = 818 entries (penal __SH 537 separate)
NEXT: waterresources(130), electricity(85), supply(64), presssynd(122), engineerssynd(104), doctorssynd(80), pharmasynd(80), teacherssynd(85), pharmacy(96), azhar(127), ngos(106), publictenders(99), sports(103), education(93), politicalrights(76), senate(60), rent1977(88), landregistry(66), shariafees(71), adminprosecution(50), environment(114)

## Run 2026-12-03 ~9:25-9:33
- e26557e waterresources 130
- d71987f electricity 85
- 9f53830 supply (1945 decree) 64
- __SH2 total = 1097 entries
NEXT: presssynd(122), engineerssynd(104), doctorssynd(80), pharmasynd(80), teacherssynd(85), pharmacy(96), azhar(127), ngos(106), publictenders(99), sports(103), education(93), politicalrights(76), senate(60), rent1977(88), landregistry(66), shariafees(71), adminprosecution(50), environment(114)

## 2026-12-03 09:45 — pushes
- 51ad332 presssynd 121
- 384ec8f engineerssynd 104 + doctorssynd 80
- NEXT: pharmasynd (80) + teacherssynd (85) merged and committed this cycle

## 2026-12-03 push 2ccb184 — shariafees (قانون الرسوم أمام المحاكم الشرعية 91/1944)
- 71/71 articles, d/k/x only (fees/procedure law), keys `shariafees:<num>` including "55 مكررا", "55 مكررا « 1 »", "55 مكررا « 2 »".
- __SH2 13359 -> 13430.

## 2026-12-03 push 1ddcdbc — environment (قانون البيئة 4/1994)
- 114/114 articles. Arts 1-83 etc procedural d/k/x; penalty articles 54,72,84,84 مكرر,84 مكرر (1),85,86,86 مكرر,87,88,89,90,91,92,93,94,94 مكرر,95 use crime cards (s/m/o/r/n arrays + p).
- __SH2 13430 -> 13544.
- NEXT: laws with no sharh at all (see remaining list).

## 2026-12-03 commit 6e4ba40 — sewage (8), shops1954 (27), workeremergency (8), medprofessions (24)
- all rows; shops1954 arts 17, 18, 20 and workeremergency "إصدار السابعة" use crime cards; rest d/k/x.

## 2026-12-03 — childhoodcouncil (36), nbfimarkets (19), investmentfunds (36)
- all rows; investmentfunds arts 21-24 use crime cards; rest d/k/x.
- __SH2 13611 -> 13702.

## 2026-12-03 — workersabroad (5), cashless (13), exportguarantee (18), ipauthority (19), egyptfund (20)
- all rows; workersabroad "إصدار الثالثة" and cashless arts 7-8 use crime cards; rest d/k/x.
- __SH2 13702 -> 13777.

## 2026-12-03 — 24 small laws (50 + 35 articles)
- small_laws sweep: egyptianproducts, insurancecompanies, pilotagearish, l11_1996, l115_1993, l12_1992, l14_2000, l14_2018, l159_2023, l161_1997, l169_1998, l182_2020, l19_2023, l232_1996, l24_2023, l36_1992, l4_2000, l85_2000, l94_1996
- second group: waqf, researchers, policewelfare, landimprovement, l100_1987
- cards used for waqf 5, landimprovement "إصدار الثالثة" and "إصدار السادسة"; l100_1987 amounts flagged غير مؤكد (source unreadable).
- __SH2 13777 -> 13862.

## 2026-12-03 — 15 laws (99 articles)
- l212_1980, l3_1999, l83_2000, l147_1984, l216_2017 (drone law, cards on issue art 3), l29_1992, l3_1997, l5_1996, l208_1994, l4_1990 (cards on issue art 4), l5_1991, l18_1998, l204_1994, l7_1991, natsec.
- __SH2 13862 -> 13961.

## 2026-12-03 — l158_1981 (144) + l139_2021 (18 readable)
- l158_1981 Academy of Arts: full 144 articles, d/k/x only (no crime articles).
- l139_2021 medical emergencies fund: 158 of 176 articles are "غير متاح" in app.js; drafted the 18 readable ones (1-16, 8 مكرراً, 175).
- __SH2 13961 -> 14123.

## 2026-12-03 — police (142 of 143; art 73 missing from source)
- Full sharh for قانون هيئة الشرطة: ranks, appointment, seniority, reports, promotion, allowances, transfers, secondment, leave, duties, prohibitions, discipline (councils, appeal, lapse, erasure), reserve, end of service, pensions, other ranks, National Security sector, transitional provisions.
- __SH2 14123 -> 14265.

## 2026-12-03 — militarypension (131 articles)
- Law `militarypension` (قانون التقاعد والتأمين والمعاشات للقوات المسلحة): 131 of 131 articles have sharh, keyed `militarypension:<num>` in `__SH2`.
- Article 110 (penalties for false statements) written as a crime card set; the rest use d/k/x (pension law).
- All 131 source texts readable (art 47 is a one-line rule; arts 39 and 121 carry small unreadable markers but the substance is legible).
- `__SH2` store: 14,265 -> 14,396 entries. Coverage now 190 laws / 15,394 articles.

## 2026-12-03 — actorsynd (108 articles)
- Law `actorsynd` (نقابات واتحاد نقابات المهن التمثيلية والسينمائية والموسيقية 35/1978): 108 readable articles have sharh; 12 rows are placeholders ("هذه المادة غير متاحة في المصدر...") in the app's own source, so they were skipped, not invented.
- Article 5 مكرر (unlicensed practice) written as a crime card set; the rest d/k/x.
- `__SH2` store: 14,396 -> 14,504 entries.

## 2026-12-03 — appliedartssynd (114 articles)
- Law `appliedartssynd` (نقابة المهن الفنية التطبيقية 67/1974): all 114 readable articles have sharh (1 placeholder row skipped). No crime cards: arts 104 and 105 and إصدار 99 carry fines but the law is a syndicate law, so d/k/x used.
- DATA ISSUE: rows numbered `إصدار 99..104 من مواد الإصدار` in this law's list are the issue provisions of the Engineers' Syndicate law (66/1974), not this law. Sharh written from the text as it appears; flagged to parent.
- `__SH2` store: 14,504 -> 14,618 entries.

## 2026-12-03 — msme (101 articles)
- Law `msme` (تنمية المشروعات المتوسطة والصغيرة ومتناهية الصغر 152/2020): 101 readable articles have sharh; 12 placeholder rows skipped.
- Crime card sets for arts 104, 105, 106, 107; the rest d/k/x.
- `__SH2` store: 14,618 -> 14,719 entries.

## 2026-12-03 — prodcooperative (102 articles)
- Law `prodcooperative` (التعاون الإنتاجي 110/1975): 102 readable articles have sharh; 3 placeholder rows skipped.
- Crime card set for art 97 (false statements/hiding documents); art 96 (deeming staff public officials) written as d/k/x.
- `__SH2` store: 14,719 -> 14,821 entries.

## 2026-12-03 — l30_1992 (14) + l14_1990 (7)
- `l30_1992` (زيادة المعاشات 30/1992): only 14 of 121 rows have real text in the app source; all 14 covered.
- `l14_1990` (زيادة المعاشات 14/1990): only 7 of 118 rows have real text; all 7 covered.
- The rest of both laws are placeholder rows ("هذه المادة غير متاحة في المصدر...") in the app's own data, skipped rather than invented.
- `__SH2` store: 14,821 -> 14,842 entries.

## 2026-12-03 11:37 - designerssynd (نقابة مصممي الفنون التطبيقية)
- 100 sharh entries added (articles 1-101; article 100 is unavailable in source).
- Law fully covered: 100 of 101 registry articles.
- Count correction (this run): coverage is 196 of 300 laws, 16,086 of 19,866 articles (81%). Earlier "missing" list was wrong because it read sharh_batch_all.json only; big laws civil/crimproc/commercial/crimproc2025/civproc/maritime/penal are all live.

## 2026-12-03 11:39 - agrisynd (نقابة المهن الزراعية)
- 93 sharh entries added (articles 1-95; articles 5, 75, 93 unavailable in source).
- Remaining laws: 102. Articles remaining: ~3,587.

## 2026-12-03 11:41 - agricooperative (الجمعيات التعاونية الزراعية)
- 91 sharh entries added (articles 1-85 + 9 issue provisions; 3 rows unavailable).

## 2026-12-03 11:43 - statepropertyrent (تأجير أملاك الدولة الخاصة)
- 91 sharh entries added (91 readable rows).

## 2026-12-03 11:44 - l111_1980 (ضريبة الدمغة)
- 60 sharh entries added (60 readable of 105; 45 rows unavailable in source).

## 2026-12-03 11:47 - l45_1982 (السلك الدبلوماسي والقنصلي)
- 102 sharh entries added (102 readable of 104).

## 2026-12-03 11:49 - l123_1983 (تعاونيات الثروة المائية)
- 87 sharh entries added (87 readable of 89).

## 2026-12-03 11:50 - leasingfactoring (التأجير التمويلي والتخصيم)
- 88 sharh entries added (all 88 rows readable).

## 2026-12-03 11:56 - publicsector (هيئات القطاع العام وشركاته)
- 64 sharh entries added (64 readable of 81).

## 2026-12-03 12:02 - batch: tourismchambers, centraldepository, fineartistssynd
- tourismchambers 76 (all readable), centraldepository 72 of 74 (34, 40 unavailable), fineartistssynd 74 (all readable).
- Total +222 entries.

## 2026-12-03 12:05 - batch: publicbusiness, admincontrol, l209_1994 (physical therapy syndicate)
- publicbusiness 69 of 73 (22, 26, 29, 44 unavailable)
- admincontrol 67 of 70 (20, 48, 65 unavailable; 37, 54, 57, 60, 61, 70 partially unreadable - noted in entries)
- l209_1994 69 of 69

## 2026-12-03 12:07 - password gate + sufiorders sharh
- index.html: client-side password gate (SHA-256 hash in GATE_HASH, unlock kept in localStorage). Empty hash = gate inactive.
- pass.html: page that turns a chosen password into its SHA-256 code, so the password itself is never sent anywhere.
- sw.js cache bumped to legal-235038 so old cached index is replaced.
- sufiorders: 66 of 66 articles.
- Gate activated 2026-12-03 12:12 with the user's own password code (SHA-256 stored in GATE_HASH; password never stored).

## b35 — l71_2009 (قانون رعاية المريض النفسي 71/2009) — 66 مادة
- كل المواد مقروءة، لا يوجد «غير متاح».
- مواد الجرائم 44–50 بالكروت (فاعل/مادي/محل/نتيجة/معنوي) مع h:1 وp؛ المادة 44 مادة تمهيدية للإحالة.
- ملاحظة بيانات: مواد الإصدار 35 مكرراً (4) و(5) غير موجودة في المصدر، فلم تُشرح.

## b36 — l198_2014 (قانون الثروة المعدنية 198/2014) — 62 مادة
- كل المواد مقروءة. مواد الجرائم 42، 43، 43 مكررا، 44، 45 بالكروت مع h:1 وp.

## b37-b39
- militaryservice (قانون الخدمة العسكرية والوطنية 127/1980) — 61 مادة. مواد الجرائم 49، 50، 51، 52، 54 بالكروت.
- industriallicenses (تيسير إجراءات تراخيص المنشآت الصناعية 15/2017) — 55 مادة. مواد الجرائم 40، 41، 42، 46، 47، 48 بالكروت؛ 22 (الشهادة محرر رسمي) و43-45 و49 إجرائية.
- privateinstitutes (المعاهد العالية الخاصة 52/1970) — 54 مادة. المادة 14 جريمة (فتح بغير ترخيص) بالكروت.

## b40-b42
- cottontrade (تنظيم تجارة القطن في الداخل 19/1994) — 53 مادة. المادة 47 جريمة (مزاولة بغير قيد) بالكروت.
- l196_2008 (الضريبة على العقارات المبنية 196/2008) — 52 مادة. المادتان 30 و31 بالكروت؛ المادة 18 نصها في المصدر يظهر بند (د) فقط.
- contractorsunion (الاتحاد المصري لمقاولي التشييد والبناء 104/1992) — 50 مادة. المادة 46 جريمة بالكروت.

## b43-b45
- shipsafety (سلامة السفن، قواعد إصدار مرقمة) — 28 مادة مقروءة من 49؛ 21 نصها «غير متاح» في المصدر فلم تُشرح. مواد العقوبات: 20 مكررا، 24 مكررا، إصدار العشرون/الحادية والعشرون/الثانية والعشرون/الثالثة والعشرون/الرابعة والعشرون.
- l70_1964 (رسوم الشهر العقاري 70/1964) — 48 مادة (المادة 20 غير متاحة). المادة 35 جريمة بالكروت.
- foreignersentry (دخول وإقامة الأجانب 89/1960) — 39 مادة. المواد 38-43 بالكروت. المادة 6 ملغاة بالقانون 88/2005 وشرحها يبين ذلك.

## b46
- l93_2003 (رسوم ومقابل خدمات الطيران المدني 93/2003) — 44 مادة (المادة 7 غير متاحة). المادة 40 جريمة بالكروت.
- ppp (مشاركة القطاع الخاص 67/2010) — 44 مادة، لا جرائم. مفاتيح المكرر في قاعدة البيانات «3 مكررا» و«20 مكررا».
- cottonexporters (اتحاد مصدري الأقطان 106/1994) — 43 مادة، لا جرائم. المادة 24 تسوي أموال الاتحاد بالأموال العامة لتطبيق م119(د) عقوبات.

## b47
- govaccounting (المحاسبة الحكومية 127/1981) — 42 مادة (المادة 35 غير مقروءة). لا جرائم.
- consumerfinance (التمويل الاستهلاكي 17/2020) — 42 مادة. الجرائم 25، 26، 27، 28، 28 مكررا، 28 مكررا 1، 29 بالكروت؛ 30 و31 و32 أحكام مسئولية وتكميلية.
- policeacademy (أكاديمية الشرطة 91/1975) — 42 مادة. لا جرائم (تأديبية فقط). مفتاح المادة 15 مكرر 2 في قاعدة البيانات يحتوي سطرا جديدا: "15 مكررا\n2".
