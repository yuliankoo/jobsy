# Jobsy.sk — nasadenie

## 1. Súbory

```
index.html            úvodná stránka (SK)
index-en.html         úvodná stránka (EN)
ponuky.html           zoznam ponúk (SK)
ponuky-en.html        zoznam ponúk (EN)
app.html              aplikácia a prihlásenie
podmienky.html        podmienky používania
sukromie.html         ochrana súkromia
og/                   obrázky pre náhľad odkazu
emaily/               Supabase šablóny e-mailov (nenahrávajú sa na web)
archiv/               pôvodný index — záloha, Google ho neindexuje
supabase-nastavenie.sql
CNAME  .nojekyll  robots.txt  sitemap.xml
```

## 2. Nasadenie (Vercel)

Web beží na **Verceli** (projekt `jobsy-web`), ktorý je napojený na repozitár
`yuliankoo/jobsy`. Čokoľvek nahráš do repozitára (vetva `main`), je do pár sekúnd na jobsy.sk.

- Doména `jobsy.sk` aj `www.jobsy.sk` smeruje na Vercel (DNS vo Websupporte netreba meniť).
- GitHub Pages je vypnutý — nie je potrebný.
- Súbory `NASADENIE.md`, `*.sql`, `emaily/` a `archiv/` sa na web nenasadia (`.vercelignore`).
- Ak by sa nová verzia na webe neobjavila: Vercel → jobsy-web → Settings → Git — musí byť
  napojený `yuliankoo/jobsy`.

## 3. Čísla v hero — spusti SQL (dôležité)

Pod nadpisom sú tri údaje: aktívne ponuky, uchádzači (`profiles.role = 'worker'`)
a firmy (`profiles.role = 'company'`). Rátajú sa naživo pri každom načítaní.

Neprihlásený návštevník ale do `profiles` pravdepodobne nevidí (RLS), takže bez
ďalšieho kroku by sa ukázal len počet ponúk.

**Riešenie:** otvor Supabase → SQL Editor a spusti `supabase-nastavenie.sql`.
Vytvorí funkciu `jobsy_stats()`, ktorá vráti iba tri čísla — žiadne mená ani
e-maily. Stránka ju zavolá ako prvú; ak neexistuje, skúsi priame dotazy; ak
ani tie neprejdú, údaj sa skryje. Vymyslené číslo sa nikdy nezobrazí.

## 4. Prihlásenie a admin

**Zabudnuté heslo** posiela e-mail cez Supabase a po kliknutí na odkaz sa
v `app.html` otvorí formulár na nové heslo. Aby to fungovalo:

- Supabase → Authentication → URL Configuration → **Redirect URLs** pridaj
  `https://jobsy.sk/app.html`
- šablóna *Reset password* z priečinka `emaily/` musí byť nahratá v Supabase

**Admin — okamžité aktualizácie.** Prehľad sa sám obnovuje každú minútu.
Ak chceš, aby sa zmeny ukazovali hneď (nová registrácia, prihláška…), zapni
vo Supabase → Database → Replication (Realtime) tabuľky `profiles`, `jobs`
a `applications`. Bez toho to funguje tiež, len s oneskorením do minúty.

## 5. Po nasadení

Pretlač cache náhľadu odkazu (obrázok sa zmenil, v URL je `?v=5`):
- Facebook / Messenger: https://developers.facebook.com/tools/debug/
- LinkedIn: https://www.linkedin.com/post-inspector/

V Google Search Console odošli znovu `sitemap.xml` — pribudli anglické stránky
s väzbami `hreflang`.

## 6. Ako funguje obsah

- **Ponuky** na úvodnej stránke aj v `ponuky.html` sa ťahajú z tabuľky `jobs`
  (`active = true`). Keď je ponuka jedna, balíček sa nepripína.
- **Pás pod hero** sa skladá z kategórií a miest reálnych ponúk. Keď ich je
  menej ako štyri, zobrazia sa len vlastnosti platformy.
- **Rotujúce slovo v nadpise** si samo prispôsobí veľkosť, aby sa nikdy neorezalo.

---

## 7. SEO a favicon (aktualizované)

### Prečo Google ukazoval glóbus namiesto loga
Favicon bol zapísaný ako `data:image/svg+xml`. Google **SVG ako favicon nepodporuje**
a data URI nevie stiahnuť, takže dosadil vlastný glóbus. Teraz sú v koreni skutočné
súbory, ktoré Google podporuje:

```
favicon.ico          16 / 32 / 48 / 64 / 96 / 256 px v jednom súbore
icon-96.png          pre prehliadače
icon-192.png         pre Android
icon-512.png         pre inštaláciu na plochu
apple-touch-icon.png 180 px pre iOS (bez priehľadnosti)
site.webmanifest
```

Na to, aby sa objavil vo výsledkoch:
1. Súbory musia byť **v koreni domény** (`https://jobsy.sk/favicon.ico`).
2. `robots.txt` púšťa `Googlebot-Image` k ikonám — už je nastavené.
3. Google číta favicon **len z domovskej stránky**, preto je `<link rel="icon">` v `index.html`.
4. Po nasadení daj v Search Console **Požiadať o indexovanie** na `https://jobsy.sk/`.
   Google favicon prekresľuje pri prehľadávaní domovskej stránky — trvá to niekoľko
   dní až týždňov.

### Titulky a popisy
Prepísané podľa toho, ako sa na Slovensku hľadá práca. Najsilnejšie výrazy sú
*práca*, *ponuky práce*, *voľné pracovné miesta*, *brigády*, *práca + mesto*,
*práca z domu*.

| Stránka | Titulok | Znakov |
|---|---|---|
| index.html | Ponuky práce a brigády \| Jobsy.sk | 33 |
| ponuky.html | Voľné pracovné miesta a brigády \| Jobsy.sk | 42 |
| index-en.html | Jobs and part-time work in Slovakia \| Jobsy.sk | 46 |
| ponuky-en.html | Job openings and part-time work \| Jobsy.sk | 42 |

Titulky sú krátke zámerne — Google ich do ~60 znakov nekráti a kratší titulok
s kľúčovým slovom hneď na začiatku má vyššiu mieru preklikov. Popisy sú do 110
znakov bez marketingových omáčok.

Kľúčové slová nie sú len v meta značkách, ale aj vo viditeľnom texte — `<h1>` na
stránke ponúk je teraz „Ponuky práce" a nadpis sekcie na úvodnej „Aktuálne ponuky
práce a brigád".

### Google Jobs (najväčšia príležitosť)
Do detailu ponuky sa teraz vkladá štruktúrovaný záznam `JobPosting` — to je formát,
z ktorého Google skladá modrý panel s ponukami práce nad výsledkami.

**Zatiaľ to však stačiť nebude.** Google vyžaduje, aby mala **každá ponuka vlastnú
URL** (napr. `/praca/skladnik-trnava-12`), ktorá sa dá samostatne prehľadať. Jobsy má
teraz všetky ponuky pod `ponuky.html#job-12` a `#fragment` Google berie ako tú istú
stránku.

Čo treba na spustenie v Google Jobs:
1. Presunúť web na Vercel (GitHub Pages to nevie) a vygenerovať stránku pre každú
   ponuku — `/praca/[slug]` s dátami zo Supabase.
2. Do sitemapy pridať URL všetkých aktívnych ponúk a pri vypnutí ponuky vrátiť 404
   alebo 410 — Google na to dosť tlačí.
3. Overiť cez Rich Results Test a v Search Console sledovať zostavu „Pracovné ponuky".

Až potom sa ponuky môžu zobrazovať priamo vo vyhľadávaní. Je to najväčší zdroj
návštevnosti, aký pracovný portál môže mať.

### Ďalší krok, ktorý sa oplatí
Stránky pre mestá — `/praca-bratislava`, `/praca-kosice`, `/brigady-zilina`.
Slováci hľadajú prácu takmer vždy s mestom a takéto stránky sa umiestňujú oveľa
lepšie než jedna spoločná stránka s filtrami.

---

## 8. Čo treba spustiť v Supabase (dôležité)

V súbore `supabase-nastavenie.sql` je osem častí. Spusti ho celý v SQL Editore (dá sa spustiť aj opakovane).
Prvých päť:

1. **funkcia `jobsy_stats()`** — čísla na úvodnej stránke,
2. **unikátny index na prihlášky** — jeden uchádzač sa na tú istú ponuku
   neprihlási dvakrát,
3. **predvolené hodnoty** `applications.status = 'wait'` a `jobs.active = true`,
4. **poistka na mzdu** — nová alebo zmenená mzda môže mať najviac 40 znakov,
5. **oprava kategórie** „Nəqliyyat və logistika“ → „Doprava a logistika“.

Bod 2 a 3 vyšli z testovania: aplikácia predtým ukladala novú ponuku bez `active`
a prihlášku bez `status`. Ak stĺpce nemajú v databáze predvolenú hodnotu, ponuka
sa nezobrazí nikomu a prihláška ostane bez stavu. V kóde je to už doplnené, SQL
je poistka pre riadky vytvorené inými cestami.

## 9. Mzda v ponukách (nové)

- Firma zadáva mzdu do polí **suma · do (nepovinné) · obdobie** (€ / mesiac, hodina,
  deň, jednorazovo) a krátky doplnok (napr. „provízia“). Pod poľami hneď vidí, ako sa
  mzda zobrazí na webe. Dlhý text sa už vložiť nedá.
- Staré ponuky s dlhým textom web zobrazí krátko — „8 Eur / Hodina + Provizia“ ako
  **8 € / h + provízia**, „Od 85 € za každý odpracovaný deň“ ako **od 85 € / deň**.
  Keď v texte suma nie je (odkaz na zákon), karta ukáže „podľa platových tabuliek“
  a celý pôvodný text je v detaile ponuky.
- Admin ich nájde v **Prehľad → Treba riešiť** alebo vo filtri **Ponuky → Uprav mzdu**
  a môže ich opraviť tlačidlom **Upraviť** (firma sa pri úprave neprepíše).
- Výbery kategórie, mesta a typu majú pevné hodnoty a `translate="no"` — automatický
  prekladač prehliadača už nemôže uložiť preloženú kategóriu.

## 10. Dashboard na mobile (nové)

Sekcie (Prehľad, Používatelia, Ponuky, Prihlášky, Správy) sú na mobile v **lište dole**
ako v appke — všetky naraz, s ikonkou, bez posúvania do strany. Hore ostáva logo,
prepínač motívu, meno s rolou a odhlásenie.

## 11. Garancia odpovede a čistá mzda (nové)

- **Garancia odpovede:** firma má na každú prihlášku 7 dní. Uchádzač vidí „odpoveď do 14. 12.“,
  firma vidí, koľko dní jej zostáva, a v prehľade upozornenie. Po 7 dňoch sa prihláška uzavrie
  ako „bez odpovede“ (funkcia `jobsy_auto_close` v databáze, spúšťa ju aplikácia). Firma môže
  uchádzača prijať aj potom.
- **Štatistika odpovedí firmy** (percento a zvyčajný čas) sa na webe ukáže až po 3 uzavretých
  prihláškach. Firmy, ktoré odpovedajú do 2 dní na 80 % a viac prihlášok, majú na karte štítok
  „odpovedá do 1 dňa / do 2 dní“.
- **Koľko dostaneš na ruku:** v detaile ponuky je orientačný výpočet čistej mzdy pre zamestnanca
  aj pre študenta na dohodu (parametre 2026 a 2027 sú v kóde, objekt `NETTO`). Pri zmene zákonov
  stačí upraviť čísla v `P` v každom HTML súbore.
- **Radenie podľa mzdy** v zozname ponúk (prepočet na hodinu).
- **Nahlásiť** pri prihláške uchádzača otvorí e-mail na info@jobsy.sk.

SQL: po nasadení spusti `supabase-nastavenie.sql` znova celý. Na konci uvidíš aj stĺpec
`uzavrete_po_7_dnoch` — koľko starých prihlášok sa práve uzavrelo.

## 12. Admin panel (nové)

Po nasadení spusti `supabase-nastavenie.sql` znova celý (časť 7 pridáva práva admina).
Na konci výsledku pribudol stĺpec `ochrana_tabuliek` — pri každej tabuľke má byť ✓.

**Čo admin vie:**
- **Ponuky:** upraviť hocijakú ponuku (aj firmu a stav), pridať ponuku za firmu alebo za firmu
  bez účtu („Iná firma — spravuje Jobsy“, prihlášky prídu adminovi), duplikovať, hromadne
  aktivovať / pozastaviť / zmazať, filter „Staré (60+ dní)“.
- **Ľudia:** detail človeka (e-mail, registrácia, posledné prihlásenie, jeho ponuky alebo
  prihlášky), úprava mena, mesta a roly, správa, blokovanie, úplné zmazanie účtu.
- **Prihlášky:** prijať / zamietnuť za firmu, zmazať.
- **Nástroje:** oznam na webe (úvod, ponuky SK/EN aj v aplikácii), hromadná správa uchádzačom
  alebo firmám, export do Excelu, stav nastavenia, záznam zmien.
- **Hľadať všade:** lupa v hlavičke alebo Ctrl/⌘ + K.

**Bezpečnosť:** práva kontroluje databáza, nie len stránka. Rolu admina si nikto nepridá sám
(ani pri registrácii), admin si ju nevie omylom odobrať a súkromné konverzácie iných ľudí
admin nečíta — môže len posielať správy a mazať.

## 13. Overenie firiem a ochrana pred podvodmi (nové)

Po nasadení spusti `supabase-nastavenie.sql` znova celý (časť 8). Vo výsledku pribudne
stĺpec `overene_firmy` a v `ochrana_tabuliek` tabuľka `reports` — aj tá musí mať ✓.

**Ako overenie funguje:**
1. Firma v Prehľade zadá IČO a klikne „Vyhľadať v registri“ — web ho nájde v registri
   právnických osôb (RPO) a ukáže názov, sídlo a dátum vzniku. Zaniknutú firmu odoslať nedá.
2. „Požiadať o overenie“ → firma čaká na schválenie.
3. Admin to vidí v Prehľade („firiem čaká na overenie“) a v Používateľoch (filter
   „Na overenie“). V detaile firmy sa načíta register, porovná sa názov s profilom
   a e-mailová doména a upozorní, ak rovnaké IČO používa aj iný účet.
4. **Pred overením over, že za firmu koná naozaj tento človek** — e-mail z domény firmy
   alebo telefonát na číslo z jej webu. Samotné IČO nestačí — IČO hocijakej firmy si
   môže napísať ktokoľvek.
5. „Overiť firmu“ → pri jej ponukách sa na webe ukáže odznak ✓ Overená firma (karty,
   detail, úvodná stránka) a firma dostane správu. „Zamietnuť žiadosť“ / „Zrušiť overenie“
   fungujú rovnako.

Odznak nastaví len admin — databáza nedovolí firme overiť sa sama (ani pri registrácii).
Zahraničnú firmu (bez slovenského IČO) vieš overiť ručne — web sa opýta na potvrdenie.

**Ochrana pred podvodnými ponukami:**
- Pri neoverenej firme vidí uchádzač v detaile ponuky upozornenie: neplatiť vopred,
  neposielať doklady ani číslo karty pred podpisom zmluvy.
- **Nahlásiť ponuku** (v detaile každej ponuky, aj bez prihlásenia): dôvod + poznámka.
  Nahlásenia vidí len admin v Nástrojoch → „Nahlásené ponuky“ — tlačidlom „Stiahnuť z webu“
  ponuku pozastaví. Jednu ponuku sa dá nahlásiť najviac 10× za hodinu (proti zahlteniu).
- **Kontrola textu:** keď firma píše v ponuke o poplatkoch, kaucii, WhatsAppe/Telegrame,
  kryptomenách alebo pýta rodné číslo či kópiu dokladov, web ju upozorní (druhým klikom
  ponuku aj tak uloží) a databáza ponuku označí. Admin ju nájde vo filtri „Podozrivé“.
  „Bez poplatkov“ a podobné formulácie sa neoznačujú.

Register: `api.statistics.sk/rpo/v1` (verejné údaje RPO, licencia CC BY 4.0). Aktualizuje sa
raz denne — úplne nová firma v ňom môže chvíľu chýbať, vtedy ju over ručne.


## 14. Ochrana registrácie (nové)

**Ako to funguje:**
- Bez potvrdeného e-mailu sa nedá prihlásiť (nastavenie Supabase „Confirm email“), takže
  falošný účet nevie reagovať na ponuky ani písať. Databáza to navyše stráži sama — prihlášku,
  ponuku ani správu bez potvrdeného e-mailu nevloží, ani keby sa potvrdzovanie omylom vyplo.
- Do čísel na úvodnej stránke sa rátajú len účty s potvrdeným e-mailom.
- **Pri registrácii web skontroluje e-mail:** či doména existuje a prijíma poštu, preklepy
  (gmial.com → ponúkne gmail.com), jednorazové schránky (mailinator, yopmail…) a zjavne
  vymyslené adresy a mená (kokot@kokot.com, test@…, „asdf“). Bežné priezvisko ako
  „Peter Kokot“ alebo jan.kokot@gmail.com prejde. Uchádzač musí zadať meno aj priezvisko.
- Rovnaké pravidlá (okrem overenia domény) kontroluje aj Supabase cez **Auth Hook** —
  nedá sa to obísť ani priamym volaním API.
- Kto nepotvrdil e-mail, pri prihlásení dostane tlačidlo „Poslať potvrdenie znova“.

**Jednorazové zapnutie hooku (Supabase):** Authentication → Auth Hooks → Add hook →
„Before User Created“ → typ **Postgres** → schéma `public` → funkcia `jobsy_hook_signup` → Create.
(SQL časť 9 musí byť spustená predtým.)

**V admin paneli → Nástroje → Registrácie:** zoznam účtov bez potvrdeného e-mailu
(poslať potvrdenie znova / zmazať, hromadne zmazať staršie ako 7 dní) a zakázané domény
(pridať vlastnú, napr. kokot.com, alebo ju znova povoliť). V Používateľoch je filter
„Nepotvrdený e-mail“.

Rodné číslo ani číslo dokladu sa nepýta — kontroluje sa len, či e-mail a meno nie sú vymyslené.

## 15. Vloženie inzerátu z textu (nové)

Pri novej ponuke je nad formulárom „Máš inzerát už napísaný?“. Firma vloží text
(napr. z Profesie alebo z Wordu), klikne na **Vyplniť formulár** a Jobsy rozpozná
názov, kategóriu, mesto, úväzok, mzdu, nástup, počet miest, popis, náplň,
požiadavky a benefity. Všetko beží v prehliadači, bez AI a bez odosielania textu
inam. Firma pred uložením všetko skontroluje; čo sa nenašlo, Jobsy vypíše.
Nič netreba nastavovať.

## 16. Profil uchádzača a „Firmy ma môžu osloviť“ (nové)

- Uchádzač má záložku **Profil**: meno, mesto, pár viet o sebe, akú prácu hľadá
  (najviac 6), zručnosti, jazyky, vodičák, kedy môže pracovať.
- Prepínač **Firmy ma môžu osloviť** je predvolene vypnutý. Keď ho zapne,
  firmy ho nájdu v záložke **Kandidáti** a napíšu mu cez Správy.
- Firmy nikdy nevidia e-mail ani telefón. Vidia len ľudí s potvrdeným e-mailom,
  ktorí nie sú zablokovaní a oslovenie si sami zapli.
- Údaje sú v samostatnej tabuľke `worker_profiles` (nie v `profiles`, ktoré
  vidí každý prihlásený). Číta ich len uchádzač sám a admin; firmy ich dostanú
  len cez funkciu `jobsy_kandidati`.
- Zapína sa spustením časti 10 zo súboru `supabase-nastavenie.sql`
  (súbor sa dá spustiť celý znova, nič sa nepokazí).

## 17. Mzda v porovnaní (nové)

V detaile ponuky (aj na stránke ponuky pre Google) je box **Mzda v porovnaní**:
mzda z ponuky oproti minimálnej mzde, priemernej mzde v SR a — kde to Štatistický
úrad uviedol presne — priemeru v kraji a v odvetví. Firma pri zadávaní mzdy hneď
vidí upozornenie, ak je suma pod minimálnou mzdou.

Použité čísla (nič nie je odhadnuté):
- minimálna mzda 2026: 915 € / 5,259 € za hodinu (nariadenie vlády č. 245/2025 Z. z.),
  od 1. 1. 2027: 972 € / 5,586 € za hodinu (oznámenie MPSVR SR č. 232/2026 Z. z.) —
  prepne sa samo podľa dátumu;
- priemerná mzda v SR za rok 2025: 1 620 € (ŠÚ SR, 3. 3. 2026);
- kraje 2025: Bratislavský 1 949 €, Trenčiansky 1 522 €, Prešovský 1 285 €;
- odvetvia 2025: ubytovanie a stravovanie 969 €, priemysel 1 743 €, obchod 1 518 €.

Pri brigáde, stáži a skrátenom úväzku s mesačnou sumou sa s priemerom neporovnáva
(nepoznáme počet hodín). Pri hodinovej mzde sa porovnáva len s minimálnou
hodinovou mzdou. Čísla sú v súbore `api/_trh.js` a v `ponuky.html` (blok TRH) —
raz ročne (v marci, keď ŠÚ SR zverejní priemer za predošlý rok) ich treba doplniť.

## 18. Vzdialenosť a cesta do práce (nové)

- V ponukách je pri meste nový výber **„+ okolie do 30 / 50 / 100 km“** a v zozname
  miest **📍 Moja poloha** (prehliadač sa opýta na povolenie; poloha sa nikam
  neukladá ani neposiela). Karty potom ukazujú vzdialenosť a dá sa radiť „Najbližšie“.
- Vzdialenosť je vzdušnou čiarou medzi centrami miest (Bratislava, Trnava, Trenčín,
  Nitra, Žilina, B. Bystrica, Prešov, Košice). „Iné mesto“ a „Remote“ nemajú súradnice,
  preto sa pri filtri podľa km nezobrazia.
- V detaile ponuky je box **Cesta do práce**: uchádzač napíše, odkiaľ pôjde, a jedným
  klikom otvorí trasu autom alebo MHD / vlakom v Mapách Google. Miesto odchodu si
  prehliadač zapamätá pre ďalšie ponuky.
- Nič netreba nastavovať.

## 19. Strážca ponúk — e-mail s novými ponukami (nové)

- Uchádzač má v záložke **Ponuky** box „Strážca ponúk“: uloží si filter (kategória,
  mesto + okolie, úväzok, slovo) — najviac 5. Na verejnej stránke ponúk je tlačidlo
  **„Posielať mi nové ponuky e-mailom“**, ktoré prenesie aktuálny filter do aplikácie.
- Každé ráno (cca 7:00, Vercel Cron `0 6 * * *` UTC) `/api/straz` pošle cez Resend
  jeden e-mail na strážcu, ak pribudli nové ponuky. Nič nové = žiadny e-mail.
- E-mail má odkaz aj hlavičku na **odhlásenie jedným klikom** (`/api/odhlasit`).
  Chodí len na potvrdené e-maily a nie zablokovaným účtom.
- Databáza: časť 11 v `supabase-nastavenie.sql` (tabuľky `job_alerts`, `jobsy_tajne`).
- Vo Verceli (Settings → Environment Variables, Production) musia byť:
  - `CRON_SECRET` — rovnaká hodnota ako v Supabase v tabuľke `jobsy_tajne` (riadok `straz`),
  - `RESEND_API_KEY` — kľúč z Resendu s právom „Sending access“ pre doménu jobsy.sk.
  Po zmene premenných treba nové nasadenie (stačí ľubovoľný commit).
- Kontrola bez odosielania: `GET /api/straz?nanecisto=1` s hlavičkou
  `Authorization: Bearer <CRON_SECRET>`; skúšobný e-mail na info@jobsy.sk: `?skuska=1`.

## 20. Upozornenia do telefónu — web push (nové)

- V záložke **Správy** si uchádzač aj firma zapnú „Upozornenia do telefónu“.
  Upozornenie príde pri novej správe (aj keď firma prijme / odmietne prihlášku) a firme
  pri novej prihláške — aj keď Jobsy nemajú otvorené. Klik otvorí správnu záložku.
- Android / počítač: funguje v Chrome, Edge aj Firefoxe. **iPhone:** najprv treba Jobsy
  pridať na plochu (Safari → Zdieľať → Pridať na plochu) a upozornenia zapnúť v appke
  otvorenej z plochy — tak to Apple dovoľuje. Aplikácia to uchádzačom sama vysvetlí.
- Pri odhlásení sa upozornenia na danom zariadení vypnú.
- Súbory: `sw.js` (service worker len na upozornenia, nič neukladá do cache),
  `api/push.js`, `package.json` (knižnica web-push), `site.webmanifest` (štart v aplikácii).
- Databáza: časť 12 v `supabase-nastavenie.sql` (`push_subs`, `push_sent`). Odbery iných
  ľudí sa do prehliadača nikdy nedostanú — komu poslať, zistí len server s tajným kľúčom.
- Vo Verceli musí byť `VAPID_PRIVATE_KEY` (súkromný kľúč k verejnému kľúču v
  `api/push.js` a `app.html`) a `CRON_SECRET` (ten istý ako pre strážcu ponúk).

## 21. Ukrajinčina pre uchádzačov (nové)

- Nové stránky **index-ua.html** a **ponuky-ua.html** (prepínač SK / EN / UA v hlavičke,
  `hreflang="uk"` na všetkých jazykových verziách aj v sitemap.xml).
- Vznikajú z anglických stránok skriptom `tools/ua/build_ua.py` s prekladmi v
  `index_uk.py` a `ponuky_uk.py`. **Keď sa zmení index-en.html alebo ponuky-en.html,
  treba UA verziu vygenerovať znova** (inak ostane stará).
- Aplikácia (`app.html?lang=en` / `?lang=uk` alebo prepínač **SK / EN / UA** na prihlásení
  a v hornej lište uchádzača): prihlásenie, registrácia a celé rozhranie uchádzača po
  anglicky alebo ukrajinsky. Odkazy z webu do aplikácie nesú jazyk stránky (`?lang=sk|en|uk`).
  Firma a admin ostávajú vždy po slovensky. Voľba jazyka sa pamätá v prehliadači.
- Neprekladá sa obsah: názvy ponúk, popisy, mená firiem, správy — tie píšu firmy.
  Mzdy, kategórie, mestá a úväzky sa zobrazia po ukrajinsky, hodnoty v databáze ostávajú.
- Oznam z administrácie: uchádzač v ukrajinčine uvidí anglický text oznamu (ak je vyplnený).
- E-mail s potvrdením registrácie (Supabase) ostáva po slovensky.

## 22. Adresy ponúk pre Google (nové)

- Každá ponuka má peknú adresu **/ponuka/ID-nazov-ponuky** (napr. `/ponuka/21-vodic-c-e-…`).
  Keď sa detail otvorí na stránke ponúk, adresa v prehliadači sa zmení na túto — už nikde
  nie je `#job-21`. Staré odkazy s `#job-21` fungujú a samy sa prepíšu.
- Úvodná stránka odkazuje priamo na stránky ponúk (Google ich tak nájde aj bez sitemap).
- Stránka ponuky existuje aj po anglicky a ukrajinsky (`?lang=en`, `?lang=uk`) — kanonická
  adresa pre Google je vždy slovenská, takže sa nič nezdvojí.
- Pre Google: JobPosting (mesto aj kraj, mzda, úväzok, firma), drobková navigácia
  (BreadcrumbList), sitemap.xml so všetkými aktívnymi ponukami. Neaktívna ponuka vráti
  kód 410 a nezaindexuje sa.
- Odporúčanie: pridaj jobsy.sk do **Google Search Console** a odošli tam
  `https://www.jobsy.sk/sitemap.xml` — Google ponuky nájde rýchlejšie.

## 23. Peňaženka brigádnika (nové, SQL časť 13)

- Uchádzač: **Prehľad → Otvoriť peňaženku**. Zapisuje si zárobky (dátum, firma, suma v hrubom,
  hodiny, typ zmluvy). Údaje sú v tabuľke `penazenka` — vidí ich len on sám (ani firma, ani admin).
- Ukazuje: **odvodovú úľavu** u zvolenej firmy (koľko ešte tento mesiac zarobí bez dôchodkových
  odvodov), **hranicu pre daňové priznanie** za rok a **hodiny tento týždeň** pri dohode
  o brigádnickej práci študentov (najviac 20 h týždenne v priemere). Export do CSV.
- Limity sú v `app.html` v `PEN_LIM` (overené: Sociálna poisťovňa, Finančná správa SR):
  2025 — 200 € / 2 876,90 €, 2026 — 200 € / 2 983,37 €, 2027 — 300 € / 3 099,81 €
  (polovica nezdaniteľnej časti 6 199,62 €). **Každý rok doplň nový riadok**, keď štát
  zverejní čísla na ďalší rok (zvyčajne na jeseň). Pre rok bez čísel sa ukáže len súčet.

## 24. Skúšobná zmena s rezerváciou (nové, SQL časť 14)

- Firma: **Moje ponuky → + Termín skúšobnej zmeny** (deň, od–do, koľko ľudí, kde, poznámka).
  Termín musí byť aspoň o hodinu neskôr, najviac 90 dní dopredu, najviac 40 naraz na ponuku.
- Uchádzač vidí pri ponuke „Skúšobná zmena → Vybrať termín“ (v aplikácii aj na webe v detaile
  ponuky). Rezerváciou sa zároveň prihlási a firme príde správa (aj do telefónu).
  Pri anonymnej prihláške rezervácia odhalí meno — uchádzač je na to upozornený.
- Zrušenie: uchádzač do začiatku termínu; firma kedykoľvek — každému, kto mal termín, príde správa.

## 25. Súrne na zajtra (nové, SQL časť 15)

- Uchádzač si v **Profile** zapne „Súrne zmeny v okolí“ a okruh 10 / 20 / 30 / 50 km.
- Firma pri ponuke klikne **⚡ Súrne na zajtra** (dnes alebo zajtra, čas, počet ľudí, poznámka).
  `/api/surne` pošle upozornenie do telefónu a e-mail ľuďom v okruhu (vzdušnou čiarou od
  mesta ponuky), ktorí hľadajú prácu v tej kategórii (alebo nemajú žiadnu vybranú)
  a na ponuku sa ešte neprihlásili. Najviac 50 najbližších.
- Obmedzenia proti spamu: 3 výzvy na firmu za deň, 1 na ponuku za deň, človek dostane
  najviac 2 za deň. Nefunguje pri ponukách „Remote“ / „Iné mesto“ a pri podozrivých ponukách.
- E-mail má odkaz na vypnutie (`/api/odhlasit?s=…`, aj „one-click“ v Gmaile).
- Používa tie isté premenné vo Verceli ako strážca a upozornenia (CRON_SECRET,
  RESEND_API_KEY, VAPID_PRIVATE_KEY) — nič nové netreba nastavovať.

## 26. Hodnotenia firiem len od prijatých (nové, SQL časť 16)

- Hodnotiť môže len uchádzač, ktorého firma cez Jobsy **prijala**, najskôr deň po prijatí
  (Prihlášky → Ohodnotiť firmu): hviezdičky, „vyplatili načas?“, „sedela mzda s inzerátom?“
  a krátky text. Hodnotenie sa dá neskôr upraviť.
- Verejne (aplikácia, web, stránka ponuky) sa ukazuje bez mena. Firma vidí hodnotenia na
  Prehľade a môže na každé raz verejne odpovedať.
- Admin: **Nástroje → Hodnotenia firiem** — vidí autora a môže hodnotenie skryť.
- Do JSON-LD pre Google sa hodnotenia zámerne nedávajú.

## 27. Anonymná prihláška (nové, SQL časť 17)

- Uchádzač si v **Profile** zapne „Anonymné prihlášky“. Firma potom pri prihláške vidí len
  prezývku (napr. „Uchádzač #7F3A“), mesto a profil — meno ani ID nie. Stráži to databáza:
  firma takú prihlášku v tabuľke vôbec nevidí, dostane ju len cez `jobsy_anonymne`.
- Firma klikne **Mám záujem** → uvidí meno a môže písať (uchádzačovi príde správa),
  alebo **Zamietnuť** → uchádzač dostane zdvorilú správu a meno sa neodhalí.
- Meno sa odhalí aj vtedy, keď uchádzač firme sám napíše alebo si rezervuje skúšobnú zmenu.

## 28. E-mailové upozornenia o prihláškach a správach (nové, SQL časť 18)

- **Nová prihláška → e-mail firme** (najviac 1 za hodinu; v e-maile je aj počet ďalších čakajúcich).
- **Nová správa → e-mail príjemcovi** (od toho istého človeka najviac 1 za 2 hodiny; nič, keď si
  práve píšete). Rozhodnutie firmy (prijatý / zamietnutý), rezervácia skúšobnej zmeny a „Mám záujem“
  chodia ako správa, takže o nich dostane e-mail aj uchádzač.
- **Ranná pripomienka firme** (v rámci denného cronu `/api/straz`, 7:00): keď jej prihlášky čakajú
  3 a viac dní a lehota 7 dní ešte neuplynula — najviac raz za deň.
- Posiela `/api/push` (spolu s upozornením do telefónu — jedno nezávisí od druhého) a `/api/straz`.
  Komu a či vôbec, rozhoduje databáza (`jobsy_email_ciel`, `jobsy_email_pripomienky`).
- Vypnutie: v aplikácii v záložke **Správy** alebo odkazom v každom e-maile (`/api/odhlasit?e=…`,
  aj „one-click“ v Gmaile). Hromadná správa z administrácie e-maily neposiela.
- `?nanecisto=1` pri `/api/straz` ukáže aj počet firiem na pripomienku (`pripomienky.firiem`).

## 29. Strážca bez registrácie, ponuky od firiem bez účtu, kalkulačka mzdy (nové, SQL časť 21)
- **SQL časť 21** vytvorí tabuľky `odbery` a `navrhy_ponuk` (RLS zapnuté, bez priamych práv) a funkcie `jobsy_odber_*`, `jobsy_navrh_*`.
  Zápis ide len cez server s tajným kľúčom (`jobsy_tajne`, k = 'straz' = `CRON_SECRET`), admin funkcie overujú `jobsy_is_admin()`.
- **/api/odber** — strážca na úvodnej stránke (len e-mail): potvrdzovací e-mail (double opt-in), `?potvrd=` a `?zrus=` (stránka s tlačidlom, potom POST).
  Denné e-maily posiela existujúci cron `/api/straz` (časť `bezUctu` vo výsledku; `?nanecisto=1` ukáže náhľad bez odoslania).
- **/api/navrh** + **pre-firmy.html** — firma pošle ponuku bez účtu → potvrdí e-mail → príde upozornenie na info@jobsy.sk →
  admin ju v aplikácii (Nástroje → Ponuky od firiem) skontroluje a zverejní ako „Iná firma — inzerát spravuje Jobsy“ → firma dostane e-mail s odkazom.
  Prihlášky na takú ponuku chodia adminovi — prepošli ich firme.
- **kalkulacka-mzdy.html** — čistá mzda 2026/2027 (zamestnanec aj študent na DoBPŠ). Parametre sú v `NETTO.P` priamo v stránke — každý rok ich treba aktualizovať.
- **Vercel Web Analytics** — skript `/_vercel/insights/script.js` je na všetkých stránkach (bez parametrov v adrese). Zapína sa v projekte na Verceli: Analytics → Enable.

## 30. Prekladač inzerátov, zdieľanie ponúk obrázkom, plagát pre firmy (nové, bez SQL)
- **prekladac.html** (adresa `/prekladac`) + `prekladac.js` — slovník fráz je v poli `SLOVNIK` (regulárny výraz bez diakritiky + preklad), stačí pridať riadok.
  Všetko beží v prehliadači, text inzerátu sa nikam neposiela. Obrázok na story sa kreslí priamo v zariadení.
  Na úvodnej stránke (SK) je k nemu krátka sekcia — `tools/index2/patch6.py` (spúšťa sa po `patch5.py`).
- **/api/obrazok?id=…** — obrázok ponuky so mzdou (1200 × 630 do náhľadu odkazu, `&f=story` 1080 × 1920). Používa balíky `@resvg/resvg-js` a `opentype.js`,
  písma sú v `api/_pismo.js` (vytvára `tools/pismo.py`). Pri chybe presmeruje na všeobecný obrázok `og/jobsy-og.jpg`.
- **zdielat.js** — spoločné tlačidlá „Poslať ďalej“ a „Obrázok na story“ (stránka ponuky, detail v zozname, prekladač).
- **plagat.html?id=…** + `qr.js` — plagát A4 k zverejnenej ponuke; bez `id` je to ukážka. Odkaz naň je v aplikácii (Moje ponuky), v e-maile „ponuka je zverejnená“ a na stránke pre firmy.
  Plagát je tmavý so žltým pásom, v ktorom je mzda; veľkosť mzdy a pozície sa vyváži sama (`sadz()`). Firma si vyberie oslovenie a podklad (tmavý / biely, šetrí farbu).
  `plagat.html?pre=firmy` je plagát samotného Jobsy pre firmy (0 € za zverejnenie, QR na `pre-firmy.html`). Ukáže sa aj pri ponuke od firmy „Jobsy…“ s názvom o inzerovaní.
- `tools/index2/patch7.py` — nadpis pri otázkach podľa šírky stĺpca, menu v jednom riadku. Spúšťa sa na hotových úvodných stránkach (SK, EN, UA).
- Náhľad `og/prekladac-og.png` vytvára `tools/og-prekladac.js`.

## 31. Registrácia cez Google (a Apple) (nové, SQL časť 22)
- **SQL časť 22**: `jobsy_ucet_novy`, `jobsy_dokonci_ucet` a upravená ochrana rolí. Účet z Googlu vznikne ako uchádzač bez mesta;
  pri prvom prihlásení si človek na obrazovke „Ešte dve veci“ vyberie typ účtu, potvrdí meno a doplní mesto. Rola sa potom už zmeniť nedá.
- **Google** — v `app.html` je `const SOC={google:'…',apple:false}`. Client ID nie je tajný, **Client Secret netreba** (nikam ho nevkladaj).
  Nastavené 22. 12. 2026: projekt `jobsy-518514` pod účtom svanky11@gmail.com, klient „jobsy.sk web“. Logo v Brandingu nenahrávaj — Google by si potom pýtal overenie aplikácie.
  1. console.cloud.google.com → Google Auth Platform: Branding (názov Jobsy, úvodná stránka, `sukromie.html`, `podmienky.html`, doména jobsy.sk), Audience = External a „Publish app“.
  2. Clients → Create client → Web application. Authorized JavaScript origins: `https://www.jobsy.sk`. Authorized redirect URIs: `https://www.jobsy.sk/app.html`.
  3. Supabase → Authentication → Sign In / Providers → Google: zapnúť, vložiť Client ID do „Client IDs“, „Skip nonce checks“ nechať vypnuté.
  4. Client ID vložiť do `SOC.google`. Kým je prázdny, tlačidlo sa neukazuje.
- V prehliadači vo vnútri TikToku, Instagramu a Facebooku Google prihlásenie zakazuje (chyba `disallowed_useragent`), preto sa tam tlačidlo neukáže a ostáva e-mail (`vAplikacii()`).
- **Apple** — treba platený Apple Developer Program. Services ID, doména `hcxocjediijwpxfnwfbt.supabase.co`, návratová adresa `https://hcxocjediijwpxfnwfbt.supabase.co/auth/v1/callback`,
  tajný kľúč vložiť v Supabase (Providers → Apple) a potom `SOC.apple=true`. Kľúč platí najviac 6 mesiacov — treba ho obnovovať, inak prihlásenie prestane fungovať.
- **Odkazy na registráciu**: `app.html?ucet=novy` a `?ucet=firma` otvoria rovno registráciu. Po každom zostavení úvodných stránok spusti `python3 tools/odkazy-ucet.py`.
  Kto príde z ponuky (`?job=…`) a na tomto zariadení sa ešte neprihlásil, uvidí registráciu, ostatní prihlásenie.

## 32. Prihlásenie na celom webe a tlačidlo Späť (bez SQL)
- **ucet.js** — verejné stránky podľa uloženého prihlásenia (`sb-…-auth-token`, meno z `jobsy_ja`) ukážu „Ahoj, meno“ / názov firmy namiesto „Prihlásiť sa“
  a tlačidlá na registráciu zmenia na „Otvoriť môj účet“ (firme „Pridať ponuku“, uchádzačovi pri firemnom účte odkaz na `pre-firmy.html`).
  Beží hneď za hlavičkou a znova pri `pageshow` (návrat cez Späť), `storage` a návrate na kartu. Do stránok ho vkladá `tools/index2/patch8.py`.
  `<body data-ucet>` = stránka má plnú hlavičku s menom a odhlásením, ostatné len zmenia text tlačidla.
- **app.html** — každá sekcia a okno je krok v histórii (`HIST`, `histZapis`): Späť zavrie okno, vráti predošlú sekciu a až potom odíde z aplikácie.
  Prihlásenému sa pri otvorení ukáže „Otváram tvoj účet…“ namiesto formulára.
- **Odhlásenie** platí len pre dané zariadenie (`signOut({scope:'local'})`), predtým odhlásilo človeka všade.

## 33. Peňaženka brigádnika: hodiny (SQL časť 23)
- Karta „Koľko hodín môžeš robiť“: týždeň, mesiac a celá dohoda alebo rok, podľa typu zmluvy. Limity sú v `HOD_LIM` (Zákonník práce, znenie roku 2026):
  študentská dohoda 20 h týždenne v priemere za celú dohodu, DoPČ 10 h týždenne, DoVP 350 h za rok u jedného zamestnávateľa, sezónna 520 h za rok. Pri zmene zákona uprav len `HOD_LIM` a texty `PR`.
- `penazenka.druh`: `zmena` = hodiny v konkrétny deň bez sumy, `vyplata` = zárobok (`za_mesiac` = za ktorý mesiac sú hodiny). Zmeny a hodiny z výplaty za ten istý mesiac sa nesčítavajú, platí väčšie číslo.
- `penazenka_dohody` = odkedy dokedy platí študentská dohoda; z toho sa ráta, koľko sa dá ešte robiť do jej konca. Vidí ich len uchádzač.

## 34. Peňaženka brigádnika: hodinovka a výplata v čistom (SQL časť 24)
- Zmena má `sadzba` (hodinovka v hrubom, predvyplní sa posledná v danej firme). Výplata má `cista` (koľko prišlo) a `suma` (hrubá); keď hrubú človek nezadá,
  dopočíta sa zo zapísaných hodín alebo spätne z čistej (`hruba_odhad = true`).
- `penCista()` = odhad čistej za mesiac u jednej firmy (sadzby odvodov podľa typu dohody, daň a nezdaniteľná časť z `NETTO.P`). Keď sa menia sadzby alebo pribudne rok, uprav `NETTO.P`, `PEN_LIM`, `SEZ_OOP`.
- `penSkupiny()` = riadok za mesiac, firmu a typ zmluvy; porovná odhad s tým, čo prišlo (tolerancia 1 € alebo 1 %).
- `penazenka_ulava.firma` = odvodová úľava, `penazenka_ulava.vyhlasenie` = u koho je podpísané vyhlásenie (null = neurčené, berie sa hlavná firma; prázdne = nikde).
- Ročný súčet a hranica pre daňové priznanie sa rátajú podľa mesiaca, za ktorý je výplata, a zahŕňajú aj zapísané, ešte nevyplatené hodiny s hodinovkou.

## 35. Drobnosti, ktoré šetria čas (SQL časť 25)
- **Hodiny na stotiny** — `penazenka.hodiny` je `numeric(6,2)`, takže 8:30–14:45 je 6,25 h (predtým 6,3).
- **Pracujem / Končím** — bežiaca zmena je v tabuľke `praca_teraz` (jedna na človeka, beží aj po zatvorení mobilu). Koniec zapíše `jobsy_praca_koniec` naraz do peňaženky, časy sú v `penazenka.pozn`.
- **Firmy v peňaženke** — `penFirmy()` ich skladá zo záznamov a z prijatých prihlášok. Typ zmluvy a hodinovku z inzerátu určuje `penZApp()` (`PEN_ZTYPU`), nič sa zvlášť neukladá.
- **Úprava záznamu** — `act.penUprav(id)` otvorí ten istý formulár s hodnotami záznamu (`FN.penEdit`).
- **Stiahnutie prihlášky** — `jobsy_prihlaska_stiahni`, len kým firma neodpovedala. Prihlášku zmaže (dá sa podať znova) a firme pošle správu; pri anonymnej správu neposiela, lebo by prezradila meno.
- **Uložené ponuky** — `ulozene.js` na `ponuky*.html`, `/ponuka/…` aj v `app.html`. Bez účtu v `localStorage jobsy_ulozene`, prihlásenému v tabuľke `ulozene` cez `jobsy_ulozene(pridaj, zrus)`.
  Do stránok s ponukami ho vkladá `python3 tools/index2/patch10.py` (po každom zostavení `ponuky-ua.html` ho spusti znova).
- **Je ponuka ešte aktuálna?** — len pre firmy, ktoré si to samy zapnú (SQL časť 26, Moje ponuky → „Pýtať sa ma, či ponuky ešte platia“, 14 / 30 / 60 dní; pri formulári bez účtu zaškrtávacie políčko). `/api/straz` im ráno pošle jeden e-mail so všetkými ponukami, ktoré zvolený čas nepotvrdili ani neupravili; bez odpovede ešte raz po 7 dňoch, potom už nie. V e-maile je „Vypnúť tieto otázky“.
  Tlačidlá vedú na `/api/aktualna?t=…&o=ano|nie`, zmena nastane až po ťuknutí na stránke. Ponuka sa sama nikdy nestiahne. `jobs.potvrdene_at` nastaví aj každá úprava alebo zapnutie ponuky firmou.
  Pri ponukách pridaných cez formulár bez účtu ide e-mail na adresu z formulára. Skúška naprázdno: `/api/straz?nanecisto=1` → pole `aktualne`.
- **Kopírovať ponuku** — firma má tlačidlo v Moje ponuky. Úplne rovnakú aktívnu ponuku druhýkrát nepustí.
- **Zmazať účet** — `jobsy_zmaz_moj_ucet` (uchádzač v Profile, firma dole na Prehľade). Maže hneď a natrvalo; nepustí administrátora ani toho, kto má rezervovanú skúšobnú zmenu.
- `pytaj({nadpis, co, text, ano, nie, zle, fn})` v `app.html` = potvrdzovacie okno namiesto `confirm()`.

## 36. Plán zmien, príplatky, cieľ, potvrdenie hodín, dohoda pred podpisom (SQL časť 27)
- **Peňaženka má tri časti** (`FN.penTab`): Zmeny, Zárobok, Limity a dane.
- **Príplatky** — `penPriplatky()` ráta zákonné minimum z minimálnej hodinovej mzdy: sobota 50 %, nedeľa 100 %, sviatok 100 %, noc 22:00–6:00 40 %; dajú sa sčítať. Ukladá sa suma do `penazenka.priplatok`.
  Zoznam sviatkov a minimálna mzda podľa roka sú vo výpočtoch pri `HODINY-KONIEC`; pri zmene zákona alebo na nový rok ich uprav tam.
- **Plán zmien** — tabuľka `plan_zmien`. Zapísaná zmena sa z plánu presunie do `penazenka`. `planVarovania()` upozorní na 12 h za deň, týždenný a ročný limit.
  Pripomienka deň vopred je vypnutá, kým si ju človek nezapne (`upozornenia_nastavenia.plan_on`). Posiela ju ranný `/api/straz` (`rannyPlan` v `api/_upozornenia.js`): upozornenie do telefónu a e-mail, ak ho má zapnutý.
  Odhlásenie z e-mailu: `/api/odhlasit?p=…`. Skúška naprázdno: `/api/straz?nanecisto=1` → pole `plan`.
- **Zrušená zmena** — pri zmene do 24 h alebo po nej sa aplikácia opýta, kto ju zrušil. Pri neskorom zrušení firmou ukáže 30 % odmeny (§ 223a ods. 4 Zákonníka práce) a pripraví správu.
- **Do kalendára** — `/api/kalendar?n=&od=&do=&m=` vráti súbor .ics, nič neukladá.
- **Potvrdenie hodín** — brigádnik pošle hodiny len firme, ktorá ho prijala cez Jobsy (`jobsy_hodiny_posli`), firma ich na Prehľade potvrdí alebo vráti (`jobsy_hodiny_rozhodni`). Potvrdenú zmenu už brigádnik nezmení.
  Firma nevidí hodinovku ani zárobok. Výkaz za mesiac si stiahne ako CSV.
- **Vek pri ponuke** — `jobs.od_veku` (15 / 16 / 18). Na `ponuky*.html` ho pridáva `python3 tools/index2/patch11.py` (po patch10); filter „Do 18 rokov“ sa ukáže, až keď je aspoň jedna taká ponuka.
- **Hotové odpovede** v Správach — zoznam `ODPO`, text sa vždy vkladá po slovensky. Správca má dva zoznamy podľa toho, komu píše: `admin_company` a `admin_worker`. Rozpísaný text ostáva, odpoveď sa pridá za neho.
- **Kontrola dohody** — `/dohoda` (`dohoda.html`, `dohoda.js`), `?typ=dobps|dopc|dovp|sezon`, `?lang=en|uk`. Body a otázky pre firmu sú v poli `B`. Minimálna mzda je v `MIN`, na nový rok ju doplň.

## 37. Vlastné odpovede v Správach (SQL časť 28)
- Tlačidlo „+ Vlastná“ je prvé v rade nad políčkom na písanie. Otvorí okno, kde si človek odpoveď pridá, upraví alebo zmaže. Rozpísaná správa sa ponúkne rovno na uloženie.
- Tabuľka `vlastne_odpovede`: každý vidí len svoje, najviac 20, názov do 30 a text do 1000 znakov. S účtom sa zmažú.
- V aplikácii: `odpNacitaj`, `odpoPanel`, `viewOdpo`, `act.odpoMoje / odpoUloz / odpoUprav / odpoZmaz`. Platí pre firmu, brigádnika aj správcu.

## 38. Mzda uvedená pri plnom úväzku
- Zápis „od 1 054,50 € / mes (plný úväzok)“ sa na karte, v detaile aj na `/ponuka/…` ukáže celý, dodatok menším písmom. V EN a UA sa preloží.
- Ak je práca na kratší úväzok, z takej sumy sa neráta čistá mzda a neposiela sa Googlu ako mzda ponuky.
- Do kópií `MZDA` to pridal `tools/plny-uvazok.py`; `MZDA.html` a štýl `.pu` sú pridané ručne v `index*.html` a `ponuky*.html`.
- Popis ponuky v detaile zachová riadky tak, ako ich firma napísala.

## 39. Hrubá mzda vo formulároch a fajka „spravuje Jobsy tím“ (SQL časť 29)
- Formulár v aplikácii aj na `/pre-firmy` pýta **hrubú mzdu**. Pod sumou je vidno, ako sa ukáže na webe, v aplikácii aj odhad čistej. Pri „na živnosť“ je to „Odmena na faktúru“ a na webe „na faktúru“ namiesto „v hrubom“.
- Pri skrátenom úväzku sa dá označiť, že suma je za plný úväzok (`#j-pu`).
- Fajka: stĺpec `jobs.jobsy_tim`. Admin → Ponuky: tlačidlo s fajkou pri ponuke, hromadne po označení, alebo v úprave ponuky. Filter „Jobsy tím“. Ponuka ostáva firme aj s prihláškami.
- Firma si fajku sama nedá. Keď zmení obsah ponuky, fajka zmizne (spúšťač `jobs_tim_ochrana`).
- Neoverenej firme ostáva pri ponuke upozornenie, aj keď má fajku.
- Verejné stránky: `python3 tools/index2/patch12.py` (po patch11).
- Schvaľovanie ponúk: časť 40.

## 40. Kontrola prvej ponuky (SQL časť 30)
- **Overená firma (IČO)** zverejňuje hneď. **Neoverenej** skontroluje správca prvú ponuku, ďalšie idú hneď. Podozrivý text (`jobs.flags`) neoverenej firmy čaká vždy, aj keď ho pridá pri úprave. Firmy, ktoré už ponuku na webe mali, nečakajú (`doverene_firmy`).
- Pravidlá sú v databáze: spúšťač `jobs_schvalenie`, stĺpec `jobs.schvalenie` (ok / caka / nie). Čakajúcu ponuku vidí len jej firma a správca (`jobs_len_schvalene`), dôvod vrátenia je v `ponuky_kontrola`.
- Správca: Prehľad → Treba riešiť, Ponuky → „Na kontrolu“ alebo tlačidlo v e-maile (`/app.html?tab=jobs&kontrola=ID`). Overením IČO sa čakajúce ponuky firmy zverejnia samy.
- E-maily posiela `/api/navrh`: `nova` (na info@jobsy.sk pri každej novej ponuke, najviac 10 za deň od jednej firmy) a `rozhodnutie` (firme). Ku každej udalosti raz.
- Firmu vyradíš z dôveryhodných: `delete from public.doverene_firmy where company_id = '…';`
