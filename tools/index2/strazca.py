# -*- coding: utf-8 -*-
"""Index: strážca ponúk bez registrácie (len e-mail), odkazy na pre-firmy.html a kalkulačku, Vercel Web Analytics."""

T = {
 'o_h': ("Strážca ponúk bez registrácie", "Job alerts without signing up", "Сповіщення про вакансії без реєстрації"),
 'o_p': ("Nové ponuky podľa tvojho výberu ti pošleme e-mailom. Najviac raz denne, odhlásiš sa jedným klikom.",
         "We will email you new jobs that match. At most once a day, unsubscribe in one click.",
         "Ми надсилатимемо нові вакансії за вашим вибором на e-mail. Не частіше ніж раз на день, відписка в один клік."),
 'o_e': ("Tvoj e-mail", "Your email", "Ваш e-mail"),
 'o_c': ("Všetky kategórie", "All categories", "Усі категорії"),
 'o_m': ("Celé Slovensko", "All of Slovakia", "Уся Словаччина"),
 'o_k0': ("len v meste", "city only", "лише місто"),
 'o_k20': ("+ 20 km okolie", "+ 20 km around", "+ 20 км навколо"),
 'o_k50': ("+ 50 km okolie", "+ 50 km around", "+ 50 км навколо"),
 'o_b': ("Zapnúť strážcu", "Turn on alerts", "Увімкнути сповіщення"),
 'o_lc': ("Kategória", "Category", "Категорія"),
 'o_lm': ("Mesto", "City", "Місто"),
 'o_lk': ("Okolie", "Area", "Радіус"),
 'o_s': ("Odoslaním súhlasíš so spracovaním e-mailu na posielanie ponúk.", "By sending you agree to us using your email to send you jobs.",
         "Надсилаючи, ви погоджуєтеся, що ми використаємо ваш e-mail для надсилання вакансій."),
 'o_sl': ("Ochrana súkromia", "Privacy", "Конфіденційність"),
 # firmy a pätička
 'h_b1': ("Pridať ponuku bez registrácie →", "Post a job, no sign-up →", "Додати вакансію без реєстрації →"),
 'h_b2': ("Firemný účet", "Company account", "Акаунт компанії"),
 'f_kal': ("Kalkulačka čistej mzdy", "Net pay calculator (SK)", "Калькулятор чистої зарплати (SK)"),
 'f_bez': ("Pridať ponuku bez registrácie", "Post a job without an account", "Вакансія без реєстрації"),
}
L = {'sk': 0, 'en': 1, 'uk': 2}
def t(k, lang): return T[k][L[lang]]

CATS = ['Administratíva', 'Gastro', 'IT', 'Predaj', 'Sklad', 'Eventy', 'Doprava a logistika', 'Financie a účtovníctvo', 'Marketing',
        'Stavebníctvo', 'Výroba', 'Zdravotníctvo', 'Vzdelávanie', 'Zákaznícka podpora', 'Remeslá a služby', 'Iné']
CITIES = ['Bratislava', 'Trnava', 'Trenčín', 'Nitra', 'Žilina', 'B. Bystrica', 'Prešov', 'Košice', 'Remote']
# zobrazenie (hodnota ostáva slovenská)
NAZ = {
 'en': {'Administratíva': 'Administration', 'Gastro': 'Hospitality', 'Predaj': 'Sales', 'Sklad': 'Warehouse', 'Eventy': 'Events',
        'Doprava a logistika': 'Transport and logistics', 'Financie a účtovníctvo': 'Finance and accounting', 'Stavebníctvo': 'Construction',
        'Výroba': 'Manufacturing', 'Zdravotníctvo': 'Healthcare', 'Vzdelávanie': 'Education', 'Zákaznícka podpora': 'Customer support',
        'Remeslá a služby': 'Trades and services', 'Iné': 'Other', 'B. Bystrica': 'Banská Bystrica'},
}
UK = {'Administration': 'Адміністрування', 'Hospitality': 'Гастро', 'Sales': 'Продажі', 'Warehouse': 'Склад', 'Events': 'Події',
      'Transport and logistics': 'Транспорт і логістика', 'Finance and accounting': 'Фінанси та бухгалтерія', 'Marketing': 'Маркетинг',
      'Construction': 'Будівництво', 'Manufacturing': 'Виробництво', 'Healthcare': 'Охорона здоров’я', 'Education': 'Освіта',
      'Customer support': 'Підтримка клієнтів', 'Trades and services': 'Ремесла та послуги', 'Other': 'Інше', 'Remote': 'Віддалено',
      'Banská Bystrica': 'Банська Бистриця'}

def nz(v, lang):
    if lang == 'sk': return v
    return NAZ['en'].get(v, v)

BELL = '<svg viewBox="0 0 24 24"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/></svg>'

def formular(lang):
    x = lambda k: t(k, lang)
    oc = ''.join(f'<option value="{c}">{nz(c, lang)}</option>' for c in CATS)
    om = ''.join(f'<option value="{c}">{nz(c, lang)}</option>' for c in CITIES)
    return f'''
    <form class="odb rv" id="odb" novalidate>
      <div class="odb-t"><i class="odb-i" aria-hidden="true">{BELL}</i><div><h3>{x('o_h')}</h3><p>{x('o_p')}</p></div></div>
      <div class="odb-f">
        <input type="email" name="email" autocomplete="email" inputmode="email" maxlength="200" placeholder="{x('o_e')}" aria-label="{x('o_e')}" required>
        <select name="cat" aria-label="{x('o_lc')}"><option value="">{x('o_c')}</option>{oc}</select>
        <select name="city" aria-label="{x('o_lm')}"><option value="">{x('o_m')}</option>{om}</select>
        <select name="km" aria-label="{x('o_lk')}" hidden><option value="0">{x('o_k0')}</option><option value="20" selected>{x('o_k20')}</option><option value="50">{x('o_k50')}</option></select>
        <button class="btn dark" type="submit">{x('o_b')}</button>
      </div>
      <input class="odb-hp" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="odb-s">{x('o_s')} <a href="sukromie.html">{x('o_sl')}</a></p>
      <p class="odb-m" id="odbM" role="status" aria-live="polite"></p>
    </form>'''

CSS = r'''
/* ===================== STRÁŽCA BEZ REGISTRÁCIE ===================== */
.odb{margin-top:clamp(1.2rem,3vh,1.8rem);display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.5fr);gap:1rem 1.6rem;align-items:center;
  padding:clamp(1.2rem,2.4vw,1.6rem) clamp(1.2rem,2.6vw,1.8rem);border-radius:24px;border:1px solid var(--edge);
  background:linear-gradient(120deg,color-mix(in srgb,var(--sun) 9%,var(--card)),var(--card) 55%)}
.odb-t{display:flex;gap:.9rem;align-items:flex-start}
.odb-i{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;flex:0 0 auto;background:var(--sun);color:var(--onSun)}
.odb-i svg{width:21px;height:21px;stroke:currentColor;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round}
.odb h3{font-size:1.08rem;line-height:1.25}
.odb-t p{color:var(--mute);font-size:.86rem;line-height:1.5;margin-top:.3rem}
.odb-f{display:flex;flex-wrap:wrap;gap:.5rem}
.odb-f input,.odb-f select{flex:1 1 150px;min-width:0;height:48px;border-radius:14px;border:1px solid var(--edge);background:var(--soft);color:var(--ink);
  padding:0 .95rem;font:inherit;font-size:.9rem;transition:border-color .25s,box-shadow .25s}
.odb-f input{flex:2 1 220px}
.odb-f select{appearance:none;-webkit-appearance:none;padding-right:2.1rem;cursor:pointer;
  background-image:linear-gradient(45deg,transparent 50%,var(--mute) 50%),linear-gradient(135deg,var(--mute) 50%,transparent 50%);
  background-position:calc(100% - 17px) 50%,calc(100% - 12px) 50%;background-size:5px 5px;background-repeat:no-repeat}
.odb-f select option{background:var(--card);color:var(--ink)}
.odb-f select[hidden]{display:none}
.odb-f input:focus,.odb-f select:focus{outline:none;border-color:var(--sun);box-shadow:0 0 0 3px color-mix(in srgb,var(--sun) 22%,transparent)}
.odb-f input.zle{border-color:#ff6b6b}
.odb-f .btn{flex:1 1 170px;height:48px;padding:0 1.3rem;justify-content:center;border:0;cursor:pointer;font:inherit;font-weight:600;font-size:.9rem}
.odb-f .btn[disabled]{opacity:.6;cursor:progress}
.odb-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0}
.odb-s{grid-column:2;font-size:.74rem;color:var(--mute);margin-top:-.4rem}
.odb-s a{text-decoration:underline;text-underline-offset:2px}
.odb-m{grid-column:1/-1;font-size:.9rem;border-radius:14px;padding:.8rem 1rem;display:none}
.odb-m.on{display:block}
.odb-m.ok{background:color-mix(in srgb,var(--ok) 15%,transparent);border:1px solid color-mix(in srgb,var(--ok) 40%,transparent)}
.odb-m.err{background:color-mix(in srgb,#ff6b6b 13%,transparent);border:1px solid color-mix(in srgb,#ff6b6b 40%,transparent)}
.odb.hotovo .odb-f,.odb.hotovo .odb-s{display:none}
@media (max-width:900px){.odb{grid-template-columns:1fr}.odb-s{grid-column:1}}
@media (max-width:620px){.odb-f input,.odb-f select,.odb-f .btn{flex:1 1 100%}}
'''

JS = r'''<script>
/* ---------- strážca ponúk bez registrácie → /api/odber ---------- */
(function(){
  var f=document.getElementById('odb');if(!f)return;
  var LG=String(document.documentElement.lang||'sk').slice(0,2);
  var M={
    sk:{ok:'Skontroluj si e-mail. Poslali sme ti odkaz na potvrdenie — strážca začne fungovať, keď naň klikneš.',caka:'Potvrdzovací e-mail sme ti už poslali pred chvíľou. Pozri aj priečinok Spam.',
        uz:'Tento strážca už máš zapnutý. Nové ponuky ti chodia e-mailom.',zle:'Skontroluj e-mailovú adresu.',limit:'Na túto adresu už máš veľa strážcov. Zruš niektorý odkazom v e-maili.',
        chyba:'Nepodarilo sa to. Skús to o chvíľu znova.',posielam:'Posielam…'},
    en:{ok:'Check your inbox. We sent you a confirmation link — alerts start once you click it.',caka:'We sent you a confirmation email a moment ago. Check your spam folder too.',
        uz:'This alert is already on. New jobs are coming to your inbox.',zle:'Please check your email address.',limit:'This address already has a lot of alerts. Cancel one via the link in an email.',
        chyba:'Something went wrong. Please try again in a moment.',posielam:'Sending…'},
    uk:{ok:'Перевірте пошту. Ми надіслали посилання для підтвердження — сповіщення запрацюють, коли ви на нього натиснете.',caka:'Ми щойно надіслали вам лист для підтвердження. Перевірте й папку «Спам».',
        uz:'Це сповіщення вже увімкнене. Нові вакансії надходять вам на e-mail.',zle:'Перевірте адресу e-mail.',limit:'На цю адресу вже багато сповіщень. Скасуйте якесь за посиланням у листі.',
        chyba:'Не вдалося. Спробуйте ще раз за мить.',posielam:'Надсилаю…'}
  }[LG]||null;
  if(!M)return;
  var t0=Date.now(),btn=f.querySelector('button'),txt=btn.textContent,msg=document.getElementById('odbM');
  function ukaz(t,ok){msg.textContent=t;msg.className='odb-m on '+(ok?'ok':'err');}
  f.city.addEventListener('change',function(){f.km.hidden=!f.city.value||f.city.value==='Remote';});
  f.email.addEventListener('input',function(){f.email.classList.remove('zle');});
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var em=f.email.value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(em)){f.email.classList.add('zle');ukaz(M.zle,false);f.email.focus();return;}
    btn.disabled=true;btn.textContent=M.posielam;
    var d={email:em,cat:f.cat.value,city:f.city.value,km:f.km.hidden?0:+f.km.value,jazyk:LG,hp:f.web.value,t:Date.now()-t0};
    fetch('/api/odber',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})
    .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {s:r.status,j:j};});})
    .then(function(o){
      btn.disabled=false;btn.textContent=txt;
      var st=o.j&&o.j.stav;
      if(o.s===200&&(st==='novy'||st==='caka'||st==='uz')){ukaz(M[st==='novy'?'ok':st],true);if(st!=='caka')f.classList.add('hotovo');return;}
      ukaz(o.s===400?M.zle:o.s===429?M.limit:M.chyba,false);
    })
    .catch(function(){btn.disabled=false;btn.textContent=txt;ukaz(M.chyba,false);});
  });
})();
</script>
'''

ANALYTIKA = '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};window.va(\'beforeSend\',function(e){try{var u=new URL(e.url);u.search=\'\';u.hash=\'\';e.url=u.toString();}catch(x){}return e;});</script>\n<script defer src="/_vercel/insights/script.js"></script>\n'
