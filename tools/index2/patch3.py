# -*- coding: utf-8 -*-
"""Aktuálne ponuky kreatívnejšie: python3 patch3.py SITE_DIR"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import tvorivo as V
root = pathlib.Path(sys.argv[1]); chyby = []
def nahrad(s, a, b, kde):
    c = s.count(a)
    if c != 1: chyby.append(f'{kde}: {c}× → {a[:70]!r}'); return s
    return s.replace(a, b)
KICK = {'sk': '<div class="kicker rv">Čo je teraz voľné</div>', 'en': '<div class="kicker rv">Open right now</div>'}
for lang, meno in (('sk', 'index.html'), ('en', 'index-en.html')):
    p = root / meno; s = p.read_text()
    if 'id="deckNum"' in s: chyby.append(meno + ': už upravený'); continue
    i = s.find('/* ===================== FARBY'); j = s.find('</style>', i); s = s[:j] + V.CSS + s[j:]
    s = nahrad(s, V.SIDE[lang], V.side(lang), meno + ' side')
    s = nahrad(s, KICK[lang], KICK[lang].replace('</div>', '<span class="kl" id="deckLive"></span></div>'), meno + ' kicker')
    s = nahrad(s, V.VYKRESLI_A, V.VYKRESLI_B, meno + ' vykresli')
    s = nahrad(s, '</footer>\n', '</footer>\n' + V.PRED + '\n', meno + ' pred')
    s = nahrad(s, '</body>', V.PO + '</body>', meno + ' po')
    p.write_text(s); print('ok', meno, len(s))
print('CHYBY:', chyby)
