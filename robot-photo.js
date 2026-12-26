/* ===== ROBOT PHOTO ARTICLE : remplace le logo par la vraie photo quand on ouvre ?a=ID ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // Cherche la fenêtre qui contient "Vendu par"
    var els = document.querySelectorAll('div, section');
    var modal = null;
    for(var i=0;i<els.length;i++){
      var el = els[i];
      if(el.offsetParent === null) continue;
      var txt = (el.textContent || '');
      if(txt.indexOf('Vendu par') > -1 && txt.length < 800){
        var p = el;
        while(p.parentElement && p.parentElement.textContent.indexOf('Vendu par') > -1 && p.parentElement.textContent.length < 1000){
          p = p.parentElement;
        }
        modal = p;
        break;
      }
    }
    if(!modal) return;

    var img = modal.querySelector('img');
    if(!img) return;

    // Trouver la bonne adresse de la photo
    var bonneImg = '';
    try{
      if(window.__baData && window.__baData[id] && window.__baData[id].a && window.__baData[id].a.img){
        bonneImg = window.__baData[id].a.img;
      }
    }catch(e){}
    if(!bonneImg && window.__baImg && window.__baImg[id]){
      bonneImg = window.__baImg[id];
    }
    if(!bonneImg){
      bonneImg = '/api/img?id=' + encodeURIComponent(id) + '&t=' + Date.now();
    }

    var src = img.getAttribute('src') || '';
    // Si c'est le logo (icon-192 / icon-512) ou une image vide / pas celle de l'article
    if(src.indexOf('icon-') > -1 || !src || (src.indexOf(id) < 0 && src.indexOf('data:image') < 0 && src.indexOf('firebasestorage') < 0 && src !== bonneImg)){
      img.setAttribute('data-pid', id);
      img.onerror = null;
      img.src = bonneImg;
      img.style.objectFit = 'cover';
    }
  }

  setInterval(corrigerPhoto, 500);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 300); });
})();
