/* Mzda — rovnaké pravidlá ako na webe (ponuky.html). Vygenerované, neupravovať ručne. */
var MZDA=(function(){
  var EN=false;
  var J=EN?{mes:'€ / mo',h:'€ / h',den:'€ / day',jedn:'€ one-off'}
          :{mes:'€ / mes',h:'€ / h',den:'€ / deň',jedn:'€ jednorazovo'};
  var N='(\\d(?:[\\d.,]|\\s(?=\\d))*)';
  var EUR='(?:€|eur(?:o|a|ov|um|s)?(?![a-z]))';
  var RE_RNG=new RegExp(N+'\\s*'+EUR+'?\\s*(?:-|–|—|až|do|to)\\s*'+N+'\\s*'+EUR,'i');
  var RE_ONE=new RegExp(N+'\\s*'+EUR,'i');
  var RE_PRE=new RegExp(EUR+'\\s*'+N,'i');
  var RE_HOLE=/^\s*(od|from)?\s*(\d(?:[\d.,]|\s(?=\d))*)\s*(?:(?:-|–|—|až|do)\s*(\d(?:[\d.,]|\s(?=\d))*))?\s*((?:\/|za |na |per ).*)?$/i;
  var KONIEC='(?=[\\s,.;:)!+]|$)';
  var RE_H=new RegExp('\\/\\s*h'+KONIEC+'|(?:^|[\\s\\/])(?:h|hod\\.?|hodin\\S*|hour\\S*|hr)'+KONIEC,'i');
  var RE_D=new RegExp('\\/\\s*d'+KONIEC+'|(?:^|[\\s\\/])(?:de[nň]|denne|day|daily|smenu|zmenu|shift)'+KONIEC,'i');
  var RE_M=new RegExp('\\/\\s*m'+KONIEC+'|(?:^|[\\s\\/])(?:mes\\.?|mesiac\\S*|mesa[cč]\\S*|month\\S*|mo)'+KONIEC,'i');
  var RE_X=/jednoraz|za projekt|one-off|one off|fixn/i;
  var SLOVA=EN?{provizia:'commission','provízia':'commission',provizie:'commission','provízie':'commission',
      priplatky:'bonuses','príplatky':'bonuses',bonus:'bonus',bonusy:'bonuses','prémie':'bonuses',premie:'bonuses',
      tringelty:'tips',dyskreccie:'tips'}
    :{provizia:'provízia',provizie:'provízie',priplatky:'príplatky',premie:'prémie',odmeny:'odmeny'};
  function cislo(s){
    s=String(s==null?'':s).replace(/[\s ]/g,'');
    if(!s)return null;
    if(/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s))s=s.replace(/\./g,'');
    else if(/^\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,'');
    s=s.replace(',','.');
    if(!/^\d+(\.\d+)?$/.test(s))return null;
    var n=parseFloat(s);return isFinite(n)&&n>0?n:null;
  }
  function pekne(n){
    if(n==null)return '';
    var c=Math.floor(n+1e-9),d=Math.round((n-c)*100);
    if(d>=100){c++;d=0;}
    var s=String(c).replace(/\B(?=(\d{3})+(?!\d))/g,EN?',':' ');
    return d?s+(EN?'.':',')+(d<10?'0':'')+d:s;
  }
  function jednotka(t){
    t=String(t||'');
    if(RE_X.test(t))return 'jedn';
    if(RE_H.test(t))return 'h';
    if(RE_D.test(t))return 'den';
    if(RE_M.test(t))return 'mes';
    return '';
  }
  function doplnok(t){
    var m=String(t||'').match(/\+\s*([^\s+,;.()]{3,14})/);
    if(!m)return '';
    var w=m[1].toLowerCase();
    return SLOVA[w]||w;
  }
  function rozober(p){
    var t=String(p==null?'':p).replace(/\s+/g,' ').trim();
    if(!t)return null;
    var m,a=null,b=null,i=0,len=0,odp=false;
    if((m=t.match(RE_RNG))){a=cislo(m[1]);b=cislo(m[2]);i=m.index;len=m[0].length;}
    else if((m=t.match(RE_ONE))||(m=t.match(RE_PRE))){a=cislo(m[1]);i=m.index;len=m[0].length;}
    else if((m=t.match(RE_HOLE))){a=cislo(m[2]);b=m[3]?cislo(m[3]):null;odp=!!m[1];
      i=0;len=t.length-(m[4]||'').length;}
    if(!a)return null;
    if(b&&b<=a)b=null;
    var pred=t.slice(0,i).toLowerCase(),po=t.slice(i+len,i+len+44);
    if(!b&&/(^|\s)(od|from|min\.?|minim\S*)\s*$/.test(pred))odp=true;
    var j=jednotka(po)||(t.length<=44?jednotka(t):'');
    return {od:a,do:b,j:j,dop:doplnok(t),odp:odp&&!b,pu:/pln\S{0,3}\s+[úu]v[äa]z|full.?time/i.test(t)};
  }
  function zloz(x){
    var s=(x.odp?(EN?'from ':'od '):'')+pekne(x.od)+(x.do?' – '+pekne(x.do):'')+' '+(x.j?J[x.j]:'€');
    if(x.dop)s+=' + '+String(x.dop).slice(0,14);
    if(x.pu&&x.j==='mes')s+=EN?' (full-time)':' (plný úväzok)';
    return s;
  }
  function kratko(p){
    var x=rozober(p);
    if(x)return zloz(x);
    var t=String(p==null?'':p).replace(/\s+/g,' ').trim();
    if(!t)return '';
    if(/z[áa]kon|tar[íi]f|stupnic|nariaden|tabu[lľ]|pay scale/i.test(t))
      return EN?'per public pay scale':'podľa platových tabuliek';
    if(t.length<=24)return t;
    return t.slice(0,23).replace(/[\s,.;:–-]+\S*$/,'')+'…';
  }
  /* celý pôvodný text — len keď hovorí viac než krátky zápis */
  function plne(p){
    var t=String(p==null?'':p).replace(/\s+/g,' ').trim();
    if(/^(od )?[\d\s,.–-]+€ \/ mes \(plný úväzok\)$/.test(t))return '';
    return t.length>30&&t!==kratko(t).replace(/\s+/g,' ')?t:'';
  }
  /* hodinový ekvivalent — na radenie ponúk podľa mzdy (mesiac ≈ 173,3 h, deň = 8 h) */
  function naHodinu(p){
    var x=rozober(p);
    if(!x||x.j==='jedn')return -1;
    var v=x.do?(x.od+x.do)/2:x.od,j=x.j||(v<40?'h':v<300?'den':'mes');
    return j==='h'?v:j==='den'?v/8:v/173.3;
  }
  return {rozober:rozober,zloz:zloz,kratko:kratko,plne:plne,pekne:pekne,cislo:cislo,naHodinu:naHodinu,J:J};
})();
module.exports=MZDA;
