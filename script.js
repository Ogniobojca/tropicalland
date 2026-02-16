// Tropical Land – podstawowe funkcje (vanilla JS)
(() => {
  const $ = (sel, el=document) => el.querySelector(sel);
  const $$ = (sel, el=document) => [...el.querySelectorAll(sel)];

  // Globalne statystyki (serwer) – wysyłka eventów do /api/track
  const track = (event) => {
    try{
      fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ event })
      }).catch(() => {});
    }catch(_){}
  };

  // Zlicz odsłonę raz na sesję (żeby nie nabijać przy przeładowaniach)
  if (!sessionStorage.getItem("tropical_viewed")) {
    track("view");
    sessionStorage.setItem("tropical_viewed", "1");
  }

  // Track kliknięć CTA
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a");
    if (!a) return;
    const t = a.getAttribute("data-track");
    if (t === "call") track("call");
    if (t === "directions") track("directions");
  }, { passive: true });



  // Footer year
  const y = new Date().getFullYear();
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(y);


  // Sticky topbar shadow on scroll
  const topbar = document.querySelector(".topbar");
  const onScroll = () => {
    if (!topbar) return;
    topbar.classList.toggle("isScrolled", window.scrollY > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();


  // Mobile nav
  const nav = $("#nav");
  const toggle = $(".navToggle");
  if (nav && toggle) {
    const set = (open) => {
      nav.classList.toggle("isOpen", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    };

    toggle.addEventListener("click", () => set(!nav.classList.contains("isOpen")));
    document.addEventListener("click", (e) => {
      if (!nav.classList.contains("isOpen")) return;
      const inside = nav.contains(e.target) || toggle.contains(e.target);
      if (!inside) set(false);
    });
    $$("#nav a").forEach(a => a.addEventListener("click", () => set(false)));
  }

  // Lead form (skeleton): saves to localStorage and shows a message
  const form = $("#leadForm");
  const hint = $("#leadHint");
  if (form && hint) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());

      // very light validation
      const phone = String(data.phone || "").replace(/\s+/g, "");
      if (!/^\d{9}$/.test(phone)) {
        hint.textContent = "Podaj numer telefonu (9 cyfr), np. 736665732.";
        return;
      }

      const leads = JSON.parse(localStorage.getItem("tropical_leads") || "[]");
      leads.push({ ...data, phone, at: new Date().toISOString() });
      localStorage.setItem("tropical_leads", JSON.stringify(leads));

      hint.textContent = "Dzięki! Zapisano zgłoszenie (demo). W kolejnym kroku podepniemy wysyłkę.";
      form.reset();
    });
  }

  // Promocja (localStorage -> promo.json). Modal na starcie tylko gdy enabled=true (raz na sesję).
  const closePromoModal = () => {
    const m = document.getElementById("promoModal");
    if (m) m.hidden = true;
  };

  const applyPromo = (data) => {
    const el = document.getElementById("promo");
    if (!el) return;

    // sekcja promo pod HERO
    const k = document.getElementById("promoKicker");
    const t = document.getElementById("promoTitle");
    const p = document.getElementById("promoText");
    const b = document.getElementById("promoBtn");

    if (k) k.textContent = data.kicker || "Promocja";
    if (t) t.textContent = data.title || "Promocja";
    if (p) p.textContent = data.text || "";
    if (b) {
      b.textContent = data.buttonText || "Sprawdź";
      b.href = data.buttonHref || "#kontakt";
      if (data.buttonNewTab) { b.target = "_blank"; b.rel = "noopener"; }
      else { b.target = "_self"; b.rel = "noopener"; }
    }

    el.hidden = false;

    // modal na start (blokuje do OK) – ZA KAŻDYM WEJŚCIEM na index.html
    const modal = document.getElementById("promoModal");
    const mk = document.getElementById("promoModalKicker");
    const mt = document.getElementById("promoModalTitle");
    const mp = document.getElementById("promoModalText");
    const ok = document.getElementById("promoModalOk");

    if (modal && mt && ok) {
      if (mk) mk.textContent = data.kicker || "Promocja";
      mt.textContent = data.title || "Promocja";
      if (mp) mp.textContent = data.text || "";

      // Pokazuj modal tylko raz na sesję (żeby nie blokował za każdym wejściem / odświeżeniem)
      if (sessionStorage.getItem("tropical_promo_seen")) return;

      const backdrop = modal.querySelector("[data-close]");
      const close = () => {
        modal.hidden = true;
        document.body.style.overflow = "";
        sessionStorage.setItem("tropical_promo_seen", "1");
      };

      modal.hidden = false;
      document.body.style.overflow = "hidden";

      ok.addEventListener("click", close, { once: true });
      if (backdrop) backdrop.addEventListener("click", close, { once: true });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); }, { once: true });
    }

  };

  const loadPromo = async () => {
    const el = document.getElementById("promo");
    if (!el) return;
    el.hidden = true;
    closePromoModal();

    // 1) localStorage override (z panelu admina) – jeśli istnieje, to ma pierwszeństwo
    let local = null;
    try { local = JSON.parse(localStorage.getItem("tropical_promo_local") || "null"); } catch { local = null; }
    if (local && typeof local === "object") {
      if (!local.enabled) return;
      applyPromo(local);
      return;
    }

    // 2) fallback: promo.json (na hostingu)
    try {
      const res = await fetch("promo.json", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.enabled) return;
      applyPromo(data);
    } catch (_) {}
  };

  loadPromo();

  // Reveal on scroll (micro-animations)
  const revealEls = $$("[data-reveal]");
  if (revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("isRevealed");
          io.unobserve(e.target);
        }
      }
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  }

  // Expand only one FAQ item at a time (nice on mobile)
  $$("#faq details").forEach(d => {
    d.addEventListener("toggle", () => {
      if (!d.open) return;
      $$("#faq details").forEach(other => { if (other !== d) other.removeAttribute("open"); });
    });
  });


  // Gallery lightbox
  const lb = $("#lightbox");
  const lbImg = $(".lightbox__img");
  const lbCap = $(".lightbox__cap");
  const closeBtn = $(".lightbox__close");

  const openLb = (src, alt) => {
    if (!lb || !lbImg || !lbCap) return;
    lb.classList.add("isOpen");
    lb.setAttribute("aria-hidden", "false");
    lbImg.src = src;
    lbImg.alt = alt || "";
    lbCap.textContent = alt || "";
    document.body.style.overflow = "hidden";
  };
  const closeLb = () => {
    if (!lb) return;
    lb.classList.remove("isOpen");
    lb.setAttribute("aria-hidden", "true");
    if (lbImg) lbImg.src = "";
    document.body.style.overflow = "";
  };

  $$(".gallery img").forEach(img => {
    img.addEventListener("click", () => openLb(img.currentSrc || img.src, img.alt));
    img.style.cursor = "zoom-in";
  });

  if (closeBtn) closeBtn.addEventListener("click", closeLb);
  if (lb) {
    lb.addEventListener("click", (e) => {
      const isImage = lbImg && lbImg.contains(e.target);
      const isButton = closeBtn && closeBtn.contains(e.target);
      if (!isImage && !isButton) closeLb();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLb();
  });
})();

// ===== Gallery slider PRO (dots, autoplay, parallax, zoom) =====
(function(){
  const slider = document.getElementById('gallerySlider');
  if(!slider) return;

  const track  = slider.querySelector('.gallerySlider__track');
  const slides = [...track.children];
  const prev   = slider.querySelector('.gallerySlider__arrow--prev');
  const next   = slider.querySelector('.gallerySlider__arrow--next');
  const dotsEl = document.getElementById('galleryDots');

  // Lightbox (already on the page)
  const lightbox = document.getElementById('lightbox');
  const lbImg = lightbox?.querySelector('.lightbox__img');
  const lbCap = lightbox?.querySelector('.lightbox__cap');
  const lbClose = lightbox?.querySelector('.lightbox__close');

  let index = 0;
  let autoTimer = null;
  let autoPausedUntil = 0;

  function clampIndex(i){
    const n = slides.length;
    return ((i % n) + n) % n;
  }

  function update(){
    track.style.transform = `translateX(-${index*100}%)`;
    // dots
    if(dotsEl){
      [...dotsEl.children].forEach((b, i)=>{
        b.setAttribute('aria-current', i===index ? 'true' : 'false');
        b.tabIndex = i===index ? 0 : -1;
      });
    }
    // keep parallax fresh
    requestParallax();
  }

  // Build dots
  if(dotsEl){
    dotsEl.innerHTML = '';
    slides.forEach((_, i)=>{
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'galleryDot';
      b.setAttribute('aria-label', `Przejdź do zdjęcia ${i+1}`);
      b.setAttribute('aria-current', i===index ? 'true' : 'false');
      b.addEventListener('click', ()=>{
        index = i; update();
        pauseAutoplay(7000);
      });
      dotsEl.appendChild(b);
    });
  }

  next?.addEventListener('click', ()=>{ index = clampIndex(index+1); update(); pauseAutoplay(7000); });
  prev?.addEventListener('click', ()=>{ index = clampIndex(index-1); update(); pauseAutoplay(7000); });

  // Swipe
  let startX = 0, isDown = false;
  track.addEventListener('touchstart', e=>{
    startX = e.touches[0].clientX; isDown = true;
    pauseAutoplay(7000);
  }, {passive:true});

  track.addEventListener('touchend', e=>{
    if(!isDown) return;
    const dx = e.changedTouches[0].clientX - startX;
    if(Math.abs(dx) > 50){
      index = dx < 0 ? clampIndex(index+1) : clampIndex(index-1);
      update();
    }
    isDown = false;
  }, {passive:true});

  // Autoplay
  function pauseAutoplay(ms=6000){
    autoPausedUntil = Date.now() + ms;
  }
  function startAutoplay(){
    stopAutoplay();
    autoTimer = setInterval(()=>{
      if(Date.now() < autoPausedUntil) return;
      index = clampIndex(index+1);
      update();
    }, 4000);
  }
  function stopAutoplay(){
    if(autoTimer){ clearInterval(autoTimer); autoTimer = null; }
  }

  slider.addEventListener('mouseenter', ()=>pauseAutoplay(999999));
  slider.addEventListener('mouseleave', ()=>pauseAutoplay(2000));
  slider.addEventListener('focusin', ()=>pauseAutoplay(999999));
  slider.addEventListener('focusout', ()=>pauseAutoplay(2000));

  startAutoplay();

  // Zoom on click -> open existing lightbox
  function openLightbox(img){
    if(!lightbox || !lbImg) return;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || '';
    if(lbCap) lbCap.textContent = img.alt || '';
    lightbox.classList.add('isOpen');
    document.documentElement.classList.add('noScroll');
  }
  function closeLightbox(){
    if(!lightbox) return;
    lightbox.classList.remove('isOpen');
    document.documentElement.classList.remove('noScroll');
  }
  slides.forEach((img)=>{
    img.addEventListener('click', ()=>{ openLightbox(img); pauseAutoplay(999999); });
  });
  lbClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e)=>{ if(e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape') closeLightbox();
    if(e.key === 'ArrowRight' && document.activeElement?.closest?.('#gallerySlider')) { index = clampIndex(index+1); update(); pauseAutoplay(7000); }
    if(e.key === 'ArrowLeft'  && document.activeElement?.closest?.('#gallerySlider')) { index = clampIndex(index-1); update(); pauseAutoplay(7000); }
  });

  // Parallax (subtle): move current slide image up/down based on slider position in viewport
  let raf = 0;
  function requestParallax(){
    if(raf) return;
    raf = requestAnimationFrame(doParallax);
  }
  function doParallax(){
    raf = 0;
    const rect = slider.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    // progress -1..1 (centered = 0)
    const center = rect.top + rect.height/2;
    const prog = (center - vh/2) / (vh/2);
    const y = Math.max(-1, Math.min(1, prog)) * 18; // px
    slides.forEach((img, i)=>{
      img.style.transform = (i===index) ? `translateY(${y}px) scale(1.02)` : 'translateY(0px)';
    });
  }
  window.addEventListener('scroll', requestParallax, {passive:true});
  window.addEventListener('resize', requestParallax);
  requestParallax();

  // init state
  update();
})();



// ===== Lightbox Zoom PRO (wheel, pinch, double tap, drag) =====
(function(){
  const lightbox = document.getElementById('lightbox');
  if(!lightbox) return;
  const img = lightbox.querySelector('.lightbox__img');
  if(!img) return;

  const controls = lightbox.querySelector('.lightbox__controls');
  let scale = 1;
  let tx = 0, ty = 0;
  let isPanning = false;
  let startX = 0, startY = 0;
  let lastTap = 0;

  function apply(){
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }
  function reset(){
    scale = 1; tx = 0; ty = 0; apply();
  }
  function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }

  // When opening (class added elsewhere), reset transform
  const obs = new MutationObserver(()=>{
    if(lightbox.classList.contains('isOpen')) reset();
  });
  obs.observe(lightbox, {attributes:true, attributeFilter:['class']});

  // Buttons
  if(controls){
    controls.addEventListener('click', (e)=>{
      const btn = e.target.closest('[data-zoom]');
      if(!btn) return;
      const action = btn.getAttribute('data-zoom');
      if(action === 'in'){ scale = clamp(scale * 1.2, 1, 5); }
      if(action === 'out'){ scale = clamp(scale / 1.2, 1, 5); if(scale===1){ tx=0; ty=0; } }
      if(action === 'reset'){ reset(); return; }
      apply();
    });
  }

  // Wheel zoom (desktop)
  lightbox.addEventListener('wheel', (e)=>{
    if(!lightbox.classList.contains('isOpen')) return;
    e.preventDefault();
    const delta = Math.sign(e.deltaY);
    const next = delta > 0 ? scale / 1.15 : scale * 1.15;
    const newScale = clamp(next, 1, 5);
    // zoom towards cursor
    const rect = img.getBoundingClientRect();
    const cx = e.clientX - (rect.left + rect.width/2);
    const cy = e.clientY - (rect.top + rect.height/2);
    const factor = newScale/scale;
    tx = tx - cx*(factor-1);
    ty = ty - cy*(factor-1);
    scale = newScale;
    if(scale===1){ tx=0; ty=0; }
    apply();
  }, {passive:false});

  // Pointer panning + pinch (touch)
  let pointers = new Map();
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  let pinchMidStart = {x:0,y:0};

  function dist(a,b){
    const dx=a.x-b.x, dy=a.y-b.y;
    return Math.hypot(dx,dy);
  }

  img.addEventListener('pointerdown', (e)=>{
    if(!lightbox.classList.contains('isOpen')) return;
    img.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});

    if(pointers.size === 1){
      isPanning = true;
      startX = e.clientX - tx;
      startY = e.clientY - ty;
    } else if(pointers.size === 2){
      // pinch init
      const [p1,p2] = [...pointers.values()];
      pinchStartDist = dist(p1,p2);
      pinchStartScale = scale;
      pinchMidStart = {x:(p1.x+p2.x)/2, y:(p1.y+p2.y)/2};
      isPanning = false;
    }
  });

  img.addEventListener('pointermove', (e)=>{
    if(!lightbox.classList.contains('isOpen')) return;
    if(!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});

    if(pointers.size === 1 && isPanning && scale > 1){
      tx = e.clientX - startX;
      ty = e.clientY - startY;
      apply();
    }

    if(pointers.size === 2){
      const [p1,p2] = [...pointers.values()];
      const d = dist(p1,p2);
      if(pinchStartDist > 0){
        const newScale = clamp(pinchStartScale * (d / pinchStartDist), 1, 5);
        // zoom towards pinch midpoint
        const rect = img.getBoundingClientRect();
        const mid = {x:(p1.x+p2.x)/2, y:(p1.y+p2.y)/2};
        const cx = mid.x - (rect.left + rect.width/2);
        const cy = mid.y - (rect.top + rect.height/2);
        const factor = newScale/scale;
        tx = tx - cx*(factor-1);
        ty = ty - cy*(factor-1);
        scale = newScale;
        if(scale===1){ tx=0; ty=0; }
        apply();
      }
    }
  });

  function endPointer(e){
    pointers.delete(e.pointerId);
    if(pointers.size === 0){
      isPanning = false;
    }
    if(pointers.size === 1){
      // switch back to pan baseline
      const [p] = [...pointers.values()];
      startX = p.x - tx;
      startY = p.y - ty;
      isPanning = true;
    }
  }
  img.addEventListener('pointerup', endPointer);
  img.addEventListener('pointercancel', endPointer);
  img.addEventListener('pointerleave', endPointer);

  // Double click / double tap to toggle zoom
  img.addEventListener('click', (e)=>{
    if(!lightbox.classList.contains('isOpen')) return;
    const now = Date.now();
    const isDouble = (now - lastTap) < 320;
    lastTap = now;
    if(!isDouble) return;

    const rect = img.getBoundingClientRect();
    const cx = e.clientX - (rect.left + rect.width/2);
    const cy = e.clientY - (rect.top + rect.height/2);

    if(scale === 1){
      scale = 2.2;
      tx = -cx*(scale-1);
      ty = -cy*(scale-1);
    } else {
      reset(); return;
    }
    apply();
  });

})();
