/**
 * script.js — Birthday Wishes Website
 * ─────────────────────────────────────────────────────────────
 * Modules:
 *   1. Screen navigation (goTo / transitions)
 *   2. Confetti engine (canvas-based, self-contained)
 *   3. Background music toggle
 *   4. Gift box interaction
 *   5. Typewriter effect
 *   6. Photo gallery slider
 *   7. Final celebration burst
 *   8. Progress navigation sync
 * ─────────────────────────────────────────────────────────────
 * REPLACE instructions are marked with "REPLACE:" comments.
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════
   1. SCREEN NAVIGATION
═══════════════════════════════════════════════════════════════ */

/** Ordered list of screen IDs — matches the HTML structure. */
const SCREENS = [
  'screen-welcome',
  'screen-gift',
  'screen-message',
  'screen-gallery',
  'screen-final',
];

let currentScreen = 'screen-welcome';

/**
 * Navigate to a screen by ID.
 * Applies exit class to current, then swaps to new screen.
 * @param {string} targetId  — ID of the destination screen element.
 */
function goTo(targetId) {
  if (targetId === currentScreen) return;

  const prev = document.getElementById(currentScreen);
  const next = document.getElementById(targetId);
  if (!prev || !next) return;

  // Trigger exit animation on current screen
  prev.classList.add('exit');

  setTimeout(() => {
    prev.classList.remove('active', 'exit');
    next.classList.add('active');
    currentScreen = targetId;
    syncProgressDots();

    // Fire screen-specific logic when entering
    onScreenEnter(targetId);
  }, 600); // matches CSS transition duration
}

/**
 * Hook for screen-specific setup called after transition completes.
 * @param {string} id
 */
function onScreenEnter(id) {
  if (id === 'screen-message') startTypewriter();
  if (id === 'screen-gallery') initGallery();
  if (id === 'screen-final') {
    setTimeout(launchCelebration, 800); // auto-burst on entry
  }
}

/* ─── Progress dot sync ─────────────────────────────────────── */
function syncProgressDots() {
  const dots = document.querySelectorAll('.progress-dot');
  const idx = SCREENS.indexOf(currentScreen);
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === idx);
  });
}

/* ─── Restart ───────────────────────────────────────────────── */
function restartExperience() {
  // Reset gift box
  giftOpened = false;
  document.getElementById('gift-lid').classList.remove('open');
  document.getElementById('gift-revealed').classList.add('hidden');
  document.getElementById('gift-box').style.display = '';
  document.querySelector('.gift-hint').style.display = '';

  // Reset typewriter
  typewriterDone = false;
  document.getElementById('typewriter-text').textContent = '';
  document.getElementById('btn-to-gallery').classList.add('hidden');

  // Reset gallery
  currentSlide = 0;

  goTo('screen-welcome');
}

/* ═══════════════════════════════════════════════════════════════
   2. CONFETTI ENGINE
   Self-contained canvas confetti — no external libraries.
═══════════════════════════════════════════════════════════════ */

const canvas  = document.getElementById('confetti-canvas');
const ctx     = canvas.getContext('2d');
let confettiParticles = [];
let confettiActive    = false;
let confettiRAF       = null;

/** Resize canvas to fill window. */
function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

/**
 * A single confetti piece.
 * REPLACE: Adjust colors array to match your palette.
 */
class Confetti {
  constructor() {
    this.reset();
  }
  reset() {
    this.x     = Math.random() * canvas.width;
    this.y     = -20;
    this.size  = 6 + Math.random() * 8;
    this.speed = 2 + Math.random() * 4;
    this.drift = (Math.random() - 0.5) * 2;
    this.angle = Math.random() * 360;
    this.spin  = (Math.random() - 0.5) * 6;
    this.shape = Math.random() < 0.5 ? 'rect' : 'circle';
    // REPLACE: Add or remove colors to match your palette
    const COLORS = ['#FF6B9D','#FFD166','#FF4D6D','#C77DFF','#7B2FBE','#06D6A0','#ffffff'];
    this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    this.opacity = 0.85 + Math.random() * 0.15;
  }
  update() {
    this.y     += this.speed;
    this.x     += this.drift;
    this.angle += this.spin;
    if (this.y > canvas.height + 20) this.reset();
  }
  draw() {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle   = this.color;
    ctx.translate(this.x, this.y);
    ctx.rotate((this.angle * Math.PI) / 180);
    if (this.shape === 'rect') {
      ctx.fillRect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function confettiLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  confettiParticles.forEach(p => { p.update(); p.draw(); });
  if (confettiActive) {
    confettiRAF = requestAnimationFrame(confettiLoop);
  } else {
    // Fade out: keep rendering until all particles leave screen
    if (confettiParticles.some(p => p.y < canvas.height)) {
      confettiRAF = requestAnimationFrame(confettiLoop);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
}

/**
 * Launch a confetti burst.
 * @param {number} count  — number of particles (default 120)
 * @param {number} duration — milliseconds to keep spawning (default 4000)
 */
function launchConfetti(count = 120, duration = 4000) {
  confettiParticles = Array.from({ length: count }, () => new Confetti());
  confettiActive = true;
  cancelAnimationFrame(confettiRAF);
  confettiLoop();
  setTimeout(() => { confettiActive = false; }, duration);
}

/* ═══════════════════════════════════════════════════════════════
   3. BACKGROUND MUSIC
═══════════════════════════════════════════════════════════════ */

const musicBtn = document.getElementById('music-btn');
const bgMusic  = document.getElementById('bg-music');
let musicPlaying = false;

musicBtn.addEventListener('click', toggleMusic);

function toggleMusic() {
  if (musicPlaying) {
    bgMusic.pause();
    musicBtn.textContent = '🎵';
    musicBtn.classList.remove('playing');
  } else {
    bgMusic.play().catch(() => {
      // Autoplay blocked — user must interact first (already did by clicking)
    });
    musicBtn.textContent = '🔇';
    musicBtn.classList.add('playing');
  }
  musicPlaying = !musicPlaying;
}

/* ═══════════════════════════════════════════════════════════════
   4. GIFT BOX
═══════════════════════════════════════════════════════════════ */

let giftOpened = false;

function openGift() {
  if (giftOpened) return;
  giftOpened = true;

  const lid       = document.getElementById('gift-lid');
  const giftBox   = document.getElementById('gift-box');
  const revealed  = document.getElementById('gift-revealed');
  const hint      = document.querySelector('.gift-hint');

  // Animate lid open
  lid.classList.add('open');
  hint.style.display = 'none';

  // Mini confetti burst on open
  launchConfetti(60, 1500);

  // After lid animates out, hide box and show revealed message
  setTimeout(() => {
    giftBox.style.display = 'none';
    revealed.classList.remove('hidden');
  }, 600);
}

/* ═══════════════════════════════════════════════════════════════
   5. TYPEWRITER EFFECT
═══════════════════════════════════════════════════════════════ */

/**
 * REPLACE: Write the birthday message here.
 * Use \n for line breaks. Keep it heartfelt!
 */
const BIRTHDAY_MESSAGE =
`Hii Darling,
It all started with just a random day, we choose to sit next to each other

Today isn't just your birthday, it's a reminder of how lucky we all are to share this world with you. You inspire people without even trying, and that is rarer than you know.
(Yeh line GPT ne likhi hai, but I mean it from the heart)

So here's to you: another year of bold dreams, big adventures, and the kind of joy that spills over and reaches everyone around you.
(in short bandi bna, khush reh and achieve everything you want in life)

Happy Birthday — may this year be your most magical one yet. Wishing you all the best and lots of love laadle 🌟`;

let typewriterDone    = false;
let typewriterTimeout = null;

function startTypewriter() {
  if (typewriterDone) return; // Don't re-run if already played

  const el      = document.getElementById('typewriter-text');
  const cursor  = document.getElementById('cursor');
  const btn     = document.getElementById('btn-to-gallery');
  const chars   = BIRTHDAY_MESSAGE.split('');
  let   i       = 0;

  el.textContent = '';
  cursor.style.display = 'inline';

  function type() {
    if (i < chars.length) {
      el.textContent += chars[i];
      i++;
      // Vary speed: slower on punctuation for dramatic effect
      const char    = chars[i - 1];
      const delay   = /[,.:!?]/.test(char) ? 120 + Math.random() * 80
                    : /\n/.test(char)       ? 200
                    : 25 + Math.random() * 20;
      typewriterTimeout = setTimeout(type, delay);
    } else {
      // Finished
      typewriterDone = true;
      cursor.style.display = 'none';
      btn.classList.remove('hidden');
      btn.style.animation = 'fade-up 0.5s forwards';
    }
  }
  type();
}

/* ═══════════════════════════════════════════════════════════════
   6. PHOTO GALLERY SLIDER
═══════════════════════════════════════════════════════════════ */

let currentSlide   = 0;
let galleryInited  = false;
let totalSlides    = 0;
let touchStartX    = 0;

function initGallery() {
  if (galleryInited) return;
  galleryInited = true;

  const slider = document.getElementById('gallery-slider');
  const cards  = slider.querySelectorAll('.gallery-card');
  const dotsEl = document.getElementById('slider-dots');

  totalSlides = cards.length;

  // Build dots
  cards.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'slider-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Slide ${i + 1}`);
    dot.addEventListener('click', () => goToSlide(i));
    dotsEl.appendChild(dot);
  });

  // Touch / swipe support
  slider.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  slider.addEventListener('touchend', e => {
    const delta = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 40) slideGallery(delta > 0 ? 1 : -1);
  });

  updateSlider();
}

function slideGallery(dir) {
  currentSlide = (currentSlide + dir + totalSlides) % totalSlides;
  updateSlider();
}

function goToSlide(idx) {
  currentSlide = idx;
  updateSlider();
}

function updateSlider() {
  const slider = document.getElementById('gallery-slider');
  const cards  = slider.querySelectorAll('.gallery-card');
  const dots   = document.querySelectorAll('.slider-dot');

  // Move all cards
  cards.forEach(card => {
    card.style.transform = `translateX(calc(-${currentSlide * 100}% - ${currentSlide}rem))`;
    card.style.transition = 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
  });

  // Sync dots
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === currentSlide);
  });
}

/* ═══════════════════════════════════════════════════════════════
   7. FINAL CELEBRATION
═══════════════════════════════════════════════════════════════ */

function launchCelebration() {
  launchConfetti(200, 6000);
}

/* ═══════════════════════════════════════════════════════════════
   8. KEYBOARD NAVIGATION
═══════════════════════════════════════════════════════════════ */

document.addEventListener('keydown', e => {
  const idx = SCREENS.indexOf(currentScreen);
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    if (idx < SCREENS.length - 1) goTo(SCREENS[idx + 1]);
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    if (idx > 0) goTo(SCREENS[idx - 1]);
  }
  // Skip typewriter on Space
  if (e.key === ' ' && currentScreen === 'screen-message' && !typewriterDone) {
    clearTimeout(typewriterTimeout);
    document.getElementById('typewriter-text').textContent = BIRTHDAY_MESSAGE;
    document.getElementById('cursor').style.display = 'none';
    document.getElementById('btn-to-gallery').classList.remove('hidden');
    typewriterDone = true;
  }
});

/* ═══════════════════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════════════════ */

// Sync dots on load (welcome screen is active by default)
syncProgressDots();
