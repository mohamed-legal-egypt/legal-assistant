#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
تحديث فهرس الجريدة من مصادر عامة بديلة عن SIS:
  * dspace  - أرشيف المطابع الأميرية (dspace.id.com.eg) واجهة JSON عامة: العدد + التاريخ + النوع + PDF
  * alamiria - موقع الهيئة (alamiria.com) الصفحة الرئيسية: آخر عدد لكل سلسلة + قراراته
يكتب النتيجة داخل gazette/index.json مع بلوك freshness يوضح وقت التشغيل وآخر تاريخ لكل مصدر.
لا نصوص كاملة تُنشر؛ عناوين وأرقام وتواريخ وروابط فقط.
"""
import json, os, re, ssl, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "index.json")
CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (compatible; legal-assistant-gazette-indexer/1.0; +https://mohamed-legal-egypt.github.io/legal-assistant/)"


def get(url, timeout=60, json_mode=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json" if json_mode else "text/html"})
    raw = urllib.request.urlopen(req, timeout=timeout, context=CTX).read()
    return json.loads(raw.decode("utf-8", "replace")) if json_mode else raw.decode("utf-8", "replace")


def strip_tags(s):
    s = re.sub(r"<script.*?</script>", " ", s, flags=re.S)
    s = re.sub(r"<style.*?</style>", " ", s, flags=re.S)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", s).strip()


# ---------- dspace ----------
DS = "https://dspace.id.com.eg"


def ds_search(query, size=40):
    u = (DS + "/server/api/discover/search/objects?query=" + urllib.parse.quote(query) +
         "&sort=dc.date.issued%2CDESC&size=" + str(size))
    d = get(u, json_mode=True)
    sr = d.get("_embedded", {}).get("searchResult", {})
    out = []
    for o in sr.get("_embedded", {}).get("objects", []):
        it = o.get("_embedded", {}).get("indexableObject", {})
        md = it.get("metadata", {})
        g = lambda k: (md.get(k) or [{}])[0].get("value")
        if not it.get("uuid"):
            continue
        out.append({"uuid": it["uuid"], "date": g("dc.date.issued"), "title": g("dc.title") or "",
                    "type": g("dc.type") or "", "abstract": g("dc.description.abstract") or "",
                    "publisher": g("dc.publisher") or "", "uri": g("dc.identifier.uri") or ""})
    return out


def ds_pdf(uuid):
    try:
        b = get(DS + "/server/api/core/items/%s/bundles" % uuid, json_mode=True)
        for bun in b.get("_embedded", {}).get("bundles", []):
            if bun.get("name") != "ORIGINAL":
                continue
            href = bun.get("_links", {}).get("bitstreams", {}).get("href")
            if not href:
                continue
            bs = get(href, json_mode=True)
            for x in bs.get("_embedded", {}).get("bitstreams", []):
                c = x.get("_links", {}).get("content", {}).get("href")
                if c:
                    return c
    except Exception:
        pass
    return ""


def series_of(title, typ):
    t = title or ""
    if "الوقائع" in t:
        return "waqai"
    if "الجريدة" in t:
        return "official"
    return "waqai" if "Supplement" in (typ or "") else "official"


def edition_of(title):
    t = title or ""
    for k in ("ملحق", "تابع", "أصلي", "اصلى", "مكرر"):
        if k in t:
            return "مكرر" if k == "مكرر" else ("أصلي" if k in ("أصلي", "اصلى") else k)
    return "أصلي"


def number_of(title):
    m = re.search(r"العدد\s*([0-9٠-٩]+)", title or "")
    return m.group(1).translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")) if m else ""


# ---------- alamiria ----------
AM = "https://alamiria.com/Sec/Home"
SERIES_NAME = {"official": "الجريدة الرسمية", "waqai": "الوقائع المصرية"}


def am_home():
    html = get(AM)
    out = []
    for m in re.finditer(r'<h3 id="ContentPlaceHolder1_(?:Garidatitle|Wtitle)"[^>]*>(.*?)</h3>(.*?)(?=<div class="col-lg-6 col-sm-12"|<div class="row">\s*<a href="\.\./Sec/DailyProd|$)', html, re.S):
        head = strip_tags(m.group(1))
        block = m.group(2)
        mm = re.search(r"(الجريدة الرسمية|الوقائع المصرية)\s*\|\s*العدد رقم\s*([0-9٠-٩]+)\s*(\S+)\s*\|\s*بتاريخ\s*([0-9]{1,2}/[0-9]{1,2}/[0-9]{4})", head)
        if not mm:
            continue
        name, num, ed, dt = mm.group(1), mm.group(2), mm.group(3), mm.group(4)
        d, mo, y = dt.split("/")
        iso = "%s-%02d-%02d" % (y, int(mo), int(d))
        decs = []
        for p in re.finditer(r'<h5 class="panel-title">(.*?)<span.*?</h5>(.*?)نص القرار', block, re.S):
            ttl = strip_tags(p.group(1))
            body = strip_tags(p.group(2))
            link = re.search(r'TashTxt\.aspx\?id=([^"&]+)', block[p.start():p.end() + 400])
            decs.append({"title": ttl, "summary": body[:400], "tash": link.group(1) if link else ""})
        dp = re.search(r'DailyProd\.aspx\?idG=([^"&]+)', block)
        out.append({"series": "official" if "الجريدة" in name else "waqai",
                    "number": num.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")),
                    "edition": "تابع" if "تابع" in ed else ("أصلي" if ("صلى" in ed or "أصلي" in ed) else ed),
                    "date": iso, "decisions": decs,
                    "dp": ("https://alamiria.com/Sec/DailyProd.aspx?idG=" + dp.group(1)) if dp else ""})
    return out


def cat_of(title):
    if "رئيس الجمهورية" in title:
        return "presidential"
    if "مجلس الوزراء" in title:
        return "cabinet"
    return "ministerial"


def body_of(title):
    return re.sub(r"\s*قرار.*$", "", title).strip() or title


def nums_of(title):
    m = re.search(r"رقم\s*([0-9]+)\s*ل\s*سنة\s*([0-9]{4})", title)
    return (m.group(1), m.group(2)) if m else ("", "")


def main():
    data = json.load(open(OUT, encoding="utf-8"))
    issues, decisions = data["issues"], data["decisions"]
    have_issue = {i["id"] for i in issues}
    have_dec = {(d.get("issue"), d.get("category"), d.get("numbers")) for d in decisions}
    max_date = max((i.get("date") or "") for i in issues)
    run_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    log = {"run_at": run_at, "added": {"issues": 0, "decisions": 0}}

    # 1) dspace: كل عدد جديد (أحدث من آخر تاريخ عندنا) مع PDF
    try:
        found = []
        for q in ("الجريدة الرسمية", "الوقائع المصرية"):
            found += ds_search(q)
        seen = set()
        for it in found:
            if not it["date"] or it["date"] < max_date or it["uuid"] in seen:
                continue
            seen.add(it["uuid"])
            iid = "ds:" + it["uuid"]
            if iid in have_issue:
                continue
            pdf = ds_pdf(it["uuid"])
            ser, num = series_of(it["title"], it["type"]), number_of(it["title"])
            same = [x for x in issues if x.get("date") == it["date"] and x.get("series") == ser
                    and x.get("number") == num and not x.get("pdf")]
            if same:
                same[0]["pdf"] = pdf
                same[0]["ds"] = iid
                log["added"].setdefault("pdf_links", 0)
                log["added"]["pdf_links"] += 1
                continue
            issues.append({"id": iid, "source": "أرشيف المطابع الأميرية", "kind": "issue",
                           "title": it["title"], "date": it["date"],
                           "url": it["uri"] or (DS + "/items/" + it["uuid"]), "pdf": pdf,
                           "series": ser, "number": num, "edition": edition_of(it["title"]),
                           "summary": it["abstract"], "decisions": [], "dp": ""})
            have_issue.add(iid)
            log["added"]["issues"] += 1
        log["dspace_ok"] = True
        log["dspace_latest"] = max([i["date"] for i in issues if i["id"].startswith("ds:")] or [""])
    except Exception as e:
        log["dspace_ok"] = False
        log["dspace_error"] = str(e)[:200]

    # 2) alamiria: آخر عدد لكل سلسلة + قراراته
    try:
        am = am_home()
        for a in am:
            iid = "alm:%s:%s:%s" % (a["series"], a["number"], a["date"])
            if iid not in have_issue:
                issues.append({"id": iid, "source": "هيئة المطابع الأميرية", "kind": "issue",
                               "title": "%s | العدد رقم %s %s | بتاريخ %s" % (
                                   SERIES_NAME[a["series"]], a["number"], a["edition"], a["date"]),
                               "date": a["date"], "url": a["dp"] or AM, "pdf": "",
                               "series": a["series"], "number": a["number"], "edition": a["edition"],
                               "summary": "", "decisions": [], "dp": a["dp"]})
                have_issue.add(iid)
                log["added"]["issues"] += 1
            for d in a["decisions"]:
                cat = cat_of(d["title"])
                num, yr = nums_of(d["title"])
                key = (iid, cat, num)
                if key in have_dec:
                    continue
                decisions.append({"body": body_of(d["title"]), "numbers": num, "year": yr,
                                  "category": cat, "issue": iid, "date": a["date"],
                                  "title": d["title"], "summary": d["summary"],
                                  "url": ("https://alamiria.com/Sec/TashTxt.aspx?id=" + d["tash"]) if d["tash"] else a["dp"],
                                  "pdf": "", "source": "هيئة المطابع الأميرية"})
                have_dec.add(key)
                log["added"]["decisions"] += 1
        log["alamiria_ok"] = True
        log["alamiria"] = [{"series": a["series"], "number": a["number"], "edition": a["edition"],
                            "date": a["date"], "decisions": len(a["decisions"])} for a in am]
    except Exception as e:
        log["alamiria_ok"] = False
        log["alamiria_error"] = str(e)[:200]

    # 3) بلوك freshness
    def latest_issue(series):
        xs = [i["date"] for i in issues if i.get("series") == series and i.get("date")]
        return max(xs) if xs else ""

    def latest_dec(cat):
        xs = [d["date"] for d in decisions if d.get("category") == cat and d.get("date")]
        return max(xs) if xs else ""

    log["latest"] = {
        "issue_official": latest_issue("official"),
        "issue_waqai": latest_issue("waqai"),
        "issue_any": max((i.get("date") or "") for i in issues),
        "decision_presidential": latest_dec("presidential"),
        "decision_cabinet": latest_dec("cabinet"),
        "decision_ministerial": latest_dec("ministerial"),
        "decision_any": max((d.get("date") or "") for d in decisions),
    }
    log["counts"] = {"issues": len(issues), "decisions": len(decisions)}
    data["updated"] = run_at
    data["freshness"] = log
    data["issues"] = issues
    data["decisions"] = decisions
    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(json.dumps(log, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
