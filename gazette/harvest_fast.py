#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fast resumable harvester for the SIS gazette listing (local use).

  discover: walk discover pages for a query and append handles to a JSONL cache
  harvest:  fetch item pages for cached handles not yet in gazette/index.json

Usage:
  python3 harvest_fast.py discover "<query>" <series> <startpage> <endpage>
  python3 harvest_fast.py harvest <workers> <budget_seconds>
"""
import concurrent.futures as cf
import html
import json
import os
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request

BASE = "https://mediadr.sis.gov.eg"
UA = "Mozilla/5.0 (compatible; legal-assistant-gazette-indexer/1.0; +https://mohamed-legal-egypt.github.io/legal-assistant/)"
CTX = ssl._create_unverified_context()
HERE = os.path.dirname(os.path.abspath(__file__))
IDX = os.path.join(HERE, "index.json")
CACHE = "/tmp/handles.jsonl"
SLEEP = 1.0


def get(url, tries=3, timeout=90):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            return urllib.request.urlopen(req, timeout=timeout, context=CTX).read().decode("utf-8", "replace")
        except Exception as e:  # noqa
            last = e
            time.sleep(2 + 2 * i)
    sys.stderr.write("GETERR %s -> %s\n" % (url, last))
    return ""


def norm(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    return re.sub(r"\s+", " ", s).strip()


def discover(query, series, start, end):
    seen = set()
    if os.path.exists(CACHE):
        with open(CACHE, encoding="utf-8") as f:
            for line in f:
                try:
                    seen.add(json.loads(line)["h"])
                except Exception:  # noqa
                    pass
    out = open(CACHE, "a", encoding="utf-8")
    added = 0
    for p in range(start, end + 1):
        url = (BASE + "/discover?query=" + urllib.parse.quote(query) +
               "&sort_by=dc.date.issued_dt&order=desc&rpp=100&page=%d" % p)
        page = get(url)
        if not page:
            break
        chunks = re.split(r'(?=href="/handle/123456789/)', page)
        n = 0
        for ch in chunks[1:]:
            h = re.match(r'href="/handle/(123456789/\d+)"', ch)
            if not h:
                continue
            t = re.search(r"<h4>(.*?)</h4>", ch, re.S)
            d = re.search(r'<span class="date">([\d-]{8,10})</span>', ch)
            handle = h.group(1)
            if handle in seen:
                continue
            seen.add(handle)
            out.write(json.dumps({"h": handle, "t": norm(t.group(1)) if t else "", "d": d.group(1) if d else "",
                                  "s": series}, ensure_ascii=False) + "\n")
            added += 1
            n += 1
        out.flush()
        sys.stderr.write("discover %s page %d: +%d (total new %d)\n" % (series, p, n, added))
        if n == 0 and p > 1:
            break
        time.sleep(SLEEP)
    out.close()
    print("discovered_new=%d" % added)


def item_details(handle):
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
        href = html.unescape(m.group(1))
        out["images"].append(BASE + href if href.startswith("/") else href)
        if len(out["images"]) >= 2:
            break
    dm = re.search(r"التاريخ[^0-9]{0,40}(\d{4}-\d{2}-\d{2})", page)
    if not dm:
        dm = re.search(r'"(\d{4}-\d{2}-\d{2})"', page)
    if dm:
        out["date"] = dm.group(1)
    a = re.search(r'<div class="abstract">(.*?)</div>', page, re.S)
    out["summary"] = norm(a.group(1)) if a else ""
    if not out["summary"]:
        m = re.search(r"الخلاصة(.*?)</div>", page, re.S)
        if m:
            out["summary"] = norm(m.group(1))
    return out


def decisions_from_summary(summary):
    sys.path.insert(0, HERE)
    from fetch import decisions_from_summary as dfs
    return dfs(summary)


def harvest(workers, budget):
    idx = json.load(open(IDX, encoding="utf-8"))
    have = {i["id"]: i for i in idx.get("issues", [])}
    todo = []
    seen = set()
    with open(CACHE, encoding="utf-8") as f:
        for line in f:
            try:
                r = json.loads(line)
            except Exception:  # noqa
                continue
            iid = "sis:" + r["h"].split("/")[-1]
            if iid in have or iid in seen:
                continue
            seen.add(iid)
            todo.append((r["h"], r["t"], r["d"], r["s"], iid))
    sys.stderr.write("cached=%d new_to_fetch=%d\n" % (len(seen), len(todo)))
    if not todo:
        print("nothing_to_fetch")
        return
    t0 = time.time()
    done = 0
    lock_writes = 100

    def one(t):
        handle, title, date, series, iid = t
        det = item_details(handle)
        return {
            "id": iid, "source": series, "kind": "issue", "title": title,
            "date": det.get("date") or date, "url": BASE + "/handle/" + handle,
            "pdf": det["pdf"], "images": det["images"], "summary": det["summary"],
            "decisions": decisions_from_summary(det["summary"]),
        }

    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(one, t): t for t in todo}
        for fut in cf.as_completed(futs):
            try:
                ent = fut.result()
            except Exception as e:  # noqa
                sys.stderr.write("ITEMERR %s\n" % e)
                continue
            have[ent["id"]] = ent
            done += 1
            if done % lock_writes == 0:
                issues = sorted(have.values(), key=lambda x: (x.get("date") or "", x["id"]), reverse=True)
                idx["issues"] = issues
                idx["updated"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
                tmp = IDX + ".tmp"
                json.dump(idx, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
                os.replace(tmp, IDX)
                sys.stderr.write("  saved %d (%.0fs)\n" % (done, time.time() - t0))
            if time.time() - t0 > budget:
                sys.stderr.write("budget reached\n")
                break
    issues = sorted(have.values(), key=lambda x: (x.get("date") or "", x["id"]), reverse=True)
    idx["issues"] = issues
    idx["updated"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    tmp = IDX + ".tmp"
    json.dump(idx, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, IDX)
    dates = [i["date"] for i in issues if i.get("date")]
    print("fetched=%d issues=%d range=%s..%s" % (done, len(issues), min(dates) if dates else "-", max(dates) if dates else "-"))


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "discover":
        discover(sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]))
    elif mode == "harvest":
        harvest(int(sys.argv[2]), float(sys.argv[3]))
