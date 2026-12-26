/* ===== ROBOT PHOTO ARTICLE v5 : force /api/img?id=ID dans la fiche produit ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // 1. Trouver la fiche qui contient "Vendu par"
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

    // 2. Adresse directe de l'image (celle qui fonctionne dans Mes Commandes)
    var bonneUrl = location.origin + '/api/img?id=' + encodeURIComponent(id);

    // 3. Trouver la grande image du haut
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

    if(!cible){
      // Si aucun <img> n'existe dans le grand cadre noir, on en crée un
      var divs = modal.querySelectorAll('div');
      for(var k=0; k<divs.length; k++){
        var d = divs[k];
        var rd = d.getBoundingClientRect();
        if(rd.width > 150 && rd.height > 150 && d.querySelectorAll('button').length === 0){
          var ni = document.createElement('img');
          d.innerHTML = '';
          d.appendChild(ni);
          cible = ni;
          break;
        }
      }
    }

    if(!cible) return;

    // 4. Nettoyer les protections de l'application qui remettent le logo
    cible.removeAttribute('onerror');
    cible.removeAttribute('data-pid');
    cible.removeAttribute('loading');
    cible.setAttribute('data-ok','1');
    cible.style.setProperty('width','100%','important');
    cible.style.setProperty('height','240px','important');
    cible.style.setProperty('max-height','260px','important');
    cible.style.setProperty('object-fit','contain','important');
    cible.style.setProperty('background','#111','important');
    cible.style.setProperty('border-radius','14px','important');
    cible.style.setProperty('opacity','1','important');
    cible.style.setProperty('visibility','visible','important');
    cible.style.setProperty('display','block','important');

    cible.onerror = function(){
      this.onerror = null;
      // Si /api/img échoue, essayer l'image directe de la base
      try{
        var a = window.__baData && window.__baData[id] && window.__baData[id].a;
        if(a && a.img && /^https?:/.test(a.img) && this.src !== a.img){
          this.src = a.img;
          return;
        }
      }catch(e){}
      this.src = location.origin + '/icon-192.png';
    };

    var src = cible.getAttribute('src') || '';
    if(src.indexOf(encodeURIComponent(id)) < 0){
      cible.src = bonneUrl;
    }
  }

  setInterval(corrigerPhoto, 250);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 200); });
  document.addEventListener('DOMContentLoaded', function(){ setTimeout(corrigerPhoto, 200); });
})();
