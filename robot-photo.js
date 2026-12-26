/* ===== ROBOT PHOTO ARTICLE v3 : force la vraie photo de l'article ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // Trouver la fiche produit (celle qui contient "Vendu par")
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
    if(!img) return;

    var bonneImg = location.origin + '/api/img?id=' + encodeURIComponent(id);

    // Empêcher l'application de masquer l'image
    img.removeAttribute('data-pid');
    img.setAttribute('data-ok','1');
    img.style.setProperty('opacity','1','important');
    img.style.setProperty('visibility','visible','important');
    img.style.setProperty('display','block','important');
    img.style.setProperty('width','100%','important');
    img.style.setProperty('max-height','280px','important');
    img.style.setProperty('object-fit','cover','important');
    img.style.setProperty('background','#111','important');
    img.style.setProperty('border-radius','14px','important');

    // Toujours vérifier si c'est le logo ou une mauvaise image
    var src = img.getAttribute('src') || '';
    if(src.indexOf(encodeURIComponent(id)) < 0 && src.indexOf(id) < 0){
      img.onerror = null;
      img.src = bonneImg;
    }
  }

  setInterval(corrigerPhoto, 300);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 200); });
})();
