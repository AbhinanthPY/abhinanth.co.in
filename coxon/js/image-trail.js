/* ==========================================================================
   COXON — Interactive Photographic Image Trail
   - Bounded reusable DOM pool (14 items, zero unbounded creation)
   - Single requestAnimationFrame loop (idles automatically when inactive)
   - Distance-based spawn threshold (stops spawning when cursor stops)
   - GPU-friendly translate3d / scale / rotate transforms
   - pointer-events: none on all decorative trail layers
   ========================================================================== */

(function () {
  'use strict';

  const TRAIL_ASSETS = [
    { src: 'assets/images/scene-01.webp', portrait: false },
    { src: 'assets/images/red.webp', portrait: false },
    { src: 'assets/images/carbon.webp', portrait: false },
    { src: 'assets/images/scene-03.webp', portrait: false },
    { src: 'assets/images/trail.webp', portrait: false },
    { src: 'assets/images/artist.webp', portrait: true },
    { src: 'assets/images/wheel.webp', portrait: false },
    { src: 'assets/images/scene-02.webp', portrait: false },
    { src: 'assets/images/tail.webp', portrait: false },
    { src: 'assets/images/workshop.webp', portrait: false },
    { src: 'assets/images/scene-04.webp', portrait: false },
    { src: 'assets/images/mesh.webp', portrait: false },
    { src: 'assets/images/after.webp', portrait: false },
    { src: 'assets/images/bronze.webp', portrait: false }
  ];

  const POOL_SIZE = 14;
  const LIFE_MS = 1480;
  const IN_MS = 220;
  const OUT_MS = 560;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInQuad(t) {
    return t * t;
  }

  class ImageTrail {
    constructor(layerEl, stageEl) {
      this.layer = layerEl;
      this.stage = stageEl;
      this.enabled = false;
      this.preloaded = false;
      this.pool = [];
      this.cursor = 0;
      this.assetIndex = 0;
      this.zCounter = 10;
      this.rafId = null;

      this.hasLast = false;
      this.lastX = 0;
      this.lastY = 0;
      this.pointerX = 0;
      this.pointerY = 0;

      this.isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      this.prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this.onPointerMove = this.onPointerMove.bind(this);
      this.onPointerLeave = this.onPointerLeave.bind(this);
      this.tick = this.tick.bind(this);

      if (this.layer && this.stage && this.isFinePointer && !this.prefersReduced) {
        this.initPool();
        this.stage.addEventListener('pointermove', this.onPointerMove, { passive: true });
        this.stage.addEventListener('pointerleave', this.onPointerLeave, { passive: true });
      }
    }

    initPool() {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < POOL_SIZE; i++) {
        const el = document.createElement('div');
        el.className = 'trail-item';
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.loading = 'eager';
        img.draggable = false;
        el.appendChild(img);
        frag.appendChild(el);

        this.pool.push({
          el,
          img,
          active: false,
          born: 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          rot: 0,
          rotVel: 0,
          baseScale: 1
        });
      }
      this.layer.appendChild(frag);
    }

    preload() {
      if (this.preloaded || !this.isFinePointer || this.prefersReduced) return;
      this.preloaded = true;
      TRAIL_ASSETS.forEach((asset) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = asset.src;
      });
    }

    setEnabled(flag) {
      if (!this.isFinePointer || this.prefersReduced) return;
      const next = Boolean(flag);
      if (next === this.enabled) return;
      this.enabled = next;

      if (next) {
        this.preload();
        this.hasLast = false;
      } else {
        this.hasLast = false;
      }
    }

    getThreshold() {
      return clamp(window.innerWidth * 0.068, 78, 126);
    }

    onPointerMove(e) {
      if (!this.enabled || !this.stage) return;

      const rect = this.stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Ignore movements outside stage bounds
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      this.pointerX = x;
      this.pointerY = y;

      if (!this.hasLast) {
        this.lastX = x;
        this.lastY = y;
        this.hasLast = true;
        this.spawn(x, y, 0, 0);
        return;
      }

      const dx = x - this.lastX;
      const dy = y - this.lastY;
      const dist = Math.hypot(dx, dy);

      if (dist >= this.getThreshold()) {
        this.spawn(x, y, dx, dy);
        this.lastX = x;
        this.lastY = y;
      }
    }

    onPointerLeave() {
      this.hasLast = false;
    }

    spawn(x, y, dx, dy) {
      const slot = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % POOL_SIZE;

      const asset = TRAIL_ASSETS[this.assetIndex];
      this.assetIndex = (this.assetIndex + 1) % TRAIL_ASSETS.length;

      if (slot.img.getAttribute('src') !== asset.src) {
        slot.img.src = asset.src;
      }
      slot.el.classList.toggle('trail-item--portrait', asset.portrait);

      // Keep z-index bounded & cycling cleanly
      this.zCounter += 1;
      if (this.zCounter > 500) {
        this.zCounter = 10;
        this.pool.forEach((item, idx) => {
          item.el.style.zIndex = String(idx + 1);
        });
      }
      slot.el.style.zIndex = String(this.zCounter);

      const speed = clamp(Math.hypot(dx, dy), 0, 180);
      const nx = speed > 0 ? dx / speed : 0;
      const ny = speed > 0 ? dy / speed : 0;

      // Natural slight offset and restrained rotation
      slot.active = true;
      slot.born = performance.now();
      slot.x = x;
      slot.y = y;
      slot.vx = nx * (18 + speed * 0.24);
      slot.vy = ny * (18 + speed * 0.24) - 8;
      slot.rot = clamp(dx * 0.055, -6, 6) + (Math.random() - 0.5) * 3.5;
      slot.rotVel = (Math.random() - 0.5) * 3.2;
      slot.baseScale = 0.94 + Math.random() * 0.14;

      this.ensureLoop();
    }

    ensureLoop() {
      if (this.rafId === null) {
        this.rafId = requestAnimationFrame(this.tick);
      }
    }

    tick(now) {
      let anyActive = false;

      for (let i = 0; i < this.pool.length; i++) {
        const item = this.pool[i];
        if (!item.active) continue;

        const age = now - item.born;
        if (age >= LIFE_MS) {
          item.active = false;
          item.el.style.opacity = '0';
          item.el.style.transform = 'translate3d(-9999px, -9999px, 0)';
          continue;
        }

        anyActive = true;
        const p = age / LIFE_MS;
        const driftEase = easeOutCubic(p);

        const tx = item.x + item.vx * driftEase;
        const ty = item.y + item.vy * driftEase;
        const rot = item.rot + item.rotVel * driftEase;

        let opacity = 1;
        let scale = item.baseScale;

        if (age < IN_MS) {
          const tIn = easeOutCubic(age / IN_MS);
          opacity = tIn * 0.92;
          scale = item.baseScale * (0.76 + 0.24 * tIn);
        } else if (age > LIFE_MS - OUT_MS) {
          const tOut = (age - (LIFE_MS - OUT_MS)) / OUT_MS;
          opacity = (1 - easeInQuad(tOut)) * 0.92;
          scale = item.baseScale * (1 - 0.1 * easeInQuad(tOut));
        } else {
          opacity = 0.92;
          scale = item.baseScale;
        }

        item.el.style.opacity = opacity.toFixed(3);
        item.el.style.transform =
          'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) ' +
          'translate(-50%, -50%) ' +
          'rotate(' + rot.toFixed(2) + 'deg) ' +
          'scale(' + scale.toFixed(3) + ')';
      }

      if (anyActive) {
        this.rafId = requestAnimationFrame(this.tick);
      } else {
        this.rafId = null;
      }
    }

    clear() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.pool.forEach((item) => {
        item.active = false;
        item.el.style.opacity = '0';
        item.el.style.transform = 'translate3d(-9999px, -9999px, 0)';
      });
    }

    destroy() {
      this.clear();
      if (this.stage) {
        this.stage.removeEventListener('pointermove', this.onPointerMove);
        this.stage.removeEventListener('pointerleave', this.onPointerLeave);
      }
    }
  }

  window.CoxonTrail = {
    ImageTrail
  };
})();
