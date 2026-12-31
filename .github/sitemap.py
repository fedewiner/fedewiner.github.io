"""Write sitemap.xml from the published pages. Standard library only.

Usage: python3 sitemap.py <site folder> [<app site folder> ...]
- A page is listed at its own canonical address. Pages marked noindex are left out.
- lastmod is the day the content last changed, read from the Git history. A new version number
  on a style sheet does not count as a change.
- priority and changefreq are left out, because Google ignores them.
Prints the addresses that are new or changed since the previous sitemap.
"""
import re
import subprocess
import sys
from html import escape
from pathlib import Path
from urllib.parse import urljoin


def git(folder, *args):
    return subprocess.run(["git", "-C", str(folder), *args], capture_output=True, text=True, check=True).stdout


def content(page):
    """The page without what changes on every build: head links, version numbers, script tags."""
    return re.sub(r"\?v=\d+|<script.*?</script>|\s+", "", page, flags=re.S)


def changed(folder, name):
    log = [line.split() for line in git(folder, "log", "--format=%H %cs", "--", name).splitlines()]
    now, day = content((folder / name).read_text(encoding="utf-8")), None
    for commit, date in log:
        old = subprocess.run(["git", "-C", str(folder), "show", f"{commit}:{name}"], capture_output=True, text=True)
        if old.returncode or content(old.stdout) != now:
            break
        day = date
    return day


def main():
    folders = [Path(f) for f in sys.argv[1:]]
    entries, dates = [], {}
    for folder in folders:
        pages = sorted((p for p in folder.rglob("*.html") if ".git" not in p.parts),
                       key=lambda p: (len(p.relative_to(folder).parts), p.name != "index.html", str(p)))
        for page in pages:
            text = page.read_text(encoding="utf-8")
            loc = re.search(r'<link rel="canonical" href="([^"]+)"', text)
            if not loc or re.search(r'<meta name="robots" content="[^"]*noindex', text):
                continue
            loc, day = loc.group(1), changed(folder, page.relative_to(folder).as_posix())
            image = re.search(r'<main.*?<img src="((?:\.\./)*images/(?:profile|[\w-]+-cover)[^"?]*)', text, re.S)
            dates[loc] = day
            entries.append(f"<url><loc>{escape(loc)}</loc>" + (f"<lastmod>{day}</lastmod>" if day else "")
                           + (f"<image:image><image:loc>{escape(urljoin(loc, image.group(1)))}</image:loc></image:image>" if image else "")
                           + "</url>\n")
    if not entries:
        sys.exit("no pages found, sitemap not written")
    target = folders[0] / "sitemap.xml"
    before = dict(re.findall(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", target.read_text(encoding="utf-8"))) if target.exists() else {}
    target.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
                      'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + "".join(entries) + "</urlset>\n", encoding="utf-8")
    print("\n".join(loc for loc, day in dates.items() if before.get(loc) != day))


if __name__ == "__main__":
    main()
