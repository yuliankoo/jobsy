/* ---------- e-mailové upozornenia (Správy): zapnúť / vypnúť ---------- */
function emailPanel(){
  if(!me||!me.real||me.role==='admin')return '';
  if(FN.email==null){FN.email='?';fnRpc('jobsy_email_stav').then(d=>{FN.email=d===false?'vyp':d===true?'zap':'';if(me&&tab==='chat'&&!modal)render();});return '';}
  if(FN.email!=='zap'&&FN.email!=='vyp')return '';
  const co=me.role==='company'?'E-maily o nových prihláškach a správach chodia na':'E-maily o nových správach chodia na';
  return FN.email==='zap'
    ?`<div class="push-ok em-ok"><span><span aria-hidden="true">✉️</span> <span>${co}</span> <b data-nt>${esc(me.email||'')}</b></span><button class="lnk" type="button" onclick="act.emailPrepni(false)">Vypnúť</button></div>`
    :`<div class="push-ok em-ok"><span><span aria-hidden="true">✉️</span> <span>E-mailové upozornenia sú vypnuté.</span></span><button class="lnk" type="button" onclick="act.emailPrepni(true)">Zapnúť</button></div>`;
}
Object.assign(window.act,{
  async emailPrepni(on){
    const {error}=await sb.rpc('jobsy_email_nastav',{p_on:on});
    if(error){toast(chybaFn(error)?'E-mailové upozornenia sa zapnú po spustení SQL (časť 18).':'Nepodarilo sa: '+error.message,true);return;}
    FN.email=on?'zap':'vyp';render();toast(on?'E-mailové upozornenia sú zapnuté':'E-mailové upozornenia sú vypnuté');
  }
});
