/* ==========================================================================
   COXON — Orbital Zoom Portal & Full Dark Editorial Scroll Choreography
   - Drives 3-stage pinned zoom-card pillars (#pillars-zoom)
   - Pixel-faithful char-by-char wave scrub on "considered." & "Ordinary"
     (white -> Polo yellow accent -> dim charcoal sweep matching video)
   - Floating vertical wheel portrait parallax inside #statement-band
   - Sticky split services subtle lift + edge-to-edge image parallax
   - "Ordinary" -> top-down car glide -> "Ends Here" (#ordinary-ends)
   ========================================================================== */

(function () {
  'use strict';

  function splitChars(el) {
    if (!el || el.dataset.charSplit === '1') return el ? el.querySelectorAll('.wave-char') : [];
    el.dataset.charSplit = '1';
    const text = el.textContent;
    el.textContent = '';
    const chars = [];
    for (let i = 0; i < text.length; i++) {
      const span = document.createElement('span');
      span.className = 'wave-char';
      span.textContent = text[i];
      el.appendChild(span);
      chars.push(span);
    }
    return chars;
  }

  function applyCharWave(chars, progress) {
    const n = chars.length;
    if (!n) return;
    // Sweep a glowing accent beam of ~2 letters across the word
    const head = progress * (n + 2.2) - 0.6;
    for (let i = 0; i < n; i++) {
      const c = chars[i];
      if (i < head - 1.55) {
        c.classList.add('is-lit');
        c.classList.remove('is-accent');
      } else if (i < head + 0.55) {
        c.classList.remove('is-lit');
        c.classList.add('is-accent');
      } else {
        c.classList.remove('is-lit', 'is-accent');
      }
    }
  }

  function initEditorial() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    // Enable pinned sticky choreography (fixes Safari/static fallback stacking bug!)
    document.documentElement.classList.add('editorial-motion');
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // 1. Continuous Center-Expanding Square Pillars (#pillars-zoom)
    //    Matches reference recording: smooth clip-path growth from exact center,
    //    blurred warm-pewter background crossfade, naturally scrolling chapters & char wave.
    const pzSection = document.getElementById('pillars-zoom');
    if (pzSection) {
      const bg0 = document.getElementById('pz-bg-0');
      const bg1 = document.getElementById('pz-bg-1');
      const bg2 = document.getElementById('pz-bg-2');
      const layer0 = document.getElementById('pz-layer-0');
      const layer1 = document.getElementById('pz-layer-1');
      const layer2 = document.getElementById('pz-layer-2');
      const img0 = layer0 ? layer0.querySelector('img') : null;
      const img1 = layer1 ? layer1.querySelector('img') : null;
      const img2 = layer2 ? layer2.querySelector('img') : null;
      const pzProgress = document.getElementById('pz-ref-progress-fill');

      function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
      function smooth(v) { const x = clamp01(v); return x * x * (3 - 2 * x); }

      function updatePillars(p) {
        // Chapter transition windows along 0.00 -> 1.00 scroll progress:
        // 0.00 - 0.18: Identity settled full square
        // 0.18 - 0.50: Insight smoothly expands from exact center (clip-path inset 50% -> 0%)
        // 0.50 - 0.62: Insight settled full square
        // 0.62 - 0.94: Cohesion smoothly expands from exact center (clip-path inset 50% -> 0%)
        const t1 = smooth((p - 0.18) / 0.32);
        const t2 = smooth((p - 0.62) / 0.32);

        if (layer1) {
          const ins = (1 - t1) * 50;
          layer1.style.clipPath = 'inset(' + ins.toFixed(2) + '% ' + ins.toFixed(2) + '% ' + ins.toFixed(2) + '% ' + ins.toFixed(2) + '%)';
        }
        if (layer2) {
          const ins = (1 - t2) * 50;
          layer2.style.clipPath = 'inset(' + ins.toFixed(2) + '% ' + ins.toFixed(2) + '% ' + ins.toFixed(2) + '% ' + ins.toFixed(2) + '%)';
        }

        // Crisp subtle counter-zoom inside each square as it expands!
        if (img0) img0.style.transform = 'scale(' + (1 + t1 * 0.08).toFixed(3) + ')';
        if (img1) img1.style.transform = 'scale(' + (1.28 - t1 * 0.28 + t2 * 0.08).toFixed(3) + ')';
        if (img2) img2.style.transform = 'scale(' + (1.28 - t2 * 0.28).toFixed(3) + ')';

        // Smooth warm blurred background crossfade
        if (bg0) bg0.style.opacity = (1 - t1 * 0.85).toFixed(3);
        if (bg1) bg1.style.opacity = (t1 * (1 - t2)).toFixed(3);
        if (bg2) bg2.style.opacity = t2.toFixed(3);

        if (pzProgress) {
          pzProgress.style.transform = 'scaleX(' + clamp01(p).toFixed(4) + ')';
        }
      }

      updatePillars(0);

      ScrollTrigger.create({
        trigger: pzSection,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => updatePillars(self.progress),
        onRefresh: (self) => updatePillars(self.progress)
      });

      // Per-character light-beam wave on each pillar title as it enters center viewport
      pzSection.querySelectorAll('[data-pz-wave]').forEach((titleEl) => {
        const chars = splitChars(titleEl);
        applyCharWave(chars, 0.25);
        ScrollTrigger.create({
          trigger: titleEl,
          start: 'top 82%',
          end: 'top 32%',
          scrub: true,
          onUpdate: (self) => applyCharWave(chars, Math.max(0.18, self.progress))
        });
      });
    }

    // 2. Per-Character Scroll Wave on "considered." inside #statement-band
    const sbBand = document.getElementById('statement-band');
    const sbWaveEl = sbBand ? sbBand.querySelector('[data-char-wave]') : null;
    if (sbBand && sbWaveEl) {
      const chars = splitChars(sbWaveEl);
      applyCharWave(chars, 0.34); // crisp iconic mid-sweep resting frame on initial entry!

      ScrollTrigger.create({
        trigger: sbBand,
        start: 'top 72%',
        end: 'bottom 42%',
        scrub: true,
        onUpdate: (self) => {
          applyCharWave(chars, self.progress);
        }
      });

      // Subtle floating portrait frame parallax
      const frame = document.getElementById('sb-media-frame');
      if (frame) {
        gsap.fromTo(
          frame,
          { y: 28, scale: 0.97 },
          {
            y: -28,
            scale: 1.01,
            ease: 'none',
            scrollTrigger: {
              trigger: sbBand,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true
            }
          }
        );
      }

      // Soft staggered line lift as #statement-band enters
      const lines = sbBand.querySelectorAll('.sb-line');
      if (lines.length) {
        gsap.fromTo(
          lines,
          { y: 22, opacity: 0.25 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.08,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sbBand,
              start: 'top 80%',
              once: true
            }
          }
        );
      }
    }

    // 3. "Ordinary" (per-char wave) -> Top-Down Car Glide -> "Ends Here"
    const ordTrack = document.getElementById('ordinary-track');
    if (ordTrack) {
      const ordWord = document.getElementById('ordinary-word');
      const ordCar = document.getElementById('ordinary-car');
      const ordEnds = document.getElementById('ordinary-ends-copy');
      const ordChars = splitChars(ordWord);
      applyCharWave(ordChars, 0.72);

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: ordTrack,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.3,
          onUpdate: (self) => {
            applyCharWave(ordChars, Math.min(1, 0.55 + self.progress * 1.45));
          }
        }
      });

      gsap.set(ordWord, { opacity: 1, y: 0, scale: 1 });
      gsap.set(ordCar, { opacity: 0, yPercent: 68, scale: 0.88 });
      gsap.set(ordEnds, { opacity: 0, y: 40 });

      tl
        .to(ordWord, { opacity: 0, y: -56, scale: 0.94, duration: 0.32, ease: 'power2.in' }, 0.08)
        .to(ordCar, { opacity: 1, yPercent: 0, scale: 1.0, duration: 0.44, ease: 'power2.out' }, 0.16)
        .to(ordCar, { yPercent: -26, scale: 1.06, duration: 0.4, ease: 'power1.inOut' }, 0.62)
        .to(ordEnds, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, 0.66);
    }

    // 4. Scroll parallax on Approach background
    const approachImg = document.querySelector('.approach-bg img');
    if (approachImg) {
      gsap.fromTo(
        approachImg,
        { yPercent: -6, scale: 1.08 },
        {
          yPercent: 6,
          scale: 1.02,
          ease: 'none',
          scrollTrigger: {
            trigger: '#approach',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    }

    // 5. Subtle parallax on full-bleed sticky service photographs
    gsap.utils.toArray('.srv-right img').forEach((img) => {
      gsap.fromTo(
        img,
        { yPercent: -5 },
        {
          yPercent: 5,
          ease: 'none',
          scrollTrigger: {
            trigger: img.parentElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEditorial);
  } else {
    initEditorial();
  }
})();
