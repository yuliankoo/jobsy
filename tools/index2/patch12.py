#!/usr/bin/env python3
"""Fajka „spravuje Jobsy tím“ pri jednotlivej ponuke (jobs.jobsy_tim) a „na faktúru“ namiesto „v hrubom“ pri živnosti.
   Spúšťa sa z koreňa projektu po patch11.py. Dá sa pustiť opakovane."""
import pathlib, re
T = {
 'sk': dict(chip='spravuje Jobsy tím', old='spravuje Jobsy', titul='Inzerát spravuje Jobsy tím',
            text='O obsah tejto ponuky sa stará Jobsy tím. Prihláška ide priamo firme. Ak máš otázku, napíš nám na info@jobsy.sk.', gr='v hrubom', fa='na faktúru'),
 'en': dict(chip='managed by the Jobsy team', old='listed by Jobsy', titul='Managed by the Jobsy team',
            text='The Jobsy team looks after this listing. Your application goes straight to the company. Questions? Email info@jobsy.sk.', gr='gross', fa='invoiced'),
 'uk': dict(chip='веде команда Jobsy', old='розміщує Jobsy', titul='Оголошення веде команда Jobsy',
            text='За зміст цієї вакансії відповідає команда Jobsy. Ваш відгук іде безпосередньо компанії. Є запитання? Пишіть на info@jobsy.sk.', gr='брутто', fa='за рахунком'),
}
def q(t): return "'" + t.replace("'", "\\'") + "'"
for f, L in (('ponuky.html', 'sk'), ('ponuky-en.html', 'en'), ('ponuky-ua.html', 'uk')):
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8'); t = T[L]
    if 'jobsy_tim' in s: print(f, 'uz je'); continue
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:110]); s = s.replace(a, b)
    r('var TX={', 'var TX={tmT:' + q(t['titul']) + ',tmX:' + q(t['text']) + ',faktura:' + q(t['fa']) + ',')
    s, n = re.subn(r'jChip:(["\'])' + re.escape(t['old']) + r'\1', lambda m: 'jChip:' + q(t['chip']), s); assert n == 1, f
    r('vek:+r.od_veku||0,', 'vek:+r.od_veku||0,tim:!!r.jobsy_tim,')
    r('function over(j){return j&&j.companyId?OVERENE[j.companyId]||null:null;}',
      '/* fajka pri ponuke má prednosť pred odznakom firmy */\nfunction over(j){var o=j&&j.companyId?OVERENE[j.companyId]||null:null;return j&&j.tim&&!(o&&o.j)?{j:true,tim:true,firma:o}:o;}')
    r("  if(o&&o.j)return '<div class=\"garant ver\">", "  var bez='<div class=\"safe\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 3.5 2.8 19.5h18.4z\"/><path d=\"M12 10v4.2M12 17.1v.1\"/></svg><div><b>'+TX.sTitle+'</b><p>'+TX.sText+'</p></div></div>';\n  if(o&&o.j)return '<div class=\"garant ver\">")
    r("<b>'+TX.jTitle+'</b><p>'+TX.jText+'</p></div></div>';", "<b>'+(o.tim?TX.tmT:TX.jTitle)+'</b><p>'+(o.tim?TX.tmX:TX.jText)+'</p></div></div>'+(o.tim&&!o.firma?bez:'');")
    r("<em>" + t['gr'] + "</em></div>'", "<em>'+(/živnos|contractor/i.test(j.type||'')?TX.faktura:'" + t['gr'] + "')+'</em></div>'")
    p.write_text(s, encoding='utf-8'); print(f, 'ok')
for f, L in (('index.html', 'sk'), ('index-en.html', 'en'), ('index-ua.html', 'uk')):
    p = pathlib.Path(f); s = p.read_text(encoding='utf-8'); t = T[L]
    if 'jobsy_tim' in s: print(f, 'uz je'); continue
    def r(a, b, n=1):
        global s
        assert s.count(a) == n, (f, s.count(a), a[:110]); s = s.replace(a, b)
    r('if(j.company_id)el.dataset.c=j.company_id;', "if(j.company_id)el.dataset.c=j.company_id;if(j.jobsy_tim)el.dataset.m='1';")
    r("    if(!OVERENE[el.dataset.c]||el.querySelector('.vb'))return;", "    var o=el.dataset.m?{j:true}:OVERENE[el.dataset.c];\n    if(!o||el.querySelector('.vb'))return;")
    r("var t=OVERENE[el.dataset.c].j?" + q(t['old']) + ":", "var t=o.j?" + q(t['chip']) + ":")
    z = "/živnos|contractor/i.test(j.type||'')?"
    r("<em>" + t['gr'] + "</em></div>'", "<em>'+(" + z + q(t['fa']) + ":" + q(t['gr']) + ")+'</em></div>'")
    r("<small>'+TX.g+'</small>", "<small>'+(" + z + q(t['fa']) + ":TX.g)+'</small>")
    p.write_text(s, encoding='utf-8'); print(f, 'ok')
