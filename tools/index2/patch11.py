#!/usr/bin/env python3
"""Vek brigádnika pri ponuke (štítok, údaj v detaile, filter „Do 18 rokov“) na stránkach s ponukami.
   Spúšťa sa z koreňa projektu po patch10.py. Dá sa pustiť opakovane."""
import pathlib
TX = {
 'ponuky.html': dict(vekK='Vek', vekO='od {n} rokov', vekF='Do 18 rokov'),
 'ponuky-en.html': dict(vekK='Age', vekO='from {n} years', vekF='Under 18'),
 'ponuky-ua.html': dict(vekK='Вік', vekO='від {n} років', vekF='До 18 років'),
}
def js(t): return "'" + t.replace("'", "\\'") + "'"
for f, t in TX.items():
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8')
    if 'vekK:' in s: print(f, 'uz je'); continue
    def r(a, b, n=1):
        global s
        c = s.count(a); assert c == n, (f, c, a[:120]); s = s.replace(a, b)
    r('var TX={', 'var TX={' + ''.join(k + ':' + js(v) + ',' for k, v in t.items()))
    r("FIRMY={},UL=false;", "FIRMY={},UL=false,VEK=false;")
    r("spots:parseInt(r.spots,10)||0,created:r.created_at,", "spots:parseInt(r.spots,10)||0,vek:+r.od_veku||0,created:r.created_at,")
    r("        (rychla(j)?'<span class=\"tag fast\">", "        (j.vek?'<span class=\"tag\">'+TX.vekO.replace('{n}',j.vek)+'</span>':'')+\n        (rychla(j)?'<span class=\"tag fast\">")
    r("      (j.potv?'<div><div class=\"k\">'", "      (j.vek?'<div><div class=\"k\">'+TX.vekK+'</div><div class=\"v\">'+TX.vekO.replace('{n}',j.vek)+'</div></div>':'')+\n      (j.potv?'<div><div class=\"k\">'")
    # filter sa ukáže, len keď je na portáli aspoň jedna ponuka pre mladších ako 18
    r("  var nu=ulPocet();\n", """  var nv=JOBS.filter(function(j){return j.vek&&j.vek<18;}).length;
  if(nv||VEK){ch.insertAdjacentHTML('beforeend','<button class="chip'+(VEK?' on':'')+'" type="button" aria-pressed="'+VEK+'">'+TX.vekF+' '+nv+'</button>');
    ch.lastChild.addEventListener('click',function(){VEK=!VEK;filtre();kresli();});}
  var nu=ulPocet();
""")
    r("ch.innerHTML='<button class=\"chip'+(F.cat||UL?'':' on')+'\"", "ch.innerHTML='<button class=\"chip'+(F.cat||UL||VEK?'':' on')+'\"")
    r("if(!F.cat)UL=false;", "if(!F.cat)UL=VEK=false;")
    r("    if(UL&&!JobsyUloz.ma(j.id))return false;\n", "    if(UL&&!JobsyUloz.ma(j.id))return false;\n    if(VEK&&!(j.vek&&j.vek<18))return false;\n")
    r("hidden=!(F.cat||F.city||F.type||F.q||UL);", "hidden=!(F.cat||F.city||F.type||F.q||UL||VEK);", 2)
    r("F={cat:'',city:'',type:'',q:'',km:0};UL=false;", "F={cat:'',city:'',type:'',q:'',km:0};UL=VEK=false;", 2)
    p.write_text(s, encoding='utf-8'); print(f, 'ok')
