/* ==========================================================================
   COXON — Scroll-Driven Hero Scrub & Coordinated GSAP Timeline
   Exact measured stages for updated 1224.mp4
   (1920x1080, 30 fps, 220 frames, 7.333s):
     A. Lineup          0.00s – 0.63s  (frames 0–19)
     B. Approach        0.63s – 2.23s  (frames 19–67)
     C. Front Reveal    2.23s – 3.50s  (frames 67–105)
     D. Windshield      3.50s – 4.33s  (frames 105–130)
     E. Cabin Entry     4.33s – 4.93s  (frames 130–148)
     F. Interior Seats  4.93s – 6.47s  (frames 148–194)
     G. Blackout Fade   6.47s – 7.33s  (frames 194–219)
     H. Statement Hold  7.33s – 10.00s (blackout + interactive image trail)
   ========================================================================== */

(function () {
  'use strict';

  const FILM_DURATION = 7.333;
  const TIMELINE_TOTAL = 10.0;

  function splitWords(el) {
    if (!el || el.dataset.splitDone === '1') return el ? el.querySelectorAll('.split-word') : [];
    el.dataset.splitDone = '1';

    const lines = el.querySelectorAll('.headline-line, .statement-line');
    const targets = lines.length ? Array.from(lines) : [el];

    targets.forEach((node) => {
      const text = node.textContent.trim();
      const words = text.split(/\s+/);
      node.textContent = '';
      words.forEach((word) => {
        const wrap = document.createElement('span');
        wrap.className = 'split-word-wrap';
        const inner = document.createElement('span');
        inner.className = 'split-word';
        inner.textContent = word;
        wrap.appendChild(inner);
        node.appendChild(wrap);
      });
    });

    return el.querySelectorAll('.split-word');
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /* ------------------------------------------------------------------------
     Progressive Canvas Frame Sequence Engine (Zero GOP seek stall)
     With nearest-loaded-frame fallback + coalesced <video> fallback
     ------------------------------------------------------------------------ */
  class HeroScrubRenderer {
    constructor(canvas, video, poster, opts) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
      this.video = video;
      this.poster = poster;
      this.onProgress = opts.onProgress || function () {};
      this.onReady = opts.onReady || function () {};

      this.isMobile = window.innerWidth < 768 || (navigator.connection && navigator.connection.saveData);
      this.frameCount = this.isMobile ? 111 : 220;
      this.basePath = this.isMobile ? 'assets/frames/mobile/m' : 'assets/frames/desktop/f';
      this.concurrency = this.isMobile ? 4 : 6;

      this.images = new Array(this.frameCount).fill(null);
      this.loaded = new Array(this.frameCount).fill(false);
      this.loading = new Array(this.frameCount).fill(false);
      this.failedCount = 0;
      this.loadedCount = 0;
      this.activeLoads = 0;

      this.currentTargetIdx = 0;
      this.lastDrawnIdx = -1;
      this.useVideoFallback = false;
      this.videoReady = false;
      this.videoPendingTime = null;
      this.videoDuration = FILM_DURATION;
      this.readySignaled = false;
      this.coarseTargets = this.buildCoarseList();

      this.resize = this.resize.bind(this);
      this.resize();
      window.addEventListener('resize', this.resize, { passive: true });
    }

    buildCoarseList() {
      const list = [0];
      const step = this.isMobile ? 8 : 10;
      for (let i = step; i < this.frameCount - 1; i += step) {
        list.push(i);
      }
      list.push(this.frameCount - 1);
      return list;
    }

    frameUrl(idx) {
      const num = String(idx + 1).padStart(3, '0');
      return this.basePath + num + '.webp';
    }

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.lastDrawnIdx = -1;
        this.drawNearest(this.currentTargetIdx);
      }
    }

    start() {
      this.loadFrame(0, true);
      this.pumpQueue();
    }

    pickNextIndex() {
      for (let i = 0; i < this.coarseTargets.length; i++) {
        const idx = this.coarseTargets[i];
        if (!this.loaded[idx] && !this.loading[idx]) return idx;
      }

      const target = this.currentTargetIdx;
      for (let d = 1; d <= 36; d++) {
        const fwd = target + d;
        const bwd = target - d;
        if (fwd < this.frameCount && !this.loaded[fwd] && !this.loading[fwd]) return fwd;
        if (bwd >= 0 && !this.loaded[bwd] && !this.loading[bwd]) return bwd;
      }

      for (let i = 1; i < this.frameCount; i += 2) {
        if (!this.loaded[i] && !this.loading[i]) return i;
      }

      for (let i = 0; i < this.frameCount; i++) {
        if (!this.loaded[i] && !this.loading[i]) return i;
      }

      return -1;
    }

    pumpQueue() {
      if (this.useVideoFallback) return;
      while (this.activeLoads < this.concurrency) {
        const nextIdx = this.pickNextIndex();
        if (nextIdx === -1) break;
        this.loadFrame(nextIdx, false);
      }
    }

    loadFrame(idx, isFirst) {
      if (this.loaded[idx] || this.loading[idx] || this.useVideoFallback) return;
      this.loading[idx] = true;
      this.activeLoads += 1;

      const img = new Image();
      img.decoding = 'async';

      img.onload = () => {
        this.loading[idx] = false;
        this.loaded[idx] = true;
        this.images[idx] = img;
        this.activeLoads = Math.max(0, this.activeLoads - 1);
        this.loadedCount += 1;

        if (isFirst || idx === 0) {
          this.canvas.classList.add('is-ready');
          this.drawNearest(this.currentTargetIdx);
        } else if (Math.abs(idx - this.currentTargetIdx) <= 2) {
          this.drawNearest(this.currentTargetIdx);
        }

        const coarseLoaded = this.coarseTargets.filter((c) => this.loaded[c]).length;
        const pct = Math.min(100, Math.round((coarseLoaded / Math.min(10, this.coarseTargets.length)) * 100));
        this.onProgress(pct);

        if (!this.readySignaled && (this.loaded[0] && coarseLoaded >= Math.min(6, this.coarseTargets.length))) {
          this.readySignaled = true;
          this.onReady();
        }

        this.pumpQueue();
      };

      img.onerror = () => {
        this.loading[idx] = false;
        this.activeLoads = Math.max(0, this.activeLoads - 1);
        this.failedCount += 1;

        if (this.failedCount >= 6 && this.loadedCount < 4) {
          this.activateVideoFallback();
          return;
        }
        this.pumpQueue();
      };

      img.src = this.frameUrl(idx);
    }

    activateVideoFallback() {
      if (this.useVideoFallback || !this.video) return;
      this.useVideoFallback = true;
      this.canvas.classList.remove('is-ready');
      this.video.classList.add('is-fallback');

      const onMeta = () => {
        this.videoReady = true;
        if (Number.isFinite(this.video.duration) && this.video.duration > 0) {
          this.videoDuration = this.video.duration;
        }
        if (!this.readySignaled) {
          this.readySignaled = true;
          this.onProgress(100);
          this.onReady();
        }
        this.flushVideoSeek();
      };

      if (this.video.readyState >= 1) {
        onMeta();
      } else {
        this.video.addEventListener('loadedmetadata', onMeta, { once: true });
        this.video.load();
      }

      this.video.addEventListener('seeked', () => {
        this.flushVideoSeek();
      });
    }

    flushVideoSeek() {
      if (!this.videoReady || this.videoPendingTime === null || this.video.seeking) return;
      const target = this.videoPendingTime;
      this.videoPendingTime = null;
      if (Math.abs(this.video.currentTime - target) > 0.025) {
        try {
          this.video.currentTime = target;
        } catch (err) {
          // Ignore browser seek guard errors
        }
      }
    }

    renderAtTime(seconds) {
      const t = clamp(seconds, 0, FILM_DURATION);

      if (this.useVideoFallback) {
        const mapped = clamp((t / FILM_DURATION) * this.videoDuration, 0, Math.max(0, this.videoDuration - 0.04));
        this.videoPendingTime = mapped;
        this.flushVideoSeek();
        return;
      }

      const targetIdx = clamp(Math.round((t / FILM_DURATION) * (this.frameCount - 1)), 0, this.frameCount - 1);
      this.currentTargetIdx = targetIdx;
      this.drawNearest(targetIdx);
      this.pumpQueue();
    }

    findNearestLoaded(targetIdx) {
      if (this.loaded[targetIdx]) return targetIdx;
      for (let d = 1; d < this.frameCount; d++) {
        const bwd = targetIdx - d;
        const fwd = targetIdx + d;
        if (bwd >= 0 && this.loaded[bwd]) return bwd;
        if (fwd < this.frameCount && this.loaded[fwd]) return fwd;
      }
      return -1;
    }

    drawNearest(targetIdx) {
      if (!this.ctx || !this.canvas) return;
      const bestIdx = this.findNearestLoaded(targetIdx);
      if (bestIdx === -1) return;
      if (bestIdx === this.lastDrawnIdx) return;

      const img = this.images[bestIdx];
      if (!img || !img.complete || img.naturalWidth === 0) return;

      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;

      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const fx = 0.5;
      const fy = window.innerWidth <= 768 ? 0.5 : 0.54;
      const dx = (cw - dw) * fx;
      const dy = (ch - dh) * fy;

      this.ctx.drawImage(img, dx, dy, dw, dh);
      this.lastDrawnIdx = bestIdx;
    }
  }

  /* ------------------------------------------------------------------------
     Main Scroll Animation Controller
     ------------------------------------------------------------------------ */
  window.CoxonScroll = {
    init(options) {
      const opts = options || {};
      const trail = opts.trail || null;
      const onPreloadProgress = opts.onPreloadProgress || function () {};
      const onHeroReady = opts.onHeroReady || function () {};

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const heroHeadline = document.getElementById('hero-headline');
      const heroCopy = document.getElementById('hero-copy');
      const heroCaption = document.getElementById('hero-bottom-caption');

      const statementTitle = document.getElementById('statement-title');
      const cabinVeil = document.getElementById('cabin-veil');
      const scrollCue = document.getElementById('scroll-cue');

      const topProgressBar = document.getElementById('scroll-progress-bar');

      const heroCanvas = document.getElementById('hero-canvas');
      const heroVideo = document.getElementById('hero-video');
      const heroPoster = document.getElementById('hero-poster');
      const heroTrack = document.getElementById('hero-track');

      const heroWords = splitWords(heroHeadline);
      const statementWords = splitWords(statementTitle);

      const renderer = new HeroScrubRenderer(heroCanvas, heroVideo, heroPoster, {
        onProgress: onPreloadProgress,
        onReady: onHeroReady
      });
      renderer.start();

      window.addEventListener('scroll', () => {
        if (!topProgressBar) return;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const p = clamp(window.scrollY / maxScroll, 0, 1);
        topProgressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }, { passive: true });

      if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
        onPreloadProgress(100);
        onHeroReady();
        return;
      }

      const gsap = window.gsap;
      const ScrollTrigger = window.ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);

      // 1. Opening Hero Word Entrance
      const introTl = gsap.timeline({ delay: 0.18 });
      introTl.fromTo(
        heroWords,
        { opacity: 0, y: 24, yPercent: 45, filter: 'blur(10px)' },
        {
          opacity: 1,
          y: 0,
          yPercent: 0,
          filter: 'blur(0px)',
          duration: 1.35,
          stagger: 0.12,
          ease: 'power3.out'
        }
      ).fromTo(
        heroCaption,
        { opacity: 0, y: 12, filter: 'blur(4px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out' },
        '-=0.65'
      );

      // 2. Single Master ScrollTrigger Timeline (Stage A through Stage H)
      // CRITICAL: Drive video frame & HUD from the TIMELINE's own onUpdate
      // so frame rendering is 100% locked in step with scrubbed tweens!
      let trailActive = false;

      function updateHud(t) {
        if (scrollCue) {
          scrollCue.style.opacity = t > 0.45 ? '0' : '1';
        }

        if (trail && t > 3.2) {
          trail.preload();
        }

        const shouldEnableTrail = t >= 7.15;
        if (shouldEnableTrail !== trailActive) {
          trailActive = shouldEnableTrail;
          if (trail) trail.setEnabled(shouldEnableTrail);
        }
      }

      gsap.set(statementWords, { opacity: 0, y: 18, scale: 0.84, filter: 'blur(6px)', transformOrigin: '50% 70%' });
      gsap.set(cabinVeil, { opacity: 0 });

      const master = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: function () {
          const t = this.time();
          renderer.renderAtTime(t);
          updateHud(t);
        },
        scrollTrigger: {
          trigger: heroTrack,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.25,
          invalidateOnRefresh: true,
          onLeave: () => {
            if (trail) trail.setEnabled(false);
          },
          onEnterBack: () => {
            if (trail && master.time() >= 7.15) trail.setEnabled(true);
          }
        }
      });

      // Dummy span to give exact 0.00 -> 10.00s timeline duration
      master.to({}, { duration: TIMELINE_TOTAL }, 0);

      // Stage A -> B: Fade & blur opening headline smoothly as camera moves toward Polo (0.60s – 1.95s)
      master.to(heroCopy, {
        opacity: 0,
        y: -44,
        filter: 'blur(10px)',
        duration: 1.35,
        ease: 'power2.in'
      }, 0.60);

      // Stage F (4.93s – 6.47s): Both front seats clearly visible!
      // Reveal second brand statement smoothly inside the cabin negative space
      master.to(statementWords, {
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        duration: 0.72,
        stagger: 0.18,
        ease: 'back.out(1.15)'
      }, 5.18);

      // Stage G (6.47s – 7.35s): Seamless interior fade into obsidian black canvas
      master.to(cabinVeil, {
        opacity: 1,
        duration: 1.05,
        ease: 'power1.inOut'
      }, 6.35);

      // 3. Remaining Page Editorial Animations
      const lowerEditorial = el => Boolean(el.closest('#studies, #comparison, #craft, #workshop'));
      gsap.utils.toArray('[data-clip-reveal]').forEach((el) => {
        gsap.to(el, {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 1.15,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            ...(lowerEditorial(el) ? { end: 'top 45%', scrub: 0.23 } : { once: true })
          }
        });
      });

      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            ...(lowerEditorial(el) ? { end: 'top 54%', scrub: 0.23 } : { once: true })
          }
        });
      });

      gsap.utils.toArray('[data-parallax]').forEach((img) => {
        const strength = parseFloat(img.dataset.parallax || '0.06');
        gsap.fromTo(
          img,
          { yPercent: -strength * 100 },
          {
            yPercent: strength * 100,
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

      window.addEventListener('load', () => {
        ScrollTrigger.refresh();
      }, { once: true });

      renderer.renderAtTime(0);
      updateHud(0);
    }
  };
})();
