/* ===== ROBOT PHOTO ARTICLE v8 : utilise /api/img?id=ID et ne met JAMAIS le logo ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // 1. Trouver la fiche produit (contenant "Vendu par")
    var tous = document.querySelectorAll('div, section, article');
    var modal = null;
    for(var i=0;i<tous.length;i++){
      var el = tous[i];
      var txt = el.textContent || '';
      if(txt.indexOf('Vendu par') > -1 && txt.length < 1400){
        modal = el;
        // remonter jusqu'au conteneur qui a les boutons "Ajouter au panier"
        while(modal.parentElement && modal.parentElement !== document.body &&
              modal.textContent.length < 1400 && modal.parentElement.textContent.indexOf('Ajouter au panier') > -1){
          modal = modal.parentElement;
        }
        break;
      }
    }
    if(!modal) return;

    // 2. Trouver la grande image (pas le petit X ni le logo du header)
    var imgs = modal.querySelectorAll('img');
    var cible = null;
    for(var j=0;j<imgs.length;j++){
      var im = imgs[j];
      var r = im.getBoundingClientRect();
      if(r.width >= 60 || r.height >= 60){
        cible = im;
        break;
      }
    }
    if(!cible){
      // Créer une image si le cadre est vide
      var divs = modal.querySelectorAll('div');
      for(var k=0;k<divs.length;k++){
        var d = divs[k];
        var rd = d.getBoundingClientRect();
        if(rd.width > 150 && rd.height > 120 && d.querySelectorAll('button').length === 0){
          cible = document.createElement('img');
          d.innerHTML = '';
          d.appendChild(cible);
          break;
        }
      }
    }
    if(!cible) return;

    // 3. Protéger contre dieu-images.js
    cible.setAttribute('data-ig-keep','1');
    cible.setAttribute('data-ok','1');
    cible.removeAttribute('data-ig-dead');
    cible.removeAttribute('data-ig-try');
    cible.style.setProperty('width','100%','important');
    cible.style.setProperty('height','240px','important');
    cible.style.setProperty('max-height','260px','important');
    cible.style.setProperty('object-fit','contain','important');
    cible.style.setProperty('background','#111','important');
    cible.style.setProperty('border-radius','14px','important');
    cible.style.setProperty('opacity','1','important');
    cible.style.setProperty('visibility','visible','important');
    cible.style.setProperty('display','block','important');

    // 4. Choisir la bonne source (jamais le logo !)
    var bonneUrl = '';
    try{
      if(window.__baImg && window.__baImg[id]) bonneUrl = window.__baImg[id];
    }catch(e){}
    if(!bonneUrl){
      bonneUrl = location.origin + '/api/img?id=' + encodeURIComponent(id);
    }

    var src = cible.getAttribute('src') || '';
    var estLogo = (src.indexOf('icon-') > -1 || src.indexOf('og-bouba') > -1 || src.indexOf('logo') > -1);
    var estBonne = (src.indexOf(encodeURIComponent(id)) > -1 || src === bonneUrl);

    if(estLogo || !estBonne){
      cible.onerror = function(){
        // Si erreur, réessayer avec /api/img?id=ID (jamais le logo)
        this.onerror = null;
        var alt = location.origin + '/api/img?id=' + encodeURIComponent(id) + '&t=' + Date.now();
        if(this.src !== alt) this.src = alt;
      };
      cible.src = bonneUrl;
    }
  }

  setInterval(corrigerPhoto, 250);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 200); });
})();
