# -*- coding: utf-8 -*-
"""Strážca bez registrácie + odkazy na pre-firmy.html a kalkulačku + Vercel Web Analytics (po patch4.py):
   python3 patch5.py SITE_DIR"""
import sys, pathlib, json, re
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import novy as V, strazca as Z
root = pathlib.Path(sys.argv[1]); chyby = []
def nahrad(s, a, b, kde):
    c = s.count(a)
    if c != 1: chyby.append(f'{kde}: {c}× → {a[:70]!r}'); return s
    return s.replace(a, b)

PRIDAT = {'sk': 'Pridať ponuku →', 'en': 'Post a job →'}
NAPIS = {'sk': 'Napíšte nám', 'en': 'Get in touch'}
for lang, meno in (('sk', 'index.html'), ('en', 'index-en.html')):
    p = root / meno; s = p.read_text()
    if 'id="odb"' in s: chyby.append(meno + ': už upravený'); continue
    x = lambda k: Z.t(k, lang)
    # analytika
    s = nahrad(s, '\n</head>', '\n' + Z.ANALYTIKA.rstrip('\n') + '\n</head>', meno + ' head')
    # strážca pod mriežkou ponúk
    g = '<div class="pk-grid" id="pkGrid" aria-live="polite"><div class="pk sk3"></div><div class="pk sk3"></div><div class="pk sk3"></div></div>'
    s = nahrad(s, g, g + Z.formular(lang), meno + ' grid')
    # firmy: hlavné tlačidlo vedie na formulár bez registrácie
    app = V.APP[lang]
    s = nahrad(s, f'<a class="btn dark mag" href="{app}">{PRIDAT[lang]}</a>\n        <a class="btn line mag" href="mailto:info@jobsy.sk">{NAPIS[lang]}</a>',
               f'<a class="btn dark mag" href="pre-firmy.html">{x("h_b1")}</a>\n        <a class="btn line mag" href="{app}">{x("h_b2")}</a>', meno + ' hire acts')
    if lang == 'sk':
        s = nahrad(s, '<a href="#firmy" class="hide-s">Máte firmu?</a>', '<a href="pre-firmy.html" class="hide-s">Máte firmu?</a>', meno + ' nav')
    # pätička
    i = s.find('<div class="fgrid">'); j = s.find('</footer>', i)
    if i < 0 or j < 0: chyby.append(meno + ' footer')
    else:
        f = s[i:j]
        f = nahrad(f, f'<a href="{V.PON[lang]}">', f'<a href="kalkulacka-mzdy.html">{x("f_kal")}</a>\n      <a href="{V.PON[lang]}">', meno + ' f kal')
        f = nahrad(f, f'<a href="#firmy">{V.t("fFirmy", lang)}</a>', f'<a href="pre-firmy.html">{x("f_bez")}</a>', meno + ' f bez')
        s = s[:i] + f + s[j:]
    # štýl a skript
    i = s.find('/* ===================== FARBY'); j = s.find('</style>', i); s = s[:j] + Z.CSS + s[j:]
    s = nahrad(s, '</body>', Z.JS + '</body>', meno + ' body')
    p.write_text(s); print('ok', meno, len(s))

uk = pathlib.Path('/home/claude/tools/ua/index_uk.py'); u = uk.read_text()
M = '\n# ===== strážca bez registrácie, odkazy =====\n'
if M not in u:
    nove = {en: ua for (sk, en, ua) in Z.T.values() if en != ua}
    nove.update(Z.UK)
    uk.write_text(u + M + 'T.update(' + json.dumps(nove, ensure_ascii=False, indent=1) + ')\n')
    print('index_uk.py +', len(nove))
print('CHYBY:', chyby)
