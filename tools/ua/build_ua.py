#!/usr/bin/env python3
"""Z anglickej stránky urobí ukrajinskú: preklad textov (mimo skriptov), úryvkov v skriptoch a odkazov.
   python3 build_ua.py SITE_DIR index|ponuky"""
import sys, re, pathlib, importlib.util
root = pathlib.Path(sys.argv[1]); co = sys.argv[2]
spec = importlib.util.spec_from_file_location('m', f'/home/claude/tools/ua/{co}_uk.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
sys.path.insert(0, '/home/claude/tools/odkazy')
from abs_links import abs_links, rel_links
src = rel_links((root / f'{co}-en.html').read_text())   # náhrady nižšie počítajú s relatívnymi odkazmi
src = src.replace(f'\n      <a href="{co}-ua.html" hreflang="uk">UA</a>', '')
src = src.replace(f'\n<link rel="alternate" hreflang="uk" href="https://www.jobsy.sk/{co}-ua.html">', '')

# 1) rozdeľ na skripty/štýly a zvyšok
parts = re.split(r'(<script\b[\s\S]*?</script>|<style\b[\s\S]*?</style>)', src)
chyba = []
def html_prelož(h):
    for en in sorted(m.T, key=len, reverse=True):
        uk = m.T[en]
        esc_en = re.escape(en)
        h = re.sub(r'(>\s*)' + esc_en + r'(\s*<)', lambda x: x.group(1) + uk + x.group(2), h)
        h = re.sub(r'(=")' + esc_en + r'(")', lambda x: x.group(1) + uk.replace('"', '&quot;') + x.group(2), h)
    return h
out = []
for p in parts:
    if p.startswith('<script') or p.startswith('<style'):
        out.append(p)
    else:
        out.append(html_prelož(p))
s = ''.join(out)

# 2) úryvky v skriptoch (+ celý objekt TX, ak ho preklad má)
if hasattr(m, 'TX'):
    mt = re.search(r'^var TX=\{.*\};$', s, re.M)
    if not mt: chyba.append('TX nenájdené')
    else:
        import json
        en_keys = re.findall(r"(?:\{|,)(\w+):'", mt.group(0))
        chyba += ['TX chýba preklad: ' + k for k in en_keys if k not in m.TX]
        js = 'var TX={' + ','.join(k + ':' + json.dumps(v, ensure_ascii=False) for k, v in m.TX.items()) + '};'
        s = s[:mt.start()] + js + s[mt.end():]
for a, b in m.JS:
    n = s.count(a)
    if n == 0: chyba.append('JS nenájdené: ' + a[:70])
    s = s.replace(a, b)

# 3) jazyk, odkazy, prepínač (prepínač najprv, aby ho neprepísali ďalšie náhrady)
s = s.replace(f'<a class="on" href="{co}-en.html" hreflang="en" aria-current="page">EN</a>',
              f'<a href="@@EN@@" hreflang="en">EN</a>\n      <a class="on" href="{co}-ua.html" hreflang="uk" aria-current="page">UA</a>')
s = s.replace('<html lang="en"', '<html lang="uk"')
s = s.replace('content="en_GB"', 'content="uk_UA"')
s = s.replace(f'<link rel="canonical" href="https://www.jobsy.sk/{co}-en.html">', f'<link rel="canonical" href="https://www.jobsy.sk/{co}-ua.html">')
for x in ('index', 'ponuky'):
    s = s.replace(f'href="{x}-en.html#', f'href="{x}-ua.html#').replace(f'href="{x}-en.html?', f'href="{x}-ua.html?')
    s = re.sub(rf'href="{x}-en\.html"(?! hreflang)', f'href="{x}-ua.html"', s)
    s = s.replace(f"'{x}-en.html#", f"'{x}-ua.html#").replace(f"'{x}-en.html?", f"'{x}-ua.html?").replace(f"\"{x}-en.html\"", f"\"{x}-ua.html\"")
s = s.replace('action="ponuky-en.html"', 'action="ponuky-ua.html"')
s = re.sub(r'href="app\.html(?=["#])', 'href="app.html?lang=uk', s)
s = s.replace("'?lang=en'", "'?lang=uk'").replace("'/ponuky-en.html'", "'/ponuky-ua.html'")
s = s.replace('app.html?lang=en', 'app.html?lang=uk').replace('lang=en&amp;', 'lang=uk&amp;').replace('&amp;lang=en"', '&amp;lang=uk"').replace("a.href='app.html?lang=en'", "a.href='app.html?lang=uk'")
s = s.replace("href=\"app.html?lang=uk\"", 'href="app.html?lang=uk"')
s = s.replace("a.href='app.html'", "a.href='app.html?lang=uk'")
s = s.replace('@@EN@@', f'{co}-en.html')
s = s.replace(f'<link rel="alternate" hreflang="en" href="https://www.jobsy.sk/{co}-en.html">\n',
              f'<link rel="alternate" hreflang="en" href="https://www.jobsy.sk/{co}-en.html">\n<link rel="alternate" hreflang="uk" href="https://www.jobsy.sk/{co}-ua.html">\n')
(root / f'{co}-ua.html').write_text(abs_links(s) if co == 'ponuky' else s)

# zvyšné anglické texty (na kontrolu)
zost = []
for p in re.split(r'<script\b[\s\S]*?</script>|<style\b[\s\S]*?</style>', s):
    for t in re.findall(r'>\s*([^<>]*[A-Za-z][^<>]*?)\s*<', p):
        if re.search(r'\b(the|and|you|your|job|jobs|with|for|to)\b', t, re.I): zost.append(t.strip()[:80])
print('hotovo', co, len(s), 'chyby:', chyba, 'zostalo EN:', zost[:20])
