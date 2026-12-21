# -*- coding: utf-8 -*-
"""Horná polovica indexu: python3 patch2.py SITE_DIR (index.html, index-en.html + preklady do index_uk.py)"""
import sys, pathlib, json
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import hore as H

root = pathlib.Path(sys.argv[1]); chyby = []
def nahrad(s, a, b, kde):
    c = s.count(a)
    if c != 1: chyby.append(f'{kde}: {c}× → {a[:70]!r}'); return s
    return s.replace(a, b)

for lang, meno in (('sk', 'index.html'), ('en', 'index-en.html')):
    p = root / meno; s = p.read_text()
    if 'class="sluby' in s: chyby.append(meno + ': už upravený'); continue
    # CSS a JS
    i = s.find('/* ===================== FARBY'); j = s.find('</style>', i)
    s = s[:j] + H.CSS + s[j:]
    s = nahrad(s, '</body>', H.JS + '</body>', meno + ' body')
    # hero: sľuby pod perex, odkaz pre firmy pod rýchle odkazy
    a = s.find('<p class="lede rv in" data-d="2">'); b = s.find('</p>', a) + 4
    if a < 0: chyby.append(meno + ' lede')
    else: s = s[:b] + H.sluby(lang) + s[b:]
    a = s.find('<div class="quick rv in" data-d="3">'); b = s.find('</div>', a) + 6
    if a < 0: chyby.append(meno + ' quick')
    else: s = s[:b] + H.firmy_odkaz(lang) + s[b:]
    # prístup k údajom pre vylepšenie kariet
    s = nahrad(s, 'var MZDA=(function(){', 'var MZDA=window.JOBSY_MZDA=(function(){', meno + ' mzda')
    s = nahrad(s, 'if(j.company_id)el.dataset.c=j.company_id;',
               'if(j.company_id)el.dataset.c=j.company_id;\n  el.dataset.j=j.id;(window.JOBSY_J=window.JOBSY_J||{})[j.id]=j;', meno + ' karta')
    s = nahrad(s, "var el=document.createElement('div');el.className='pc';",
               "var el=document.createElement('div');el.className='pc';el.dataset.j=j.id;", meno + ' peek')
    p.write_text(s); print('ok', meno, len(s))

uk = pathlib.Path('/home/claude/tools/ua/index_uk.py'); u = uk.read_text()
Z = '\n# ===== horná polovica indexu (2026-12) =====\n'
if Z not in u:
    nove = {en: ua for (sk, en, ua) in H.T.values() if en != ua}
    uk.write_text(u + Z + 'T.update(' + json.dumps(nove, ensure_ascii=False, indent=1) + ')\n')
    print('index_uk.py +', len(nove))
print('CHYBY:', chyby)
