/* Udalosť do kalendára (.ics) pre naplánovanú alebo skúšobnú zmenu.
   ?n=názov&od=20261224T070000Z&do=20261224T120000Z&m=miesto — nič neukladá, len zostaví súbor. */
const CAS = /^20\d{6}T\d{6}Z$/;
const cisto = (v, max) => String(v || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/https?:\/\/\S+|www\.\S+/gi, '').trim().slice(0, max);
const ics = t => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
/* riadok smie mať najviac 75 bajtov */
function zalom(r) {
  const o = []; let a = '';
  for (const z of r) { if (Buffer.byteLength(a + z) > (o.length ? 73 : 74)) { o.push(a); a = ''; } a += z; }
  o.push(a); return o.join('\r\n ');
}
module.exports = (req, res) => {
  const q = req.query || {}, od = String(q.od || ''), doo = String(q.do || ''), n = cisto(q.n, 120) || 'Zmena', m = cisto(q.m, 120);
  if (!CAS.test(od) || !CAS.test(doo) || doo <= od) {
    res.statusCode = 400; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); return res.end('Neplatný čas zmeny.');
  }
  const teraz = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const uid = require('crypto').createHash('sha256').update(n + od + doo).digest('hex').slice(0, 24);
  const r = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jobsy.sk//Zmeny//SK', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + uid + '@jobsy.sk', 'DTSTAMP:' + teraz, 'DTSTART:' + od, 'DTEND:' + doo, 'SUMMARY:' + ics(n)]
    .concat(m ? ['LOCATION:' + ics(m)] : [], ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ics(n), 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="jobsy-zmena.ics"');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(r.map(zalom).join('\r\n') + '\r\n');
};
