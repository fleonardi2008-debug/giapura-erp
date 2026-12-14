Array.prototype.forEach.call(document.querySelectorAll('.gia-pagina'), function (raiz) {
  if (raiz.getAttribute('data-gia-listo')) return;
  raiz.setAttribute('data-gia-listo', '1');

  /* ---------- Reveal: entra al scrollear ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('gia-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '-60px 0px' });
    raiz.querySelectorAll('.gia-reveal, .gia-patron').forEach(function (el) { io.observe(el); });
  } else {
    raiz.querySelectorAll('.gia-reveal, .gia-patron').forEach(function (el) { el.classList.add('gia-in'); });
  }

  /* ---------- Patron continuo: todas las capas comparten la misma grilla (origen = inicio de la pagina),
     asi el dibujo no se corta ni se desfasa entre secciones ---------- */
  function alinearPatron() {
    // Todas las capas de la pagina, tambien las que no maneja este script (la de las ofertas).
    document.querySelectorAll('.gia-patron > div').forEach(function (capaPatron) {
      var arriba = capaPatron.getBoundingClientRect().top + window.scrollY;
      capaPatron.style.backgroundPosition = '0px ' + (-Math.round(arriba)) + 'px';
    });
  }
  alinearPatron();
  window.addEventListener('load', alinearPatron);
  window.addEventListener('resize', alinearPatron);
  if ('ResizeObserver' in window) new ResizeObserver(alinearPatron).observe(document.body);

  /* ---------- Puente de color: curva smootherstep, sin animar ---------- */
  var COLOR = { bg: [236,225,204], bg2: [245,238,223], dark: [36,13,8], marron: [74,28,5] };
  function smootherstep(t) { return t*t*t*(t*(t*6-15)+10); }
  function paradas(rgb, pasos) {
    pasos = pasos || 12;
    var out = [];
    for (var i = 0; i <= pasos; i++) {
      var t = i / pasos, a = 1 - smootherstep(t);
      out.push('rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a.toFixed(3) + ') ' + (t*100).toFixed(1) + '%');
    }
    return out.join(', ');
  }
  raiz.querySelectorAll('[data-gia-puente]').forEach(function (el) {
    var dir = el.getAttribute('data-gia-puente') === 'arriba' ? 'to bottom' : 'to top';
    var color = COLOR[el.getAttribute('data-desde')];
    el.style.background = 'linear-gradient(' + dir + ', ' + paradas(color) + ')';
  });

  /* ---------- Carrusel de testimonios: infinito de verdad. La tira tiene
     la secuencia repetida x3; arranca centrada en la copia del medio y,
     cuando el usuario se acerca a una punta (con flechas o deslizando),
     salta sin animacion a la posicion equivalente de la copia del medio,
     asi nunca se nota un "reinicio". ---------- */
  var pista = raiz.querySelector('[data-gia-pista]');
  if (pista) {
    var flIzq = raiz.querySelector('[data-gia-flecha="izq"]');
    var flDer = raiz.querySelector('[data-gia-flecha="der"]');
    var items = Array.prototype.slice.call(pista.children);
    var porSet = parseInt(pista.getAttribute('data-gia-pista-set-size'), 10) || items.length;
    var indice = porSet;

    function posDe(i) {
      var el = items[i];
      return el.offsetLeft - pista.offsetLeft - (pista.clientWidth - el.clientWidth) / 2;
    }
    function irA(i, comportamiento) {
      if (i < 0 || i >= items.length) return;
      pista.scrollTo({ left: posDe(i), behavior: comportamiento || 'smooth' });
    }

    // Las capturas se bajan de a poco: solo las que estan cerca de la que se ve
    // (en las tres copias, asi el salto entre copias tampoco las muestra vacias).
    var cerca = false;
    function bajarCapturas() {
      if (!cerca) return;
      for (var d = -4; d <= 4; d++) {
        var k = (indice + d + porSet) % porSet;
        for (var c = k; c < items.length; c += porSet) {
          var img = items[c].querySelector('img[data-src]');
          if (img) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
        }
      }
    }
    if ('IntersectionObserver' in window) {
      var obsCapturas = new IntersectionObserver(function (entradas) {
        if (entradas.some(function (e) { return e.isIntersecting; })) { cerca = true; bajarCapturas(); obsCapturas.disconnect(); }
      }, { rootMargin: '1200px 0px' });
      obsCapturas.observe(pista);
    } else { cerca = true; bajarCapturas(); }

    // arranca centrado en la copia del medio, sin animacion
    irA(indice, 'instant');

    var frame = 0, quieto = 0;
    pista.addEventListener('scroll', function () {
      cancelAnimationFrame(frame);
      clearTimeout(quieto);
      frame = requestAnimationFrame(function () {
        var centro = pista.scrollLeft + pista.clientWidth / 2, mejor = 0, dist = Infinity;
        items.forEach(function (el, i) {
          var c = el.offsetLeft - pista.offsetLeft + el.clientWidth / 2;
          var d = Math.abs(c - centro);
          if (d < dist) { dist = d; mejor = i; }
        });
        indice = mejor;
        bajarCapturas();
      });
      // recentra recien cuando el scroll ya se asento, para no cortar
      // ni el "smooth" del click ni el gesto de deslizar con el dedo
      quieto = setTimeout(function () {
        if (indice < porSet || indice >= porSet * 2) {
          var equivalente = (indice % porSet) + porSet;
          indice = equivalente;
          irA(equivalente, 'instant');
        }
      }, 120);
    }, { passive: true });

    flIzq.addEventListener('click', function () { irA(indice - 1); });
    flDer.addEventListener('click', function () { irA(indice + 1); });
  }

  /* ---------- Agregar al carrito sin salir de la pagina: abre el cajon del carrito
     del tema (Horizon) en vez de mandar a /cart. Usa la API de AJAX de Shopify
     (/cart/add.js) pidiendo de paso la seccion "cart-drawer-section" ya renderizada,
     asi el cajon aparece con el producto nuevo adentro. Si algo falla (sin internet,
     producto agotado, etc.) hace el envio normal del formulario como respaldo. ---------- */
  raiz.querySelectorAll('.gia-pack form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var boton = form.querySelector('button[type="submit"]');
      var textoEl = boton ? boton.querySelector('.gia-boton__txt') : null;
      var textoOriginal = textoEl ? textoEl.textContent : '';
      if (boton) { boton.disabled = true; }
      if (textoEl) { textoEl.textContent = 'Agregando...'; }
      var datos = new FormData(form);
      datos.append('sections', 'cart-drawer-section');
      fetch('/cart/add.js', { method: 'POST', headers: { Accept: 'application/json' }, body: datos })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.status) { throw new Error(data.description || 'No se pudo agregar el producto.'); }
          var html = data.sections && data.sections['cart-drawer-section'];
          if (html) {
            if (window.giaActualizarCajon) {
              window.giaActualizarCajon(html);
            } else {
              var viejo = document.getElementById('shopify-section-cart-drawer-section');
              if (viejo) {
                var envoltorio = document.createElement('div');
                envoltorio.innerHTML = html;
                var nuevoNodo = envoltorio.firstElementChild;
                if (nuevoNodo) viejo.replaceWith(nuevoNodo);
              }
            }
          }
          var dialogo = document.querySelector('#cart-drawer dialog');
          if (dialogo && !dialogo.open) dialogo.showModal();
        })
        .catch(function (err) {
          alert(err.message || 'No se pudo agregar el producto. Te llevamos al carrito.');
          form.submit();
        })
        .finally(function () {
          if (boton) { boton.disabled = false; }
          if (textoEl) { textoEl.textContent = textoOriginal; }
        });
    });
  });

  /* ---------- Productos: fila de packs (celu) y fotos de cada pack ---------- */
  var grillaPacks = raiz.querySelector('.gia-productos__grid');
  if (grillaPacks && grillaPacks.children.length > 1) {
    var packs = Array.prototype.slice.call(grillaPacks.children);
    var puntosPacks = raiz.querySelectorAll('.gia-productos__puntos span');
    var marcarPacks = function () {
      var paso = packs[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(grillaPacks).columnGap) || 0);
      var i = paso > 0 ? Math.round(grillaPacks.scrollLeft / paso) : 0;
      Array.prototype.forEach.call(puntosPacks, function (d, k) { d.classList.toggle('gia-on', k === i); });
    };
    grillaPacks.addEventListener('scroll', marcarPacks, { passive: true });
    marcarPacks();
  }
  raiz.querySelectorAll('[data-gia-fotos]').forEach(function (fpista) {
    var marco = fpista.parentNode;
    var fotos = fpista.children;
    var puntosFotos = marco.querySelectorAll('.gia-pack__puntos span');
    var actual = function () { return Math.round(fpista.scrollLeft / fpista.clientWidth); };
    var marcarFotos = function () {
      var i = actual();
      Array.prototype.forEach.call(puntosFotos, function (d, k) { d.classList.toggle('gia-on', k === i); });
    };
    var irFoto = function (i) {
      i = Math.max(0, Math.min(fotos.length - 1, i));
      fpista.scrollTo({ left: i * fpista.clientWidth, behavior: 'smooth' });
    };
    var enlacePack = marco.parentNode.querySelector('.gia-pack__titulo a');
    if (enlacePack) fpista.addEventListener('click', function () { window.location.href = enlacePack.href; });
    fpista.addEventListener('scroll', marcarFotos, { passive: true });
    marcarFotos();
    var fIzq = marco.querySelector('[data-gia-fp="izq"]');
    var fDer = marco.querySelector('[data-gia-fp="der"]');
    if (fIzq) fIzq.addEventListener('click', function () { irFoto(actual() - 1); });
    if (fDer) fDer.addEventListener('click', function () { irFoto(actual() + 1); });
  });

  /* ---------- Mi historia: diapositivas ---------- */
  var relato = raiz.querySelector('[data-gia-relato]');
  if (relato) {
    var relPista = relato.querySelector('[data-gia-rel-pista]');
    var relDiaps = relPista.querySelectorAll('.gia-diap');
    var relTotal = relDiaps.length;
    var relCont = relato.querySelector('[data-gia-rel-cont]');
    var relBarra = relato.querySelector('[data-gia-rel-barra]');
    var relDos = function (n) { return (n < 10 ? '0' : '') + n; };
    var relActual = function () {
      var centro = relPista.scrollLeft + relPista.clientWidth / 2, mejor = 0, dMin = Infinity;
      for (var i = 0; i < relTotal; i++) {
        var d = Math.abs(relDiaps[i].offsetLeft + relDiaps[i].offsetWidth / 2 - centro);
        if (d < dMin) { dMin = d; mejor = i; }
      }
      return mejor;
    };
    var relFlIzq = relato.querySelector('[data-gia-rel-flecha="izq"]');
    var relFlDer = relato.querySelector('[data-gia-rel-flecha="der"]');
    var relMarcar = function () {
      var i = relActual();
      relFlIzq.hidden = (i === 0);
      relFlDer.hidden = (i === relTotal - 1);
      relCont.textContent = relDos(i + 1) + ' / ' + relDos(relTotal);
      relBarra.style.width = ((i + 1) / relTotal * 100) + '%';
    };
    var relIr = function (i) {
      i = Math.max(0, Math.min(relTotal - 1, i));
      var c = relDiaps[i];
      var suave = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      relPista.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - relPista.clientWidth / 2, behavior: suave ? 'smooth' : 'auto' });
    };
    relPista.addEventListener('scroll', relMarcar, { passive: true });
    relMarcar();
    relFlIzq.addEventListener('click', function () { relIr(relActual() - 1); });
    relFlDer.addEventListener('click', function () { relIr(relActual() + 1); });
    relPista.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); relIr(relActual() + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); relIr(relActual() - 1); }
    });
  }

  /* ---------- Mi historia: precarga de las fotos. Las fotos estan en un
     carrusel horizontal y con loading="lazy" el navegador no las baja hasta
     que se desliza hasta ellas (se ven vacias un rato). Cuando la seccion esta
     por aparecer en pantalla las pasamos todas a "eager" para que ya esten
     bajadas cuando el usuario empiece a deslizar. ---------- */
  var histSeccion = raiz.querySelector('#gia-historia');
  if (histSeccion) {
    var histPrecargar = function () {
      histSeccion.querySelectorAll('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
    };
    if ('IntersectionObserver' in window) {
      var histObs = new IntersectionObserver(function (entradas) {
        if (entradas.some(function (e) { return e.isIntersecting; })) { histPrecargar(); histObs.disconnect(); }
      }, { rootMargin: '1800px 0px' });
      histObs.observe(histSeccion);
    } else {
      window.addEventListener('load', histPrecargar);
    }
  }

  /* ---------- Los botones bajan a la seccion de productos SIN dejar
     "#gia-productos" pegado en la direccion. Si se deja, esa direccion queda
     guardada en el historial y la proxima vez que alguien entra a
     giapura.com.ar la pagina abre directo en esa seccion, salteandose el
     principio. ---------- */
  raiz.querySelectorAll('[data-gia-cta]').forEach(function (cta) {
    cta.addEventListener('click', function (e) {
      var destino = cta.getAttribute('href') || '';
      if (destino.charAt(0) !== '#') return;
      var seccion = raiz.querySelector(destino);
      if (!seccion) return;
      e.preventDefault();
      var suave = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      seccion.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
    });
  });

  /* Si alguien llega con una direccion vieja que ya tiene el "#", lo llevamos
     igual a la seccion, pero limpiamos la direccion para que no se guarde. */
  var anclaPendiente = null, personaToco = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function () { personaToco = true; }, { passive: true, once: true });
  });
  function giaLimpiarHash() {
    if (!window.location.hash || !window.history.replaceState) return;
    var seccionInicial;
    try { seccionInicial = raiz.querySelector(window.location.hash); } catch (err) { return; }
    if (!seccionInicial) return;
    seccionInicial.scrollIntoView({ block: 'start' });
    anclaPendiente = seccionInicial;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  function realinearAncla() { if (anclaPendiente && !personaToco) anclaPendiente.scrollIntoView({ block: 'start' }); }
  giaLimpiarHash();
  window.addEventListener('hashchange', giaLimpiarHash);
  window.addEventListener('load', function () { realinearAncla(); setTimeout(function () { realinearAncla(); anclaPendiente = null; }, 700); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(realinearAncla);

  /* ---------- Ano del pie ---------- */
  var anio = raiz.querySelector('[data-gia-anio]');
  if (anio) anio.textContent = new Date().getFullYear();

});
