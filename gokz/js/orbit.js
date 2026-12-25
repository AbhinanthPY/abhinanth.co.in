/* ==========================================================================
   COXON — Orbital Starburst Arc Carousel Engine
   - Precision 18-point starburst seal SVG generated procedurally
   - 120-tick concentric compass dial + curved SVG mantra & dynamic spec ring
   - Descending product path with synchronized dial motion
   - Scroll, drag, item selection and keyboard navigation
   ========================================================================== */

(function () {
  'use strict';

  const ITEMS = [
    {
      id: 'mesh-18',
      num: 'N° 01',
      name: 'Mesh 18',
      category: 'FORGED · STEP LIP',
      notes: '18 × 8.5 · 5 × 112 · ET35 · GRAPHITE · POLISHED LIP · FORGED',
      img: 'assets/images/orbit-wheel.webp',
      alt: 'Forged multi-spoke mesh wheel with mirror-polished step lip',
      dot: '#8c9099',
      scale: 1.04
    },
    {
      id: 'carbon-lip',
      num: 'N° 02',
      name: 'Carbon Lip',
      category: 'AERO · 2×2 WEAVE',
      notes: 'DRY CARBON · GLOSS TWILL · LOW PROFILE · FRONT DOWNFORCE',
      img: 'assets/images/orbit-aero.webp',
      alt: 'Sculpted dry carbon fiber front splitter aero lip',
      dot: '#3a3a3d',
      scale: 1.12
    },
    {
      id: 'apex-coilover',
      num: 'N° 03',
      name: 'Apex Coilover',
      category: 'DAMPING · TRACK SPEC',
      notes: 'CNC BILLET · MONOTUBE · HEIGHT ADJUST · POLO YELLOW SPRING',
      img: 'assets/images/orbit-coilover.webp',
      alt: 'Performance anodized coilover strut with yellow spring',
      dot: '#f2c400',
      scale: 1.02
    },
    {
      id: 'six-piston',
      num: 'N° 04',
      name: 'Six-Piston Set',
      category: 'BRAKING · VENTED',
      notes: 'FORGED CALIPER · CROSS-DRILLED · SLOTTED DISC · SATIN YELLOW',
      img: 'assets/images/orbit-brake.webp',
      alt: 'Six-piston yellow forged brake caliper on vented drilled rotor',
      dot: '#e0b400',
      scale: 1.0
    },
    {
      id: 'twin-beam',
      num: 'N° 05',
      name: 'Twin Beam',
      category: 'OPTICS · AUXILIARY',
      notes: 'DUAL PROJECTOR · CRYSTAL LENS · FINNED ALLOY · NIGHT SPEC',
      img: 'assets/images/orbit-lamp.webp',
      alt: 'Compact anodized dual LED projector auxiliary lamp',
      dot: '#cfd6e0',
      scale: 0.96
    },
    {
      id: 'titanium-dual',
      num: 'N° 06',
      name: 'Titanium Dual',
      category: 'EXHAUST · TIG WELDED',
      notes: 'BRUSHED TITANIUM · HEAT-BLUED TIPS · DUAL EXIT · CUSTOM NOTE',
      img: 'assets/images/orbit-exhaust.webp',
      alt: 'Dual-exit brushed titanium exhaust muffler with heat-blued tips',
      dot: '#6a8fbf',
      scale: 1.08
    }
  ];

  const COUNT = ITEMS.length;

  function buildStarburstPath(cx, cy, outerR, innerR, points) {
    // Graceful concave scalloped sunburst rays (faithful to reference seal)
    let d = '';
    for (let i = 0; i < points; i++) {
      const a0 = ((i - 0.5) / points) * Math.PI * 2 - Math.PI / 2;
      const aTip = (i / points) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 0.5) / points) * Math.PI * 2 - Math.PI / 2;
      const aMid0 = (a0 + aTip) / 2;
      const aMid1 = (aTip + a1) / 2;
      const ctrlR = innerR * 0.99;

      const x0 = cx + Math.cos(a0) * innerR;
      const y0 = cy + Math.sin(a0) * innerR;
      const c0x = cx + Math.cos(aMid0) * ctrlR;
      const c0y = cy + Math.sin(aMid0) * ctrlR;
      const tx = cx + Math.cos(aTip) * outerR;
      const ty = cy + Math.sin(aTip) * outerR;
      const c1x = cx + Math.cos(aMid1) * ctrlR;
      const c1y = cy + Math.sin(aMid1) * ctrlR;
      const x1 = cx + Math.cos(a1) * innerR;
      const y1 = cy + Math.sin(a1) * innerR;

      if (i === 0) d += 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' ';
      d += 'Q' + c0x.toFixed(2) + ' ' + c0y.toFixed(2) + ' ' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ' ';
      d += 'Q' + c1x.toFixed(2) + ' ' + c1y.toFixed(2) + ' ' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' ';
    }
    return d + 'Z';
  }

  function buildTickMarks(cx, cy, rOuter, count) {
    let svg = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const major = i % 5 === 0;
      const rInner = major ? rOuter - 16 : rOuter - 9;
      const x1 = cx + Math.cos(a) * rInner;
      const y1 = cy + Math.sin(a) * rInner;
      const x2 = cx + Math.cos(a) * rOuter;
      const y2 = cy + Math.sin(a) * rOuter;
      svg += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) +
        '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
        '" stroke="rgba(246,243,238,' + (major ? '0.45' : '0.22') +
        ')" stroke-width="' + (major ? '1.3' : '0.85') + '"/>';
    }
    return svg;
  }

  function buildDialSVG() {
    const size = 1000;
    const cx = 500;
    const cy = 500;
    const starPath = buildStarburstPath(cx, cy, 488, 412, 18);
    const ticks = buildTickMarks(cx, cy, 338, 120);

    return (
      '<svg class="orbit-dial-svg" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="starGrad" cx="50%" cy="38%" r="65%">' +
            '<stop offset="0%" stop-color="#3c2220"/>' +
            '<stop offset="55%" stop-color="#281615"/>' +
            '<stop offset="100%" stop-color="#170c0c"/>' +
          '</radialGradient>' +
          '<path id="mantraPath" d="M 500,500 m -374,0 a 374,374 0 1,1 748,0 a 374,374 0 1,1 -748,0"/>' +
          '<path id="notesPath" d="M 500,500 m -306,0 a 306,306 0 1,1 612,0 a 306,306 0 1,1 -612,0"/>' +
        '</defs>' +
        '<path d="' + starPath + '" fill="url(#starGrad)" stroke="rgba(246,243,238,0.18)" stroke-width="1.5"/>' +
        '<circle cx="500" cy="500" r="348" fill="none" stroke="rgba(242,196,0,0.3)" stroke-width="1"/>' +
        '<circle cx="500" cy="500" r="322" fill="none" stroke="rgba(246,243,238,0.1)" stroke-width="1"/>' +
        '<g>' + ticks + '</g>' +
        '<text fill="rgba(246,243,238,0.9)" font-family="Plus Jakarta Sans, sans-serif" font-size="22" font-weight="500" letter-spacing="4.2">' +
          '<textPath href="#mantraPath" startOffset="0%">' +
            'WE MEASURE &#183; WE FABRICATE &#183; WE CALIBRATE &#183; WE FINISH &#183; WE MEASURE &#183; WE FABRICATE &#183; ' +
          '</textPath>' +
        '</text>' +
        '<text id="orbit-notes-textpath-wrap" fill="rgba(242,196,0,0.78)" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="500" letter-spacing="3.2">' +
          '<textPath id="orbit-notes-textpath" href="#notesPath" startOffset="0%">' +
            ITEMS[0].notes + ' &#183; ' + ITEMS[0].notes + ' &#183; ' +
          '</textPath>' +
        '</text>' +
      '</svg>'
    );
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function initOrbit() {
    const section = document.getElementById('orbit-showcase');
    const track = document.getElementById('orbit-track');
    const stage = document.getElementById('orbit-stage');
    const dialRotator = document.getElementById('orbit-dial-rotator');
    const itemsLayer = document.getElementById('orbit-items-layer');
    const numEl = document.getElementById('orbit-item-num');
    const titleEl = document.getElementById('orbit-item-title');
    const subEl = document.getElementById('orbit-item-sub');
    const header = document.getElementById('site-header');
    if (!section || !track || !stage || !dialRotator || !itemsLayer) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    dialRotator.innerHTML = buildDialSVG();
    const notesTextPath = document.getElementById('orbit-notes-textpath');
    const dialWrap = dialRotator.parentElement;
    // Each settled selection aligns another crown tip beneath the focused part.
    const dialStep = 360 / 18;

    let targetProgress = 0;
    let currentProgress = 0;
    let zoomProgress = 0;
    let currentZoom = 0;
    let activeIdx = -1;
    const portalBlack = document.getElementById('orbit-portal-black');
    const topbarEl = stage.querySelector('.orbit-topbar');
    const centerInfoEl = stage.querySelector('.orbit-center-info');
    const cornerMetaEl = stage.querySelector('.orbit-corner-meta');
    let frame = 0;
    let lastFrameTime = 0;
    let velocity = 0;
    let swapTimer = 0;
    let dragOffset = 0;
    let isDragging = false;
    let didDrag = false;
    let dragStartX = 0;
    let dragStartOffset = 0;
    let navigationUntil = 0;
    let geometry = null;
    const imageBottom = [0.936, 0.680, 0.938, 0.936, 0.843, 0.787];

    const itemEls = ITEMS.map((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orbit-item';
      btn.style.setProperty('--orbit-entry-order', String(Math.min(idx, 3)));
      btn.setAttribute('aria-label', 'Focus ' + item.name);
      const img = document.createElement('img');
      img.src = item.img;
      img.alt = item.alt;
      img.draggable = false;
      img.decoding = 'async';
      img.loading = 'eager';
      btn.appendChild(img);
      btn.addEventListener('click', (e) => {
        if (didDrag) return;
        e.stopPropagation();
        goToIndex(idx);
      });
      itemsLayer.appendChild(btn);
      return btn;
    });

    function measure() {
      const dialWidth = dialWrap.offsetWidth;
      const offset = parseFloat(getComputedStyle(dialWrap).getPropertyValue('--orbit-dial-offset')) / 100;
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      geometry = {
        // Use final layout, not animated client rects, throughout the entry.
        crownY: dialWidth * (-1 + offset + 0.012),
        itemWidth: itemEls[0].offsetWidth,
        stepX: Math.min(390, Math.max(90, vw * 0.28)),
        stepY: Math.min(150, Math.max(68, vh * 0.16)),
        overlap: Math.min(28, Math.max(12, vh * 0.026))
      };
    }

    function updateMetadata(idx) {
      if (idx === activeIdx) return;
      const wasInitial = activeIdx < 0;
      activeIdx = idx;
      const item = ITEMS[idx];
      const applyMetadata = () => {
        if (numEl) numEl.textContent = item.num + ' / 0' + COUNT;
        if (titleEl) titleEl.textContent = item.name;
        if (subEl) subEl.textContent = item.category;
        if (notesTextPath) notesTextPath.textContent = item.notes + ' · ' + item.notes + ' · ';
        if (titleEl) titleEl.classList.remove('is-swapping');
      };
      clearTimeout(swapTimer);
      if (titleEl && !wasInitial && !reduced.matches) {
        titleEl.classList.add('is-swapping');
        swapTimer = setTimeout(applyMetadata, 130);
      } else {
        applyMetadata();
      }
      itemEls.forEach((el, i) => {
        el.classList.toggle('is-active', i === idx);
        if (i === idx) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
    }

    function render(prog, zoom) {
      if (!geometry) measure();
      const { crownY, itemWidth, stepX, stepY, overlap } = geometry;
      const z = clamp(zoom || 0, 0, 1);
      const zEase = z * z * (3 - 2 * z);

      // The seal turns gently, then zooms smoothly into the camera as the portal to #approach.
      dialRotator.style.transform = 'rotate(' + (-prog * dialStep).toFixed(3) + 'deg)';
      dialWrap.style.setProperty('--orbit-portal-scale', (1 + zEase * (reduced.matches ? 0 : 3.4)).toFixed(3));

      const uiFade = clamp(1 - zEase * 2.1, 0, 1);
      if (topbarEl) topbarEl.style.opacity = uiFade.toFixed(3);
      if (centerInfoEl) {
        centerInfoEl.style.opacity = uiFade.toFixed(3);
        centerInfoEl.inert = uiFade < 0.4;
      }
      if (cornerMetaEl) cornerMetaEl.style.opacity = uiFade.toFixed(3);
      if (portalBlack) portalBlack.style.opacity = clamp((z - 0.32) / 0.68, 0, 1).toFixed(3);
      stage.classList.toggle('is-portal', z > 0.45);

      for (let i = 0; i < COUNT; i++) {
        const el = itemEls[i];
        const rel = i - prog;
        const absRel = Math.abs(rel);
        const focus = clamp(1 - absRel * 0.52, 0, 1);
        const itemScale = (0.72 + focus * 0.28) * ITEMS[i].scale * (1 + zEase * 0.32);
        const foot = (imageBottom[i] - 0.5) * itemWidth * itemScale;
        const x = rel * stepX * (1 + zEase * 0.55);
        const y = crownY + overlap - foot - rel * stepY - zEase * 120;
        const tilt = clamp(-rel * 4, -8, 8);
        const opacity = clamp(1 - Math.max(0, absRel - 1.55) * 1.4, 0, 1) * clamp(1 - zEase * 2.0, 0, 1);
        el.style.transform =
          'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0) ' +
          'translate(-50%, -50%) rotate(' + tilt.toFixed(2) + 'deg) scale(' + itemScale.toFixed(3) + ')';
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(100 - absRel * 20));
        el.style.pointerEvents = opacity > 0.4 ? 'auto' : 'none';
        el.tabIndex = opacity > 0.4 ? 0 : -1;
        el.setAttribute('aria-hidden', opacity <= 0.4 ? 'true' : 'false');
      }
      updateMetadata(clamp(Math.round(prog), 0, COUNT - 1));
    }

    function requestRender() {
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      const desired = clamp(targetProgress + dragOffset, 0, COUNT - 1);
      const dt = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 1 / 60;
      lastFrameTime = now;
      if (reduced.matches) {
        currentProgress = desired;
        currentZoom = zoomProgress;
        velocity = 0;
      } else {
        const omega = 16;
        const displacement = currentProgress - desired;
        const c = velocity + omega * displacement;
        const decay = Math.exp(-omega * dt);
        currentProgress = clamp(desired + (displacement + c * dt) * decay, 0, COUNT - 1);
        velocity = (velocity - omega * c * dt) * decay;
        if (Math.abs(desired - currentProgress) < 0.001 && Math.abs(velocity) < 0.015) {
          currentProgress = desired;
          velocity = 0;
        }
        currentZoom += (zoomProgress - currentZoom) * Math.min(1, dt * 10);
        if (Math.abs(zoomProgress - currentZoom) < 0.001) currentZoom = zoomProgress;
      }
      render(currentProgress, currentZoom);
      if (currentProgress !== desired || velocity !== 0 || currentZoom !== zoomProgress) requestRender();
      else lastFrameTime = 0;
    }

    function setScrollProgress(progress) {
      if (performance.now() < navigationUntil || isDragging) return;
      // Collection selections occupy 84%; the final 16% is a short handoff.
      const orbitFrac = clamp(progress / 0.84, 0, 1);
      targetProgress = clamp(Math.round(orbitFrac * (COUNT - 1)), 0, COUNT - 1);
      zoomProgress = progress <= 0.84 ? 0 : clamp((progress - 0.84) / 0.16, 0, 1);
      dragOffset = 0;
      if (header) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 64 && rect.bottom >= 64) {
          if (progress > 0.875) header.classList.remove('is-on-light');
          else header.classList.add('is-on-light');
        }
      }
      requestRender();
    }

    function goToIndex(idx) {
      idx = clamp(Math.round(idx), 0, COUNT - 1);
      targetProgress = idx;
      zoomProgress = 0;
      dragOffset = 0;
      navigationUntil = performance.now() + 1300;
      requestRender();
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const range = Math.max(1, track.offsetHeight - stage.offsetHeight);
      const y = trackTop + (idx / (COUNT - 1)) * 0.84 * range;
      if (window.lenis && typeof window.lenis.scrollTo === 'function' && !reduced.matches) {
        window.lenis.scrollTo(y, { duration: 0.85 });
      } else {
        window.scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' });
      }
    }

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a') || e.pointerType === 'touch' || zoomProgress > 0.4) return;
      isDragging = true;
      didDrag = false;
      dragStartX = e.clientX;
      dragStartOffset = dragOffset;
      stage.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) didDrag = true;
      dragOffset = clamp(dragStartOffset - dx / 220, -targetProgress, COUNT - 1 - targetProgress);
      requestRender();
    }, { passive: true });
    function endDrag() {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove('is-dragging');
      if (didDrag) goToIndex(targetProgress + dragOffset);
      else dragOffset = 0;
      requestRender();
      setTimeout(() => { didDrag = false; }, 30);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('wheel', () => { navigationUntil = 0; }, { passive: true });
    window.addEventListener('touchstart', () => { navigationUntil = 0; }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea, select') || document.body.classList.contains('has-modal')) return;
      const rect = stage.getBoundingClientRect();
      if (rect.top > 120 || rect.bottom < window.innerHeight - 120) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(targetProgress + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });

    // One-time fade in on entering the section; no perpetual animation while offscreen.
    if (!reduced.matches && 'IntersectionObserver' in window) {
      stage.classList.add('is-awaiting-reveal');
      const entrance = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        stage.classList.remove('is-awaiting-reveal');
        stage.classList.add('is-entering');
        entrance.disconnect();
      }, { threshold: 0.12 });
      entrance.observe(stage);
    }

    const resize = () => { measure(); requestRender(); };
    window.addEventListener('resize', resize, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);

    if (typeof window.ScrollTrigger !== 'undefined' && typeof window.gsap !== 'undefined') {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => setScrollProgress(self.progress),
        onRefresh: (self) => { measure(); setScrollProgress(self.progress); }
      });
      window.ScrollTrigger.create({
        trigger: section,
        start: 'top 64px',
        end: 'bottom 64px',
        onEnter: () => header && header.classList.add('is-on-light'),
        onLeave: () => header && header.classList.remove('is-on-light'),
        onEnterBack: () => header && header.classList.toggle('is-on-light', zoomProgress < 0.2),
        onLeaveBack: () => header && header.classList.remove('is-on-light')
      });
    } else {
      const onScroll = () => {
        const progress = -track.getBoundingClientRect().top / Math.max(1, track.offsetHeight - stage.offsetHeight);
        setScrollProgress(clamp(progress, 0, 1));
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    measure();
    render(currentProgress, currentZoom);
    requestRender();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOrbit);
  } else {
    initOrbit();
  }
})();
