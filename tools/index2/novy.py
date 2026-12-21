# -*- coding: utf-8 -*-
"""Nový index 2027: krátky a prehľadný. Hero ostáva (+ hlavné tlačidlo registrácie),
   potom mriežka ponúk, tri sľuby, tri kroky, firmy, otázky, záverečná výzva a lišta s tlačidlom na mobile."""

T = {
 # hero
 'hc1': ("Vytvoriť profil zadarmo →", "Create a free profile →", "Створити профіль безкоштовно →"),
 'hc2': ("3 minúty · bez životopisu", "3 minutes · no CV needed", "3 хвилини · без резюме"),
 # ponuky
 'pk_k': ("Práve teraz voľné", "Open right now", "Відкрито зараз"),
 'pk_h': ("Pozri si, čo je voľné. Mzdu vidíš hneď.", "See what is open. The pay is right there.", "Подивіться, що відкрито. Зарплату видно одразу."),
 'pk_a': ("Všetky ponuky →", "All jobs →", "Усі вакансії →"),
 # prečo
 'pr_k': ("Prečo Jobsy", "Why Jobsy", "Чому Jobsy"),
 'pr_h': ("Hľadanie práce bez hádania a bez čakania.", "Job hunting without the guessing or the waiting.", "Пошук роботи без здогадок і без очікування."),
 'inde': ("Inde:", "Elsewhere:", "Деінде:"),
 'p1t': ("Vieš, koľko zarobíš", "You know what you will earn", "Ви знаєте, скільки заробите"),
 'p1x': ("„Mzda dohodou“", "“Salary negotiable”", "«Зарплата за домовленістю»"),
 'p1p': ("Suma je pri každej ponuke, s orientačným prepočtom na čistú a porovnaním s priemerom v SR.",
         "The amount is on every listing, with a take-home estimate and a comparison with the Slovak average.",
         "Сума є в кожному оголошенні — з орієнтовним розрахунком «на руки» і порівнянням із середньою в СР."),
 'p2t': ("Odpoveď do 7 dní", "A reply within 7 days", "Відповідь протягом 7 днів"),
 'p2x': ("„Ozveme sa…“", "“We will be in touch…”", "«Ми з вами зв’яжемося…»"),
 'p2p': ("Firma sa musí ozvať do týždňa, inak prihlášku uzavrieme. Pri ponuke vidíš aj to, ako rýchlo zvyčajne odpovedá.",
         "The company has to reply within a week, or we close the application. Each listing also shows how fast it usually replies.",
         "Компанія має відповісти протягом тижня, інакше ми закриваємо відгук. В оголошенні видно й те, як швидко вона зазвичай відповідає."),
 'p3t': ("Firmy, ktorým môžeš veriť", "Companies you can trust", "Компанії, яким можна довіряти"),
 'p3x': ("Recenzie od hocikoho", "Reviews from anyone", "Відгуки від будь-кого"),
 'p3p': ("Firmy overujeme v registri a hodnotiť ich môžu len ľudia, ktorých naozaj prijali.",
         "We verify companies in the business register, and only people they actually hired can rate them.",
         "Ми перевіряємо компанії в реєстрі, а оцінювати їх можуть лише люди, яких вони справді найняли."),
 'pl_k': ("A k tomu", "Plus", "А ще"),
 'pl1': ("Skúšobná zmena na jedno ťuknutie", "Trial shifts in one tap", "Пробна зміна в один дотик"),
 'pl2': ("Anonymná prihláška", "Anonymous applications", "Анонімний відгук"),
 'pl3': ("Firmy ťa nájdu samy", "Companies find you", "Компанії знайдуть вас самі"),
 'pl4': ("Súrne zmeny na zajtra", "Urgent shifts for tomorrow", "Термінова робота на завтра"),
 'pl5': ("Peňaženka brigádnika", "Part-timer’s wallet", "Гаманець підробітника"),
 'pl6': ("Strážca ponúk e-mailom", "Job alerts by email", "Сповіщення про вакансії на e-mail"),
 'pl7': ("Po slovensky, anglicky aj ukrajinsky", "Slovak, English and Ukrainian", "Словацькою, англійською та українською"),
 'pl8': ("Bez reklám a bez poplatkov", "No ads, no fees", "Без реклами і без платежів"),
 # ako začať
 'ak_k': ("Ako začať", "How to start", "Як почати"),
 'ak_h': ("Od registrácie k práci v troch krokoch.", "From sign-up to work in three steps.", "Від реєстрації до роботи у три кроки."),
 'a1t': ("Vytvor si profil", "Create your profile", "Створіть профіль"),
 'a1p': ("Tri minúty, bez životopisu. Stačí mesto, čo hľadáš a kedy môžeš.", "Three minutes, no CV. Just your city, what you are after and when you are free.", "Три хвилини, без резюме. Досить міста, того, що шукаєте, і коли можете."),
 'a2t': ("Prihlás sa jedným klikom", "Apply in one click", "Відгук в один клік"),
 'a2p': ("Alebo si rovno zarezervuj skúšobnú zmenu. Firma hneď vidí tvoj profil.", "Or book a trial shift straight away. The company sees your profile at once.", "Або одразу забронюйте пробну зміну. Компанія відразу бачить ваш профіль."),
 'a3t': ("Do 7 dní vieš, na čom si", "Within 7 days you know where you stand", "За 7 днів ви знаєте, як справи"),
 'a3p': ("Firma odpovie a všetko dohodnete v Správach. Zmluvu podpisuješ priamo s ňou.", "The company replies and you sort everything out in Messages. You sign the contract directly with them.", "Компанія відповідає, і ви все домовляєтеся в Повідомленнях. Договір підписуєте безпосередньо з нею."),
 'ak_n': ("Zadarmo, bez reklám, bez poplatkov.", "Free. No ads, no fees.", "Безкоштовно. Без реклами і платежів."),
 # firmy
 'f_p': ("Inzerát zverejníte za pár minút a je zadarmo.", "Publish a listing in minutes, for free.", "Вакансію можна опублікувати за кілька хвилин, безкоштовно."),
 'f1': ("Bez kreditov, balíčkov a viazanosti", "No credits, packages or contracts", "Без кредитів, пакетів і зобов’язань"),
 'f2': ("Profily uchádzačov aj so vzdialenosťou", "Applicant profiles with distance", "Профілі кандидатів із відстанню"),
 'f3': ("Súrna výzva ľuďom v okolí na zajtra", "Urgent call to people nearby for tomorrow", "Терміновий запит людям поруч на завтра"),
 'f4': ("Skúšobné zmeny s rezerváciou", "Trial shifts with booking", "Пробні зміни з бронюванням"),
 # záver
 'z_h': ("Tvoja ďalšia práca je tri minúty odtiaľto.", "Your next job is three minutes away.", "Ваша наступна робота — за три хвилини звідси."),
 'z_p': ("Vytvor si profil zadarmo a prihlás sa na prvú ponuku ešte dnes.", "Create a free profile and apply for your first job today.", "Створіть безкоштовний профіль і відгукніться на першу вакансію вже сьогодні."),
 'z_b': ("Pozrieť ponuky", "Browse jobs", "Переглянути вакансії"),
 'z_s': ("Už máš účet?", "Already have an account?", "Вже маєте акаунт?"),
 'z_l': ("Prihlás sa", "Sign in", "Увійти"),
 # lišta
 'd1': ("Vytvoriť profil zadarmo", "Create a free profile", "Створити профіль безкоштовно"),
 'd2': ("Ponuky", "Jobs", "Вакансії"),
 'fAko': ("Ako začať", "How to start", "Як почати"),
 'fFirmy': ("Pre firmy", "For companies", "Для компаній"),
}
L = {'sk': 0, 'en': 1, 'uk': 2}
def t(k, lang): return T[k][L[lang]]
APP = {'sk': 'app.html?lang=sk', 'en': 'app.html?lang=en'}
PON = {'sk': 'ponuky.html', 'en': 'ponuky-en.html'}

OK = '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l3.8 3.8L18 8"/></svg></i>'
IC = {
 'eur': '<path d="M16.5 7.2A6 6 0 1 0 16.5 16.8M5 10.5h8M5 13.5h8"/>',
 'cas': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
 'stit': '<path d="M12 3l7 3v5.5c0 4.4-3 7.8-7 9.5-4-1.7-7-5.1-7-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
 'kal': '<rect x="3.5" y="5.5" width="17" height="15" rx="2.6"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 'oko': '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 6c5 0 8.5 6 8.5 6a15 15 0 0 1-2.6 3.3M6.6 7.6C4.6 9.1 3.5 12 3.5 12S7 18 12 18a8.6 8.6 0 0 0 3.4-.7"/>',
 'mag': '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
 'blesk': '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
 'pen': '<rect x="3" y="6" width="18" height="13" rx="2.6"/><path d="M3 10h18M16.5 14.5h1.5"/>',
 'zvon': '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
 'glob': '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17"/>',
 'ban': '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
}
def ic(k, cls='ic'):
    return f'<i class="{cls}" aria-hidden="true"><svg viewBox="0 0 24 24">{IC[k]}</svg></i>'

def hero_cta(lang):
    return (f'\n        <div class="hcta rv in" data-d="2"><a class="btn dark mag" href="{APP[lang]}">{t("hc1", lang)}</a>'
            f'<span class="hnote">{t("hc2", lang)}</span></div>')

def sekcia_ponuky(lang):
    x = lambda k: t(k, lang)
    return f'''
  <!-- ============ PONUKY (mriežka) ============ -->
  <section class="band" id="ponuky">
    <div class="sec-top">
      <div>
        <div class="kicker rv">{x('pk_k')}</div>
        <h2 class="rv" data-d="1">{x('pk_h')}</h2>
      </div>
      <a class="deck-more rv" data-d="2" href="{PON[lang]}">{x('pk_a')}</a>
    </div>
    <div class="pk-grid" id="pkGrid" aria-live="polite"><div class="pk sk3"></div><div class="pk sk3"></div><div class="pk sk3"></div></div>
  </section>
'''

def sekcia_preco(lang):
    x = lambda k: t(k, lang)
    karty = []
    for i, (k, ikona) in enumerate([('p1', 'eur'), ('p2', 'cas'), ('p3', 'stit')]):
        karty.append(f'''      <article class="pr spot rv"{(' data-d="%d"' % i) if i else ''}>
        {ic(ikona)}
        <h3>{x(k + 't')}</h3>
        <div class="x"><span>{x('inde')}</span> <s>{x(k + 'x')}</s></div>
        <p>{x(k + 'p')}</p>
      </article>''')
    pills = ''.join(f'<span class="p">{ic(ik, "pi")}<span>{x(k)}</span></span>' for k, ik in
                    [('pl1', 'kal'), ('pl2', 'oko'), ('pl3', 'mag'), ('pl4', 'blesk'), ('pl5', 'pen'), ('pl6', 'zvon'), ('pl7', 'glob'), ('pl8', 'ban')])
    return f'''  <!-- ============ PREČO JOBSY ============ -->
  <section class="band" id="preco">
    <div class="band-head">
      <div class="kicker rv">{x('pr_k')}</div>
      <h2 class="rv" data-d="1">{x('pr_h')}</h2>
    </div>
    <div class="prom">
{chr(10).join(karty)}
    </div>
    <div class="pills rv" data-d="1"><span class="pl-k">{x('pl_k')}</span>{pills}</div>
  </section>

  <!-- ============ AKO ZAČAŤ ============ -->
  <section class="band" id="ako">
    <div class="band-head">
      <div class="kicker rv">{x('ak_k')}</div>
      <h2 class="rv" data-d="1">{x('ak_h')}</h2>
    </div>
    <div class="steps st3">
      <article class="step spot rv" style="--glow:var(--vio)"><div class="n"><b>1</b></div><h3>{x('a1t')}</h3><p>{x('a1p')}</p></article>
      <article class="step spot rv" data-d="1" style="--glow:var(--indigo)"><div class="n"><b>2</b></div><h3>{x('a2t')}</h3><p>{x('a2p')}</p></article>
      <article class="step spot rv" data-d="2" style="--glow:var(--orchid)"><div class="n"><b>3</b></div><h3>{x('a3t')}</h3><p>{x('a3p')}</p></article>
    </div>
    <div class="ak-cta rv"><a class="btn dark mag" href="{APP[lang]}">{x('hc1')}</a><span class="hnote">{x('ak_n')}</span></div>
  </section>

'''

def hire_obsah(lang):
    x = lambda k: t(k, lang)
    li = ''.join(f'<li>{OK}<span>{x(k)}</span></li>' for k in ('f1', 'f2', 'f3', 'f4'))
    return f'<p>{x("f_p")}</p>\n        <ul class="hire-l">{li}</ul>'

def sekcia_zaver(lang):
    x = lambda k: t(k, lang)
    return f'''
  <!-- ============ ZAČNI ============ -->
  <section class="band" id="zacni">
    <div class="zacni rv">
      <h2>{x('z_h')}</h2>
      <p class="lede">{x('z_p')}</p>
      <div class="z-a"><a class="btn dark mag" href="{APP[lang]}">{x('hc1')}</a><a class="btn line mag" href="{PON[lang]}">{x('z_b')}</a></div>
      <div class="z-s"><span>{x('z_s')}</span> <a href="{APP[lang]}">{x('z_l')}</a></div>
    </div>
  </section>
'''

def dock(lang):
    x = lambda k: t(k, lang)
    return (f'\n<div class="dock" id="dock" aria-hidden="true"><a class="btn dark" href="{APP[lang]}" tabindex="-1">{x("d1")}</a>'
            f'<a class="dl" href="{PON[lang]}" tabindex="-1">{x("d2")}</a></div>\n')

CSS = r'''
/* ===================== NOVÝ INDEX 2027 ===================== */
.hcta{display:flex;align-items:center;flex-wrap:wrap;gap:.7rem 1.2rem;margin-top:1.6rem}
.hcta .btn{font-size:.95rem;padding:1.05rem 1.75rem;box-shadow:0 18px 44px -20px var(--sun)}
.hnote{font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
.hcta+.search{margin-top:1.3rem}
.sec-top{display:flex;justify-content:space-between;align-items:flex-end;gap:1.2rem 2rem;flex-wrap:wrap;margin-bottom:clamp(1.6rem,4vh,2.4rem)}
.sec-top h2{margin-top:1rem;max-width:22ch}
#ponuky{padding-top:10vh}
/* ponuky */
.pk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(.9rem,1.6vw,1.2rem)}
.pk{position:relative;display:flex;flex-direction:column;gap:.6rem;min-height:270px;padding:1.4rem 1.4rem 1.15rem;border-radius:24px;
  background:var(--card);border:1px solid var(--edge);overflow:hidden;
  transition:transform .5s cubic-bezier(.22,1,.36,1),box-shadow .45s,border-color .35s;animation:pkin .8s cubic-bezier(.19,1,.22,1) backwards}
@keyframes pkin{from{opacity:0;transform:translateY(22px)}}
.pk::before{content:'';position:absolute;left:0;top:0;right:0;height:4px;background:var(--acc,var(--vio))}
.pk:hover{transform:translateY(-6px);box-shadow:var(--shadowBig);border-color:color-mix(in srgb,var(--acc,var(--vio)) 45%,var(--edge))}
.pk-t{display:flex;flex-wrap:wrap;gap:.35rem}
.pk .chip{border-radius:100px;padding:.25rem .62rem;font-weight:600;font-size:.7rem;white-space:nowrap;
  background:color-mix(in srgb,var(--acc,var(--vio)) 15%,transparent);color:var(--acc,var(--vio))}
.pk .chip.new{background:var(--sun);color:var(--onSun)}
.pk .chip.fast{background:color-mix(in srgb,var(--ok) 16%,transparent);color:color-mix(in srgb,var(--ok) 72%,var(--ink))}
.pk .chip.sk2{background:color-mix(in srgb,var(--sun) 20%,transparent);color:color-mix(in srgb,var(--sun) 55%,var(--ink))}
.pk .chip svg{width:11px;height:11px;fill:currentColor;display:inline-block;vertical-align:-1px;margin-right:.25rem}
.pk h3{font-size:1.12rem;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pk-f{display:flex;align-items:center;flex-wrap:wrap;gap:.1rem .45rem;font-size:.84rem;color:var(--mute);margin-top:-.25rem}
.pk-f .hz{color:var(--ink);font-weight:600;white-space:nowrap}
.pk-f .hz b{color:var(--sun)}
.pk-p{margin-top:auto;display:flex;align-items:baseline;flex-wrap:wrap;gap:.2rem .55rem}
.pk-p b{font-family:var(--display);font-weight:800;letter-spacing:-.04em;font-size:1.5rem;line-height:1.08;overflow-wrap:anywhere}
.pk-p small{font-size:.74rem;color:var(--mute)}
.pk-c{display:flex;align-items:center;gap:.35rem;font-size:.76rem;font-weight:600;color:color-mix(in srgb,var(--ok) 72%,var(--ink));margin-top:-.2rem}
.pk-c svg{width:14px;height:14px;stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.pk-b{display:flex;justify-content:space-between;align-items:center;gap:.8rem;padding-top:.75rem;border-top:1px solid var(--edge);
  font-size:.8rem;color:var(--mute)}
.pk-b>span:first-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pk-go{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;background:var(--sun);color:var(--onSun);
  transition:transform .35s cubic-bezier(.22,1,.36,1)}
.pk-go svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round}
.pk:hover .pk-go{transform:translateX(3px)}
.pk-all{background:linear-gradient(140deg,color-mix(in srgb,var(--vio) 22%,var(--card)),color-mix(in srgb,var(--sun) 12%,var(--card)))}
.pk-all::before{background:linear-gradient(90deg,var(--vio),var(--sun))}
.pk-all h3{font-size:1.4rem;-webkit-line-clamp:3}
.pk-all p{color:var(--mute);font-size:.88rem;line-height:1.55}
.pk-all .btn{margin-top:auto;align-self:flex-start;padding:.9rem 1.3rem}
.pk.sk3{background:linear-gradient(90deg,var(--soft),var(--edge),var(--soft));background-size:220% 100%;animation:shim 1.5s linear infinite}
.pk.sk3::before{display:none}
/* prečo */
.prom{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(.9rem,1.8vw,1.3rem)}
.pr{display:flex;flex-direction:column;gap:.7rem;padding:clamp(1.5rem,2.6vw,2rem);border-radius:26px;background:var(--card);
  border:1px solid var(--edge);transition:transform .5s cubic-bezier(.22,1,.36,1),box-shadow .45s,opacity .9s cubic-bezier(.19,1,.22,1)}
.pr.in:hover{transform:translateY(-6px);box-shadow:var(--shadowBig)}
.pr .ic{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;margin-bottom:.3rem;background:var(--vio);color:#fff}
.pr:nth-child(2) .ic{background:var(--sun);color:var(--onSun)}
.pr:nth-child(3) .ic{background:var(--ok);color:#08150f}
.pr .ic svg{width:24px;height:24px;stroke:currentColor;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round}
.pr h3{font-size:1.28rem}
.pr .x{font-size:.84rem;color:var(--mute)}
.pr .x s{text-decoration-thickness:2px;text-decoration-color:color-mix(in srgb,#ff6b6b 75%,var(--mute))}
.pr p{color:var(--mute);font-size:.93rem;line-height:1.6}
.pills{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin-top:clamp(1.3rem,3vh,1.9rem)}
.pl-k{font-family:var(--mono);font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--mute);margin-right:.35rem}
.pills .p{display:inline-flex;align-items:center;gap:.45rem;padding:.55rem .95rem;border-radius:100px;border:1px solid var(--edge);
  background:var(--card);font-size:.84rem;font-weight:500}
.pills .pi{display:grid;place-items:center;color:var(--vio)}
.pills .pi svg{width:15px;height:15px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
/* ako začať */
.steps.st3{grid-template-columns:repeat(3,minmax(0,1fr))}
.step .n b{font-family:var(--display);font-weight:800;font-size:1.05rem}
.ak-cta{display:flex;align-items:center;flex-wrap:wrap;gap:.7rem 1.2rem;margin-top:clamp(1.4rem,3vh,2rem)}
.ak-cta .btn{padding:1.05rem 1.7rem}
/* firmy */
.hire-l{list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem 1.2rem;margin-top:1.3rem}
.hire-l li{display:flex;align-items:flex-start;gap:.6rem;font-size:.9rem;line-height:1.45}
.hire-l i,.zacni i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;background:var(--ok);color:#08150f;margin-top:.05rem}
.hire-l svg{width:10px;height:10px;stroke:currentColor;stroke-width:3.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
/* záver */
#zacni{padding-top:4vh}
.zacni{position:relative;text-align:center;border-radius:32px;padding:clamp(2.6rem,7vw,5rem) clamp(1.3rem,5vw,4rem);
  border:1px solid var(--edge);overflow:hidden;
  background:radial-gradient(60% 80% at 50% 0%,color-mix(in srgb,var(--vio) 26%,transparent),transparent 70%),
             radial-gradient(50% 70% at 50% 110%,color-mix(in srgb,var(--sun) 16%,transparent),transparent 70%),var(--card)}
.zacni h2{max-width:17ch;margin:0 auto;font-size:clamp(2rem,5vw,3.6rem)}
.zacni .lede{margin:1rem auto 0;max-width:36ch}
.z-a{display:flex;justify-content:center;flex-wrap:wrap;gap:.8rem;margin-top:1.8rem}
.z-s{margin-top:1.15rem;font-size:.86rem;color:var(--mute)}
.z-s a{color:var(--vio);font-weight:600}
footer{margin-top:6vh}
/* lišta s tlačidlom na mobile */
.dock{display:none}
@media (max-width:1000px){.pk-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:860px){.prom{grid-template-columns:1fr}.steps.st3{grid-template-columns:1fr}}
@media (max-width:760px){
  .dock{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:105;display:flex;align-items:center;gap:.4rem;
    padding:.4rem;border-radius:100px;background:color-mix(in srgb,var(--card) 88%,transparent);
    -webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);border:1px solid var(--edge);
    box-shadow:0 18px 50px -18px rgba(0,0,0,.6);transform:translateY(150%);transition:transform .45s cubic-bezier(.22,1,.36,1)}
  .dock.on{transform:none}
  .dock .btn{flex:1;justify-content:center;padding:.9rem .9rem;font-size:clamp(.76rem,3.5vw,.88rem);white-space:nowrap}
  .dock .dl{padding:.9rem 1.1rem;font-size:.85rem;font-weight:600}
  body.dock-on .oznam{bottom:calc(84px + env(safe-area-inset-bottom,0px))}
  body.dock-on #cc{bottom:84px}
}
@media (max-width:620px){
  .hcta{margin-top:1.3rem;gap:.55rem}
  .hcta .btn{width:100%;justify-content:center}
  .hnote{width:100%;text-align:center}
  .pk-grid{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:.75rem;margin:0 calc(var(--pad) * -1);
    padding:.4rem var(--pad) 1rem;scrollbar-width:none;-ms-overflow-style:none}
  .pk-grid::-webkit-scrollbar{display:none}
  .pk{flex:0 0 84%;scroll-snap-align:center;min-height:250px}
  .pills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem}
  .pl-k{grid-column:1/-1;margin:0 0 .1rem}
  .pills .p{font-size:.76rem;line-height:1.3;padding:.55rem .7rem;border-radius:14px;align-items:flex-start}
  .pills .pi{margin-top:.05rem}
  .pr{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:.9rem;row-gap:.35rem;padding:1.2rem 1.2rem 1.3rem;border-radius:22px}
  .pr .ic{grid-row:1/span 2;width:44px;height:44px;border-radius:14px;margin:0}
  .pr .ic svg{width:21px;height:21px}
  .pr h3{font-size:1.08rem;align-self:end}
  .pr .x{align-self:start}
  .pr p{grid-column:1/-1;font-size:.88rem;margin-top:.35rem}
  .hire-l{grid-template-columns:1fr}
  .ak-cta .btn,.z-a .btn{width:100%;justify-content:center}
}
@media (prefers-reduced-motion:reduce){.pk{animation:none}.dock{transition:none}}
'''

JS = r'''<script>
/* ---------- nový index: mriežka ponúk (údaje z balíčka na pozadí) a lišta s tlačidlom na mobile ---------- */
(function(){
  var LG=String(document.documentElement.lang||'sk').slice(0,2);
  var TX={
    sk:{g:'v hrubom',nova:'nová',f1:'odpovedá do 1 dňa',f2:'odpovedá do 2 dní',sk:'Skúšobná zmena',vb:'Overená firma',hodn:'Hodnotenia od prijatých',
        ac:'Všetky ponuky',ah:'Nenašiel si to pravé?',ap:'V zozname si ponuky zoradíš podľa mzdy alebo vzdialenosti od teba. Nové ti môžeme posielať e-mailom.',ab:'Všetky ponuky',
        eh:'Nové ponuky pribúdajú',ep:'Vytvor si profil a zapni strážcu ponúk. Keď pribudne niečo pre teba, dáme ti vedieť e-mailom.',eb:'Vytvoriť profil',u:'/ponuky.html'},
    en:{g:'gross',nova:'new',f1:'replies within a day',f2:'replies within 2 days',sk:'Trial shift',vb:'Verified company',hodn:'Ratings from people they hired',
        ac:'All jobs',ah:'Not the right one yet?',ap:'In the job list you can sort by pay or by distance from you. We can also email you new ones.',ab:'All jobs',
        eh:'New jobs are on the way',ep:'Create a profile and turn on job alerts. When something for you comes up, we will email you.',eb:'Create a profile',u:'/ponuky-en.html'},
    uk:{g:'брутто',nova:'нова',f1:'відповідає протягом дня',f2:'відповідає протягом 2 днів',sk:'Пробна зміна',vb:'Перевірена компанія',hodn:'Оцінки від найнятих людей',
        ac:'Усі вакансії',ah:'Ще не знайшли те, що треба?',ap:'У списку вакансії можна впорядкувати за зарплатою або за відстанню від вас. Нові можемо надсилати на e-mail.',ab:'Усі вакансії',
        eh:'Нові вакансії вже на підході',ep:'Створіть профіль і ввімкніть сповіщення про вакансії. Коли з’явиться щось для вас, ми напишемо на e-mail.',eb:'Створити профіль',u:'/ponuky-ua.html'}
  }[LG];
  if(!TX)return;
  var grid=document.getElementById('pkGrid'),view=document.getElementById('deckView');
  var FARBY=['var(--vio)','var(--indigo)','var(--orchid)','var(--sun)'];
  var esc=function(v){return String(v==null?'':v).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m];});};
  var BLESK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg>';
  var HORE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l5.5-5.5 3.5 3.5L20 7M14 7h6v6"/></svg>';
  var SIP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
  var FAJKA='<span class="vb" title="'+TX.vb+'" aria-label="'+TX.vb+'"><svg viewBox="0 0 24 24"><path d="M6 12.5l3.8 3.8L18 8"/></svg></span>';
  function odkaz(j){var t=String(j.title||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70).replace(/-+$/,'');
    return '/ponuka/'+j.id+(t?'-'+t:'');}
  function cis(v){var t=(Math.round(v*10)/10).toFixed(1);return LG==='en'?t:t.replace('.',',');}
  function karta(j,i){
    var D=window.JOBSY_DATA||{F:{},H:{},S:{}},c=j.company_id,s=c&&D.F[c],r=s&&typeof s.p==='number'&&s.h!=null&&s.h<=48&&s.p>=.8?s:null;
    var h=c&&D.H[c],ov=window.JOBSY_OVERENE&&c&&window.JOBSY_OVERENE[c],M=window.JOBSY_MZDA;
    var nova=j.created_at&&Date.now()-new Date(j.created_at).getTime()<3*864e5;
    var cm=window.JOBSY_POROVNANIE?window.JOBSY_POROVNANIE(j):'';
    var dole=[j.city,j.when_txt].filter(Boolean).join(' · ');
    return '<a class="pk" href="'+esc(odkaz(j))+'" style="--acc:'+FARBY[i%FARBY.length]+';animation-delay:'+(i*70)+'ms">'+
      '<div class="pk-t">'+(nova?'<span class="chip new">'+TX.nova+'</span>':'')+
        (j.cat?'<span class="chip">'+esc(j.cat)+'</span>':'')+(j.type?'<span class="chip">'+esc(j.type)+'</span>':'')+
        (r?'<span class="chip fast">'+BLESK+(r.h<=24?TX.f1:TX.f2)+'</span>':'')+(D.S[j.id]?'<span class="chip sk2">'+TX.sk+'</span>':'')+'</div>'+
      '<h3>'+esc(j.title)+'</h3>'+
      '<div class="pk-f"><span>'+esc(j.company_name||'')+'</span>'+(ov&&!ov.j?FAJKA:'')+
        (h&&h.pocet?'<span class="hz" title="'+TX.hodn+'"><b>★</b> '+cis(h.priemer)+' ('+h.pocet+')</span>':'')+'</div>'+
      (j.pay?'<div class="pk-p"><b>'+esc(M?M.kratko(j.pay):j.pay)+'</b><small>'+TX.g+'</small></div>':'<div class="pk-p"></div>')+
      (cm?'<div class="pk-c">'+HORE+'<span>'+esc(cm)+'</span></div>':'')+
      '<div class="pk-b"><span>'+esc(dole)+'</span><span class="pk-go">'+SIP+'</span></div></a>';
  }
  function vsetkyKarta(pr,i){
    var app='/app.html?lang='+LG;
    return '<a class="pk pk-all" href="'+(pr?app:TX.u)+'" style="animation-delay:'+(i*70)+'ms">'+
      '<div class="pk-t"><span class="chip new">'+(pr?'jobsy.sk':TX.ac)+'</span></div>'+
      '<h3>'+(pr?TX.eh:TX.ah)+'</h3><p>'+(pr?TX.ep:TX.ap)+'</p>'+
      '<span class="btn dark">'+(pr?TX.eb:TX.ab)+' →</span></a>';
  }
  var hotove=false;
  function vykresli(){
    if(!grid||!view)return;
    if(!view.querySelector('.jc:not(.skel)'))return;      /* balíček sa ešte načítava */
    var J=window.JOBSY_J||{},rows=Object.keys(J).map(function(k){return J[k];});
    rows.sort(function(a,b){return new Date(b.created_at)-new Date(a.created_at);});
    rows=rows.slice(0,5);
    grid.innerHTML=rows.map(karta).join('')+vsetkyKarta(!rows.length,rows.length);
    hotove=true;
  }
  if(view&&'MutationObserver' in window)new MutationObserver(function(){setTimeout(vykresli,0);}).observe(view,{childList:true});
  document.addEventListener('jobsy-data',function(){if(hotove)vykresli();});
  vykresli();

  /* lišta s tlačidlom: ukáže sa na mobile, keď hlavné tlačidlo v úvode zmizne z obrazovky */
  var dock=document.getElementById('dock');
  if(dock&&'IntersectionObserver' in window){
    var vid={hero:true,zaver:false,pata:false,ako:false};
    var hc=document.querySelector('.hcta'),zv=document.getElementById('zacni'),ft=document.querySelector('footer'),ak=document.querySelector('.ak-cta');
    var nastav=function(){
      var on=!vid.hero&&!vid.zaver&&!vid.pata&&!vid.ako;
      dock.classList.toggle('on',on);document.body.classList.toggle('dock-on',on);
      dock.setAttribute('aria-hidden',on?'false':'true');
      [].forEach.call(dock.querySelectorAll('a'),function(a){if(on)a.removeAttribute('tabindex');else a.setAttribute('tabindex','-1');});
    };
    var sleduj=function(el,k){if(!el)return;new IntersectionObserver(function(es){es.forEach(function(e){vid[k]=e.isIntersecting||(k==='hero'&&e.boundingClientRect.top>0);});nastav();}).observe(el);};
    sleduj(hc,'hero');sleduj(zv,'zaver');sleduj(ft,'pata');sleduj(ak,'ako');
  }
})();
</script>
'''
