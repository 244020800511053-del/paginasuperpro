gsap.registerPlugin(ScrollTrigger);

// Configuración de ScrollTrigger para evitar saltos en navegadores móviles
ScrollTrigger.config({
  ignoreMobileResize: true
});

// Elementos del DOM
const body = document.body;
const introOverlay = document.getElementById('intro-overlay');
const introCard = document.getElementById('intro-card');
const startBtn = document.getElementById('start-experience-btn');
const audio = document.getElementById('bg-audio');
const playPauseBtn = document.getElementById('play-pause-btn');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const rewind10Btn = document.getElementById('rewind-10-btn');
const equalizer = document.getElementById('equalizer');
const miniEqualizer = document.getElementById('mini-equalizer');
const progressWrap = document.getElementById('progress-bar-wrap');
const progressFill = document.getElementById('progress-bar-fill');
const minimizeBtn = document.getElementById('minimize-player-btn');
const playerCard = document.getElementById('player-card');
const minimizedPill = document.getElementById('minimized-pill');
const topProgress = document.getElementById('top-progress');

// --------------------------------------------------------------------------
// 1. MOTOR DE AUDIO COMPLETO "JANE DOE" (03:56 — Kenshi Yonezu & Hikaru Utada)
//    Reproducción directa HTML5 compatible con file:// y teléfonos móviles
// --------------------------------------------------------------------------
const JANE_DOE_SOURCES = [
  'https://archive.org/download/02.-jane-doe/02.%20JANE%20DOE.mp3',
  'https://dn721501.ca.archive.org/0/items/02.-jane-doe/02.%20JANE%20DOE.mp3',
  'https://ia800600.us.archive.org/16/items/02.-jane-doe/02.%20JANE%20DOE.mp3',
  'https://ia600600.us.archive.org/16/items/02.-jane-doe/02.%20JANE%20DOE.mp3',
  'https://archive.org/download/02.-jane-doe/02.%20JANE%20DOE.flac',
  './imagenes-audio/irisout.mp3'
];

let currentSourceIndex = 0;
let userPausedManually = false;
let waitingForGestureUnlock = false;

audio.volume = 0.9;

function syncPlayStateUI(isPlaying) {
  if (isPlaying) {
    iconPlay.style.display = 'none';
    iconPause.style.display = 'block';
    equalizer.classList.add('playing');
    miniEqualizer.classList.add('playing');
  } else {
    iconPlay.style.display = 'block';
    iconPause.style.display = 'none';
    equalizer.classList.remove('playing');
    miniEqualizer.classList.remove('playing');
  }
}

// Eventos nativos del elemento <audio> para mantener la interfaz siempre sincronizada
audio.addEventListener('play', () => syncPlayStateUI(true));
audio.addEventListener('playing', () => {
  waitingForGestureUnlock = false;
  syncPlayStateUI(true);
});
audio.addEventListener('pause', () => {
  if (!waitingForGestureUnlock) {
    syncPlayStateUI(false);
  }
});

// Conmutación automática al siguiente espejo si un servidor tarda o falla
audio.addEventListener('error', () => {
  if (currentSourceIndex < JANE_DOE_SOURCES.length - 1) {
    currentSourceIndex += 1;
    const wasTryingToPlay = !userPausedManually;
    audio.src = JANE_DOE_SOURCES[currentSourceIndex];
    audio.load();
    if (wasTryingToPlay) {
      audio.play().then(() => syncPlayStateUI(true)).catch(() => {
        waitingForGestureUnlock = true;
      });
    }
  }
});

function startMusicPlayback() {
  userPausedManually = false;
  syncPlayStateUI(true);
  const playPromise = audio.play();
  if (playPromise !== undefined) {
    playPromise
      .then(() => {
        waitingForGestureUnlock = false;
        syncPlayStateUI(true);
      })
      .catch(() => {
        // Si se abrió con la rueda del mouse (wheel) antes de hacer clic,
        // el navegador espera al primer clic/toque en cualquier parte para sonar
        waitingForGestureUnlock = true;
        syncPlayStateUI(false);
      });
  }
}

function toggleAudio(e) {
  if (e) e.stopPropagation();
  if (audio.paused) {
    userPausedManually = false;
    waitingForGestureUnlock = false;
    syncPlayStateUI(true);
    audio.play().catch(() => {
      syncPlayStateUI(false);
    });
  } else {
    userPausedManually = true;
    waitingForGestureUnlock = false;
    audio.pause();
    syncPlayStateUI(false);
  }
}

playPauseBtn.addEventListener('click', toggleAudio);

rewind10Btn.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.currentTime = Math.max(0, (audio.currentTime || 0) - 10);
  gsap.fromTo(
    rewind10Btn,
    { scale: 0.92 },
    { scale: 1, duration: 0.2, ease: 'power3.out' }
  );
});

audio.addEventListener('timeupdate', () => {
  if (audio.duration && !isNaN(audio.duration)) {
    const pct = (audio.currentTime / audio.duration) * 100;
    progressFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  }
});

// Adelantar o retrasar en la barra de progreso (compatible con clic y toque móvil)
function seekAudioFromEvent(clientX) {
  const rect = progressWrap.getBoundingClientRect();
  const clickX = clientX - rect.left;
  const ratio = Math.max(0, Math.min(1, clickX / rect.width));

  if (audio.duration && !isNaN(audio.duration)) {
    audio.currentTime = ratio * audio.duration;
    progressFill.style.width = `${ratio * 100}%`;
  }
}

progressWrap.addEventListener('click', (e) => {
  e.stopPropagation();
  seekAudioFromEvent(e.clientX);
});

progressWrap.addEventListener('touchstart', (e) => {
  if (e.touches && e.touches[0]) {
    seekAudioFromEvent(e.touches[0].clientX);
  }
}, { passive: true });

// Si el navegador bloqueó el inicio por usar solo la rueda del mouse,
// el primer clic o toque en cualquier parte de la página activa el audio automáticamente
function unlockAudioOnFirstGesture(e) {
  if (e && e.target && e.target.closest('#play-pause-btn')) return;
  if (waitingForGestureUnlock && !userPausedManually && audio.paused) {
    startMusicPlayback();
  }
}
window.addEventListener('click', unlockAudioOnFirstGesture, { passive: true });
window.addEventListener('touchstart', unlockAudioOnFirstGesture, { passive: true });
window.addEventListener('keydown', unlockAudioOnFirstGesture, { passive: true });

// Minimizar y restaurar suavemente con GSAP sin detener la música
let isPlayerMinimized = false;

minimizeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (isPlayerMinimized) return;
  isPlayerMinimized = true;

  gsap.to(playerCard, {
    y: 90,
    scale: 0.92,
    opacity: 0,
    duration: 0.36,
    ease: 'power3.inOut',
    onComplete: () => {
      playerCard.style.pointerEvents = 'none';
      minimizedPill.classList.add('active');
      gsap.to(minimizedPill, {
        y: 0,
        scale: 1,
        opacity: 1,
        duration: 0.36,
        ease: 'back.out(1.4)'
      });
    }
  });
});

minimizedPill.addEventListener('click', () => {
  if (!isPlayerMinimized) return;
  isPlayerMinimized = false;

  gsap.to(minimizedPill, {
    y: 20,
    scale: 0.9,
    opacity: 0,
    duration: 0.25,
    ease: 'power2.in',
    onComplete: () => {
      minimizedPill.classList.remove('active');
      playerCard.style.pointerEvents = 'auto';
      gsap.to(playerCard, {
        y: 0,
        scale: 1,
        opacity: 1,
        duration: 0.4,
        ease: 'power3.out'
      });
    }
  });
});

// --------------------------------------------------------------------------
// 2. PANTALLA INICIAL (DESBLOQUEO DE AUDIO) + MOVER ARRIBA/ABAJO CON EL MOUSE
// --------------------------------------------------------------------------
let introDismissed = false;

gsap.fromTo(
  introCard,
  { opacity: 0, y: 20, scale: 0.96 },
  { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', delay: 0.1 }
);

function unlockAndDismissIntro() {
  if (introDismissed) return;
  introDismissed = true;

  startMusicPlayback();

  const tl = gsap.timeline({
    onComplete: () => {
      introOverlay.style.display = 'none';
      ScrollTrigger.refresh();
    }
  });

  tl.to(introCard, {
    scale: 0.95,
    opacity: 0,
    duration: 0.35,
    ease: 'power3.inOut'
  })
  .to(introOverlay, {
    opacity: 0,
    duration: 0.4,
    ease: 'power2.out'
  }, '-=0.15')
  .fromTo(
    '.hero-anim',
    { opacity: 0, y: 24 },
    {
      opacity: 1,
      y: 0,
      duration: 0.7,
      stagger: 0.1,
      ease: 'power3.out'
    },
    '-=0.25'
  );
}

startBtn.addEventListener('click', unlockAndDismissIntro);

// Si el usuario gira la rueda del mouse o baja en la pantalla inicial, también se abre suavemente
window.addEventListener('wheel', () => {
  if (!introDismissed) {
    unlockAndDismissIntro();
  }
}, { passive: true });

// Permitir mover la página hacia arriba y hacia abajo arrastrando con el mouse en laptop/PC
let isMouseDragging = false;
let startDragY = 0;
let startScrollTop = 0;

window.addEventListener('mousedown', (e) => {
  // No activar arrastre si hizo clic dentro del reproductor de música o en un botón
  if (e.target.closest('#audio-player-dock, #minimized-pill, button, a')) return;
  if (!introDismissed) {
    unlockAndDismissIntro();
  }
  isMouseDragging = true;
  startDragY = e.clientY;
  startScrollTop = window.scrollY || document.documentElement.scrollTop;
  body.classList.add('dragging-scroll');
});

window.addEventListener('mousemove', (e) => {
  if (!isMouseDragging) return;
  const deltaY = e.clientY - startDragY;
  window.scrollTo(0, startScrollTop - deltaY * 1.35);
});

window.addEventListener('mouseup', () => {
  if (isMouseDragging) {
    isMouseDragging = false;
    body.classList.remove('dragging-scroll');
  }
});

window.addEventListener('mouseleave', () => {
  if (isMouseDragging) {
    isMouseDragging = false;
    body.classList.remove('dragging-scroll');
  }
});

// --------------------------------------------------------------------------
// 3. ANIMACIONES DE SCROLL (GSAP SCROLLTRIGGER & PARALLAX)
// --------------------------------------------------------------------------
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  // Barra de progreso superior
  gsap.to(topProgress, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.2
    }
  });

  // Aparición suave de cada bloque narrativo
  const revealBlocks = gsap.utils.toArray('.reveal-block');
  revealBlocks.forEach((block) => {
    gsap.fromTo(
      block,
      {
        opacity: 0,
        y: 32,
        scale: 0.98
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: block,
          start: 'top 88%',
          toggleActions: 'play none none reverse'
        }
      }
    );
  });

  // Destaque de la anécdota de Doña Sandra y el piedrazo
  const anecdoteCallout = document.querySelector('.anecdote-callout');
  if (anecdoteCallout) {
    gsap.fromTo(
      anecdoteCallout,
      { opacity: 0, x: -16 },
      {
        opacity: 1,
        x: 0,
        duration: 0.65,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: anecdoteCallout,
          start: 'top 90%'
        }
      }
    );
  }

  // Destaque del recuadro final "Desbloquéame de WhatsApp por favor"
  const whatsappBox = document.querySelector('.whatsapp-request-box');
  if (whatsappBox) {
    gsap.fromTo(
      whatsappBox,
      { opacity: 0, y: 16, scale: 0.96 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: whatsappBox,
          start: 'top 92%'
        }
      }
    );
  }

  // Efecto Parallax en las imágenes dentro de las viñetas
  const parallaxImgs = gsap.utils.toArray('.parallax-img');
  parallaxImgs.forEach((img) => {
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

// --------------------------------------------------------------------------
// 4. TORMENTA INMERSIVA DE GERBERAS ROJAS Y BLANCAS (HYPERFRAMES + GSAP)
//    Optimizada para 60fps estables en móviles y escritorio (sin saltos al hacer scroll)
// --------------------------------------------------------------------------
(function initGerberasStorm() {
  const bgCanvas = document.getElementById('gerberas-bg-canvas');
  const midCanvas = document.getElementById('gerberas-mid-canvas');
  const fgCanvas = document.getElementById('gerberas-fg-canvas');
  if (!bgCanvas || !midCanvas || !fgCanvas) return;

  const bgCtx = bgCanvas.getContext('2d');
  const midCtx = midCanvas.getContext('2d');
  const fgCtx = fgCanvas.getContext('2d');

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  const isMobileDevice = window.innerWidth < 768;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);

  function setCanvasDimensions() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    [bgCanvas, midCanvas, fgCanvas].forEach((c) => {
      c.width = viewW * dpr;
      c.height = viewH * dpr;
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }
  setCanvasDimensions();

  let lastResizeW = viewW;
  let lastResizeH = viewH;
  window.addEventListener('resize', () => {
    const newW = window.innerWidth;
    const newH = window.innerHeight;
    if (newW !== lastResizeW || Math.abs(newH - lastResizeH) > 140) {
      lastResizeW = newW;
      lastResizeH = newH;
      setCanvasDimensions();
    }
  });

  function createGerberaSprite(variant) {
    const size = 160;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    c.save();
    c.translate(cx, cy);

    c.shadowColor = 'rgba(13, 9, 20, 0.8)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;

    const isRed = variant === 'red';

    function drawPetalRing(count, length, width, radiusOffset, fillStyle, strokeStyle, angleOffset) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + angleOffset;
        c.save();
        c.rotate(angle);
        c.beginPath();
        c.moveTo(0, -radiusOffset);
        c.bezierCurveTo(
          -width * 0.65, -radiusOffset - length * 0.35,
          -width * 0.95, -radiusOffset - length * 0.82,
          -width * 0.22, -radiusOffset - length
        );
        c.quadraticCurveTo(0, -radiusOffset - length * 0.96, width * 0.22, -radiusOffset - length);
        c.bezierCurveTo(
          width * 0.95, -radiusOffset - length * 0.82,
          width * 0.65, -radiusOffset - length * 0.35,
          0, -radiusOffset
        );
        c.closePath();
        c.fillStyle = fillStyle;
        c.fill();
        if (strokeStyle) {
          c.strokeStyle = strokeStyle;
          c.lineWidth = 0.7;
          c.stroke();
        }
        c.restore();
      }
    }

    if (isRed) {
      const outerGrad = c.createRadialGradient(0, 0, 7, 0, 0, 66);
      outerGrad.addColorStop(0, '#7A1128');
      outerGrad.addColorStop(0.55, '#C81D3B');
      outerGrad.addColorStop(0.88, '#9E1432');
      outerGrad.addColorStop(1, '#5E112D');

      const midGrad = c.createRadialGradient(0, 0, 5, 0, 0, 54);
      midGrad.addColorStop(0, '#8E142E');
      midGrad.addColorStop(0.6, '#E02849');
      midGrad.addColorStop(1, '#AC1938');

      const innerGrad = c.createRadialGradient(0, 0, 4, 0, 0, 34);
      innerGrad.addColorStop(0, '#5C1838');
      innerGrad.addColorStop(0.7, '#D42343');
      innerGrad.addColorStop(1, '#FF5C77');

      drawPetalRing(24, 56, 10.5, 10, outerGrad, 'rgba(92, 51, 184, 0.38)', 0);
      drawPetalRing(22, 46, 9, 9, midGrad, 'rgba(230, 218, 240, 0.16)', Math.PI / 24);
      drawPetalRing(18, 30, 7, 7, innerGrad, null, Math.PI / 16);

      const centerGrad = c.createRadialGradient(0, 0, 1, 0, 0, 12.5);
      centerGrad.addColorStop(0, '#1B0C1A');
      centerGrad.addColorStop(0.65, '#3D1428');
      centerGrad.addColorStop(1, '#6E1E38');
      c.beginPath();
      c.arc(0, 0, 12, 0, Math.PI * 2);
      c.fillStyle = centerGrad;
      c.fill();

      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        c.beginPath();
        c.arc(Math.cos(a) * 9.2, Math.sin(a) * 9.2, 1.2, 0, Math.PI * 2);
        c.fillStyle = '#E59BF5';
        c.fill();
      }
    } else {
      const outerGrad = c.createRadialGradient(0, 0, 7, 0, 0, 66);
      outerGrad.addColorStop(0, '#C5B8DC');
      outerGrad.addColorStop(0.45, '#E6DAF0');
      outerGrad.addColorStop(0.85, '#F6F2FA');
      outerGrad.addColorStop(1, '#B8D4E8');

      const midGrad = c.createRadialGradient(0, 0, 5, 0, 0, 52);
      midGrad.addColorStop(0, '#D4C8E8');
      midGrad.addColorStop(0.55, '#F5F0FA');
      midGrad.addColorStop(1, '#FFFFFF');

      const innerGrad = c.createRadialGradient(0, 0, 4, 0, 0, 32);
      innerGrad.addColorStop(0, '#B9C9E2');
      innerGrad.addColorStop(0.7, '#F0EAF8');
      innerGrad.addColorStop(1, '#FFFFFF');

      drawPetalRing(24, 56, 10.5, 10, outerGrad, 'rgba(101, 178, 220, 0.35)', 0);
      drawPetalRing(22, 46, 9, 9, midGrad, 'rgba(92, 51, 184, 0.22)', Math.PI / 24);
      drawPetalRing(18, 30, 7, 7, innerGrad, null, Math.PI / 16);

      const centerGrad = c.createRadialGradient(0, 0, 1, 0, 0, 12);
      centerGrad.addColorStop(0, '#523418');
      centerGrad.addColorStop(0.6, '#B57C2E');
      centerGrad.addColorStop(1, '#E0A946');
      c.beginPath();
      c.arc(0, 0, 11.5, 0, Math.PI * 2);
      c.fillStyle = centerGrad;
      c.fill();

      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        c.beginPath();
        c.arc(Math.cos(a) * 9, Math.sin(a) * 9, 1.2, 0, Math.PI * 2);
        c.fillStyle = '#FFF3D1';
        c.fill();
      }
    }

    c.restore();
    return off;
  }

  function createPetalSprite(variant) {
    const size = 44;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d');
    c.save();
    c.translate(size / 2, size / 2);

    c.beginPath();
    c.moveTo(0, 13);
    c.bezierCurveTo(-8, 4, -10, -9, -2, -15);
    c.quadraticCurveTo(0, -13, 2, -15);
    c.bezierCurveTo(10, -9, 8, 4, 0, 13);
    c.closePath();

    if (variant === 'red') {
      const g = c.createLinearGradient(0, -15, 0, 13);
      g.addColorStop(0, '#E02849');
      g.addColorStop(1, '#7A1128');
      c.fillStyle = g;
    } else {
      const g = c.createLinearGradient(0, -15, 0, 13);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(1, '#D4C8E8');
      c.fillStyle = g;
    }
    c.fill();
    c.restore();
    return off;
  }

  const sprites = {
    redFlower: createGerberaSprite('red'),
    whiteFlower: createGerberaSprite('white'),
    redPetal: createPetalSprite('red'),
    whitePetal: createPetalSprite('white')
  };

  const stormWind = {
    scrollVelocity: 0,
    windX: 0,
    windY: 0,
    spinBoost: 1
  };

  ScrollTrigger.create({
    trigger: document.documentElement,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      const v = self.getVelocity();
      const clampedV = gsap.utils.clamp(-2500, 2500, v);
      gsap.to(stormWind, {
        scrollVelocity: clampedV,
        windX: (clampedV / 2500) * 3.2,
        windY: (clampedV / 2500) * 4.5,
        spinBoost: 1 + Math.min(2.2, Math.abs(clampedV) / 950),
        duration: 0.45,
        overwrite: 'auto',
        ease: 'power2.out'
      });
    }
  });

  const entities = [];

  function spawnEntity(layer, isPetal) {
    const isRed = Math.random() > 0.46;
    const scaleFactor = isMobileDevice ? 0.78 : 1;
    let radius;
    let speedY;
    let speedX;
    let x;

    if (layer === 'bg') {
      radius = (isPetal ? gsap.utils.random(7, 11) : gsap.utils.random(15, 26)) * scaleFactor;
      speedY = gsap.utils.random(0.45, 0.9);
      speedX = gsap.utils.random(-0.3, 0.3);
      x = Math.random() * viewW;
    } else if (layer === 'mid') {
      radius = (isPetal ? gsap.utils.random(9, 16) : gsap.utils.random(26, 48)) * scaleFactor;
      speedY = gsap.utils.random(0.9, 1.75);
      speedX = gsap.utils.random(-0.55, 0.55);
      x = Math.random() * viewW;
    } else {
      radius = (isPetal ? gsap.utils.random(14, 22) : gsap.utils.random(60, 96)) * scaleFactor;
      speedY = gsap.utils.random(1.9, 3.1);
      speedX = gsap.utils.random(-0.9, 0.9);
      const onLeft = Math.random() > 0.5;
      x = onLeft
        ? gsap.utils.random(-35, viewW * 0.18)
        : gsap.utils.random(viewW * 0.82, viewW + 35);
    }

    return {
      layer,
      isPetal,
      sprite: isPetal
        ? (isRed ? sprites.redPetal : sprites.whitePetal)
        : (isRed ? sprites.redFlower : sprites.whiteFlower),
      x,
      y: gsap.utils.random(-100, viewH + 100),
      radius,
      speedY,
      speedX,
      swayAmp: gsap.utils.random(12, 38) * scaleFactor,
      swayFreq: gsap.utils.random(0.006, 0.017),
      swayPhase: gsap.utils.random(0, Math.PI * 2),
      spiralRadius: gsap.utils.random(5, 22) * scaleFactor,
      spiralSpeed: gsap.utils.random(0.012, 0.03) * (Math.random() > 0.5 ? 1 : -1),
      spiralAngle: gsap.utils.random(0, Math.PI * 2),
      rotZ: gsap.utils.random(0, Math.PI * 2),
      rotZSpeed: gsap.utils.random(0.008, 0.026) * (Math.random() > 0.5 ? 1 : -1),
      tiltPhaseX: gsap.utils.random(0, Math.PI * 2),
      tiltSpeedX: gsap.utils.random(0.014, 0.032),
      tiltPhaseY: gsap.utils.random(0, Math.PI * 2),
      tiltSpeedY: gsap.utils.random(0.012, 0.03),
      alpha: layer === 'bg'
        ? gsap.utils.random(0.45, 0.72)
        : layer === 'mid'
          ? gsap.utils.random(0.72, 0.94)
          : gsap.utils.random(0.6, 0.85)
    };
  }

  const counts = {
    bgFlowers: isMobileDevice ? 18 : 36,
    bgPetals: isMobileDevice ? 15 : 28,
    midFlowers: isMobileDevice ? 16 : 32,
    midPetals: isMobileDevice ? 20 : 40,
    fgFlowers: isMobileDevice ? 4 : 8,
    fgPetals: isMobileDevice ? 6 : 12
  };

  for (let i = 0; i < counts.bgFlowers; i++) entities.push(spawnEntity('bg', false));
  for (let i = 0; i < counts.bgPetals; i++) entities.push(spawnEntity('bg', true));
  for (let i = 0; i < counts.midFlowers; i++) entities.push(spawnEntity('mid', false));
  for (let i = 0; i < counts.midPetals; i++) entities.push(spawnEntity('mid', true));
  for (let i = 0; i < counts.fgFlowers; i++) entities.push(spawnEntity('fg', false));
  for (let i = 0; i < counts.fgPetals; i++) entities.push(spawnEntity('fg', true));

  window.__timelines = window.__timelines || {};
  const stormTimeline = gsap.timeline({ repeat: -1 });
  window.__timelines['gerberas-storm'] = stormTimeline;

  let tickCount = 0;

  function renderLayerItem(ctx, item) {
    const drawX =
      item.x +
      Math.sin(tickCount * item.swayFreq + item.swayPhase) * item.swayAmp +
      Math.cos(item.spiralAngle) * item.spiralRadius;
    const drawY =
      item.y +
      Math.sin(item.spiralAngle) * (item.spiralRadius * 0.65);

    const scaleX = 0.52 + 0.48 * Math.cos(item.tiltPhaseX);
    const scaleY = 0.52 + 0.48 * Math.sin(item.tiltPhaseY);

    ctx.save();
    ctx.globalAlpha = item.alpha;
    ctx.translate(drawX, drawY);
    ctx.rotate(item.rotZ);
    ctx.scale(scaleX, scaleY);

    const d = item.radius * 2;
    ctx.drawImage(item.sprite, -item.radius, -item.radius, d, d);
    ctx.restore();
  }

  gsap.ticker.add(() => {
    tickCount += 1;
    bgCtx.clearRect(0, 0, viewW, viewH);
    midCtx.clearRect(0, 0, viewW, viewH);
    fgCtx.clearRect(0, 0, viewW, viewH);

    const depthMultiplier = { bg: 0.55, mid: 1.0, fg: 1.6 };

    for (let i = 0; i < entities.length; i++) {
      const it = entities[i];
      const mult = depthMultiplier[it.layer];

      if (!prefersReducedMotion) {
        it.y += it.speedY + stormWind.windY * mult;
        it.x += it.speedX + stormWind.windX * mult;

        it.rotZ += it.rotZSpeed * stormWind.spinBoost;
        it.spiralAngle += it.spiralSpeed * stormWind.spinBoost;
        it.tiltPhaseX += it.tiltSpeedX * (0.85 + stormWind.spinBoost * 0.15);
        it.tiltPhaseY += it.tiltSpeedY * (0.85 + stormWind.spinBoost * 0.15);

        const margin = it.radius + 80;

        if (it.y > viewH + margin) {
          it.y = -margin;
          if (it.layer === 'fg' && !it.isPetal) {
            const onLeft = Math.random() > 0.5;
            it.x = onLeft
              ? gsap.utils.random(-35, viewW * 0.18)
              : gsap.utils.random(viewW * 0.82, viewW + 35);
          } else {
            it.x = Math.random() * viewW;
          }
        } else if (it.y < -margin) {
          it.y = viewH + margin;
          it.x = Math.random() * viewW;
        }

        if (it.x > viewW + margin) {
          it.x = -margin;
        } else if (it.x < -margin) {
          it.x = viewW + margin;
        }
      }

      if (it.layer === 'bg') {
        renderLayerItem(bgCtx, it);
      } else if (it.layer === 'mid') {
        renderLayerItem(midCtx, it);
      } else {
        renderLayerItem(fgCtx, it);
      }
    }
  });
})();
