/* ===== ROBOT PHOTO ARTICLE v4 : force la vraie photo dans la fiche ?a=ID ===== */
(function(){
  function getId(){
    var q = new URLSearchParams(location.search);
    return (q.get('a') || q.get('id') || '').trim();
  }

  function corrigerPhoto(){
    var id = getId();
    if(!id) return;

    // 1. Trouver le conteneur de la fiche (même s'il est en position:fixed)
    var tous = document.querySelectorAll('div, section');
    var modal = null;
    for(var i=0;i<tous.length;i++){
      var el = tous[i];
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

    // 2. Trouver la bonne image
    var bonneImg = '';
    try{
      if(window.__baImg && window.__baImg[id]) bonneImg = window.__baImg[id];
      if(!bonneImg && window.__baData && window.__baData[id] && window.__baData[id].a && window.__baData[id].a.img){
        var im0 = window.__baData[id].a.img;
        if(/^(https?:|data:image)/.test(im0)) bonneImg = im0;
      }
    }catch(e){}
    if(!bonneImg){
      bonneImg = location.origin + '/api/img?id=' + encodeURIComponent(id) + '&t=' + Date.now();
    }

    // 3. Remplacer toutes les grandes images dans la fiche
    var imgs = modal.querySelectorAll('img');
    imgs.forEach(function(img){
      var r = img.getBoundingClientRect();
      if(r.width > 0 && r.width < 45 && r.height < 45) return; // ignorer le petit X
      img.removeAttribute('data-pid');
      img.setAttribute('data-ok','1');
      img.style.setProperty('opacity','1','important');
      img.style.setProperty('visibility','visible','important');
      img.style.setProperty('display','block','important');
      img.style.setProperty('width','100%','important');
      img.style.setProperty('max-height','280px','important');
      img.style.setProperty('object-fit','contain','important');
      img.style.setProperty('background','#111','important');
      img.style.setProperty('border-radius','14px','important');
      var src = img.getAttribute('src') || '';
      if(src.indexOf('icon-') > -1 || src.indexOf('og-bouba') > -1 || src.indexOf(encodeURIComponent(id)) < 0){
        img.onerror = function(){ this.onerror = null; };
        img.src = bonneImg;
      }
    });

    // 4. Si l'image est un div avec background-image
    var divs = modal.querySelectorAll('div');
    divs.forEach(function(d){
      var bg = d.style.backgroundImage || '';
      if(bg && bg.indexOf('url(') > -1){
        var r = d.getBoundingClientRect();
        if(r.width > 80 && r.height > 80){
          d.style.setProperty('background-image', 'url("' + bonneImg + '")', 'important');
          d.style.setProperty('background-size', 'contain', 'important');
          d.style.setProperty('background-position', 'center', 'important');
          d.style.setProperty('background-repeat', 'no-repeat', 'important');
        }
      }
    });
  }

  setInterval(corrigerPhoto, 250);
  window.addEventListener('load', function(){ setTimeout(corrigerPhoto, 200); });
})();
