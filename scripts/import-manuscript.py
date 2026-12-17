#!/usr/bin/env python3
"""Import the Threads of Meaning manuscript (weavers-town/threads-of-meaning) into src/content/book.

Usage: python3 scripts/import-manuscript.py /path/to/threads-of-meaning [pandoc]

Each manuscript file becomes one book entry. Pandoc renders citations (author-date, no
per-chapter bibliography; the full list is on /references/) and the repo's own
figure-numbers filter injects "Figure N". Figures are copied to public/images/book/.
Generated files carry a header comment; edit the manuscript, then re-run this script.
"""
import json, re, shutil, subprocess, sys
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "/workspace/tom-src").resolve()
PANDOC = sys.argv[2] if len(sys.argv) > 2 else "pandoc"
SITE = Path(__file__).resolve().parent.parent
OUT = SITE / "src/content/book"
IMG = SITE / "public/images/book"
M = SRC / "manuscript"

# (manuscript file, slug, label) in reading order (same order as scripts/publish.sh)
ENTRIES = [
    ("frontmatter/01-frontmatter.md", "readers-note", "Reader's Note"),
    ("frontmatter/04-preface.md", "preface", "Preface"),
    ("chapters/introduction.md", "introduction", "Introduction"),
] + [
    # Chapters 7-9 are unfinished drafts kept in the manuscript repo; they stay unpublished.
    (f"chapters/{p.name}", re.sub(r"^chapter-(\d)-", lambda m: m.group(1).zfill(2) + "-", p.stem), f"Chapter {re.match(r'chapter-(\d)', p.name).group(1)}")
    for p in sorted((M / "chapters").glob("chapter-*.md"), key=lambda p: int(re.match(r"chapter-(\d+)", p.name).group(1)))
    if not re.match(r"chapter-[789]-", p.name)
] + [
    ("backmatter/70-appendix-a-deeper-look-at-the-subatomic-foundations.md", "appendix-a-subatomic-foundations", "Appendix A"),
    ("backmatter/86-conclusion.md", "conclusion", "Conclusion"),
    ("backmatter/89-glossary.md", "glossary", "Glossary"),
]

def clean_source(text):
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r'<div style="page-break-(before|after): always;"></div>', "", text)
    text = re.sub(r"(?m)^\\newpage\s*$", "", text)
    return text

def title_of(text, label):
    h1 = re.search(r"(?m)^# (.+?)\s*(\{[^}]*\})?\s*$", text).group(1).strip()
    for prefix in ("Introduction: ", "Conclusion: ", "Appendix A: "):
        if h1.startswith(prefix):
            return h1[len(prefix):]
    return h1

def summary_of(md):
    for para in re.split(r"\n\s*\n", md):
        p = para.strip()
        if not p or p.startswith(("#", "<", "!", "|", "-", "*Figure", "**Figure", "Tree:", "[")):
            continue
        p = re.sub(r"\s+", " ", p)
        p = re.sub(r"\*\*?|_", "", p)
        p = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", p)
        m = re.match(r"(.+?[.?!])(\s|$)", p)
        s = (m.group(1) if m else p)
        return s if len(s) <= 260 else s[:257].rsplit(" ", 1)[0] + "…"
    return ""

def convert(path):
    raw = clean_source((M / path).read_text())
    cmd = [PANDOC, "-f", "markdown", "-t", "gfm", "--wrap=none", "--citeproc",
           f"--bibliography={M / 'references/references.bib'}",
           "--metadata=suppress-bibliography:true", "--metadata=link-citations:false",
           f"--lua-filter={SRC / 'scripts/figure-numbers-filter.lua'}"]
    out = subprocess.run(cmd, input=raw, capture_output=True, text=True, check=True)
    if out.stderr.strip():
        print(f"{path}: {out.stderr.strip()}", file=sys.stderr)
    md = out.stdout
    md = re.sub(r"(?m)\A\s*# .*\n+", "", md)  # title lives in frontmatter
    md = md.replace("](images/", "](/images/book/")
    return raw, md.strip() + "\n"

def main():
    IMG.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.md"):
        old.unlink()
    order = 0
    for path, slug, label in ENTRIES:
        raw, md = convert(path)
        title = title_of(raw, label)
        front = {"title": title, "chapter": order, "label": label, "summary": summary_of(md)}
        head = "---\n" + "".join(f"{k}: {json.dumps(v, ensure_ascii=False)}\n" for k, v in front.items()) + "---\n\n"
        note = f"<!-- Generated from threads-of-meaning/manuscript/{path} by scripts/import-manuscript.py. Edit the manuscript, not this file. -->\n\n"
        (OUT / f"{slug}.md").write_text(head + note + md)
        for img in re.findall(r"/images/book/([\w.-]+)", md):
            shutil.copy2(SRC / "images" / img, IMG / img)
        order += 1
        print(f"{order:2d} {slug}: {title}")
    # Full bibliography for /references/
    bib = subprocess.run([PANDOC, "-f", "markdown", "-t", "gfm", "--wrap=preserve", "--citeproc",
                          f"--bibliography={M / 'references/references.bib'}"],
                         input="---\nnocite: |\n  @*\n---\n", capture_output=True, text=True, check=True).stdout
    ref = SITE / "src/content/pages/references.md"
    ref.write_text('---\ntitle: "References"\ndescription: "Works cited in Threads of Meaning."\n---\n\n' + bib.strip() + "\n")

main()
