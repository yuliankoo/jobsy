# -*- coding: utf-8 -*-
"""Nový index 2027 (po patch.py a patch2.py): python3 patch4.py SITE_DIR"""
import sys, pathlib, json
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import obsah as O, novy as V
root = pathlib.Path(sys.argv[1]); chyby = []
def nahrad(s, a, b, kde):
    c = s.count(a)
    if c != 1: chyby.append(f'{kde}: {c}× → {a[:70]!r}'); return s
    return s.replace(a, b)

for lang, meno in (('sk', 'index.html'), ('en', 'index-en.html')):
    p = root / meno; s = p.read_text()
    if 'id="pkGrid"' in s: chyby.append(meno + ': už upravený'); continue
    # staré bloky z patch.py preč
    s = nahrad(s, O.CSS, '', meno + ' stary css')
    s = nahrad(s, O.JS, '', meno + ' stary js')
    # hero: hlavné tlačidlo pod sľuby
    a = s.find('<div class="sluby rv in" data-d="2">'); b = s.find('</div>', a) + 6
    if a < 0: chyby.append(meno + ' sluby')
    else: s = s[:b] + V.hero_cta(lang) + s[b:]
    # balíček zostáva len ako zdroj údajov (skrytý), pod ním nová mriežka
    s = nahrad(s, '<section id="deck">', '<section id="deck" hidden aria-hidden="true">', meno + ' deck')
    a = s.find('  <!-- ============ ČO ROBÍ JOBSY INAK ============ -->')
    b = s.find('  <!-- ============ PRE FIRMY ============ -->')
    if a < 0 or b < a: chyby.append(meno + ' sekcie')
    else: s = s[:a] + V.sekcia_ponuky(lang).lstrip('\n') + '\n' + V.sekcia_preco(lang) + s[b:]
    # firmy
    s = nahrad(s, f'<p>{O.t("hp", lang)}</p>', V.hire_obsah(lang), meno + ' hire p')
    s = nahrad(s, f'\n        <a class="deck-more" href="#pre-firmy">{O.t("hl", lang)}</a>', '', meno + ' hire odkaz')
    # záver
    s = nahrad(s, '\n</main>', V.sekcia_zaver(lang) + '\n</main>', meno + ' zaver')
    # pätička
    s = nahrad(s, f'<a href="#ako">{O.t("fAko", lang)}</a>', f'<a href="#ako">{V.t("fAko", lang)}</a>', meno + ' f ako')
    s = nahrad(s, f'<a href="#pre-firmy">{O.t("fFirmy", lang)}</a>', f'<a href="#firmy">{V.t("fFirmy", lang)}</a>', meno + ' f firmy')
    # štýl, lišta, skript
    i = s.find('/* ===================== FARBY'); j = s.find('</style>', i); s = s[:j] + V.CSS + s[j:]
    s = nahrad(s, '</body>', V.dock(lang) + V.JS + '</body>', meno + ' body')
    p.write_text(s); print('ok', meno, len(s))

uk = pathlib.Path('/home/claude/tools/ua/index_uk.py'); u = uk.read_text()
Z = '\n# ===== nový index 2027 =====\n'
if Z not in u:
    nove = {en: ua for (sk, en, ua) in V.T.values() if en != ua}
    uk.write_text(u + Z + 'T.update(' + json.dumps(nove, ensure_ascii=False, indent=1) + ')\n')
    print('index_uk.py +', len(nove))
print('CHYBY:', chyby)
