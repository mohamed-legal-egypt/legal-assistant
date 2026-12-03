#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Harvest فهرس الوقائع المصرية / القرارات from public, no-login sources and write
gazette/index.json (an index only: number, date, issuing body, title, source
link, PDF link). No full text is republished.

Sources (public, no login):
  * sis  - هيئة الاستعلامات DSpace (mediadr.sis.gov.eg) discover search for
           "الوقائع المصرية". Public items only.
  * ia   - archive.org advancedsearch for gazette volumes.

Usage: python3 gazette/fetch.py [--pages N] [--full]
  --pages N   how many discover pages (100 items each) to walk, default 30
  --full      re-fetch item pages for items already indexed (default: only new)
"""
import argparse
import concurrent.futures as cf
import html
import json
import os
import re
import sys
import time
import ssl
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request
import unicodedata

BASE = "https://mediadr.sis.gov.eg"
UA = "Mozilla/5.0 (compatible; legal-assistant-gazette-indexer/1.0; +https://mohamed-legal-egypt.github.io/legal-assistant/)"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "index.json")
SLEEP = 1.2

AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")

BIDI = dict.fromkeys(map(ord, "\u200e\u200f\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069"), None)


def clean_line(s):
    """Normalise one line of pdftotext output for Arabic matching."""
    s = unicodedata.normalize("NFKC", s or "").translate(BIDI).replace("\u0640", "")
    s = s.replace("\u06cc", "\u064a").replace("\u06a9", "\u0643")
    s = s.translate(AR_DIGITS)
    return re.sub(r"\s+", " ", s).strip()


def junk_title(t):
    """True for archive.org scans that are books about the gazette, not gazette issues."""
    n = (t or "").replace("\u06cc", "\u064a").replace("\u06a9", "\u0643").replace("_", " ")
    if "\u0641\u062a\u0627\u0648\u0649" in n or "\u0627\u0644\u0645\u0647\u062f\u064a\u0629" in n:
        return True
    if "\u062a\u0627\u0631\u064a\u062e" in n and "\u0639\u062f\u062f" not in n:
        return True
    if "\u0627\u0644\u0623\u0645\u0646 \u0627\u0644\u063a\u0630\u0627\u0626\u064a" in n:
        return True
    return False


def pdf_text(url, maxpages=20):
    """First pages of an issue PDF as text (public bitstream, no login)."""
    if not url or not shutil.which("pdftotext"):
        return ""
    for i in range(2):
        path = None
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            try:
                raw = urllib.request.urlopen(req, timeout=120, context=CTX).read()
            except Exception:
                raw = urllib.request.urlopen(req, timeout=120, context=CTX_NOVERIFY).read()
            if raw[:4] != b"%PDF":
                return ""
            with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
                f.write(raw)
                path = f.name
            out = subprocess.run(
                ["pdftotext", "-f", "1", "-l", str(maxpages), "-layout", path, "-"],
                capture_output=True, timeout=180).stdout.decode("utf-8", "replace")
            return out
        except Exception as e:  # noqa
            sys.stderr.write("PDFERR %s -> %s\n" % (url, e))
            time.sleep(2)
        finally:
            if path and os.path.exists(path):
                try:
                    os.unlink(path)
                except OSError:
                    pass
    return ""


RE_DEC = re.compile(r"^\u0642\u0631\u0627\u0631\s+(.{0,60}?)\s*(?:\u0631\u0642\u0645|\u0631\u0642\u0645\u0627|\u0628\u0631\u0642\u0645)\s*([\d][\d\s,\u060c\u0648\-]{0,30}?)\s*\u0644\u0633\u0646\u0629\s*(\d{4})")
RE_BODY = re.compile(r"^(\u0648\u0632\u0627\u0631\u0629|\u0645\u062d\u0627\u0641\u0638\u0629|\u0627\u0644\u0647\u064a\u0626\u0629|\u0647\u064a\u0626\u0629|\u062c\u0647\u0627\u0632|\u0645\u0635\u0644\u062d\u0629|\u0627\u0644\u0628\u0646\u0643|\u0627\u0644\u062c\u0627\u0645\u0639\u0629|\u0646\u0642\u0627\u0628\u0629|\u0623\u0643\u0627\u062f\u064a\u0645\u064a\u0629|\u0627\u0644\u0645\u062d\u0643\u0645\u0629|\u0627\u0644\u0646\u064a\u0627\u0628\u0629|\u0627\u0644\u0645\u0631\u0643\u0632|\u0645\u062f\u064a\u0631\u064a\u0629|\u0627\u0644\u0627\u062a\u062d\u0627\u062f)")


RE_NUM = re.compile(r"^(?:\u0642\u0631\u0627\u0631\s*)?(?:\u0631\u0642\u0645|\u0628\u0631\u0642\u0645)\s*([\d][\d\s,\u060c\u0648\-]{0,30}?)\s*\u0644\u0633\u0646\u0629\s*(\d{4})")
RE_HEAD_PRES = re.compile(r"\u0631\u0626\u064a\u0633\s+(?:\u062c\u0645\u0647\u0648\u0631\u064a\u0629|\u0627\u0644\u062c\u0645\u0647\u0648\u0631\u064a\u0629)")
RE_HEAD_CAB = re.compile(r"(?:\u0631\u0626\u064a\u0633\s+)?\u0645\u062c\u0644\u0633\s+\u0627\u0644\u0648\u0632\u0631\u0627\u0621")
PRES_NAME = "\u0631\u0626\u064a\u0633 \u0627\u0644\u062c\u0645\u0647\u0648\u0631\u064a\u0629"
CAB_NAME = "\u0631\u0626\u064a\u0633 \u0645\u062c\u0644\u0633 \u0627\u0644\u0648\u0632\u0631\u0627\u0621"
GEN_NAME = "\u0642\u0631\u0627\u0631"


def decisions_from_text(text):
    """Decree headings from the issue PDF text: presidential, cabinet, ministerial.

    Section headings ("\u0642\u0631\u0627\u0631 \u0631\u0626\u064a\u0633 \u062c\u0645\u0647\u0648\u0631\u064a\u0629 \u0645\u0635\u0631 \u0627\u0644\u0639\u0631\u0628\u064a\u0629") carry the type for the decree numbers that follow
    them, so a heading sets the category for the next few lines.
    """
    res = []
    seen = set()
    body = ""
    ctx = ""
    ctx_age = 99
    for raw in (text or "").splitlines():
        ln = clean_line(raw)
        if not ln or len(ln) > 160:
            continue
        ctx_age += 1
        if ln.startswith("\u0648\u0639\u0644\u0649") or "\u0648\u0639\u0644\u0649 \u0627\u0644" in ln:
            continue
        if len(ln) <= 80:
            if RE_HEAD_PRES.search(ln):
                ctx, ctx_age = "presidential", 0
            elif RE_HEAD_CAB.search(ln):
                ctx, ctx_age = "cabinet", 0
        m = RE_DEC.match(ln)
        g = None
        if m:
            g = (m.group(1).strip(), m.group(2), m.group(3))
        else:
            m2 = RE_NUM.match(ln) if ctx_age <= 2 else None
            if m2:
                g = ("", m2.group(1), m2.group(2))
        if g:
            head, nums, year = g
            nums = re.sub(r"\s+", "", nums)
            if not nums or not year:
                continue
            cat = "ministerial"
            name = re.sub(r"\s+", " ", body or head).strip()
            if RE_HEAD_PRES.search(ln):
                cat, name = "presidential", PRES_NAME
            elif RE_HEAD_CAB.search(ln):
                cat, name = "cabinet", CAB_NAME
            elif ctx and ctx_age <= 4 and not RE_BODY.match(name):
                cat = ctx
                name = PRES_NAME if ctx == "presidential" else CAB_NAME
            if RE_BODY.match(name):
                cat = "ministerial"
            name = name.strip(" \u061f:\u060c.-")
            if len(name) < 3:
                name = GEN_NAME
            key = (cat, nums, year)
            if key in seen:
                continue
            seen.add(key)
            res.append({"body": name[:70], "numbers": nums, "year": year, "category": cat})
            continue
        if RE_BODY.match(ln) and "\u0631\u0642\u0645" not in ln and 3 < len(ln) < 90:
            body = ln
    return res[:120]


CTX = ssl.create_default_context()
CTX_NOVERIFY = ssl._create_unverified_context()  # sis.gov.eg serves an incomplete chain


def get(url, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ar,en"})
            try:
                r = urllib.request.urlopen(req, timeout=45, context=CTX)
            except Exception:
                # sis.gov.eg serves an incomplete chain; retry without verification
                r = urllib.request.urlopen(req, timeout=45, context=CTX_NOVERIFY)
            with r:
                raw = r.read()
            return raw.decode("utf-8", "replace")
        except Exception as e:  # noqa
            if i == tries - 1:
                sys.stderr.write("ERR %s -> %s\n" % (url, e))
                return ""
            time.sleep(3 * (i + 1))
    return ""


def norm(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()


def discover_pages(pages, query="\u0627\u0644\u0648\u0642\u0627\u0626\u0639 \u0627\u0644\u0645\u0635\u0631\u064a\u0629", start_page=1):
    """Yield (handle, title, date) from the SIS discover listing."""
    seen = set()
    for p in range(start_page, start_page + pages):
        url = (BASE + "/discover?query=" + urllib.parse.quote(query) +
               "&sort_by=dc.date.issued_dt&order=desc&rpp=100&page=%d" % p)
        page = get(url)
        if not page:
            break
        chunks = page.split('class="appCard')
        found = 0
        for ch in chunks[1:]:
            m = re.search(r'href="/handle/(123456789/\d+)"', ch)
            if not m:
                continue
            handle = m.group(1)
            t = re.search(r"<h4>(.*?)</h4>", ch, re.S)
            title = norm(t.group(1)) if t else ""
            d = re.search(r'<span class="date">([\d-]{8,10})</span>', ch)
            date = d.group(1) if d else ""
            if not title:
                continue
            if handle in seen:
                continue
            seen.add(handle)
            found += 1
            yield handle, title, date
        sys.stderr.write("%s page %d: %d items\n" % (query[:14], p, found))
        if found == 0:
            break
        time.sleep(SLEEP)


def harvest_series(have, pages, query, source_name, maxitems, workers, full=False, title_ok=None):
    """Walk the discover listing and fetch new item pages in parallel."""
    todo = []
    for handle, title, date in discover_pages(pages, query):
        if title_ok and not title_ok(title):
            continue
        iid = "sis:" + handle.split("/")[-1]
        if iid in have and not full:
            continue
        todo.append((handle, title, date, iid))
        if len(todo) >= maxitems:
            break
    if not todo:
        return 0
    sys.stderr.write("%s: fetching %d new items with %d workers\n" % (source_name, len(todo), workers))

    def one(t):
        handle, title, date, iid = t
        try:
            det = item_details(handle)
        except Exception as e:  # noqa
            sys.stderr.write("ITEMERR %s -> %s\n" % (handle, e))
            det = {"pdf": "", "summary": "", "images": [], "date": ""}
        time.sleep(0.15)
        return {
            "id": iid,
            "source": source_name,
            "kind": "issue",
            "title": title,
            "date": det.get("date") or date,
            "url": BASE + "/handle/" + handle,
            "pdf": det["pdf"],
            "images": det["images"],
            "summary": det["summary"],
            "decisions": decisions_from_summary(det["summary"]),
        }

    added = 0
    with cf.ThreadPoolExecutor(max_workers=max(1, workers)) as ex:
        for ent in ex.map(one, todo):
            have[ent["id"]] = ent
            added += 1
            if added % 100 == 0:
                sys.stderr.write("  ... %d fetched\n" % added)
    return added


def item_details(handle):
    """PDF bitstream + abstract summary + cover image from a public item page."""
    page = get(BASE + "/handle/" + handle)
    out = {"pdf": "", "summary": "", "images": [], "date": ""}
    if not page:
        return out
    for m in re.finditer(r'href="(/bitstream/handle/%s/[^"]+?)"[^>]*>' % re.escape(handle), page):
        href = html.unescape(m.group(1))
        if href.lower().endswith(".pdf") or ".pdf?" in href.lower():
            out["pdf"] = BASE + href if href.startswith("/") else href
            break
    for m in re.finditer(r'src="(/bitstream/handle/%s/[^"]+?\.(?:jpg|jpeg|png)[^"]*)"' % re.escape(handle), page):
        u = BASE + html.unescape(m.group(1))
        if u not in out["images"]:
            out["images"].append(u)
    dm = re.search(r"التاريخ[^0-9]{0,40}(\d{4}-\d{2}-\d{2})", page)
    if not dm:
        dm = re.search(r'"(\d{4}-\d{2}-\d{2})"', page)
    if dm:
        out["date"] = dm.group(1)
    a = re.search(r'<div class="abstract">(.*?)</div>', page, re.S)
    if a:
        out["summary"] = norm(a.group(1))[:4000]
    if not out["summary"]:
        m = re.search(r"الخلاصة(.*?)</div>", page, re.S)
        if m:
            out["summary"] = norm(m.group(1))[:4000]
    return out


DEC = re.compile(
    r"([\u0600-\u06FF][\u0600-\u06FF\s\.\(\)]{2,60}?)\s*[-–—]\s*"
    r"([\d٠-٩]+(?:\s*(?:الى|إلى|و|,|،)\s*[\d٠-٩]+)*)\s*لسنة\s*([\d٠-٩]{4})"
)


def decisions_from_summary(summary):
    res = []
    for m in DEC.finditer(summary):
        body = norm(m.group(1))
        nums = re.sub(r"\s+", "", m.group(2).translate(AR_DIGITS))
        year = m.group(3).translate(AR_DIGITS)
        if len(body) < 3:
            continue
        cat = "ministerial"
        if "رئيس الجمهورية" in body:
            cat = "presidential"
        elif "رئيس مجلس الوزراء" in body or "مجلس الوزراء" in body:
            cat = "cabinet"
        res.append({"body": body, "numbers": nums, "year": year, "category": cat})
    return res[:60]


def ia_items():
    q = urllib.parse.quote('title:("الوقائع المصرية")')
    url = ("https://archive.org/advancedsearch.php?q=" + q +
           "&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=date&fl%5B%5D=year"
           "&rows=200&page=1&output=json")
    txt = get(url)
    if not txt:
        return []
    try:
        docs = json.loads(txt)["response"]["docs"]
    except Exception:
        return []
    out = []
    for d in docs:
        t = d.get("title") or ""
        if isinstance(t, list):
            t = t[0]
        if "الوقائع المصرية" not in t or junk_title(t):
            continue
        ident = d.get("identifier")
        if not ident:
            continue
        date = (d.get("date") or "")[:10]
        out.append({
            "id": "ia:" + ident,
            "source": "archive.org",
            "kind": "issue",
            "title": t,
            "date": date,
            "url": "https://archive.org/details/" + ident,
            "pdf": "https://archive.org/download/%s/%s.pdf" % (ident, ident),
            "images": [],
            "summary": "",
            "decisions": [],
        })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pages", type=int, default=20)
    ap.add_argument("--maxitems", type=int, default=400, help="new item pages to fetch per run")
    ap.add_argument("--decpdf", type=int, default=120, help="issue PDFs to text-parse per run")
    ap.add_argument("--ogpages", type=int, default=25, help="discover pages for the Official Gazette (OG) series")
    ap.add_argument("--ogitems", type=int, default=200, help="new OG items to index per run")
    ap.add_argument("--workers", type=int, default=4, help="parallel item-page fetchers")
    ap.add_argument("--full", action="store_true")
    args = ap.parse_args()

    idx = {"updated": "", "sources": {}, "issues": [], "decisions": []}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            idx = json.load(f)
    have = {i["id"]: i for i in idx.get("issues", [])}
    before = len(have)
    added = 0

    added += harvest_series(have, args.pages, "\u0627\u0644\u0648\u0642\u0627\u0626\u0639 \u0627\u0644\u0645\u0635\u0631\u064a\u0629",
                            "\u0647\u064a\u0626\u0629 \u0627\u0644\u0627\u0633\u062a\u0639\u0644\u0627\u0645\u0627\u062a",
                            args.maxitems, args.workers, args.full)

    # Official Gazette (\u0627\u0644\u062c\u0631\u064a\u062f\u0629 \u0627\u0644\u0631\u0633\u0645\u064a\u0629) series: the issues that carry presidential and cabinet decrees
    RE_OG = re.compile(r"\u0627\u0644\u062c\u0631\u064a\u062f\u0629\s+\u0627\u0644\u0631\u0633\u0645\u064a\u0629")
    og_added = harvest_series(have, args.ogpages, "\u0627\u0644\u062c\u0631\u064a\u062f\u0629 \u0627\u0644\u0631\u0633\u0645\u064a\u0629",
                              "\u0627\u0644\u062c\u0631\u064a\u062f\u0629 \u0627\u0644\u0631\u0633\u0645\u064a\u0629",
                              args.ogitems, args.workers, args.full, title_ok=lambda t: bool(RE_OG.search(t)))
    added += og_added
    sys.stderr.write("og added %d\n" % og_added)

    # decree headings from issue PDFs, newest first, capped per run
    pdfdone = 0
    for it in sorted(have.values(), key=lambda x: (x.get("date") or "", x["id"]), reverse=True):
        if pdfdone >= args.decpdf:
            break
        if it.get("dp") or not it.get("pdf") or not it["id"].startswith("sis:"):
            continue
        txt = pdf_text(it["pdf"])
        if not txt:
            it["dp"] = -1
            pdfdone += 1
            continue
        extra = decisions_from_text(txt)
        have_dec = {(d.get("category"), d.get("numbers"), d.get("year"), d.get("body")) for d in (it.get("decisions") or [])}
        merged = list(it.get("decisions") or [])
        for d in extra:
            k = (d["category"], d["numbers"], d["year"], d["body"])
            if k not in have_dec:
                have_dec.add(k)
                merged.append(d)
        it["decisions"] = merged
        it["dp"] = 1
        pdfdone += 1
        time.sleep(0.3)

    for it in ia_items():
        yr = (it.get("date") or "")[:4]
        if not (yr.isdigit() and int(yr) <= 1950):
            continue  # recent archive.org hits are noise; keep only historical scans
        if it["id"] not in have:
            have[it["id"]] = it
            added += 1

    def _hist(v):
        yr = (v.get("date") or "")[:4]
        return yr.isdigit() and int(yr) <= 1950
    have = {k: v for k, v in have.items()
            if not junk_title(v.get("title") or "") and (not k.startswith("ia:") or _hist(v))}
    issues = sorted(have.values(), key=lambda x: (x.get("date") or "", x["id"]), reverse=True)
    decs = []
    for it in issues:
        for d in it.get("decisions") or []:
            if d.get("category") == "presidential":
                try:
                    _iy = int((it.get("date") or "")[:4]); _dy = int(d.get("year") or 0)
                    if _iy and _dy and _iy - _dy > 3:
                        continue  # preamble citation of an old decree, not a decree in this issue
                except ValueError:
                    pass
            e = dict(d)
            e["issue"] = it["id"]
            e["date"] = it.get("date", "")
            e["url"] = it.get("url", "")
            e["pdf"] = it.get("pdf", "")
            decs.append(e)

    idx["updated"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    idx["issues"] = issues
    idx["decisions"] = decs
    idx["sources"] = {
        "sis": sum(1 for i in issues if i["id"].startswith("sis:")),
        "archive_org": sum(1 for i in issues if i["id"].startswith("ia:")),
        "decisions": len(decs),
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, separators=(",", ":"))
    dates = [i["date"] for i in issues if i.get("date")]
    cats = {}
    for d in decs:
        cats[d.get("category")] = cats.get(d.get("category"), 0) + 1
    print("cats=%s" % cats)
    print("issues=%d (before %d, added %d) decisions=%d range=%s..%s" %
          (len(issues), before, added, len(decs),
           min(dates) if dates else "-", max(dates) if dates else "-"))


if __name__ == "__main__":
    main()
