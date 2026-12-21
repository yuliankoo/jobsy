# -*- coding: utf-8 -*-
"""Horná polovica úvodnej stránky: sľuby v hero, odkaz pre firmy, živé údaje v kartách ponúk
   (rýchla odpoveď, hodnotenia, skúšobná zmena, mzda v porovnaní, dátum odpovede), pás s výhodami."""

T = {
 'sl1': ("Mzda pri každej ponuke", "Pay on every listing", "Зарплата в кожному оголошенні"),
 'sl2': ("Odpoveď do 7 dní", "A reply within 7 days", "Відповідь протягом 7 днів"),
 'sl3': ("Zadarmo, bez reklám", "Free, no ads", "Безкоштовно, без реклами"),
 'fc1': ("Hľadáte ľudí?", "Hiring?", "Шукаєте працівників?"),
 'fc2': ("Pridajte ponuku zadarmo →", "Post a job for free →", "Додайте вакансію безкоштовно →"),
}
L = {'sk': 0, 'en': 1, 'uk': 2}
def t(k, lang): return T[k][L[lang]]

OK = '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l3.8 3.8L18 8"/></svg></i>'

def sluby(lang):
    return (f'\n        <div class="sluby rv in" data-d="2">'
            f'<span>{OK}<span>{t("sl1", lang)}</span></span>'
            f'<span>{OK}<span>{t("sl2", lang)}</span></span>'
            f'<span>{OK}<span>{t("sl3", lang)}</span></span></div>')

def firmy_odkaz(lang):
    app = 'app.html?lang=sk' if lang == 'sk' else 'app.html?lang=en'
    return f'\n        <a class="firm-cta rv in" data-d="3" href="{app}"><span>{t("fc1", lang)}</span><b>{t("fc2", lang)}</b></a>'

CSS = r'''
/* ===================== HORNÁ POLOVICA: sľuby, firmy, živé údaje v kartách ===================== */
.sluby{display:flex;flex-wrap:wrap;gap:.55rem 1.3rem;margin-top:1.15rem;font-size:.88rem;font-weight:500}
.sluby>span{display:inline-flex;align-items:center;gap:.5rem}
.sluby i{width:19px;height:19px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;background:var(--ok);color:#08150f}
.sluby svg{width:10px;height:10px;stroke:currentColor;stroke-width:3.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
.firm-cta{display:inline-flex;flex-wrap:wrap;align-items:center;gap:.4rem;margin-top:1.15rem;font-size:.86rem;color:var(--mute)}
.firm-cta b{color:var(--vio);font-weight:600;transition:transform .3s cubic-bezier(.22,1,.36,1)}
.firm-cta:hover b{transform:translateX(4px)}
.jc .chip.fast,.peek .tg .x2.fast{background:color-mix(in srgb,var(--ok) 16%,transparent);color:color-mix(in srgb,var(--ok) 72%,var(--ink))}
.jc .chip.sk2{background:color-mix(in srgb,var(--sun) 20%,transparent);color:color-mix(in srgb,var(--sun) 55%,var(--ink))}
.jc .chip.fast svg,.peek .tg .x2.fast svg{width:11px;height:11px;fill:currentColor;display:inline-block;vertical-align:-1px;margin-right:.25rem}
.jc .hz{display:inline-flex;align-items:center;gap:.2rem;margin-left:.45rem;font-weight:600;color:var(--ink);white-space:nowrap}
.jc .hz b{color:var(--sun)}
.jc .cmp{display:flex;align-items:center;gap:.4rem;margin-top:-.35rem;font-size:.78rem;font-weight:600;
  color:color-mix(in srgb,var(--ok) 72%,var(--ink))}
.jc .cmp svg{width:14px;height:14px;stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.jc .facts span.odp b{color:color-mix(in srgb,var(--ok) 72%,var(--ink));font-weight:600}
.peek .tg .x2{border-color:transparent;font-weight:600}
.peek .tg .x2.ov{background:color-mix(in srgb,var(--ok) 16%,transparent);color:color-mix(in srgb,var(--ok) 72%,var(--ink))}
@media (max-width:920px){
  /* karta ponuky sa na mobile zmestí celá aj s tlačidlom */
  #deck .deck-view{height:min(calc(100svh - 240px),560px)}
  .jc{gap:.6rem}
  .jc .L{gap:.5rem}
  .jc p{-webkit-line-clamp:2}
  .jc .cat{gap:.35rem}
  .jc .chip{padding:.2rem .58rem;font-size:.68rem}
  .jc .R{padding:.8rem .9rem;gap:.5rem}
  .jc .pay{font-size:clamp(1.45rem,6.6vw,1.9rem)}
  .jc .pay em{margin-top:.3rem}
  .jc .facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem .9rem;font-size:.72rem}
  .jc .facts span{flex-direction:column;justify-content:flex-start;gap:0;border:0;padding:0}
  .jc .facts b{text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .jc .facts span.odp{display:none}
  .jc .go{padding:.75rem 1.1rem}
  .jc .cmp{font-size:.74rem;margin-top:-.2rem}
}
@media (max-width:920px) and (max-height:700px){
  .jc p{display:none}
}
@media (max-width:620px){
  .sluby{gap:.45rem .9rem;font-size:.8rem;margin-top:.95rem}
  .sluby i{width:17px;height:17px}
  .firm-cta{font-size:.8rem;margin-top:.95rem}
}
'''

JS = r'''<script>
/* ---------- živé údaje v kartách ponúk: rýchla odpoveď, hodnotenia, skúšobná zmena, mzda v porovnaní ----------
   Zdroj: tie isté funkcie ako ponuky.html (jobsy_firm_stats, jobsy_hodnotenia, jobsy_skusky).
   Nič sa nedopočítava odhadom — keď údaj nie je, nič sa nezobrazí. */
(function(){
  var LG=String(document.documentElement.lang||'sk').slice(0,2);
  var TX={
    sk:{f1:'odpovedá do 1 dňa',f2:'odpovedá do 2 dní',sk:'Skúšobná zmena',odp:'Odpoveď do',ov:'Overená firma',hodn:'Hodnotenia od prijatých',
        min:'o {p} % nad minimálnou mzdou',sr:'o {p} % nad priemerom v SR',kraj:'o {p} % nad priemerom v kraji',
        pas:['Mzda pri každej ponuke','Odpoveď do 7 dní','Overené firmy','Skúšobná zmena','Hodnotenia od prijatých','Súrne na zajtra','Zadarmo pre všetkých']},
    en:{f1:'replies within a day',f2:'replies within 2 days',sk:'Trial shift',odp:'Reply by',ov:'Verified company',hodn:'Ratings from people they hired',
        min:'{p}% above the minimum wage',sr:'{p}% above the Slovak average',kraj:'{p}% above the regional average',
        pas:['Pay on every listing','A reply within 7 days','Verified companies','Trial shifts','Ratings from hires','Urgent shifts','Free for everyone']},
    uk:{f1:'відповідає протягом дня',f2:'відповідає протягом 2 днів',sk:'Пробна зміна',odp:'Відповідь до',ov:'Перевірена компанія',hodn:'Оцінки від найнятих людей',
        min:'на {p} % вище мінімальної зарплати',sr:'на {p} % вище середньої в СР',kraj:'на {p} % вище середньої в краї',
        pas:['Зарплата в кожному оголошенні','Відповідь протягом 7 днів','Перевірені компанії','Пробні зміни','Оцінки від найнятих','Термінова робота','Безкоштовно для всіх']}
  }[LG]||null;
  if(!TX)return;
  var FIRMY={},HODN={},SKUS={},J=function(){return window.JOBSY_J||{};};
  var esc=function(v){return String(v==null?'':v).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m];});};
  var BLESK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg>';
  var HORE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l5.5-5.5 3.5 3.5L20 7M14 7h6v6"/></svg>';
  /* minimálna mzda: NV SR č. 245/2025 Z. z. (2026), oznámenie MPSVR SR č. 232/2026 Z. z. (2027);
     priemerné mzdy: ŠÚ SR, rok 2025 — rovnaké čísla ako ponuky.html */
  function minimum(){return Date.now()>=Date.UTC(2026,11,31,23)?{mes:972,h:5.586}:{mes:915,h:5.259};}
  var SR=1620,KRAJ={'Bratislava':1949,'Trenčín':1522,'Prešov':1285};
  function porovnanie(j){
    var M=window.JOBSY_MZDA;if(!M||!j||!j.pay)return '';
    var typ=String(j.type||'');if(/živnos|contractor/i.test(typ))return '';
    var x=M.rozober(j.pay);if(!x||!x.od)return '';
    var jed=x.j||(x.od>=300?'mes':x.od<40?'h':'');
    var skr=/skrát|part/i.test(typ),brig=/brig|temporary|stáž|intern/i.test(typ),m=minimum();
    var p=function(v,r){return Math.round((v-r)/r*100);};
    if(jed==='h'){var a=p(x.od,m.h);return a>=5?TX.min.replace('{p}',a):'';}
    if(jed!=='mes')return '';
    var st=x.do?(x.od+x.do)/2:x.od;
    if(!skr&&!brig){
      var k=KRAJ[j.city];
      if(k&&st>k)return TX.kraj.replace('{p}',p(st,k));
      if(st>SR)return TX.sr.replace('{p}',p(st,SR));
    }
    var b=p(x.od,m.mes);return !skr&&b>=5?TX.min.replace('{p}',b):'';
  }
  window.JOBSY_POROVNANIE=porovnanie;
  function datumOdpovede(){
    var d=new Date(Date.now()+7*864e5),D=d.getDate(),Mo=d.getMonth();
    if(LG==='en')return D+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Mo];
    if(LG==='uk')return ('0'+D).slice(-2)+'.'+('0'+(Mo+1)).slice(-2);
    return D+'. '+(Mo+1)+'.';
  }
  function rychla(c){var s=FIRMY[c];return s&&typeof s.p==='number'&&s.h!=null&&s.h<=48&&s.p>=.8?s:null;}
  function cis(v){var t=(Math.round(v*10)/10).toFixed(1);return LG==='en'?t:t.replace('.',',');}
  function karta(el){
    var j=J()[el.dataset.j];if(!j)return;
    [].forEach.call(el.querySelectorAll('.x2'),function(n){n.remove();});
    var c=j.company_id,cat=el.querySelector('.cat');
    var r=c&&rychla(c);
    if(cat&&r)cat.insertAdjacentHTML('beforeend','<span class="chip fast x2">'+BLESK+esc(r.h<=24?TX.f1:TX.f2)+'</span>');
    if(cat&&SKUS[j.id])cat.insertAdjacentHTML('beforeend','<span class="chip sk2 x2">'+esc(TX.sk)+'</span>');
    var h=c&&HODN[c],firm=el.querySelector('.firm');
    if(firm&&h&&h.pocet)firm.insertAdjacentHTML('beforeend','<span class="hz x2" title="'+esc(TX.hodn)+'"><b>★</b>'+cis(h.priemer)+' ('+h.pocet+')</span>');
    var pay=el.querySelector('.pay'),cm=porovnanie(j);
    if(pay&&cm)pay.insertAdjacentHTML('afterend','<div class="cmp x2">'+HORE+'<span>'+esc(cm)+'</span></div>');
    var f=el.querySelector('.facts');
    if(f)f.insertAdjacentHTML('beforeend','<span class="odp x2">'+esc(TX.odp)+'<b>'+esc(datumOdpovede())+'</b></span>');
  }
  function nahlad(el){
    var j=J()[el.dataset.j];if(!j)return;
    [].forEach.call(el.querySelectorAll('.x2'),function(n){n.remove();});
    var tg=el.querySelector('.tg');if(!tg)return;
    var c=j.company_id,r=c&&rychla(c),ov=window.JOBSY_OVERENE&&window.JOBSY_OVERENE[c];
    if(ov&&!ov.j)tg.insertAdjacentHTML('beforeend','<span class="x2 ov">✓ '+esc(TX.ov)+'</span>');
    else if(r)tg.insertAdjacentHTML('beforeend','<span class="x2 fast">'+BLESK+esc(r.h<=24?TX.f1:TX.f2)+'</span>');
  }
  function vsetko(){
    [].forEach.call(document.querySelectorAll('#deckView .jc[data-j]'),karta);
    [].forEach.call(document.querySelectorAll('#peek .pc[data-j]'),nahlad);
    if(document.querySelector('#deckView .jc:not(.skel)'))pas();
  }
  var pasHotovy=false;
  function pas(){
    var mq=document.getElementById('mq');if(!mq||pasHotovy)return;
    var b=[].map.call(mq.querySelectorAll('b'),function(x){return x.textContent;}),set={},zoz=[];
    b.slice(0,Math.ceil(b.length/2)).forEach(function(x){var k=x.toLowerCase();if(!set[k]){set[k]=1;zoz.push(x);}});
    var mix=[],n=Math.max(zoz.length,TX.pas.length);
    for(var i=0;i<n;i++){if(zoz[i])mix.push(zoz[i]);if(TX.pas[i]&&!set[TX.pas[i].toLowerCase()])mix.push(TX.pas[i]);}
    var html=mix.map(function(x){return '<b>'+esc(x)+'</b>';}).join('');
    mq.innerHTML=html+html;pasHotovy=true;
  }
  var view=document.getElementById('deckView');
  if(view&&'MutationObserver' in window){
    new MutationObserver(vsetko).observe(view,{childList:true});
  }
  vsetko();
  /* údaje: ten istý klient ako zvyšok stránky */
  function nacitaj(){
    var sb=window.__sb||(typeof supabase!=='undefined'&&window.SB_URL?(window.__sb=supabase.createClient(window.SB_URL,window.SB_KEY)):null);
    if(!sb)return;
    var hotovo=function(){window.JOBSY_DATA={F:FIRMY,H:HODN,S:SKUS};vsetko();
      try{document.dispatchEvent(new Event('jobsy-data'));}catch(e){}};
    try{
      sb.rpc('jobsy_firm_stats').then(function(r){if(r&&!r.error&&Array.isArray(r.data))r.data.forEach(function(x){if(x&&x.c)FIRMY[x.c]=x;});hotovo();},function(){});
      sb.rpc('jobsy_hodnotenia').then(function(r){if(r&&!r.error&&Array.isArray(r.data))r.data.forEach(function(x){if(x&&x.company_id)HODN[x.company_id]=x;});hotovo();},function(){});
      sb.rpc('jobsy_skusky',{p_job:null}).then(function(r){if(r&&!r.error&&Array.isArray(r.data))r.data.forEach(function(x){
        if(x&&x.volne>0&&new Date(x.zaciatok)>new Date())SKUS[x.job_id]=1;});hotovo();},function(){});
      sb.rpc('jobsy_verified_firms').then(function(r){if(r&&!r.error&&Array.isArray(r.data)){
        var o=window.JOBSY_OVERENE=window.JOBSY_OVERENE||{};r.data.forEach(function(x){if(x&&x.c)o[x.c]=x;});}hotovo();},function(){});
    }catch(e){}
  }
  if(document.readyState==='complete')setTimeout(nacitaj,300);else addEventListener('load',function(){setTimeout(nacitaj,300);});
})();
</script>
'''
