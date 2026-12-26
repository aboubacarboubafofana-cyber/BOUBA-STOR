/* ===== ROBOT PHOTO ARTICLE v9 : répare accueil + fiche ?a=ID + tue l'erreur satPlatform ===== */
(function(){
  // 1. Empêche l'erreur "satPlatform is not defined"
  window.satPlatform = window.satPlatform || function(){};
  window.satFleet = window.satFleet || function(){};

  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function estMauvaise(img, id){
    if(!img) return true;
    var src = img.getAttribute('src') || '';
    if(!src) return true;
    if(src.indexOf('data:image/gif') > -1) return true; // gif transparent
    if(src.indexOf('icon-') > -1 || src.indexOf('og-bouba') > -1 || src.indexOf('logo') > -1) return true;
    if(img.complete && img.naturalWidth <= 1) return true;
    if(id && src.indexOf(encodeURIComponent(id)) < 0 && src.indexOf(id) < 0 && src.indexOf('firebasestorage') < 0 && src.indexOf('data:image') < 0) return true;
    return false;
  }

  function reparerImg(img, id){
    if(!img || !id) return;
    var bonneUrl = location.origin + '/api/img?id=' + encodeURIComponent(id);
    img.setAttribute('data-ig-keep','1');
    img.setAttribute('data-ok','1');
    img.removeAttribute('data-ig-dead');
    img.removeAttribute('data-ig-try');
    img.style.setProperty('opacity','1','important');
    img.style.setProperty('visibility','visible','important');
    img.style.setProperty('display','block','important');
    img.onerror = function(){
      this.onerror = null;
      // Réessayer avec un paramètre anti-cache, jamais le logo
      this.src = location.origin + '/api/img?id=' + encodeURIComponent(id) + '&t=' + Date.now();
    };
    if(estMauvaise(img, id)){
      img.src = bonneUrl;
    }
  }

  function corriger(){
    var idUrl = getId();

    // A. Fiche produit (?a=ID)
    if(idUrl){
      var noeuds = document.querySelectorAll('div, section, article');
      for(var i=0; i<noeuds.length; i++){
        var el = noeuds[i];
        var txt = el.textContent || '';
        if(txt.indexOf('Vendu par') > -1 && txt.length < 1400){
          var modal = el;
          while(modal.parentElement && modal.parentElement !== document.body &&
                modal.textContent.length < 1400 && modal.parentElement.textContent.indexOf('Ajouter au panier') > -1){
            modal = modal.parentElement;
          }
          var imgs = modal.querySelectorAll('img');
          for(var j=0; j<imgs.length; j++){
            var r = imgs[j].getBoundingClientRect();
            if(r.width >= 50 || r.height >= 50){
              reparerImg(imgs[j], idUrl);
              break;
            }
          }
          break;
        }
      }
    }

    // B. Cartes de l'accueil (#grid .card[data-pid])
    var cartes = document.querySelectorAll('#grid .card[data-pid], .card[data-pid]');
    cartes.forEach(function(c){
      var pid = c.getAttribute('data-pid');
      if(!pid) return;
      var im = c.querySelector('img');
      if(!im) return;
      if(estMauvaise(im, pid)){
        reparerImg(im, pid);
      }
    });
  }

  setInterval(corriger, 300);
  window.addEventListener('load', function(){ setTimeout(corriger, 200); });
  document.addEventListener('DOMContentLoaded', function(){ setTimeout(corriger, 200); });
})();
