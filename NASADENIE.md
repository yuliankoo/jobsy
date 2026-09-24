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
supabase-statistiky.sql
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

**Riešenie:** otvor Supabase → SQL Editor a spusti `supabase-statistiky.sql`.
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
