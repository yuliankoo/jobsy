/* Verejné stránky vedia, či je človek prihlásený.
   Prihlásenie je spoločné pre celý web (localStorage), preto ho čítame hneď pri kreslení hlavičky
   a znova vždy, keď sa stránka vráti cez tlačidlo Späť (prehliadač vtedy ukáže jej uloženú kópiu),
   keď sa človek prepne na túto kartu alebo sa prihlási či odhlási v inej. */
(function(){
  var KL='sb-hcxocjediijwpxfnwfbt-auth-token',H=document.documentElement;
  var L=String(H.lang||'sk').slice(0,2);if(!/^(sk|en|uk)$/.test(L))L='sk';
  var T={sk:{ahoj:'Ahoj, ',ucet:'Môj účet',von:'Odhlásiť sa',otvor:'Otvoriť môj účet',prid:'Pridať ponuku'},
    en:{ahoj:'Hi, ',ucet:'My account',von:'Sign out',otvor:'Open my account',prid:'Post a job'},
    uk:{ahoj:'Привіт, ',ucet:'Мій акаунт',von:'Вийти',otvor:'Відкрити мій акаунт',prid:'Додати вакансію'}}[L];
  var APP='/app.html?lang='+L,klient=null;
  function ja(){
    try{
      var s=JSON.parse(localStorage.getItem(KL)||'null');if(!s||!s.refresh_token||!s.user)return null;
      var c=JSON.parse(localStorage.getItem('jobsy_ja')||'null'),m=s.user.user_metadata||{};if(!c||c.id!==s.user.id)c={};
      var r=c.r||m.role||'worker',n=String(c.n||m.name||m.full_name||'').trim();
      return {id:s.user.id,meno:r==='worker'?n.split(/\s+/)[0]:n,rola:r};
    }catch(e){return null;}
  }
  function odhlas(){
    var hotovo=function(){try{localStorage.removeItem(KL);localStorage.removeItem('jobsy_ja');}catch(e){}obnov();};
    if(!klient&&window.supabase&&window.SB_URL)klient=window.__sb||(window.__sb=window.supabase.createClient(window.SB_URL,window.SB_KEY));
    if(klient)klient.auth.signOut({scope:'local'}).then(hotovo,hotovo);else hotovo();
  }
  /* text odkazu bez toho, aby sme prišli o ikonku */
  function text(a,t){
    if(a.__p===undefined){a.__p=a.innerHTML;a.__h=a.getAttribute('href');}
    var s=/→\s*$/.test(a.textContent)?' →':'',i=a.querySelector('svg');a.textContent=t+s;if(i){a.appendChild(document.createTextNode(' '));a.appendChild(i);}
  }
  function vrat(a){if(a.__p===undefined)return;a.innerHTML=a.__p;a.setAttribute('href',a.__h);delete a.__p;delete a.__h;}
  function obnov(){
    var u=ja(),cta=document.querySelector('.hdr .nav .cta'),box=document.getElementById('ucetBox');
    H.classList.toggle('prihlaseny',!!u);
    if(box)box.remove();
    if(cta){
      cta.hidden=false;cta.style.display='';
      if(u&&document.body.hasAttribute('data-ucet')){
        box=document.createElement('span');box.className='acc';box.id='ucetBox';
        var a=document.createElement('a');a.className='who';a.href=APP;a.title=T.ucet;a.textContent=!u.meno?T.ucet:u.rola==='company'?u.meno:T.ahoj+u.meno;
        var b=document.createElement('button');b.type='button';b.className='out';b.textContent=T.von;b.addEventListener('click',odhlas);
        box.appendChild(a);box.appendChild(b);cta.style.display='none';cta.parentNode.insertBefore(box,cta.nextSibling);
      }
    }
    [].forEach.call(document.querySelectorAll('a[href*="ucet=novy"],a[href*="ucet=firma"],a[data-uc]'),function(a){
      if(!u){if(a.hasAttribute('data-uc')){vrat(a);a.removeAttribute('data-uc');}return;}
      if(a.hasAttribute('data-uc'))return;
      var firma=/ucet=firma/.test(a.getAttribute('href'));
      if(firma&&a.querySelector('span,b')){a.__p=a.innerHTML;a.__h=a.getAttribute('href');}        /* blok s dvoma riadkami: mení sa len odkaz */
      else text(a,!firma?(a.classList.contains('cta')?T.ucet:T.otvor):u.rola==='worker'?a.textContent.replace(/\s*→\s*$/,''):T.prid);
      if(firma&&u.rola==='worker'&&/pre-firmy/.test(location.pathname)){a.textContent='Vyplniť formulár';a.setAttribute('data-uc','');a.setAttribute('href','#formular');return;}
      a.setAttribute('data-uc','');
      a.setAttribute('href',!firma?APP:u.rola==='worker'?(L==='sk'?'/pre-firmy.html':APP):APP+'&tab=jobs');
    });
  }
  window.JobsyUcet={kto:ja,obnov:obnov,klient:function(sb){klient=sb;try{sb.auth.onAuthStateChange(function(){setTimeout(obnov,0);});}catch(e){}}};
  obnov();
  document.addEventListener('DOMContentLoaded',obnov);
  addEventListener('pageshow',obnov);
  addEventListener('storage',function(e){if(!e.key||e.key===KL||e.key==='jobsy_ja')obnov();});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)obnov();});
})();
