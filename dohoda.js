/* Kontrola dohody pred podpisom — /dohoda
   Odškrtnuté body zostávajú len v prehliadači. Čo nie je odškrtnuté, z toho je hotová správa pre firmu (vždy po slovensky). */
(function(){
var L=(function(){try{var q=new URLSearchParams(location.search).get('lang');if(/^(sk|en|uk)$/.test(q||''))return q;q=localStorage.getItem('jobsy_lang');if(/^(sk|en|uk)$/.test(q||''))return q;}catch(e){}return 'sk';})();
var ROK=new Date().getFullYear(),MIN=ROK>2026?['2027','5,586']:['2026','5,259'];
var TYPY=['dobps','dopc','dovp','sezon'];
var T={
sk:{lang:'sk',titul:'Čo skontrolovať v dohode pred podpisom | Jobsy.sk',ponuky:'Ponuky',cta:'Vytvoriť profil',firmy:'Pre firmy',kick:'Pred podpisom',h:'Pozri si dohodu, <span class="hl">kým ju podpíšeš.</span>',
  p:'Prejdi si body podľa typu dohody. Čo v nej nenájdeš, z toho ti pripravíme otázky pre firmu.',typL:'Akú dohodu ti dali?',typ:['Brigádnická práca študentov','Pracovná činnosť','Vykonanie práce','Sezónna práca'],
  sek:['Čo má byť na papieri','Peniaze','Zmeny a hodiny'],pred:'Prejdené',hot:'Všetko máš prejdené.',hotP:'Dohodu si odfoť alebo odlož. Zmeny si potom zapisuj v Peňaženke brigádnika.',
  ot:'Na čo sa spýtať firmy',otP:'Tieto body si zatiaľ neodškrtol(a).',otN:'K bodom, ktoré ostali, sa firmy pýtať netreba. Over si ich sám alebo sama.',kop:'Skopírovať správu',kopH:'Skopírované',kopCh:'Text označ a skopíruj ručne.',pen:'Otvoriť peňaženku',znova:'Začať odznova',
  sprava:'Správa je po slovensky, aby jej firma rozumela.',zdr:'Zdroje: ',zdrP:'Stránka je pomôcka, nie právna rada. S problémom sa obráť na inšpektorát práce, poradí ti zadarmo.',
  fk:'Práca so mzdou pri každej ponuke.'},
en:{lang:'en',titul:'What to check in your work agreement before signing | Jobsy.sk',ponuky:'Jobs',cta:'Create a profile',firmy:'For companies',kick:'Before you sign',h:'Read the agreement <span class="hl">before you sign it.</span>',
  p:'Go through the points for your type of agreement. Whatever is missing, we turn into questions for the company.',typL:'Which agreement did you get?',typ:['Student agreement (DoBPŠ)','Work activity (DoPČ)','Work performance (DoVP)','Seasonal work'],
  sek:['What must be on paper','Money','Shifts and hours'],pred:'Checked',hot:'You’ve checked everything.',hotP:'Take a photo of the agreement or keep it safe. Then log your shifts in the Side-job wallet.',
  ot:'What to ask the company',otP:'You haven’t ticked these points yet.',otN:'The remaining points are for you to check, no need to ask the company.',kop:'Copy the message',kopH:'Copied',kopCh:'Select the text and copy it manually.',pen:'Open the wallet',znova:'Start again',
  sprava:'The message is in Slovak so the company understands it.',zdr:'Sources: ',zdrP:'This page is a helper, not legal advice. If there is a problem, contact the Labour Inspectorate, their advice is free.',
  fk:'Jobs with the pay on every offer.'},
uk:{lang:'uk',titul:'Що перевірити в угоді перед підписом | Jobsy.sk',ponuky:'Вакансії',cta:'Створити профіль',firmy:'Для компаній',kick:'Перед підписом',h:'Прочитайте угоду, <span class="hl">перш ніж підписати.</span>',
  p:'Перевірте пункти для вашого типу угоди. З того, чого бракує, ми складемо запитання до компанії.',typL:'Яку угоду вам дали?',typ:['Студентська (DoBPŠ)','Про трудову діяльність (DoPČ)','Про виконання роботи (DoVP)','Сезонна робота'],
  sek:['Що має бути на папері','Гроші','Зміни та години'],pred:'Перевірено',hot:'Ви все перевірили.',hotP:'Сфотографуйте угоду або збережіть її. Потім записуйте зміни в Гаманці підробітку.',
  ot:'Що запитати в компанії',otP:'Ці пункти ще не позначені.',otN:'Пункти, що залишилися, перевірте самі, компанію питати не потрібно.',kop:'Скопіювати повідомлення',kopH:'Скопійовано',kopCh:'Виділіть текст і скопіюйте вручну.',pen:'Відкрити гаманець',znova:'Почати знову',
  sprava:'Повідомлення словацькою, щоб компанія його зрозуміла.',zdr:'Джерела: ',zdrP:'Ця сторінка лише допомагає, це не юридична консультація. Якщо є проблема, зверніться до інспекції праці, консультація безкоштовна.',
  fk:'Робота із зарплатою в кожній вакансії.'}};
/* k: kľúč, s: sekcia, t: pre ktoré typy (bez = všetky), q: otázka pre firmu (bez = over si sám) */
var B=[
{k:'kus',s:0,q:'Dostanem jeden podpísaný kus dohody?',
 sk:['Dohoda je písomná a jeden kus ostane mne','Bez papiera je dohoda neplatná. Jeden kus ti firma musí dať.'],
 en:['The agreement is in writing and I keep one copy','Without paper the agreement is invalid. The company must give you one copy.'],
 uk:['Угода письмова, і один примірник залишається мені','Без паперу угода недійсна. Один примірник компанія мусить віддати вам.']},
{k:'praca',s:0,t:['dobps','dopc','sezon'],q:'Bude v dohode napísané, akú prácu budem robiť?',
 sk:['Je v nej napísané, čo budem robiť','Podľa toho vieš, čo od teba firma môže chcieť.'],
 en:['It says what work I’ll do','That tells you what the company can ask of you.'],
 uk:['У ній написано, що я робитиму','Так ви знаєте, чого компанія може від вас вимагати.']},
{k:'uloha',s:0,t:['dovp'],q:'Bude v dohode presne napísaná úloha, ktorú mám urobiť, a dokedy?',
 sk:['Je v nej presná úloha a termín','Táto dohoda platí na jednu úlohu s výsledkom. Keď ju v termíne neurobíš, firma môže odstúpiť.'],
 en:['It names the exact task and the deadline','This agreement covers one task with a result. If you miss the deadline, the company can withdraw.'],
 uk:['У ній є точне завдання і термін','Ця угода на одне завдання з результатом. Якщо не виконати його вчасно, компанія може відмовитися від угоди.']},
{k:'rozsah',s:0,q:'Aký rozsah hodín bude v dohode?',
 r:{dobps:['Najviac 20 hodín týždenne v priemere.','At most 20 hours a week on average.','Щонайбільше 20 годин на тиждень у середньому.'],
    dopc:['Najviac 10 hodín týždenne.','At most 10 hours a week.','Щонайбільше 10 годин на тиждень.'],
    dovp:['Najviac 350 hodín za rok u jednej firmy.','At most 350 hours a year for one company.','Щонайбільше 350 годин на рік в одній компанії.'],
    sezon:['Najviac 520 hodín za rok u jednej firmy.','At most 520 hours a year for one company.','Щонайбільше 520 годин на рік в одній компанії.']},
 sk:['Je v nej počet hodín',''],en:['It states the number of hours',''],uk:['У ній указано кількість годин','']},
{k:'doba',s:0,q:'Od kedy do kedy bude dohoda platiť?',
 r:{dobps:['Najviac na 12 mesiacov. Potom treba novú.','12 months at most, then you need a new one.','Щонайбільше на 12 місяців, потім потрібна нова.'],
    dopc:['Najviac na 12 mesiacov. Potom treba novú.','12 months at most, then you need a new one.','Щонайбільше на 12 місяців, потім потрібна нова.'],
    dovp:['Najviac na 12 mesiacov. Potom treba novú.','12 months at most, then you need a new one.','Щонайбільше на 12 місяців, потім потрібна нова.'],
    sezon:['Najviac na 8 mesiacov.','8 months at most.','Щонайбільше на 8 місяців.']},
 sk:['Je v nej, od kedy do kedy platí',''],en:['It states the start and end date',''],uk:['У ній указано, з якого і до якого дня вона діє','']},
{k:'skor',s:0,q:'Prihlásite ma do Sociálnej poisťovne ešte pred prvou zmenou?',
 sk:['Podpisujem pred prvou zmenou','Firma ťa musí prihlásiť do Sociálnej poisťovne skôr, ako začneš.'],
 en:['I sign before my first shift','The company must register you with Sociálna poisťovňa before you start.'],
 uk:['Я підписую до першої зміни','Компанія мусить зареєструвати вас у Sociálna poisťovňa до початку роботи.']},
{k:'status',s:0,t:['dobps'],
 sk:['Mám potvrdenie o štúdiu','Patrí k dohode. Po maturite alebo štátniciach stačí do 31. októbra doklad o skončení.'],
 en:['I have a confirmation of study','It is part of the agreement. After your final exams, proof of graduation is enough until 31 October.'],
 uk:['У мене є довідка про навчання','Вона є частиною угоди. Після випускних іспитів до 31 жовтня досить документа про закінчення.']},
{k:'prazdne',s:0,
 sk:['Nie sú v nej prázdne miesta','Prázdny riadok sa dá dopísať aj po tvojom podpise.'],
 en:['There are no blank spaces','A blank line can be filled in after you sign.'],
 uk:['У ній немає порожніх місць','Порожній рядок можна заповнити й після вашого підпису.']},
{k:'odmena',s:1,q:'Aká bude hodinovka v hrubom a bude napísaná v dohode?',
 sk:['Je v nej moja odmena v hrubom','V roku '+MIN[0]+' najmenej '+MIN[1]+' € na hodinu.'+(ROK<2027?' Od januára 2027 najmenej 5,586 €.':'')],
 en:['It states my gross pay','At least €'+MIN[1].replace(',','.')+' an hour in '+MIN[0]+'.'+(ROK<2027?' From January 2027 at least €5.586.':'')],
 uk:['У ній указано мою оплату брутто','У '+MIN[0]+' році щонайменше '+MIN[1]+' € за годину.'+(ROK<2027?' Із січня 2027 року щонайменше 5,586 €.':'')]},
{k:'vyplata',s:1,q:'Kedy a ako príde výplata?',
 r:{dovp:['Pri tejto dohode po dokončení práce. Dá sa dohodnúť aj po častiach.','With this agreement after the work is finished. You can agree on instalments.','За цією угодою після завершення роботи. Можна домовитися про частини.']},
 sk:['Viem, kedy príde výplata','Najneskôr do konca nasledujúceho mesiaca. Firma ti dá aj výplatnú pásku.'],
 en:['I know when I’ll be paid','By the end of the following month at the latest. You also get a payslip.'],
 uk:['Я знаю, коли буде зарплата','Щонайпізніше до кінця наступного місяця. Компанія також дає розрахунковий листок.']},
{k:'priplatky',s:1,q:'Aké príplatky dostanem za sobotu, nedeľu, sviatok a noc?',
 sk:['Poznám príplatky za víkend a noc','Z minimálnej hodinovej mzdy: sobota 50 %, nedeľa 100 %, sviatok 100 %, noc od 22:00 do 6:00 40 %.'],
 en:['I know the weekend and night bonuses','Based on the minimum hourly wage: Saturday 50%, Sunday 100%, public holiday 100%, night from 10 pm to 6 am 40%.'],
 uk:['Я знаю доплати за вихідні та ніч','Від мінімальної погодинної оплати: субота 50 %, неділя 100 %, свято 100 %, ніч із 22:00 до 6:00 40 %.']},
{k:'ulava',s:1,t:['dobps'],
 sk:['Odvodovú úľavu mám len u jednej firmy','Dá sa uplatniť naraz len na jednu dohodu. Druhá firma ti strhne odvody.'],
 en:['I use the contribution relief at one company only','It applies to one agreement at a time. A second company will deduct contributions.'],
 uk:['Пільгу на внески я маю лише в одній компанії','Її можна застосувати лише до однієї угоди. Друга компанія відрахує внески.']},
{k:'dan',s:1,
 sk:['Vyhlásenie na daň podpisujem len u jednej firmy','Vďaka nemu ti z malej brigády nestrhnú daň. U dvoch naraz nesmie byť.'],
 en:['I sign the tax declaration at one company only','It means no tax is taken from a small job. You can’t have it at two companies at once.'],
 uk:['Податкову заяву я підписую лише в одній компанії','Завдяки їй із невеликого підробітку не утримують податок. У двох компаніях одночасно не можна.']},
{k:'vopred',s:2,q:'V ktoré dni a hodiny ma môžete zavolať do práce a ako dlho vopred mi dáte vedieť?',
 sk:['Viem, ako dopredu mi povedia zmenu','Najmenej 24 hodín vopred. Keď ju firma zruší neskoro, patrí ti aspoň 30 % odmeny. Neplatí to, ak robíš v priemere najviac 3 hodiny týždenne.'],
 en:['I know how far ahead they’ll tell me about a shift','At least 24 hours ahead. If the company cancels late, you’re owed at least 30% of the pay. This doesn’t apply if you work 3 hours a week or less on average.'],
 uk:['Я знаю, за скільки часу мене попередять про зміну','Щонайменше за 24 години. Якщо компанія скасує зміну пізно, вам належить щонайменше 30 % оплати. Не діє, якщо ви працюєте в середньому не більше 3 годин на тиждень.']},
{k:'prest',s:2,q:'Kedy budem mať pri dlhšej zmene prestávku?',
 sk:['Viem, kedy mám prestávku','Pri zmene dlhšej ako 6 hodín najmenej 30 minút. Zmena môže mať najviac 12 hodín, do 18 rokov 8.'],
 en:['I know when my break is','At least 30 minutes for a shift longer than 6 hours. A shift can last 12 hours at most, 8 if you’re under 18.'],
 uk:['Я знаю, коли в мене перерва','Щонайменше 30 хвилин, якщо зміна довша за 6 годин. Зміна триває щонайбільше 12 годин, до 18 років 8.']},
{k:'koniec',s:2,t:['dobps','dopc','sezon'],
 sk:['Viem, ako dohodu skončím','Stačí písomná výpoveď bez dôvodu. Výpovedná doba je 15 dní.'],
 en:['I know how to end the agreement','A written notice without giving a reason is enough. The notice period is 15 days.'],
 uk:['Я знаю, як припинити угоду','Досить письмового повідомлення без причини. Строк попередження 15 днів.']}
];
var t=T[L],I=L==='en'?1:L==='uk'?2:0,$=function(i){return document.getElementById(i);},TYP='dobps',M={};
try{var q=new URLSearchParams(location.search).get('typ');if(TYPY.indexOf(q)>=0)TYP=q;else{q=localStorage.getItem('jobsy_dohoda_typ');if(TYPY.indexOf(q)>=0)TYP=q;}}catch(e){}
function nacitaj(){M={};try{(JSON.parse(localStorage.getItem('jobsy_dohoda_'+TYP))||[]).forEach(function(k){M[k]=1;});}catch(e){}}
function uloz(){try{localStorage.setItem('jobsy_dohoda_typ',TYP);localStorage.setItem('jobsy_dohoda_'+TYP,JSON.stringify(Object.keys(M).filter(function(k){return M[k];})));}catch(e){}}
function body(){return B.filter(function(b){return !b.t||b.t.indexOf(TYP)>=0;});}
function preco(b){return (b.r&&b.r[TYP]?b.r[TYP][I]:b[L][1]).replace(/(\d) (€|%|hod|hou|год)/g,'$1\u00a0$2');}
var FAJ='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function kresli(){
  $('typy').innerHTML=TYPY.map(function(k,i){return '<button type="button" role="radio" aria-checked="'+(k===TYP)+'" class="'+(k===TYP?'on':'')+'" data-t="'+k+'">'+t.typ[i]+'</button>';}).join('');
  $('zoz').innerHTML=t.sek.map(function(n,i){var x=body().filter(function(b){return b.s===i;});
    return '<h2>'+n+'</h2><ul class="bd">'+x.map(function(b){return '<li><label><input type="checkbox" data-k="'+b.k+'"'+(M[b.k]?' checked':'')+'><i>'+FAJ+'</i><span><b>'+b[L][0]+'</b><small>'+preco(b)+'</small></span></label></li>';}).join('')+'</ul>';}).join('');
  stav();
}
function sprava(){var o=body().filter(function(b){return !M[b.k]&&b.q;}).map(function(b){return b.q;});
  return o.length?'Dobrý deň, pred podpisom dohody sa chcem spýtať:\n\n'+o.map(function(x,i){return (o.length>1?(i+1)+'. ':'')+x;}).join('\n')+'\n\nĎakujem.':'';}
function stav(){
  var b=body(),h=b.filter(function(x){return M[x.k];}).length,n=b.length,s=sprava();
  $('poc').textContent=h+' / '+n;$('pas').style.width=Math.round(h/n*100)+'%';
  $('hot').hidden=h<n;$('otz').hidden=h===n;$('otP').textContent=s?t.otP:t.otN;$('txt').hidden=!s;$('txt').textContent=s;$('kop').hidden=!s;$('jaz').hidden=!s||L==='sk';$('zno').hidden=!h;
}
function texty(){
  document.documentElement.lang=t.lang;document.title=t.titul;
  [].forEach.call(document.querySelectorAll('[data-x]'),function(e){var v=t[e.dataset.x];if(v!==undefined)e[/^h$/.test(e.dataset.x)?'innerHTML':'textContent']=v;});
  [].forEach.call(document.querySelectorAll('.jz button'),function(b){b.classList.toggle('on',b.dataset.l===L);b.setAttribute('aria-pressed',b.dataset.l===L);});
  $('nPon').href=L==='en'?'ponuky-en.html':L==='uk'?'ponuky-ua.html':'ponuky.html';$('nLog').href=L==='en'?'/index-en.html':L==='uk'?'/index-ua.html':'/';
  $('nCta').href='app.html?lang='+L+'&ucet=novy';$('pen').href='app.html?tab=penazenka&lang='+L;
}
$('typy').addEventListener('click',function(e){var b=e.target.closest('[data-t]');if(!b)return;TYP=b.dataset.t;nacitaj();uloz();kresli();var n=$('typy').querySelector('.on');if(n)n.focus({preventScroll:true});});
$('zoz').addEventListener('change',function(e){var k=e.target.dataset.k;if(!k)return;M[k]=e.target.checked?1:0;uloz();stav();});
$('zno').addEventListener('click',function(){M={};uloz();kresli();});
$('kop').addEventListener('click',function(){var b=this,n=function(x){b.textContent=x;setTimeout(function(){b.textContent=t.kop;},2200);};
  (navigator.clipboard?navigator.clipboard.writeText(sprava()):Promise.reject()).then(function(){n(t.kopH);},function(){n(t.kopCh);});});
document.querySelector('.jz').addEventListener('click',function(e){var b=e.target.closest('[data-l]');if(!b||b.dataset.l===L)return;L=b.dataset.l;t=T[L];I=L==='en'?1:L==='uk'?2:0;
  try{localStorage.setItem('jobsy_lang',L);var u=new URL(location.href);if(L==='sk')u.searchParams.delete('lang');else u.searchParams.set('lang',L);history.replaceState(null,'',u.pathname+u.search);}catch(x){}
  texty();kresli();});
nacitaj();texty();kresli();
})();
