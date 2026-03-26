/**
 * HORIZON — Transitions.js
 * ─────────────────────────────────────────────────────
 * Barba.js page transitions module.
 *
 * Architecture:
 *   - A luxury "curtain-wipe" transition using a DOM-injected overlay
 *   - The overlay slides in (covering old content), old page leaves,
 *     new page enters, overlay slides out
 *   - GSAP drives every motion; timing is tuned to feel cinematic
 *     without being sluggish (total ~1.2s)
 *
 * Exported class: Transitions
 *   .init(animationsInstance) — wires Barba hooks; receives the
 *   Animations instance so it can kill/restart ScrollTriggers.
 * ─────────────────────────────────────────────────────
 */

export class Transitions {
  constructor() {
    this._barba     = window.barba;
    this._gsap      = window.gsap;
    this._overlay   = null;
    this._animations = null;
  }

  /**
   * @param {Animations} animationsInstance
   */
  init(animationsInstance) {
    this._animations = animationsInstance;
    this._buildOverlay();
    this._registerHooks();
    this._registerTransitions();
    this._barba.init({
      prevent: ({ el }) => el.classList && el.classList.contains('no-barba'),
      transitions: [this._getLuxuryWipe()],
    });
  }

  /**
   * Build the full-screen curtain element once and keep it in the DOM.
   */
  _buildOverlay() {
    const el = document.createElement('div');
    el.id = 'barba-overlay';
    Object.assign(el.style, {
      position:        'fixed',
      inset:           '0',
      background:      'linear-gradient(135deg, #0c0b09 0%, #1a1814 50%, #0c0b09 100%)',
      zIndex:          '9000',
      transform:       'scaleY(0)',
      transformOrigin: 'top center',
      pointerEvents:   'none',
    });

    // Gold seam at the bottom of the curtain
    const seam = document.createElement('div');
    Object.assign(seam.style, {
      position:   'absolute',
      bottom:     '0',
      left:       '0',
      right:      '0',
      height:     '1px',
      background: 'linear-gradient(to right, transparent, #c9a84c, transparent)',
      opacity:    '0',
    });
    el.appendChild(seam);
    this._seam = seam;

    document.body.appendChild(el);
    this._overlay = el;
  }

  /**
   * Global Barba hooks for analytics / cursor state / etc.
   */
  _registerHooks() {
    const barba = this._barba;

    // Lock scroll during transition
    barba.hooks.before(() => {
      document.body.style.overflow = 'hidden';
    });

    barba.hooks.after(() => {
      document.body.style.overflow = '';
    });

    // Kill old ScrollTriggers before page leaves
    barba.hooks.beforeLeave(() => {
      if (this._animations) this._animations.killAll();
    });

    // Re-init animations once new page is in the DOM
    barba.hooks.afterEnter(() => {
      if (this._animations) {
        this._animations.init();
        this._animations.refresh();
      }
    });
  }

  /**
   * The main "luxury wipe" transition definition.
   *
   * Timeline:
   *   [0.0s] Curtain scaleY 0→1 from top     (0.55s, expo.inOut)
   *   [0.4s] Seam glows as curtain peaks      (0.3s)
   *   [0.55s] old container fades out          (instant, covered by curtain)
   *   [0.6s]  new container fades in beneath curtain (set opacity 0)
   *   [0.65s] Curtain scaleY 1→0 from bottom  (0.6s, expo.inOut)
   *   [0.75s] HORIZON wordmark briefly flashes in curtain center
   */
  _getLuxuryWipe() {
    const self   = this;
    const gsap   = this._gsap;

    return {
      name: 'luxury-wipe',

      async leave({ current }) {
        // Curtain sweeps DOWN covering current page
        await gsap.timeline()
          .set(self._overlay, { transformOrigin: 'top center' })
          .to(self._overlay, {
            scaleY:   1,
            duration: 0.55,
            ease:     'expo.inOut',
          })
          .to(self._seam, { opacity: 1, duration: 0.2 }, '<+0.3')
          .to(current.container, { opacity: 0, duration: 0.01 });
      },

      async enter({ next }) {
        // Set new page invisible while curtain is up
        gsap.set(next.container, { opacity: 0 });

        // Flash HORIZON logo briefly in the curtain
        self._flashWordmark();

        // Curtain sweeps UP, revealing new page
        await gsap.timeline()
          .to(self._seam, { opacity: 0, duration: 0.15 })
          .set(self._overlay, { transformOrigin: 'bottom center' })
          .to(self._overlay, {
            scaleY:   0,
            duration: 0.6,
            ease:     'expo.inOut',
          })
          .to(next.container, {
            opacity:  1,
            duration: 0.2,
          }, '<+0.4');
      },
    };
  }

  /**
   * Briefly shows the HORIZON wordmark inside the wipe curtain.
   */
  _flashWordmark() {
    const gsap = this._gsap;

    // Create wordmark if needed
    let wordmark = document.getElementById('barba-wordmark');
    if (!wordmark) {
      wordmark = document.createElement('div');
      wordmark.id = 'barba-wordmark';
      Object.assign(wordmark.style, {
        position:   'absolute',
        top:        '50%',
        left:       '50%',
        transform:  'translate(-50%, -50%)',
        fontFamily: "'Bebas Neue', sans-serif",
        fontSize:   'clamp(3rem, 8vw, 7rem)',
        letterSpacing: '0.3em',
        color:      'rgba(201,168,76,0.15)',
        opacity:    '0',
        whiteSpace: 'nowrap',
        userSelect: 'none',
        pointerEvents: 'none',
      });
      wordmark.textContent = 'HORIZON';
      this._overlay.appendChild(wordmark);
    }

    gsap.timeline()
      .to(wordmark, { opacity: 1, duration: 0.25, ease: 'power2.in' })
      .to(wordmark, { opacity: 0, duration: 0.25, ease: 'power2.out', delay: 0.15 });
  }
}
