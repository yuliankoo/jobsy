# -*- coding: utf-8 -*-
"""Sekcia Aktuálne ponuky, kreatívnejšie: obrovské obrysové slovo kategórie za kartou s počítadlom,
   živý riadok „naposledy pridaná…“, mzdový teplomer v karte, záverečná karta balíčka."""

SIDE = {'sk': ('<a class="deck-more rv" data-d="2" href="ponuky.html">Všetky ponuky →</a>'),
        'en': ('<a class="deck-more rv" data-d="2" href="ponuky-en.html">All jobs →</a>')}
CNT = '<div class="deck-cnt rv" data-d="1" aria-hidden="true"><b id="deckNum">01</b><span><em id="deckTot"></em><i id="deckCat"></i></span></div>'
def side(lang):
    return '<div class="deck-side">' + CNT + SIDE[lang] + '</div>'

CSS = r'''
/* ===================== AKTUÁLNE PONUKY: kreatívnejšie ===================== */
.deck-side{display:flex;align-items:flex-end;gap:clamp(1.2rem,3vw,2.6rem)}
.deck-cnt{display:flex;align-items:flex-end;gap:.75rem;line-height:.8}
.deck-cnt b{display:inline-block;font-family:var(--display);font-weight:800;letter-spacing:-.06em;
  font-size:clamp(3.4rem,6.2vw,5.6rem);color:transparent;-webkit-text-stroke:1.4px var(--ink);
  font-variant-numeric:tabular-nums;transition:transform .55s cubic-bezier(.22,1,.36,1),opacity .35s}
.deck-cnt b.zmena{transform:translateY(-35%);opacity:0}
.deck-cnt span{display:flex;flex-direction:column;gap:.4rem;padding-bottom:.4rem}
.deck-cnt em{font-style:normal;font-family:var(--mono);font-size:11px;letter-spacing:.2em;color:var(--mute)}
.deck-cnt i{font-style:normal;font-family:var(--display);font-weight:600;font-size:.86rem;line-height:1.2;color:var(--vio);
  max-width:15ch;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:color .4s}
.kicker .kl{display:inline-flex;align-items:center;gap:.45rem;margin-left:.2rem;color:var(--mute);letter-spacing:.14em}
.kicker .kl::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--ok);box-shadow:0 0 10px var(--ok);
  animation:pip 2.2s ease-in-out infinite}
.kicker .kl:empty{display:none}
/* mzdový teplomer */
.jc .meter{position:relative;margin:.75rem 0 .1rem;font-family:var(--body);font-weight:400;letter-spacing:0;line-height:1.2}
.jc .mtr{position:relative;height:8px;border-radius:8px;background:var(--edge)}
.jc .mtr b{position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:linear-gradient(90deg,var(--vio),var(--acc,var(--sun)));
  animation:mtr 1.3s cubic-bezier(.22,1,.36,1) both}
@keyframes mtr{from{width:0}}
.jc .mtr i{position:absolute;top:-4px;bottom:-4px;width:2px;border-radius:2px;background:var(--mute);transform:translateX(-1px)}
.jc .mtl{position:relative;height:1.1rem;margin-top:.3rem;font-family:var(--mono);font-size:9.5px;letter-spacing:.06em;color:var(--mute)}
.jc .mtl span{position:absolute;top:0;transform:translateX(-50%);white-space:nowrap}
/* záverečná karta */
.jc.koniec{background:linear-gradient(130deg,color-mix(in srgb,var(--vio) 18%,var(--card)),color-mix(in srgb,var(--sun) 10%,var(--card)))}
.jc.koniec::before{background:linear-gradient(var(--vio),var(--sun))}
.jc.koniec h3{font-size:clamp(1.4rem,2.6vw,2.1rem)}
.jc.koniec .R{background:color-mix(in srgb,var(--card) 70%,transparent)}
.jc .ks{list-style:none;display:flex;flex-direction:column;gap:.6rem;font-size:.9rem}
.jc .ks li{display:flex;align-items:center;gap:.6rem}
.jc .ks i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;background:var(--ok);color:#08150f}
.jc .ks svg{width:11px;height:11px;stroke:currentColor;stroke-width:3.2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.jc .go2{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;font-size:.86rem;font-weight:600;color:var(--ink);
  border:1.5px solid var(--edge);border-radius:100px;padding:.85rem 1.3rem;transition:border-color .3s,color .3s,transform .3s}
.jc .go2:hover{border-color:var(--sun);color:var(--sun);transform:translateY(-2px)}
@media (max-width:920px){
  .jc .meter{display:none}
  .jc.koniec h3{font-size:1.3rem}
  .jc .ks{font-size:.82rem;gap:.4rem}
  .jc .go2{padding:.7rem 1.1rem}
}
@media (max-width:920px){.deck-cnt{display:none}}
@media (max-width:620px){.kicker .kl{display:none}}
@media (min-width:921px){
  .deck-stage{box-sizing:border-box;padding:calc(78px + env(safe-area-inset-top,0px)) 0 18px}
  #deck .deck-view{height:min(calc(100svh - 360px),620px)}
}
@media (min-width:921px) and (max-height:940px){
  .jc{padding:1.35rem 1.6rem;gap:1.5rem}
  .jc .R{padding:1rem 1.2rem;gap:.6rem}
  .jc .meter{display:none}
  .jc .pay{font-size:clamp(1.6rem,3vw,2.2rem)}
  .jc .facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem 1rem;font-size:.78rem}
  .jc .facts span{flex-direction:column;justify-content:flex-start;gap:0;border:0;padding:0}
  .jc .facts b{text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .jc .go,.jc .go2{padding:.8rem 1.2rem}
}
@media (min-width:921px) and (max-height:720px){
  .jc p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .jc .cmp{display:none}
  .jc.koniec .ks{display:none}
}
@media (prefers-reduced-motion:reduce){.jc .mtr b{animation:none}}
'''

# záverečná karta — musí existovať skôr, než hlavný skript vykreslí balíček
PRED = r'''
<script>
/* záverečná karta balíčka ponúk (volá ju vykresli() v hlavnom skripte) */
window.JOBSY_KONIEC=function(){
  var LG=String(document.documentElement.lang||'sk').slice(0,2);
  var T={sk:{c:'Všetky ponuky',h:'Nenašiel si to pravé?',p:'V zozname si ponuky zoradíš podľa mzdy alebo podľa toho, ako ďaleko sú od teba. A strážca ponúk ti nové pošle e-mailom.',
        a:'Najvyššia mzda navrchu',b:'Najbližšie k tebe',d:'Nové ponuky e-mailom',g:'Všetky ponuky',s:'Zapnúť strážcu',r:'Všetky',u:'/ponuky.html'},
     en:{c:'All jobs',h:'Not the right one yet?',p:'In the job list you can sort by pay or by how far the job is from you. And job alerts email you the new ones.',
        a:'Highest pay first',b:'Closest to you',d:'New jobs by email',g:'All jobs',s:'Turn on job alerts',r:'All',u:'/ponuky-en.html'},
     uk:{c:'Усі вакансії',h:'Ще не знайшли те, що треба?',p:'У списку вакансії можна впорядкувати за зарплатою або за відстанню від вас. А нові вакансії ми надішлемо на e-mail.',
        a:'Найвища зарплата зверху',b:'Найближчі до вас',d:'Нові вакансії на e-mail',g:'Усі вакансії',s:'Увімкнути сповіщення',r:'Усі',u:'/ponuky-ua.html'}}[LG];
  if(!T)return null;
  var ok='<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l3.8 3.8L18 8"/></svg></i>';
  var el=document.createElement('article');el.className='jc koniec';el.dataset.rail=T.r;
  el.innerHTML='<div class="L"><div class="cat"><span class="chip new">'+T.c+'</span></div>'+
    '<h3>'+T.h+'</h3><p>'+T.p+'</p></div>'+
    '<div class="R"><ul class="ks"><li>'+ok+T.a+'</li><li>'+ok+T.b+'</li><li>'+ok+T.d+'</li></ul>'+
    '<a class="go" href="'+T.u+'">'+T.g+' <span aria-hidden="true">→</span></a>'+
    '<a class="go2" href="/app.html?lang='+LG+'">'+T.s+'</a></div>';
  return el;
};
</script>'''

VYKRESLI_A = "  N=cards.length;\n  nakukni(rows);pas(rows);vyskaDrahy();layout();"
VYKRESLI_B = ("  if(!empty&&rows.length>1&&window.JOBSY_KONIEC){var ke=window.JOBSY_KONIEC();if(ke){\n"
              "    view.appendChild(ke);cards.push(ke);var ki=cards.length-1;\n"
              "    if(drail){var kb=document.createElement('button');kb.type='button';kb.textContent=ke.dataset.rail;\n"
              "      kb.addEventListener('click',function(){skoc(ki);});drail.appendChild(kb);}}}\n" + VYKRESLI_A)

PO = r'''<script>
/* ---------- Aktuálne ponuky: slovo kategórie za kartou, počítadlo, „naposledy pridaná“, mzdový teplomer ---------- */
(function(){
  var LG=String(document.documentElement.lang||'sk').slice(0,2);
  var TX={sk:{kon:'jobsy.sk',nove:'naposledy pridaná {t}',dnes:'dnes',vcera:'včera',dni:'pred {n} dňami',tyz:'pred {n} týž.',min:'min.',sr:'Ø SR'},
          en:{kon:'jobsy.sk',nove:'latest added {t}',dnes:'today',vcera:'yesterday',dni:'{n} days ago',tyz:'{n} wk ago',min:'min.',sr:'SK avg'},
          uk:{kon:'jobsy.sk',nove:'остання додана {t}',dnes:'сьогодні',vcera:'вчора',dni:'{n} дн. тому',tyz:'{n} тиж. тому',min:'мін.',sr:'сер. СР'}}[LG];
  if(!TX)return;
  var rail=document.getElementById('deckRail'),view=document.getElementById('deckView');
  var num=document.getElementById('deckNum'),tot=document.getElementById('deckTot'),cat=document.getElementById('deckCat');
  var J=function(){return window.JOBSY_J||{};},posl=-1;
  function aktivna(){
    if(!rail||!view)return;
    var b=[].slice.call(rail.children),i=b.findIndex(function(x){return x.classList.contains('on');});
    if(i<0||i===posl)return;posl=i;
    var karty=view.querySelectorAll('.jc:not(.skel)'),k=karty[i];if(!k)return;
    var pocet=view.querySelectorAll('.jc[data-j]').length,kon=k.classList.contains('koniec');
    var n=kon?'→':('0'+(i+1)).slice(-2);
    if(tot)tot.textContent=kon?'':'/ '+('0'+pocet).slice(-2);
    if(cat){cat.textContent=kon?TX.kon:((k.querySelector('.cat .chip')||{}).textContent||'');cat.style.color=kon?'':(k.style.getPropertyValue('--acc')||'');}
    if(num&&num.textContent!==n){num.classList.add('zmena');setTimeout(function(){num.textContent=n;num.classList.remove('zmena');},220);}
  }
  if(rail&&'MutationObserver' in window)new MutationObserver(aktivna).observe(rail,{subtree:true,attributes:true,attributeFilter:['class'],childList:true});
  /* naposledy pridaná */
  function zivo(){
    var el=document.getElementById('deckLive');if(!el)return;
    var t=0;Object.keys(J()).forEach(function(k){var c=new Date(J()[k].created_at).getTime();if(c>t)t=c;});
    /* ukazuje sa len vtedy, keď pribudla ponuka za posledný týždeň */
    if(!t||Date.now()-t>7*864e5){el.textContent='';return;}
    var d=Math.floor((Date.now()-t)/864e5),s=d<=0?TX.dnes:d===1?TX.vcera:d<7?TX.dni.replace('{n}',d):TX.tyz.replace('{n}',Math.floor(d/7));
    el.textContent=TX.nove.replace('{t}',s);
  }
  /* mzdový teplomer: tie isté oficiálne čísla ako „Mzda v porovnaní“ */
  function minimum(){return Date.now()>=Date.UTC(2026,11,31,23)?{mes:972,h:5.586}:{mes:915,h:5.259};}
  function teplomer(el){
    var j=J()[el.dataset.j],M=window.JOBSY_MZDA;if(!j||!M||!j.pay)return;
    var st=el.querySelector('.meter');if(st)st.remove();
    var typ=String(j.type||'');if(/živnos|contractor/i.test(typ))return;
    var x=M.rozober(j.pay);if(!x||!x.od)return;
    var jed=x.j||(x.od>=300?'mes':x.od<40?'h':''),m=minimum(),v=x.do?(x.od+x.do)/2:x.od,znacky=[];
    var skr=/skrát|part/i.test(typ),brig=/brig|temporary|stáž|intern/i.test(typ);
    if(jed==='h')znacky.push([m.h,TX.min]);
    else if(jed==='mes'&&!skr&&!brig){znacky.push([m.mes,TX.min]);znacky.push([1620,TX.sr]);}
    else return;
    var max=Math.max(v,znacky[znacky.length-1][0])*1.18,pc=function(a){return Math.min(100,a/max*100).toFixed(1)+'%';};
    var pay=el.querySelector('.pay');if(!pay)return;
    var h='<div class="meter" aria-hidden="true"><div class="mtr"><b style="width:'+pc(v)+'"></b>'+
      znacky.map(function(z){return '<i style="left:'+pc(z[0])+'"></i>';}).join('')+'</div><div class="mtl">'+
      znacky.map(function(z){return '<span style="left:'+pc(z[0])+'">'+z[1]+'</span>';}).join('')+'</div></div>';
    pay.insertAdjacentHTML('beforeend',h);
  }
  function vsetko(){
    if(!view)return;
    [].forEach.call(view.querySelectorAll('.jc[data-j]'),function(el){if(!el.querySelector('.meter'))teplomer(el);});
    zivo();posl=-1;aktivna();
  }
  if(view&&'MutationObserver' in window)new MutationObserver(function(){setTimeout(vsetko,0);}).observe(view,{childList:true});
  vsetko();
})();
</script>
'''
