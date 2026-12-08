/* ================= NOVÉ FUNKCIE =================
   1) Peňaženka brigádnika   — zárobky + odvodová úľava + hranica pre daňové priznanie (vidí len uchádzač)
   2) Skúšobná zmena          — firma vypíše termíny, uchádzač si jeden rezervuje
   3) Súrne na zajtra         — firma upozorní ľudí v okolí, ktorí si to zapli (/api/surne)
   4) Hodnotenia firiem       — len od ľudí, ktorých firma cez Jobsy prijala
   5) Anonymná prihláška      — firma vidí profil bez mena, kým neklikne „Mám záujem“
   Databáza: supabase-nastavenie.sql, časti 13–17. */
const FN={hodn:null,skusky:null,moje:null,mojeRec:null,firmaSk:null,surne:null,recFirma:null,adminRec:null,
  email:null,pen:null,penUl:null,penErr:'',penRok:new Date().getFullYear(),penBusy:false,busy:false,odpoved:null,ok:{}};
/* overené čísla: Sociálna poisťovňa (odvodová úľava 200 € → 300 € od 1. 1. 2027),
   Finančná správa SR (daňové priznanie nad 2 983,37 € za rok 2026; 2025: 2 876,90 €;
   2027: polovica nezdaniteľnej časti 6 199,62 € = 3 099,81 €) */
const PEN_LIM={2025:{ul:200,dp:2876.90},2026:{ul:200,dp:2983.37},2027:{ul:300,dp:3099.81}};
const PEN_DOH=[['dobps','Dohoda o brigádnickej práci študentov'],['dopc','Dohoda o pracovnej činnosti'],
  ['dovp','Dohoda o vykonaní práce'],['pp','Pracovný pomer'],['zivnost','Živnosť'],['ine','Iné']];
const PEN_DOH_KR={dobps:'DoBPŠ',dopc:'DoPČ',dovp:'DoVP',pp:'PP',zivnost:'živnosť',ine:'iné'};
const fnLoc=()=>uaOn()?(LANG==='uk'?'uk-UA':'en-GB'):'sk-SK';
const fnEur=n=>{n=Math.round((+n||0)*100)/100;return n.toLocaleString('sk-SK',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+' €';};
const fnNorm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
function fnTermin(z,k){
  const a=new Date(z),b=new Date(k),L=fnLoc();
  const d=a.toLocaleDateString(L,{weekday:'short',day:'numeric',month:'numeric'});
  const h=x=>x.toLocaleTimeString(L,{hour:'numeric',minute:'2-digit'});
  return d+' · '+h(a)+'–'+h(b);
}
const fnHviezdy=n=>{n=Math.round(+n||0);return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n);};
const fnCislo=n=>String(n).replace('.',',');

/* ---------- načítanie ---------- */
async function fnRpc(n,a){try{const r=await sb.rpc(n,a||{});return r.error?null:r.data;}catch(e){return null;}}
async function fnPoNacitani(){
  if(!sb||!me||!me.real)return;
  if(me.role==='worker'){
    const [sk,moje,rec]=await Promise.all([fnRpc('jobsy_skusky',{p_job:null}),fnRpc('jobsy_moje_skusky'),
      sb.from('recenzie').select('*').then(r=>r.error?null:r.data,()=>null)]);
    FN.skusky=Array.isArray(sk)?sk:[];FN.moje=Array.isArray(moje)?moje:[];
    FN.mojeRec={};(rec||[]).forEach(r=>{FN.mojeRec[r.app_id]=r;});
    if(!FN.hodn)await fnNacitajHodn();
  }else if(me.role==='company'){
    const [an,sk,su,rf]=await Promise.all([fnRpc('jobsy_anonymne'),fnRpc('jobsy_skusky_firmy'),
      sb.from('surne').select('*').order('created_at',{ascending:false}).limit(50).then(r=>r.error?null:r.data,()=>null),
      fnRpc('jobsy_recenzie_firmy',{p_company:me.id})]);
    FN.firmaSk=Array.isArray(sk)?sk:null;FN.surne=Array.isArray(su)?su:null;FN.recFirma=rf&&typeof rf==='object'?rf:null;
    if(Array.isArray(an)){
      const uz=new Set(R.apps.map(a=>String(a.id)));
      an.forEach(a=>{if(uz.has(String(a.id)))return;
        R.apps.push({id:a.id,jobId:a.job_id,workerId:null,status:a.status,ts:new Date(a.created_at).getTime(),
          jobTitle:(R.jobs.find(j=>j.id===a.job_id)||{}).title||'—',autoClosed:!!a.auto_closed,
          decidedAt:a.decided_at?new Date(a.decided_at).getTime():null,anon:true,
          workerName:a.prezyvka,workerCity:a.city||'—',
          prof:{bio:a.bio,zrucnosti:a.zrucnosti,jazyky:a.jazyky,vodicak:a.vodicak,dostupnost:a.dostupnost,hladam:a.hladam||[]}});});
      R.apps.sort((x,y)=>y.ts-x.ts);
    }
  }
}
async function fnNacitajHodn(){
  const d=await fnRpc('jobsy_hodnotenia');FN.hodn={};
  (Array.isArray(d)?d:[]).forEach(r=>{FN.hodn[r.company_id]=r;});
}
{const l0=loadRealData;loadRealData=async function(){await l0();try{await fnPoNacitani();}catch(e){console.error('fnPoNacitani',e);}};}

/* príchod z upozornenia / e-mailu: app.html?job=ID → po prihlásení otvor detail ponuky */
(function(){try{const u=new URLSearchParams(location.search),j=u.get('job');
  if(j&&/^\d+$/.test(j)){sessionStorage.setItem('jobsy_job',j);u.delete('job');
    history.replaceState(null,'',location.pathname+(u.toString()?'?'+u:'')+location.hash);}}catch(e){}})();
function funkciePoPrihlaseni(){
  if(!me||me.role!=='worker')return;
  let j=null;try{j=sessionStorage.getItem('jobsy_job');sessionStorage.removeItem('jobsy_job');}catch(e){}
  if(j&&R.jobs.some(x=>String(x.id)===j)){tab='jobs';modal={type:'jobdet',id:+j};render();}
}

/* ---------- 4) hodnotenia: odznak pri firme ---------- */
function hodnOdznak(companyId){
  const h=FN.hodn&&FN.hodn[companyId];if(!h||!h.pocet)return '';
  return `<span class="hodn" title="Hodnotenie od ľudí, ktorých firma prijala"><i aria-hidden="true">★</i><span data-nt>${fnCislo(h.priemer)}</span><small data-nt>(${h.pocet})</small></span>`;
}

/* ---------- 2) skúšobná zmena: riadok v karte ponuky (uchádzač) ---------- */
function skuskaRiadok(j){
  if(!me||me.role!=='worker'||!FN.skusky)return '';
  const moja=(FN.moje||[]).find(r=>r.job_id===j.id&&!r.zrusena&&new Date(r.zaciatok)>new Date());
  if(moja)return `<div class="sk-row moja"><span class="sk-ic" aria-hidden="true">🗓</span><span><b>Tvoja skúšobná zmena</b> <span data-nt>${esc(fnTermin(moja.zaciatok,moja.koniec))}</span></span><button class="lnk" type="button" onclick="act.skuskaOtvor(${j.id})">Zmeniť</button></div>`;
  const t=FN.skusky.filter(s=>s.job_id===j.id&&s.volne>0);
  if(!t.length)return '';
  return `<div class="sk-row"><span class="sk-ic" aria-hidden="true">🗓</span><span><b>Skúšobná zmena</b> <span class="sk-n" data-nt>${esc(fnTermin(t[0].zaciatok,t[0].koniec))}${t.length>1?' +'+(t.length-1):''}</span></span><button class="btn g s" type="button" onclick="act.skuskaOtvor(${j.id})">Vybrať termín</button></div>`;
}
function viewSkuskaModal(){
  const j=R.jobs.find(x=>x.id===modal.id);
  const t=(FN.skusky||[]).filter(s=>s.job_id===modal.id);
  const moja=(FN.moje||[]).find(r=>r.job_id===modal.id&&!r.zrusena&&new Date(r.zaciatok)>new Date());
  const app=(R.apps||[]).find(a=>a.jobId===modal.id);
  return `<div class="modal-bg" onclick="if(event.target===this)act.closeModal()"><div class="modal sk-modal" role="dialog" aria-modal="true" aria-labelledby="sk-h">
    <h3 id="sk-h">Skúšobná zmena</h3>
    <div class="sub" style="margin-bottom:1rem"><span data-nt>${esc(j?j.title:'')}</span> · <span data-nt>${esc(j?j.companyName:'')}</span></div>
    ${moja?`<div class="sk-moja-box"><b>Tvoj termín</b><span data-nt>${esc(fnTermin(moja.zaciatok,moja.koniec))}</span>${moja.miesto?`<span class="dim" data-nt>${esc(moja.miesto)}</span>`:''}${moja.pozn?`<span class="dim" data-nt>${esc(moja.pozn)}</span>`:''}
      <button class="btn no s" type="button" onclick="act.skuskaZrus(${moja.app_id})" ${FN.busy?'disabled':''}>Zrušiť rezerváciu</button></div>`:''}
    ${t.length?`<ul class="sk-list">${t.map(s=>`<li class="${s.moja?'on':''}">
      <div class="sk-t"><b data-nt>${esc(fnTermin(s.zaciatok,s.koniec))}</b>
        ${s.miesto?`<span class="dim" data-nt>${esc(s.miesto)}</span>`:''}${s.pozn?`<span class="dim" data-nt>${esc(s.pozn)}</span>`:''}</div>
      ${s.moja?'<span class="tag ok">rezervované</span>'
        :s.volne>0?`<span class="sk-vol"><span data-nt>${s.volne}</span> <span>voľné</span></span><button class="btn p s" type="button" onclick="act.skuskaRezervuj(${s.id})" ${FN.busy?'disabled':''}>Rezervovať</button>`
        :'<span class="tag off">obsadené</span>'}
    </li>`).join('')}</ul>`:'<p class="sub">Firma zatiaľ nevypísala žiadny voľný termín.</p>'}
    <p class="hint"><span>${app?'Firma dostane správu, ktorý termín si si vybral(a).':'Rezerváciou sa zároveň prihlásiš na ponuku a firma dostane správu.'}</span> <span>Firma uvidí tvoje meno.</span></p>
    <div style="margin-top:1rem"><button class="btn g" type="button" onclick="act.closeModal()">Zavrieť</button></div>
  </div></div>`;
}
/* detail ponuky (otvára sa z upozornenia na súrnu zmenu alebo z e-mailu) */
function viewJobDetModal(){
  const j=R.jobs.find(x=>x.id===modal.id);
  if(!j){modal=null;return '';}
  return `<div class="modal-bg" onclick="if(event.target===this)act.closeModal()"><div class="modal jd-modal" role="dialog" aria-modal="true">
    ${jobCard(j,true)}
    <div style="margin-top:1rem;display:flex;gap:.6rem;flex-wrap:wrap"><a class="btn g s" href="/ponuka/${j.id}" target="_blank" rel="noopener">Celý inzerát</a>
    <button class="btn g s" type="button" onclick="act.closeModal()">Zavrieť</button></div>
  </div></div>`;
}

/* ---------- 4) hodnotenie (uchádzač) ---------- */
function viewRecenziaModal(){
  const a=(R.apps||[]).find(x=>x.id===modal.app);if(!a){modal=null;return '';}
  const r=(FN.mojeRec||{})[a.id]||{};
  const v=modal.v||(modal.v={h:r.hviezdy||0,p:r.platili||'',m:r.mzda||''});
  const moz=(k,val,txt)=>`<button type="button" class="seg-b ${v[k]===val?'on':''}" aria-pressed="${v[k]===val}" onclick="act.recVol('${k}','${val}')">${txt}</button>`;
  return `<div class="modal-bg" onclick="if(event.target===this)act.closeModal()"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="rc-h">
    <h3 id="rc-h">Ohodnotiť firmu</h3>
    <div class="sub" style="margin-bottom:.6rem"><span data-nt>${esc(a.companyName)}</span> · <span data-nt>${esc(a.jobTitle)}</span></div>
    <form onsubmit="act.recUloz(event)">
      <label>Celkovo</label>
      <div class="stars" role="radiogroup" aria-label="Počet hviezdičiek">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${v.h===n}" class="${n<=v.h?'on':''}" onclick="act.recVol('h',${n})" aria-label="${n} z 5">★</button>`).join('')}</div>
      <label>Vyplatili ti peniaze načas?</label>
      <div class="seg">${moz('p','ano','Áno')}${moz('p','nie','Nie')}${moz('p','neviem','Ešte neviem')}</div>
      <label>Sedela mzda s inzerátom?</label>
      <div class="seg">${moz('m','ano','Áno')}${moz('m','nie','Nie')}${moz('m','neviem','Neviem')}</div>
      <label for="rc-t">Čo by si povedal(a) ostatným? <small class="dim">(nepovinné)</small></label>
      <textarea id="rc-t" maxlength="500" placeholder="Ako sa k tebe správali, aká bola práca…">${esc(r.text||'')}</textarea>
      <p class="hint">Hodnotenie uvidia ostatní pri ponukách tejto firmy — bez tvojho mena. Firma naň môže verejne odpovedať.</p>
      <div style="margin-top:1rem;display:flex;gap:.6rem;flex-wrap:wrap"><button class="btn p" type="submit" ${FN.busy?'disabled':''}>${FN.busy?'Ukladám…':'Uložiť hodnotenie'}</button>
      <button class="btn g" type="button" onclick="act.closeModal()">Zrušiť</button></div>
    </form></div></div>`;
}

/* ---------- 1) peňaženka brigádnika ---------- */
async function loadPen(){
  if(!sb||!me||!me.real)return;
  const [a,b]=await Promise.all([sb.from('penazenka').select('*').order('datum',{ascending:false}).limit(3000),
    sb.from('penazenka_ulava').select('*')]);
  if(a.error){FN.penErr=/penazenka|schema cache|does not exist/i.test(a.error.message)?'sql':a.error.message;FN.pen=[];FN.penUl={};return;}
  FN.penErr='';FN.pen=(a.data||[]).map(r=>Object.assign({},r,{suma:+r.suma,hodiny:r.hodiny==null?null:+r.hodiny}));
  FN.penUl={};(b.data||[]).forEach(r=>{FN.penUl[r.rok]=r.firma;});
}
function penSuhrn(rok){
  const L=PEN_LIM[rok]||null,zaz=(FN.pen||[]).filter(r=>String(r.datum).slice(0,4)===String(rok));
  const spolu=zaz.reduce((s,r)=>s+r.suma,0);
  const ulF=FN.penUl&&FN.penUl[rok]?FN.penUl[rok]:'';
  const mes=Array.from({length:12},()=>0);
  zaz.forEach(r=>{if(ulF&&r.dohoda==='dobps'&&fnNorm(r.firma)===fnNorm(ulF))mes[+String(r.datum).slice(5,7)-1]+=r.suma;});
  return {L,zaz,spolu,ulF,mes};
}
function penKarta(){
  if(!me||!me.real)return '';
  if(FN.pen===null){loadPen().then(()=>{if(me&&tab==='overview'&&!modal)render();});return '';}
  if(FN.penErr==='sql')return '';
  const rok=new Date().getFullYear(),s=penSuhrn(rok);
  const obsah=s.zaz.length&&s.L
    ?`<span><span>Tento rok si zarobil(a)</span> <b data-nt>${fnEur(s.spolu)}</b>.
      ${s.spolu>s.L.dp?'<span>Prekročil(a) si hranicu pre daňové priznanie.</span>'
        :`<span>Do hranice pre daňové priznanie ti zostáva</span> <b data-nt>${fnEur(s.L.dp-s.spolu)}</b>.`}</span>`
    :`<span>Zapisuj si zárobky z brigád. Postrážime ti odvodovú úľavu aj hranicu, od ktorej treba podať daňové priznanie.</span>`;
  return `<div class="panel ver-p pen-k" style="margin-bottom:1.6rem"><div class="ver-ic"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2.6"/><path d="M3 10h18M16.5 14.5h1.5"/></svg></div>
    <div class="ver-b"><b>Peňaženka brigádnika</b>${obsah}
    <div class="ver-a"><button class="btn p s" onclick="act.tab('penazenka')">Otvoriť peňaženku</button></div></div></div>`;
}
function penBar(hodnota,limit,zle){
  const p=Math.max(0,Math.min(100,limit?hodnota/limit*100:0));
  return `<div class="pen-bar${zle?' zle':''}" role="progressbar" aria-valuemin="0" aria-valuemax="${Math.round(limit)}" aria-valuenow="${Math.round(hodnota)}"><i style="width:${p}%"></i></div>`;
}
function viewPenazenka(){
  const spat=`<button class="lnk spat" type="button" onclick="act.tab('overview')">← Prehľad</button>`;
  if(FN.pen===null){loadPen().then(()=>{if(me&&tab==='penazenka')render();});return `${spat}<h1 class="h-page">Peňaženka brigádnika</h1><div class="sub">Načítavam…</div>`;}
  if(FN.penErr==='sql')return `${spat}<h1 class="h-page">Peňaženka brigádnika</h1><div class="panel"><p class="sub" style="margin:0">Peňaženka sa zapne po spustení SQL (časť 13).</p></div>`;
  const rokTeraz=new Date().getFullYear();
  const roky=[...new Set([rokTeraz,...(FN.pen||[]).map(r=>+String(r.datum).slice(0,4))])].sort((a,b)=>b-a);
  if(!roky.includes(FN.penRok))FN.penRok=rokTeraz;
  const rok=FN.penRok,s=penSuhrn(rok),L=s.L;
  const firmy=[...new Map([...(R.apps||[]).filter(a=>a.status==='ok').map(a=>a.companyName),...(FN.pen||[]).map(r=>r.firma)]
    .filter(x=>x&&x!=='—').map(x=>[fnNorm(x),x])).values()];
  const firmyRok=[...new Map(s.zaz.filter(r=>r.dohoda==='dobps').map(r=>[fnNorm(r.firma),r.firma])).values()];
  const dnes=new Date(),mesTeraz=rok===rokTeraz?dnes.getMonth():null;
  const mesNazov=m=>new Date(rok,m,1).toLocaleDateString(fnLoc(),{month:'long'});
  /* úľava */
  let ul='';
  if(L){
    const tento=mesTeraz!=null?s.mes[mesTeraz]:null;
    const nad=s.mes.map((v,i)=>[i,v]).filter(x=>x[1]>L.ul);
    ul=`<div class="panel pen-c">
      <div class="pen-h"><b>Odvodová úľava</b><span class="pill" data-nt>${L.ul} € / ${uaOn()?(LANG==='uk'?'міс.':'month'):'mesiac'}</span></div>
      <p class="pen-p">Z odmeny do tejto sumy mesačne neplatíš dôchodkové odvody. Platí pri dohode o brigádnickej práci študentov a uplatniť si ju môžeš len u jedného zamestnávateľa.</p>
      <label for="pen-ul">Úľavu uplatňujem u</label>
      <select id="pen-ul" onchange="act.penUlava(this.value)"><option value="">— nikde —</option>${[...new Set([s.ulF,...firmyRok].filter(Boolean))].map(f=>`<option value="${esc(f)}" ${fnNorm(f)===fnNorm(s.ulF)?'selected':''}>${esc(f)}</option>`).join('')}</select>
      ${!firmyRok.length&&!s.ulF?'<p class="hint">Najprv pridaj zárobok s typom „Dohoda o brigádnickej práci študentov“.</p>':''}
      ${s.ulF&&tento!=null?`<div class="pen-num"><span data-nt>${esc(mesNazov(mesTeraz))}</span><b data-nt>${fnEur(tento)} / ${fnEur(L.ul)}</b></div>${penBar(tento,L.ul,tento>L.ul)}
        <p class="pen-p">${tento<=L.ul?`<span>Tento mesiac môžeš u tejto firmy zarobiť ešte</span> <b data-nt>${fnEur(L.ul-tento)}</b> <span>bez dôchodkových odvodov.</span>`
          :`<span>Nad úľavou je</span> <b data-nt>${fnEur(tento-L.ul)}</b> <span>— z tejto časti ti zamestnávateľ strhne dôchodkové odvody.</span>`}</p>`:''}
      ${s.ulF&&nad.length?`<p class="hint"><span>Mesiace nad úľavou:</span> <span data-nt>${nad.map(x=>esc(mesNazov(x[0]))+' (+'+fnEur(x[1]-L.ul)+')').join(', ')}</span></p>`:''}
      ${rok===2026?'<p class="hint">Od 1. januára 2027 sa úľava zvyšuje z 200 € na 300 € mesačne.</p>':''}
    </div>`;
  }
  /* daňové priznanie */
  const dp=L?`<div class="panel pen-c">
      <div class="pen-h"><b>Daňové priznanie</b><span class="pill" data-nt>${fnEur(L.dp)}</span></div>
      <div class="pen-num"><span>Zarobené za rok</span><b data-nt>${fnEur(s.spolu)}</b></div>${penBar(s.spolu,L.dp,s.spolu>L.dp)}
      <p class="pen-p">${s.spolu<=L.dp?`<span>Do hranice ti zostáva</span> <b data-nt>${fnEur(L.dp-s.spolu)}</b>. <span>Kým ju neprekročíš, daňové priznanie podávať nemusíš.</span>`
        :`<span>Prekročil(a) si hranicu. Po skončení roka podaj daňové priznanie do 31. marca alebo požiadaj zamestnávateľa o ročné zúčtovanie dane.</span>`}</p>
      <p class="hint">Rátajú sa všetky zdaniteľné príjmy za rok v hrubom — zo všetkých brigád aj zamestnaní.</p>
    </div>`
    :`<div class="panel pen-c"><div class="pen-h"><b>Daňové priznanie</b></div><div class="pen-num"><span>Zarobené za rok</span><b data-nt>${fnEur(s.spolu)}</b></div><p class="hint">Limity pre tento rok zatiaľ nemáme overené.</p></div>`;
  /* hodiny tento týždeň (DoBPŠ) */
  const po=new Date(dnes);po.setHours(0,0,0,0);po.setDate(po.getDate()-((po.getDay()+6)%7));
  const tyzden=(FN.pen||[]).filter(r=>r.dohoda==='dobps'&&r.hodiny&&new Date(r.datum+'T12:00:00')>=po&&new Date(r.datum+'T12:00:00')<new Date(po.getTime()+7*DEN));
  const hod=tyzden.reduce((x,r)=>x+r.hodiny,0);
  const hodK=tyzden.length?`<div class="panel pen-c"><div class="pen-h"><b>Hodiny tento týždeň</b><span class="pill" data-nt>${fnCislo(hod)} h / 20 h</span></div>${penBar(hod,20,hod>20)}
    <p class="hint">Na dohodu o brigádnickej práci študentov môžeš pracovať priemerne najviac 20 hodín týždenne (priemer sa ráta za celú dobu dohody).</p></div>`:'';
  const dnesS=`${dnes.getFullYear()}-${String(dnes.getMonth()+1).padStart(2,'0')}-${String(dnes.getDate()).padStart(2,'0')}`;
  return `${spat}<h1 class="h-page">Peňaženka brigádnika</h1>
  <div class="sub">Zapisuj si, koľko si zarobil(a). Ustrážime odvodovú úľavu, hodiny aj hranicu pre daňové priznanie. Údaje vidíš len ty.</div>
  ${roky.length>1?`<div class="pen-roky" role="group" aria-label="Rok">${roky.map(r=>`<button type="button" class="fchip ${r===rok?'on':''}" onclick="act.penRok(${r})" data-nt>${r}</button>`).join('')}</div>`:''}
  <div class="pen-grid">${ul}${dp}${hodK}</div>
  <form class="panel pen-f" onsubmit="act.penPridaj(event)">
    <div class="pen-h"><b>Pridať zárobok</b></div>
    <div class="pen-fr">
      <div><label for="pen-d">Dátum výplaty</label><input id="pen-d" type="date" value="${dnesS}" max="${dnesS}" required></div>
      <div><label for="pen-s">Suma v hrubom (€)</label><input id="pen-s" inputmode="decimal" autocomplete="off" placeholder="napr. 180" required></div>
      <div><label for="pen-h">Hodiny <small class="dim">(nepovinné)</small></label><input id="pen-h" inputmode="decimal" autocomplete="off" placeholder="napr. 16"></div>
    </div>
    <label for="pen-fi">Firma</label><input id="pen-fi" list="pen-firmy" maxlength="80" autocomplete="off" placeholder="napr. Kaviareň Pod Hradom" required>
    <datalist id="pen-firmy">${firmy.map(f=>`<option value="${esc(f)}">`).join('')}</datalist>
    <label for="pen-t">Typ zmluvy</label><select id="pen-t" translate="no">${PEN_DOH.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>
    <div style="margin-top:1.1rem"><button class="btn p" type="submit" ${FN.penBusy?'disabled':''}>${FN.penBusy?'Ukladám…':'Pridať zárobok'}</button></div>
  </form>
  <div class="panel rt pen-z" style="padding:.4rem 0">
    <div class="pen-h" style="padding:.9rem 1.2rem .2rem"><b>Zárobky</b>${s.zaz.length?`<button class="btn g s" type="button" onclick="act.penCsv()">Stiahnuť CSV</button>`:''}</div>
    <table class="tbl"><thead><tr><th>Dátum</th><th>Firma</th><th>Zmluva</th><th>Hodiny</th><th>Suma</th><th></th></tr></thead><tbody>
    ${s.zaz.map(r=>`<tr><td data-nt>${esc(new Date(r.datum+'T12:00:00').toLocaleDateString(fnLoc()))}</td><td data-l="Firma"><b data-nt>${esc(r.firma)}</b></td>
      <td data-l="Zmluva"><span title="${esc((PEN_DOH.find(d=>d[0]===r.dohoda)||['',''])[1])}">${PEN_DOH_KR[r.dohoda]||''}</span></td>
      <td data-l="Hodiny" data-nt>${r.hodiny?fnCislo(r.hodiny)+' h':'—'}</td><td data-l="Suma"><b data-nt>${fnEur(r.suma)}</b></td>
      <td class="acts"><button class="btn g s" type="button" onclick="act.penZmaz(${r.id})" aria-label="Zmazať záznam">Zmazať</button></td></tr>`).join('')
      ||'<tr><td colspan="6" class="adm-empty">Za tento rok zatiaľ nič. Pridaj prvý zárobok vyššie.</td></tr>'}
    </tbody></table>
  </div>
  <p class="hint pen-zdroj">Orientačný prehľad z čísel, ktoré zadáš. Sumy zapisuj v hrubom (pred odvodmi). Limity: Sociálna poisťovňa a Finančná správa SR.</p>`;
}

/* ---------- 3) + 2) firma: skúšobné zmeny a súrne pri ponuke ---------- */
function firmaPonukaExtra(j){
  if(!me||!me.real||me.role!=='company')return '';
  const sk=(FN.firmaSk||[]).filter(s=>s.job_id===j.id&&!s.zrusena&&new Date(s.koniec)>new Date());
  const su=(FN.surne||[]).filter(s=>s.job_id===j.id).slice(0,3);
  const bezMesta=!j.city||j.city==='Remote'||j.city==='Iné mesto';
  return `<div class="fx">
    <div class="fx-a">
      ${FN.firmaSk?`<button class="btn g s" type="button" onclick="act.skuskaNova(${j.id})" ${j.active?'':'disabled'}>🗓 + Termín skúšobnej zmeny</button>`:''}
      ${FN.surne?`<button class="btn g s fx-sur" type="button" onclick="act.surneOtvor(${j.id})" ${!j.active||bezMesta?'disabled':''} title="${bezMesta?'Súrna výzva funguje len pri ponuke s konkrétnym mestom':'Upozorniť ľudí v okolí, ktorí majú čas dnes alebo zajtra'}">⚡ Súrne na zajtra</button>`:''}
    </div>
    ${sk.length?`<ul class="fx-sk">${sk.map(s=>`<li><span class="fx-t"><b>${esc(fnTermin(s.zaciatok,s.koniec))}</b>${s.miesto?` · ${esc(s.miesto)}`:''}</span>
      <span class="fx-r">${(s.rez||[]).length}/${s.miest} ${(s.rez||[]).length?'· '+(s.rez||[]).map(r=>esc(r.meno||'—')).join(', '):''}</span>
      <button class="lnk" type="button" onclick="act.skuskaZrusFirma(${s.id})">Zrušiť</button></li>`).join('')}</ul>`:''}
    ${su.length?`<div class="fx-su">${su.map(s=>`<span>⚡ Súrne ${s.den===dnesIso()?'na dnes':new Date(s.den+'T12:00:00').toLocaleDateString('sk-SK',{weekday:'short',day:'numeric',month:'numeric'})} od ${esc(s.od)} · ${s.spracovane?pl(s.oslovenych,'oslovený človek','oslovení ľudia','oslovených ľudí'):'odosiela sa…'}</span>`).join('')}</div>`:''}
  </div>`;
}
const dnesIso=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function viewSkuskaNovaModal(){
  const j=R.jobs.find(x=>x.id===modal.id);
  const z=new Date(Date.now()+DEN),zs=z.getFullYear()+'-'+String(z.getMonth()+1).padStart(2,'0')+'-'+String(z.getDate()).padStart(2,'0');
  return `<div class="modal-bg" onclick="if(event.target===this)act.closeModal()"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="skn-h">
    <h3 id="skn-h">Termín skúšobnej zmeny</h3>
    <div class="sub" style="margin-bottom:.4rem">${esc(j?j.title:'')}</div>
    <form onsubmit="act.skuskaUloz(event)">
      <div class="pen-fr">
        <div><label for="skn-d">Deň</label><input id="skn-d" type="date" value="${zs}" min="${dnesIso()}" required></div>
        <div><label for="skn-od">Od</label><input id="skn-od" type="time" value="09:00" required></div>
        <div><label for="skn-do">Do</label><input id="skn-do" type="time" value="13:00" required></div>
      </div>
      <label for="skn-m">Koľko ľudí môže prísť</label><input id="skn-m" type="number" min="1" max="20" value="1" required>
      <label for="skn-k">Kde <small class="dim">(uvidia len prihlásení uchádzači)</small></label><input id="skn-k" maxlength="120" placeholder="napr. Hlavná 12, Trnava — vchod zo dvora">
      <label for="skn-p">Poznámka <small class="dim">(nepovinné)</small></label><input id="skn-p" maxlength="200" placeholder="napr. vezmi si pracovnú obuv">
      <p class="hint">Uchádzač si termín zarezervuje jedným ťuknutím — tým sa zároveň prihlási na ponuku a vy dostanete správu. Ak termín zrušíte, každému, kto ho mal rezervovaný, pošleme správu.</p>
      <div style="margin-top:1rem;display:flex;gap:.6rem;flex-wrap:wrap"><button class="btn p" type="submit" ${FN.busy?'disabled':''}>${FN.busy?'Ukladám…':'Pridať termín'}</button>
      <button class="btn g" type="button" onclick="act.closeModal()">Zrušiť</button></div>
    </form></div></div>`;
}
function viewSurneModal(){
  const j=R.jobs.find(x=>x.id===modal.id);if(!j){modal=null;return '';}
  if(modal.vysl)return `<div class="modal-bg" onclick="if(event.target===this)act.closeModal()"><div class="modal" role="dialog" aria-modal="true">
    <h3>${modal.vysl.n?'Výzva odoslaná':'Výzva je uložená'}</h3>
    <p class="sub" style="margin:.4rem 0 1rem">${modal.vysl.n
      ?`Upozornili sme ${pl(modal.vysl.n,'človeka','ľudí','ľudí')} v okolí mesta ${esc(j.city)}. Kto má čas, prihlási sa na ponuku — uvidíte ho v Moje ponuky.`
      :`Teraz v okolí mesta ${esc(j.city)} nie je nikto, kto by mal súrne zmeny zapnuté a ešte sa neprihlásil. Ponuka je naďalej zverejnená a ľudia sa na ňu môžu prihlásiť bežne.`}</p>
    <button class="btn p" type="button" onclick="act.closeModal()">Hotovo</button></div></div>`;
  return `<div class="modal-bg" onclick="if(event.target===this)act.closeModal()"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="su-h">
    <h3 id="su-h">⚡ Súrne na zajtra</h3>
    <div class="sub" style="margin-bottom:.4rem">${esc(j.title)} · ${esc(j.city)}</div>
    <p class="hint" style="margin-top:0">Pošleme upozornenie do telefónu a e-mail ľuďom v okolí, ktorí si zapli súrne zmeny${j.cat?` a hľadajú prácu v kategórii ${esc(j.cat)}`:''}. Najviac 3 výzvy za deň.</p>
    <form onsubmit="act.surnePosli(event)">
      <label>Kedy</label>
      <div class="seg"><button type="button" class="seg-b ${modal.den!=='dnes'?'on':''}" aria-pressed="${modal.den!=='dnes'}" onclick="act.surneDen('zajtra')">Zajtra</button>
        <button type="button" class="seg-b ${modal.den==='dnes'?'on':''}" aria-pressed="${modal.den==='dnes'}" onclick="act.surneDen('dnes')">Dnes</button></div>
      <div class="pen-fr">
        <div><label for="su-od">Začiatok</label><input id="su-od" type="time" value="07:00" required></div>
        <div><label for="su-l">Koľko ľudí treba</label><input id="su-l" type="number" min="1" max="50" value="${Math.min(50,j.spots||1)}" required></div>
      </div>
      <label for="su-p">Poznámka <small class="dim">(nepovinné)</small></label><input id="su-p" maxlength="160" placeholder="napr. zmena 8 hodín, pracovná obuv">
      <div style="margin-top:1.1rem;display:flex;gap:.6rem;flex-wrap:wrap"><button class="btn p" type="submit" ${FN.busy?'disabled':''}>${FN.busy?'Odosielam…':'Poslať súrnu výzvu'}</button>
      <button class="btn g" type="button" onclick="act.closeModal()">Zrušiť</button></div>
    </form></div></div>`;
}

/* ---------- 5) firma: anonymná prihláška v tabuľke ---------- */
function anonProfil(a){
  const p=a.prof||{};
  const f=[['Zručnosti',p.zrucnosti],['Jazyky',p.jazyky],['Vodičák',p.vodicak],['Kedy môže',p.dostupnost]].filter(x=>x[1]);
  if(!p.bio&&!f.length&&!(p.hladam||[]).length)return '<small class="dim">Profil nevyplnil.</small>';
  return `<details class="anon-p"><summary>Profil</summary>
    ${(p.hladam||[]).length?`<div class="kand-tags">${p.hladam.map(c=>`<span class="tag">${esc(c)}</span>`).join('')}</div>`:''}
    ${p.bio?`<p class="kand-bio">${esc(p.bio)}</p>`:''}
    ${f.length?`<dl class="kand-f">${f.map(x=>`<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>`:''}</details>`;
}

function anonRiadok(a){
  const st=stavP(a);
  return `<tr class="anon-r">
    <td><b>${esc(a.workerName)}</b> <span class="tag anon" title="Meno uvidíte, keď kliknete Mám záujem">anonymná</span>${anonProfil(a)}</td>
    <td data-l="Mesto">${esc(a.workerCity||'—')}</td><td data-l="Podaná">${fmtT(a.ts)}</td>
    <td data-l="Stav">${tagP(a,'c')}</td>
    <td class="acts" style="white-space:nowrap">
      ${st==='wait'||st==='exp'?`<button class="btn ok s" onclick="act.odhal(${a.id})" title="Uvidíte meno a môžete si písať">Mám záujem</button>`:''}
      ${a.status==='wait'?`<button class="btn no s" onclick="act.anonZamietni(${a.id})">Zamietnuť</button>`:''}
    </td></tr>`;
}
function appSkuskaInfo(a){
  const r=(FN.moje||[]).find(x=>x.app_id===a.id&&!x.zrusena);
  if(!r)return '';
  const pred=new Date(r.zaciatok)<new Date();
  return `<small class="sk-app"><span aria-hidden="true">🗓</span> <span>${pred?'Skúšobná zmena bola':'Skúšobná zmena'}</span> <span data-nt>${esc(fnTermin(r.zaciatok,r.koniec))}</span></small>`;
}
const tabAkt=k=>(tab==='penazenka'?'overview':tab)===k;
function profilExtra(d){
  return `<label class="toggle"><input type="checkbox" id="p-anon" ${d.anonym?'checked':''}>
      <span><b>Anonymné prihlášky</b><small>Pri prihláške firma uvidí tvoj profil bez mena. Meno sa jej ukáže, až keď klikne „Mám záujem“ — alebo keď jej sám(a) napíšeš či si rezervuješ skúšobnú zmenu. Ak máš zapnuté oslovenie firmami, firma ťa môže spoznať podľa profilu.</small></span></label>
    <label class="toggle"><input type="checkbox" id="p-surne" ${d.surne?'checked':''}>
      <span><b>Súrne zmeny v okolí</b><small>Keď firma nablízku hľadá ľudí na dnes alebo zajtra, dostaneš upozornenie do telefónu a e-mail. Najviac 2 za deň. Upozornenia do telefónu si zapneš v Správach.</small></span></label>
    <label for="p-skm">Súrne zmeny do vzdialenosti</label>
    <select id="p-skm">${[10,20,30,50].map(n=>`<option value="${n}" ${(d.surne_km||30)===n?'selected':''}>${n} km</option>`).join('')}</select>
    ${me.city==='Iné mesto'||me.city==='Remote'?'<p class="hint">Súrne zmeny fungujú, keď máš v profile vybrané konkrétne mesto.</p>':''}`;
}

/* ---------- 4) firma: hodnotenia na prehľade ---------- */
function firmaHodnPanel(){
  if(!me||!me.real||me.role!=='company'||!FN.recFirma)return '';
  const r=FN.recFirma,l=r.list||[];
  if(!r.pocet)return `<div class="panel ver-p" style="margin-bottom:1.6rem"><div class="ver-ic"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg></div>
    <div class="ver-b"><b>Hodnotenia od prijatých</b><span>Keď niekoho cez Jobsy prijmete, môže vás deň nato ohodnotiť — či ste platili načas a či mzda sedela s inzerátom. Hodnotenia uvidia uchádzači pri vašich ponukách. Falošné sa sem dostať nedajú.</span></div></div>`;
  return `<div class="panel rec-f" style="margin-bottom:1.6rem">
    <div class="pen-h"><b>Hodnotenia od prijatých</b><span class="hodn big"><i aria-hidden="true">★</i>${fnCislo(r.priemer)}<small>(${r.pocet})</small></span></div>
    <div class="rec-st">${r.platili_spolu?`<span>Načas vyplatené: <b>${r.platili_ano} z ${r.platili_spolu}</b></span>`:''}${r.mzda_spolu?`<span>Mzda ako v inzeráte: <b>${r.mzda_ano} z ${r.mzda_spolu}</b></span>`:''}</div>
    <ul class="rec-l">${l.slice(0,6).map(x=>`<li>
      <div class="rec-h"><span class="st" aria-label="${x.hviezdy} z 5">${fnHviezdy(x.hviezdy)}</span><small class="dim">${esc(x.pozicia||'')} · ${esc(x.mesiac||'')}</small></div>
      ${x.text?`<p>${esc(x.text)}</p>`:''}
      ${FN.odpoved===x.id?`<form class="rec-o" onsubmit="act.recOdpovedz(event,${x.id})"><textarea id="rec-o-t" maxlength="500" placeholder="Vaša verejná odpoveď…">${esc(x.odpoved||'')}</textarea>
        <div style="display:flex;gap:.5rem;margin-top:.5rem"><button class="btn p s" type="submit">Uložiť odpoveď</button><button class="btn g s" type="button" onclick="act.recOdp(null)">Zrušiť</button></div></form>`
      :x.odpoved?`<div class="rec-odp"><b>Vaša odpoveď:</b> ${esc(x.odpoved)} <button class="lnk" type="button" onclick="act.recOdp(${x.id})">Upraviť</button></div>`
      :`<button class="lnk" type="button" onclick="act.recOdp(${x.id})">Odpovedať</button>`}
    </li>`).join('')}</ul></div>`;
}

/* ---------- admin: kontrola hodnotení ---------- */
function panelRecenzie(){
  if(FN.adminRec===null){FN.adminRec=[];fnRpc('jobsy_admin_recenzie').then(d=>{FN.adminRec=Array.isArray(d)?d:[];if(me&&tab==='tools')render();});}
  const l=FN.adminRec||[];
  return `<div class="panel"><div class="adm-h"><b>Hodnotenia firiem</b><span>${pl(l.length,'hodnotenie','hodnotenia','hodnotení')}</span></div>
    ${l.length?`<ul class="rec-l">${l.slice(0,40).map(x=>`<li class="${x.skryta?'off':''}">
      <div class="rec-h"><span class="st">${fnHviezdy(x.hviezdy)}</span><small class="dim">${esc(x.company)} · ${esc(x.pozicia||'')} · od ${esc(x.worker)} · ${kedy(new Date(x.created_at).getTime())}</small></div>
      <small class="dim">platili načas: ${x.platili} · mzda sedela: ${x.mzda}</small>
      ${x.text?`<p>${esc(x.text)}</p>`:''}${x.odpoved?`<div class="rec-odp"><b>Odpoveď firmy:</b> ${esc(x.odpoved)}</div>`:''}
      <button class="btn g s" type="button" onclick="act.admRecSkry(${x.id},${!x.skryta})">${x.skryta?'Znova zobraziť':'Skryť'}</button></li>`).join('')}</ul>`
      :'<p class="hint">Zatiaľ žiadne hodnotenia. Píšu ich len ľudia, ktorých firma cez Jobsy prijala.</p>'}</div>`;
}

/* ---------- akcie ---------- */
Object.assign(window.act,{
  skuskaOtvor(id){modal={type:'skuska',id};render();},
  async skuskaRezervuj(id){
    if(FN.busy)return;FN.busy=true;render();
    const {data,error}=await sb.rpc('jobsy_rezervuj',{p_skuska:id});
    FN.busy=false;
    if(error){toast(chybaFn(error)?'Skúšobné zmeny sa zapnú po spustení SQL (časť 14).':error.message,true);render();return;}
    if(data&&data.msg)pushOznam('msg',data.msg);
    await loadRealData();await loadRealChat();render();
    toast(data&&data.uz?'Tento termín už máš rezervovaný':'Termín je rezervovaný — firma dostala správu');
  },
  async skuskaZrus(appId){
    if(FN.busy||!confirm('Zrušiť rezerváciu skúšobnej zmeny?'))return;
    FN.busy=true;render();
    const {data,error}=await sb.rpc('jobsy_rezervacia_zrus',{p_app:appId});
    FN.busy=false;
    if(error){toast(error.message,true);render();return;}
    if(data)pushOznam('msg',data);
    await loadRealData();await loadRealChat();render();toast('Rezervácia je zrušená');
  },
  skuskaNova(id){modal={type:'skuskaNova',id};render();const d=$('#skn-d');if(d)d.focus();},
  async skuskaUloz(e){
    e.preventDefault();if(FN.busy)return;
    const d=$('#skn-d').value,od=$('#skn-od').value,dd=$('#skn-do').value;
    if(!d||!od||!dd){toast('Vyplň deň a čas.',true);return;}
    const z=new Date(d+'T'+od),k=new Date(d+'T'+dd);
    if(!(k>z)){toast('Koniec musí byť neskôr ako začiatok.',true);return;}
    if(k-z>14*36e5){toast('Skúšobná zmena môže trvať najviac 14 hodín.',true);return;}
    if(z<Date.now()+36e5){toast('Termín musí byť aspoň o hodinu neskôr.',true);return;}
    const m=Math.max(1,Math.min(20,parseInt($('#skn-m').value,10)||1));
    FN.busy=true;render();
    const {error}=await sb.from('skusky').insert({job_id:modal.id,company_id:me.id,zaciatok:z.toISOString(),koniec:k.toISOString(),miest:m,
      miesto:($('#skn-k').value||'').trim().slice(0,120)||null,pozn:($('#skn-p').value||'').trim().slice(0,200)||null});
    FN.busy=false;
    if(error){toast(/skusky|schema cache/.test(error.message)?'Skúšobné zmeny sa zapnú po spustení SQL (časť 14).':error.message,true);render();return;}
    modal=null;await loadRealData();render();toast('Termín je pridaný — uchádzači si ho môžu rezervovať');
  },
  async skuskaZrusFirma(id){
    const s=(FN.firmaSk||[]).find(x=>x.id===id);
    if(!confirm((s&&(s.rez||[]).length?'Termín má rezerváciu — každému pošleme správu, že je zrušený. ':'')+'Zrušiť tento termín?'))return;
    const {data,error}=await sb.rpc('jobsy_skuska_zrus',{p_id:id});
    if(error){toast(error.message,true);return;}
    (data||[]).forEach(m=>pushOznam('msg',m));
    await loadRealData();await loadRealChat();render();toast('Termín je zrušený');
  },
  surneOtvor(id){modal={type:'surne',id,den:'zajtra'};render();},
  surneDen(d){if(modal&&modal.type==='surne'){modal.den=d;render();}},
  async surnePosli(e){
    e.preventDefault();if(FN.busy||!modal)return;
    const od=($('#su-od').value||'').slice(0,5),l=parseInt($('#su-l').value,10)||1,p=($('#su-p').value||'').trim().slice(0,160);
    const t=new Date(),den=new Date(t.getFullYear(),t.getMonth(),t.getDate()+(modal.den==='dnes'?0:1));
    const denS=den.getFullYear()+'-'+String(den.getMonth()+1).padStart(2,'0')+'-'+String(den.getDate()).padStart(2,'0');
    FN.busy=true;render();
    const {data:id,error}=await sb.rpc('jobsy_surne_vytvor',{p_job:modal.id,p_den:denS,p_od:od,p_ludi:l,p_pozn:p||null});
    if(error){FN.busy=false;render();toast(chybaFn(error)?'Súrne výzvy sa zapnú po spustení SQL (časť 15).':error.message,true);return;}
    let n=0;
    try{
      const {data:s}=await sb.auth.getSession();
      const r=await fetch('/api/surne',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.session.access_token},body:JSON.stringify({id})});
      const o=await r.json();n=o&&o.oslovenych||0;
    }catch(e){}
    FN.busy=false;if(modal&&modal.type==='surne')modal.vysl={n};
    await loadRealData();render();
  },
  recOtvor(appId){modal={type:'recenzia',app:appId};render();},
  recVol(k,v){if(modal&&modal.type==='recenzia'&&modal.v){modal.v[k]=v;const t=$('#rc-t'),x=t?t.value:null;render();const t2=$('#rc-t');if(t2&&x!=null)t2.value=x;}},
  async recUloz(e){
    e.preventDefault();if(FN.busy||!modal)return;
    const v=modal.v||{};
    if(!v.h){toast('Vyber počet hviezdičiek.',true);return;}
    if(!v.p||!v.m){toast('Odpovedz na obe otázky.',true);return;}
    FN.busy=true;render();
    const {error}=await sb.rpc('jobsy_recenzia_uloz',{p_app:modal.app,p_hviezdy:v.h,p_platili:v.p,p_mzda:v.m,p_text:($('#rc-t').value||'').trim()||null});
    FN.busy=false;
    if(error){toast(chybaFn(error)?'Hodnotenia sa zapnú po spustení SQL (časť 16).':error.message,true);render();return;}
    modal=null;FN.hodn=null;await loadRealData();render();toast('Ďakujeme — hodnotenie je uložené');
  },
  recOdp(id){FN.odpoved=id;render();const t=$('#rec-o-t');if(t)t.focus();},
  async recOdpovedz(e,id){
    e.preventDefault();
    const {error}=await sb.rpc('jobsy_recenzia_odpovedz',{p_id:id,p_text:($('#rec-o-t').value||'').trim()});
    if(error){toast(error.message,true);return;}
    FN.odpoved=null;await loadRealData();render();toast('Odpoveď je uložená');
  },
  async admRecSkry(id,skry){
    const {error}=await sb.from('recenzie').update({skryta:skry}).eq('id',id);
    if(error){toast('Nepodarilo sa: '+error.message,true);return;}
    logA(skry?'hodnotenie.skry':'hodnotenie.zobraz','#'+id);
    FN.adminRec=null;render();toast(skry?'Hodnotenie je skryté':'Hodnotenie je znova viditeľné');
  },
  async odhal(appId){
    const {data,error}=await sb.rpc('jobsy_odhal',{p_app:appId});
    if(error){toast(error.message,true);return;}
    if(data)pushOznam('msg',data);
    await loadRealData();await loadRealChat();render();toast('Teraz vidíte meno a môžete si písať');
  },
  async anonZamietni(appId){
    if(!confirm('Zamietnuť prihlášku? Uchádzač dostane zdvorilú správu a meno sa vám neukáže.'))return;
    const {data,error}=await sb.rpc('jobsy_anonym_zamietni',{p_app:appId});
    if(error){toast(error.message,true);return;}
    if(data)pushOznam('msg',data);
    await loadRealData();render();toast('Prihláška je zamietnutá');
  },
  penRok(r){FN.penRok=r;render();},
  async penPridaj(e){
    e.preventDefault();if(FN.penBusy)return;
    const datum=$('#pen-d').value,firma=($('#pen-fi').value||'').trim().replace(/\s+/g,' ').slice(0,80);
    const suma=parseFloat(String($('#pen-s').value).replace(/\s/g,'').replace(',','.'));
    const hs=String($('#pen-h').value||'').trim(),hodiny=hs?parseFloat(hs.replace(',','.')):null;
    if(!datum){toast('Vyber dátum.',true);return;}
    if(!firma){toast('Napíš, od ktorej firmy sú peniaze.',true);return;}
    if(!(suma>0&&suma<=50000)){toast('Zadaj sumu v eurách, napr. 180.',true);return;}
    if(hodiny!=null&&!(hodiny>0&&hodiny<=400)){toast('Hodiny: číslo od 0 do 400.',true);return;}
    FN.penBusy=true;render();
    const z={user_id:me.id,datum,firma,suma:Math.round(suma*100)/100,hodiny:hodiny==null?null:Math.round(hodiny*10)/10,dohoda:$('#pen-t').value};
    const {error}=await sb.from('penazenka').insert(z);
    FN.penBusy=false;
    if(error){toast(/penazenka|schema cache/.test(error.message)?'Peňaženka sa zapne po spustení SQL (časť 13).':'Neuložené: '+error.message,true);render();return;}
    FN.penRok=+datum.slice(0,4);
    const rok=FN.penRok;
    if(z.dohoda==='dobps'&&!(FN.penUl||{})[rok]){await sb.from('penazenka_ulava').upsert({user_id:me.id,rok,firma});}
    await loadPen();render();
    ['pen-s','pen-h','pen-fi'].forEach(i=>{const x=document.getElementById(i);if(x)x.value='';});
    toast('Zárobok je zapísaný');
  },
  async penZmaz(id){
    if(!confirm('Zmazať tento záznam?'))return;
    const {error}=await sb.from('penazenka').delete().eq('id',id);
    if(error){toast('Nepodarilo sa zmazať: '+error.message,true);return;}
    await loadPen();render();
  },
  async penUlava(f){
    const rok=FN.penRok;
    const {error}=f?await sb.from('penazenka_ulava').upsert({user_id:me.id,rok,firma:f})
      :await sb.from('penazenka_ulava').delete().eq('rok',rok);
    if(error){toast('Neuložené: '+error.message,true);return;}
    await loadPen();render();
  },
  penCsv(){
    const rok=FN.penRok,z=(FN.pen||[]).filter(r=>String(r.datum).slice(0,4)===String(rok)).slice().sort((a,b)=>a.datum<b.datum?-1:1);
    const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
    const csv='﻿'+[['Dátum','Firma','Typ zmluvy','Hodiny','Suma v hrubom (EUR)'].map(q).join(';')]
      .concat(z.map(r=>[r.datum,r.firma,(PEN_DOH.find(d=>d[0]===r.dohoda)||['',''])[1],r.hodiny==null?'':String(r.hodiny).replace('.',','),String(r.suma.toFixed(2)).replace('.',',')].map(q).join(';'))).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.download='jobsy-penazenka-'+rok+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
  }
});
/* ================= /NOVÉ FUNKCIE ================= */
