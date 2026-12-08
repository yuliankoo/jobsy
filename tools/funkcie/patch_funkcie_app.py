#!/usr/bin/env python3
"""Zapojí nové funkcie (peňaženka, skúšobné zmeny, súrne, hodnotenia, anonymná prihláška) do app.html."""
import sys, pathlib
p = pathlib.Path(sys.argv[1]); s = p.read_text()
D = pathlib.Path('/home/claude/tools/funkcie')
if '/* ================= NOVÉ FUNKCIE =================' in s:
    print('už zapojené'); sys.exit(0)

def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, (c, old[:120])
    s = s.replace(old, new)

css = (D / 'app_funkcie.css').read_text()
rep('</style>', css + '</style>')
js = (D / 'app_funkcie.js').read_text() + (D / 'app_email.js').read_text() + (D / 'app_ukazka.js').read_text()
i18n = (D / 'app_email_i18n.js').read_text() + (D / 'app_funkcie_i18n.js').read_text()
rep('/* ================= /UKRAJINČINA ================= */\n',
    '/* ================= /UKRAJINČINA ================= */\n' + js + i18n)

# karta ponuky: hodnotenie firmy + skúšobná zmena
rep("""      <span class="co">${esc(co?co.name:'—')}</span>""",
    """      <span class="co">${esc(co?co.name:'—')}</span>${me&&me.real?hodnOdznak(j.companyId):''}""")
rep("""        : ''}
    </div>
  </div>`;
}""", """        : ''}
    </div>
    ${forWorker&&me&&me.real?skuskaRiadok(j):''}
  </div>`;
}""")
# prihláška: anonymne podľa profilu
rep("""      const {data:np,error}=await sb.from('applications')
        .insert({job_id:jobId,worker_id:me.id,status:'wait'}).select('id').single();""",
    """      if(!PROF.loaded)await loadProfil();
      const {data:np,error}=await sb.from('applications')
        .insert(Object.assign({job_id:jobId,worker_id:me.id,status:'wait'},PROF.data&&PROF.data.anonym?{anonym:true}:{})).select('id').single();""")
rep("""      R.apps=(apps||[]).map(a=>({id:a.id,jobId:a.job_id,workerId:a.worker_id,status:a.status,
        ts:new Date(a.created_at).getTime(),autoClosed:!!a.auto_closed,""",
    """      R.apps=(apps||[]).map(a=>({id:a.id,jobId:a.job_id,workerId:a.worker_id,status:a.status,
        ts:new Date(a.created_at).getTime(),autoClosed:!!a.auto_closed,anonym:!!a.anonym,odhalene:!!a.odhalene_at,""")
# uchádzač: peňaženka
rep("""  if(tab==='profil')return viewProfil();
  const real=!!me.real;""", """  if(tab==='profil')return viewProfil();
  if(tab==='penazenka')return viewPenazenka();
  const real=!!me.real;""")
rep("""    <h1 class="h-page" style="font-size:1.15rem">Odporúčané pre teba</h1>""",
    """    ${real?penKarta():''}
    <h1 class="h-page" style="font-size:1.15rem">Odporúčané pre teba</h1>""")
# uchádzač: prihlášky — termín, hodnotenie, anonymná
rep("""          <td><b>${esc(title)}</b></td><td data-l="Firma">${esc(coName)}</td><td data-l="Podaná">${fmtT(a.ts)}</td>
          <td data-l="Stav">${tagP(a,'w')}</td>
          <td class="acts">${coId?""",
    """          <td><b>${esc(title)}</b>${real?appSkuskaInfo(a):''}</td><td data-l="Firma">${esc(coName)}${real?hodnOdznak(coId):''}</td><td data-l="Podaná">${fmtT(a.ts)}</td>
          <td data-l="Stav">${tagP(a,'w')}${a.anonym&&!a.odhalene?' <span class="tag anon" title="Firma zatiaľ nevidí tvoje meno">anonymná</span>':''}</td>
          <td class="acts">${real&&a.status==='ok'?`<button class="btn ${FN.mojeRec&&FN.mojeRec[a.id]?'g':'p'} s" onclick="act.recOtvor(${a.id})">${FN.mojeRec&&FN.mojeRec[a.id]?'Upraviť hodnotenie':'Ohodnotiť firmu'}</button>`:''}${coId?""")
# firma: hodnotenia na prehľade, skúšobné zmeny a súrne pri ponuke, anonymné riadky
rep("""    ${overeniePanel()}
    <div class="grid g3 st2" style="margin-bottom:1.6rem">""", """    ${overeniePanel()}
    ${firmaHodnPanel()}
    <div class="grid g3 st2" style="margin-bottom:1.6rem">""")
rep("""            <button class="btn no s" onclick="act.delJob(${j.id})">Zmazať</button>
          </div>
        </div>
        ${apps.length?`""", """            <button class="btn no s" onclick="act.delJob(${j.id})">Zmazať</button>
          </div>
        </div>
        ${firmaPonukaExtra(j)}
        ${apps.length?`""")
rep("""        ${apps.map(a=>{
          const wName=real?a.workerName:(U(a.workerId)?U(a.workerId).name:'—');""", """        ${apps.map(a=>{
          if(a.anon)return anonRiadok(a);
          const wName=real?a.workerName:(U(a.workerId)?U(a.workerId).name:'—');""")
# modálne okná
rep("""  if(modal.type==='cmd')return viewCmd();
  const j=modal.job;""", """  if(modal.type==='cmd')return viewCmd();
  if(modal.type==='skuska')return viewSkuskaModal();
  if(modal.type==='skuskaNova')return viewSkuskaNovaModal();
  if(modal.type==='surne')return viewSurneModal();
  if(modal.type==='recenzia')return viewRecenziaModal();
  if(modal.type==='jobdet')return viewJobDetModal();
  const j=modal.job;""")
# profil: anonymné prihlášky a súrne zmeny
rep("""Napíšu ti cez Správy. Kedykoľvek to vypneš.</small></span></label>""",
    """Napíšu ti cez Správy. Kedykoľvek to vypneš.</small></span></label>
    ${profilExtra(d)}""")
rep("""dostupnost:$('#p-dost').value.trim().slice(0,120)||null,hladam};""",
    """dostupnost:$('#p-dost').value.trim().slice(0,120)||null,hladam,
      anonym:!!($('#p-anon')||{}).checked,surne:!!($('#p-surne')||{}).checked,surne_km:+(($('#p-skm')||{}).value||30)};""")
# lišta: peňaženka patrí pod Prehľad
rep("""<button class="tab ${tab===k?'on':''}" ${tab===k?'aria-current="page"':''}""",
    """<button class="tab ${tabAkt(k)?'on':''}" ${tabAkt(k)?'aria-current="page"':''}""")
# po prihlásení
rep("""  OV.edit=false;OV.vysl=null;OV.ico='';
  err='';tab='overview';""", """  OV.edit=false;OV.vysl=null;OV.ico='';
  Object.assign(FN,{hodn:null,skusky:null,moje:null,mojeRec:null,firmaSk:null,surne:null,recFirma:null,adminRec:null,pen:null,penUl:null,penErr:'',odpoved:null,email:null});
  err='';tab='overview';""")
rep("""  /* firma čaká na overenie → ukáž jej názov z registra */""",
    """  try{funkciePoPrihlaseni();}catch(e){}
  /* firma čaká na overenie → ukáž jej názov z registra */""")
# chat firmy: anonymné prihlášky nemajú workerId
rep("""    if(me.role==='company')R.apps.forEach(a=>ids.add(a.workerId));""",
    """    if(me.role==='company')R.apps.forEach(a=>{if(a.workerId)ids.add(a.workerId);});""")
rep("""${me.role!=='admin'?pushPanel():''}""", """${me.role!=='admin'?pushPanel()+emailPanel():''}""")
# admin: kontrola hodnotení
rep("""    ${panelNahlasenia()}
    ${panelRegistracie()}""", """    ${panelNahlasenia()}
    ${panelRegistracie()}
    ${panelRecenzie()}
    ${panelUkazkaEmailov()}""")
p.write_text(s); print('OK', len(s))
