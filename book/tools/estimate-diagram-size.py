#!/usr/bin/env python3
"""Rough estimate of how large diagram text will print, from the Mermaid sources alone.
Use it when the real Mermaid renderer is not available (offline preview).  python3 tools/estimate-diagram-size.py src/chapters/NN-slug.html
It assumes labels do not wrap, so it is conservative. The real build measures the true size and warns below 8 pt."""
import re, html, sys
CH=8.6   # average px per character at 16px sans-serif (conservative)
TEXT=162/25.4*96
s=open(sys.argv[1],encoding='utf-8').read()
figs=re.findall(r'<figure class="diagram" id="([^"]+)">\s*<pre class="mermaid">(.*?)</pre>',s,re.S)
rows=[]
for fid,d in figs:
    d=html.unescape(d); lines=[l.strip() for l in d.split('\n') if l.strip()]; kind=lines[0].split()[0]
    if kind in('flowchart','graph'):
        lr = 'LR' in lines[0] or 'RL' in lines[0]
        nodes={}; edges=[]
        for l in lines[1:]:
            if re.match(r'(subgraph|end|direction)',l): continue
            parts=re.split(r'\s*-->\s*(?:\|"?([^|"]*)"?\|)?\s*',l)
            ids=[]
            for p in (parts[0::2]):
                m=re.match(r'([A-Za-z_]\w*)\s*(?:\[\"?([^\]\"]*)\"?\]|\{\"?([^\}\"]*)\"?\})?',p.strip())
                if m:
                    ids.append(m.group(1))
                    lab=m.group(2) or m.group(3)
                    if lab: nodes[m.group(1)]=lab
                    else: nodes.setdefault(m.group(1),m.group(1))
            labs=parts[1::2]
            for a,b,lb in zip(ids,ids[1:],labs): edges.append((a,b,lb or ''))
        # longest-path rank
        rank={n:0 for n in nodes}
        for _ in range(len(nodes)):
            for a,b,_l in edges:
                if rank.get(b,0)<rank.get(a,0)+1: rank[b]=rank[a]+1
        if lr:
            byr={}
            for n,r in rank.items(): byr.setdefault(r,[]).append(len(nodes[n])*CH+30)
            w=sum(max(v) for v in byr.values())
            gaps=0
            for r in range(max(rank.values())):
                el=[len(l)*CH for a,b,l in edges if rank[a]==r and l]
                gaps+=max(60,(max(el)+20) if el else 60)
            w+=gaps
        else:
            byr={}
            for n,r in rank.items(): byr.setdefault(r,[]).append(len(nodes[n])*CH+30)
            # TB: width is the widest rank (sum of nodes in a rank + gaps); labels sit beside edges
            w=max(sum(v)+50*(len(v)-1) for v in byr.values())
            el=[len(l)*CH+10 for a,b,l in edges if l]
            if el: w=max(w, max(el)+120)
    elif kind=='sequenceDiagram':
        parts=[l for l in lines if l.startswith('participant')]
        msgs=[re.sub(r'^.*?:\s*','',l) for l in lines if re.search(r'-?->>',l)]
        n=max(len(parts),2)
        # each message must fit between its two participants; assume adjacent: gap >= text width
        w=max(n*200, max((len(m)*CH for m in msgs),default=0)+ (n-1)*0+150 )
        if n>2: w=max(n*200, max(len(m)*CH for m in msgs)/1.0+300)
    else:  # state
        labs=[re.sub(r'^.*?:\s*','',l) for l in lines if '-->' in l and ':' in l]
        w=max(600, max((len(x)*CH for x in labs),default=0)*1.6+300)
    scale=min(TEXT,w*1.3)/w
    rows.append((round(16*scale*.75,1),int(w),kind,fid))
rows.sort()
print('estimated effective text size (pt) if labels do NOT wrap; 8 pt is the minimum I accept')
for pt,w,k,f in rows[:22]: print(f'  {pt:4.1f} pt  width~{w:5d}px  {k:16s} {f}')
print('...')
print('below 8 pt:',sum(1 for r in rows if r[0]<8),'of',len(rows),'| below 7 pt:',sum(1 for r in rows if r[0]<7))
