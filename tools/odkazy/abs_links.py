"""Relatívne odkazy na stránky webu -> od koreňa (/app.html ...).
Zoznam ponúk mení adresu na /ponuka/<id>-…, preto relatívny odkaz „app.html“
by smeroval na /ponuka/app.html (404). Použitie: python3 abs_links.py SÚBOR..."""
import re, sys
STR = r'(?:app|index|index-en|index-ua|ponuky|ponuky-en|ponuky-ua|podmienky|sukromie)\.html'
PAT = re.compile(r'''((?:href|action)\s*=\s*\\?["'])(?=''' + STR + r''')''')
def abs_links(s):
    return PAT.sub(r'\1/', s)
def rel_links(s):
    return re.sub(r'''((?:href|action)\s*=\s*\\?["'])/(?=''' + STR + r''')''', r'\1', s)
if __name__ == '__main__':
    for f in sys.argv[1:]:
        s = open(f).read(); n = abs_links(s)
        print(f, len(PAT.findall(s)), 'odkazov')
        open(f, 'w').write(n)
