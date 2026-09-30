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

## 2. GitHub Pages

1. Nahraj obsah priečinka do koreňa repozitára.
2. Settings → Pages → Source: `Deploy from a branch`, `main`, `/ (root)`.
3. Custom domain: `jobsy.sk`, zapni `Enforce HTTPS`.
4. DNS: `A` pre `jobsy.sk` → 185.199.108.153 / .109.153 / .110.153 / .111.153,
   `CNAME` pre `www` → `<tvoje-meno>.github.io`.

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

V súbore `supabase-nastavenie.sql` sú tri veci. Spusti ho raz v SQL Editore:

1. **funkcia `jobsy_stats()`** — čísla na úvodnej stránke,
2. **unikátny index na prihlášky** — jeden uchádzač sa na tú istú ponuku
   neprihlási dvakrát,
3. **predvolené hodnoty** `applications.status = 'wait'` a `jobs.active = true`.

Bod 2 a 3 vyšli z testovania: aplikácia predtým ukladala novú ponuku bez `active`
a prihlášku bez `status`. Ak stĺpce nemajú v databáze predvolenú hodnotu, ponuka
sa nezobrazí nikomu a prihláška ostane bez stavu. V kóde je to už doplnené, SQL
je poistka pre riadky vytvorené inými cestami.
