const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');
const fadeSlider = document.getElementById('fadeSlider');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');
const palettesEl = document.getElementById('palettes');

const BG = '#0b0c10';

const PALETTES = [
  { name: 'Sunset', colors: ['#ff6b6b', '#ffa94d', '#ff8fb3', '#f76707'] },
  { name: 'Ocean',  colors: ['#22d3ee', '#3b82f6', '#67e8f9', '#0ea5e9'] },
  { name: 'Neon',   colors: ['#ff00e5', '#39ff14', '#fff01f', '#00f0ff'] },
  { name: 'Mono',   colors: ['#f5f5f5', '#cfcfcf', '#9a9a9a', '#ffffff'] },
  { name: 'Ember',  colors: ['#ff4d4d', '#ff9f1c', '#ffd60a', '#e63946'] },
];

let activePalette = PALETTES[0];

function buildPalettePicker() {
  PALETTES.forEach((p, i) => {
    const swatch = document.createElement('div');
    swatch.className = 'palette-swatch' + (i === 0 ? ' active' : '');
    swatch.style.background = `linear-gradient(135deg, ${p.colors[0]}, ${p.colors[2]})`;
    swatch.title = p.name;
    swatch.addEventListener('click', () => {
      activePalette = p;
      document.querySelectorAll('.palette-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
    });
    palettesEl.appendChild(swatch);
  });
}
buildPalettePicker();

let dpr = Math.max(1, window.devicePixelRatio || 1);

function resize() {
  dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

let particles = [];

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

function spawnParticles(x, y, vx, vy) {
  const speed = Math.hypot(vx, vy);
  const count = Math.min(8, Math.max(1, Math.floor(speed / 4)));
  for (let i = 0; i < count; i++) {
    const angle = Math.atan2(vy, vx) + randRange(-0.6, 0.6);
    const mag = randRange(0.4, 1.2) * Math.min(speed, 40) * 0.12;
    const color = activePalette.colors[Math.floor(Math.random() * activePalette.colors.length)];
    particles.push({
      x, y,
      vx: Math.cos(angle) * mag + randRange(-0.3, 0.3),
      vy: Math.sin(angle) * mag + randRange(-0.3, 0.3),
      life: 0,
      maxLife: randRange(40, 90),
      size: randRange(1.5, 4.5) + Math.min(speed, 30) * 0.05,
      color,
    });
  }
}

let pointerDown = false;
let lastX = 0, lastY = 0;
let hasMoved = false;

function getPos(e) {
  const rect = canvas.getBoundingClientRect();
  if (e.touches && e.touches.length) {
    return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
  }
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function pointerStart(e) {
  pointerDown = true;
  const p = getPos(e);
  lastX = p.x;
  lastY = p.y;
  if (!hasMoved) {
    hasMoved = true;
    hint.classList.add('hidden');
  }
}

function pointerMove(e) {
  const p = getPos(e);
  if (pointerDown) {
    const vx = p.x - lastX;
    const vy = p.y - lastY;
    const steps = Math.min(6, Math.max(1, Math.floor(Math.hypot(vx, vy) / 6)));
    for (let i = 1; i <= steps; i++) {
      const ix = lastX + (vx * i) / steps;
      const iy = lastY + (vy * i) / steps;
      spawnParticles(ix, iy, vx, vy);
    }
  }
  lastX = p.x;
  lastY = p.y;
}

function pointerEnd() {
  pointerDown = false;
}

canvas.addEventListener('mousedown', pointerStart);
canvas.addEventListener('mousemove', pointerMove);
window.addEventListener('mouseup', pointerEnd);

canvas.addEventListener('touchstart', (e) => { pointerStart(e); pointerMove(e); }, { passive: true });
canvas.addEventListener('touchmove', pointerMove, { passive: true });
window.addEventListener('touchend', pointerEnd);

clearBtn.addEventListener('click', () => {
  particles = [];
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
});

saveBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `ink-drift-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}
const colorCache = {};
function rgbOf(hex) {
  if (!colorCache[hex]) colorCache[hex] = hexToRgb(hex);
  return colorCache[hex];
}

function frame() {
  const fadeAmount = Number(fadeSlider.value) / 1000;
  ctx.fillStyle = `rgba(11, 12, 16, ${fadeAmount})`;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  ctx.globalCompositeOperation = 'lighter';
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life++;
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.98;
    p.vy *= 0.98;

    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }

    const t = p.life / p.maxLife;
    const alpha = Math.sin((1 - t) * Math.PI * 0.5);
    const rgb = rgbOf(p.color);
    const size = p.size * (1 - t * 0.6);

    ctx.beginPath();
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
    ctx.arc(p.x, p.y, Math.max(0.1, size), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
