#!/usr/bin/env python3
"""Nadpis pri otázkach sa už neláme uprostred slova, položky v hornom menu ostávajú v jednom riadku.
   Spúšťa sa z koreňa projektu na hotových úvodných stránkach (SK, EN, UA). Dá sa pustiť opakovane."""
import pathlib
def zmen(s, a, b):
    if b in s: return s
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)
for f in ('index.html', 'index-en.html', 'index-ua.html'):
    p = pathlib.Path(f); s = p.read_text()
    s = zmen(s, '.faqwrap{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);', '.faqwrap{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);')
    s = zmen(s, '.faqwrap .side{position:sticky;top:18vh}\n', '''.faqwrap .side{position:sticky;top:18vh;container-type:inline-size}
/* veľkosť podľa šírky stĺpca, aby sa najdlhšie slovo vždy zmestilo do riadku */
.faqwrap .side h2{font-size:min(clamp(1.85rem,4.4vw,3.2rem),11.8cqi)}
.faqwrap .side .lede a{white-space:nowrap}
''')
    s = zmen(s, '.nav a:not(.cta){color:var(--mute);padding:.5rem .2rem;transition:color .25s}', '.nav a{white-space:nowrap}\n.nav a:not(.cta){color:var(--mute);padding:.5rem .2rem;transition:color .25s}')
    i = s.index('id="faq"'); j = s.index('</p>', i); k = s.index('class="lede', i)
    s = s[:k] + s[k:j].replace('? ', '?<br>', 1) + s[j:]
    p.write_text(s); print(f, 'ok')
