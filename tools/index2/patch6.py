# -*- coding: utf-8 -*-
"""Prekladač inzerátov na slovenskej úvodnej stránke (po patch5.py): python3 patch6.py SITE_DIR"""
import sys, pathlib
p = pathlib.Path(sys.argv[1]) / 'index.html'; s = p.read_text()
if 'id="prekladac"' in s: print('už je'); sys.exit()
def nahrad(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, b)
R = [('Mladý dynamický kolektív', 'Starší dlho nevydržali.'), ('Motivujúce finančné ohodnotenie', 'Číslo radšej nenapíšeme.'),
     ('Kontaktujeme len vybraných uchádzačov', 'Ostatným neodpíšeme.')]
SEK = '''  <!-- ============ PREKLADAČ INZERÁTOV ============ -->
  <section class="band prk" id="prekladac">
    <div class="prk-k rv">
      <div class="prk-l">
        <div class="kicker">Prekladač inzerátov</div>
        <h2>Čo tým chcel inzerát povedať?</h2>
        <p>Vlož inzerát z ktoréhokoľvek portálu. Preložíme otrepané frázy a ukážeme ti, čo v ňom zabudli napísať.</p>
        <a class="btn dark mag" href="/prekladac">Preložiť inzerát</a>
      </div>
      <ul class="prk-r">''' + ''.join(f'\n        <li><s>{a}</s><b>{b}</b></li>' for a, b in R) + '''
      </ul>
    </div>
  </section>

'''
CSS = '''
/* ===================== PREKLADAČ INZERÁTOV ===================== */
.prk{padding-bottom:0}
.prk-k{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(1.4rem,4vw,3.4rem);align-items:center;
  padding:clamp(1.5rem,3.6vw,2.8rem);border-radius:28px;border:1px solid var(--edge);background:var(--card)}
.prk-l h2{margin-top:.9rem}
.prk-l p{color:var(--mute);margin:.9rem 0 1.5rem;max-width:34rem;line-height:1.6}
.prk-r{list-style:none;display:grid;gap:1.2rem}
.prk-r s{display:block;color:var(--mute);font-size:.98rem;text-decoration-color:var(--sun);text-decoration-thickness:2px}
.prk-r b{display:block;font-family:var(--display);font-weight:700;font-size:clamp(1.05rem,2vw,1.45rem);line-height:1.22;letter-spacing:-.025em;margin-top:.3rem}
@media (max-width:820px){.prk-k{grid-template-columns:1fr}}
'''
m = '  <!-- ============ PREČO JOBSY ============ -->'
nahrad(m, SEK + m)
i = s.find('/* ===================== STRÁŽCA BEZ REGISTRÁCIE'); assert i > 0
s = s[:i] + CSS.lstrip('\n') + '\n' + s[i:]
nahrad('<a href="kalkulacka-mzdy.html">Kalkulačka čistej mzdy</a>', '<a href="kalkulacka-mzdy.html">Kalkulačka čistej mzdy</a>\n      <a href="/prekladac">Prekladač inzerátov</a>')
p.write_text(s); print('ok', len(s))
