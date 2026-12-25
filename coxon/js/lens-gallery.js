/* ==========================================================================
   COXON — scroll-driven optical reel gallery
   - Pure Vanilla WebGL GLSL fragment shader (zero external dependencies)
   - Curved optical aperture flares near the viewport edges
   - Crisp rounded-corner portrait cards inside the center aperture
   - Finite horizontal reel progression driven by vertical scrolling
   ========================================================================== */

(function () {
  'use strict';

  const nodes = Array.from(document.querySelectorAll('#lens-showcase .lens-fallback-card'));
  const COUNT = nodes.length;
  if (!COUNT) return;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const mod = (n, m) => ((n % m) + m) % m;

  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  // Exact curved cylindrical optical lens shader matching reference frames:
  // Center cards stay straight & rounded; edges flare vertically & magnify!
  const FRAG_SRC = `
    precision highp float;
    varying vec2 v_uv;

    uniform vec2 u_res;
    uniform float u_scroll;
    uniform float u_cardW;      // card width in normalized screen x
    uniform float u_gap;        // gap in normalized screen x
    uniform float u_cardH;      // half-height in screen y (center region)
    uniform float u_flare;
    uniform float u_radius;     // corner radius in px
    uniform float u_imgAspects[${COUNT}];
    ${Array.from({length: COUNT}, (_, i) => 'uniform sampler2D u_tex' + i + ';').join('\n')}
    const vec3 BG = vec3(0.9647, 0.9490, 0.9255);

    vec4 sampleCard(float idx, vec2 uv) {
      ${Array.from({length: COUNT - 1}, (_, i) => 'if (idx < ' + (i + 0.5) + ') return texture2D(u_tex' + i + ', uv);').join('\n')}
      return texture2D(u_tex${COUNT - 1}, uv);
    }

    float getAspect(float idx) {
      ${Array.from({length: COUNT - 1}, (_, i) => 'if (idx < ' + (i + 0.5) + ') return u_imgAspects[' + i + '];').join('\n')}
      return u_imgAspects[${COUNT - 1}];
    }

    float roundedRectSDF(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + vec2(r);
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    }

    void main() {
      vec2 uv = v_uv;
      float aspect = u_res.x / max(u_res.y, 1.0);

      // Normalized distance from center x: -1 .. +1
      float nx = (uv.x - 0.5) * 2.0;
      float absNx = abs(nx);

      // Optical flare factor kicks in cleanly past center 3 cards
      float edgeMask = smoothstep(0.57, 1.0, absNx);
      float flare = pow(edgeMask, 1.9);

      // Vertical aperture curve: straight across center, flares gracefully outward at edges
      float flareAmt = u_flare;
      float localHalfH = u_cardH + flare * flareAmt;

      // Subtle cylindrical horizontal stretch at the edges
      float lensX = nx * (1.0 - flare * 0.14);
      float worldX = lensX * 0.5 + u_scroll;

      // Center vertically at y = 0.54 (matching generous lower margin for PETAL/FINISH label)
      float centerY = 0.52;
      float dy = (uv.y - centerY);

      // Vertical magnification curve (soft pull inside edge lens)
      float localV = dy / (localHalfH * 2.0) + 0.5;

      // Card pitch & infinite modular wrap across 5 cards
      float pitch = u_cardW + u_gap;
      float slotF = floor((worldX + pitch * 0.5) / pitch);
      float localX = (worldX - slotF * pitch); // -pitch/2 .. +pitch/2
      float cardIdx = mod(mod(slotF, ${COUNT}.0) + ${COUNT}.0, ${COUNT}.0);

      // Compute pixel-accurate rounded-rect SDF
      vec2 halfPx = vec2(u_cardW * 0.5 * u_res.x, localHalfH * u_res.y);
      vec2 pPx = vec2(localX * u_res.x, dy * u_res.y);
      float r = mix(u_radius, 0.0, flare * 0.85);
      float dist = roundedRectSDF(pPx, halfPx, r);

      float mask = 1.0 - smoothstep(-1.0, 1.2, dist);
      if (mask <= 0.002) {
        gl_FragColor = vec4(BG, 1.0);
        return;
      }

      // Compute cover UV inside each card so photos never squash
      float uIn = localX / u_cardW + 0.5;
      float vIn = 1.0 - localV; // flip image y
      float cardAspect = (u_cardW * aspect) / max(localHalfH * 2.0, 0.001);
      float imgAspect = getAspect(cardIdx);

      vec2 imgUV = vec2(uIn, vIn);
      if (imgAspect > cardAspect) {
        float scale = cardAspect / imgAspect;
        imgUV.x = (uIn - 0.5) * scale + 0.5;
      } else {
        float scale = imgAspect / cardAspect;
        imgUV.y = (vIn - 0.5) * scale + 0.5;
      }

      // Delicate glass optical dispersion near the extreme lens edge
      vec3 col;
      if (flare > 0.08) {
        float shift = flare * 0.0018 * sign(nx);
        col.r = sampleCard(cardIdx, clamp(imgUV + vec2(shift, 0.0), 0.002, 0.998)).r;
        col.g = sampleCard(cardIdx, clamp(imgUV, 0.002, 0.998)).g;
        col.b = sampleCard(cardIdx, clamp(imgUV - vec2(shift, 0.0), 0.002, 0.998)).b;
      } else {
        col = sampleCard(cardIdx, clamp(imgUV, 0.002, 0.998)).rgb;
      }

      // Delicate warm editorial tone polish matching alabaster studio
      col = mix(col, col * vec3(1.03, 1.0, 0.96), 0.16);
      gl_FragColor = vec4(mix(BG, col, mask), 1.0);
    }
  `;

  function createShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('WebGL shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initLensGallery() {
    const section = document.getElementById('lens-showcase');
    const stage = document.getElementById('lens-stage');
    const canvas = document.getElementById('lens-canvas');
    const header = document.getElementById('site-header');
    if (!section || !stage || !canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = nodes.map(node => {
      const img = node.querySelector('img');
      const src = (node.dataset.reelSrc || '').trim();
      let video = null;
      if (src) {
        video = document.createElement('video');
        video.muted = video.defaultMuted = true;
        video.playsInline = video.loop = true;
        video.preload = 'none';
        video.poster = img.src;
        video.setAttribute('aria-label', img.alt || 'Gokz Automotive reel');
        video.dataset.src = src;
        video.hidden = true;
        node.appendChild(video);
      }
      return {node, img, video, loaded: false, playing: false, lastTime: -1};
    });

    function staticMode() {
      section.classList.remove('is-scroll-gallery', 'is-webgl');
      cards.forEach(({node, video}) => {
        node.style.removeProperty('transform');
        node.style.removeProperty('z-index');
        node.style.removeProperty('visibility');
        if (!video) return;
        if (!video.getAttribute('src')) video.src = video.dataset.src;
        video.controls = true;
        video.hidden = false;
      });
    }
    if (reduced.matches) { staticMode(); return; }
    section.classList.add('is-scroll-gallery');

    let gl, program;
    const u = {};
    let textures = [], webgl = false, readyPosters = 0;
    const aspects = new Float32Array(COUNT).fill(9 / 16);
    let width = 1, height = 1, cardW = .19, cardH = .29, gap = .02;
    let target = 0, current = 0, frame = 0, active = -1;
    let visible = false, playVisible = false, dirty = true, ownedHeader = false;

    function schedule() {
      dirty = true;
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function upload(i, source) {
      if (!webgl || !source) return false;
      try {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        const w = source.videoWidth || source.naturalWidth;
        const h = source.videoHeight || source.naturalHeight;
        if (w && h) aspects[i] = w / h;
        return true;
      } catch (err) { return false; }
    }

    function initGL() {
      try {
        gl = canvas.getContext('webgl', {alpha: false, antialias: true});
        if (!gl || gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < COUNT) return;
        const vs = createShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        if (!vs || !fs) return;
        program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
        gl.useProgram(program);
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
        const pos = gl.getAttribLocation(program, 'a_pos');
        gl.enableVertexAttribArray(pos);
        gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
        ['res','scroll','cardW','gap','cardH','radius','imgAspects','flare'].forEach(name => {
          u[name] = gl.getUniformLocation(program, 'u_' + name);
        });
        textures = cards.map((card, i) => {
          const tex = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
            new Uint8Array([22,18,17,255]));
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.uniform1i(gl.getUniformLocation(program, 'u_tex' + i), i);
          return tex;
        });
        webgl = true;
        cards.forEach((card, i) => {
          const ready = () => {
            if (!card.loaded && card.img.naturalWidth && upload(i, card.img)) {
              card.loaded = true;
              readyPosters++;
              if (readyPosters === COUNT) section.classList.add('is-webgl');
              schedule();
            }
          };
          card.img.addEventListener('load', ready);
          // The five small posters must be ready before WebGL replaces CSS.
          card.img.loading = 'eager';
          if (card.img.complete) ready();
        });
      } catch (err) { webgl = false; }
    }

    function resize() {
      if (reduced.matches) return;
      const rect = stage.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const mobile = width <= 768;
      const pixelWidth = Math.min(width * (mobile ? .70 : .235), height * .64 * 9 / 16);
      const pixelHeight = pixelWidth * 16 / 9;
      cardW = pixelWidth / width;
      cardH = pixelHeight / (2 * height);
      gap = Math.max(12, width * (mobile ? .026 : .014)) / width;
      stage.style.setProperty('--lens-card-width', pixelWidth + 'px');
      stage.style.setProperty('--lens-card-height', pixelHeight + 'px');
      section.style.setProperty('--lens-travel', Math.max(1, COUNT - 1) * (mobile ? 76 : 66) + 'svh');
      if (webgl) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform1f(u.cardW, cardW);
        gl.uniform1f(u.gap, gap);
        gl.uniform1f(u.cardH, cardH);
        gl.uniform1f(u.radius, 14 * dpr);
        gl.uniform1f(u.flare, mobile ? .15 : .20);
      }
      sync();
    }

    function sync() {
      if (reduced.matches) return;
      const rect = section.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const range = Math.max(1, section.offsetHeight - stage.offsetHeight);
      const p = clamp(-rect.top / range, 0, 1);
      // Hold the first/last centered card briefly at the scroll boundaries.
      target = clamp((p - .06) / .88, 0, 1) * (COUNT - 1);
      const overlap = Math.max(0, Math.min(stageRect.bottom, innerHeight) - Math.max(0, stageRect.top));
      visible = overlap > 0;
      playVisible = overlap >= Math.min(stageRect.height, innerHeight) * .6 && !document.hidden;
      const headerHeight = header ? header.offsetHeight : 64;
      const inHeader = rect.top <= headerHeight && rect.bottom > headerHeight;
      if (header && inHeader !== ownedHeader) {
        ownedHeader = inHeader;
        header.classList.toggle('is-lens-light', inHeader);
      }
      if (!visible) {
        current = target;
        setActive(-1);
        dirty = true;
        return;
      }
      schedule();
    }

    function setActive(index) {
      if (index === active) return;
      active = index;
      cards.forEach((card, i) => {
        const v = card.video;
        if (!v) return;
        if (i === index) {
          if (!v.getAttribute('src')) v.src = v.dataset.src;
          v.hidden = false;
          v.play().then(() => {
            if (active !== i) { v.pause(); return; }
            card.playing = true;
            card.lastTime = -1;
            v.hidden = false;
            schedule();
          }).catch(() => { card.playing = false; if (active === i) v.hidden = true; });
        } else {
          v.pause();
          card.playing = false;
          v.hidden = true;
          if (card.loaded) upload(i, card.img);
        }
      });
    }

    function render() {
      const pitch = cardW + gap;
      // CSS fallback tracks the same position if WebGL is unavailable.
      cards.forEach((card, i) => {
        const rel = mod(i - current + COUNT / 2, COUNT) - COUNT / 2;
        const dx = rel * pitch * width;
        const edge = clamp((Math.abs(dx) / (width * .5) - .48) / .52, 0, 1);
        card.node.style.transform = 'translate(-50%, -50%) translateX(' + dx.toFixed(2) + 'px) scaleY(' + (1 + edge * .38).toFixed(3) + ')';
        card.node.style.zIndex = String(Math.round(100 - Math.abs(rel) * 10));
        card.node.style.visibility = Math.abs(dx) > width * .5 + cardW * width ? 'hidden' : 'visible';
      });
      if (!webgl) return;
      const card = cards[active];
      if (card && card.playing && card.video.readyState >= 2 && card.video.currentTime !== card.lastTime) {
        if (upload(active, card.video)) card.lastTime = card.video.currentTime;
      }
      gl.uniform1f(u.scroll, current * pitch);
      gl.uniform1fv(u.imgAspects, aspects);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function tick() {
      frame = 0;
      if (reduced.matches) return;
      const delta = target - current;
      if (Math.abs(delta) > .001 && visible) {
        current += delta * .24;
        dirty = true;
      } else if (current !== target) {
        current = target;
        dirty = true;
      }
      setActive(playVisible ? clamp(Math.round(current), 0, COUNT - 1) : -1);
      const playing = active >= 0 && cards[active].playing;
      if (dirty || playing) { dirty = false; render(); }
      if ((visible && Math.abs(target - current) > .001) || playing) frame = requestAnimationFrame(tick);
    }

    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      webgl = false;
      section.classList.remove('is-webgl');
      schedule();
    });
    initGL();
    resize();
    window.addEventListener('resize', resize, {passive: true});
    window.addEventListener('scroll', sync, {passive: true});
    window.addEventListener('load', sync, {once: true});
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(sync, {threshold: [0, .6, 1]}).observe(stage);
    }
    if (reduced.addEventListener) reduced.addEventListener('change', () => {
      if (!reduced.matches) return;
      visible = playVisible = false;
      setActive(-1);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (header) header.classList.remove('is-lens-light');
      staticMode();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLensGallery);
  } else {
    initLensGallery();
  }
})();
