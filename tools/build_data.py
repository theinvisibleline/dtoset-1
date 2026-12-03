"""Build data/dtoset.json from the archived CSV files. The viewer reads only this JSON.
Run from the repository root: python3 tools/build_data.py"""
import csv, json, re, glob, os
PIECES = [
    ("LENS", "LENS", "The eyes", "Form decided"),
    ("PLEXUS", "PLEXUS", "The ears and the head", "Design proposal"),
    ("DERM", "DERM", "The skin", "Design proposal"),
    ("IPSE", "IPSE", "The hand and the voice", "Design proposal"),
    ("RATIO", "RATIO", "How the data come together", "Design proposal"),
    ("case", "Case", "How the set is kept and opened", "Design proposal"),
]
def year(key, title):
    m = re.search(r"\((\d{4})\)\s*\.?$", title) or re.search(r",\s*(\d{4})\s*$", title)
    if m: return int(m.group(1))
    m = re.match(r"[A-Za-z]+(\d{2})", key)
    if m:
        y = int(m.group(1)); return 2000 + y if y <= 30 else 1900 + y
    return None
def clean(title):
    return re.sub(r"\s*\(\d{4}\)\s*\.?$|,\s*\d{4}\s*$", "", title).strip()
papers = {}
for pid, name, role, status in PIECES:
    for r in csv.DictReader(open(f"bibliography/{pid}.csv", encoding="utf-8")):
        ident = r["doi_or_url"].strip()
        k = ident.lower()
        p = papers.setdefault(k, {"key": r["key"], "title": clean(r["title"]), "year": year(r["key"], r["title"]),
                                  "id": ident, "link": r["link"], "doi": ident if ident.startswith("10.") else "",
                                  "read_as": r["read_as"], "pieces": []})
        if pid not in p["pieces"]: p["pieces"].append(pid)
        if r["read_as"] == "full text": p["read_as"] = "full text"
        elif r["read_as"] and not p["read_as"]: p["read_as"] = r["read_as"]
searches = []
for r in csv.DictReader(open("deep-searches/deep-searches.csv", encoding="utf-8")):
    piece = {"case": "case"}.get(r["piece"], r["piece"])
    searches.append({"piece": piece, "topic": r["topic"], "completed": r["completed"]})
out = {"set": "Deep Time Orientation Set · DTOS I", "updated": "2026-12-02",
       "pieces": [{"id": p, "name": n, "role": ro, "status": s} for p, n, ro, s in PIECES],
       "papers": sorted(papers.values(), key=lambda x: x["key"].lower()), "searches": searches}
os.makedirs("data", exist_ok=True)
json.dump(out, open("data/dtoset.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out["papers"]), "papers,", len(searches), "searches")
