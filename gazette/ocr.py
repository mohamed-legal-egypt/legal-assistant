#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""OCR decree headings from scanned gazette issues (1971-2021).

These issues are image-only PDFs: pdftotext returns nothing, so decree headings
have to be read with OCR. Everything produced here is marked `ocr: 1` on the
decree and `ocr: 1` on the issue, so the app can label it as lower accuracy.

Only lines that match the strict decree-heading pattern survive; anything else
is dropped rather than guessed.

Usage: python3 gazette/ocr.py [--maxitems N] [--pages N] [--workers N] [--until-year Y]
"""
import argparse
import concurrent.futures as cf
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import ssl

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from fetch import decisions_from_text, pdf_text  # noqa: E402

IDX = os.path.join(HERE, "index.json")
UA = "Mozilla/5.0 (compatible; legal-assistant-gazette-indexer/1.0; +https://mohamed-legal-egypt.github.io/legal-assistant/)"
CTX = ssl._create_unverified_context()
_lock = threading.Lock()
SAVE = 3


def arabic_ratio(s):
    letters = [c for c in s if c.isalpha()]
    if not letters:
        return 0.0
    ar = sum(1 for c in letters if "\u0600" <= c <= "\u06ff")
    return ar / len(letters)


def download(url, path):
    for i in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=180, context=CTX) as r, open(path, "wb") as f:
                shutil.copyfileobj(r, f)
            if os.path.getsize(path) > 1000:
                return True
        except Exception as e:  # noqa
            sys.stderr.write("DLERR %s -> %s\n" % (url[-40:], e))
            time.sleep(2)
    return False


def ocr_pdf(path, pages, tmpdir):
    """OCR the first `pages` pages and return the joined text."""
    try:
        subprocess.run(["pdftoppm", "-r", "150", "-scale-to", "1600", "-gray",
                        "-f", "1", "-l", str(pages), "-png", path,
                        os.path.join(tmpdir, "p")], capture_output=True, timeout=300)
    except Exception as e:  # noqa
        sys.stderr.write("PDFTOPPM %s\n" % e)
        return ""
    out = []
    for name in sorted(os.listdir(tmpdir)):
        if not name.endswith(".png"):
            continue
        try:
            env = dict(os.environ)
            env["OMP_THREAD_LIMIT"] = "1"
            r = subprocess.run(["tesseract", os.path.join(tmpdir, name), "stdout", "-l", "ara",
                                "--psm", "3", "-c", "preserve_interword_spaces=1"],
                               capture_output=True, timeout=150, env=env)
            out.append(r.stdout.decode("utf-8", "replace"))
        except Exception as e:  # noqa
            sys.stderr.write("TESS %s\n" % e)
        finally:
            try:
                os.unlink(os.path.join(tmpdir, name))
            except OSError:
                pass
    return "\n".join(out)


def clean_decrees(text, issue_year):
    """Strict filter: keep only heading-shaped lines, drop garbled ones."""
    keep = []
    for d in decisions_from_text(text):
        nums = (d.get("numbers") or "").strip()
        year = (d.get("year") or "").strip()
        body = (d.get("body") or "").strip()
        if not nums or not year.isdigit():
            continue
        if arabic_ratio(body) < 0.5:
            continue
        try:
            y = int(year)
        except ValueError:
            continue
        if y < 1950 or (issue_year and y > issue_year + 1):
            continue
        if len(nums) > 12:
            continue
        d["ocr"] = 1
        keep.append(d)
    return keep


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--maxitems", type=int, default=40)
    ap.add_argument("--pages", type=int, default=3)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--until-year", type=int, default=2021)
    ap.add_argument("--budget", type=float, default=6000.0)
    args = ap.parse_args()

    idx = json.load(open(IDX, encoding="utf-8"))
    issues = idx.get("issues") or []
    todo = []
    for it in issues:
        if not it.get("id", "").startswith("sis:") or not it.get("pdf"):
            continue
        if it.get("ocr"):
            continue
        yr = (it.get("date") or "")[:4]
        if not yr.isdigit() or int(yr) > args.until_year:
            continue
        # only issues that produced no decrees from the text layer
        if it.get("decisions"):
            continue
        todo.append(it)
    todo.sort(key=lambda x: x.get("date") or "", reverse=True)
    todo = todo[: args.maxitems]
    sys.stderr.write("ocr_queue=%d pages=%d workers=%d\n" % (len(todo), args.pages, args.workers))
    if not todo:
        print("nothing_to_ocr")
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
        tmpdir = tempfile.mkdtemp()
        pdfp = os.path.join(tmpdir, "issue.pdf")
        try:
            if not download(it["pdf"], pdfp):
                return -1, 0
            txt = ocr_pdf(pdfp, args.pages, tmpdir)
            if not txt.strip():
                return -2, 0
            yr = int((it.get("date") or "0")[:4] or 0)
            decs = clean_decrees(txt, yr)
            return 1, decs
        finally:
            shutil.rmtree(tmpdir, ignore_errors=True)

    with cf.ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
        futs = {ex.submit(one, it): it for it in todo}
        for fut in cf.as_completed(futs):
            it = futs[fut]
            try:
                status, decs = fut.result()
            except Exception as e:  # noqa
                sys.stderr.write("OCRERR %s -> %s\n" % (it["id"], e))
                status, decs = -3, []
            with _lock:
                if status == 1:
                    have = {(d.get("category"), d.get("numbers"), d.get("year"), d.get("body"))
                            for d in (it.get("decisions") or [])}
                    merged = list(it.get("decisions") or [])
                    for d in decs:
                        k = (d["category"], d["numbers"], d["year"], d["body"])
                        if k not in have:
                            have.add(k)
                            merged.append(d)
                            added[0] += 1
                    it["decisions"] = merged
                it["ocr"] = status
                it["ocrp"] = args.pages
                done[0] += 1
                sys.stderr.write("  #%d status=%s +%d decs %.0fs\n" % (done[0], status, added[0], time.time() - t0))
                if done[0] % SAVE == 0:
                    save()
                    sys.stderr.write("  ocr %d (+%d decrees) %.0fs\n" % (done[0], added[0], time.time() - t0))
            if time.time() - t0 > args.budget:
                sys.stderr.write("budget reached\n")
                break
    save()
    print("ocr_done=%d new_decrees=%d" % (done[0], added[0]))


if __name__ == "__main__":
    main()
