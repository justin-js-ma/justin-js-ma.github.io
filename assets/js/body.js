// The living portrait: thousands of bars that carry waves, keep a mark, or get moved.
{
const cv = document.getElementById('body'), box = cv.parentElement, ctx = cv.getContext('2d');
const btns = [...document.querySelectorAll('[data-mode]')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TINT = { wave: [70, 200, 255], memory: [255, 74, 28], motion: [255, 214, 0] };
const raw = atob(BODY.d), cells = [];
for (let y = 0, i = 0; y < BODY.h; y++) for (let x = 0; x < BODY.w; x++, i += 4) {
  const k = raw.charCodeAt(i + 3);
  if (!k) continue;
  const rgb = [0, 1, 2].map(j => raw.charCodeAt(i + j));
  const lum = (rgb[0] * .3 + rgb[1] * .59 + rgb[2] * .11) / 255;
  cells.push({ u: x, v: y, rgb: rgb.map(c => Math.min(255, c * 1.08 + 46 * (1 - lum))), lum, a0: (k - 1) / 254 * Math.PI, x: 0, y: 0, vx: 0, vy: 0, mem: 0, hot: 0 });
}
let W, H, s, ox, oy, mode = 'wave', waves = [], last = 0, idle = 0, auto = true, seen = true, started = false;
const ptr = { x: 0, y: 0, dx: 0, dy: 0, on: false };

function size() {
  const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const wide = W > 900;
  s = wide ? Math.min((H - 76) / BODY.h, W * .5 / BODY.w) : Math.min(W * .96 / BODY.w, H / BODY.h);
  ox = wide ? W - s * BODY.w - W * .015 : (W - s * BODY.w) / 2; oy = H - s * BODY.h + s;
  for (const c of cells) {
    c.hx = ox + c.u * s; c.hy = oy + c.v * s;
    if (!started && !still) { const q = Math.random() * 6.28, m = 60 + Math.random() * W * .35; c.x = c.hx + Math.cos(q) * m; c.y = c.hy + Math.sin(q) * m; }
    else { c.x = c.hx; c.y = c.hy; }
  }
  started = true; if (still) draw(0);
}
function setMode(m, byHand) {
  mode = m; btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  for (const c of cells) c.wipe = true;
  if (byHand) { auto = true; idle = 0; }
  last = performance.now();
  if (still) { for (const c of cells) { c.wipe = false; c.mem = m === 'memory' && Math.hypot(c.u - 55, c.v - 80) < 17 ? 1 : 0; } draw(0); }
}
function draw(t) {
  ctx.clearRect(0, 0, W, H); ctx.lineCap = 'butt';
  const tint = TINT[mode], R = s * 11;
  waves = waves.filter(w => t - w.t < 2600);
  for (const c of cells) {
    let tx = c.hx, ty = c.hy, a = c.a0, hot = 0;
    if (mode === 'wave') for (const w of waves) {
      const dx = c.hx - w.x, dy = c.hy - w.y, d = Math.hypot(dx, dy) || 1, q = (d - (t - w.t) * s * .055) / (s * 7);
      if (q > -2 && q < 2) { const e = Math.exp(-q * q * 2.2) * w.p; tx += dx / d * e * s * 3.2; ty += dy / d * e * s * 3.2; a += e * 1.5; hot = Math.max(hot, e); }
    }
    if (ptr.on) {
      const dx = c.x - ptr.x, dy = c.y - ptr.y, d = Math.hypot(dx, dy);
      if (d < R) {
        if (mode === 'memory') { c.mem = 1; c.wipe = false; }
        if (mode === 'motion') { const f = 1 - d / R; c.vx += ptr.dx * f * .34; c.vy += ptr.dy * f * .34; c.hot = 1; }
      }
    }
    if (c.wipe) { c.mem *= .9; if (c.mem < .02) { c.mem = 0; c.wipe = false; } }
    const pull = mode === 'motion' ? .016 : .07;
    c.vx = (c.vx + (tx - c.x) * pull) * .84; c.vy = (c.vy + (ty - c.y) * pull) * .84;
    if (!still) { c.x += c.vx; c.y += c.vy; }
    c.hot *= .965; hot = Math.min(1, Math.max(hot, mode === 'motion' ? c.hot : 0));
    a += c.mem * 1.57;
    const k = c.mem ? c.mem * .92 : hot * .85, col = c.mem ? TINT.memory : tint;
    const L = s * (.42 + c.lum * .3 + k * .22), cx = Math.cos(a) * L, sy = Math.sin(a) * L;
    ctx.strokeStyle = `rgb(${c.rgb[0] + (col[0] - c.rgb[0]) * k | 0},${c.rgb[1] + (col[1] - c.rgb[1]) * k | 0},${c.rgb[2] + (col[2] - c.rgb[2]) * k | 0})`;
    ctx.lineWidth = s * (.3 + c.lum * .5);
    ctx.beginPath(); ctx.moveTo(c.x - cx, c.y - sy); ctx.lineTo(c.x + cx, c.y + sy); ctx.stroke();
  }
  ptr.dx *= .7; ptr.dy *= .7;
}
function move(x, y) { ptr.dx = x - ptr.x; ptr.dy = y - ptr.y; ptr.x = x; ptr.y = y; }
let lastWave = 0, prev = 0;
function frame(t) {
  if (!seen) return;
  requestAnimationFrame(frame);
  if (t - prev < 12) return; // same speed on 120 Hz screens
  prev = t;
  if (!auto && t - idle > 5000) { auto = true; last = t; ptr.on = false; }
  if (auto) {
    const q = (t - last) / 1000;
    if (q > 7) setMode({ wave: 'memory', memory: 'motion', motion: 'wave' }[mode]);
    const nx = ox + s * BODY.w * (.42 + .3 * Math.sin(t / 900)), ny = oy + s * BODY.h * (.4 + .25 * Math.sin(t / 1430 + 1));
    ptr.on = q > .6 && mode !== 'wave'; move(nx, ny);
    if (mode === 'wave' && t - lastWave > 1500) { waves.push({ x: nx, y: ny, t, p: 1 }); lastWave = t; }
  }
  draw(t);
}
if (!still) {
  box.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
    if (auto) { ptr.x = x; ptr.y = y; }
    auto = false; idle = t; ptr.on = true; move(x, y);
    if (mode === 'wave' && t - lastWave > 260) { waves.push({ x, y, t, p: .7 }); lastWave = t; }
  });
  box.addEventListener('pointerleave', () => { ptr.on = false; });
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(frame); }).observe(cv);
}
btns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode, true)));
addEventListener('resize', size); size(); setMode('wave');
if (!still) requestAnimationFrame(frame);
}
