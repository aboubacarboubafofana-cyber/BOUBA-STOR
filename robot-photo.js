/* ===== ROBOT PHOTO ARTICLE v6 : coopère avec dieu-images.js ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // 1. Trouver la fiche produit ("Vendu par")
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

    // 2. Trouver la grande image du haut
    var imgs = modal.querySelectorAll('img');
    var cible = null;
    for(var j=0; j<imgs.length; j++){
      var im = imgs[j];
      var r = im.getBoundingClientRect();
      if(r.width >= 45 || r.height >= 45){
        cible = im;
        break;
      }
    }
    if(!cible) return;

    // 3. Empêcher dieu-images.js de remettre le logo
    cible.setAttribute('data-ig-keep', '1');
    cible.setAttribute('data-pid', id);
    cible.removeAttribute('data-ig-dead');
    cible.removeAttribute('data-ig-try');

    // 4. Toujours afficher l'image
    cible.style.setProperty('width','100%','important');
    cible.style.setProperty('max-height','260px','important');
    cible.style.setProperty('object-fit','contain','important');
    cible.style.setProperty('background','#111','important');
    cible.style.setProperty('border-radius','14px','important');
    cible.style.setProperty('opacity','1','important');
    cible.style.setProperty('visibility','visible','important');
    cible.style.setProperty('display','block','important');

    // 5. Mettre la vraie adresse /api/img?id=ID
    var bonneUrl = location.origin + '/api/img?id=' + encodeURIComponent(id) + '&v=' + Date.now();
    var src = cible.getAttribute('src') || '';
    if(src.indexOf('/api/img?id=' + encodeURIComponent(id)) < 0 && src.indexOf('id=' + id) < 0){
      cible.onerror = function(){
        this.onerror = null;
        this.src = location.origin + '/api/img?id=' + encodeURIComponent(id) + '&v=' + Date.now();
      };
      cible.src = bonneUrl;
    }
  }

  setInterval(corrigerPhoto, 250);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 200); });
})();
