#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Parallel decree-heading extraction from gazette issue PDFs (local use).

Reads gazette/index.json, takes issues that still lack the `dp` flag, downloads
each issue PDF, runs pdftotext on the first pages, extracts decree headings and
merges them into the issue entry. Saves progress every SAVE items so it can be
stopped and resumed at any time.

Usage: python3 harvest_pdf.py <workers> <budget_seconds>
"""
import concurrent.futures as cf
import json
import os
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fetch import pdf_text, decisions_from_text  # noqa: E402

IDX = os.path.join(HERE, "index.json")
SAVE = 40
MAX_PDF_BYTES = 30 * 1024 * 1024
_lock = threading.Lock()


def too_big(url):
    """True when the PDF is larger than MAX_PDF_BYTES (kept for a later pass)."""
    import ssl
    import urllib.request
    ctx = ssl._create_unverified_context()
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0 (compatible; legal-assistant-gazette-indexer/1.0)"})
        r = urllib.request.urlopen(req, timeout=30, context=ctx)
        n = int(r.headers.get("Content-Length") or 0)
        return n > MAX_PDF_BYTES
    except Exception:  # noqa
        return False


def main(workers, budget):
    idx = json.load(open(IDX, encoding="utf-8"))
    issues = idx.get("issues") or []
    todo = [i for i in issues if i.get("id", "").startswith("sis:") and i.get("pdf") and i.get("dp") is None]
    sys.stderr.write("pending_pdfs=%d workers=%d\n" % (len(todo), workers))
    if not todo:
        print("nothing_pending")
        return
    t0 = time.time()
    done = [0]
    added = [0]

    def save():
        idx["issues"] = sorted(issues, key=lambda x: (x.get("date") or "", x["id"]), reverse=True)
        idx["updated"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        tmp = IDX + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(idx, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, IDX)

    def one(it):
        if too_big(it["pdf"]):
            it["dp"] = -2
            return 0
        txt = pdf_text(it["pdf"])
        if not txt:
            it["dp"] = -1
            return 0
        try:
            extra = decisions_from_text(txt)
        except Exception as e:  # noqa
            sys.stderr.write("PARSEERR %s %s\n" % (it["id"], e))
            it["dp"] = -1
            return 0
        have = {(d.get("category"), d.get("numbers"), d.get("year"), d.get("body"))
                for d in (it.get("decisions") or [])}
        merged = list(it.get("decisions") or [])
        n = 0
        for d in extra:
            k = (d["category"], d["numbers"], d["year"], d["body"])
            if k not in have:
                have.add(k)
                merged.append(d)
                n += 1
        it["decisions"] = merged
        it["dp"] = 1
        return n

    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(one, it): it for it in todo}
        for fut in cf.as_completed(futs):
            try:
                n = fut.result()
            except Exception as e:  # noqa
                sys.stderr.write("ITEMERR %s\n" % e)
                n = 0
            with _lock:
                done[0] += 1
                added[0] += n
                if done[0] % SAVE == 0:
                    save()
                    sys.stderr.write("  parsed %d (+%d decrees) %.0fs\n" % (done[0], added[0], time.time() - t0))
            if time.time() - t0 > budget:
                sys.stderr.write("budget reached\n")
                break
    save()
    print("parsed=%d new_decrees=%d" % (done[0], added[0]))


if __name__ == "__main__":
    main(int(sys.argv[1]), float(sys.argv[2]))
