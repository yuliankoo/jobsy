const O=require('/home/claude/jobsy/api/obrazok.js');
const {text,svg,logo,karta,F}=O._;const fs=require('fs');
let s=logo(72,100,38)+text('Prekladač inzerátov',72,186,'S5',34,F.mute)+text('„Mladý dynamický kolektív“',72,300,'S5',52,'#A5A6BA');
const w=require('/tmp/ogt/node_modules/opentype.js');
s+=`<rect x="66" y="278" width="${O._.sirkaT('„Mladý dynamický kolektív“','S5',52)+12}" height="6" fill="${F.sun}"/>`;
s+=text('Starší dlho',72,410,'U8',92,F.sun,-.035)+text('nevydržali.',72,514,'U8',92,F.sun,-.035);
fs.writeFileSync('/home/claude/jobsy/og/prekladac-og.png',O.png(svg(1200,630,s)));
