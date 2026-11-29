#!/usr/bin/env python3
"""Mechanical checks on one chapter's HTML source. Run:  python3 tools/audit-chapter.py src/chapters/NN-slug.html
Reports (does not fix):
  A  subtopics (H3) with no figure, and topics (H2) with no overview paragraph
  B  Mermaid constructs that commonly break the real renderer (cannot replace a real render)
  C  interview answers whose length is outside 200-340 words
  D  section numbers typed by hand instead of <a class="secref"|"numref">
  E  code files referenced by data-src that are missing, and files in code/NN-slug never embedded
  F  count of VERIFY markers
"""
import html, os, re, sys

path = sys.argv[1] if len(sys.argv) > 1 else None
if not path or not os.path.exists(path):
    sys.exit(__doc__)
s = open(path, encoding='utf-8').read()
txt = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip()
problems = 0

print('A. figures and overviews')
topic, cur, figs, order = None, None, {}, []
for m in re.finditer(r'<(h2|h3)([^>]*)>(.*?)</\1>|<figure class="diagram"', s, re.S):
    if m.group(0).startswith('<figure'):
        if cur: figs[cur] += 1
        continue
    tag, attrs, body = m.group(1), m.group(2), txt(m.group(3))
    if tag == 'h2':
        cur = None
        if 'class="part' in attrs: topic = None
        else: topic = body
    elif topic and 'class="q"' not in attrs:
        cur = body; figs[cur] = 0; order.append(cur)
nofig = [h for h in order if figs[h] == 0]
for h in nofig: print('  no figure under:', h)
for m in re.finditer(r'<h2(?![^>]*class="part)[^>]*>(.*?)</h2>\s*(<p class="overview">)?', s, re.S):
    if not m.group(2): print('  topic without overview:', txt(m.group(1))); problems += 1
problems += len(nofig)

print('B. Mermaid hazards')
n = 0
for i, m in enumerate(re.finditer(r'<pre class="mermaid">(.*?)</pre>', s, re.S), 1):
    lines = [l.strip() for l in html.unescape(m.group(1)).split('\n') if l.strip()]
    kind = lines[0].split()[0]
    for l in lines[1:]:
        issues = []
        if kind == 'sequenceDiagram' and ';' in l: issues.append('semicolon ends a statement')
        if kind == 'sequenceDiagram' and '#' in l: issues.append('# starts an entity code')
        if kind in ('flowchart', 'graph'):
            if re.search(r'\[[^"\]]*[()<>][^"\]]*\]', l): issues.append('unquoted special character in node label')
            if re.search(r'\|[^"|][^|]*[()<>;:,][^|]*\|', l): issues.append('unquoted special character in edge label')
            if re.search(r'^\s*(end|graph|style|class|default)\s*[\[({]', l): issues.append('reserved word as node id')
        if kind.startswith('stateDiagram') and ';' in l: issues.append('semicolon')
        if '`' in l: issues.append('backtick turns the label into markdown')
        if issues: n += 1; print(f'  diagram #{i}: {issues}: {l[:80]}')
problems += n
if not n: print('  none')

print('C. interview answers outside 200-340 words')
c = 0
for m in re.finditer(r'<h3 class="q">(Q\d+)\.[^<]*</h3>\s*<div class="answer">(.*?)</div>\s*</div>', s, re.S):
    w = len(txt(m.group(2)).split())
    if w < 200 or w > 340: c += 1; print(f'  {m.group(1)}: {w} words')
problems += c
if not c: print('  none')

print('D. hand-typed section numbers')
body = re.sub(r'<pre.*?</pre>|<code.*?</code>|<!--.*?-->|<a class="(?:sec|num)ref".*?</a>|<span class="std">.*?</span>', '', s, flags=re.S)   # span.std wraps a number from an external standard
prose = txt(body)
d = 0
for m in re.finditer(r'(?<![\w.\-])((?:section|Section)\s+\d+(?:\.\d+)+|\b\d+\.\d+\.\d+(?:\.\d+)?\b)', prose):
    before = prose[max(0, m.start() - 12):m.start()]
    if re.search(r'(PCI DSS|RFC|version|v)\s*$', before):
        continue                                           # a version number such as PCI DSS 4.0.1, not a section reference
    d += 1; print('  ', prose[max(0, m.start() - 40):m.end() + 20])
problems += d
if not d: print('  none')

print('E. code files')
base = os.path.basename(path)[:-5]
code_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(path)))), 'code', base)
ref = set(re.findall(r'data-src="[^/"]+/([^"]+)"', s))
have = {os.path.relpath(os.path.join(r, f), code_dir) for r, _, fs in os.walk(code_dir) for f in fs
        if f not in ('README.md', 'package.json', 'demo.html', 'lib.js')} if os.path.isdir(code_dir) else set()
print('  missing:', sorted(ref - have) or 'none', '| never embedded:', sorted(have - ref) or 'none')
problems += len(ref - have)

print('F. VERIFY markers:', len(re.findall('VERIFY', s)))
print('\nresult:', 'OK' if problems == 0 else f'{problems} item(s) to review')
sys.exit(1 if problems else 0)
