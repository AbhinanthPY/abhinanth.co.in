# Gokz Automotive — Cinematic Automotive Website V2

A standalone HTML5, CSS3, Vanilla JavaScript, GSAP 3.15.1, ScrollTrigger, and Lenis landing experience built for **Gokz Automotive** (Palode, Thiruvananthapuram).

The previous project in `/Users/abhinanth/Desktop/websitework/gokz` was left completely untouched.

## Structure

```
coxon-website-v2/
  index.html
  css/
    style.css          Core design system, hero, statement, studies, craft, workshop, footer, modals
    animations.css     Motion states, blur-to-sharp splits, reduced-motion overrides
    responsive.css     Dedicated layouts (1920px, 1440px, 1280px, tablet, mobile)
  js/
    main.js            Lenis + GSAP sync, navigation drawer, cursor pill, magnets, modals, slider
    scroll-animation.js Progressive canvas frame scrubber + coordinated GSAP ScrollTrigger timeline
    image-trail.js     Bounded 14-item DOM pool RAF photographic trail + preload + cleanup
  assets/
    videos/
      1224.mp4         Preserved original 7.333s hero video (1920×1080, 30 fps, 220 frames)
      silverline.mp4   Silent editorial study montage
      silverline.webm  Silent editorial study montage (WebM)
    frames/
      desktop/         220 WebP frames (1280×720) for zero-stall scrubbing
      mobile/          111 WebP frames (720×405) for fast mobile scrubbing
      manifest.json    Measured duration, frame counts and stage timestamps
    images/            Supplied COXON automotive photographs + hero poster & interior stills
    icons/             Geometric COXON brand mark & favicon
  vendor/
    gsap.min.js        GSAP 3.15.1 (local, offline-ready)
    ScrollTrigger.min.js
    lenis.min.js
```

## Measured Hero Video Stage Map (`1224.mp4` — 7.333s, 30 fps)

The original file is preserved verbatim at `assets/videos/1224.mp4` and decoded into progressive WebP frame sequences for smooth forward/reverse Canvas scrubbing with nearest-loaded-frame fallback and a coalesced `<video>` seek fallback.

| Stage | Frames | Timestamp | Role |
|-------|--------|-----------|------|
| A. Lineup | `0–19` | `0.00s – 0.63s` | Three-vehicle dark studio lineup + split word headline entrance |
| B. Approach | `19–67` | `0.63s – 2.23s` | Dolly toward Polo; headline dissolves smoothly |
| C. Front Reveal | `67–105` | `2.23s – 3.50s` | Pure Polo 3/4-front and GOKZON flank |
| D. Windshield | `105–130` | `3.50s – 4.33s` | Rise across yellow hood toward dark windshield |
| E. Cabin Entry | `130–148` | `4.33s – 4.93s` | Smooth entry past windshield and A-pillars |
| F. Interior | `148–194` | `4.93s – 6.47s` | Both front seats clearly visible; second brand statement enters |
| G. Blackout | `194–219` | `6.47s – 7.33s` | Coordinated fade into deep obsidian black |
| H. Archive Canvas | virtual hold | `7.33s – 10.00s` | Statement + CTAs + interactive cursor image trail (desktop) |

## Local Preview

```bash
cd coxon-website-v2
python3 -m http.server 4180 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:4180/`.

## COXON WhatsApp catalogue (/shop/)

The new shop is independent of the landing-page scroll effects. Open `shop/index.html` (or `/shop/` through the local preview server). The original landing page Shop navigation and Explore more items link lead there.

- `shop/catalogue.js`: categories and editable example product records. The example imagery and descriptions are not confirmed inventory.
- `shop/index.html`: searchable catalogue.
- `shop/product.html?id=forged-graphite`: shareable product details.
- Each record's `whatsappUrl` must contain its actual WhatsApp Business product share link (copy the URL from the client's catalogue). The “Get more details” control becomes a direct link to that specific product. Until the URL is supplied, it displays a copyable enquiry message instead of redirecting to an invented number.
- Set the top-level `whatsappUrl` to the studio's general WhatsApp Business link when provided.
- No online cart, checkout, payment, live stock or automatic WhatsApp catalogue synchronisation is enabled.
- Product asset paths are relative to `assets/images/`. Use compressed WebP product photos.
