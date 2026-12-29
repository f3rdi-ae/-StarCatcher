const VERSION = 'v1.1.0';
const W = 1280, H = 720;
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const img = {};
for (const n of ['Background','Ground','Bucket','BucketShadow','Star','Meteor','icon_star','icon_heart','icon_clock','icon_chevron_left','icon_chevron_right']) {
  img[n] = new Image(); img[n].src = 'assets/' + n + '.png';
}
const INK = '#22252b', SOFT = '#6e7178', PAPER = '#f7f3ea';
const keys = {}, touch = new Map();
let state = 'ready', reason = '', score, lives, timeLeft, spawnTimer, items = [], px = W / 2;
let best = 0;
try { best = Number(localStorage.getItem('starcatcher-best')) || 0; } catch (e) {}
let audio;
function beep(freq, dur, type) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) {}
}
function reset() { score = 0; lives = 3; timeLeft = 60; spawnTimer = 0; items = []; px = W / 2; }
function start() { reset(); state = 'play'; }
function level() {
  let lv = 1;
  lv = 1 + Math.min(3, Math.floor((60 - timeLeft) / 15));
  return lv;
}
function end(why) {
  state = 'over'; reason = why;
  if (score > best) { best = score; try { localStorage.setItem('starcatcher-best', best); } catch (e) {} }
}
function togglePause() {
  if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play';
}
function update(dt) {
  if (state !== 'play') return;
  let dir = 0;
  const held = [...touch.values()];
  if (keys.ArrowLeft || keys.KeyA || held.includes('L')) dir = -1;
  if (keys.ArrowRight || keys.KeyD || held.includes('R')) dir = 1;
  px = Math.max(86, Math.min(W - 86, px + dir * 684 * dt));
  timeLeft -= dt; spawnTimer += dt;
  const boost = 1 + (level() - 1) * 0.18;
  if (spawnTimer >= 0.6 / boost) {
    spawnTimer = 0;
    const meteor = Math.random() < 0.24;
    items.push({ meteor, x: 107 + Math.random() * 1066, y: -60, a: 0,
      spin: meteor ? 0 : (Math.random() - 0.5) * 1.6 });
  }
  for (const it of items) {
    it.y += (it.meteor ? 338 : 310) * boost * dt; it.a += it.spin * dt;
    const cy = it.y + (it.meteor ? 23 : 0), r = it.meteor ? 33 : 30;
    const dx = Math.max(Math.abs(it.x - px) - 56, 0), dy = Math.max(Math.abs(cy - 615) - 18, 0);
    if (dx * dx + dy * dy < r * r) {
      it.done = true;
      if (it.meteor) {
        lives--;
        beep(110, 0.3, 'sawtooth');
      } else {
        score += 10;
        beep(880, 0.12, 'triangle');
      }
    }
  }
  items = items.filter(it => !it.done && it.y < 800);
  if (lives <= 0) end('Nyawa habis'); else if (timeLeft <= 0) end('Waktu habis');
}
function draw(n, x, y, w, h, a) {
  ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a);
  ctx.drawImage(img[n], -w / 2, -h / 2, w, h); ctx.restore();
}
function box(x, y, w, h, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function text(t, x, y, size, color, align = 'center', weight = 700) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px Poppins, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y);
}
function pill(x, w, icon, value) {
  box(x, 26, w, 74, 37, '#fff');
  draw(icon, x + 43, 63, 38, 38); text(value, x + w - 28, 65, 38, INK, 'right');
}
function render() {
  ctx.drawImage(img.Background, 0, 0, W, H);
  for (const it of items) draw(it.meteor ? 'Meteor' : 'Star', it.x, it.y, it.meteor ? 81 : 92, it.meteor ? 127 : 92, it.a);
  ctx.drawImage(img.Ground, 0, 648, W, 72);
  draw('BucketShadow', px, 685, 173, 36); draw('Bucket', px, 637, 138, 86);
  pill(29, 198, 'icon_star', score); pill(557, 166, 'icon_heart', Math.max(0, lives));
  pill(1065, 186, 'icon_clock', Math.ceil(Math.max(0, timeLeft)));
  text('Level ' + level(), W / 2, 128, 26, INK);
  text('Rekor ' + best, 45, 128, 26, INK, 'left');
  for (const [x, icon] of [[29, 'icon_chevron_left'], [1129, 'icon_chevron_right']]) {
    box(x, 569, 122, 122, 30, '#fff'); draw(icon, x + 61, 630, 54, 54);
  }
  if (state === 'play' || state === 'pause') { box(1175, 112, 76, 62, 20, '#fff'); text(state === 'play' ? 'II' : '▶', 1213, 144, 28, INK); }
  text(VERSION, W / 2, 704, 18, SOFT);
  if (state !== 'play') {
    box(288, 118, 704, 464, 36, '#fff');
    draw('icon_star', W / 2, 200, 76, 76);
    let title = 'Star Catcher – Ferdi', line = 'Tangkap bintang, hindari meteor.', line2 = 'Geser dengan A / D atau tombol layar.', label = 'Mulai';
    if (state === 'over') { title = reason; line = 'Skor akhir: ' + score; line2 = 'Tekan tombol untuk bermain lagi.'; label = 'Main lagi'; }
    if (state === 'pause') { title = 'Dijeda'; line = 'Skor sementara: ' + score; line2 = 'Tekan P untuk lanjut.'; label = 'Lanjut'; }
    text(title, W / 2, 290, 58, INK);
    text(line, W / 2, 364, 28, SOFT, 'center', 500); text(line2, W / 2, 406, 28, SOFT, 'center', 500);
    box(488, 466, 304, 84, 42, INK); text(label, W / 2, 510, 34, PAPER);
  }
}
function press() {
  if (state === 'pause') { togglePause(); return; }
  if (state !== 'play') start();
}
addEventListener('keydown', e => {
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  keys[e.code] = true;
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) press();
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) togglePause();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; touch.clear(); });
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if ((state === 'play' || state === 'pause') && x > 1175 && x < 1251 && y > 112 && y < 174) { togglePause(); return; }
  if (state !== 'play') { if (x > 488 && x < 792 && y > 466 && y < 550) press(); return; }
  touch.set(e.pointerId, x < W / 2 ? 'L' : 'R');
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => touch.delete(e.pointerId));
reset();
let last = performance.now();
requestAnimationFrame(function loop(now) {
  update(Math.min(0.05, (now - last) / 1000)); last = now;
  render(); requestAnimationFrame(loop);
});
