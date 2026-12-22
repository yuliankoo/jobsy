#!/usr/bin/env python3
"""Uložené ponuky (srdiečko, filter „Uložené“) a „potvrdené firmou“ na stránkach s ponukami.
   Spúšťa sa z koreňa projektu na hotových ponuky.html, ponuky-en.html, ponuky-ua.html. Dá sa pustiť opakovane."""
import pathlib, re
TX = {
 'ponuky.html': dict(ulU='Uložiť ponuku', ulZ='Uložená, zrušiť', ulF='Uložené', ulN='Zatiaľ nemáš nič uložené',
   ulP='Ťukni na srdiečko pri ponuke a nájdeš ju tu.', ulV='Všetky ponuky', ulT='Uložené v tomto prehliadači.', ulR='S profilom ju nájdeš všade',
   potvK='Firma potvrdila', potvF='potvrdené', L='sk'),
 'ponuky-en.html': dict(ulU='Save job', ulZ='Saved, remove', ulF='Saved', ulN='You haven’t saved anything yet',
   ulP='Tap the heart on a job and you’ll find it here.', ulV='All jobs', ulT='Saved in this browser.', ulR='Create a profile to see it everywhere',
   potvK='Company confirmed', potvF='confirmed', L='en'),
 'ponuky-ua.html': dict(ulU='Зберегти вакансію', ulZ='Збережено, прибрати', ulF='Збережені', ulN='У вас ще немає збережених вакансій',
   ulP='Торкніться сердечка біля вакансії, і знайдете її тут.', ulV='Усі вакансії', ulT='Збережено в цьому браузері.', ulR='З профілем вона буде всюди',
   potvK='Компанія підтвердила', potvF='підтверджено', L='uk'),
}
CSS = """
/* uložené ponuky */
.jcw{position:relative;display:grid;min-width:0}
.jcw .jc{min-width:0}
.jc .tags{padding-right:2.1rem}
.srd{position:absolute;top:.85rem;right:.85rem;width:44px;height:44px;display:grid;place-items:center;padding:0;border:0;background:none;color:var(--mute);
  border-radius:50%;cursor:pointer;opacity:0;transition:color .2s,opacity .45s,transform .45s cubic-bezier(.22,1,.36,1)}
.jc.in+.srd{opacity:1}
.jc:hover+.srd{transform:translateY(-6px)}
.srd svg,.chip.ul svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}
.srd:hover,.srd:focus-visible,.srd.on{color:var(--sun)}
.srd.on svg,.chip.ul svg,#panel .ulo-b.on svg{fill:currentColor}
.chip.ul{display:inline-flex;align-items:center;gap:.4rem}
.chip.ul svg{width:15px;height:15px;color:var(--sun)}.chip.ul.on svg{color:inherit}
#panel .ulo-b.on{color:var(--ink)}#panel .ulo-b.on svg{color:var(--sun)}
@media (prefers-reduced-motion:reduce){.srd{opacity:1;transition:none}.jc:hover+.srd{transform:none}}
"""
def js(t): return "'" + t.replace("\\", "\\\\").replace("'", "\\'") + "'"
for f, t in TX.items():
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8')
    if '/ulozene.js' in s: print(f, 'uz je'); continue
    def r(a, b, n=1):
        global s
        c = s.count(a); assert c == n, (f, c, a[:120]); s = s.replace(a, b)
    r('<script src="/zdielat.js?v=1"></script>', '<script src="/zdielat.js?v=1"></script>\n<script src="/ulozene.js?v=1"></script>')
    r('\n/* kostra */\n.sk{', CSS + '\n/* kostra */\n.sk{')
    r("PORADIE='',FIRMY={};", "PORADIE='',FIRMY={},UL=false;")
    r("spots:parseInt(r.spots,10)||0,created:r.created_at,", "spots:parseInt(r.spots,10)||0,created:r.created_at,potv:r.potvrdene_at&&new Date(r.potvrdene_at)-new Date(r.created_at)>864e5?r.potvrdene_at:'',")
    r('var TX={', 'var TX={' + ''.join(k + ':' + js(v) + ',' for k, v in t.items() if k != 'L'))
    # filter „Uložené“
    r("ch.innerHTML='<button class=\"chip'+(F.cat?'':' on')+'\"", "ch.innerHTML='<button class=\"chip'+(F.cat||UL?'':' on')+'\"")
    if t['L'] == 'en': r("return Math.floor(d/7)+' weeks ago';", "return Math.floor(d/7)===1?'1 week ago':Math.floor(d/7)+' weeks ago';")
    r("  [].forEach.call(ch.children,function(b){\n    b.addEventListener('click',function(){F.cat=b.dataset.cat;filtre();kresli();});\n  });",
      """  [].forEach.call(ch.children,function(b){
    b.addEventListener('click',function(){F.cat=b.dataset.cat;if(!F.cat)UL=false;filtre();kresli();});
  });
  var nu=ulPocet();
  if(nu||UL){ch.insertAdjacentHTML('afterbegin','<button class="chip ul'+(UL?' on':'')+'" type="button" aria-pressed="'+UL+'">'+JobsyUloz.SRD+'<span>'+TX.ulF+' '+nu+'</span></button>');
    ch.firstChild.addEventListener('click',function(){UL=!UL;filtre();kresli();});}""")
    r("function filtre(){", "function ulPocet(){return window.JobsyUloz&&JobsyUloz.ukaz()?JOBS.filter(function(j){return JobsyUloz.ma(j.id);}).length:0;}\nfunction ulTl(b,j){b.dataset.u=TX.ulU;b.dataset.z=TX.ulZ;b.dataset.h=TX.ulT;b.dataset.r=TX.ulR;b.dataset.o='/app.html?lang=" + t['L'] + "&ucet=novy';JobsyUloz.napoj(b,j.id);}\nwindow.addEventListener('jobsy-ulozene',function(){if(!JOBS.length)return;filtre();if(UL)kresli();});\nfunction filtre(){")
    r("document.getElementById('clear').hidden=!(F.cat||F.city||F.type||F.q);", "document.getElementById('clear').hidden=!(F.cat||F.city||F.type||F.q||UL);", 2)
    r("  return JOBS.filter(function(j){\n    if(F.cat&&", "  return JOBS.filter(function(j){\n    if(UL&&!JobsyUloz.ma(j.id))return false;\n    if(F.cat&&")
    r("  if(!v.length){\n", """  if(!v.length&&UL&&!ulPocet()){
    list.innerHTML='<div class="empty"><h3>'+TX.ulN+'</h3><p>'+TX.ulP+'</p><button type="button" id="reset">'+TX.ulV+'</button></div>';
    document.getElementById('reset').addEventListener('click',function(){UL=false;filtre();kresli();});return;
  }
  if(!v.length){
""")
    r("F={cat:'',city:'',type:'',q:'',km:0};", "F={cat:'',city:'',type:'',q:'',km:0};UL=false;", 2)
    # karta: srdiečko je vedľa odkazu, nie v ňom
    r("    list.appendChild(el);\n", """    var w=document.createElement('div');w.className='jcw';w.appendChild(el);
    if(window.JobsyUloz&&JobsyUloz.ukaz()){var sr=document.createElement('button');sr.type='button';sr.className='srd';sr.innerHTML=JobsyUloz.SRD;ulTl(sr,j);w.appendChild(sr);}
    list.appendChild(w);
""")
    r("f=cerstvost(j),m=miesta(j);", "f=j.potv?TX.potvF+' '+cerstvost({created:j.potv}):cerstvost(j),m=miesta(j);")
    # detail
    s, n = re.subn(r"(      '<div><div class=\"k\">[^<]+</div><div class=\"v\">'\+esc\(cerstvost\(j\)\|\|'—'\)\+'</div></div>'\+\n)",
      lambda m: m.group(1) + "      (j.potv?'<div><div class=\"k\">'+TX.potvK+'</div><div class=\"v\">'+esc(cerstvost({created:j.potv}))+'</div></div>':'')+\n", s); assert n == 1, (f, n)
    r("""    '<button type="button" class="rep-b share-b"><svg""", """    (window.JobsyUloz&&JobsyUloz.ukaz()?'<button type="button" class="rep-b share-b ulo-b">'+JobsyUloz.SRD+'<span data-t>'+TX.ulU+'</span></button>':'')+
    '<button type="button" class="rep-b share-b"><svg""")
    r("var shb=panel.querySelector('.share-b');", "var ulb=panel.querySelector('.ulo-b');if(ulb)ulTl(ulb,j);\n  var shb=panel.querySelector('.share-b:not(.ulo-b)');")
    p.write_text(s, encoding='utf-8'); print(f, 'ok')
