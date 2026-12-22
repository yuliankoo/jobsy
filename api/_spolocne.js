/* Spoločné pomôcky pre serverové stránky (Vercel). Verejný kľúč je ten istý ako na webe. */
const SB = 'https://hcxocjediijwpxfnwfbt.supabase.co';
const KEY = 'sb_publishable_-wRV4wAE8HMljOzp3ZXBSA_Tk9VS3ZB';
const WEB = 'https://www.jobsy.sk';

async function sb(cesta, telo) {
  const r = await fetch(SB + cesta, {
    method: telo ? 'POST' : 'GET',
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: telo ? JSON.stringify(telo) : undefined
  });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  return r.json();
}

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* rovnaký slug ako v ponuky.html */
const slug = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');

const odkaz = j => '/ponuka/' + j.id + (slug(j.title) ? '-' + slug(j.title) : '');

const KAT_OPRAVA = { 'Nəqliyyat və logistika': 'Doprava a logistika' };
const kat = c => KAT_OPRAVA[c] || c || '';

/* zoznamy (náplň, požiadavky, benefity) sú v databáze ako text po riadkoch */
const riadky = v => (Array.isArray(v) ? v : String(v || '').split(/\r?\n/))
  .map(x => String(x).trim()).filter(Boolean);

const UVAZOK = {
  'plný úväzok': ['FULL_TIME'], 'skrátený úväzok': ['PART_TIME'], 'brigáda': ['TEMPORARY', 'PART_TIME'],
  'stáž': ['INTERN'], 'sezónna práca': ['TEMPORARY'], 'na živnosť': ['CONTRACTOR']
};

/* verzia obrázka ponuky do adresy: po úprave ponuky sa obnoví aj náhľad (rovnaký výpočet je v zdielat.js) */
const verzia = j => { let h = 7; for (const z of [j.title, j.company_name, j.city, j.type, j.pay].map(x => x == null ? '' : x).join('|')) h = (h * 31 + z.codePointAt(0)) >>> 0; return h.toString(36); };

module.exports = { verzia, SB, KEY, WEB, sb, esc, slug, odkaz, kat, riadky, UVAZOK };
