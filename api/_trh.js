/* Mzda v porovnaní — rovnaké čísla ako na webe (ponuky.html). Vygenerované, neupravovať ručne. */
var MZDA = require('./_mzda');
/* ===== TRH — mzda v porovnaní s trhom (len overené čísla, nič odhadované) =====
   Minimálna mzda: nariadenie vlády SR č. 245/2025 Z. z. (rok 2026),
                   oznámenie MPSVR SR č. 232/2026 Z. z. (rok 2027).
   Priemerné mzdy: Štatistický úrad SR, priemerná nominálna mesačná mzda
                   za rok 2025 (zverejnené 3. 3. 2026). Kraje a odvetvia len tie,
                   ktoré ŠÚ SR v správe uviedol presne — ostatné nedopĺňame. */
var TRH=(function(){
  var MIN=[{od:'2026-01-01',rok:2026,mes:915,h:5.259},{od:'2027-01-01',rok:2027,mes:972,h:5.586}];
  var PR={rok:2025,sr:1620,
    kraj:{'Bratislava':[1949,'Bratislavský kraj','Bratislava Region','Братиславський край'],
          'Trenčín':[1522,'Trenčiansky kraj','Trenčín Region','Тренчинський край'],
          'Prešov':[1285,'Prešovský kraj','Prešov Region','Пряшівський край']},
    odv:{'Gastro':[969,'ubytovanie a stravovanie','accommodation and food services','готельно-ресторанна сфера'],
         'Výroba':[1743,'priemysel','industry','промисловість'],
         'Predaj':[1518,'obchod','retail and wholesale','торгівля']}};
  function minimum(d){
    var iso=(d||new Date()).toISOString().slice(0,10),m=MIN[0];
    MIN.forEach(function(x){if(x.od<=iso)m=x;});
    return m;
  }
  /* vráti riadky porovnania alebo null, keď porovnanie nedáva zmysel */
  function porovnaj(j,d){
    if(!j||!j.pay)return null;
    var typ=String(j.type||'');
    if(/živnos|contractor/i.test(typ))return null;
    var x=MZDA.rozober(j.pay);if(!x)return null;
    var jed=x.j||(x.od>=300?'mes':x.od<40?'h':'');
    var skr=/skrát|part/i.test(typ),brig=/brig|temporary|stáž|intern/i.test(typ);
    var m=minimum(d),stred=x.do?(x.od+x.do)/2:x.od,r=[];
    if(jed==='h'){
      r.push({k:'min',ref:m.h,v:x.od,rok:m.rok});
    }else if(jed==='mes'&&!skr&&!brig){
      r.push({k:'min',ref:m.mes,v:x.od,rok:m.rok});
      r.push({k:'sr',ref:PR.sr,v:stred});
      var kr=PR.kraj[j.city];if(kr)r.push({k:'kraj',ref:kr[0],v:stred,n:kr});
      var ov=PR.odv[j.cat];if(ov)r.push({k:'odv',ref:ov[0],v:stred,n:ov});
    }else return null;
    r.forEach(function(z){z.p=Math.round((z.v-z.ref)/z.ref*100);});
    return {jed:jed,rows:r,rozp:!!x.do,stred:stred,min:m,podMin:r[0].v<r[0].ref};
  }
  function html(j,EN){
    var c=porovnaj(j);if(!c)return '';
    var UK=EN==='uk',NI=UK?3:EN?2:1;
    var eu=function(v,h){return (h?String(v.toFixed(2)).replace('.',EN&&!UK?'.':','):MZDA.pekne(Math.round(v)))+' €'+(h?(UK?'/год':'/h'):'');};
    var L=UK?{t:'Зарплата в порівнянні',s:'Як ця вакансія виглядає порівняно з офіційними даними',
        min:'Мінімальна зарплата {r}',minh:'Мінімальна погодинна ставка {r}',sr:'Середня зарплата у Словаччині (2025)',
        kraj:'Середня — {n} (2025)',odv:'Середня в галузі «{n}» (2025)',
        cmp:'Порівнюємо: {v}',mid:'середина діапазону',
        warn:'Сума нижча за мінімальну зарплату, встановлену законом. І за трудовим договором, і за угодою (dohoda) роботодавець має платити щонайменше мінімум.',
        src:'Середню зарплату підвищують високі доходи — більшість людей заробляє менше за середню. Джерело: Статистичне управління Словаччини (2025 рік); мінімальна зарплата: Міністерство праці Словаччини.'}
      :EN?{t:'Pay compared',s:'How this offer compares with official figures',
        min:'Minimum wage {r}',minh:'Minimum hourly wage {r}',sr:'Average wage in Slovakia (2025)',
        kraj:'Average, {n} (2025)',odv:'Average in {n} (2025)',
        cmp:'Compared: {v}',mid:'middle of the range',
        warn:'This is below the legal minimum wage. For employment or a work agreement (dohoda) the employer must pay at least the minimum.',
        src:'Averages are pushed up by high earners — most people earn less than the average. Sources: Statistical Office of the SR (year 2025); minimum wage: Ministry of Labour of the SR.'}
      :{t:'Mzda v porovnaní',s:'Ako je na tom ponuka oproti oficiálnym číslam',
        min:'Minimálna mzda {r}',minh:'Minimálna hodinová mzda {r}',sr:'Priemerná mzda v SR (2025)',
        kraj:'Priemer – {n} (2025)',odv:'Priemer v odvetví {n} (2025)',
        cmp:'Porovnávame: {v}',mid:'stred rozpätia',
        warn:'Suma je pod zákonnou minimálnou mzdou. Pri pracovnom pomere aj dohode musí firma platiť aspoň minimum.',
        src:'Priemer zvyšujú vysoké platy — väčšina ľudí zarába menej ako priemer. Zdroj: Štatistický úrad SR (rok 2025), minimálna mzda: MPSVR SR.'};
    var h=c.jed==='h';
    var rows=c.rows.map(function(z){
      var lab=z.k==='min'?(h?L.minh:L.min).replace('{r}',z.rok):z.k==='sr'?L.sr:(z.k==='kraj'?L.kraj:L.odv).replace('{n}',z.n[NI]);
      var cls=z.k==='min'?(z.v<z.ref?'bad':'ok'):(z.p>=0?'ok':'lo');
      var p=(z.p>0?'+':z.p<0?'−':'±')+Math.abs(z.p)+' %';
      return '<div class="trh-r '+cls+'"><span class="trh-l">'+lab+'</span><span class="trh-v">'+eu(z.ref,h)+'</span><span class="trh-p">'+p+'</span></div>';
    }).join('');
    var cmpV=eu(h?c.rows[0].v:c.stred,h)+(c.rozp&&!h?' ('+L.mid+')':'');
    return '<div class="trh"><div class="trh-h"><b>'+L.t+'</b><span>'+L.s+'</span></div>'+
      '<div class="trh-c">'+L.cmp.replace('{v}','<b>'+cmpV+'</b>')+'</div>'+rows+
      (c.podMin?'<p class="trh-warn">'+L.warn+'</p>':'')+'<p class="trh-src">'+L.src+'</p></div>';
  }
  return {MIN:MIN,PR:PR,minimum:minimum,porovnaj:porovnaj,html:html};
})();
module.exports = TRH;
