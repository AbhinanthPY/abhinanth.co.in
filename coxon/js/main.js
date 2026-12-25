/* ==========================================================================
   COXON — Main Application Controller
   - Single-loop Lenis + GSAP ScrollTrigger sync (desktop fine-pointer only)
   - Preloader lifecycle (with hard safety timeout)
   - Editorial navigation drawer + hover preview + live Palode IST clock
   - Custom cursor pill + magnetic CTAs
   - Honest client-side Workshop Enquiry Brief generator
   ========================================================================== */

(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  function initPalodeClock() {
    const els = document.querySelectorAll('[data-palode-time]');
    if (!els.length) return;
    function update() {
      try {
        const now = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }).format(new Date());
        els.forEach((el) => { el.textContent = now; });
      } catch (e) {
        els.forEach((el) => { el.textContent = 'Kerala'; });
      }
    }
    update();
    setInterval(update, 30000);
  }

  function initSmoothScroll() {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReduced || typeof window.Lenis === 'undefined' || typeof window.gsap === 'undefined') {
      return null;
    }

    const lenis = new window.Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4
    });

    // Single synchronized RAF loop via GSAP ticker
    if (typeof window.ScrollTrigger !== 'undefined') {
      lenis.on('scroll', window.ScrollTrigger.update);
    }
    window.gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);

    // Smooth anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0, duration: 1.15 });
      });
    });

    return lenis;
  }

  function initHeader() {
    const header = document.getElementById('site-header');
    if (!header) return;
    function check() {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    }
    check();
    window.addEventListener('scroll', check, { passive: true });
  }

  function initNavDrawer(lenis) {
    const drawer = document.getElementById('nav-drawer');
    const toggle = document.getElementById('menu-toggle');
    const previewImg = document.getElementById('drawer-preview-img');
    if (!drawer || !toggle) return;

    function open() {
      drawer.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('has-modal');
      if (lenis) lenis.stop();
    }

    function close() {
      drawer.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('has-modal');
      if (lenis) lenis.start();
    }

    toggle.addEventListener('click', () => {
      if (drawer.hidden) open();
      else close();
    });

    drawer.querySelectorAll('[data-close-menu]').forEach((btn) => {
      btn.addEventListener('click', close);
    });

    drawer.querySelectorAll('.drawer-link[data-preview]').forEach((link) => {
      link.addEventListener('mouseenter', () => {
        if (previewImg && link.dataset.preview) {
          previewImg.src = link.dataset.preview;
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) close();
    });
  }

  function initCursorAndMagnets() {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReduced || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;
    const pill = document.getElementById('cursor-pill');
    const pillLabel = document.getElementById('cursor-pill-label');

    if (pill && pillLabel) {
      const xTo = gsap.quickTo(pill, 'left', { duration: 0.24, ease: 'power3.out' });
      const yTo = gsap.quickTo(pill, 'top', { duration: 0.24, ease: 'power3.out' });

      window.addEventListener('pointermove', (e) => {
        xTo(e.clientX);
        yTo(e.clientY);
      }, { passive: true });

      document.querySelectorAll('[data-cursor]').forEach((el) => {
        el.addEventListener('mouseenter', () => {
          pillLabel.textContent = el.dataset.cursor;
          pill.classList.add('is-visible');
        });
        el.addEventListener('mouseleave', () => {
          pill.classList.remove('is-visible');
        });
      });
    }

    // Restrained magnetic buttons
    document.querySelectorAll('.magnetic').forEach((btn) => {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
        const relY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        xTo(relX);
        yTo(relY);
      });

      btn.addEventListener('pointerleave', () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  function initEnquireModal(lenis) {
    const modal = document.getElementById('enquire-modal');
    const form = document.getElementById('enquire-form');
    const output = document.getElementById('enquire-output');
    const summary = document.getElementById('enq-summary');
    const copyBtn = document.getElementById('copy-brief-btn');
    const copyStatus = document.getElementById('copy-status');
    if (!modal || !form) return;

    function open() {
      modal.hidden = false;
      document.body.classList.add('has-modal');
      if (lenis) lenis.stop();
    }

    function close() {
      modal.hidden = true;
      document.body.classList.remove('has-modal');
      if (lenis) lenis.start();
    }

    document.querySelectorAll('[data-open-enquire]').forEach((btn) => {
      btn.addEventListener('click', open);
    });
    modal.querySelectorAll('[data-close-enquire]').forEach((btn) => {
      btn.addEventListener('click', close);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const vehicle = document.getElementById('enq-vehicle').value.trim();
      const focus = document.getElementById('enq-focus').value;
      const notes = document.getElementById('enq-notes').value.trim();

      const text = [
        'Gokz Automotive — Palode Enquiry Brief',
        'Vehicle: ' + vehicle,
        'Focus: ' + focus,
        notes ? 'Notes: ' + notes : 'Notes: Fitment and finish consultation'
      ].join('\n');

      summary.value = text;
      output.hidden = false;
      copyStatus.textContent = '';
    });

    copyBtn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary.value).then(() => {
          copyStatus.textContent = 'Brief copied to clipboard.';
        }).catch(() => {
          summary.select();
          copyStatus.textContent = 'Select and copy the text above.';
        });
      } else {
        summary.select();
        copyStatus.textContent = 'Select and copy the text above.';
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) close();
    });
  }

  function initPartsShowcase() {
    const showcase = document.querySelector('[data-parts-showcase]');
    if (!showcase || !('IntersectionObserver' in window)) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const track = showcase.querySelector('.parts-track');
    const group = showcase.querySelector('.parts-group');
    const toggle = showcase.querySelector('.parts-motion-toggle');
    const label = toggle.querySelector('.parts-motion-label');
    const clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('data-parts-clone', '');
    track.appendChild(clone);
    let paused = false;
    function updateMotion() {
      showcase.classList.toggle('is-animated', !motion.matches);
      toggle.hidden = motion.matches;
      clone.hidden = motion.matches;
    }
    toggle.addEventListener('click', () => {
      paused = !paused;
      showcase.classList.toggle('is-paused', paused);
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', paused ? 'Resume parts carousel' : 'Pause parts carousel');
      label.textContent = paused ? 'Play' : 'Pause';
    });
    updateMotion();
    if (motion.addEventListener) motion.addEventListener('change', updateMotion);
    const observer = new IntersectionObserver(([entry]) => {
      showcase.classList.toggle('is-in-view', entry.isIntersecting);
      if (entry.isIntersecting) showcase.classList.add('is-revealed');
    }, { threshold: 0.12 });
    observer.observe(showcase);
  }

  function createLiquidPreloader() {
    const preloader = document.getElementById('preloader');
    const wavePath = document.getElementById('gokz-wave-path');
    const waveSheen = document.getElementById('gokz-wave-sheen');
    const pctEl = document.getElementById('preloader-pct');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const SVG_W = 1000;
    const SVG_H = 320;
    const SAMPLES = 24;

    let targetPct = 0;
    let currentPct = 0;
    let heroReady = false;
    let done = false;
    let rafId = 0;
    let startTime = 0;
    let safetyTimer = 0;
    let settleTimer = 0;
    let lastDisplayedPct = -1;

    function buildWavePaths(progress, elapsedSec) {
      // Base waterline travels from just below bottom edge (338) to above top edge (-22)
      const p = Math.max(0, Math.min(1, progress));
      const baseY = 338 - p * 360;
      // Amplitude tapers cleanly to 0 at 0% and 100% so edges never clip awkwardly
      const envelope = Math.sin(p * Math.PI);
      const amp = reduced ? 0 : (14 * Math.max(0.28, envelope));
      const phase1 = elapsedSec * 4.2;
      const phase2 = elapsedSec * -2.8;

      let crest = '';
      for (let i = 0; i <= SAMPLES; i++) {
        const x = (i / SAMPLES) * SVG_W;
        const nx = (i / SAMPLES) * Math.PI * 2;
        const y = baseY
          + Math.sin(nx * 1.65 + phase1) * amp
          + Math.cos(nx * 3.1 + phase2) * (amp * 0.34);
        crest += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
      }
      return {
        fill: crest + 'L1000 360 L0 360 Z',
        sheen: crest.trim()
      };
    }

    function applyFrame(pct, elapsedSec) {
      const paths = buildWavePaths(pct / 100, elapsedSec);
      if (wavePath) wavePath.setAttribute('d', paths.fill);
      if (waveSheen) waveSheen.setAttribute('d', paths.sheen);
      const rounded = Math.round(pct);
      if (pctEl && rounded !== lastDisplayedPct) {
        lastDisplayedPct = rounded;
        pctEl.textContent = rounded + '%';
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function finish() {
      if (done) return;
      done = true;
      clearTimeout(safetyTimer);
      stopLoop();
      targetPct = 100;
      currentPct = 100;
      applyFrame(100, 0);
      if (preloader) {
        preloader.classList.add('is-filled');
        preloader.setAttribute('aria-label', 'Gokz Automotive ready');
        // Force a style flush so the final full-logo frame paints cleanly before fade
        void preloader.offsetWidth;
        preloader.classList.add('is-done');
        preloader.addEventListener('transitionend', (e) => {
          if (e.target === preloader && e.propertyName === 'opacity') {
            preloader.classList.add('is-settled');
            clearTimeout(settleTimer);
          }
        }, { once: true });
        settleTimer = setTimeout(() => {
          preloader.classList.add('is-settled');
        }, 1050);
      }
      document.body.classList.remove('is-loading');
    }

    function tick(now) {
      if (done) return;
      if (!startTime) startTime = now;
      const elapsedSec = (now - startTime) * 0.001;

      const delta = targetPct - currentPct;
      if (Math.abs(delta) < 0.35) {
        currentPct = targetPct;
      } else {
        // Liquid-smooth catchup to real loading progress (no artificial delay)
        const rate = heroReady ? 0.24 : 0.16;
        currentPct += delta * rate;
      }

      applyFrame(currentPct, elapsedSec);

      if (heroReady && currentPct >= 99.4) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function setProgress(pct) {
      if (done) return;
      const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
      if (clamped > targetPct) targetPct = clamped;
    }

    function markReady() {
      heroReady = true;
      setProgress(100);
    }

    // Track actual logo image readiness to show honest initial progress immediately
    const logoPreload = new Image();
    logoPreload.onload = () => {
      if (!done && targetPct < 8) setProgress(8);
    };
    logoPreload.onerror = () => {
      if (!done && targetPct < 8) setProgress(8);
    };
    logoPreload.src = 'assets/icons/gokz-logo.webp';

    // Window load safety signal in case frame loader finishes faster or errors out
    window.addEventListener('load', () => {
      if (!done && !heroReady && targetPct < 92) setProgress(92);
    }, { once: true });

    // Hard safety fallback so slow or broken networks can never trap the user
    safetyTimer = setTimeout(() => {
      markReady();
      finish();
    }, 4500);

    if (!preloader) {
      document.body.classList.remove('is-loading');
      return { setProgress: () => {}, markReady: () => {}, finish: () => {} };
    }

    applyFrame(0, 0);
    rafId = requestAnimationFrame(tick);

    return { setProgress, markReady, finish };
  }

  function boot() {
    const preloader = createLiquidPreloader();

    const lenis = initSmoothScroll();
    window.lenis = lenis;
    initHeader();
    initNavDrawer(lenis);
    initPalodeClock();
    initCursorAndMagnets();
    initPartsShowcase();
    initEnquireModal(lenis);

    const trailLayer = document.getElementById('trail-layer');
    const heroStage = document.getElementById('hero-stage');
    const trail = window.CoxonTrail ? new window.CoxonTrail.ImageTrail(trailLayer, heroStage) : null;

    if (window.CoxonScroll) {
      window.CoxonScroll.init({
        trail,
        onPreloadProgress: (pct) => preloader.setProgress(pct),
        onHeroReady: () => preloader.markReady()
      });
    } else {
      preloader.markReady();
      preloader.finish();
    }

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
