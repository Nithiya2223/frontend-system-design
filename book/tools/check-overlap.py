#!/usr/bin/env python3
"""Find prose that one chapter repeats from another.  python3 tools/check-overlap.py src/chapters/01-networking.html src/chapters/02-security.html
Compares runs of 7 consecutive words in the prose (code, tables of code and tags are ignored). Prints every shared run.
Short shared phrases are normal in one book. Long runs mean copied explanations."""
import html, re, sys

def words(path):
    s = open(path, encoding='utf-8').read()
    s = re.sub(r'<pre.*?</pre>|<code.*?</code>|<!--.*?-->|<a class="(?:sec|num|fig)ref".*?</a>', ' ', s, flags=re.S)
    s = re.sub(r'<[^>]+>', ' ', s)
    return re.findall(r"[a-z0-9']+", html.unescape(s).lower())

N = 7
a, b = words(sys.argv[1]), words(sys.argv[2])
sh = {tuple(a[i:i + N]): i for i in range(len(a) - N + 1)}
hits = sorted(i for i in range(len(b) - N + 1) if tuple(b[i:i + N]) in sh)
# merge consecutive shingles into runs
runs = []
for i in hits:
    if runs and i <= runs[-1][1] + 1: runs[-1][1] = i
    else: runs.append([i, i])
print(f'{len(a)} words in the first chapter, {len(b)} in the second.')
print(f'shared runs of {N}+ words: {len(runs)}')
for s_, e in runs:
    print(f'  {e - s_ + N:3d} words: ' + ' '.join(b[s_:e + N]))
longest = max((e - s_ + N for s_, e in runs), default=0)
print('longest shared run:', longest, 'words')
