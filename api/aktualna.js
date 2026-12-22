/* Odpoveď firmy z e-mailu „Je ponuka ešte aktuálna?“ (?t=token&o=ano|nie|vypnut).
   Pýtame sa len tých, ktorí si to zapli; o=vypnut to vypne (aj odhlásením jedným klikom v pošte).
   GET  — ukáže ponuku a tlačidlo (skenery odkazov v pošte tak nič nezmenia).
   POST — potvrdí ponuku alebo ju stiahne z webu. Token pozná len e-mail firmy. */
const { WEB, esc } = require('./_spolocne');
const { UUID, html, rpc } = require('./_stranka');

const POMOC = `<p>Ak niečo nesedí, napíšte nám na <a href="mailto:info@jobsy.sk" style="color:inherit">info@jobsy.sk</a>.</p>`;
const forma = (t, o, text, vedlajsie) => `<form method="post" action="/api/aktualna?t=${t}&amp;o=${o}"><button type="submit"${vedlajsie ? ' style="background:transparent;color:inherit;border:1px solid currentColor;margin-top:10px"' : ''}>${text}</button></form>`;

module.exports = async (req, res) => {
  const q = req.query || {}, t = String(q.t || ''), nie = q.o === 'nie';
  if (!UUID.test(t)) return html(res, 400, 'Neplatný odkaz', `<h1>Odkaz nie je platný</h1><p>Ponuku upravíte alebo stiahnete aj v aplikácii v časti Moje ponuky.</p><a class="b" href="${WEB}/app.html?tab=jobs">Otvoriť Moje ponuky</a>`);
  const post = req.method === 'POST';
  if (q.o === 'vypnut') {
    if (!post) return html(res, 200, 'Vypnúť otázky', `<h1>Vypnúť otázky na aktuálnosť?</h1><p>Ponuky ostanú na webe, len sa vás už nebudeme pýtať, či platia.</p>${forma(t, 'vypnut', 'Vypnúť')}`);
    try { await rpc('jobsy_aktualna_vypni', { p_t: t }); }
    catch (e) { return html(res, 503, 'Skúste to znova', `<h1>Nepodarilo sa to</h1><p>Skúste to o chvíľu znova.</p>${POMOC}`); }
    return html(res, 200, 'Vypnuté', `<div class="ok">✓</div><h1>Vypnuté</h1><p>Na aktuálnosť ponúk sa už pýtať nebudeme. Znova si to zapnete v aplikácii v časti Moje ponuky.</p><a class="b" href="${WEB}/app.html?tab=jobs">Otvoriť Moje ponuky</a>`);
  }
  let j;
  try { j = await rpc('jobsy_aktualna', { p_t: t, p_ano: post ? !nie : null }); }
  catch (e) { return html(res, 503, 'Skúste to znova', `<h1>Nepodarilo sa to</h1><p>Skúste to o chvíľu znova.</p>${POMOC}`); }
  if (!j) return html(res, 404, 'Ponuka už neexistuje', `<h1>Táto ponuka už neexistuje</h1><p>Asi ste ju medzitým zmazali. Nič ďalšie netreba robiť.</p>${POMOC}`);
  const nazov = `<b>${esc(j.title)}</b>${j.city ? ', ' + esc(j.city) : ''}`;
  if (!j.bola) return html(res, 200, 'Ponuka je stiahnutá', `<h1>Ponuka nie je na webe</h1><p>${nazov}</p><p>Ak ju chcete zverejniť znova, aktivujte ju v aplikácii v časti Moje ponuky.</p><a class="b" href="${WEB}/app.html?tab=jobs">Otvoriť Moje ponuky</a>`);
  if (!post) return html(res, 200, 'Je ponuka ešte aktuálna?', `<h1>${nie ? 'Stiahnuť ponuku z webu?' : 'Je ponuka ešte aktuálna?'}</h1><p>${nazov}</p>
    ${nie ? '<p>Uchádzači ju prestanú vidieť. Kedykoľvek ju môžete znova zverejniť.</p>' : '<p>Uchádzači uvidia, že ste ju dnes potvrdili.</p>'}
    ${nie ? forma(t, 'nie', 'Stiahnuť z webu') + forma(t, 'ano', 'Nie, ponuka platí', true) : forma(t, 'ano', 'Áno, platí') + forma(t, 'nie', 'Stiahnuť z webu', true)}`);
  if (nie) return html(res, 200, 'Ponuka je stiahnutá', `<div class="ok">✓</div><h1>Ponuka je stiahnutá</h1><p>${nazov}</p>
    ${j.cakaju > 0 ? '<p>Na odpoveď ešte čakajú uchádzači. Dajte im, prosím, vedieť.</p>' : '<p>Keď budete znova hľadať ľudí, stačí ju zapnúť.</p>'}<a class="b" href="${WEB}/app.html?tab=jobs">Otvoriť Moje ponuky</a>`);
  return html(res, 200, 'Ďakujeme', `<div class="ok">✓</div><h1>Ďakujeme, ponuka ostáva na webe</h1><p>${nazov}</p><a class="b" href="${WEB}/ponuka/${j.id}">Pozrieť ponuku</a>`);
};
