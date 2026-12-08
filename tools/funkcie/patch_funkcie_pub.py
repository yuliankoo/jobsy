#!/usr/bin/env python3
"""Hodnotenia firiem a skúšobná zmena v detaile ponuky (ponuky.html / ponuky-en.html)."""
import sys, re, json, pathlib
p = pathlib.Path(sys.argv[1]); EN = sys.argv[2] == 'en'
s = p.read_text()
if 'function hodnHtml(' in s:
    print('už zapojené', p); sys.exit(0)
def rep(old, new, n=1):
    global s
    c = s.count(old); assert c == n, (c, old[:100]); s = s.replace(old, new)

TXN = {
 'hodnT': ('Hodnotenia od prijatých', 'Ratings from people they hired'),
 'hodn1': ('hodnotenie', 'rating'), 'hodn2': ('hodnotenia', 'ratings'), 'hodn5': ('hodnotení', 'ratings'),
 'hodnPlat': ('Vyplatili načas: {a} z {b}', 'Paid on time: {a} of {b}'),
 'hodnMzda': ('Mzda ako v inzeráte: {a} z {b}', 'Pay as advertised: {a} of {b}'),
 'hodnInfo': ('Hodnotiť môžu len ľudia, ktorých firma cez Jobsy naozaj prijala. Mená neukazujeme.',
              'Only people the company actually hired through Jobsy can rate it. We never show names.'),
 'hodnViac': ('Zobraziť hodnotenia', 'Show ratings'), 'hodnOdp': ('Odpoveď firmy', 'Company reply'),
 'hodnZ5': ('{n} z 5', '{n} of 5'),
 'skT': ('Skúšobná zmena s rezerváciou', 'Trial shift you can book'),
 'skText': ('Firma ponúka skúšobnú zmenu. Termín si vyberieš a zarezervuješ v aplikácii — tým sa zároveň prihlásiš.',
            'The company offers a trial shift. Pick and book a time in the app — booking also applies you for the job.'),
 'skN': ('Voľné termíny: {n} · najbližší {d}', 'Free time slots: {n} · next {d}'),
 'skB': ('Vybrať termín', 'Pick a time'),
}
k = 1 if EN else 0
tx = ','.join(f"{key}:{json.dumps(v[k], ensure_ascii=False)}" for key, v in TXN.items())
m = re.search(r'^var TX=\{(.*)\};$', s, re.M); assert m
s = s[:m.end() - 2] + ',' + tx + s[m.end() - 2:]

css = """#panel .garant.hodn-b{border-color:color-mix(in srgb,var(--sun) 40%,var(--edge));background:color-mix(in srgb,var(--sun) 6%,transparent)}
#panel .garant.hodn-b svg,#panel .garant.sk-b svg{stroke:var(--sun)}
#panel .garant.sk-b{border-color:color-mix(in srgb,var(--sun) 40%,var(--edge));background:color-mix(in srgb,var(--sun) 6%,transparent)}
#panel .hodn-s{display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap;margin:.1rem 0 .35rem}
#panel .hodn-s .st{color:var(--sun);font-size:1.05rem;letter-spacing:.04em}
#panel .hodn-s strong{font-family:var(--display);font-size:1.15rem}
#panel .hodn-l{list-style:none;padding:0;margin:.7rem 0 0;display:grid;gap:.6rem}
#panel .hodn-l li{padding:.7rem .8rem;border:1px solid var(--edge);border-radius:12px;background:var(--card)}
#panel .hodn-l li p{color:var(--ink);margin:.3rem 0 0}
#panel .hodn-l small{color:var(--mute);font-size:.78rem}
#panel .hodn-l .odp{margin-top:.45rem;padding-left:.6rem;border-left:2px solid var(--vio);color:var(--mute);font-size:.84rem}
#panel .hodn-l .odp b{display:inline;font-family:inherit;font-size:inherit;letter-spacing:0;margin:0;color:var(--ink)}
#panel .hodn-x,#panel .sk-x{margin-top:.6rem;display:inline-flex;align-items:center;min-height:40px;padding:.5rem 1rem;border-radius:100px;
  border:1px solid var(--edge);background:transparent;color:var(--ink);font:inherit;font-size:.86rem;font-weight:600;cursor:pointer;text-decoration:none}
#panel .sk-x{background:var(--sun);color:var(--onSun,#0A0A14);border-color:var(--sun)}
.jc .firm .hz{color:var(--sun);font-size:.78rem;margin-left:.35rem;white-space:nowrap}
"""
rep('</style>', css + '</style>', s.count('</style>') and 1)

js = r"""
/* ================= hodnotenia firiem a skúšobné zmeny ================= */
var HODN={},SKUS={};
var JLOC=(document.documentElement.lang||'sk').slice(0,2)==='uk'?'uk-UA':(document.documentElement.lang||'sk').slice(0,2)==='en'?'en-GB':'sk-SK';
var APP_L=(document.documentElement.lang||'sk').slice(0,2);
function plH(n){return n===1?TX.hodn1:n>=2&&n<=4?TX.hodn2:TX.hodn5;}
function hvH(n){n=Math.round(+n||0);return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n);}
function cisH(n){return String(n).replace('.',JLOC==='en-GB'?'.':',');}
function hodnZnacka(j){var h=j&&j.companyId?HODN[j.companyId]:null;
  return h&&h.pocet?'<span class="hz" title="'+TX.hodnT+'">★ '+cisH(h.priemer)+' ('+h.pocet+')</span>':'';}
function hodnHtml(j){
  var h=j&&j.companyId?HODN[j.companyId]:null;if(!h||!h.pocet)return '';
  var st=[];
  if(h.platili_spolu)st.push(TX.hodnPlat.replace('{a}',h.platili_ano).replace('{b}',h.platili_spolu));
  return '<div class="garant hodn-b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg><div><b>'+TX.hodnT+'</b>'+
    '<div class="hodn-s"><span class="st" aria-label="'+TX.hodnZ5.replace('{n}',cisH(h.priemer))+'">'+hvH(h.priemer)+'</span><strong>'+cisH(h.priemer)+'</strong><span>· '+h.pocet+' '+plH(h.pocet)+'</span></div>'+
    (st.length?'<p class="gs">'+esc(st.join(' · '))+'</p>':'')+
    '<p>'+TX.hodnInfo+'</p><div class="hodn-box"></div><button type="button" class="hodn-x">'+TX.hodnViac+'</button></div></div>';
}
function hodnNapoj(j){
  var b=panel.querySelector('.hodn-x');if(!b)return;
  b.addEventListener('click',function(){
    b.disabled=true;
    var sb=klient();if(!sb)return;
    sb.rpc('jobsy_recenzie_firmy',{p_company:j.companyId}).then(function(r){
      var d=r&&!r.error?r.data:null,box=panel.querySelector('.hodn-box');if(!d||!box){b.disabled=false;return;}
      if(d.mzda_spolu){var g=panel.querySelector('.hodn-b p.gs');var t=TX.hodnMzda.replace('{a}',d.mzda_ano).replace('{b}',d.mzda_spolu);
        if(g)g.textContent+=' · '+t;}
      box.innerHTML='<ul class="hodn-l">'+(d.list||[]).slice(0,8).map(function(x){
        var mes=x.mesiac?new Date(x.mesiac+'-15T12:00:00').toLocaleDateString(JLOC,{month:'long',year:'numeric'}):'';
        return '<li><span class="st" style="color:var(--sun)" aria-label="'+TX.hodnZ5.replace('{n}',x.hviezdy)+'">'+hvH(x.hviezdy)+'</span> <small>'+esc([x.pozicia,mes].filter(Boolean).join(' · '))+'</small>'+
          (x.text?'<p>'+esc(x.text)+'</p>':'')+(x.odpoved?'<div class="odp"><b>'+TX.hodnOdp+':</b> '+esc(x.odpoved)+'</div>':'')+'</li>';
      }).join('')+'</ul>';
      b.remove();
    },function(){b.disabled=false;});
  });
}
function skuskaHtml(j){
  var s=SKUS[j.id];if(!s||!s.n)return '';
  var d=new Date(s.najblizsi),dt=d.toLocaleDateString(JLOC,{weekday:'short',day:'numeric',month:'numeric'})+' '+d.toLocaleTimeString(JLOC,{hour:'numeric',minute:'2-digit'});
  return '<div class="garant sk-b"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><div><b>'+TX.skT+'</b><p>'+TX.skText+'</p>'+
    '<p class="gs">'+esc(TX.skN.replace('{n}',s.n).replace('{d}',dt))+'</p><a class="sk-x" href="app.html?job='+j.id+'&lang='+APP_L+'">'+TX.skB+'</a></div></div>';
}
function nacitajExtra(sb){
  sb.rpc('jobsy_hodnotenia').then(function(r){
    if(!r||r.error||!Array.isArray(r.data))return;
    r.data.forEach(function(x){if(x&&x.company_id)HODN[x.company_id]=x;});
    if(JOBS.length)kresli();
    var id=idZAdresy();
    if(id&&panel.classList.contains('on')){var sc=panel.scrollTop,pr=predtym;otvor(id,false);panel.scrollTop=sc;predtym=pr;}
  },function(){});
  sb.rpc('jobsy_skusky',{p_job:null}).then(function(r){
    if(!r||r.error||!Array.isArray(r.data))return;
    r.data.forEach(function(x){if(!x||x.volne<=0)return;var o=SKUS[x.job_id]||(SKUS[x.job_id]={n:0,najblizsi:x.zaciatok});
      o.n++;if(new Date(x.zaciatok)<new Date(o.najblizsi))o.najblizsi=x.zaciatok;});
    var id=idZAdresy();
    if(id&&panel.classList.contains('on')){var sc=panel.scrollTop,pr=predtym;otvor(id,false);panel.scrollTop=sc;predtym=pr;}
  },function(){});
}
"""
rep("/* ================= overená firma a nahlásenie ponuky ================= */",
    js + "/* ================= overená firma a nahlásenie ponuky ================= */")
rep("""    overHtml(j)+
    garantHtml(j)+""", """    overHtml(j)+
    skuskaHtml(j)+
    hodnHtml(j)+
    garantHtml(j)+""")
rep("""  repNapoj(j);
  var shb=""", """  repNapoj(j);
  hodnNapoj(j);
  var shb=""")
rep("""<div class="firm">'+esc(j.company)+(over(j)?vbHtml(over(j).j?TX.jChip:TX.vb):'')+'</div>""",
    """<div class="firm">'+esc(j.company)+(over(j)?vbHtml(over(j).j?TX.jChip:TX.vb):'')+hodnZnacka(j)+'</div>""")
rep("""    sb.rpc('jobsy_firm_stats').then(function(r){""", """    nacitajExtra(sb);
    sb.rpc('jobsy_firm_stats').then(function(r){""")
# „Mám záujem“ → po prihlásení sa rovno otvorí táto ponuka
lang = 'en' if EN else 'sk'
rep("""'<div class="apply"><a href="app.html?lang=%s">""" % lang,
    """'<div class="apply"><a href="app.html?job='+j.id+'&lang=%s">""" % lang)
p.write_text(s); print('OK', p, len(s))
