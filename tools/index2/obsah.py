# -*- coding: utf-8 -*-
"""Nový obsah úvodnej stránky Jobsy (SK / EN / UA).
   T[id] = (slovensky, anglicky, ukrajinsky). Ukrajinčina sa na web dostane cez
   tools/ua/index_uk.py (preklad z anglickej stránky), preto musí byť každý text
   samostatný textový uzol v HTML."""

T = {
 # ---------- hero ----------
 'lede': ("Plné úväzky, brigády, stáže aj práca z domu po celom Slovensku. Pri každej ponuke vidíš mzdu a firma ti odpovie do 7 dní.",
          "Full-time jobs, part-time work, internships and remote roles across Slovakia. Every listing shows the pay, and companies reply within 7 days.",
          "Робота на повний день, підробіток, стажування та віддалена робота по всій Словаччині. У кожному оголошенні видно зарплату, а компанія відповість протягом 7 днів."),

 # ---------- čo robí Jobsy inak ----------
 'ik': ("Čo robí Jobsy inak", "What makes Jobsy different", "Чим відрізняється Jobsy"),
 'ih': ("Vieš, do čoho ideš. Ešte pred pohovorom.", "Know what you are getting into. Before the interview.", "Ви знаєте, на що йдете. Ще до співбесіди."),
 'il': ("Pri hľadaní práce najviac otrávi neistota a čakanie. Tak sme ich z Jobsy vyhodili.",
        "The worst part of job hunting is the guessing and the waiting. So we got rid of both.",
        "Найгірше в пошуку роботи — невизначеність і очікування. Тож ми прибрали і те, і інше."),
 'segA': ("Pre koho", "Who it is for", "Для кого"),
 'seg1': ("Hľadám prácu", "I am looking for work", "Шукаю роботу"),
 'seg2': ("Hľadám ľudí", "I am hiring", "Шукаю працівників"),

 # uchádzač
 'w1t': ("Mzda v porovnaní s oficiálnymi číslami", "Pay compared with official figures", "Зарплата в порівнянні з офіційними даними"),
 'w1p': ("Pri každej ponuke je suma, orientačný prepočet na čistú a porovnanie s minimálnou mzdou aj s priemerom podľa Štatistického úradu SR.",
         "Every listing shows the amount, an estimate of your take-home pay and how it compares with the minimum wage and the Statistical Office average.",
         "У кожному оголошенні — сума, орієнтовний розрахунок «на руки» і порівняння з мінімальною зарплатою та середньою за даними Статистичного управління СР."),
 'w1a': ("Príklad ponuky", "Example listing", "Приклад оголошення"),
 'w1v': ("1\u00a0400\u00a0€", "€1,400", "1\u00a0400\u00a0€"),
 'w1b': ("Minimálna mzda", "Minimum wage", "Мінімальна зарплата"),
 'w1bv': ("915\u00a0€", "€915", "915\u00a0€"),
 'w1c': ("Priemerná mzda v SR (2025)", "Average wage in Slovakia (2025)", "Середня зарплата в СР (2025)"),
 'w1cv': ("1\u00a0620\u00a0€", "€1,620", "1\u00a0620\u00a0€"),

 'w2t': ("Odpoveď do 7 dní", "A reply within 7 days", "Відповідь протягом 7 днів"),
 'w2p': ("Firma má na odpoveď týždeň. Keď sa neozve, prihlášku uzavrieme a hneď vidíš, ako to dopadlo. Pri ponuke vidíš aj to, ako rýchlo firma zvyčajne odpovedá.",
         "Companies have a week to reply. If they do not, we close the application and you see the outcome straight away. Each listing also shows how fast the company usually replies.",
         "Компанія має тиждень на відповідь. Якщо вона мовчить, ми закриваємо відгук, і ви одразу бачите результат. В оголошенні видно й те, як швидко компанія зазвичай відповідає."),
 'w2a': ("Prihláška", "Applied", "Відгук"),
 'w2b': ("7. deň: odpoveď", "Day 7: reply", "7-й день: відповідь"),
 'fast': ("odpovedá do 1 dňa", "replies within a day", "відповідає протягом дня"),

 'w3t': ("Overené firmy", "Verified companies", "Перевірені компанії"),
 'w3p': ("Firmu skontrolujeme v registri právnických osôb a overíme, že ponuku pridala naozaj ona. Spoznáš ju podľa zelenej fajky.",
         "We check the company in the business register and confirm the listing really comes from them. Look for the green tick.",
         "Ми перевіряємо компанію в реєстрі юридичних осіб і підтверджуємо, що оголошення справді додала вона. Шукайте зелену галочку."),
 'w3a': ("IČO overené v registri", "Company ID checked in the register", "IČO перевірено в реєстрі"),

 'w4t': ("Hodnotia len tí, ktorých prijali", "Only people who were hired can rate", "Оцінюють лише ті, кого взяли на роботу"),
 'w4p': ("Žiadne vymyslené recenzie. Firmu môže ohodnotiť len človek, ktorého cez Jobsy naozaj prijala, a firma mu môže verejne odpovedať.",
         "No made-up reviews. Only someone the company actually hired through Jobsy can rate it, and the company can reply publicly.",
         "Жодних вигаданих відгуків. Оцінити компанію може лише людина, яку вона справді найняла через Jobsy, а компанія може публічно відповісти."),
 'paid': ("Vyplatili načas", "Paid on time", "Заплатили вчасно"),
 'asad': ("Mzda ako v inzeráte", "Pay as advertised", "Зарплата як в оголошенні"),

 'w5t': ("Skúšobná zmena na jedno ťuknutie", "A trial shift in one tap", "Пробна зміна в один дотик"),
 'w5p': ("Firma vypíše termíny, ty si jeden zarezervuješ a prihláška je tým odoslaná. Prácu si najprv vyskúšaš, až potom sa rozhoduješ.",
         "The company posts time slots, you book one, and that sends your application too. Try the job first, then decide.",
         "Компанія публікує час, ви бронюєте один — і відгук уже надіслано. Спершу спробуйте роботу, а потім вирішуйте."),
 'fri': ("Piatok", "Friday", "П’ятниця"),
 'sat': ("Sobota", "Saturday", "Субота"),
 'book': ("Rezervovať", "Book", "Забронювати"),
 'booked': ("Rezervované", "Booked", "Заброньовано"),

 'w6t': ("Súrne na zajtra", "Urgent shifts for tomorrow", "Термінова робота на завтра"),
 'w6p': ("Zapni si súrne zmeny. Keď firma v tvojom okolí potrebuje ľudí na zajtra, príde ti upozornenie do mobilu aj e-mail.",
         "Turn on urgent shifts. When a company near you needs people for tomorrow, you get a phone notification and an email.",
         "Увімкніть термінові зміни. Коли компанії поруч потрібні люди на завтра, ви отримаєте сповіщення на телефон і e-mail."),
 'urgT': ("Súrne · zajtra od 7:00", "Urgent · tomorrow from 7:00", "Терміново · завтра з 7:00"),
 'urgS': ("Firma v okolí hľadá ľudí", "A company near you needs people", "Компанії поруч потрібні люди"),

 'w7t': ("Firmy ťa nájdu samy", "Let companies find you", "Нехай компанії знайдуть вас самі"),
 'w7p': ("Zapni „Firmy ma môžu osloviť“ a firmy ti napíšu cez Správy. Tvoj e-mail ani telefón neuvidia, kým im ho sám nedáš.",
         "Turn on “Companies can contact me” and companies will message you in the app. They will not see your email or phone number until you share it.",
         "Увімкніть «Компанії можуть мені писати», і компанії напишуть вам у Повідомленнях. Ваш e-mail і телефон вони не побачать, доки ви самі їх не дасте."),
 'w7a': ("Firmy ma môžu osloviť", "Companies can contact me", "Компанії можуть мені писати"),
 'w7b': ("E-mail a telefón zostávajú skryté", "Email and phone stay hidden", "E-mail і телефон залишаються прихованими"),

 'w8t': ("Anonymná prihláška", "Apply anonymously", "Анонімний відгук"),
 'w8p': ("Nechceš, aby sa o tvojom hľadaní hneď dozvedel každý? Firma uvidí profil bez mena. Meno sa jej ukáže, až keď klikne „Mám záujem“.",
         "Do not want everyone to know you are looking? The company sees your profile without your name. It appears only when they click “I am interested”.",
         "Не хочете, щоб усі одразу дізналися про ваш пошук? Компанія бачить профіль без імені. Ім’я з’явиться лише тоді, коли вона натисне «Мене цікавить»."),
 'w8a': ("Bratislava · barista, kasa", "Bratislava · barista, till", "Bratislava · бариста, каса"),

 'w9t': ("Peňaženka brigádnika", "Part-timer’s wallet", "Гаманець підробітника"),
 'w9p': ("Zapisuj si zárobky z brigád. Postrážime ti odvodovú úľavu aj hranicu, od ktorej treba podať daňové priznanie.",
         "Log what you earn from part-time jobs. We keep an eye on your contribution allowance and on the threshold for filing a tax return.",
         "Записуйте заробіток із підробітків. Ми стежимо за пільгою на внески і за межею, від якої треба подавати податкову декларацію."),
 'w9a': ("Zárobky tento rok", "Earned this year", "Заробіток цього року"),
 'w9b': ("hranica pre daňové priznanie", "tax return threshold", "межа для податкової декларації"),
 'w9c': ("Odvodová úľava je ustrážená", "Contribution allowance tracked", "Пільгу на внески враховано"),

 'mt': ("A ešte", "And also", "А ще"),
 'm1t': ("Strážca ponúk", "Job alerts", "Стежити за вакансіями"),
 'm1p': ("Nové ponuky podľa tvojich filtrov e-mailom, raz denne.", "New jobs that match your filters by email, once a day.", "Нові вакансії за вашими фільтрами на e-mail раз на день."),
 'm2t': ("Cesta do práce", "Your commute", "Дорога на роботу"),
 'm2p': ("Vzdialenosť od teba a trasa autom aj MHD.", "Distance from you and the route by car or public transport.", "Відстань від вас і маршрут автомобілем чи громадським транспортом."),
 'm3t': ("Tri jazyky", "Three languages", "Три мови"),
 'm3p': ("Po slovensky, anglicky aj po ukrajinsky.", "Slovak, English and Ukrainian.", "Словацькою, англійською та українською."),
 'm4t': ("Zadarmo a bez reklám", "Free and ad-free", "Безкоштовно і без реклами"),
 'm4p': ("Neplatíš nič a tvoje údaje nikomu nepredávame.", "You pay nothing and we never sell your data.", "Ви нічого не платите, а ваші дані ми нікому не продаємо."),

 # firma
 'c1t': ("Inzerát zadarmo, bez háčikov", "Free listings, no catch", "Безкоштовні вакансії без підступу"),
 'c1p': ("Ponuku zverejníte za pár minút. Žiadne kredity, balíčky ani viazanosť a lepšie miesto v zozname sa nedá kúpiť. Rovnaké podmienky pre všetkých.",
         "Publish a listing in minutes. No credits, packages or contracts, and nobody can pay to rank higher. The same rules for everyone.",
         "Опублікуйте вакансію за кілька хвилин. Жодних кредитів, пакетів чи зобов’язань, і вище місце в списку купити не можна. Однакові умови для всіх."),
 'c1a': ("za zverejnenie ponuky", "to publish a listing", "за публікацію вакансії"),
 'c1b': ("bez kreditov", "no credits", "без кредитів"),
 'c1c': ("bez balíčkov", "no packages", "без пакетів"),
 'c1d': ("bez viazanosti", "no contract", "без зобов’язань"),

 'c2t': ("Odznak overenej firmy", "Verified company badge", "Значок перевіреної компанії"),
 'c2p': ("Overíme vás v registri právnických osôb. Uchádzači pri vašej ponuke uvidia zelenú fajku a vedia, že ste skutočná firma.",
         "We verify you in the business register. Applicants see a green tick on your listing and know you are a real company.",
         "Ми перевіряємо вас у реєстрі юридичних осіб. Кандидати бачать зелену галочку біля вакансії і знають, що ви справжня компанія."),
 'c2a': ("Vaša firma s.r.o.", "Your company s.r.o.", "Ваша компанія s.r.o."),
 'vfirm': ("Overená firma", "Verified company", "Перевірена компанія"),

 'c3t': ("Kandidáti, ktorí chcú byť oslovení", "Candidates who want to hear from you", "Кандидати, які чекають на пропозицію"),
 'c3p': ("Hľadajte v profiloch ľudí, ktorí si zapli „Firmy ma môžu osloviť“, a napíšte im priamo cez Správy.",
         "Search the profiles of people who turned on “Companies can contact me” and message them directly in the app.",
         "Шукайте серед профілів людей, які увімкнули «Компанії можуть мені писати», і пишіть їм напряму в Повідомленнях."),
 'c3a': ("Trnava · sklad, VZV", "Trnava · warehouse, forklift", "Trnava · склад, навантажувач"),
 'msg': ("Napísať", "Message", "Написати"),

 'c4t': ("Súrna výzva na zajtra", "Urgent call for tomorrow", "Терміновий запит на завтра"),
 'c4p': ("Chýba vám človek na zajtrajšiu zmenu? Upozorníme ľudí v okolí, ktorí si zapli súrne zmeny, do mobilu aj e-mailom. Najviac 3 výzvy za deň.",
         "Short of someone for tomorrow’s shift? We alert people nearby who turned on urgent shifts, by phone notification and email. Up to 3 calls a day.",
         "Бракує людини на завтрашню зміну? Ми сповістимо людей поруч, які увімкнули термінові зміни, — на телефон і e-mail. До 3 запитів на день."),
 'c4a': ("Upozornenie ide ľuďom v okolí", "The alert goes to people nearby", "Сповіщення отримають люди поруч"),

 'c5t': ("Skúšobné zmeny s rezerváciou", "Trial shifts with booking", "Пробні зміни з бронюванням"),
 'c5p': ("Vypíšte termín a počet miest. Uchádzač si ho zarezervuje jedným ťuknutím, tým sa zároveň prihlási a vy dostanete správu.",
         "Set a time and the number of places. Applicants book with one tap, which also sends their application, and you get a message.",
         "Вкажіть час і кількість місць. Кандидат бронює одним дотиком, так він одразу надсилає відгук, а ви отримуєте повідомлення."),
 'pl2': ("2 voľné", "2 left", "2 вільні"),
 'full': ("Obsadené", "Full", "Зайнято"),

 'c6t': ("Uchádzač ako na dlani", "Every applicant at a glance", "Кандидат як на долоні"),
 'c6p': ("Pri každej prihláške vidíte profil, dostupnosť a ako ďaleko uchádzač býva. Prijať, zamietnuť alebo napísať jedným klikom.",
         "Each application shows the profile, availability and how far away the applicant lives. Accept, decline or message in one click.",
         "У кожному відгуку видно профіль, доступність і те, як далеко живе кандидат. Прийняти, відхилити чи написати — одним кліком."),
 'c6a': ("Pezinok · 21 km · môže hneď", "Pezinok · 21 km · can start now", "Pezinok · 21 км · може одразу"),
 'acc': ("Prijať", "Accept", "Прийняти"),
 'dec': ("Zamietnuť", "Decline", "Відхилити"),

 'c7t': ("Pripomienky a štítok rýchlej odpovede", "Reminders and a fast-reply badge", "Нагадування і позначка швидкої відповіді"),
 'c7p': ("Keď prihláška čaká tri dni, pripomenieme vám ju e-mailom. Firmy, ktoré odpovedajú rýchlo, majú pri ponuke štítok a uchádzači ho vidia.",
         "If an application has waited three days, we remind you by email. Companies that reply fast get a badge on their listing, and applicants see it.",
         "Якщо відгук чекає три дні, ми нагадаємо вам e-mail. Компанії, що відповідають швидко, мають позначку біля вакансії, і кандидати її бачать."),
 'c7a': ("Prihláška čaká na vašu odpoveď", "An application is waiting for your reply", "Відгук чекає на вашу відповідь"),

 'c8t': ("Hodnotenia, na ktoré môžete odpovedať", "Reviews you can reply to", "Відгуки, на які можна відповісти"),
 'c8p': ("Hodnotiť vás môžu len ľudia, ktorých ste naozaj prijali. Na každé hodnotenie môžete verejne odpovedať.",
         "Only people you actually hired can rate you, and you can reply publicly to every review.",
         "Оцінювати вас можуть лише люди, яких ви справді взяли на роботу. На кожен відгук можна публічно відповісти."),
 'c8a': ("Odpoveď firmy", "Company reply", "Відповідь компанії"),
 'c8b': ("Ďakujeme, radi vás uvidíme znova.", "Thank you, we would love to see you again.", "Дякуємо, будемо раді бачити вас знову."),

 'n1t': ("Vlastná stránka ponuky", "A page for every listing", "Окрема сторінка вакансії"),
 'n1p': ("Každú ponuku nájde aj Google a dá sa poslať odkazom.", "Google can find every listing and you can share it with a link.", "Кожну вакансію знайде Google, нею можна поділитися посиланням."),
 'n2t': ("Anonymní uchádzači", "Anonymous applicants", "Анонімні кандидати"),
 'n2p': ("Profil vidíte hneď, meno po kliknutí na „Mám záujem“.", "You see the profile at once and the name after clicking “I am interested”.", "Профіль ви бачите одразу, а ім’я — після натискання «Мене цікавить»."),
 'n3t': ("Správy v aplikácii", "In-app messages", "Повідомлення в застосунку"),
 'n3p': ("S uchádzačmi si píšete priamo na Jobsy.", "Chat with applicants right on Jobsy.", "Листуйтеся з кандидатами прямо на Jobsy."),
 'n4t': ("Bez reklám", "No ads", "Без реклами"),
 'n4p': ("Žiadne bannery a údaje nikomu nepredávame.", "No banners, and we never sell data.", "Жодних банерів, і ми нікому не продаємо дані."),

 # ---------- porovnanie ----------
 'vk': ("Porovnanie", "Side by side", "Порівняння"),
 'vh': ("Hľadanie práce, aké by malo byť.", "Job hunting the way it should be.", "Пошук роботи, яким він має бути."),
 'vA': ("Inde to často býva takto", "Elsewhere it is often like this", "Деінде часто буває так"),
 'vB': ("Na Jobsy", "On Jobsy", "На Jobsy"),
 'r1k': ("Mzda", "Pay", "Зарплата"),
 'r1a': ("„Mzda dohodou“ a koľko, sa dozvieš až na pohovore.", "“Salary negotiable”, and you find out at the interview.", "«Зарплата за домовленістю», а скільки — дізнаєтеся на співбесіді."),
 'r1b': ("Suma pri každej ponuke, prepočet na čistú a porovnanie s priemerom.", "The amount on every listing, a take-home estimate and a comparison with the average.", "Сума в кожному оголошенні, розрахунок «на руки» і порівняння із середньою."),
 'r2k': ("Odpoveď", "Reply", "Відповідь"),
 'r2a': ("„Ozveme sa“ a potom ticho.", "“We will be in touch”, then silence.", "«Ми з вами зв’яжемося», а потім тиша."),
 'r2b': ("Do 7 dní. Inak prihlášku uzavrieme a vieš, na čom si.", "Within 7 days. Otherwise we close the application and you know where you stand.", "Протягом 7 днів. Інакше ми закриваємо відгук, і ви знаєте, як справи."),
 'r3k': ("Hodnotenia", "Reviews", "Відгуки"),
 'r3a': ("Napísať ich môže hocikto, aj ten, kto tam nikdy nerobil.", "Anyone can write them, even people who never worked there.", "Їх може написати будь-хто, навіть той, хто там ніколи не працював."),
 'r3b': ("Len ľudia, ktorých firma cez Jobsy naozaj prijala.", "Only people the company actually hired through Jobsy.", "Лише люди, яких компанія справді взяла через Jobsy."),
 'r4k': ("Firma", "Company", "Компанія"),
 'r4a': ("Nevieš, kto je za inzerátom.", "You do not know who is behind the listing.", "Ви не знаєте, хто стоїть за оголошенням."),
 'r4b': ("Overená v registri právnických osôb, so zelenou fajkou.", "Verified in the business register, with a green tick.", "Перевірена в реєстрі юридичних осіб, із зеленою галочкою."),
 'r5k': ("Prvý krok", "First step", "Перший крок"),
 'r5a': ("Životopis, motivačný list a niekoľko kôl pohovorov.", "A CV, a cover letter and several rounds of interviews.", "Резюме, мотиваційний лист і кілька раундів співбесід."),
 'r5b': ("Profil za tri minúty a skúšobná zmena na jedno ťuknutie.", "A three-minute profile and a trial shift in one tap.", "Профіль за три хвилини і пробна зміна в один дотик."),
 'r6k': ("Cena", "Price", "Ціна"),
 'r6a': ("Platené topovanie, kredity a reklamy.", "Paid boosts, credits and ads.", "Платне підняття, кредити і реклама."),
 'r6b': ("Zadarmo pre ľudí aj firmy. Bez reklám.", "Free for people and companies. No ads.", "Безкоштовно для людей і компаній. Без реклами."),

 # ---------- ako to funguje ----------
 'ak': ("Ako to funguje", "How it works", "Як це працює"),
 'ah': ("Od profilu k prvej zmene.", "From profile to first shift.", "Від профілю до першої зміни."),
 's1t': ("Profil za tri minúty", "A profile in three minutes", "Профіль за три хвилини"),
 's1p': ("Bez životopisu a motivačných listov. Stačí mesto, čo hľadáš a kedy môžeš.", "No CV or cover letters. Just your city, what you are after and when you are free.", "Без резюме і мотиваційних листів. Достатньо міста, того, що шукаєте, і коли можете."),
 's2t': ("Prihlásenie na klik", "Apply in one click", "Відгук в один клік"),
 's2p': ("Jedno tlačidlo alebo rovno rezervácia skúšobnej zmeny. Firma hneď vidí tvoj profil aj dostupnosť.", "One button, or book a trial shift straight away. The company sees your profile and availability at once.", "Одна кнопка або одразу бронювання пробної зміни. Компанія відразу бачить ваш профіль і доступність."),
 's3p': ("Stav prihlášky sleduješ v aplikácii a s firmou si píšeš v Správach.", "Track your application in the app and chat with the company in Messages.", "Стан відгуку ви бачите в застосунку, а з компанією листуєтеся в Повідомленнях."),
 's4t': ("Nastúpiš", "You start", "Ви виходите на роботу"),
 's4p': ("Zmluvu podpisuješ priamo s firmou. Po nástupe ju môžeš ohodnotiť a pomôcť tým ďalším.", "You sign the contract directly with the company. Afterwards you can rate it and help others.", "Договір ви підписуєте безпосередньо з компанією. Після початку роботи можете її оцінити й допомогти іншим."),

 # ---------- pre firmy ----------
 'hp': ("Plný úväzok aj brigáda. Inzerát zverejníte za pár minút a je zadarmo. Uchádzačov vidíte s profilom, dostupnosťou aj vzdialenosťou, a keď vám niekto chýba na zajtra, pošlete súrnu výzvu ľuďom v okolí.",
        "Full-time or part-time. Publish a listing in minutes, for free. See applicants with their profile, availability and distance, and if you are short of someone for tomorrow, send an urgent call to people nearby.",
        "Повний день чи підробіток. Вакансію можна опублікувати за кілька хвилин, безкоштовно. Ви бачите кандидатів із профілем, доступністю та відстанню, а якщо завтра бракує людини — надсилаєте терміновий запит людям поруч."),
 'hl': ("Čo všetko dostanete →", "See everything you get →", "Що ви отримуєте →"),

 # ---------- FAQ ----------
 'q3a': ("Najneskôr do 7 dní. Ak sa firma neozve, prihlášku uzavrieme ako „bez odpovede“ a v prehľade hneď vidíš, ako to dopadlo. Pri ponuke vidíš aj to, ako rýchlo firma zvyčajne odpovedá.",
         "Within 7 days at the latest. If the company does not reply, we close the application as “no reply” and you see the outcome straight away. Each listing also shows how fast the company usually replies.",
         "Не пізніше ніж за 7 днів. Якщо компанія не відповість, ми закриємо відгук як «без відповіді», і ви одразу побачите результат. В оголошенні також видно, як швидко компанія зазвичай відповідає."),
 'q4q': ("Ako funguje skúšobná zmena?", "How does a trial shift work?", "Як працює пробна зміна?"),
 'q4a': ("Ak ju firma ponúka, pri ponuke uvidíš voľné termíny. Jeden si zarezervuješ ťuknutím, tým sa zároveň prihlásiš a firma dostane správu. Ak termín zruší, dáme ti vedieť.",
         "If the company offers one, you will see free slots on the listing. Book one with a tap. That also sends your application and the company gets a message. If they cancel the slot, we will let you know.",
         "Якщо компанія її пропонує, в оголошенні ви побачите вільний час. Бронюєте одним дотиком, так ви водночас надсилаєте відгук, а компанія отримує повідомлення. Якщо вона скасує час, ми вам повідомимо."),
 'q5q': ("Čo znamená „Overená firma“?", "What does “Verified company” mean?", "Що означає «Перевірена компанія»?"),
 'q5a': ("Firmu sme skontrolovali v registri právnických osôb a overili, že ponuku pridala naozaj ona. Pri neoverenej firme nikdy neplať za prácu ani školenie a neposielaj doklady či číslo účtu skôr, než podpíšeš zmluvu.",
         "We checked the company in the business register and confirmed the listing really comes from them. With an unverified company, never pay for a job or training, and do not send documents or bank details before you sign a contract.",
         "Ми перевірили компанію в реєстрі юридичних осіб і підтвердили, що оголошення справді додала вона. Якщо компанія не перевірена, ніколи не платіть за роботу чи навчання і не надсилайте документи чи номер рахунку до підписання договору."),
 'q6q': ("Môžem sa prihlásiť anonymne?", "Can I apply anonymously?", "Чи можна відгукнутися анонімно?"),
 'q6a': ("Áno. V profile si zapni Anonymné prihlášky. Firma uvidí tvoj profil bez mena a meno sa jej ukáže, až keď klikne „Mám záujem“, alebo keď jej napíšeš či si rezervuješ skúšobnú zmenu.",
         "Yes. Turn on Anonymous applications in your profile. The company sees your profile without your name, which appears only when they click “I am interested”, or when you message them or book a trial shift.",
         "Так. Увімкніть у профілі «Анонімні відгуки». Компанія бачить ваш профіль без імені, а ім’я з’явиться, лише коли вона натисне «Мене цікавить», або коли ви їй напишете чи забронюєте пробну зміну."),
 'q7q': ("Na čo je Peňaženka brigádnika?", "What is the part-timer’s wallet for?", "Для чого «Гаманець підробітника»?"),
 'q7a': ("Zapisuješ si do nej zárobky z brigád. Ukáže ti, koľko si tento rok zarobil(a), postráži odvodovú úľavu a upozorní ťa, keď prekročíš hranicu pre daňové priznanie.",
         "You log your part-time earnings in it. It shows what you have earned this year, keeps track of your contribution allowance and warns you when you pass the tax return threshold.",
         "Ви записуєте в нього заробіток із підробітків. Він показує, скільки ви заробили цього року, стежить за пільгою на внески і попереджає, коли ви перевищите межу для податкової декларації."),

 # ---------- pätička ----------
 'fAko': ("Ako to funguje", "How it works", "Як це працює"),
 'fFirmy': ("Čo dostanú firmy", "What companies get", "Що отримують компанії"),
}

L = {'sk': 0, 'en': 1, 'uk': 2}

def t(k, lang):
    return T[k][L[lang]]

# ---------------- ikony ----------------
IC = {
 'zvon': '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
 'pin': '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/>',
 'glob': '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17"/>',
 'stit': '<path d="M12 3l7 3v5.5c0 4.4-3 7.8-7 9.5-4-1.7-7-5.1-7-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
 'link': '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 'oko': '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 6c5 0 8.5 6 8.5 6a15 15 0 0 1-2.6 3.3M6.6 7.6C4.6 9.1 3.5 12 3.5 12S7 18 12 18a8.6 8.6 0 0 0 3.4-.7"/>',
 'chat': '<path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z"/>',
 'ban': '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
}
def ic(k):
    return f'<i class="ic" aria-hidden="true"><svg viewBox="0 0 24 24">{IC[k]}</svg></i>'

FAJKA = '<span class="vb"><svg viewBox="0 0 24 24"><path d="M6 12.5l3.8 3.8L18 8"/></svg></span>'
BLESK = '<span class="bo"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></span>'
HVIEZDA = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>'
ZAMOK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
OK_I = '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l3.8 3.8L18 8"/></svg></i>'
X_I = '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></i>'

def tile(cls, d, glow, mini, nadpis, text):
    return f'''      <article class="tile spot rv{(' ' + cls) if cls else ''}"{(' data-d="%d"' % d) if d else ''} style="--glow:var(--{glow})">
        <div class="mini" aria-hidden="true">{mini}</div>
        <h3>{nadpis}</h3>
        <p>{text}</p>
      </article>'''

def more_tile(cls, d, nadpis, items, lang):
    li = ''.join(f'<li>{ic(k)}<div><b>{t(a, lang)}</b><span>{t(b, lang)}</span></div></li>' for k, a, b in items)
    return f'''      <article class="tile tmore spot rv {cls}"{(' data-d="%d"' % d) if d else ''} style="--glow:var(--orchid)">
        <h3>{nadpis}</h3>
        <ul class="more">{li}</ul>
      </article>'''

def sekcia_inak(lang):
    x = lambda k: t(k, lang)
    # --- uchádzač ---
    w = []
    w.append(tile('w2 k2', 0, 'sun', f'''
          <div class="mb ex"><span>{x('w1a')}</span><b>{x('w1v')}</b><i class="s" style="--w:86%"></i></div>
          <div class="mb"><span>{x('w1b')} <em data-minrok>2026</em></span><b data-minmzda>{x('w1bv')}</b><i class="m" data-minbar style="--w:56%"></i></div>
          <div class="mb"><span>{x('w1c')}</span><b>{x('w1cv')}</b><i style="--w:100%"></i></div>
        ''', x('w1t'), x('w1p')))
    w.append(tile('', 1, 'vio', f'''
          <div class="dd"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <div class="dl"><span>{x('w2a')}</span><span>{x('w2b')}</span></div>
          <span class="mchip">{x('fast')}</span>
        ''', x('w2t'), x('w2p')))
    w.append(tile('', 0, 'ok', f'''
          <div class="fr"><span class="av">FS</span><div><b>Firma s.r.o. {FAJKA}</b><small>{x('w3a')}</small></div></div>
        ''', x('w3t'), x('w3p')))
    w.append(tile('', 1, 'sun', f'''
          <div class="st">{HVIEZDA * 5}</div>
          <div class="chips"><span class="mchip">{x('paid')}</span><span class="mchip">{x('asad')}</span></div>
        ''', x('w4t'), x('w4p')))
    w.append(tile('', 2, 'indigo', f'''
          <div class="sl"><div><b>{x('fri')}</b><small>9:00 – 13:00</small></div><span class="pb">{x('book')}</span></div>
          <div class="sl on"><div><b>{x('sat')}</b><small>10:00 – 14:00</small></div><span class="pb">{x('booked')}</span></div>
        ''', x('w5t'), x('w5p')))
    w.append(tile('', 0, 'sun', f'''
          <div class="nt">{BLESK}<div><b>{x('urgT')}</b><small>{x('urgS')}</small></div></div>
        ''', x('w6t'), x('w6p')))
    w.append(tile('', 1, 'orchid', f'''
          <div class="tg"><b>{x('w7a')}</b><span class="sw"></span></div>
          <div class="lk">{ZAMOK}<span>{x('w7b')}</span></div>
        ''', x('w7t'), x('w7p')))
    w.append(tile('', 2, 'vio', f'''
          <div class="fr"><span class="av anv"><b class="a1">JN</b><b class="a2">?</b></span><div class="an"><span class="n1">Jana Nováková</span><span class="n2">Uchádzač #7F3A</span><small>{x('w8a')}</small></div></div>
        ''', x('w8t'), x('w8p')))
    w.append(tile('', 0, 'ok', f'''
          <div class="wl"><span>{x('w9a')}</span><span>{x('w9b')}</span></div>
          <div class="wb"><i></i></div>
          <span class="mchip">{x('w9c')}</span>
        ''', x('w9t'), x('w9p')))
    w.append(more_tile('w2 k2', 1, x('mt'), [('zvon', 'm1t', 'm1p'), ('pin', 'm2t', 'm2p'), ('glob', 'm3t', 'm3p'), ('stit', 'm4t', 'm4p')], lang))

    # --- firma ---
    c = []
    c.append(tile('w2', 0, 'sun', f'''
          <div class="zr">0&nbsp;€</div><small class="zs">{x('c1a')}</small>
          <div class="chips"><span class="mchip">{x('c1b')}</span><span class="mchip">{x('c1c')}</span><span class="mchip">{x('c1d')}</span></div>
        ''', x('c1t'), x('c1p')))
    c.append(tile('', 1, 'ok', f'''
          <div class="fr"><span class="av">VF</span><div><b>{x('c2a')} {FAJKA}</b><small>{x('vfirm')}</small></div></div>
        ''', x('c2t'), x('c2p')))
    c.append(tile('', 0, 'orchid', f'''
          <div class="sl cand"><div class="fr"><span class="av sm">MK</span><div><b>Martin K.</b><small>{x('c3a')}</small></div></div><span class="pb hot">{x('msg')}</span></div>
          <div class="tg sm"><b>{x('w7a')}</b><span class="sw"></span></div>
        ''', x('c3t'), x('c3p')))
    c.append(tile('', 1, 'sun', f'''
          <div class="nt">{BLESK}<div><b>{x('urgT')}</b><small>{x('c4a')}</small></div></div>
        ''', x('c4t'), x('c4p')))
    c.append(tile('', 2, 'indigo', f'''
          <div class="sl"><div><b>{x('fri')}</b><small>9:00 – 13:00</small></div><span class="pb">{x('pl2')}</span></div>
          <div class="sl on"><div><b>{x('sat')}</b><small>10:00 – 14:00</small></div><span class="pb">{x('full')}</span></div>
        ''', x('c5t'), x('c5p')))
    c.append(tile('', 0, 'vio', f'''
          <div class="fr"><span class="av sm">JN</span><div><b>Jana N.</b><small>{x('c6a')}</small></div></div>
          <div class="ac"><span class="pb hot">{x('acc')}</span><span class="pb">{x('dec')}</span><span class="pb">{x('msg')}</span></div>
        ''', x('c6t'), x('c6p')))
    c.append(tile('', 1, 'ok', f'''
          <div class="ml">{ZAMOK.replace('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>')}<span>{x('c7a')}</span></div>
          <span class="mchip">{x('fast')}</span>
        ''', x('c7t'), x('c7p')))
    c.append(tile('', 2, 'sun', f'''
          <div class="st sm">{HVIEZDA * 5}</div><span class="mchip">{x('paid')}</span>
          <div class="rp"><b>{x('c8a')}</b>{x('c8b')}</div>
        ''', x('c8t'), x('c8p')))
    c.append(more_tile('w3', 0, x('mt'), [('link', 'n1t', 'n1p'), ('oko', 'n2t', 'n2p'), ('chat', 'n3t', 'n3p'), ('ban', 'n4t', 'n4p')], lang))

    return f'''  <!-- ============ ČO ROBÍ JOBSY INAK ============ -->
  <section class="band" id="preco">
    <div class="band-head">
      <div class="kicker rv">{x('ik')}</div>
      <h2 class="rv" data-d="1">{x('ih')}</h2>
      <p class="lede rv" data-d="2" style="margin-top:1rem">{x('il')}</p>
    </div>
    <div class="seg rv" data-d="2" role="group" aria-label="{x('segA')}">
      <button type="button" data-seg="ludia" aria-pressed="true" aria-controls="pre-ludi">{x('seg1')}</button>
      <button type="button" data-seg="firmy" aria-pressed="false" aria-controls="pre-firmy">{x('seg2')}</button>
    </div>
    <div class="bento" id="pre-ludi" data-panel="ludia">
{chr(10).join(w)}
    </div>
    <div class="bento" id="pre-firmy" data-panel="firmy" hidden>
{chr(10).join(c)}
    </div>
  </section>
'''

def sekcia_porovnanie(lang):
    x = lambda k: t(k, lang)
    riadky = []
    for i in range(1, 7):
        riadky.append(f'''      <div class="vs-r rv"{(' data-d="%d"' % (i % 3)) if i % 3 else ''}>
        <h3>{x('r%dk' % i)}</h3>
        <p class="bad">{X_I}<span><span class="lb">{x('vA')}</span>{x('r%da' % i)}</span></p>
        <p class="good">{OK_I}<span><span class="lb">{x('vB')}</span>{x('r%db' % i)}</span></p>
      </div>''')
    return f'''  <!-- ============ POROVNANIE ============ -->
  <section class="band" id="porovnanie">
    <div class="band-head">
      <div class="kicker rv">{x('vk')}</div>
      <h2 class="rv" data-d="1">{x('vh')}</h2>
    </div>
    <div class="vs">
      <div class="vs-h" aria-hidden="true"><span></span><span>{x('vA')}</span><span>{x('vB')}</span></div>
{chr(10).join(riadky)}
    </div>
  </section>
'''

def sekcia_ako(lang):
    x = lambda k: t(k, lang)
    kroky = [('s1t', 's1p', 'vio'), ('s2t', 's2p', 'indigo'), ('w2t', 's3p', 'orchid'), ('s4t', 's4p', 'sun')]
    out = []
    for i, (a, b, g) in enumerate(kroky):
        out.append(f'''      <article class="step spot rv"{(' data-d="%d"' % i) if i else ''} style="--glow:var(--{g})">
        <div class="n"><b>{i + 1}</b></div>
        <h3>{x(a)}</h3>
        <p>{x(b)}</p>
      </article>''')
    return f'''  <!-- ============ AKO TO FUNGUJE ============ -->
  <section class="band" id="ako">
    <div class="band-head">
      <div class="kicker rv">{x('ak')}</div>
      <h2 class="rv" data-d="1">{x('ah')}</h2>
    </div>
    <div class="steps">
{chr(10).join(out)}
    </div>
  </section>
'''

CSS = r'''
/* ===================== ČO ROBÍ JOBSY INAK ===================== */
.seg{display:inline-flex;gap:.25rem;padding:.3rem;border:1px solid var(--edge);border-radius:100px;
  background:var(--card);box-shadow:var(--shadow);margin:0 0 clamp(1.5rem,4vh,2.3rem)}
.seg button{font-family:var(--body);font-size:.88rem;font-weight:600;color:var(--mute);background:transparent;
  border:0;border-radius:100px;padding:.8rem 1.4rem;min-height:44px;cursor:pointer;
  transition:background .35s cubic-bezier(.22,1,.36,1),color .3s}
.seg button:hover{color:var(--ink)}
.seg button[aria-pressed="true"]{background:var(--sun);color:var(--onSun)}
.bento{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(.9rem,1.8vw,1.3rem)}
.bento[hidden]{display:none}
.tile{display:flex;flex-direction:column;gap:.5rem;padding:clamp(1.2rem,2.3vw,1.6rem);border-radius:24px;
  background:var(--card);border:1px solid var(--edge);
  transition:opacity .9s cubic-bezier(.19,1,.22,1),transform .6s cubic-bezier(.22,1,.36,1),box-shadow .45s}
.tile.in:hover{transform:translateY(-6px);box-shadow:var(--shadowBig)}
.tile.w2{grid-column:span 2}
.tile.w3{grid-column:1/-1}
.tile h3{font-size:1.06rem;margin-top:.3rem}
.tile p{color:var(--mute);font-size:.9rem;line-height:1.6}
.mini{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:center;gap:.6rem;
  min-height:136px;padding:1rem 1.05rem;border-radius:18px;background:var(--soft);border:1px solid var(--edge);
  font-size:.8rem;line-height:1.4;overflow:hidden}
.mini small{color:var(--mute);font-size:.74rem}
.mchip{display:inline-flex;align-items:center;align-self:flex-start;gap:.35rem;border-radius:100px;padding:.3rem .7rem;
  font-weight:600;font-size:.72rem;white-space:nowrap;background:color-mix(in srgb,var(--ok) 16%,transparent);
  color:color-mix(in srgb,var(--ok) 72%,var(--ink))}
.chips{display:flex;flex-wrap:wrap;gap:.4rem}
/* pruhy mzdy */
.mb{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.28rem .8rem;align-items:baseline}
.mb span{color:var(--mute)}
.mb em{font-style:normal}
.mb b{font-family:var(--display);font-weight:700;letter-spacing:-.02em;font-size:.92rem;font-variant-numeric:tabular-nums}
.mb.ex span,.mb.ex b{color:var(--ink)}
.mb i{grid-column:1/-1;position:relative;height:8px;border-radius:8px;background:var(--edge);overflow:hidden}
.mb i::after{content:'';position:absolute;left:0;top:0;bottom:0;width:0;border-radius:8px;background:var(--vio);
  transition:width 1.3s cubic-bezier(.22,1,.36,1) .35s}
.mb i.s::after{background:var(--sun)}
.mb i.m::after{background:color-mix(in srgb,var(--mute) 70%,transparent)}
.tile.in .mb i::after{width:var(--w)}
/* 7 dní */
.dd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.35rem}
.dd i{height:10px;border-radius:10px;background:var(--edge);transition:background .35s}
.tile.in .dd i{background:var(--vio)}
.tile.in .dd i:last-child{background:var(--ok)}
.dd i:nth-child(1){transition-delay:.3s}.dd i:nth-child(2){transition-delay:.42s}.dd i:nth-child(3){transition-delay:.54s}
.dd i:nth-child(4){transition-delay:.66s}.dd i:nth-child(5){transition-delay:.78s}.dd i:nth-child(6){transition-delay:.9s}
.dd i:nth-child(7){transition-delay:1.05s}
.dl{display:flex;justify-content:space-between;gap:.6rem;color:var(--mute);font-family:var(--mono);font-size:9.5px;
  letter-spacing:.1em;text-transform:uppercase}
/* firma, uchádzač */
.fr{display:flex;align-items:center;gap:.8rem;min-width:0}
.fr .av{position:relative;width:46px;height:46px;border-radius:14px;display:grid;place-items:center;flex:0 0 auto;
  font-family:var(--display);font-weight:700;font-size:.85rem;background:var(--vio);color:#fff}
.fr .av.sm{width:38px;height:38px;border-radius:12px;font-size:.74rem;background:var(--indigo)}
.fr b{font-family:var(--display);font-weight:600;font-size:.9rem;display:flex;align-items:center;gap:.1rem}
.fr small{display:block}
/* hviezdy */
.st{display:flex;gap:.3rem;color:var(--sun)}
.st svg{width:24px;height:24px;fill:currentColor;transform:scale(0);transition:transform .55s cubic-bezier(.34,1.56,.64,1)}
.st.sm svg{width:18px;height:18px}
.tile.in .st svg{transform:none}
.st svg:nth-child(1){transition-delay:.3s}.st svg:nth-child(2){transition-delay:.4s}.st svg:nth-child(3){transition-delay:.5s}
.st svg:nth-child(4){transition-delay:.6s}.st svg:nth-child(5){transition-delay:.7s}
/* termíny */
.sl{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.55rem .7rem;border-radius:12px;
  background:var(--card);border:1px solid var(--edge);transition:border-color .4s .6s,box-shadow .4s .6s}
.sl b{font-family:var(--display);font-weight:600;font-size:.8rem}
.sl small{display:block;font-family:var(--mono);font-size:.68rem}
.pb{display:inline-flex;align-items:center;border-radius:100px;padding:.35rem .75rem;font-weight:600;font-size:.72rem;
  border:1px solid var(--edge);color:var(--mute);white-space:nowrap;flex:0 0 auto}
.pb.hot{background:var(--sun);border-color:var(--sun);color:var(--onSun)}
.tile.in .sl.on{border-color:var(--sun);box-shadow:0 0 0 3px color-mix(in srgb,var(--sun) 24%,transparent)}
.sl.on .pb{transition:background .4s .6s,color .4s .6s,border-color .4s .6s}
.tile.in .sl.on .pb{background:var(--sun);border-color:var(--sun);color:var(--onSun)}
.ac{display:flex;gap:.4rem;flex-wrap:wrap}
/* upozornenie */
.nt{display:flex;align-items:center;gap:.75rem;padding:.75rem .85rem;border-radius:16px;background:var(--card);
  border:1px solid var(--edge);box-shadow:var(--shadow);opacity:0;transform:translateY(-16px);
  transition:transform .7s cubic-bezier(.34,1.56,.64,1) .35s,opacity .4s .35s}
.tile.in .nt{opacity:1;transform:none}
.nt .bo{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;flex:0 0 auto;
  background:var(--sun);color:var(--onSun);box-shadow:0 0 26px color-mix(in srgb,var(--sun) 45%,transparent)}
.nt .bo svg{width:21px;height:21px;fill:currentColor}
.nt b{display:block;font-family:var(--display);font-weight:600;font-size:.82rem}
/* prepínač */
.tg{display:flex;align-items:center;justify-content:space-between;gap:.8rem;padding:.7rem .85rem;border-radius:14px;
  background:var(--card);border:1px solid var(--edge)}
.tg b{font-weight:600;font-size:.84rem}
.tg.sm{padding:.5rem .7rem}.tg.sm b{font-size:.74rem;color:var(--mute);font-weight:500}
.sw{position:relative;width:42px;height:24px;border-radius:24px;background:var(--edge);flex:0 0 auto;transition:background .4s .45s}
.sw::after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;
  box-shadow:0 1px 4px rgba(0,0,0,.25);transition:transform .4s cubic-bezier(.22,1,.36,1) .45s}
.tile.in .sw{background:var(--ok)}
.tile.in .sw::after{transform:translateX(18px)}
.lk,.ml{display:flex;align-items:center;gap:.5rem;color:var(--mute);font-size:.76rem}
.lk svg,.ml svg{width:15px;height:15px;flex:0 0 auto;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ml{padding:.65rem .8rem;border-radius:12px;background:var(--card);border:1px solid var(--edge);color:var(--ink)}
.ml svg{color:var(--vio)}
/* anonymne */
.an{position:relative;min-width:0;flex:1}
.an .n1,.an .n2{display:block;font-family:var(--display);font-weight:700;font-size:.92rem;letter-spacing:-.01em;white-space:nowrap;
  transition:opacity .6s .6s,filter .6s .6s}
.an .n2{position:absolute;left:0;top:0;opacity:0;filter:blur(8px);color:var(--ink)}
.tile.in .an .n1{opacity:0;filter:blur(8px)}
.tile.in .an .n2{opacity:1;filter:none}
.anv b{position:absolute;inset:0;display:grid;place-items:center;transition:opacity .6s .6s}
.anv .a2{opacity:0}
.tile.in .anv .a1{opacity:0}
.tile.in .anv .a2{opacity:1}
.tile.in .anv{background:color-mix(in srgb,var(--mute) 40%,var(--soft));transition:background .6s .6s}
/* peňaženka */
.wl{display:flex;justify-content:space-between;gap:.8rem;color:var(--mute);font-size:.74rem}
.wb{position:relative;height:12px;border-radius:12px;background:var(--edge);overflow:hidden}
.wb i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:12px;background:linear-gradient(90deg,var(--ok),var(--sun));
  transition:width 1.4s cubic-bezier(.22,1,.36,1) .35s}
.tile.in .wb i{width:64%}
/* 0 € */
.zr{font-family:var(--display);font-weight:800;letter-spacing:-.05em;line-height:1;font-size:clamp(2.6rem,5vw,3.4rem)}
.zs{margin-top:-.25rem}
/* odpoveď firmy */
.rp{padding:.55rem .75rem;border-radius:12px;background:var(--card);border:1px solid var(--edge);font-size:.78rem}
.rp b{display:block;font-family:var(--mono);font-weight:500;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--mute);margin-bottom:.15rem}
/* a ešte */
.tmore h3{margin-top:0}
.more{list-style:none;display:grid;grid-template-columns:1fr;gap:1rem;margin-top:.45rem}
.tile.w3 .more{grid-template-columns:repeat(4,minmax(0,1fr))}
.tile.w2 .more{grid-template-columns:repeat(2,minmax(0,1fr));gap:1.1rem 1.4rem}
.sl.cand small{font-family:var(--body);font-size:.72rem}
.more li{display:flex;gap:.75rem;align-items:flex-start}
.more .ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;flex:0 0 auto;
  background:color-mix(in srgb,var(--vio) 15%,transparent);color:var(--vio)}
.more .ic svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.more b{display:block;font-family:var(--display);font-weight:600;font-size:.88rem;letter-spacing:-.01em;margin-bottom:.12rem}
.more span{display:block;color:var(--mute);font-size:.84rem;line-height:1.5}

/* ===================== POROVNANIE ===================== */
.vs{display:grid;gap:.7rem}
.vs-h,.vs-r{display:grid;grid-template-columns:minmax(0,.5fr) minmax(0,1fr) minmax(0,1.1fr);gap:clamp(.6rem,1.4vw,1rem)}
.vs-h span{font-family:var(--mono);font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--mute);padding:0 .3rem}
.vs-h span:last-child{color:var(--ink)}
.vs-r h3{font-size:1rem;align-self:center}
.vs-r p{display:flex;gap:.75rem;align-items:flex-start;padding:1rem 1.15rem;border-radius:18px;font-size:.92rem;line-height:1.55}
.vs-r .bad{color:var(--mute);background:var(--soft);border:1px solid var(--edge)}
.vs-r .good{background:var(--card);border:1px solid color-mix(in srgb,var(--vio) 45%,var(--edge));box-shadow:var(--shadow)}
.vs-r p>i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;margin-top:.05rem}
.vs-r .bad>i{background:var(--edge);color:var(--mute)}
.vs-r .good>i{background:var(--ok);color:#08150f}
.vs-r p>i svg{width:11px;height:11px;stroke:currentColor;stroke-width:3.2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.vs-r .lb{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.step .n b{font-family:var(--display);font-weight:800;font-size:1.05rem}
.hire .deck-more{margin-top:.35rem}

@media (max-width:1120px){
  .bento{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tile.w2{grid-column:auto}
  .tile.k2{grid-column:1/-1}
  .tile.k2 .more,.tile.w3 .more{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:760px){
  .vs{gap:1rem}
  .vs-h{display:none}
  .vs-r{grid-template-columns:1fr 1fr;gap:.5rem}
  .vs-r h3{grid-column:1/-1}
  .vs-r p{padding:.85rem .95rem;font-size:.86rem;gap:.6rem}
  .vs-r .lb{position:static;width:auto;height:auto;margin:0 0 .25rem;clip:auto;overflow:visible;white-space:normal;
    display:block;font-family:var(--mono);font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}
}
@media (max-width:620px){
  .seg{display:flex;width:100%}
  .seg button{flex:1;padding:.75rem .5rem;font-size:.82rem}
  .bento{grid-template-columns:1fr;gap:.75rem}
  .tile.w2,.tile.k2{grid-column:auto}
  .tile{border-radius:20px;padding:1.05rem 1.05rem 1.2rem}
  .tile h3{font-size:1rem}
  .tile p{font-size:.86rem}
  .mini{min-height:0;padding:.9rem}
  .tile.k2 .more,.tile.w3 .more,.tile.w2 .more{grid-template-columns:1fr}
  .vs-r{grid-template-columns:1fr}
}
@media (prefers-reduced-motion:reduce){
  .mb i::after,.dd i,.st svg,.sl,.sl .pb,.nt,.sw,.sw::after,.an .n1,.an .n2,.anv b,.wb i{transition:none}
}
'''

JS = r'''<script>
/* ---------- Čo robí Jobsy inak: prepínač uchádzač / firma, minimálna mzda podľa dátumu ---------- */
(function(){
  var seg=document.querySelector('.seg[role="group"]');if(!seg)return;
  var tlac=[].slice.call(seg.querySelectorAll('button[data-seg]'));
  var plyn=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function prepni(k){
    tlac.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-seg')===k?'true':'false');});
    [].forEach.call(document.querySelectorAll('.bento[data-panel]'),function(p){
      var on=p.getAttribute('data-panel')===k;p.hidden=!on;
      if(on)[].forEach.call(p.querySelectorAll('.rv:not(.in)'),function(el,i){
        setTimeout(function(){el.classList.add('in');},plyn?60+i*55:0);});
    });
  }
  tlac.forEach(function(b){b.addEventListener('click',function(){prepni(b.getAttribute('data-seg'));});});
  function naFirmy(e){
    if(e)e.preventDefault();
    prepni('firmy');
    var c=document.getElementById('preco');
    if(c)c.scrollIntoView({behavior:plyn?'smooth':'auto',block:'start'});
  }
  [].forEach.call(document.querySelectorAll('a[href="#pre-firmy"]'),function(a){a.addEventListener('click',naFirmy);});
  if(location.hash==='#pre-firmy')addEventListener('load',function(){setTimeout(naFirmy,300);});
  /* minimálna mzda: nariadenie vlády SR č. 245/2025 Z. z. (2026), oznámenie MPSVR SR č. 232/2026 Z. z. (2027) */
  if(Date.now()>=Date.UTC(2026,11,31,23)){
    [].forEach.call(document.querySelectorAll('[data-minmzda]'),function(el){el.textContent=el.textContent.replace('915','972');});
    [].forEach.call(document.querySelectorAll('[data-minrok]'),function(el){el.textContent='2027';});
    [].forEach.call(document.querySelectorAll('[data-minbar]'),function(el){el.style.setProperty('--w','60%');});
  }
})();
</script>
'''

# FAQ — nové a zmenené položky (text otázky v pôvodnej stránke → nová odpoveď)
FAQ_NOVE = ['q4', 'q5', 'q6', 'q7']

def faq_nove(lang):
    x = lambda k: t(k, lang)
    return ''.join(f'\n        <details><summary>{x(k + "q")}</summary><div class="a">{x(k + "a")}</div></details>' for k in FAQ_NOVE)

LD = {
 'sk': [("Kedy sa mi firma ozve?", "Najneskôr do 7 dní. Ak sa firma neozve, prihlášku uzavrieme ako „bez odpovede“."),
        ("Čo znamená „Overená firma“?", "Firmu sme skontrolovali v registri právnických osôb a overili, že ponuku pridala naozaj ona.")],
 'en': [("When will the company reply?", "Within 7 days at the latest. If the company does not reply, we close the application as “no reply”."),
        ("What does “Verified company” mean?", "We checked the company in the business register and confirmed the listing really comes from them.")],
 'uk': [("Коли відповість компанія?", "Не пізніше ніж за 7 днів. Якщо компанія не відповість, ми закриємо відгук як «без відповіді»."),
        ("Що означає «Перевірена компанія»?", "Ми перевірили компанію в реєстрі юридичних осіб і підтвердили, що оголошення справді додала вона.")],
}
def ld_json(q, a):
    import json
    return '{"@type":"Question","name":%s,"acceptedAnswer":{"@type":"Answer","text":%s}}' % (json.dumps(q, ensure_ascii=False), json.dumps(a, ensure_ascii=False))
