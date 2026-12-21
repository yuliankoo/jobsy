# -*- coding: utf-8 -*-
"""Nový index: python3 patch.py SITE_DIR  (upraví index.html a index-en.html, doplní tools/ua/index_uk.py)"""
import sys, re, pathlib, json
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import obsah as O

root = pathlib.Path(sys.argv[1])
chyby = []

def nahrad(s, a, b, kde, n=1):
    c = s.count(a)
    if c != n:
        chyby.append(f'{kde}: čakal som {n}×, našiel {c}× → {a[:80]!r}')
        return s
    return s.replace(a, b)

STARE = {
 'sk': {'lede': 'Plné úväzky, brigády, stáže aj práca z domu po celom Slovensku. Pri každej ponuke hneď vidíš, koľko za to dostaneš.',
        'hire_p': 'Plný úväzok aj brigáda — inzerát hodíte von za päť minút a je zadarmo. Žiadne kredity, balíčky ani viazanosti. Pri každom uchádzačovi vidíte, kedy môže nastúpiť.',
        'price': '<div class="price">Zverejnenie je zadarmo · info@jobsy.sk</div>',
        'q3': '<details><summary>Kedy sa mi firma ozve?</summary><div class="a">Firma vidí tvoju dostupnosť hneď v prihláške, takže sa nemusí najprv doptávať. Stav prihlášky sleduješ priamo v aplikácii.</div></details>',
        'q3s': 'Kedy sa mi firma ozve?',
        'f1': '<a href="#preco">Prečo Jobsy</a>\n    </div>',
        'f2': '<b>Pre firmy</b>\n      <a href="app.html?lang=sk">Pridať ponuku</a>',
        'ld_end': '"text":"Nie. Zmluvu uzatvára uchádzač priamo s firmou, Jobsy len sprostredkuje kontakt."}}'},
 'en': {'lede': 'Full-time jobs, part-time work, internships and remote roles across Slovakia. Every listing shows what you will earn.',
        'hire_p': 'Full-time or part-time — posting takes five minutes and costs nothing. No credits, bundles or contracts. You see when each applicant can start.',
        'price': '<div class="price">Posting is free · info@jobsy.sk</div>',
        'q3': '<details><summary>When will the company reply?</summary><div class="a">The company sees your availability right in the application, so there is nothing to ask first. You follow the status in the app.</div></details>',
        'q3s': 'When will the company reply?',
        'f1': '<a href="#preco">Why Jobsy</a>\n    </div>',
        'f2': '<b>For companies</b>\n      <a href="app.html?lang=en">Pridať ponuku</a>',
        'ld_end': '"text":"No. The applicant contracts directly with the company; Jobsy only puts them in touch."}}'},
}
F2_NOVE = {'sk': '<b>Pre firmy</b>\n      <a href="app.html?lang=sk">Pridať ponuku</a>',
           'en': '<b>For companies</b>\n      <a href="app.html?lang=en">Post a job</a>'}

for lang, meno in (('sk', 'index.html'), ('en', 'index-en.html')):
    p = root / meno
    s = p.read_text()
    if 'id="pre-ludi"' in s:
        chyby.append(f'{meno}: už je upravený, preskakujem'); continue
    st = STARE[lang]
    x = lambda k: O.t(k, lang)
    # 1) CSS na koniec hlavného štýlu
    i = s.find('/* ===================== FARBY')
    j = s.find('</style>', i)
    if i < 0 or j < 0: chyby.append(meno + ': hlavný štýl nenájdený')
    else: s = s[:j] + O.CSS + s[j:]
    # 2) hero
    s = nahrad(s, st['lede'], x('lede'), meno + ' lede')
    # 3) Prečo Jobsy → nové sekcie
    a = s.find('  <!-- ============ PREČO JOBSY ============ -->')
    b = s.find('  <!-- ============ ČO NEPREJDE ============ -->')
    if a < 0 or b < 0 or b < a: chyby.append(meno + ': sekcie nenájdené')
    else: s = s[:a] + O.sekcia_inak(lang) + '\n' + O.sekcia_porovnanie(lang) + '\n' + O.sekcia_ako(lang) + '\n' + s[b:]
    # 4) pre firmy
    s = nahrad(s, st['hire_p'], x('hp'), meno + ' hire')
    s = nahrad(s, st['price'], st['price'] + f'\n        <a class="deck-more" href="#pre-firmy">{x("hl")}</a>', meno + ' price')
    # 5) FAQ
    nova = f'<details><summary>{st["q3s"]}</summary><div class="a">{x("q3a")}</div></details>' + O.faq_nove(lang)
    s = nahrad(s, st['q3'], nova, meno + ' faq')
    # 6) JSON-LD
    pridaj = ''.join(',\n ' + O.ld_json(q, a2) for q, a2 in O.LD[lang])
    s = nahrad(s, st['ld_end'], st['ld_end'] + pridaj, meno + ' ld')
    # 7) pätička
    s = nahrad(s, st['f1'], st['f1'].replace('\n    </div>', f'\n      <a href="#ako">{x("fAko")}</a>\n    </div>'), meno + ' f1')
    s = nahrad(s, st['f2'], F2_NOVE[lang] + f'\n      <a href="#pre-firmy">{x("fFirmy")}</a>', meno + ' f2')
    # 8) JS
    s = nahrad(s, '</body>', O.JS + '</body>', meno + ' body')
    p.write_text(s)
    print('ok', meno, len(s))

# ---------- ukrajinčina: doplnenie prekladov ----------
uk = pathlib.Path('/home/claude/tools/ua/index_uk.py')
u = uk.read_text()
ZNACKA = '\n# ===== nový index (2026-12) =====\n'
if ZNACKA not in u:
    nove = {}
    for k, (sk, en, ua) in O.T.items():
        if en != ua: nove[en] = ua
    nove['Post a job'] = 'Додати вакансію'
    pary = []
    for (qe, ae), (qu, au) in zip(O.LD['en'], O.LD['uk']):
        pary.append((O.ld_json(qe, ae), O.ld_json(qu, au)))
    blok = ZNACKA + 'T.update(' + json.dumps(nove, ensure_ascii=False, indent=1) + ')\n'
    blok += 'JS += ' + json.dumps(pary, ensure_ascii=False, indent=1) + '\n'
    uk.write_text(u + blok)
    print('index_uk.py doplnený:', len(nove), 'textov,', len(pary), 'JSON-LD')
print('CHYBY:', chyby)
