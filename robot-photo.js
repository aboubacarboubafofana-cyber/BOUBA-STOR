/* ===== ROBOT PHOTO ARTICLE v7 : force /api/img?id=ID et empêche dieu-images de remettre le logo ===== */
(function(){
  var lastTry = 0;
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }
  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    var noeuds = document.querySelectorAll('div, section, article');
    var modal = null;
    for(var i=0; i<noeuds.length; i++){
      var el = noeuds[i];
      var txt = el.textContent || '';
      if(txt.indexOf('Vendu par') > -1 && txt.length < 1200){
        var p = el;
        while(p.parentElement && p.parentElement !== document.body && p.parentElement.textContent.indexOf('Vendu par') > -1 && p.parentElement.textContent.length < 1500){
          p = p.parentElement;
        }
        modal = p;
        break;
      }
    }
    if(!modal) return;

    var imgs = modal.querySelectorAll('img');
    var cible = null;
    for(var j=0; j<imgs.length; j++){
      var im = imgs[j];
      var r = im.getBoundingClientRect();
      if(r.width >= 45 || r.height >= 45){ cible = im; break; }
    }
    if(!cible){
      var divs = modal.querySelectorAll('div');
      for(var k=0; k<divs.length; k++){
        var d = divs[k];
        var rd = d.getBoundingClientRect();
        if(rd.width > 150 && rd.height > 120 && d.querySelectorAll('button').length === 0){
          var ni = document.createElement('img');
          d.innerHTML = '';
          d.appendChild(ni);
          cible = ni;
          break;
        }
      }
    }
    if(!cible) return;

    cible.setAttribute('data-ig-keep', '1');
    cible.setAttribute('data-pid', id);
    cible.removeAttribute('data-ig-dead');
    cible.removeAttribute('data-ig-try');
    cible.setAttribute('data-ok', '1');
    cible.style.setProperty('width','100%','important');
    cible.style.setProperty('height','240px','important');
    cible.style.setProperty('max-height','260px','important');
    cible.style.setProperty('object-fit','contain','important');
    cible.style.setProperty('background','#111','important');
    cible.style.setProperty('border-radius','14px','important');
    cible.style.setProperty('opacity','1','important');
    cible.style.setProperty('visibility','visible','important');
    cible.style.setProperty('display','block','important');

    var bonneUrl = location.origin + '/api/img?id=' + encodeURIComponent(id) + '&v=' + Date.now();
    var src = cible.getAttribute('src') || '';
    var casse = (cible.complete && cible.naturalWidth === 0);

    if(src.indexOf('/api/img?id=' + encodeURIComponent(id)) < 0 || casse){
      if(Date.now() - lastTry > 1500){
        lastTry = Date.now();
        cible.onerror = function(){
          this.onerror = null;
          try{
            var a = window.__baData && window.__baData[id] && window.__baData[id].a;
            if(a && a.img && /^(https?:|data:image)/.test(a.img) && this.src !== a.img){ this.src = a.img; return; }
          }catch(e){}
          this.src = location.origin + '/icon-512.png';
        };
        cible.src = bonneUrl;
      }
    }
  }
  setInterval(corrigerPhoto, 250);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 200); });
})();
