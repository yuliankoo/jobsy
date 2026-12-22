/* Spoločný vzhľad všetkých e-mailov Jobsy.sk (strážca ponúk, súrne zmeny, prihlášky, správy, pripomienky).
   Tmavá karta, žlté tlačidlo, pätička s dôvodom a odkazom na odhlásenie. Zmena tu = zmena všade. */
const { esc } = require('./_spolocne');

const FARBA = { pozadie: '#0B0A14', karta: '#15131F', okraj: '#2A2640', text: '#E6E4F2', biela: '#FFFFFF', tlmena: '#A9A6BD', pata: '#7D7A92', zlta: '#FFD24A', fialova: '#7B5CFF' };

/* riadok ponuky v zozname (strážca, súrne) */
function ponuka({ nazov, odkaz, info, mzda, pozn }) {
  return `<tr><td style="padding:16px 0;border-top:1px solid ${FARBA.okraj}">
    ${odkaz ? `<a href="${odkaz}" style="color:${FARBA.biela};font-size:17px;font-weight:700;text-decoration:none;line-height:1.35">${esc(nazov)}</a>`
      : `<div style="color:${FARBA.biela};font-size:17px;font-weight:700;line-height:1.35">${esc(nazov)}</div>`}
    ${info ? `<div style="color:${FARBA.tlmena};font-size:14px;margin-top:4px">${esc(info)}</div>` : ''}
    ${mzda ? `<div style="color:${FARBA.zlta};font-size:15px;font-weight:700;margin-top:6px">${esc(mzda)}</div>` : ''}
    ${pozn ? `<div style="color:${FARBA.text};font-size:14px;margin-top:8px">${esc(pozn)}</div>` : ''}
  </td></tr>`;
}

/* odsek textu / citát správy */
const odsek = t => `<div style="color:${FARBA.text};font-size:15px;line-height:1.55;margin-top:4px">${t}</div>`;
const citat = t => `<div style="color:${FARBA.text};font-size:15px;line-height:1.55;white-space:pre-line;border-left:3px solid ${FARBA.fialova};padding:4px 0 4px 12px;margin-top:4px">${esc(t)}</div>`;
const zlte = t => `<div style="color:${FARBA.zlta};font-size:14px;margin-top:10px">${t}</div>`;

/* celý e-mail: stitok (malý nadpis), nadpis, pod (podnadpis), telo (HTML), tlacidlo + odkaz,
   druhy (voliteľný textový odkaz pod tlačidlom), preco (prečo e-mail prišiel), pata ([[text, url], …]) */
function obal({ stitok, stitokZlty, nadpis, pod, telo, tlacidlo, odkaz, druhy, preco, pata }) {
  const odkazy = (pata || []).concat([['info@jobsy.sk', 'mailto:info@jobsy.sk']])
    .map(([t, u]) => `<a href="${u}" style="color:${FARBA.tlmena}">${esc(t)}</a>`).join(' · ');
  return `<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><title>${esc(nadpis)}</title></head>
<body style="margin:0;padding:0;background:${FARBA.pozadie}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${FARBA.pozadie}" style="background:${FARBA.pozadie}">
<tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:Arial,Helvetica,sans-serif">
<tr><td style="padding:0 4px 18px;color:${FARBA.biela};font-size:22px;font-weight:800;letter-spacing:-.5px">jobsy<span style="color:${FARBA.zlta}">.</span>sk</td></tr>
<tr><td bgcolor="${FARBA.karta}" style="background:${FARBA.karta};border:1px solid ${FARBA.okraj};border-radius:18px;padding:24px 22px">
  <div style="color:${stitokZlty ? FARBA.zlta : FARBA.tlmena};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;${stitokZlty ? 'font-weight:700;' : ''}">${esc(stitok)}</div>
  <h1 style="margin:8px 0 ${pod ? '6px' : '10px'};color:${FARBA.biela};font-size:21px;line-height:1.35">${esc(nadpis)}</h1>
  ${pod ? `<div style="color:${FARBA.tlmena};font-size:14px;margin-bottom:6px">${esc(pod)}</div>` : ''}
  ${telo}
  ${tlacidlo ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td bgcolor="${FARBA.zlta}" style="border-radius:100px">
    <a href="${odkaz}" style="display:inline-block;padding:13px 24px;color:#0A0A14;font-size:15px;font-weight:700;text-decoration:none">${esc(tlacidlo)}</a>
  </td></tr></table>` : ''}
  ${druhy ? `<div style="margin-top:12px"><a href="${druhy[1]}" style="color:${FARBA.tlmena};font-size:13px">${esc(druhy[0])}</a></div>` : ''}
</td></tr>
<tr><td style="padding:18px 6px;color:${FARBA.pata};font-size:12px;line-height:1.6">
  ${esc(preco)}<br>${odkazy}
</td></tr>
</table></td></tr></table></body></html>`;
}

/* dve tlačidlá vedľa seba (áno / nie), na úzkom displeji pod sebou */
const dvojica = (a, b) => `<div style="margin-top:12px">
    <a href="${a[1]}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 22px;border-radius:100px;background:${FARBA.zlta};color:#0A0A14;font-size:15px;font-weight:700;text-decoration:none">${esc(a[0])}</a>
    <a href="${b[1]}" style="display:inline-block;margin:0 0 8px;padding:11px 21px;border-radius:100px;border:1px solid ${FARBA.tlmena};color:${FARBA.biela};font-size:15px;font-weight:700;text-decoration:none">${esc(b[0])}</a>
  </div>`;

/* hlavičky pre „odhlásiť jedným klikom“ (Gmail, Outlook) */
const odhlasenie = url => ({ 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });

module.exports = { obal, ponuka, odsek, citat, zlte, dvojica, odhlasenie, FARBA };
