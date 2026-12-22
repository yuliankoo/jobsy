#!/usr/bin/env python3
"""Hlavička a tlačidlá podľa prihlásenia rieši spoločný ucet.js (aj po tlačidle Späť).
   Spúšťa sa z koreňa projektu na hotových stránkach. Dá sa pustiť opakovane."""
import pathlib, re
SKR = '<script src="/ucet.js?v=1"></script>\n'
for f in ('index.html', 'index-en.html', 'index-ua.html', 'ponuky.html', 'ponuky-en.html', 'ponuky-ua.html',
          'prekladac.html', 'kalkulacka-mzdy.html', 'plagat.html', 'pre-firmy.html'):
    p = pathlib.Path(f); s = p.read_text()
    if '/ucet.js' in s: print(f, 'uz je'); continue
    assert s.count('</header>') == 1, f; s = s.replace('</header>\n', '</header>\n' + SKR, 1)
    if f.startswith(('index', 'ponuky')):
        s, n = re.subn(r'<body(?=[ >])', '<body data-ucet', s, count=1); assert n == 1, f
        r = re.compile(r"\(function\(\)\{\n  var sbx=klient\(\); if\(!sbx\)return;\n.*?\n\}\)\(\);\n", re.S)
        assert len(r.findall(s)) == 1, f
        s = r.sub("/* hlavičku kreslí ucet.js; klient vznikne až po nastavení adresy nižšie, preto setTimeout */\nsetTimeout(function(){var k=klient();if(k&&window.JobsyUcet)JobsyUcet.klient(k);},0);\n", s)
        s = s.replace('/* prihlásený návštevník — hlavička o ňom vie */\n', '/* prihlásený návštevník — hlavička o ňom vie */\n.prihlaseny .hcta .hnote,.prihlaseny .ak-cta .hnote,.prihlaseny .z-s{display:none}\n', 1)
        s = s.replace('@media (max-width:560px){.acc .out{padding:.55rem .7rem;font-size:.75rem}}', '.nav .acc .who{color:var(--onSun);padding:.7rem 1.1rem}\n.nav .acc .out{white-space:nowrap;font-family:inherit}\n@media (max-width:760px){.nav .acc .out{display:none}.nav .acc .who{padding:.6rem .85rem;font-size:.8rem;max-width:34vw;display:block}}   /* odhlásenie je v účte */', 1)
    p.write_text(s); print(f, 'ok')
