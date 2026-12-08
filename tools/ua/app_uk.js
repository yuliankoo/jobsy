/* ================= UKRAJINČINA (pre uchádzača) =================
   Zapne sa cez app.html?lang=uk (odkazy z index-ua / ponuky-ua) alebo prepínačom SK/UA.
   Prekladá sa len rozhranie pre neprihláseného a uchádzača — firma a admin ostávajú po slovensky.
   Údaje (ponuky, mená, správy) sa neprekladajú. */
let LANG='sk';
try{
  const ql=new URLSearchParams(location.search).get('lang');
  if(ql==='uk'||ql==='sk'){localStorage.setItem('jobsy_lang',ql);}
  LANG=localStorage.getItem('jobsy_lang')==='uk'?'uk':'sk';
}catch(e){}
const uaOn=()=>LANG==='uk'&&(!me||me.role==='worker');
const UK={
 /* prihlásenie a registrácia */
 'Prihlásenie':'Вхід','Registrácia':'Реєстрація','Vitaj späť':'З поверненням','Prihlás sa a pozri, čo je nové.':'Увійдіть і подивіться, що нового.',
 'E-mail':'E-mail','Heslo':'Пароль','Zabudnuté heslo?':'Забули пароль?','ukázať':'показати','skryť':'сховати','Prihlásiť sa':'Увійти',
 'Potrebuješ pomoc?':'Потрібна допомога?','tvoje heslo':'ваш пароль','Zobraziť heslo':'Показати пароль',
 'Vytvor si účet':'Створіть акаунт','Zadarmo, za minútu.':'Безкоштовно, за хвилину.','Hľadám prácu':'Шукаю роботу',
 'úväzok, brigáda, stáž':'робота, підробіток, стажування','Sme firma':'Ми компанія','hľadáme ľudí':'шукаємо людей',
 'Meno a priezvisko':'Ім’я та прізвище','Názov firmy':'Назва компанії','Mesto':'Місто','Vytvoriť účet':'Створити акаунт',
 'Registráciou súhlasíš s':'Реєструючись, ви погоджуєтеся з','podmienkami':'умовами','a':'і','ochranou súkromia':'політикою конфіденційності',
 'Typ účtu':'Тип акаунта','aspoň 6 znakov':'щонайменше 6 символів','Zabudnuté heslo':'Забули пароль',
 'Pošleme ti odkaz, cez ktorý si nastavíš nové.':'Ми надішлемо посилання, за яким ви встановите новий пароль.',
 'Poslať odkaz':'Надіслати посилання','← Späť na prihlásenie':'← Назад до входу','Nové heslo':'Новий пароль',
 'Zvoľ si heslo, ktoré si zapamätáš.':'Виберіть пароль, який ви запам’ятаєте.','Zopakuj heslo':'Повторіть пароль','Uložiť heslo':'Зберегти пароль',
 'ešte raz':'ще раз','Jana Nováková':'Olena Kovalenko','Chvíľku…':'Хвилинку…',
 'Napíš meno aj priezvisko — napríklad Jana Nováková.':'Напишіть ім’я та прізвище — наприклад, Olena Kovalenko.',
 'Použi prosím svoj skutočný e-mail a meno — na falošnú adresu ti nepríde potvrdenie a účet nebude fungovať.':'Будь ласка, вкажіть справжні e-mail та ім’я — на вигадану адресу підтвердження не прийде, і акаунт не працюватиме.',
 'Na túto adresu sa registrovať nedá. Použi svoju bežnú schránku (napr. Gmail, Azet, Outlook).':'З цією адресою зареєструватися не можна. Використайте свою звичайну пошту (напр. Gmail, Outlook).',
 'Skontroluj e-mail — napríklad jana.novakova@gmail.com.':'Перевірте e-mail — наприклад, olena.kovalenko@gmail.com.',
 'Najprv potvrď e-mail — odkaz ti prišiel do schránky. Nevidíš ho? Pozri aj Spam alebo Promo akcie.':'Спершу підтвердіть e-mail — посилання прийшло вам на пошту. Не бачите? Перевірте також «Спам» або «Промоакції».',
 'Poslať potvrdenie znova':'Надіслати підтвердження ще раз','Vyplň e-mail aj heslo.':'Заповніть e-mail і пароль.',
 'Nepodarilo sa pripojiť. Skontroluj internet a skús to znova.':'Не вдалося під’єднатися. Перевірте інтернет і спробуйте ще раз.',
 'Nesprávny e-mail alebo heslo.':'Неправильний e-mail або пароль.',
 'Tento účet je zablokovaný. Ak ide o omyl, napíš na info@jobsy.sk.':'Цей акаунт заблоковано. Якщо це помилка, напишіть на info@jobsy.sk.',
 'Odkaz sme ti poslali len pred chvíľou — skús to o minútu.':'Ми щойно надіслали посилання — спробуйте за хвилину.',
 'Zadaj e-mail, na ktorý máš účet.':'Введіть e-mail, на який зареєстровано акаунт.','Nepodarilo sa pripojiť.':'Не вдалося під’єднатися.',
 'Ak k tomuto e-mailu existuje účet, poslali sme naň odkaz na nové heslo.':'Якщо для цього e-mail існує акаунт, ми надіслали на нього посилання для нового пароля.',
 'Heslo musí mať aspoň 6 znakov.':'Пароль має містити щонайменше 6 символів.','Heslá sa nezhodujú.':'Паролі не збігаються.','Heslo je zmenené.':'Пароль змінено.',
 'Doplň meno a priezvisko.':'Вкажіть ім’я та прізвище.','Tento e-mail už má účet — skús sa prihlásiť.':'Для цього e-mail вже є акаунт — спробуйте увійти.',
 /* lišta a sekcie */
 'Prehľad':'Огляд','Ponuky':'Вакансії','Prihlášky':'Відгуки','Správy':'Повідомлення','Profil':'Профіль','pracovník':'шукач роботи',
 'odhlásiť':'вийти','Odhlásiť sa':'Вийти','Sekcie':'Розділи','Prepnúť svetlý a tmavý režim':'Перемкнути світлу і темну тему',
 /* prehľad */
 'Tu je tvoj prehľad.':'Ось ваш огляд.','Moje prihlášky':'Мої відгуки','Prijaté':'Прийняті','Odporúčané pre teba':'Рекомендовано для вас',
 'Podľa mesta a kategórií, kde si ešte nebol/a.':'За містом і категоріями, де ви ще не відгукувалися.','Nech ťa firmy nájdu samy':'Нехай компанії знайдуть вас самі',
 'Doplň krátky profil a zapni „Firmy ma môžu osloviť“. Firmy ti napíšu cez Správy — e-mail ani telefón neuvidia.':'Заповніть короткий профіль і ввімкніть «Компанії можуть мені писати». Компанії напишуть вам у «Повідомленнях» — e-mail і телефон вони не побачать.',
 'Doplniť profil':'Заповнити профіль','Zatiaľ žiadne ponuky.':'Поки що вакансій немає.','Zatiaľ žiadne prihlášky.':'Поки що відгуків немає.','Nič nesedí filtrom.':'За цим фільтром нічого немає.',
 /* ponuky a prihlášky */
 'Všetko':'Усі','Kategória: všetky':'Категорія: усі','Mesto: všetky':'Місто: усі','Kategória':'Категорія','Hľadať…':'Пошук…',
 'čaká sa':'очікує','prijatá':'прийнято','zamietnutá':'відхилено','pozastavená':'призупинено','podľa platových tabuliek':'за державними тарифами',
 'Každá firma ti odpovie do 7 dní. Ak sa neozve, prihlášku uzavrieme ako „bez odpovede“.':'Кожна компанія відповість вам протягом 7 днів. Якщо не відповість, ми закриємо відгук як «без відповіді».',
 'Ponuka':'Вакансія','Firma':'Компанія','Podaná':'Подано','Stav':'Статус','Chat':'Чат','Nahlásiť':'Поскаржитися',
 'Nahlásiť problém s firmou na info@jobsy.sk':'Повідомити про проблему з компанією на info@jobsy.sk','čaká':'очікує','bez odpovede':'без відповіді',
 /* strážca */
 'Strážca ponúk':'Стежити за вакансіями','Raz denne ti pošleme e-mail na':'Раз на день ми надішлемо лист на',
 ', keď pribudne ponuka podľa tvojho filtra. Nič nové = žiadny e-mail.':', коли з’явиться вакансія за вашим фільтром. Нічого нового — жодного листа.',
 '+ Pridať ďalšieho':'+ Додати ще один','+ Zapnúť strážcu podľa filtra':'+ Стежити за цим фільтром','Vypnúť':'Вимкнути','Zapnúť':'Увімкнути',
 'Máš 5 strážcov — viac sa nedá. Niektorého zmaž, ak chceš nový.':'У вас уже 5 фільтрів — більше не можна. Видаліть один, якщо хочете новий.',
 'Každá kategória':'Будь-яка категорія','Každé mesto':'Будь-яке місто','Len toto mesto':'Лише це місто','+ okolie do 30 km':'+ околиці до 30 км',
 '+ okolie do 50 km':'+ околиці до 50 км','+ okolie do 100 km':'+ околиці до 100 км','Každý úväzok':'Будь-яка зайнятість','Uložiť strážcu':'Зберегти',
 'Ukladám…':'Зберігаємо…','Zrušiť':'Скасувати','Okolie':'Околиці','Úväzok':'Зайнятість','Slovo v ponuke, napr. VZV (nepovinné)':'Слово в оголошенні, напр. VZV (необов’язково)',
 'Slovo v ponuke':'Слово в оголошенні','Všetky nové ponuky':'Усі нові вакансії','Takého strážcu už máš.':'Такий фільтр у вас уже є.',
 'Najviac 5 strážcov ponúk.':'Щонайбільше 5 фільтрів.','Strážca je zapnutý — prvý e-mail príde, keď pribudne nová ponuka':'Готово — перший лист прийде, коли з’явиться нова вакансія',
 'Strážca je zmazaný':'Фільтр видалено',
 /* správy */
 'Správy chodia naživo — druhá strana ich vidí okamžite.':'Повідомлення приходять наживо — інша сторона бачить їх одразу.',
 'Zatiaľ žiadne kontakty.':'Поки що контактів немає.','Vzniknú prihlásením na ponuku.':'Вони з’являться, коли ви відгукнетеся на вакансію.',
 'Vyber kontakt vľavo.':'Виберіть контакт ліворуч.','Poslať':'Надіслати','Napíš správu…':'Напишіть повідомлення…','firma':'компанія',
 'Upozornenia do telefónu':'Сповіщення на телефон','Zapnúť upozornenia':'Увімкнути сповіщення','Zapínam…':'Вмикаємо…',
 'Keď ti firma odpíše alebo rozhodne o prihláške, telefón ti hneď pípne — aj keď Jobsy nemáš otvorené.':'Коли компанія відповість або ухвалить рішення щодо відгуку, телефон одразу сповістить вас — навіть коли Jobsy закритий.',
 'Na iPhone pridaj Jobsy na plochu (v Safari: Zdieľať → Pridať na plochu), otvor ho z plochy a tu zapni upozornenia.':'На iPhone додайте Jobsy на головний екран (у Safari: Поділитися → На екран «Додому»), відкрийте його звідти й увімкніть сповіщення тут.',
 'Upozornenia máš pre jobsy.sk v prehliadači zablokované. Povoľ ich v nastaveniach stránky (ikona zámku pri adrese) a obnov stránku.':'Сповіщення для jobsy.sk заблоковані у браузері. Дозвольте їх у налаштуваннях сайту (значок замка біля адреси) й оновіть сторінку.',
 '🔔 Upozornenia na nové správy sú zapnuté na tomto zariadení.':'🔔 Сповіщення про нові повідомлення на цьому пристрої увімкнено.',
 'Bez povolenia upozornenia nepôjdu.':'Без дозволу сповіщення не працюватимуть.','Upozornenia sú zapnuté':'Сповіщення увімкнено','Upozornenia sú vypnuté':'Сповіщення вимкнено',
 /* profil */
 'Môj profil':'Мій профіль','Načítavam…':'Завантаження…',
 'Vyplň pár riadkov a zapni „Firmy ma môžu osloviť“ — firmy, ktoré hľadajú ľudí ako ty, ti napíšu samy.':'Заповніть кілька рядків і ввімкніть «Компанії можуть мені писати» — компанії, які шукають таких, як ви, напишуть самі.',
 'Firmy ma môžu osloviť':'Компанії можуть мені писати',
 'Firmy uvidia tvoje meno, mesto a údaje nižšie — nikdy nie e-mail ani telefón. Napíšu ti cez Správy. Kedykoľvek to vypneš.':'Компанії побачать ваше ім’я, місто й дані нижче — ніколи не e-mail чи телефон. Вони напишуть вам у «Повідомленнях». Вимкнути можна будь-коли.',
 'Vyber mesto':'Виберіть місто','O mne':'Про мене','Akú prácu hľadám':'Яку роботу я шукаю','(najviac 6)':'(щонайбільше 6)','Zručnosti':'Навички',
 'Jazyky':'Мови','Vodičský preukaz':'Посвідчення водія','Kedy môžem pracovať':'Коли я можу працювати','Uložiť profil':'Зберегти профіль',
 'Takto ťa vidia firmy':'Так вас бачать компанії','Vodičák':'Посвідчення водія','Kedy môže':'Коли може',
 'Kto si, čo vieš a akú prácu hľadáš — 2 až 3 vety.':'Хто ви, що вмієте і яку роботу шукаєте — 2–3 речення.',
 'napr. Excel, VZV, barista, kasa':'напр. Excel, навантажувач, бариста, каса','napr. slovenčina, angličtina B2':'напр. українська, словацька A2, англійська B2',
 'napr. B, C+E (nepovinné)':'напр. B, C+E (необов’язково)','napr. od januára, víkendy, plný úväzok':'напр. із січня, у вихідні, повний день',
 'Napíš meno aj priezvisko.':'Напишіть ім’я та прізвище.','Vyber najviac 6 druhov práce.':'Виберіть щонайбільше 6 видів роботи.','Vyber mesto.':'Виберіть місто.',
 'Aby ťa firmy našli, napíš pár slov o sebe alebo vyber, akú prácu hľadáš.':'Щоб компанії вас знайшли, напишіть кілька слів про себе або виберіть, яку роботу шукаєте.',
 'Profil je uložený — firmy ťa môžu osloviť':'Профіль збережено — компанії можуть вам писати','Profil je uložený':'Профіль збережено',
 /* mestá, kategórie, úväzky (len zobrazenie — hodnoty ostávajú) */
 'Iné mesto':'Інше місто','Remote':'Віддалено','B. Bystrica':'Банська Бистриця',
 'Administratíva':'Адміністрування','Gastro':'Гастро','IT':'IT','Predaj':'Продажі','Sklad':'Склад','Eventy':'Події','Doprava a logistika':'Транспорт і логістика',
 'Marketing':'Маркетинг','Stavebníctvo':'Будівництво','Výroba':'Виробництво','Zdravotníctvo':'Охорона здоров’я','Zákaznícka podpora':'Підтримка клієнтів','Iné':'Інше',
 'Financie a účtovníctvo':'Фінанси та бухгалтерія','Remeslá a služby':'Ремесла та послуги','Vzdelávanie':'Освіта','Upratovanie':'Прибирання',
 'Brigády pre študentov':'Підробіток для студентів','Cestovný ruch':'Туризм',
 'plný úväzok':'повний робочий день','skrátený úväzok':'неповний робочий день','brigáda':'підробіток','stáž':'стажування','sezónna práca':'сезонна робота','na živnosť':'як самозайнятий (živnosť)',
 'dnes':'сьогодні','včera':'вчора','práve teraz':'щойно','prijatý':'прийнято','zamietnutý':'відхилено','uchádzač':'шукач роботи'
};
const UK_PAT=[
 [/^Ahoj, (.+?) 👋$/,'Привіт, $1 👋'],
 [/^(\d+) aktívnych ponúk\.$/,'Активних вакансій: $1.'],
 [/^Účet je vytvorený\. Na (\S+) sme ti poslali odkaz na potvrdenie — klikni naň a potom sa prihlás\. Nevidíš ho\? Pozri aj Spam alebo Promo akcie\.$/,'Акаунт створено. На $1 ми надіслали посилання для підтвердження — перейдіть за ним, а потім увійдіть. Не бачите листа? Перевірте «Спам» або «Промоакції».'],
 [/^Poslali sme nový odkaz na (\S+)\. Ak ho nevidíš do pár minút, pozri priečinok Spam alebo Promo akcie\.$/,'Ми надіслали нове посилання на $1. Якщо не побачите його за кілька хвилин, перевірте «Спам» або «Промоакції».'],
 [/^Nemysleli ste (\S+)\?$/,'Можливо, ви мали на увазі $1?'],
 [/^Opraviť na (\S+)$/,'Виправити на $1'],
 [/^Doména (\S+) neexistuje — skontroluj, čo máš napísané za @\.$/,'Домену $1 не існує — перевірте, що написано після @.'],
 [/^Na doméne (\S+) nie je e-mailová schránka — skontroluj adresu\.$/,'На домені $1 немає поштової скриньки — перевірте адресу.'],
 [/^Registrácia zlyhala: (.*)$/,'Не вдалося зареєструватися: $1'],
 [/^Prihlásenie zlyhalo: (.*)$/,'Не вдалося відгукнутися: $1'],
 [/^Nepodarilo sa poslať: (.*)$/,'Не вдалося надіслати: $1'],
 [/^Nepodarilo sa uložiť: (.*)$/,'Не вдалося зберегти: $1'],
 [/^Neuložené: (.*)$/,'Не збережено: $1'],
 [/^Nepodarilo sa zmazať: (.*)$/,'Не вдалося видалити: $1'],
 [/^Nepodarilo sa zapnúť upozornenia: (.*)$/,'Не вдалося ввімкнути сповіщення: $1'],
 [/^Nepodarilo sa: (.*)$/,'Не вдалося: $1'],
 [/^Začni konverzáciu s (.+)$/,'Почніть розмову з $1'],
 [/^Píš si priamo s (.+)$/,'Пишіть напряму: $1'],
 [/^(.+) · profil aktualizovaný (.+)$/,(m,a,b)=>a+' · профіль оновлено '+trT(b)],
 [/^dnes (\d{1,2}:\d{2})$/,'сьогодні $1'],
 [/^pred (\d+) min$/,'$1 хв тому'],
 [/^pred (\d+) h$/,'$1 год тому'],
 [/^firma · (.+)$/,(m,c)=>'компанія · '+trT(c)],
 [/^včera (\d{1,2}:\d{2})$/,'вчора $1'],
 [/^pred (\d+) dňami$/,'$1 дн. тому'],
 [/^(\d+) dní$/,'$1 дн.'],
 [/^Brigáda — (.+)$/,'Підробіток — $1'],
 [/^Strážca (.+) zapnutý$/,'Фільтр «$1» увімкнено'],
 [/^Zmazať strážcu (.+)$/,'Видалити фільтр «$1»'],
];
/* mzdové jednotky v texte (napr. „1 450 € / mes“) */
const UK_JEDN=[[/€ \/ mes\b/g,'€ / міс'],[/€ \/ h\b/g,'€ / год'],[/€ \/ deň\b/g,'€ / день'],[/€ jednorazovo/g,'€ разово'],
  [/\+ provízia\b/g,'+ комісія'],[/\+ príplatky\b/g,'+ надбавки'],[/\+ prémie\b/g,'+ премії'],[/\bod (?=\d)/g,'від ']];
function trT(s){
  if(s==null)return s;
  const t=String(s),k=t.trim();
  if(!k)return t;
  if(Object.prototype.hasOwnProperty.call(UK,k))return t.replace(k,UK[k]);
  for(const [re,to] of UK_PAT){if(re.test(k))return t.replace(k,k.replace(re,to));}
  if(/€/.test(k)){let x=k;UK_JEDN.forEach(([re,to])=>{x=x.replace(re,to);});if(x!==k)return t.replace(k,x);}
  return t;
}
const UA_KONTEXT=[['.jcard',{'Prihlásiť sa':'Відгукнутися'}],['.bnav',{'Správy':'Чат'}],['.uchip',{'pracovník':'кандидат'}]];
const UA_SKIP='#msgs,.jcard>p,.jcard>h3,.co,textarea,.kand-bio,[data-nt]';
function prelozUI(kor){
  document.documentElement.lang=uaOn()?'uk':'sk';
  if(!uaOn())return;
  const root=kor||document.getElementById('app');if(!root)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nody=[];let n;while((n=w.nextNode()))nody.push(n);
  nody.forEach(n=>{
    const p=n.parentElement;if(!p||p.closest(UA_SKIP))return;
    const v=n.nodeValue;let nv=null;
    for(const [sel,sl] of UA_KONTEXT){const k=v.trim();if(sl[k]&&p.closest(sel)){nv=v.replace(k,sl[k]);break;}}
    if(nv===null)nv=trT(v);
    if(nv!==v){
      if(p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',v.trim());
      n.nodeValue=nv;
    }
  });
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e=>{
    if(e.closest('#msgs'))return;
    ['placeholder','aria-label','title'].forEach(a=>{const v=e.getAttribute(a);if(v){const nv=trT(v);if(nv!==v)e.setAttribute(a,nv);}});
  });
}
function jazykPrepni(l){
  LANG=l==='uk'?'uk':'sk';
  try{localStorage.setItem('jobsy_lang',LANG);}catch(e){}
  document.documentElement.lang=uaOn()?'uk':'sk';
  render();
}
window.act.jazyk=jazykPrepni;
(function(){ /* alert/confirm v rozhraní uchádzača */
  const a0=window.alert.bind(window),c0=window.confirm.bind(window);
  window.alert=m=>a0(uaOn()?trT(String(m)):m);
  window.confirm=m=>c0(uaOn()?trT(String(m)):m);
})();
