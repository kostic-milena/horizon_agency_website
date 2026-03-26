/**
 * HORIZON — Animations.js
 * ─────────────────────────────────────────────────────
 * GSAP + ScrollTrigger module for all cinematic animations.
 * Handles:
 *   1. Hero cinematic entrance timeline
 *   2. Watch face rotation on scroll
 *   3. Movement SVG expansion / escapement reveal
 *   4. Spec items and material staggered reveals
 *   5. Tick marks generation on the watch dial
 * ─────────────────────────────────────────────────────
 */

export class Animations {
  constructor() {
    this.gsap = window.gsap;
    this.ScrollTrigger = window.ScrollTrigger;
    this._registeredTriggers = [];
  }

  /**
   * Bootstrap all animations. Called from Main.js after DOM ready.
   */
  init() {
    this.gsap.registerPlugin(this.ScrollTrigger);
    this._buildWatchTickMarks();
    this._runHeroEntrance();
    this._runLiveWatchHands();
    this._triggerWatchRotation();
    this._triggerMovementExpansion();
    this._triggerSpecReveal();
    this._triggerMaterialReveal();
    this._animateHeaderOnScroll();
  }

  /**
   * Programmatically draw 60 tick marks on the watch dial.
   * Uses SVG lines around a circle with alternating major/minor ticks.
   */
  _buildWatchTickMarks() {
    const container = document.getElementById('tickContainer');
    if (!container) return;

    const cx = 220, cy = 220, r = 118;
    const totalTicks = 60;

    for (let i = 0; i < totalTicks; i++) {
      const angleDeg = (i / totalTicks) * 360 - 90;
      const angleRad = (angleDeg * Math.PI) / 180;
      const isMajor = i % 5 === 0;

      const tickLength = isMajor ? 10 : 5;
      const outerR = r;
      const innerR = r - tickLength;

      const x1 = cx + outerR * Math.cos(angleRad);
      const y1 = cy + outerR * Math.sin(angleRad);
      const x2 = cx + innerR * Math.cos(angleRad);
      const y2 = cy + innerR * Math.sin(angleRad);

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1.toFixed(2));
      line.setAttribute('y1', y1.toFixed(2));
      line.setAttribute('x2', x2.toFixed(2));
      line.setAttribute('y2', y2.toFixed(2));
      line.setAttribute('stroke', isMajor ? 'rgba(201,168,76,0.5)' : 'rgba(201,168,76,0.18)');
      line.setAttribute('stroke-width', isMajor ? '1.5' : '0.8');

      container.appendChild(line);
    }
  }

  /**
   * Cinematic hero entrance.
   * Staggered timeline: eyebrow → headline → descriptor → actions → watch.
   */
  _runHeroEntrance() {
    const tl = this.gsap.timeline({ delay: 0.3 });

    // 1. Eyebrow line sweeps in
    tl.fromTo('.hero__eyebrow-line',
      { scaleX: 0 },
      { scaleX: 1, duration: 0.9, ease: 'power3.out' }
    );

    // 2. Eyebrow text fades up alongside line
    tl.fromTo('.hero__eyebrow',
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' },
      '<+0.1'
    );

    // 3. Main headline "HORIZON" slams up
    tl.fromTo('.hero__headline-top',
      { opacity: 0, y: 60, skewY: 4 },
      { opacity: 1, y: 0, skewY: 0, duration: 1.1, ease: 'expo.out' },
      '<+0.2'
    );

    // 4. Italic subtitle glides in slightly after
    tl.fromTo('.hero__headline-sub',
      { opacity: 0, y: 40 },
      { opacity: 1, y: 0, duration: 1.0, ease: 'expo.out' },
      '<+0.15'
    );

    // 5. Descriptor text
    tl.fromTo('.hero__descriptor',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' },
      '<+0.25'
    );

    // 6. CTA buttons
    tl.fromTo('.hero__actions',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' },
      '<+0.2'
    );

    // 7. Watch drifts in from right with a subtle glow bloom
    tl.fromTo('.hero__watch-stage',
      { opacity: 0, x: 50, scale: 0.92, rotateZ: -6 },
      { opacity: 1, x: 0, scale: 1, rotateZ: 0, duration: 1.6, ease: 'expo.out' },
      0.4
    );

    // 8. Glow rings fade in
    tl.fromTo('.hero__watch-glow-ring',
      { opacity: 0, scale: 0.7 },
      { opacity: 1, scale: 1, duration: 1.8, ease: 'expo.out', stagger: 0.2 },
      0.8
    );

    // 9. Scroll indicator
    tl.fromTo('.hero__scroll-indicator',
      { opacity: 0, y: -10 },
      { opacity: 1, y: 0, duration: 0.6 },
      '<+0.5'
    );

    return tl;
  }

  /**
   * Animate live watch hands using real current time.
   */
  _runLiveWatchHands() {
    const now = new Date();
    const hours   = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    // Compute rotation angles
    const hourDeg   = (hours * 30) + (minutes * 0.5);
    const minuteDeg = (minutes * 6) + (seconds * 0.1);
    const secDeg    = seconds * 6;

    // Set initial positions
    const hourEl   = document.getElementById('hourHand');
    const minuteEl = document.getElementById('minuteHand');
    const secondEl = document.getElementById('secondsHand');

    if (hourEl)   this.gsap.set(hourEl,   { rotation: hourDeg,   transformOrigin: '220px 220px' });
    if (minuteEl) this.gsap.set(minuteEl, { rotation: minuteDeg, transformOrigin: '220px 220px' });
    if (secondEl) this.gsap.set(secondEl, { rotation: secDeg,    transformOrigin: '220px 220px' });

    // Tick the second hand every second
    let currentSec = secDeg;
    setInterval(() => {
      currentSec += 6;
      if (secondEl) {
        this.gsap.to(secondEl, {
          rotation: currentSec,
          transformOrigin: '220px 220px',
          duration: 0.25,
          ease: 'back.out(2)',
        });
      }
    }, 1000);
  }

  /**
   * Scroll-driven watch face rotation.
   * The entire watch group rotates ±30deg as user scrolls through hero.
   */
  _triggerWatchRotation() {
    const watchSVG = document.getElementById('watchSVG');
    if (!watchSVG) return;

    // Parallax: watch face gently rotates
    this.ScrollTrigger.create({
      trigger: '.hero',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5,
      onUpdate: (self) => {
        const progress = self.progress;

        // Whole watch tilts slightly
        this.gsap.set(watchSVG, {
          rotateZ: progress * 12,
          scale: 1 + progress * 0.06,
        });

        // Bezel independently rotates (simulate crown winding)
        this.gsap.set('#watchHands', {
          rotateZ: progress * 30,
          transformOrigin: '220px 220px',
        });

        // Crown rotates outward
        this.gsap.set('#watchCrown', {
          x: progress * 8,
        });

        // Lugs expand slightly (engineered feel)
        this.gsap.set('#watchLugs', {
          scaleY: 1 + progress * 0.04,
          transformOrigin: '220px 220px',
        });
      }
    });
  }

  /**
   * Scroll-driven movement SVG expansion.
   * As user scrolls into the product section, gear train and escapement
   * expand outward like an exploded technical diagram.
   */
  _triggerMovementExpansion() {
    const movTL = this.gsap.timeline({
      scrollTrigger: {
        trigger: '.product',
        start: 'top 75%',
        end: 'top 20%',
        scrub: 1.8,
      }
    });

    // Baseplate fades in
    movTL.fromTo('#mvBasePlate',
      { opacity: 0, scale: 0.88, transformOrigin: '250px 250px' },
      { opacity: 1, scale: 1, ease: 'power2.out' },
      0
    );

    // Main barrel drifts up-right
    movTL.fromTo('#mvBarrel',
      { x: 0, y: 0, opacity: 0, scale: 0.8, transformOrigin: '310px 180px' },
      { x: 12, y: -10, opacity: 1, scale: 1, ease: 'power3.out' },
      0.1
    );

    // Center wheel expands in place
    movTL.fromTo('#mvCenterWheel',
      { scale: 0.7, opacity: 0, transformOrigin: '250px 250px' },
      { scale: 1, opacity: 1, ease: 'back.out(1.4)' },
      0.15
    );

    // Third wheel slides in
    movTL.fromTo('#mvThirdWheel',
      { x: 10, y: 10, opacity: 0, transformOrigin: '185px 295px' },
      { x: 0, y: 0, opacity: 1, ease: 'power2.out' },
      0.2
    );

    // Escapement group expands dramatically
    movTL.fromTo('#mvEscapement',
      { scale: 0.6, opacity: 0, x: -10, y: 15, transformOrigin: '200px 350px' },
      { scale: 1, opacity: 1, x: 0, y: 0, ease: 'back.out(1.2)' },
      0.25
    );

    // Balance wheel has its own spring
    movTL.fromTo('#mvBalance',
      { scale: 0, rotation: -45, opacity: 0, transformOrigin: '245px 320px' },
      { scale: 1, rotation: 0, opacity: 1, ease: 'back.out(1.7)' },
      0.35
    );

    // Bridges fade over
    movTL.fromTo('#mvBridges',
      { opacity: 0 },
      { opacity: 1, ease: 'power1.inOut' },
      0.4
    );

    // Gear train rotates as it appears
    movTL.fromTo('#mvGearTrain',
      { rotation: -20, transformOrigin: '250px 250px' },
      { rotation: 0, ease: 'power2.out' },
      0
    );

    // Continuous slow rotation of gear train on scroll
    this.ScrollTrigger.create({
      trigger: '.product',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 2,
      onUpdate: (self) => {
        this.gsap.set('#mvBarrel',       { rotation: self.progress * 180, transformOrigin: '310px 180px' });
        this.gsap.set('#mvCenterWheel',  { rotation: self.progress * -280, transformOrigin: '250px 250px' });
        this.gsap.set('#mvThirdWheel',   { rotation: self.progress * 360, transformOrigin: '185px 295px' });
        this.gsap.set('#mvEscapeWheel',  { rotation: self.progress * -420, transformOrigin: '155px 385px' });
        this.gsap.set('#mvBalance',      { rotation: Math.sin(self.progress * Math.PI * 6) * 25, transformOrigin: '245px 320px' });
        this.gsap.set('#mvPallet',       { rotation: Math.sin(self.progress * Math.PI * 6 + 1) * 8, transformOrigin: '190px 350px' });
      }
    });
  }

  /**
   * Staggered reveal of spec items as user scrolls into view.
   */
  _triggerSpecReveal() {
    const items = document.querySelectorAll('[data-reveal]');
    items.forEach((el, i) => {
      this.ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          this.gsap.to(el, {
            opacity: 1,
            x: 0,
            y: 0,
            duration: 0.7,
            delay: i * 0.08,
            ease: 'power3.out',
            onComplete: () => el.classList.add('is-revealed'),
          });
        }
      });
    });
  }

  /**
   * Animate material list items.
   */
  _triggerMaterialReveal() {
    const materials = document.querySelectorAll('.product__material');
    materials.forEach((el, i) => {
      this.ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          this.gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 0.65,
            delay: i * 0.12,
            ease: 'expo.out',
            onComplete: () => el.classList.add('is-revealed'),
          });
        }
      });
    });
  }

  /**
   * Header tightens as the user scrolls away from top.
   */
  _animateHeaderOnScroll() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    ScrollTrigger.create({
      start: 'top -80',
      onUpdate: (self) => {
        if (self.scroll() > 80) {
          header.style.setProperty('--header-bg', 'rgba(5,5,5,0.95)');
          header.querySelector('::before');
          header.style.backdropFilter = 'blur(12px)';
          header.style.webkitBackdropFilter = 'blur(12px)';
        }
      }
    });
  }

  /**
   * Refresh ScrollTrigger (called after Barba page transitions).
   */
  refresh() {
    this.ScrollTrigger.refresh();
  }

  /**
   * Kill all active ScrollTriggers (called before Barba page leave).
   */
  killAll() {
    this.ScrollTrigger.getAll().forEach(t => t.kill());
  }
}
