function panelUkazkaEmailov(){
  return `<div class="panel"><div class="adm-h"><b>E-mailové upozornenia</b><span>ukážka</span></div>
    <p class="hint" style="margin:0 0 .8rem">Pošle na <b>${esc(me.email||'')}</b> tri ukážkové e-maily s vymyslenými údajmi: nová prihláška (firme), nová správa a ranná pripomienka. Nikomu inému nič nepríde.</p>
    <button class="btn g" type="button" onclick="act.emailUkazka()" ${FN.ukazkaBusy?'disabled':''}>${FN.ukazkaBusy?'Posielam…':'Poslať si ukážku e-mailov'}</button></div>`;
}
Object.assign(window.act,{
  async emailUkazka(){
    if(FN.ukazkaBusy)return;FN.ukazkaBusy=true;render();
    let o=null;
    try{const {data}=await sb.auth.getSession();
      const r=await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({typ:'ukazka'})});
      o=await r.json();o.status=r.status;}catch(e){o={error:String(e.message||e)};}
    FN.ukazkaBusy=false;FN.ukazkaVysl=o;render();
    if(o&&o.ukazka)toast('Poslané na '+o.komu+' — pozri schránku (aj Spam)');else toast('Nepodarilo sa: '+((o&&o.error)||'neznáma chyba'),true);
  }
});
