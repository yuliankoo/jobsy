/* Samostatná stránka ponuky pre vyhľadávače: /ponuka/123-nazov-ponuky
   Vykreslí sa na serveri (Google ju vidí celú), s údajmi JobPosting.
   Prihláška, čistá mzda a nahlásenie ostávajú v interaktívnom detaile na /ponuky.html. */
const { WEB, sb, esc, slug, odkaz, kat, riadky, UVAZOK, verzia } = require('./_spolocne');
const MZDA = require('./_mzda');
const TRH = require('./_trh');

/* ---------- jazyky stránky (obsah ponuky píše firma — ten sa neprekladá) ---------- */
const JAZ = {
  sk: { zoznam: '/ponuky.html', vsetky: 'Všetky ponuky', pridat: 'Pridať ponuku', ponuky: 'Ponuky', typ: 'Typ', kedy: 'Kedy', nastup: 'Nástup',
    miesta: 'Voľné miesta', vek: 'Vek', vekO: 'od {n} rokov', pridane: 'Pridané', hruba: 'v hrubom', mzdaFirmy: 'Mzda podľa firmy:', o: 'O pozícii', robit: 'Čo budeš robiť',
    potrebujes: 'Čo potrebuješ', mas: 'Čo z toho máš', box: '<b>Koľko dostaneš na ruku?</b> Prepočet na čistú mzdu, odpoveď firmy do 7 dní a prihláška jedným klikom sú v detaile ponuky.',
    cta: 'Mám záujem — zobraziť a prihlásiť sa →', podobne: 'Podobné ponuky', jobsy: 'spravuje Jobsy tím', faktura: 'na faktúru', overena: 'Overená firma',
    neaktivna: 'ponuka už nie je aktívna', nenasla: 'Ponuka sa nenašla', neaktivnaB: 'Táto ponuka už nie je aktívna.',
    neaktivnaT: 'Firma ju stiahla alebo je už obsadená. Pozri si podobné nižšie alebo <a href="{z}">všetky ponuky</a>.',
    neaktivnaP: 'Táto ponuka už nie je aktívna. Pozri si podobné ponuky na Jobsy.sk.', nenaslaT: 'Pozri si <a href="{z}">všetky aktuálne ponuky</a>.',
    chyba: 'Ponuku sa nepodarilo načítať', chybaT: 'Skús to o chvíľu alebo otvor <a href="{z}">všetky ponuky</a>.', firma: 'Firma', locale: 'sk_SK',
    hodnT: 'Hodnotenia od prijatých', hodn: ['hodnotenie', 'hodnotenia', 'hodnotení'], plat: 'Vyplatili načas: {a} z {b}', mzdaS: 'Mzda ako v inzeráte: {a} z {b}',
    hodnInfo: 'Hodnotiť môžu len ľudia, ktorých firma cez Jobsy naozaj prijala. Mená neukazujeme.', odp: 'Odpoveď firmy',
    skT: 'Skúšobná zmena s rezerváciou', skText: 'Termín si vyberieš a zarezervuješ v aplikácii — tým sa zároveň prihlásiš.',
    skN: 'Voľné termíny: {n} · najbližší {d}', skB: 'Vybrať termín →', z5: 'z 5', tz: 'sk-SK',
    zdT: 'Poznáš niekoho, komu sa to hodí?', zdB: 'Poslať ďalej', zdS: 'Obrázok na story', zdK: 'Odkaz je skopírovaný', zdC: 'Pripravujem…', zdH: 'Hotovo, ťukni ešte raz', potv: 'Firma potvrdila', ulU: 'Uložiť na neskôr', ulZ: 'Uložená, zrušiť', ulT: 'Uložené v tomto prehliadači.', ulR: 'S profilom ju nájdeš všade' },
  en: { zoznam: '/ponuky-en.html', vsetky: 'All jobs', pridat: 'Post a job', ponuky: 'Jobs', typ: 'Type', kedy: 'When', nastup: 'Start',
    miesta: 'Open spots', vek: 'Age', vekO: 'from {n} years', pridane: 'Posted', hruba: 'gross', mzdaFirmy: 'Pay as stated by the employer:', o: 'About the job', robit: 'What you will do',
    potrebujes: 'What you need', mas: 'What you get', box: '<b>How much will you take home?</b> The take-home estimate, a company reply within 7 days and one-click applying are in the job details.',
    cta: 'I’m interested — view and apply →', podobne: 'Similar jobs', jobsy: 'managed by the Jobsy team', faktura: 'invoiced', overena: 'Verified company',
    neaktivna: 'this job is no longer active', nenasla: 'Job not found', neaktivnaB: 'This job is no longer active.',
    neaktivnaT: 'The company withdrew it or it has been filled. See similar jobs below or <a href="{z}">all jobs</a>.',
    neaktivnaP: 'This job is no longer active. See similar jobs on Jobsy.sk.', nenaslaT: 'See <a href="{z}">all current jobs</a>.',
    chyba: 'The job could not be loaded', chybaT: 'Try again in a moment or open <a href="{z}">all jobs</a>.', firma: 'Company', locale: 'en_GB',
    hodnT: 'Ratings from people they hired', hodn: ['rating', 'ratings', 'ratings'], plat: 'Paid on time: {a} of {b}', mzdaS: 'Pay as advertised: {a} of {b}',
    hodnInfo: 'Only people the company actually hired through Jobsy can rate it. We never show names.', odp: 'Company reply',
    skT: 'Trial shift you can book', skText: 'Pick and book a time in the app — booking also applies you for the job.',
    skN: 'Free time slots: {n} · next {d}', skB: 'Pick a time →', z5: 'of 5', tz: 'en-GB',
    zdT: 'Know someone who would like this job?', zdB: 'Share', zdS: 'Image for stories', zdK: 'Link copied', zdC: 'Preparing…', zdH: 'Ready, tap again', potv: 'Company confirmed', ulU: 'Save for later', ulZ: 'Saved, remove', ulT: 'Saved in this browser.', ulR: 'Create a profile to see it everywhere' },
  uk: { zoznam: '/ponuky-ua.html', vsetky: 'Усі вакансії', pridat: 'Додати вакансію', ponuky: 'Вакансії', typ: 'Тип', kedy: 'Коли', nastup: 'Початок',
    miesta: 'Вільні місця', vek: 'Вік', vekO: 'від {n} років', pridane: 'Додано', hruba: 'брутто', mzdaFirmy: 'Зарплата за даними роботодавця:', o: 'Про роботу', robit: 'Що ви будете робити',
    potrebujes: 'Що потрібно', mas: 'Що ви отримаєте', box: '<b>Скільки ви отримаєте на руки?</b> Розрахунок суми на руки, відповідь компанії протягом 7 днів і відгук одним кліком — у деталях вакансії.',
    cta: 'Мене цікавить — переглянути й відгукнутися →', podobne: 'Схожі вакансії', jobsy: 'веде команда Jobsy', faktura: 'за рахунком', overena: 'Перевірена компанія',
    neaktivna: 'вакансія вже неактивна', nenasla: 'Вакансію не знайдено', neaktivnaB: 'Ця вакансія вже неактивна.',
    neaktivnaT: 'Компанія зняла її або місце вже зайняте. Перегляньте схожі нижче або <a href="{z}">усі вакансії</a>.',
    neaktivnaP: 'Ця вакансія вже неактивна. Перегляньте схожі вакансії на Jobsy.sk.', nenaslaT: 'Перегляньте <a href="{z}">усі актуальні вакансії</a>.',
    chyba: 'Не вдалося завантажити вакансію', chybaT: 'Спробуйте за хвилину або відкрийте <a href="{z}">усі вакансії</a>.', firma: 'Компанія', locale: 'uk_UA',
    hodnT: 'Оцінки від найнятих людей', hodn: ['оцінка', 'оцінки', 'оцінок'], plat: 'Заплатили вчасно: {a} з {b}', mzdaS: 'Зарплата як в оголошенні: {a} з {b}',
    hodnInfo: 'Оцінювати можуть лише люди, яких компанія справді найняла через Jobsy. Імена ми не показуємо.', odp: 'Відповідь компанії',
    skT: 'Пробна зміна з бронюванням', skText: 'Виберіть і забронюйте час у застосунку — бронюванням ви водночас відгукуєтеся.',
    skN: 'Вільний час: {n} · найближчий {d}', skB: 'Вибрати час →', z5: 'з 5', tz: 'uk-UA',
    zdT: 'Знаєте когось, кому це підійде?', zdB: 'Поділитися', zdS: 'Зображення для сторіз', zdK: 'Посилання скопійовано', zdC: 'Готую…', zdH: 'Готово, натисніть ще раз', potv: 'Компанія підтвердила', ulU: 'Зберегти на потім', ulZ: 'Збережено, прибрати', ulT: 'Збережено в цьому браузері.', ulR: 'З профілем вона буде всюди' }
};
const NAZVY = {
  en: { 'Administratíva': 'Administration', 'Gastro': 'Hospitality', 'Predaj': 'Sales', 'Sklad': 'Warehouse', 'Eventy': 'Events',
    'Doprava a logistika': 'Transport and logistics', 'Financie a účtovníctvo': 'Finance and accounting', 'Stavebníctvo': 'Construction',
    'Výroba': 'Manufacturing', 'Zdravotníctvo': 'Healthcare', 'Vzdelávanie': 'Education', 'Zákaznícka podpora': 'Customer support',
    'Remeslá a služby': 'Trades and services', 'Iné': 'Other', 'plný úväzok': 'full-time', 'skrátený úväzok': 'part-time hours',
    'brigáda': 'part-time job', 'stáž': 'internship', 'sezónna práca': 'seasonal work', 'na živnosť': 'self-employed (živnosť)',
    'Iné mesto': 'Other city', 'B. Bystrica': 'Banská Bystrica' },
  uk: { 'Administratíva': 'Адміністрування', 'Gastro': 'Гастро', 'Predaj': 'Продажі', 'Sklad': 'Склад', 'Eventy': 'Події',
    'Doprava a logistika': 'Транспорт і логістика', 'Financie a účtovníctvo': 'Фінанси та бухгалтерія', 'Marketing': 'Маркетинг',
    'Stavebníctvo': 'Будівництво', 'Výroba': 'Виробництво', 'Zdravotníctvo': 'Охорона здоров’я', 'Vzdelávanie': 'Освіта',
    'Zákaznícka podpora': 'Підтримка клієнтів', 'Remeslá a služby': 'Ремесла та послуги', 'Iné': 'Інше', 'plný úväzok': 'повний робочий день',
    'skrátený úväzok': 'неповний робочий день', 'brigáda': 'підробіток', 'stáž': 'стажування', 'sezónna práca': 'сезонна робота',
    'na živnosť': 'як самозайнятий (živnosť)', 'Iné mesto': 'Інше місто', 'Remote': 'Віддалено', 'B. Bystrica': 'Банська Бистриця' }
};
const js = x => JSON.stringify(String(x)).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
const nazov = (L, x) => (NAZVY[L] && NAZVY[L][x]) || x;
const JEDN = {
  en: [[/€ \/ mes\b/g, '€ / mo'], [/€ \/ deň\b/g, '€ / day'], [/€ jednorazovo/g, '€ one-off'], [/^od (?=\d)/, 'from '], [/\+ provízia\b/g, '+ commission'], [/\(plný úväzok\)/, '(full-time)']],
  uk: [[/€ \/ mes\b/g, '€ / міс'], [/€ \/ h\b/g, '€ / год'], [/€ \/ deň\b/g, '€ / день'], [/€ jednorazovo/g, '€ разово'], [/^od (?=\d)/, 'від '], [/\+ provízia\b/g, '+ комісія'], [/\(plný úväzok\)/, '(повна ставка)']]
};
const mzdaL = (L, x) => (JEDN[L] || []).reduce((a, [re, to]) => a.replace(re, to), String(x || ''));
const KRAJ = { 'Bratislava': 'Bratislavský kraj', 'Trnava': 'Trnavský kraj', 'Trenčín': 'Trenčiansky kraj', 'Nitra': 'Nitriansky kraj',
  'Žilina': 'Žilinský kraj', 'B. Bystrica': 'Banskobystrický kraj', 'Prešov': 'Prešovský kraj', 'Košice': 'Košický kraj' };
const MESTO_PLNE = { 'B. Bystrica': 'Banská Bystrica' };

const datum = d => { const x = new Date(d); return isNaN(x) ? '' : x.getDate() + '. ' + (x.getMonth() + 1) + '. ' + x.getFullYear(); };

function mzdaLd(pay) {
  const x = MZDA.rozober(pay);
  if (!x || x.j === 'jedn' || x.pu) return null; /* suma za plný úväzok nie je mzda na túto prácu */
  const unit = { mes: 'MONTH', h: 'HOUR', den: 'DAY' }[x.j] || (x.od < 40 ? 'HOUR' : x.od < 300 ? 'DAY' : 'MONTH');
  const v = { '@type': 'QuantitativeValue', unitText: unit };
  if (x.do) { v.minValue = x.od; v.maxValue = x.do; } else if (x.odp) { v.minValue = x.od; } else { v.value = x.od; }
  return { '@type': 'MonetaryAmount', currency: 'EUR', value: v };
}

function stranka({ titul, popis, kanon, ld, telo, kod, L = 'sk', drobky, obr }) {
  const T = JAZ[L];
  return `<!DOCTYPE html>
<html lang="${L}" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titul)}</title>
<meta name="description" content="${esc(popis)}">
${kanon ? `<link rel="canonical" href="${esc(kanon)}">` : ''}
${kod !== 200 ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Jobsy.sk">
<meta property="og:locale" content="${T.locale}">
<meta property="og:title" content="${esc(titul)}">
<meta property="og:description" content="${esc(popis)}">
${kanon ? `<meta property="og:url" content="${esc(kanon)}">` : ''}
<meta property="og:image" content="${esc(obr || WEB + '/og/jobsy-og.jpg?v=5')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#090813">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600;700;800&family=Space+Grotesk:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script>try{var t=localStorage.getItem('jobsy_theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}</script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
${drobky ? `<script type="application/ld+json">${JSON.stringify(drobky).replace(/</g, '\\u003c')}</script>` : ''}
<style>
:root[data-theme="dark"]{--paper:#090813;--card:#12101F;--ink:#EEF0FF;--mute:rgba(238,240,255,.56);--edge:rgba(238,240,255,.12);
  --vio:#7B5CFF;--sun:#FFD24A;--ok:#63D7A6;--onSun:#0A0A14;--aura:rgba(123,92,255,.15)}
:root[data-theme="light"]{--paper:#F7F4ED;--card:#FFFFFF;--ink:#15141F;--mute:#6D6A7C;--edge:#E6E0D4;
  --vio:#5B3BF0;--sun:#F5B81F;--ok:#12A374;--onSun:#15141F;--aura:rgba(91,59,240,.1)}
*{margin:0;padding:0;box-sizing:border-box}
body{background:var(--paper);color:var(--ink);font-family:'Space Grotesk',system-ui,sans-serif;line-height:1.65;
  -webkit-font-smoothing:antialiased;min-height:100svh;
  background-image:radial-gradient(55% 40% at 85% -5%,var(--aura),transparent 60%)}
a{color:inherit}
.top{display:flex;align-items:center;justify-content:space-between;gap:1rem;max-width:880px;margin:0 auto;
  padding:18px clamp(18px,5vw,40px)}
.logo{font-family:'Unbounded',sans-serif;font-weight:700;font-size:1.15rem;text-decoration:none;letter-spacing:-.02em}
.logo b{color:var(--sun)}
.top nav{display:flex;gap:.4rem;flex-wrap:wrap}
.top nav a{text-decoration:none;font-size:.88rem;padding:.5rem .85rem;border:1px solid var(--edge);border-radius:100px;white-space:nowrap}
@media(max-width:440px){.top nav a+a{display:none}}
.top nav a:hover{border-color:var(--sun)}
main{max-width:880px;margin:0 auto;padding:12px clamp(18px,5vw,40px) 120px}
.crumb{font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:1rem}
.crumb a{text-decoration:none}.crumb a:hover{color:var(--ink)}
.tags{display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.9rem}
.tag{font-size:.75rem;font-weight:600;border-radius:100px;padding:.25rem .7rem;border:1px solid var(--edge);color:var(--mute)}
.tag.a{color:var(--vio);border-color:color-mix(in srgb,var(--vio) 45%,transparent);background:color-mix(in srgb,var(--vio) 10%,transparent)}
h1{font-family:'Unbounded',sans-serif;font-weight:700;font-size:clamp(1.7rem,5vw,2.6rem);line-height:1.12;letter-spacing:-.03em;overflow-wrap:anywhere}
.firm{margin-top:.6rem;color:var(--mute);font-size:1.02rem;display:flex;flex-wrap:wrap;align-items:center;gap:.4rem}
.ver{display:inline-flex;align-items:center;gap:.35rem;color:var(--ok);font-weight:600;font-size:.85rem}
.ver i{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--ok);color:#08150f;font-style:normal;font-size:10px}
.pay{margin-top:1.4rem;font-family:'Unbounded',sans-serif;font-weight:700;font-size:clamp(1.6rem,5vw,2.2rem);color:var(--sun);letter-spacing:-.02em}
.pay small{display:block;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);font-weight:400;margin-top:.2rem}
.note{color:var(--mute);font-size:.9rem;margin-top:.5rem}
.hz{color:var(--sun);font-weight:600;font-size:.9rem;white-space:nowrap}
.xbox{margin-top:1.6rem;padding:1rem 1.15rem;border:1px solid color-mix(in srgb,var(--sun) 40%,var(--edge));border-radius:16px;background:color-mix(in srgb,var(--sun) 6%,transparent)}
.xbox h2{font-size:1.05rem;margin:0 0 .3rem}
.xbox p{color:var(--mute);font-size:.9rem;margin:.2rem 0}
.xbox .gs{color:var(--ink);font-weight:500}
.xbox .xb{display:inline-flex;margin-top:.6rem;padding:.55rem 1.1rem;border-radius:100px;background:var(--sun);color:var(--onSun);font-weight:700;text-decoration:none;font-size:.9rem}
.rv{display:flex;align-items:baseline;gap:.5rem;flex-wrap:wrap;margin:.2rem 0 .3rem}
.rv .st,.rvl .st{color:var(--sun);letter-spacing:.04em}
.rv strong{font-size:1.15rem}
.rvl{list-style:none;padding:0;margin:.8rem 0 0;display:grid;gap:.6rem}
.rvl li{padding:.7rem .85rem;border:1px solid var(--edge);border-radius:12px;background:var(--card)}
.rvl li p{color:var(--ink);margin:.25rem 0 0}
.rvl small{color:var(--mute);font-size:.8rem}
.rvl .odp{margin-top:.4rem;padding-left:.6rem;border-left:2px solid var(--vio);color:var(--mute);font-size:.85rem}
.facts{display:flex;flex-wrap:wrap;margin-top:1.6rem;border:1px solid var(--edge);border-radius:18px;overflow:hidden;background:var(--card)}
.facts>div{flex:1 1 140px;padding:.9rem 1rem;box-shadow:0 0 0 .5px var(--edge)}
.facts .k{font-family:'JetBrains Mono',monospace;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}
.facts .v{font-weight:500;margin-top:.2rem;overflow-wrap:anywhere}
.sect{margin-top:2rem}
.sect h2{font-family:'JetBrains Mono',monospace;font-weight:500;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin-bottom:.7rem}
.pu{font-family:'Space Grotesk',system-ui,sans-serif;font-size:1rem;font-weight:500;letter-spacing:0;white-space:nowrap}
.sect p{white-space:pre-line;overflow-wrap:anywhere}
.sect ul{list-style:none;display:flex;flex-direction:column;gap:.45rem}
.sect li{padding-left:1.2rem;position:relative;overflow-wrap:anywhere}
.sect li::before{content:'';position:absolute;left:0;top:.65em;width:7px;height:7px;border-radius:50%;background:var(--vio)}
.cta{position:fixed;left:0;right:0;bottom:0;padding:14px clamp(18px,5vw,40px) calc(14px + env(safe-area-inset-bottom));
  background:linear-gradient(to top,var(--paper) 65%,transparent)}
.cta a{display:flex;justify-content:center;align-items:center;gap:.5rem;max-width:880px;margin:0 auto;background:var(--sun);color:var(--onSun);
  text-decoration:none;font-weight:600;font-size:1.02rem;border-radius:100px;padding:1rem 1.4rem}
.cta a:hover{filter:brightness(1.05)}
#panel .trh{margin-top:1.1rem;padding:1rem 1.1rem 1.05rem;border:1px solid var(--edge);border-radius:16px;background:var(--card)}
#panel .trh-h{display:flex;justify-content:space-between;align-items:baseline;gap:.8rem;flex-wrap:wrap;margin-bottom:.6rem}
#panel .trh-h b{font-family:var(--display);font-size:.95rem;letter-spacing:-.01em}
#panel .trh-h span{font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
#panel .trh-c{font-size:.86rem;color:var(--mute);margin-bottom:.35rem}
#panel .trh-c b{color:var(--ink);font-weight:600;white-space:nowrap}
#panel .trh-r{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:.65rem;align-items:center;padding:.55rem 0;
  border-top:1px solid var(--edge);font-size:.87rem;line-height:1.35}
#panel .trh-l{color:var(--ink);overflow-wrap:anywhere}
#panel .trh-v{color:var(--mute);white-space:nowrap;font-variant-numeric:tabular-nums}
#panel .trh-p{font-family:var(--mono);font-size:.76rem;font-weight:600;padding:.2rem .5rem;border-radius:100px;min-width:4.6em;text-align:center;white-space:nowrap;
  background:color-mix(in srgb,var(--mute) 16%,transparent);color:var(--ink)}
#panel .trh-r.ok .trh-p{background:color-mix(in srgb,var(--ok,#63D7A6) 18%,transparent);color:var(--ok,#63D7A6)}
#panel .trh-r.bad .trh-p{background:color-mix(in srgb,#FF7A85 18%,transparent);color:#FF7A85}
:root[data-theme="light"] #panel .trh-r.bad .trh-p{color:#C42C3B}
#panel .trh-warn{margin:.6rem 0 0;padding:.65rem .8rem;border-radius:12px;font-size:.84rem;line-height:1.5;
  border:1px solid color-mix(in srgb,#FF7A85 45%,var(--edge));background:color-mix(in srgb,#FF7A85 8%,transparent)}
#panel .trh-src{color:var(--mute);font-size:.74rem;line-height:1.55;margin:.6rem 0 0}
#panel .trh{margin-top:1.4rem}
#panel{--display:'Unbounded',sans-serif;--mono:'JetBrains Mono',monospace}
.zd{margin-top:1.6rem;display:flex;flex-wrap:wrap;align-items:center;gap:.6rem}
.zd p{flex:1 1 100%;font-size:.92rem;color:var(--mute)}
.zd button{font:inherit;font-size:.9rem;font-weight:600;min-height:44px;padding:.6rem 1.15rem;border-radius:100px;border:1px solid var(--edge);background:transparent;color:var(--ink);cursor:pointer}
.zd button:hover{border-color:var(--sun)}.zd button[disabled]{opacity:.6;cursor:progress}
.box{margin-top:1.6rem;padding:1rem 1.1rem;border:1px solid var(--edge);border-radius:16px;background:var(--card);font-size:.92rem;color:var(--mute)}
.box b{color:var(--ink)}
.sim{margin-top:2.6rem}
.sim h2{font-family:'Unbounded',sans-serif;font-weight:700;font-size:1.2rem;letter-spacing:-.02em;margin-bottom:.9rem}
.sim ul{list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:.7rem}
.sim a{display:block;text-decoration:none;padding:1rem 1.1rem;border:1px solid var(--edge);border-radius:16px;background:var(--card);height:100%}
.sim a:hover{border-color:var(--sun)}
.sim b{display:block;font-weight:600;overflow-wrap:anywhere}
.sim span{display:block;color:var(--mute);font-size:.86rem;margin-top:.2rem}
.sim em{display:block;font-style:normal;color:var(--sun);font-weight:600;font-size:.9rem;margin-top:.35rem}
footer{max-width:880px;margin:0 auto;padding:0 clamp(18px,5vw,40px) 140px;color:var(--mute);font-size:.82rem}
footer a{margin-right:1rem}
</style>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};window.va('beforeSend',function(e){try{var u=new URL(e.url);u.search='';u.hash='';e.url=u.toString();}catch(x){}return e;});</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
<header class="top"><a class="logo" href="/" aria-label="Jobsy.sk — domov">jobsy<b>.</b>sk</a>
<nav><a href="${T.zoznam}">${T.vsetky}</a><a href="/app.html?lang=${L}&amp;ucet=firma">${T.pridat}</a></nav></header>
<main>${telo}</main>
<footer><a href="/podmienky.html">Podmienky</a><a href="/sukromie.html">Súkromie</a><a href="mailto:info@jobsy.sk">info@jobsy.sk</a></footer>
</body>
</html>`;
}

function podobneHtml(zoz, L = 'sk') {
  if (!zoz.length) return '';
  const q = L === 'sk' ? '' : '?lang=' + L;
  return `<section class="sim"><h2>${JAZ[L].podobne}</h2><ul>${zoz.map(j => `<li><a href="${odkaz(j) + q}">
    <b>${esc(j.title)}</b><span>${esc(j.company_name || '')}${j.city ? ' · ' + esc(nazov(L, j.city)) : ''}</span>
    ${j.pay ? `<em>${esc(mzdaL(L, MZDA.kratko(j.pay)))}</em>` : ''}</a></li>`).join('')}</ul></section>`;
}

module.exports = async (req, res) => {
  const id = parseInt(String((req.query && req.query.id) || '').match(/^\d+/), 10);
  const L = ['en', 'uk'].includes(req.query && req.query.lang) ? req.query.lang : 'sk';
  const T = JAZ[L], Q = L === 'sk' ? '' : '?lang=' + L, z = s0 => s0.replace(/\{z\}/g, T.zoznam);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!id) { res.statusCode = 404; res.end(stranka({ L, titul: T.nenasla + ' | Jobsy.sk', popis: T.nenasla + '.', kod: 404,
    telo: `<h1>${T.nenasla}</h1><p class="note">${z(T.nenaslaT)}</p>` })); return; }
  let j, vsetky = [], overene = [];
  try {
    const [r, a, v] = await Promise.all([
      sb('/rest/v1/jobs?select=*&id=eq.' + id),
      sb('/rest/v1/jobs?select=id,title,company_name,company_id,city,pay,cat&active=eq.true&order=created_at.desc&limit=200'),
      sb('/rest/v1/rpc/jobsy_verified_firms', {}).catch(() => [])
    ]);
    j = r && r[0]; vsetky = a || []; overene = Array.isArray(v) ? v : [];
  } catch (e) {
    res.statusCode = 503; res.setHeader('Retry-After', '60');
    res.end(stranka({ L, titul: 'Jobsy.sk', popis: T.chyba + '.', kod: 503,
      telo: `<h1>${T.chyba}</h1><p class="note">${z(T.chybaT)}</p>` }));
    return;
  }
  const podobne = jj => vsetky.filter(x => x.id !== (jj && jj.id))
    .map(x => ({ x, s: (jj && kat(x.cat) === kat(jj.cat) ? 2 : 0) + (jj && x.city && x.city === jj.city ? 1 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 4).map(o => o.x);

  if (!j || !j.active) {
    res.statusCode = j ? 410 : 404;
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
    res.end(stranka({ L, titul: (j ? j.title + ' — ' + T.neaktivna : T.nenasla) + ' | Jobsy.sk',
      popis: T.neaktivnaP, kod: res.statusCode,
      telo: `<div class="crumb"><a href="${T.zoznam}">${T.ponuky}</a></div>
        <h1>${j ? esc(j.title) : T.nenasla}</h1>
        <div class="box"><b>${T.neaktivnaB}</b> ${z(T.neaktivnaT)}</div>
        ${podobneHtml(podobne(j), L)}` }));
    return;
  }

  const spravny = odkaz(j);
  const pozadovany = '/ponuka/' + String(req.query.id);
  if (pozadovany !== spravny) {                     // starý alebo neúplný odkaz → presmeruj na kanonický
    res.statusCode = 301; res.setHeader('Location', spravny + Q); res.setHeader('Cache-Control', 's-maxage=300'); res.end(); return;
  }

  const firma = j.company_name || T.firma;
  const ovF = overene.find(o => o && o.c === j.company_id), ov = j.jobsy_tim ? Object.assign({}, ovF, { j: true }) : ovF;
  const hruba = /živnos/i.test(j.type || '') ? T.faktura : T.hruba;
  const [hodn, skus] = await Promise.all([
    j.company_id ? sb('/rest/v1/rpc/jobsy_recenzie_firmy', { p_company: j.company_id }).catch(() => null) : null,
    sb('/rest/v1/rpc/jobsy_skusky', { p_job: j.id }).catch(() => [])
  ]);
  const cis = n => L === 'en' ? String(n) : String(n).replace('.', ',');
  const hv = n => { n = Math.round(+n || 0); return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); };
  const plH = n => T.hodn[n === 1 ? 0 : n >= 2 && n <= 4 ? 1 : 2];
  let hodnHtml = '', hodnZnak = '';
  if (hodn && hodn.pocet > 0) {
    hodnZnak = `<span class="hz">★ ${cis(hodn.priemer)} (${hodn.pocet})</span>`;
    const st = [hodn.platili_spolu ? T.plat.replace('{a}', hodn.platili_ano).replace('{b}', hodn.platili_spolu) : '',
      hodn.mzda_spolu ? T.mzdaS.replace('{a}', hodn.mzda_ano).replace('{b}', hodn.mzda_spolu) : ''].filter(Boolean).join(' · ');
    hodnHtml = `<section class="xbox"><h2>${T.hodnT}</h2>
      <div class="rv"><span class="st" aria-label="${cis(hodn.priemer)} ${T.z5}">${hv(hodn.priemer)}</span><strong>${cis(hodn.priemer)}</strong><span>· ${hodn.pocet} ${plH(hodn.pocet)}</span></div>
      ${st ? `<p class="gs">${esc(st)}</p>` : ''}<p>${T.hodnInfo}</p>
      <ul class="rvl">${(hodn.list || []).slice(0, 5).map(x => `<li><span class="st" aria-label="${x.hviezdy} ${T.z5}">${hv(x.hviezdy)}</span>
        <small>${esc([x.pozicia, x.mesiac ? new Date(x.mesiac + '-15T12:00:00Z').toLocaleDateString(T.tz, { month: 'long', year: 'numeric', timeZone: 'Europe/Bratislava' }) : ''].filter(Boolean).join(' · '))}</small>
        ${x.text ? `<p>${esc(x.text)}</p>` : ''}${x.odpoved ? `<div class="odp"><b>${T.odp}:</b> ${esc(x.odpoved)}</div>` : ''}</li>`).join('')}</ul></section>`;
  }
  const volne = (Array.isArray(skus) ? skus : []).filter(x => x && x.volne > 0);
  let skHtml = '';
  if (volne.length) {
    const d = new Date(volne[0].zaciatok);
    const dt = d.toLocaleDateString(T.tz, { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'Europe/Bratislava' }) + ' ' +
      d.toLocaleTimeString(T.tz, { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Bratislava' });
    skHtml = `<section class="xbox"><h2>${T.skT}</h2><p>${T.skText}</p>
      <p class="gs">${esc(T.skN.replace('{n}', volne.length).replace('{d}', dt))}</p>
      <a class="xb" href="/app.html?job=${j.id}&amp;lang=${L}">${T.skB}</a></section>`;
  }
  const ulohy = riadky(j.tasks), pozad = riadky(j.req), benef = riadky(j.perks);
  const kratko = j.pay ? mzdaL(L, MZDA.kratko(j.pay)) : '', plne = j.pay ? MZDA.plne(j.pay) : '';
  const kratkoSk = j.pay ? MZDA.kratko(j.pay) : '';
  const remote = /remote|z domu|home ?office/i.test(String(j.city || ''));
  const zoz = (n, p) => p.length ? `<section class="sect"><h2>${n}</h2><ul>${p.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
  const kanon = WEB + spravny;
  const popis = [j.title, firma, nazov(L, j.city), kratko && kratko + ' ' + hruba, String(j.descr || '').replace(/\s+/g, ' ').slice(0, 110)]
    .filter(Boolean).join(' · ').slice(0, 158);

  const ldPopis = [j.descr ? `<p>${esc(j.descr)}</p>` : '',
    ulohy.length ? `<p><strong>Čo budeš robiť</strong></p><ul>${ulohy.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '',
    pozad.length ? `<p><strong>Čo potrebuješ</strong></p><ul>${pozad.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '',
    benef.length ? `<p><strong>Čo z toho máš</strong></p><ul>${benef.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '']
    .join('') || `<p>${esc(j.title)}</p>`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'JobPosting',
    title: j.title, description: ldPopis,
    datePosted: String(j.created_at || '').slice(0, 10) || undefined,
    employmentType: UVAZOK[j.type] || undefined,
    hiringOrganization: { '@type': 'Organization', name: ov && ov.n ? ov.n : firma },
    identifier: { '@type': 'PropertyValue', name: 'Jobsy.sk', value: String(j.id) },
    directApply: false, url: kanon,
    totalJobOpenings: j.spots > 0 ? j.spots : undefined
  };
  if (remote) { ld.jobLocationType = 'TELECOMMUTE'; ld.applicantLocationRequirements = { '@type': 'Country', name: 'Slovakia' }; }
  else {
    const obec = j.city && j.city !== 'Iné mesto' ? (MESTO_PLNE[j.city] || j.city) : undefined;
    ld.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: obec,
      addressRegion: KRAJ[j.city] || undefined, addressCountry: 'SK' } };
  }
  const drobky = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Jobsy.sk', item: WEB + '/' },
    { '@type': 'ListItem', position: 2, name: 'Ponuky', item: WEB + '/ponuky.html' },
    { '@type': 'ListItem', position: 3, name: j.title, item: kanon }] };
  const bs = j.pay ? mzdaLd(j.pay) : null; if (bs) ld.baseSalary = bs;

  const fakty = [[T.typ, nazov(L, j.type)], [T.kedy, j.when_txt], [T.nastup, j.start_txt], [T.miesta, j.spots > 0 ? j.spots : ''], [T.vek, j.od_veku ? T.vekO.replace('{n}', j.od_veku) : ''], [T.pridane, datum(j.created_at)],
    [T.potv, j.potvrdene_at && new Date(j.potvrdene_at) - new Date(j.created_at) > 864e5 ? datum(j.potvrdene_at) : '']]
    .filter(f => f[1]).map(f => `<div><div class="k">${f[0]}</div><div class="v">${esc(f[1])}</div></div>`).join('');

  const kt = kat(j.cat);
  const telo = `<nav class="crumb" aria-label="Navigácia"><a href="${T.zoznam}">${T.ponuky}</a>${kt ? ' / ' + esc(nazov(L, kt)) : ''}${j.city ? ' / ' + esc(nazov(L, j.city)) : ''}</nav>
  <div class="tags">${kt ? `<span class="tag a">${esc(nazov(L, kt))}</span>` : ''}${j.type ? `<span class="tag">${esc(nazov(L, j.type))}</span>` : ''}${j.city ? `<span class="tag">${esc(nazov(L, j.city))}</span>` : ''}</div>
  <h1>${esc(j.title)}</h1>
  <div class="firm">${esc(firma)}${j.city ? ' · ' + esc(nazov(L, j.city)) : ''}${ov ? `<span class="ver"><i>✓</i>${ov.j ? T.jobsy : T.overena}</span>` : ''}${hodnZnak}</div>
  ${kratko ? `<div class="pay">${esc(kratko).replace(/ (\([^()]*\))$/, ' <span class="pu">$1</span>')}<small>${hruba}</small></div>` : ''}
  ${plne && plne !== kratkoSk ? `<p class="note"><b>${T.mzdaFirmy}</b> ${esc(plne)}</p>` : ''}
  ${j.pay ? `<div id="panel">${TRH.html(j, L === 'sk' ? false : L === 'en' ? true : 'uk')}</div>` : ''}
  ${fakty ? `<div class="facts">${fakty}</div>` : ''}
  ${j.descr ? `<section class="sect"><h2>${T.o}</h2><p>${esc(j.descr)}</p></section>` : ''}
  ${zoz(T.robit, ulohy)}${zoz(T.potrebujes, pozad)}${zoz(T.mas, benef)}
  ${skHtml}${hodnHtml}
  <div class="box">${T.box}</div>
  <section class="zd" id="zd"><button type="button" id="zdU" data-u="${esc(T.ulU)}" data-z="${esc(T.ulZ)}" data-h="${esc(T.ulT)}" data-r="${esc(T.ulR)}" data-o="/app.html?lang=${L}&amp;ucet=novy"><span data-t>${T.ulU}</span></button><p>${T.zdT}</p><button type="button" id="zdB">${T.zdB}</button><button type="button" id="zdS">${T.zdS}</button></section>
  ${podobneHtml(podobne(j), L)}
  <div class="cta"><a href="${T.zoznam}#job-${j.id}">${T.cta}</a></div>
  <script src="/zdielat.js?v=1" defer></script>
  <script src="/ulozene.js?v=1" defer></script>
  <script>addEventListener('DOMContentLoaded',function(){if(window.JobsyUloz)JobsyUloz.napoj(document.getElementById('zdU'),${j.id});var Z=window.JobsyZdielat;if(!Z)return;
    var t={kop:${js(T.zdK)},cakaj:${js(T.zdC)},este:${js(T.zdH)}},nazov=${js(j.title)};
    Z.odkaz(document.getElementById('zdB'),{url:${js(kanon + Q)},nazov:nazov},t);
    Z.obrazok(document.getElementById('zdS'),{url:'/api/obrazok?f=story&id=${j.id}&v=${verzia(j)}',subor:'jobsy-ponuka-${j.id}.png',nazov:nazov},t);});</script>`;

  res.statusCode = 200;
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=86400');
  res.end(stranka({ L, titul: `${j.title} — ${firma}${j.city && j.city !== 'Iné mesto' ? ', ' + nazov(L, j.city) : ''} | Jobsy.sk`, popis, kanon, ld, telo, kod: 200, drobky,
    obr: WEB + '/api/obrazok?id=' + j.id + '&v=' + verzia(j) }));
};
