#!/usr/bin/env python3
"""Independent check of the table of contents and list of figures against the finished PDF.
  KEEP_BUILD=1 bash tools/offline-preview/run.sh        (or run the real build and keep .build/)
  python3 tools/verify-toc.py output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf
It reads the text of every PDF page (not the build's own bookkeeping) and checks that each heading and figure caption
listed in the contents appears on the page number the contents gives. Works on PDFs made by Chromium (Skia/PDF)."""
import html, re, sys, zlib

def pdf_pages(path):
    d = open(path, 'rb').read()
    objs = {int(m.group(1)): m.group(2) for m in re.finditer(rb'(\d+) 0 obj(.*?)endobj', d, re.S)}
    def stream(b):
        m = re.search(rb'stream\r?\n(.*)\r?\nendstream', b, re.S)
        if not m: return b''
        try: return zlib.decompress(m.group(1))
        except Exception: return m.group(1)
    cmaps = {}
    def cmap(n):
        if n in cmaps: return cmaps[n]
        t = stream(objs[n]).decode('latin1'); mp = {}
        for blk in re.findall(r'beginbfchar(.*?)endbfchar', t, re.S):
            for a, b in re.findall(r'<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>', blk): mp[int(a, 16)] = bytes.fromhex(b).decode('utf-16-be', 'replace')
        for blk in re.findall(r'beginbfrange(.*?)endbfrange', t, re.S):
            for a, b, c in re.findall(r'<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>', blk):
                for i in range(int(a, 16), int(b, 16) + 1): mp[i] = chr(int(c, 16) + i - int(a, 16))
        cmaps[n] = mp; return mp
    cat = [b for b in objs.values() if re.search(rb'/Type\s*/Catalog', b)][0]
    pages = []
    def walk(n):
        b = objs[n]
        if re.search(rb'/Type\s*/Pages(?![a-zA-Z])', b):
            for k in re.findall(rb'(\d+) 0 R', re.search(rb'/Kids\s*\[([^\]]*)\]', b).group(1)): walk(int(k))
        else: pages.append(n)
    walk(int(re.search(rb'/Pages\s+(\d+) 0 R', cat).group(1)))
    out = []
    for n in pages:
        b = objs[n]
        cs = re.search(rb'/Contents\s+(\d+) 0 R', b); arr = re.search(rb'/Contents\s*\[([^\]]*)\]', b)
        ids = [int(cs.group(1))] if cs else [int(x) for x in re.findall(rb'(\d+) 0 R', arr.group(1))]
        content = ''.join(stream(objs[i]).decode('latin1') for i in ids)
        res = re.search(rb'/Resources\s+(\d+) 0 R', b); rb_ = objs[int(res.group(1))] if res else b
        fonts = {k.decode(): int(v) for k, v in re.findall(rb'/(F\d+)\s+(\d+) 0 R', rb_)}
        txt, cur = [], None
        for tok in re.finditer(r'/(F\d+)\s+[\d.]+\s+Tf|<([0-9a-fA-F]+)>\s*Tj|\[(.*?)\]\s*TJ', content, re.S):
            if tok.group(1):
                f = fonts.get(tok.group(1)); df = re.search(rb'/ToUnicode\s+(\d+) 0 R', objs[f]) if f else None
                cur = int(df.group(1)) if df else None
            else:
                hexs = tok.group(2) or ''.join(re.findall(r'<([0-9a-fA-F]+)>', tok.group(3)))
                mp = cmap(cur) if cur else {}
                txt.append(''.join(mp.get(int(hexs[i:i + 4], 16), '?') for i in range(0, len(hexs), 4)))
        out.append(fold(re.sub(r'\s+', '', ''.join(txt))))
    return out

LIG = {'\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\u2010': '-', '\u2011': '-', '\u00ad': ''}
def fold(t):
    """PDF text stores 'fi', 'fl' and 'ff' as ligature glyphs, and section headings print in capitals, so compare folded text."""
    for k, v in LIG.items(): t = t.replace(k, v)
    return t.lower()
def contains(page, needle):
    """True if `needle` occurs in `page`. A '?' in the page is a ligature glyph (two or three letters) that the PDF
    did not map to text, so it may stand for any 1 to 3 characters of the needle."""
    def at(pi, ni):
        while ni < len(needle):
            if pi >= len(page): return False
            if page[pi] == '?':
                return any(at(pi + 1, ni + k) for k in (1, 2, 3) if ni + k <= len(needle))
            if page[pi] != needle[ni]: return False
            pi += 1; ni += 1
        return True
    first = needle[0]
    return any((page[i] == first or page[i] == '?') and at(i, 0) for i in range(len(page)))

norm = lambda s: fold(re.sub(r'\s+', '', html.unescape(re.sub(r'<[^>]+>', '', s))))

if __name__ == '__main__':
    pdf = sys.argv[1]; page_html = sys.argv[2] if len(sys.argv) > 2 else '.build/pdf-book.html'
    pages = pdf_pages(pdf)
    h = open(page_html, encoding='utf-8').read()
    toc = h[h.index('<section class="toc">'):h.index('</section>', h.index('<section class="toc">'))]
    rows = re.findall(r'<li class="(l\d|lf)"><a href="#([^"]+)"><span class="t">(.*?)</span><span class="dots"></span><span class="p">(\d+)</span>', toc, re.S)
    bad = 0; kinds = {}
    for kind, _id, title, pg in rows:
        pg = int(pg); t = norm(title)
        if kind == 'lf':
            num, cap = re.match(r'(figure[\d.]+)(.*)', t).groups()
            # a caption is printed as "Figure 2.4.3." followed by the caption text
            needle = (num + '.' + cap)[:34]
        else:
            needle = t[:34]
        ok = 0 < pg <= len(pages) and contains(pages[pg - 1], needle)
        kinds.setdefault(kind, [0, 0]); kinds[kind][0] += 1; kinds[kind][1] += 0 if ok else 1
        if not ok:
            bad += 1; where = [i + 1 for i, p in enumerate(pages) if contains(p, needle) and i + 1 > 5]
            print(f'  MISMATCH [{kind}] p.{pg}: {t[:60]}  | text found on pages {where[:3]}')
    names = {'l0': 'chapters', 'l1': 'topics', 'l2': 'subtopics', 'l3': 'sections', 'lf': 'figures'}
    print(f'{len(pages)} PDF pages. Checked ' + ', '.join(f'{n} {names[k]}' for k, (n, _) in sorted(kinds.items())) + f'. Mismatches: {bad}')
    sys.exit(1 if bad else 0)
