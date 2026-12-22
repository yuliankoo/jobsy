/* Zdieľanie: odkaz alebo obrázok. Na mobile otvorí ponuku aplikácií, na počítači skopíruje odkaz alebo stiahne súbor. */
(function(){
  function popis(b,t){(b.querySelector('[data-t]')||b).textContent=t;}
  function text(b){return (b.querySelector('[data-t]')||b).textContent;}
  function kratko(b,t,ms){var p=b._p||(b._p=text(b));popis(b,t);clearTimeout(b._c);b._c=setTimeout(function(){popis(b,p);},ms||2400);}
  function kopiruj(u,hotovo){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(hotovo,function(){stary(u,hotovo);});}else stary(u,hotovo);
  }
  function stary(u,hotovo){var i=document.createElement('textarea');i.value=u;i.style.cssText='position:fixed;opacity:0';document.body.appendChild(i);i.select();
    try{if(document.execCommand('copy'))hotovo();}catch(e){}i.remove();}
  function odkaz(b,d,t){
    if(!b)return;
    b.addEventListener('click',function(){
      if(navigator.share){navigator.share({title:d.nazov,url:d.url}).catch(function(){});return;}
      kopiruj(d.url,function(){kratko(b,t.kop);});
    });
  }
  function stiahni(f){var a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},20000);}
  /* d.url = adresa obrázka, alebo d.vytvor = funkcia, ktorá vráti Promise<Blob> */
  function obrazok(b,d,t){
    if(!b)return;var subor=null,kluc='';
    b.addEventListener('click',function(){
      var k=d.kluc?d.kluc():'';if(k!==kluc){subor=null;kluc=k;}
      if(subor){posli(subor);return;}
      var p=b._p||(b._p=text(b));clearTimeout(b._c);b.disabled=true;popis(b,t.cakaj);
      (d.vytvor?d.vytvor():fetch(d.url).then(function(r){if(!r.ok)throw 0;return r.blob();})).then(function(x){
        b.disabled=false;popis(b,p);subor=new File([x],d.subor,{type:'image/png'});posli(subor);
      }).catch(function(){b.disabled=false;kratko(b,t.chyba||'Nepodarilo sa');});
    });
    function posli(f){
      var mobil=matchMedia('(pointer:coarse)').matches;
      if(mobil&&navigator.canShare&&navigator.canShare({files:[f]})){
        navigator.share({files:[f],title:d.nazov}).catch(function(e){
          /* prehliadač chce nové ťuknutie, lebo príprava obrázka trvala dlhšie */
          if(e&&e.name==='NotAllowedError'){clearTimeout(b._c);popis(b,t.este);b._c=setTimeout(function(){popis(b,b._p);},8000);}
        });
      }else stiahni(f);
    }
  }
  /* rovnaký výpočet ako v api/_spolocne.js */
  function verzia(j){var h=7,s=[j.title,j.company_name,j.city,j.type,j.pay].map(function(x){return x==null?'':x;}).join('|');
    for(var z of s)h=(Math.imul(h,31)+z.codePointAt(0))>>>0;return h.toString(36);}
  window.JobsyZdielat={odkaz:odkaz,obrazok:obrazok,kopiruj:kopiruj,kratko:kratko,verzia:verzia};
})();
