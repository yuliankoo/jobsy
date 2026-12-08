#!/usr/bin/env python3
"""Vytiahne viditeľné texty a atribúty z HTML (mimo <script>/<style>) — pre preklad."""
import sys, json, re
from html.parser import HTMLParser
ATTR={'alt','aria-label','placeholder','title','content','data-tip'}
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=False); s.skip=0; s.out=[]; s.meta=False
    def handle_starttag(s,t,a):
        if t in('script','style'): s.skip+=1
        d=dict(a)
        for k,v in a:
            if k in ATTR and v and re.search(r'[A-Za-z]',v):
                if k=='content' and not (d.get('name') in ('description','twitter:title','twitter:description') or d.get('property') in ('og:title','og:description','og:image:alt')): continue
                s.out.append(v)
    def handle_endtag(s,t):
        if t in('script','style'): s.skip-=1
    def handle_data(s,d):
        if s.skip: return
        x=d.strip()
        if x and re.search(r'[A-Za-z]',x): s.out.append(x)
p=P(); p.feed(open(sys.argv[1]).read())
seen=[];[seen.append(x) for x in p.out if x not in seen]
json.dump(seen,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
print(len(seen), sum(len(x) for x in seen))
