/* Prekladač inzerátov (prekladac.html). Všetko beží v prehliadači, text inzerátu sa nikam neposiela. */
(function(){
var SLOVNIK = [
[/len vybran\w*( uchadzac\w*| kandidat\w*)?|iba vybran\w*( uchadzac\w*)?|vybran\w* (uchadzac|kandidat)\w*/, 'Ostatným neodpíšeme.'],
[/(doterajs|predchadzajuc|sucasn|posledn)\w* (plat|mzd)\w*/, 'Na toto sa už pýtať nesmú. Zákon platí od 7. júna 2026.'],
[/mlad\w*,? (a )?dynamick\w* (kolektiv|tim)\w*|mlad\w* (kolektiv|tim)\w*|dynamick\w* (kolektiv|tim)\w*/, 'Starší dlho nevydržali.'],
[/rodinn\w* (atmosfer|prostred|firm|kolektiv)\w*|ako (jedna )?rodina/, 'Aj sa hádame ako rodina.'],
[/(motivuj|atraktivn|nadpriemern|konkurencieschopn|zaujimav|adekvatn|lukrativn)\w* (financn\w* |mzdov\w* |platov\w* )?(ohodnoten|mzd|plat|odmen|podmienk)\w*/, 'Číslo radšej nenapíšeme.'],
[/(mzd|plat|odmen)\w* (podla )?dohod\w*|dohodou/, 'Povedz sumu prvý. My ponúkneme menej.'],
[/neobmedzen\w* (zarob|prij)\w*|zarob\w* zavisi\w*|zavisi (len )?od (teba|vas)/, 'Zdola tiež nie je obmedzený.'],
[/(profesijn|osobnostn|osobn)\w* (rast|rozvoj)\w*/, 'Porastieš ty. Mzda nie.'],
[/karier\w* (rast|postup)\w*|moznost\w* (rastu|postupu)/, 'Nový názov pozície, starý plat.'],
[/odolnos\w* voci stresu|zvlada\w* stres\w*|stresov\w* situaci\w*|prac\w* pod tlakom/, 'Stres dodáme.'],
[/(flexibiln|pruzn)\w* pracovn\w* (cas|dob)\w*/, 'Začiatok je voľný. Koniec tiež.'],
[/(casov\w* )?flexibil\w*/, 'Zavoláme ti v nedeľu večer.'],
[/proaktivn\w*( pristup\w*)?|iniciativ\w*/, 'Robota navyše sa vždy nájde.'],
[/samostatn\w*/, 'Zaučiť ťa nemá kto.'],
[/multitasking\w*|viacer\w* uloh\w* naraz/, 'Traja ľudia v jednom.'],
[/loajaln\w*|lojaln\w*/, 'Nepýtaj si viac.'],
[/teambuilding\w*|firemn\w* akci\w*/, 'Aj víkend ti naplánujeme.'],
[/(cerstv\w* )?ovoci\w*|kav\w* (a caj|zadarmo|na pracovisku)/, 'Toto je ten benefit.'],
[/(prijemn|priatelsk)\w* (pracovn\w* )?(prostred|kolektiv|atmosfer)\w*/, 'V kuchynke je kvet.'],
[/(stabiln|siln)\w*( a (stabiln|siln)\w*)? (spolocnost|firm)\w*/, 'Stabilne hľadáme ľudí.'],
[/nastup\w* (mozny )?ihned|ihned/, 'Niekto práve odišiel.'],
[/fotografi\w*|s fotkou/, 'Na čo fotku?'],
[/vlastn\w* (aut|vozidl)\w*/, 'Benzín nespomíname.'],
[/chut\w* (sa )?(ucit|vzdelavat)\w*/, 'Školenie nebude.'],
[/(vhodn\w* )?(aj )?pre absolvent\w*/, 'Platíme ako absolventovi.'],
[/reprezentat\w*/, 'Košeľa na vlastné náklady.'],
[/na zivnost|na ico|zivnostensk\w*/, 'Dovolenku si zaplatíš ty.'],
[/komunikativn\w*|komunikacn\w* (zrucnost|schopnost)\w*/, 'Telefón budeš dvíhať ty.'],
[/nadsen\w*/, 'Nájom nadšením nezaplatíš.'],
[/vyzv\w*/, 'Problém, ktorý nikto nechcel.'],
[/zodpovedn\w*/, 'Keď sa to pokazí, môžeš za to ty.']
];
var UKAZKY=[
'Do mladého dynamického kolektívu hľadáme posilu na recepciu v Žiline.\nPonúkame motivujúce finančné ohodnotenie a možnosť kariérneho rastu.\nVyžadujeme časovú flexibilitu a odolnosť voči stresu.\nV životopise uveďte predchádzajúci plat.\nKontaktovať budeme len vybraných uchádzačov.',
'Stabilná spoločnosť hľadá samostatného kolegu do obchodu.\nMzda dohodou, neobmedzený zárobok.\nPonúkame čerstvé ovocie, teambuildingy a rodinnú atmosféru.\nVlastné auto výhodou. Nástup ihneď.',
'Predavač/ka do pekárne v Nitre. Mzda 7,20 € / hod. brutto, ranné zmeny od 5:00 do 13:00. Nástup 1. februára.'];
function hole(s){return s.normalize('NFC').split('').map(function(z){return z.normalize('NFD')[0];}).join('').toLowerCase();}
/* suma mzdy v texte: „1 200 – 1 500 € mesačne“, „1.500,- EUR“, „€ 1500“, „7,20 €/hod“; príspevky a bonusy sa neberú */
function suma(t,h){
  var C='\\d{1,3}(?:[ .\\u00a0]\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?',Z='(?:,[-–])?\\s*(?:€|eur[a-z]*)',
    re=new RegExp('(?:(?:€|eur)\\s*('+C+')|('+C+')(?:,[-–])?(?:\\s*(?:€|eur[a-z]*))?\\s*(?:-|–|až|do)\\s*('+C+')'+Z+'|('+C+')'+Z+')(?:[^\\S\\n]*(?:brutto|v hrubom|hrub[a-zéý]*))?[^\\S\\n]*(?:\\/|za|na)?[^\\S\\n]*(h\\b|hod|mes|de[nň])?','gi'),m,naj=null;
  while((m=re.exec(t))){
    var pred=h.slice(Math.max(0,m.index-45),m.index).split('\n').pop(),po=h.slice(m.index+m[0].length,m.index+m[0].length+25).split('\n')[0];
    if(/(prispev|bonus|poukaz|poukaž|kauci|kredit|stravn|gastro|naklad|obrat)\w*[^.]*$/.test(pred)&&!/(mzd|plat|odmen)\w*[^.]*$/.test(pred))continue;
    var x={c:m[2]?m[2].trim()+' – '+m[3].trim():(m[1]||m[4]).trim(),j:m[5]?hole(m[5])[0]:/^\W*(mesac|\/ ?mes)/.test(po)?'m':/^\W*(hod|\/ ?h)/.test(po)?'h':'',v:/(mzd|plat|odmen|zarob|hrub|brutto)/.test(pred+' '+po)};
    if(!naj||(x.v&&!naj.v))naj=x;
    if(naj.v)break;
  }
  return naj?naj.c.replace(/(\d)\.(\d{3})/g,'$1 $2')+' €'+({h:' / h',m:' / mes',d:' / deň'}[naj.j]||''):'';
}
function preloz(text){
  var t=String(text||'').slice(0,8000).normalize('NFC'),frazy=[],pouzite={};
  t.replace(/([.!?])\s+/g,'$1\n').split(/\n+/).map(function(v){return v.replace(/^[\s\-•*–·]+/,'').trim();}).filter(Boolean).forEach(function(veta){
    var h=hole(veta),naj=[];
    SLOVNIK.forEach(function(p,i){
      if(pouzite[i])return;
      var m=p[0].exec(h);
      if(!m||(m.index>0&&/[a-z]/.test(h[m.index-1])))return;
      var od=m.index,po=od+m[0].length;
      if(naj.some(function(n){return od<n.po&&po>n.od;}))return;
      naj.push({od:od,po:po,p:p[1]});pouzite[i]=1;
    });
    naj.sort(function(a,b){return a.od-b.od;}).forEach(function(n){
      var viac=naj.length>1||veta.length>110,pred=viac?'':veta.slice(0,n.od),po=viac?'':veta.slice(n.po),fr=veta.slice(n.od,n.po).trim();
      frazy.push({pred:pred,fraza:pred?fr:fr[0].toUpperCase()+fr.slice(1),po:po,preklad:n.p});
    });
  });
  var h=hole(t),m=suma(t,h),chyba=[];
  if(!m)chyba.push(['Suma.','Zamestnávateľ má v ponuke uviesť základnú zložku mzdy. Prikazuje mu to zákon o službách zamestnanosti (§ 62 ods. 2).']);
  if(!/\d{1,2}[:.]\d{2}|zmen|uvaz|hodin|brigad|pracovn\w* cas|vikend/.test(h))chyba.push(['Pracovný čas.','Nevieš, či je to na celý týždeň, na zmeny alebo na víkendy.']);
  if(!/nastup|ihned/.test(h))chyba.push(['Nástup.','Nevieš, odkedy ťa potrebujú.']);
  return {frazy:frazy,chyba:chyba,mzda:m};
}
function pocet(n){return n===1?'jedna fráza':n<5?n+' frázy':n+' fráz';}
window.JobsyPrekladac={preloz:preloz,pocet:pocet,UKAZKY:UKAZKY};

/* ---------- stránka ---------- */
var tx=document.getElementById('txt');if(!tx)return;
var $=function(i){return document.getElementById(i);},V=null,uk=0;
function el(t,c,s){var e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e;}
function ukaz(){
  V=preloz(tx.value);var n=V.frazy.length;
  $('vNad').textContent=n?'V inzeráte '+(n>1&&n<5?'sú ':'je ')+pocet(n)+'.':'Žiadna fráza. Buď je to dobrý inzerát, alebo nový druh.';
  var ul=$('vFr');ul.replaceChildren();
  V.frazy.forEach(function(f){var li=el('li'),o=el('span','o');if(f.pred)o.append(f.pred);o.append(el('s','',f.fraza));if(f.po)o.append(f.po);li.append(o,el('b','',f.preklad));ul.append(li);});
  ul.hidden=!n;
  $('vChN').textContent=V.chyba.length?'Čo tam zabudli napísať':'Nič podstatné nechýba';
  var c=$('vCh');c.replaceChildren();
  (V.chyba.length?V.chyba:[['Mzda, čas aj nástup sú tam.','Takto má inzerát vyzerať.']]).forEach(function(x){var li=el('li');li.append(el('b','',x[0]),' '+x[1]);c.append(li);});
  $('vMz').textContent=V.mzda||'neuvedená';$('vMz').className=V.mzda?'':'niet';
}
$('go').addEventListener('click',function(){
  if(!tx.value.trim()){tx.focus();return;}
  ukaz();
  var r=$('vys');if(r.getBoundingClientRect().top>innerHeight*.6)r.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
});
$('ina').addEventListener('click',function(){uk=(uk+1)%UKAZKY.length;tx.value=UKAZKY[uk];ukaz();});
$('vym').addEventListener('click',function(){tx.value='';tx.focus();});
tx.value=UKAZKY[0];ukaz();

/* obrázok na story — kreslí sa priamo v zariadení */
function obrazok(){
  return Promise.all([document.fonts.load('800 80px Unbounded','Ľšč'),document.fonts.load('500 40px "Space Grotesk"','Ľšč'),document.fonts.load('600 40px "Space Grotesk"','Ľšč')]).then(function(){
    var W=1080,H=1920,X=84,S=W-2*X,k=document.createElement('canvas');k.width=W;k.height=H;var c=k.getContext('2d');
    c.fillStyle='#090813';c.fillRect(0,0,W,H);
    var g=c.createRadialGradient(W,0,0,W,0,1250);g.addColorStop(0,'rgba(123,92,255,.34)');g.addColorStop(1,'rgba(123,92,255,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
    function p(v,w,f){c.font=w+' '+v+'px '+(f==='U'?'Unbounded':'"Space Grotesk"')+', sans-serif';if('letterSpacing' in c)c.letterSpacing=f==='U'?(-v*.035)+'px':'0px';}
    function zalom(t,max){var r=[],a='';t.split(' ').forEach(function(s){var b=a?a+' '+s:s;if(!a||c.measureText(b).width<=max)a=b;else{r.push(a);a=s;}});if(a)r.push(a);return r;}
    var y=290;p(54,800,'U');var x=X;[['jobsy','#EEF0FF'],['.','#FFD24A'],['sk','#EEF0FF']].forEach(function(a){c.fillStyle=a[1];c.fillText(a[0],x,y);x+=c.measureText(a[0]).width;});
    y=430;p(82,800,'U');c.fillStyle='#EEF0FF';zalom('Preložili sme inzerát',S).forEach(function(r){c.fillText(r,X,y);y+=94;});
    y+=26;
    var fr=V.frazy.slice(0,4),zv=V.frazy.length-fr.length;
    if(!fr.length)fr=[{fraza:'žiadna fráza',preklad:'Slušný inzerát.'}];
    fr.forEach(function(f){
      if(y>1230)return;
      p(38,500,'S');var o=zalom(f.fraza.charAt(0).toUpperCase()+f.fraza.slice(1),S);if(o.length>2)o=o.slice(0,2);
      o.forEach(function(r){c.fillStyle='#A5A6BA';c.fillText(r,X,y);c.fillStyle='#FFD24A';c.fillRect(X-4,y-14,c.measureText(r).width+8,5);y+=48;});
      y+=14;p(48,800,'U');c.fillStyle='#FFD24A';zalom(f.preklad,S).slice(0,3).forEach(function(r){c.fillText(r,X,y);y+=60;});
      y+=30;
    });
    if(zv>0&&y<1290){p(36,500,'S');c.fillStyle='#A5A6BA';c.fillText('a ešte '+pocet(zv).replace('fráza','frázu').replace('jedna','jednu'),X,y);}
    var ky=1340;c.beginPath();if(c.roundRect)c.roundRect(X,ky,S,150,40);else c.rect(X,ky,S,150);c.fillStyle='#12101F';c.fill();c.strokeStyle='#2A2838';c.lineWidth=2;c.stroke();
    p(40,500,'S');c.fillStyle='#EEF0FF';c.fillText('Mzda v inzeráte',X+44,ky+88);
    var mz=V.mzda||'neuvedená',v=56;do{p(v,800,'U');v-=2;}while(c.measureText(mz).width>S-88-340&&v>24);
    c.fillStyle='#FFD24A';c.textAlign='right';c.fillText(mz,X+S-44,ky+92);c.textAlign='left';
    p(44,600,'S');var t='jobsy.sk/prekladac',tw=c.measureText(t).width;c.beginPath();if(c.roundRect)c.roundRect(X,ky+190,tw+96,104,52);else c.rect(X,ky+190,tw+96,104);c.fillStyle='#FFD24A';c.fill();
    c.fillStyle='#0A0A14';c.fillText(t,X+48,ky+257);
    return new Promise(function(ok,zle){k.toBlob(function(b){b?ok(b):zle();},'image/png');});
  });
}
window.JobsyPrekladac.obrazok=obrazok;
addEventListener('load',function(){
  var Z=window.JobsyZdielat;if(!Z)return;var t={kop:'Odkaz je skopírovaný',cakaj:'Pripravujem…',este:'Hotovo, ťukni ešte raz',chyba:'Nepodarilo sa'};
  Z.obrazok($('zdS'),{vytvor:obrazok,kluc:function(){return JSON.stringify(V);},subor:'jobsy-preklad-inzeratu.png',nazov:'Preložili sme inzerát'},t);
  Z.odkaz($('zdB'),{url:'https://www.jobsy.sk/prekladac',nazov:'Prekladač inzerátov — Jobsy.sk'},t);
});
})();
