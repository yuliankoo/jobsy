#!/usr/bin/env python3
"""Otázka o peňaženke spomína aj hodiny. Spúšťa sa z koreňa projektu na hotových úvodných stránkach (SK, EN, UA), dá sa pustiť opakovane."""
import pathlib
Z = {
 'index.html': ('Zapisuješ si do nej zárobky z brigád. Ukáže ti, koľko si tento rok zarobil(a),', 'Zapisuješ si do nej zmeny a výplaty z brigád. Ukáže ti, koľko hodín môžeš ešte robiť tento týždeň a mesiac, koľko si tento rok zarobil(a),'),
 'index-en.html': ('You log your part-time earnings in it. It shows what you have earned this year,', 'You log your shifts and pay in it. It shows how many hours you can still work this week and month and what you have earned this year,'),
 'index-ua.html': ('Ви записуєте в нього заробіток із підробітків. Він показує, скільки ви заробили цього року,', 'Ви записуєте в нього зміни та виплати з підробітків. Він показує, скільки годин ви ще можете працювати цього тижня і місяця та скільки ви заробили цього року,'),
}
for f, (a, b) in Z.items():
    p = pathlib.Path(f); s = p.read_text()
    if b in s: print(f, 'uz je'); continue
    assert s.count(a) == 1, f; p.write_text(s.replace(a, b)); print(f, 'ok')
