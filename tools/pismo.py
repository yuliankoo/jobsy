import base64,io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
U=list(range(0x20,0x7f))+list(range(0xa0,0x250))+[0x259,0x2013,0x2014,0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2022,0x2026,0x20ac,0x2212,0x2192]+list(range(0x400,0x460))+[0x490,0x491]
out={}
for k,f,w in (('U8','U.ttf',800),('S5','S.ttf',500),('S6','S.ttf',600)):
    t=TTFont(f);t=instancer.instantiateVariableFont(t,{'wght':w})
    o=subset.Options();o.layout_features=['kern','liga'];o.name_IDs=[1,2];o.notdef_outline=True;o.hinting=False
    s=subset.Subsetter(o);s.populate(unicodes=U);s.subset(t)
    b=io.BytesIO();t.save(b);out[k]=base64.b64encode(b.getvalue()).decode();print(k,len(b.getvalue()))
open('/home/claude/jobsy/api/_pismo.js','w').write('/* Písma do obrázkov ponúk (Unbounded 800, Space Grotesk 500/600, licencia OFL), zmenšené na latinku a azbuku. Vytvára tools/pismo.py */\nmodule.exports = {\n'+',\n'.join(f"  {k}: '{v}'" for k,v in out.items())+'\n};\n')
