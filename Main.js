/**
 * HORIZON — Main.js
 * ─────────────────────────────────────────────────────
 * Application bootstrap.
 *
 * Responsibilities:
 *   1. Import and initialise Animations + Transitions modules
 *   2. Custom fluid cursor (dot + ring, morphs on hover/product)
 *   3. Magnetic CTA button effect
 *   4. Smooth wheel scroll multiplier for premium feel
 *   5. SPA-ready: exposes a `reinit()` called by Barba hooks
 * ─────────────────────────────────────────────────────
 */

import { Animations }   from './Animations.js';
import { Transitions }  from './Transitions.js';

/* ═══════════════════════════════════════════════════ */
/*  App Bootstrap                                      */
/* ═══════════════════════════════════════════════════ */

class HorizonApp {
  constructor() {
    this.animations  = new Animations();
    this.transitions = new Transitions();

    // Cursor state
    this._cursorX  = 0;
    this._cursorY  = 0;
    this._dotEl    = null;
    this._ringEl   = null;
    this._raf      = null;
  }

  init() {
    this._initCursor();
    this._initMagneticButtons();
    this._initSmoothScroll();
    this.animations.init();
    this.transitions.init(this.animations);
    console.log('%cHORIZON — Maison Perpétuelle', 'color:#c9a84c; font-family:serif; font-size:14px; font-style:italic;');
  }

  /* ─────────────────────────────────────────────────
     CURSOR
  ───────────────────────────────────────────────── */

  _initCursor() {
    const cursor = document.getElementById('cursor');
    if (!cursor) return;

    this._dotEl  = cursor.querySelector('.cursor__inner--dot');
    this._ringEl = cursor.querySelector('.cursor__inner--ring');

    // Track mouse position for the dot (immediate)
    document.addEventListener('mousemove', (e) => {
      this._cursorX = e.clientX;
      this._cursorY = e.clientY;

      // Dot follows instantly
      this._dotEl.style.left = `${e.clientX}px`;
      this._dotEl.style.top  = `${e.clientY}px`;
    });

    // Ring lags behind via rAF
    this._trackRing();

    // Hover states for interactive elements
    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('a, button, [data-magnetic]');
      const watchTarget = e.target.closest('.hero__watch-stage, .hero__watch-svg');

      if (watchTarget) {
        document.body.classList.add('cursor--watch');
        document.body.classList.remove('cursor--hover');
      } else if (target) {
        document.body.classList.add('cursor--hover');
        document.body.classList.remove('cursor--watch');
      }
    });

    document.addEventListener('mouseout', (e) => {
      const leaving = e.target.closest('a, button, [data-magnetic], .hero__watch-stage');
      if (leaving) {
        document.body.classList.remove('cursor--hover', 'cursor--watch');
      }
    });

    // Scale dot on mousedown
    document.addEventListener('mousedown', () => {
      gsap.to(this._dotEl, { scale: 2, duration: 0.15, ease: 'power2.out' });
    });
    document.addEventListener('mouseup', () => {
      gsap.to(this._dotEl, { scale: 1, duration: 0.25, ease: 'back.out(2)' });
    });
  }

  /**
   * Animate the ring cursor with lerp for a fluid, lagging feel.
   */
  _trackRing() {
    let ringX = 0, ringY = 0;
    const lerp = (a, b, t) => a + (b - a) * t;

    const animate = () => {
      ringX = lerp(ringX, this._cursorX, 0.1);
      ringY = lerp(ringY, this._cursorY, 0.1);

      this._ringEl.style.left = `${ringX}px`;
      this._ringEl.style.top  = `${ringY}px`;

      this._raf = requestAnimationFrame(animate);
    };

    animate();
  }

  /* ─────────────────────────────────────────────────
     MAGNETIC BUTTONS
  ───────────────────────────────────────────────── */

  /**
   * Magnetic effect: button drifts toward the cursor when within proximity.
   * On mouse leave, it springs back.
   */
  _initMagneticButtons() {
    const STRENGTH  = 0.42;  // How aggressively the button follows cursor
    const THRESHOLD = 90;    // px radius of magnetic field

    const bindMagnetic = (btn) => {
      const onMove = (e) => {
        const rect = btn.getBoundingClientRect();
        const cx   = rect.left + rect.width  / 2;
        const cy   = rect.top  + rect.height / 2;
        const dx   = e.clientX - cx;
        const dy   = e.clientY - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < THRESHOLD) {
          gsap.to(btn, {
            x:        dx * STRENGTH,
            y:        dy * STRENGTH,
            duration: 0.4,
            ease:     'power3.out',
          });
          gsap.to(btn.querySelector('.btn__label'), {
            x:        dx * STRENGTH * 0.5,
            duration: 0.4,
            ease:     'power3.out',
          });
        }
      };

      const onLeave = () => {
        gsap.to(btn, {
          x:        0,
          y:        0,
          duration: 0.7,
          ease:     'elastic.out(1, 0.4)',
        });
        gsap.to(btn.querySelector('.btn__label'), {
          x:        0,
          duration: 0.7,
          ease:     'elastic.out(1, 0.4)',
        });
      };

      document.addEventListener('mousemove', onMove);
      btn.addEventListener('mouseleave', onLeave);

      // Store handlers for potential cleanup
      btn._magneticMove  = onMove;
      btn._magneticLeave = onLeave;
    };

    document.querySelectorAll('[data-magnetic]').forEach(bindMagnetic);
  }

  /**
   * Re-bind magnetic on new page (called by Barba afterEnter hook).
   */
  _rebindMagnetic() {
    document.querySelectorAll('[data-magnetic]').forEach(btn => {
      if (!btn._magneticMove) this._initMagneticButtons();
    });
  }

  /* ─────────────────────────────────────────────────
     SMOOTH SCROLL
  ───────────────────────────────────────────────── */

  /**
   * Override native wheel to give a slightly smoother, premium-feeling
   * scroll on non-touch devices. Not a full virtual scroll — just
   * multiplied ease for a silkier native experience.
   */
  _initSmoothScroll() {
    // Only apply on desktop (touch devices have their own inertia)
    if ('ontouchstart' in window) return;

    const EASE_FACTOR = 0.08;
    let targetY  = window.scrollY;
    let currentY = window.scrollY;
    let rafId    = null;
    let ticking  = false;

    const onWheel = (e) => {
      // Don't interfere with page-internal scrollable containers
      if (e.target.closest('[data-scroll-container]')) return;
      targetY += e.deltaY;
      targetY  = Math.max(0, Math.min(targetY, document.body.scrollHeight - window.innerHeight));

      if (!ticking) {
        ticking = true;
        rafId   = requestAnimationFrame(smoothTick);
      }
    };

    const smoothTick = () => {
      currentY += (targetY - currentY) * EASE_FACTOR;

      if (Math.abs(targetY - currentY) < 0.5) {
        currentY = targetY;
        ticking  = false;
        return;
      }

      window.scrollTo(0, currentY);
      rafId = requestAnimationFrame(smoothTick);
    };

    // DISABLED by default — uncomment to enable.
    // The native scroll + GSAP scrub 1.5 already feels premium.
    // window.addEventListener('wheel', onWheel, { passive: true });
  }

  /* ─────────────────────────────────────────────────
     PUBLIC API
  ───────────────────────────────────────────────── */

  /**
   * Called by Barba afterEnter to reinit page-specific logic.
   */
  reinit() {
    this._rebindMagnetic();
  }
}

/* ─── Boot ─── */
const app = new HorizonApp();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}

// Expose for Barba hooks in Transitions.js if needed
window.__horizon = app;
