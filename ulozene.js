/* Uložené ponuky (srdiečko). Bez účtu ostávajú v prehliadači, prihlásenému uchádzačovi sa zapíšu do účtu
   (jobsy_ulozene v databáze), takže ich nájde aj na inom zariadení. Používa ho ponuky*.html, /ponuka/… aj app.html. */
(function(){
  var SB='https://hcxocjediijwpxfnwfbt.supabase.co',KEY='sb_publishable_-wRV4wAE8HMljOzp3ZXBSA_Tk9VS3ZB',
    K='jobsy_ulozene',T='sb-hcxocjediijwpxfnwfbt-auth-token',pamat=null,bezi=null;
  function cti(){
    var o=null;try{o=JSON.parse(localStorage.getItem(K)||'null');}catch(e){o=pamat;}
    o=o&&typeof o==='object'?o:{};
    o={i:o.i||[],p:o.p||[],z:o.z||[],u:o.u||''};
    /* zoznam z účtu po odhlásení v prehliadači nenechávame */
    if(o.u&&!ucet())o={i:[],p:[],z:[],u:''};
    return o;
  }
  /* i = uložené, p / z = čo ešte treba v účte pridať / zrušiť, u = komu zoznam patrí */
  function pis(o){pamat=o;try{localStorage.setItem(K,JSON.stringify(o));}catch(e){}}
  function ucet(){
    try{var s=JSON.parse(localStorage.getItem(T)||'null');if(!s||!s.access_token||!s.user)return null;
      return {t:s.access_token,u:s.user.id,plati:(s.expires_at||0)*1000>Date.now()+5000};}catch(e){return null;}
  }
  function rola(){try{return (JSON.parse(localStorage.getItem('jobsy_ja')||'{}')||{}).r||'';}catch(e){return '';}}
  function bez(a,b){return a.filter(function(x){return b.indexOf(x)<0;});}
  function oznam(){try{window.dispatchEvent(new Event('jobsy-ulozene'));}catch(e){}}
  function sync(){
    var a=ucet();if(!a||!a.plati||(rola()&&rola()!=='worker'))return Promise.resolve(false);
    if(bezi)return bezi;
    var o=cti();if(o.u&&o.u!==a.u){o={i:[],p:[],z:[],u:''};pis(o);}
    var p=o.p.slice(),z=o.z.slice();
    bezi=fetch(SB+'/rest/v1/rpc/jobsy_ulozene',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+a.t,'Content-Type':'application/json'},
      body:JSON.stringify({p_pridaj:p,p_zrus:z})}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(l){
        var n=cti();n.p=bez(n.p,p);n.z=bez(n.z,z);
        n.i=bez(n.p.concat(bez((l||[]).map(Number),n.p)),n.z);n.u=a.u;pis(n);
        bezi=null;oznam();if(n.p.length||n.z.length)return sync();return true;
      }).catch(function(){bezi=null;return false;});
    return bezi;
  }
  function ma(id){return cti().i.indexOf(+id)>=0;}
  function prepni(id){
    id=+id;var o=cti(),bola=o.i.indexOf(id)>=0;
    if(bola){o.i=bez(o.i,[id]);if(o.p.indexOf(id)>=0&&!o.u)o.p=bez(o.p,[id]);else{o.p=bez(o.p,[id]);o.z=bez(o.z,[id]).concat([id]);}}
    else{o.i=[id].concat(o.i).slice(0,200);o.z=bez(o.z,[id]);o.p=bez(o.p,[id]).concat([id]);}
    pis(o);oznam();sync();return !bola;
  }
  var SRD='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S3.8 15.6 3.8 9.5A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8.2 2.2c0 6.1-8.2 10.8-8.2 10.8z"/></svg>';
  /* tlačidlo so stavom: t = {u:'Uložiť ponuku', z:'Uložená, zrušiť'} */
  function oznac(b,id){var m=ma(id);b.classList.toggle('on',m);b.setAttribute('aria-pressed',m?'true':'false');
    var t=b.querySelector('[data-t]');if(t)t.textContent=m?b.dataset.z:b.dataset.u;else b.setAttribute('aria-label',m?b.dataset.z:b.dataset.u);}
  function napoj(b,id){
    if(!b||(rola()&&rola()!=='worker')){if(b)b.hidden=true;return;}
    oznac(b,id);
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();if(prepni(id)&&!ucet()&&b.dataset.h)hlaska(b.dataset);});
    window.addEventListener('jobsy-ulozene',function f(){if(!b.isConnected){window.removeEventListener('jobsy-ulozene',f);return;}oznac(b,id);});
  }
  /* bez účtu: raz za návštevu povedz, kde ponuku nájde */
  var bola=false;
  function hlaska(d){
    if(bola)return;bola=true;
    var x=document.createElement('div'),dole=document.querySelector('#panel.on .apply,div.cta a')?112:18;x.setAttribute('role','status');
    x.style.cssText='position:fixed;left:50%;bottom:calc('+dole+'px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:200;width:max-content;max-width:calc(100vw - 28px);padding:.8rem 1.1rem;border-radius:16px;background:var(--card,#12101F);color:var(--ink,#EEF0FF);border:1px solid var(--edge,#2A2640);box-shadow:0 16px 40px rgba(0,0,0,.35);font-size:.93rem;line-height:1.45;text-align:center';
    x.textContent=d.h+' ';var a=document.createElement('a');a.href=d.o;a.textContent=d.r;a.style.cssText='color:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--sun,#FFD24A)';x.appendChild(a);
    document.body.appendChild(x);
    function prec(e){if(e&&x.contains(e.target))return;x.remove();document.removeEventListener('click',prec,true);}
    setTimeout(function(){document.addEventListener('click',prec,true);},50);setTimeout(prec,7000);
  }
  window.addEventListener('storage',function(e){if(e.key===K||e.key===T)oznam();});
  window.JobsyUloz={ma:ma,prepni:prepni,zoznam:function(){return cti().i.slice();},sync:sync,napoj:napoj,SRD:SRD,ukaz:function(){return !rola()||rola()==='worker';},prihlaseny:function(){return !!ucet();}};
  setTimeout(sync,1200);
})();
