/* ===== ROBOT PHOTO ARTICLE v2 : affiche la vraie photo de l'article ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // Trouver la fenêtre produit qui contient "Vendu par"
    var els = document.querySelectorAll('div, section');
    var modal = null;
    for(var i=0;i<els.length;i++){
      var el = els[i];
      if(el.offsetParent === null) continue;
      var txt = (el.textContent || '');
      if(txt.indexOf('Vendu par') > -1 && txt.length < 1200){
        var p = el;
        while(p.parentElement && p.parentElement.textContent.indexOf('Vendu par') > -1 && p.parentElement.textContent.length < 1500){
          p = p.parentElement;
        }
        modal = p;
        break;
      }
    }
    if(!modal) return;

    var img = modal.querySelector('img');
    if(!img){
      img = document.createElement('img');
      modal.insertBefore(img, modal.firstChild);
    }

    var bonneImg = location.origin + '/api/img?id=' + encodeURIComponent(id);

    // Empêcher l'application de masquer l'image
    img.removeAttribute('data-pid');
    img.setAttribute('data-ok','1');
    img.style.setProperty('opacity','1','important');
    img.style.setProperty('visibility','visible','important');
    img.style.setProperty('display','block','important');
    img.style.setProperty('width','100%','important');
    img.style.setProperty('max-height','280px','important');
    img.style.setProperty('object-fit','contain','important');
    img.style.setProperty('background','#000','important');
    img.style.setProperty('border-radius','14px','important');
    img.style.setProperty('margin','10px 0','important');

    if(img.getAttribute('data-src-ok') !== id){
      img.setAttribute('data-src-ok', id);
      img.onerror = function(){
        this.onerror = null;
        this.src = location.origin + '/icon-192.png';
      };
      img.src = bonneImg;
    }
  }

  setInterval(corrigerPhoto, 400);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 300); });
})();
