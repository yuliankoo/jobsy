/* ================= UKRAJINČINA A ANGLIČTINA (pre uchádzača) =================
   Zapne sa cez app.html?lang=en / ?lang=uk (odkazy z anglických a ukrajinských stránok)
   alebo prepínačom SK / EN / UA. Prekladá sa len rozhranie pre neprihláseného a uchádzača —
   firma a admin ostávajú po slovensky. Údaje (ponuky, mená, správy) sa neprekladajú. */
const JAZYKY=['sk','en','uk'];
let LANG='sk';
try{
  const ql=new URLSearchParams(location.search).get('lang');
  if(JAZYKY.includes(ql)){localStorage.setItem('jobsy_lang',ql);}
  const ul=localStorage.getItem('jobsy_lang');LANG=JAZYKY.includes(ul)?ul:'sk';
}catch(e){}
const uaOn=()=>LANG!=='sk'&&(!me||me.role==='worker');   /* preklad je zapnutý (EN alebo UA) */
const domovUrl=()=>uaOn()?(LANG==='uk'?'index-ua.html':'index-en.html'):'index.html';
const UK={
 /* prihlásenie a registrácia */
 'Prihlásenie':'Вхід','Registrácia':'Реєстрація','Vitaj späť':'З поверненням','Prihlás sa a pozri, čo je nové.':'Увійдіть і подивіться, що нового.',
 'E-mail':'E-mail','ty@mail.sk':'name@email.com','Heslo':'Пароль','Zabudnuté heslo?':'Забули пароль?','ukázať':'показати','skryť':'сховати','Prihlásiť sa':'Увійти',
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
const EN={
 'Prihlásenie':'Sign in','Registrácia':'Sign up','Vitaj späť':'Welcome back','Prihlás sa a pozri, čo je nové.':'Sign in and see what’s new.',
 'E-mail':'Email','ty@mail.sk':'you@email.com','Heslo':'Password','Zabudnuté heslo?':'Forgot password?','ukázať':'show','skryť':'hide','Prihlásiť sa':'Sign in',
 'Potrebuješ pomoc?':'Need help?','tvoje heslo':'your password','Zobraziť heslo':'Show password',
 'Vytvor si účet':'Create your account','Zadarmo, za minútu.':'Free, in a minute.','Hľadám prácu':'I’m looking for work',
 'úväzok, brigáda, stáž':'full-time, part-time, internship','Sme firma':'We’re a company','hľadáme ľudí':'we’re hiring',
 'Meno a priezvisko':'First and last name','Názov firmy':'Company name','Mesto':'City','Vytvoriť účet':'Create account',
 'Registráciou súhlasíš s':'By signing up you agree to the','podmienkami':'terms','a':'and','ochranou súkromia':'privacy policy',
 'Typ účtu':'Account type','aspoň 6 znakov':'at least 6 characters','Zabudnuté heslo':'Forgot password',
 'Pošleme ti odkaz, cez ktorý si nastavíš nové.':'We’ll send you a link to set a new one.','Poslať odkaz':'Send link',
 '← Späť na prihlásenie':'← Back to sign in','Nové heslo':'New password','Zvoľ si heslo, ktoré si zapamätáš.':'Choose a password you’ll remember.',
 'Zopakuj heslo':'Repeat password','Uložiť heslo':'Save password','ešte raz':'once more','Jana Nováková':'Jane Smith','Chvíľku…':'One moment…',
 'Napíš meno aj priezvisko — napríklad Jana Nováková.':'Enter your first and last name — for example Jane Smith.',
 'Použi prosím svoj skutočný e-mail a meno — na falošnú adresu ti nepríde potvrdenie a účet nebude fungovať.':'Please use your real email and name — a fake address won’t receive the confirmation and the account won’t work.',
 'Na túto adresu sa registrovať nedá. Použi svoju bežnú schránku (napr. Gmail, Azet, Outlook).':'You can’t sign up with this address. Use your everyday mailbox (e.g. Gmail, Outlook).',
 'Skontroluj e-mail — napríklad jana.novakova@gmail.com.':'Check the email — for example jane.smith@gmail.com.',
 'Najprv potvrď e-mail — odkaz ti prišiel do schránky. Nevidíš ho? Pozri aj Spam alebo Promo akcie.':'Confirm your email first — the link is in your inbox. Can’t see it? Check Spam or Promotions too.',
 'Poslať potvrdenie znova':'Resend confirmation','Vyplň e-mail aj heslo.':'Enter your email and password.',
 'Nepodarilo sa pripojiť. Skontroluj internet a skús to znova.':'Couldn’t connect. Check your internet and try again.',
 'Nesprávny e-mail alebo heslo.':'Wrong email or password.',
 'Tento účet je zablokovaný. Ak ide o omyl, napíš na info@jobsy.sk.':'This account is blocked. If that’s a mistake, write to info@jobsy.sk.',
 'Odkaz sme ti poslali len pred chvíľou — skús to o minútu.':'We sent you a link just now — try again in a minute.',
 'Zadaj e-mail, na ktorý máš účet.':'Enter the email your account uses.','Nepodarilo sa pripojiť.':'Couldn’t connect.',
 'Ak k tomuto e-mailu existuje účet, poslali sme naň odkaz na nové heslo.':'If an account exists for this email, we’ve sent it a link to set a new password.',
 'Heslo musí mať aspoň 6 znakov.':'The password needs at least 6 characters.','Heslá sa nezhodujú.':'The passwords don’t match.','Heslo je zmenené.':'Password changed.',
 'Doplň meno a priezvisko.':'Add your first and last name.','Tento e-mail už má účet — skús sa prihlásiť.':'This email already has an account — try signing in.',
 'Prehľad':'Overview','Ponuky':'Jobs','Prihlášky':'Applications','Správy':'Messages','Profil':'Profile','pracovník':'job seeker',
 'odhlásiť':'sign out','Odhlásiť sa':'Sign out','Sekcie':'Sections','Prepnúť svetlý a tmavý režim':'Switch light and dark mode',
 'Tu je tvoj prehľad.':'Here’s your overview.','Moje prihlášky':'My applications','Prijaté':'Accepted','Odporúčané pre teba':'Recommended for you',
 'Podľa mesta a kategórií, kde si ešte nebol/a.':'Based on your city and categories you haven’t applied to yet.','Nech ťa firmy nájdu samy':'Let companies find you',
 'Doplň krátky profil a zapni „Firmy ma môžu osloviť“. Firmy ti napíšu cez Správy — e-mail ani telefón neuvidia.':'Fill in a short profile and turn on “Companies can contact me”. Companies will message you in Messages — they never see your email or phone.',
 'Doplniť profil':'Complete profile','Zatiaľ žiadne ponuky.':'No jobs yet.','Zatiaľ žiadne prihlášky.':'No applications yet.','Nič nesedí filtrom.':'Nothing matches the filter.',
 'Všetko':'All','Kategória: všetky':'Category: all','Mesto: všetky':'City: all','Kategória':'Category','Hľadať…':'Search…',
 'čaká sa':'waiting','prijatá':'accepted','zamietnutá':'declined','pozastavená':'paused','podľa platových tabuliek':'per public pay scale',
 'Každá firma ti odpovie do 7 dní. Ak sa neozve, prihlášku uzavrieme ako „bez odpovede“.':'Every company replies within 7 days. If it doesn’t, we close the application as “no reply”.',
 'Ponuka':'Job','Firma':'Company','Podaná':'Sent','Stav':'Status','Chat':'Chat','Nahlásiť':'Report',
 'Nahlásiť problém s firmou na info@jobsy.sk':'Report a problem with a company to info@jobsy.sk','čaká':'waiting','bez odpovede':'no reply',
 'Strážca ponúk':'Job alerts','Raz denne ti pošleme e-mail na':'Once a day we’ll email',
 ', keď pribudne ponuka podľa tvojho filtra. Nič nové = žiadny e-mail.':' when a job matching your filter appears. Nothing new = no email.',
 '+ Pridať ďalšieho':'+ Add another','+ Zapnúť strážcu podľa filtra':'+ Create an alert for this filter','Vypnúť':'Turn off','Zapnúť':'Turn on',
 'Máš 5 strážcov — viac sa nedá. Niektorého zmaž, ak chceš nový.':'You have 5 alerts — that’s the limit. Delete one if you want a new one.',
 'Každá kategória':'Any category','Každé mesto':'Any city','Len toto mesto':'This city only','+ okolie do 30 km':'+ within 30 km',
 '+ okolie do 50 km':'+ within 50 km','+ okolie do 100 km':'+ within 100 km','Každý úväzok':'Any job type','Uložiť strážcu':'Save alert',
 'Ukladám…':'Saving…','Zrušiť':'Cancel','Okolie':'Distance','Úväzok':'Job type','Slovo v ponuke, napr. VZV (nepovinné)':'Keyword, e.g. forklift (optional)',
 'Slovo v ponuke':'Keyword','Všetky nové ponuky':'All new jobs','Takého strážcu už máš.':'You already have this alert.',
 'Najviac 5 strážcov ponúk.':'At most 5 job alerts.','Strážca je zapnutý — prvý e-mail príde, keď pribudne nová ponuka':'Alert is on — the first email comes when a new job appears',
 'Strážca je zmazaný':'Alert deleted',
 'Správy chodia naživo — druhá strana ich vidí okamžite.':'Messages are live — the other side sees them instantly.',
 'Zatiaľ žiadne kontakty.':'No contacts yet.','Vzniknú prihlásením na ponuku.':'They appear when you apply for a job.',
 'Vyber kontakt vľavo.':'Pick a contact on the left.','Poslať':'Send','Napíš správu…':'Write a message…','firma':'company',
 'Upozornenia do telefónu':'Phone notifications','Zapnúť upozornenia':'Turn on notifications','Zapínam…':'Turning on…',
 'Keď ti firma odpíše alebo rozhodne o prihláške, telefón ti hneď pípne — aj keď Jobsy nemáš otvorené.':'When a company replies or decides on your application, your phone lets you know right away — even when Jobsy isn’t open.',
 'Na iPhone pridaj Jobsy na plochu (v Safari: Zdieľať → Pridať na plochu), otvor ho z plochy a tu zapni upozornenia.':'On iPhone, add Jobsy to your Home Screen (in Safari: Share → Add to Home Screen), open it from there and turn on notifications here.',
 'Upozornenia máš pre jobsy.sk v prehliadači zablokované. Povoľ ich v nastaveniach stránky (ikona zámku pri adrese) a obnov stránku.':'Notifications for jobsy.sk are blocked in your browser. Allow them in the site settings (lock icon next to the address) and reload the page.',
 '🔔 Upozornenia na nové správy sú zapnuté na tomto zariadení.':'🔔 Notifications for new messages are on for this device.',
 'Bez povolenia upozornenia nepôjdu.':'Notifications won’t work without permission.','Upozornenia sú zapnuté':'Notifications are on','Upozornenia sú vypnuté':'Notifications are off',
 'Môj profil':'My profile','Načítavam…':'Loading…',
 'Vyplň pár riadkov a zapni „Firmy ma môžu osloviť“ — firmy, ktoré hľadajú ľudí ako ty, ti napíšu samy.':'Fill in a few lines and turn on “Companies can contact me” — companies looking for people like you will message you.',
 'Firmy ma môžu osloviť':'Companies can contact me',
 'Firmy uvidia tvoje meno, mesto a údaje nižšie — nikdy nie e-mail ani telefón. Napíšu ti cez Správy. Kedykoľvek to vypneš.':'Companies see your name, city and the details below — never your email or phone. They message you in Messages. Turn it off any time.',
 'Vyber mesto':'Choose a city','O mne':'About me','Akú prácu hľadám':'What work I’m looking for','(najviac 6)':'(up to 6)','Zručnosti':'Skills',
 'Jazyky':'Languages','Vodičský preukaz':'Driving licence','Kedy môžem pracovať':'When I can work','Uložiť profil':'Save profile',
 'Takto ťa vidia firmy':'How companies see you','Vodičák':'Driving licence','Kedy môže':'Available',
 'Kto si, čo vieš a akú prácu hľadáš — 2 až 3 vety.':'Who you are, what you can do and what work you want — 2 or 3 sentences.',
 'napr. Excel, VZV, barista, kasa':'e.g. Excel, forklift, barista, till','napr. slovenčina, angličtina B2':'e.g. English, Slovak A2',
 'napr. B, C+E (nepovinné)':'e.g. B, C+E (optional)','napr. od januára, víkendy, plný úväzok':'e.g. from January, weekends, full-time',
 'Napíš meno aj priezvisko.':'Enter your first and last name.','Vyber najviac 6 druhov práce.':'Pick up to 6 kinds of work.','Vyber mesto.':'Choose a city.',
 'Aby ťa firmy našli, napíš pár slov o sebe alebo vyber, akú prácu hľadáš.':'So companies can find you, write a few words about yourself or pick the work you want.',
 'Profil je uložený — firmy ťa môžu osloviť':'Profile saved — companies can contact you','Profil je uložený':'Profile saved',
 'Iné mesto':'Other city','Remote':'Remote','B. Bystrica':'Banská Bystrica',
 'Administratíva':'Administration','Gastro':'Hospitality','IT':'IT','Predaj':'Sales','Sklad':'Warehouse','Eventy':'Events','Doprava a logistika':'Transport and logistics',
 'Marketing':'Marketing','Stavebníctvo':'Construction','Výroba':'Manufacturing','Zdravotníctvo':'Healthcare','Zákaznícka podpora':'Customer support','Iné':'Other',
 'Financie a účtovníctvo':'Finance and accounting','Remeslá a služby':'Trades and services','Vzdelávanie':'Education','Upratovanie':'Cleaning',
 'Brigády pre študentov':'Student jobs','Cestovný ruch':'Tourism',
 'plný úväzok':'full-time','skrátený úväzok':'part-time hours','brigáda':'part-time job','stáž':'internship','sezónna práca':'seasonal work','na živnosť':'self-employed (živnosť)',
 'dnes':'today','včera':'yesterday','práve teraz':'just now','prijatý':'accepted','zamietnutý':'declined','uchádzač':'job seeker'
};
const EN_PAT=[
 [/^Ahoj, (.+?) 👋$/,'Hi, $1 👋'],
 [/^(\d+) aktívnych ponúk\.$/,(m,n)=>n+(n==='1'?' open job.':' open jobs.')],
 [/^Účet je vytvorený\. Na (\S+) sme ti poslali odkaz na potvrdenie — klikni naň a potom sa prihlás\. Nevidíš ho\? Pozri aj Spam alebo Promo akcie\.$/,'Account created. We’ve sent a confirmation link to $1 — click it, then sign in. Can’t see it? Check Spam or Promotions too.'],
 [/^Poslali sme nový odkaz na (\S+)\. Ak ho nevidíš do pár minút, pozri priečinok Spam alebo Promo akcie\.$/,'We’ve sent a new link to $1. If it doesn’t arrive within a few minutes, check Spam or Promotions.'],
 [/^Nemysleli ste (\S+)\?$/,'Did you mean $1?'],
 [/^Opraviť na (\S+)$/,'Change to $1'],
 [/^Doména (\S+) neexistuje — skontroluj, čo máš napísané za @\.$/,'The domain $1 doesn’t exist — check what you typed after the @.'],
 [/^Na doméne (\S+) nie je e-mailová schránka — skontroluj adresu\.$/,'There’s no mailbox on $1 — check the address.'],
 [/^Registrácia zlyhala: (.*)$/,'Sign-up failed: $1'],
 [/^Prihlásenie zlyhalo: (.*)$/,'Couldn’t apply: $1'],
 [/^Nepodarilo sa poslať: (.*)$/,'Couldn’t send: $1'],
 [/^Nepodarilo sa uložiť: (.*)$/,'Couldn’t save: $1'],
 [/^Neuložené: (.*)$/,'Not saved: $1'],
 [/^Nepodarilo sa zmazať: (.*)$/,'Couldn’t delete: $1'],
 [/^Nepodarilo sa zapnúť upozornenia: (.*)$/,'Couldn’t turn on notifications: $1'],
 [/^Nepodarilo sa: (.*)$/,'Failed: $1'],
 [/^Začni konverzáciu s (.+)$/,'Start a conversation with $1'],
 [/^Píš si priamo s (.+)$/,'Message $1 directly'],
 [/^(.+) · profil aktualizovaný (.+)$/,(m,a,b)=>a+' · profile updated '+trT(b)],
 [/^dnes (\d{1,2}:\d{2})$/,'today $1'],
 [/^pred (\d+) min$/,'$1 min ago'],
 [/^pred (\d+) h$/,'$1 h ago'],
 [/^firma · (.+)$/,(m,c)=>'company · '+trT(c)],
 [/^včera (\d{1,2}:\d{2})$/,'yesterday $1'],
 [/^pred (\d+) dňami$/,'$1 days ago'],
 [/^(\d+) dní$/,'$1 days'],
 [/^Brigáda — (.+)$/,'Part-time job — $1'],
 [/^Strážca (.+) zapnutý$/,'Alert “$1” on'],
 [/^Zmazať strážcu (.+)$/,'Delete alert “$1”'],
];
const EN_JEDN=[[/€ \/ mes\b/g,'€ / mo'],[/€ \/ deň\b/g,'€ / day'],[/€ jednorazovo/g,'€ one-off'],
  [/\+ provízia\b/g,'+ commission'],[/\+ príplatky\b/g,'+ allowances'],[/\+ prémie\b/g,'+ bonuses'],[/\bod (?=\d)/g,'from ']];
const PREKLAD={
  uk:{d:UK,pat:UK_PAT,jedn:UK_JEDN,kontext:[['.jcard',{'Prihlásiť sa':'Відгукнутися'}],['.bnav',{'Správy':'Чат'}],['.uchip',{'pracovník':'кандидат'}]]},
  en:{d:EN,pat:EN_PAT,jedn:EN_JEDN,kontext:[['.jcard',{'Prihlásiť sa':'Apply'}],['.bnav',{'Správy':'Chat'}],['.uchip',{'pracovník':'candidate'}]]}
};
function trT(s){
  if(s==null)return s;
  const P=PREKLAD[LANG];if(!P)return s;
  const t=String(s),k=t.trim();
  if(!k)return t;
  if(Object.prototype.hasOwnProperty.call(P.d,k))return t.replace(k,P.d[k]);
  for(const [re,to] of P.pat){if(re.test(k))return t.replace(k,k.replace(re,to));}
  if(/€/.test(k)){let x=k;P.jedn.forEach(([re,to])=>{x=x.replace(re,to);});if(x!==k)return t.replace(k,x);}
  return t;
}
const UA_SKIP='#msgs,.jcard>p,.jcard>h3,.co,textarea,.kand-bio,[data-nt]';
function prelozUI(kor){
  document.documentElement.lang=uaOn()?LANG:'sk';
  if(!uaOn())return;
  const P=PREKLAD[LANG];
  const root=kor||document.getElementById('app');if(!root)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nody=[];let n;while((n=w.nextNode()))nody.push(n);
  nody.forEach(n=>{
    const p=n.parentElement;if(!p||p.closest(UA_SKIP))return;
    const v=n.nodeValue;let nv=null;
    for(const [sel,sl] of P.kontext){const k=v.trim();if(sl[k]&&p.closest(sel)){nv=v.replace(k,sl[k]);break;}}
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
  LANG=JAZYKY.includes(l)?l:'sk';
  try{localStorage.setItem('jobsy_lang',LANG);}catch(e){}
  document.documentElement.lang=uaOn()?LANG:'sk';
  render();
}
window.act.jazyk=jazykPrepni;
(function(){ /* alert/confirm v rozhraní uchádzača */
  const a0=window.alert.bind(window),c0=window.confirm.bind(window);
  window.alert=m=>a0(uaOn()?trT(String(m)):m);
  window.confirm=m=>c0(uaOn()?trT(String(m)):m);
})();
