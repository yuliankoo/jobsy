#!/usr/bin/env python3
"""Tlačidlá „Vytvoriť profil“ a „Firemný účet“ otvoria v aplikácii rovno registráciu.
   app.html?…&ucet=novy  → registrácia uchádzača
   app.html?…&ucet=firma → registrácia firmy
   Spúšťa sa z koreňa projektu po každom zostavení úvodných stránok (tools/index2, tools/ua). Dá sa pustiť opakovane."""
import re, glob
FIRMA = ('Firemný účet', 'firemný účet', 'Pridať ponuku', 'Pridajte ponuku', 'Post a job', 'Company account',
         'Додати вакансію', 'Додайте вакансію', 'Акаунт компанії')
NOVY = ('Vytvoriť profil', 'Create a free profile', 'Create a profile', 'Створити профіль')
RE = re.compile(r'(<a\b[^>]*?href=")(/?app\.html\?lang=(?:sk|en|uk))("[^>]*>)(.*?)(</a>|\'\+SIP)', re.S)
def oprav(m):
    t = m.group(4)
    k = 'firma' if any(x in t for x in FIRMA) else 'novy' if any(x in t for x in NOVY) else ''
    return m.group(0) if not k else m.group(1) + m.group(2) + '&ucet=' + k + m.group(3) + t + m.group(5)
for f in sorted(glob.glob('*.html')):
    if f == 'app.html': continue
    s = open(f, encoding='utf-8').read()
    n = RE.sub(oprav, s)
    if n != s:
        open(f, 'w', encoding='utf-8').write(n)
        print(f, n.count('&ucet=novy'), n.count('&ucet=firma'))
