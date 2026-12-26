#!/usr/bin/env python3
"""Mzda uvedená pri plnom úväzku: „(plný úväzok)“ sa ukáže aj v krátkom zápise na karte.
   Pri kratšom úväzku by inak suma klamala. Spúšťa sa z koreňa projektu, dá sa pustiť opakovane."""
import pathlib
SUB = {'ponuky-ua.html': "' (повна ставка)'", 'index-ua.html': "' (повна ставка)'"}
for f in ('ponuky.html', 'ponuky-en.html', 'ponuky-ua.html', 'index.html', 'index-en.html', 'index-ua.html', 'app.html', 'api/_mzda.js'):
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8')
    if 'pu:/pln' in s: print(f, 'uz je'); continue
    def r(a, b):
        global s
        assert s.count(a) == 1, (f, s.count(a), a); s = s.replace(a, b)
    r("return {od:a,do:b,j:j,dop:doplnok(t),odp:odp&&!b};", "return {od:a,do:b,j:j,dop:doplnok(t),odp:odp&&!b,pu:/pln\\S{0,3}\\s+[úu]v[äa]z|full.?time/i.test(t)};")
    r("if(x.dop)s+=' + '+String(x.dop).slice(0,14);", "if(x.dop)s+=' + '+String(x.dop).slice(0,14);\n    if(x.pu&&x.j==='mes')s+=" + SUB.get(f, "EN?' (full-time)':' (plný úväzok)'") + ";")
    r("return t.length>30&&t!==kratko(t)?t:'';", "if(/^(od )?[\\d\\s,.–-]+€ \\/ mes \\(plný úväzok\\)$/.test(t))return '';\n    return t.length>30&&t!==kratko(t).replace(/\\s+/g,' ')?t:'';")
    if f.startswith('ponuky'):
        r("  if(!x)return '';\n  var jed=x.j||(x.od>=300?'mes':'');", "  if(!x)return '';\n  /* suma za plný úväzok pri kratšom úväzku: čistú mzdu z nej nerátame */\n  if(x.pu&&!/plný|full/i.test(j.type||''))return '';\n  var jed=x.j||(x.od>=300?'mes':'');")
        r("  if(!x||x.j==='jedn')return null;\n  var u=", "  if(!x||x.j==='jedn'||x.pu)return null;\n  var u=")
    p.write_text(s, encoding='utf-8'); print(f, 'ok')
