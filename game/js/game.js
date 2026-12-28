/* Ядро игры: физика, слияния, очки, отрисовка. */
var W = 540, H = 960;
var JAR = { l: 40, r: 500, top: 236, floor: 852 };
var DANGER_Y = 304, SPAWN_Y = 186;
var SCORE_TABLE = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66];
var DROP_WEIGHTS = [30, 28, 22, 13, 7];

var Game = (function () {
  var G = {};
  var cv, ctx, scale = 1, dpr = 1;
  var bodies = [], parts = [], floats = [];
  var nextId = 1;
  var GRAV = 2600, SUB = 8, STEP = 1 / 60, h = STEP / SUB;
  var acc = 0, lastT = 0, time = 0;
  G.running = false; G.paused = true; G.over = false;
  G.score = 0; G.coinsRun = 0; G.maxTier = 0; G.drops = 0; G.continued = false;
  G.aimX = W / 2; G.cur = null; G.next = null; G.cool = 0; G.hammer = false;
  var danger = 0, combo = 0, lastMerge = -9, lastStarDrop = 0, shakeT = 0;
  G.on = {}; // обработчики событий: score, merge, over, coins, combo, star, newTier
  function emit(n, a, b) { if (G.on[n]) G.on[n](a, b); }

  G.attach = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    G.resize();
    requestAnimationFrame(loop);
  };
  // VW — ширина видимой области в мировых единицах. На горизонтальном экране поле
  // остаётся по центру, а по бокам рисуются панели («Далее», декор).
  var VW = W, OFFX = 0;
  G.wide = false;
  G.resize = function (vwIn, vhIn) {
    var vw = vwIn || window.innerWidth, vh = vhIn || window.innerHeight;
    var aspect = vw / vh;
    G.wide = aspect > 1.05;
    VW = G.wide ? Math.min(H * aspect, H * 2.1) : W;
    OFFX = (VW - W) / 2;
    scale = Math.min(vw / VW, vh / H);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.style.width = Math.round(VW * scale) + 'px';
    cv.style.height = Math.round(H * scale) + 'px';
    cv.width = Math.round(VW * scale * dpr); cv.height = Math.round(H * scale * dpr);
    return { x: (vw - VW * scale) / 2, y: (vh - H * scale) / 2, w: VW * scale, h: H * scale, s: scale, wide: G.wide, fieldX: (vw - W * scale) / 2, fieldW: W * scale };
  };
  G.toLocal = function (clientX, clientY) {
    var r = cv.getBoundingClientRect();
    return { x: (clientX - r.left) / scale - OFFX, y: (clientY - r.top) / scale };
  };

  function rndTier() {
    var cap = Math.max(1, Math.min(5, G.maxTier)); // поначалу только мелкие
    var sum = 0, i;
    for (i = 0; i < cap; i++) sum += DROP_WEIGHTS[i];
    var x = Math.random() * sum;
    for (i = 0; i < cap; i++) { x -= DROP_WEIGHTS[i]; if (x <= 0) return i; }
    return 0;
  }
  function newPiece() {
    if (G.drops > 18 && G.drops - lastStarDrop > 12 && Math.random() < 1 / 22) { lastStarDrop = G.drops; return { star: true, t: -1, r: 24 }; }
    var t = rndTier(); return { star: false, t: t, r: TIERS[t].r };
  }
  function makeBody(x, y, t, star) {
    var r = star ? 24 : TIERS[t].r;
    return { id: nextId++, x: x, y: y, px: x, py: y, r: r, m: r * r, t: t, star: !!star, dead: false,
      age: 0, ang: 0, sq: 0, sqv: 0, blink: Math.random() * 4, scared: false, pop: star ? 0 : 0.6 };
  }

  G.newGame = function () {
    bodies = []; parts = []; floats = [];
    G.score = 0; G.coinsRun = 0; G.maxTier = 1; G.drops = 0; G.continued = false;
    danger = 0; combo = 0; lastStarDrop = 0; G.over = false; G.hammer = false;
    G.cur = newPiece(); G.next = newPiece(); G.cool = 0.3; G.aimX = W / 2;
    G.running = true; G.paused = false;
    emit('score', 0);
  };
  G.serialize = function () {
    if (!G.running || G.over) return null;
    return { s: G.score, c: G.coinsRun, m: G.maxTier, d: G.drops, k: G.continued,
      cur: G.cur, nx: G.next, b: bodies.filter(function (b) { return !b.dead; }).map(function (b) { return [Math.round(b.x), Math.round(b.y), b.t, b.star ? 1 : 0]; }) };
  };
  G.restore = function (st) {
    G.newGame();
    G.score = st.s | 0; G.coinsRun = st.c | 0; G.maxTier = st.m | 0 || 1; G.drops = st.d | 0; G.continued = !!st.k;
    if (st.cur) G.cur = st.cur; if (st.nx) G.next = st.nx;
    (st.b || []).forEach(function (a) { var b = makeBody(a[0], a[1], a[2], a[3]); b.age = 3; b.pop = 0; bodies.push(b); });
    emit('score', G.score);
  };

  G.drop = function () {
    if (!G.running || G.paused || G.over || G.hammer || G.cool > 0) return false;
    var p = G.cur, x = clampAim(G.aimX, p.r);
    var b = makeBody(x, SPAWN_Y, p.t, p.star); b.pop = 0;
    bodies.push(b);
    G.cur = G.next; G.next = newPiece(); G.cool = 0.5; G.drops++;
    if (p.star) emit('star');
    Sfx.drop();
    return true;
  };
  function clampAim(x, r) { return Math.max(JAR.l + r + 1, Math.min(JAR.r - r - 1, x)); }

  function impulse(b, vx, vy) { b.px = b.x - vx * h; b.py = b.y - vy * h; }

  function burst(x, y, color, n, spd) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random());
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, life: 0.6 + Math.random() * 0.5, t: 0, c: color, sz: 3 + Math.random() * 5 });
    }
  }
  function floatText(x, y, txt, color) { floats.push({ x: x, y: y, txt: txt, c: color || '#fff', t: 0 }); }

  function merge(a, b) {
    a.dead = b.dead = true;
    var nx = (a.x * a.m + b.x * b.m) / (a.m + b.m), ny = (a.y * a.m + b.y * b.m) / (a.m + b.m);
    var vx = ((a.x - a.px) + (b.x - b.px)) / 2, vy = ((a.y - a.py) + (b.y - b.py)) / 2;
    if (time - lastMerge < 0.7) combo++; else combo = 1;
    lastMerge = time;
    var mult = Math.min(combo, 5);
    if (a.t === TIERS.length - 1) {
      // два Короля — праздник
      var pts = 500 * mult; G.score += pts;
      burst(nx, ny, '#ffcc33', 60, 520); floatText(nx, ny, '+' + pts, '#ffe066');
      G.coinsRun += 25; emit('coins', 25); Sfx.win(); emit('score', G.score); emit('king2');
      return;
    }
    var t = a.t + 1, nb = makeBody(nx, ny, t);
    nb.px = nx - vx; nb.py = ny - vy; nb.age = 0.5; nb.sq = -0.6; nb.full = nb.r; nb.r = TIERS[a.t].r; nb.grow = 0;
    bodies.push(nb);
    var pts = SCORE_TABLE[t] * mult; G.score += pts;
    burst(nx, ny, TIERS[t].c, 10 + t * 2, 220 + t * 30);
    floatText(nx, ny - TIERS[t].r * 0.4, '+' + pts, '#fff');
    if (t >= 3) { var c = t - 2; G.coinsRun += c; emit('coins', c); }
    var first = t > G.maxTier; if (first) G.maxTier = t;
    emit('merge', t, first);
    if (combo >= 3) emit('combo', combo);
    Sfx.merge(t, combo);
    emit('score', G.score);
  }
  function starUpgrade(star, b) {
    star.dead = true;
    if (b.t >= TIERS.length - 1) return;
    b.dead = true;
    var t = b.t + 1, nb = makeBody(b.x, b.y, t); nb.px = b.px; nb.py = b.py; nb.age = 0.5; nb.sq = -0.7; nb.full = nb.r; nb.r = b.r; nb.grow = 0;
    bodies.push(nb);
    var pts = SCORE_TABLE[t] * 2; G.score += pts;
    burst(b.x, b.y, '#fff3a0', 26, 320); floatText(b.x, b.y, '+' + pts, '#fff3a0');
    var first = t > G.maxTier; if (first) G.maxTier = t;
    emit('merge', t, first); Sfx.star(); emit('score', G.score);
  }

  function physics() {
    var i, j, a, b, n = bodies.length;
    for (var s = 0; s < SUB; s++) {
      for (i = 0; i < n; i++) {
        a = bodies[i]; if (a.dead) continue;
        var vx = (a.x - a.px) * 0.9995, vy = (a.y - a.py) * 0.9995;
        var lim = 2100 * h, sp = Math.sqrt(vx * vx + vy * vy);
        if (sp > lim) { vx *= lim / sp; vy *= lim / sp; }
        a.px = a.x; a.py = a.y; a.x += vx; a.y += vy + GRAV * h * h;
      }
      for (i = 0; i < n; i++) {
        a = bodies[i]; if (a.dead) continue;
        for (j = i + 1; j < n; j++) {
          b = bodies[j]; if (b.dead) continue;
          var dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 === 0) continue;
          if (!a.star && !b.star && a.t === b.t) { merge(a, b); break; }
          if (a.star && !b.star) { starUpgrade(a, b); break; }
          if (b.star && !a.star) { starUpgrade(b, a); break; }
          var d = Math.sqrt(d2), ov = (rr - d), nx = dx / d, ny = dy / d, tm = a.m + b.m;
          var ka = b.m / tm, kb = a.m / tm;
          var ox = nx * ov, oy = ny * ov;
          a.x -= ox * ka; a.y -= oy * ka; b.x += ox * kb; b.y += oy * kb;
          // 60% поправки не превращается в скорость — нет «выстрелов»
          a.px -= ox * ka * 0.6; a.py -= oy * ka * 0.6; b.px += ox * kb * 0.6; b.py += oy * kb * 0.6;
          // сплющивание при ударе
          var rv = ((b.x - b.px) - (a.x - a.px)) * nx + ((b.y - b.py) - (a.y - a.py)) * ny;
          if (rv < -1.2) { var k = Math.min(1, -rv / 8); a.sq = Math.max(a.sq, k * 0.8); b.sq = Math.max(b.sq, k * 0.8); if (s === 0 && k > 0.35) Sfx.bump(k * 0.6); }
        }
      }
      for (i = 0; i < n; i++) {
        a = bodies[i]; if (a.dead) continue;
        if (a.y - a.r < 0) { a.y = a.r; a.py = a.y; }
        var wv = a.x - a.px;
        if (a.x - a.r < JAR.l) { a.x = JAR.l + a.r; a.px = a.x + wv * 0.2; }
        else if (a.x + a.r > JAR.r) { a.x = JAR.r - a.r; a.px = a.x + wv * 0.2; }
        if (a.y + a.r > JAR.floor) {
          var impact = a.y - a.py; a.y = JAR.floor - a.r;
          a.py = a.y + impact * 0.15; a.px = a.x - (a.x - a.px) * 0.92;
          if (impact > 3) { a.sq = Math.max(a.sq, Math.min(1, impact / 10)); if (s === 0) Sfx.bump(Math.min(1, impact / 14)); }
        }
      }
      if (bodies.some(function (q) { return q.dead; })) { bodies = bodies.filter(function (q) { return !q.dead; }); n = bodies.length; }
    }
  }

  function update(dt) {
    time += dt;
    if (G.cool > 0) G.cool -= dt;
    physics();
    var inDanger = false;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      b.age += dt;
      b.ang += (b.x - b.px) / b.r * SUB * 0.5;
      b.sq += (0 - b.sq) * Math.min(1, dt * 9);
      b.blink -= dt; if (b.blink < -0.12) b.blink = 2 + Math.random() * 4;
      if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 3);
      if (b.full && b.r < b.full) { b.grow += dt; b.r = Math.min(b.full, b.r + (b.full - TIERS[Math.max(0, b.t - 1)].r) * dt / 0.18); if (b.r >= b.full) b.full = 0; }
      b.scared = b.y - b.r < DANGER_Y + 30 && b.age > 1;
      if (b.age > 1.4 && b.y - b.r < DANGER_Y) inDanger = true;
    }
    danger = inDanger ? danger + dt : Math.max(0, danger - dt * 2);
    if (danger > 2.4 && !G.over) { G.over = true; G.running = false; Sfx.over(); emit('over'); }
  }

  /* Бустеры */
  G.shake = function () {
    bodies.forEach(function (b) { impulse(b, (Math.random() - 0.5) * 500, -700 - Math.random() * 500 * (40 / b.r)); b.sq = 0.6; });
    shakeT = 0.4; Sfx.pop();
  };
  G.hammerAt = function (x, y) {
    for (var i = bodies.length - 1; i >= 0; i--) {
      var b = bodies[i], dx = b.x - x, dy = b.y - y;
      if (dx * dx + dy * dy <= (b.r + 8) * (b.r + 8)) {
        b.dead = true; bodies.splice(i, 1);
        burst(b.x, b.y, b.star ? '#fff3a0' : TIERS[b.t].c, 24, 300); Sfx.pop();
        return true;
      }
    }
    return false;
  };
  /* Продолжение после рекламы: убираем верхние мармеладки */
  G.continueRun = function () {
    var sorted = bodies.slice().sort(function (a, b) { return (a.y - a.r) - (b.y - b.r); });
    var cut = sorted.filter(function (b) { return b.y - b.r < DANGER_Y + 160; });
    if (cut.length < 4) cut = sorted.slice(0, 4);
    cut.forEach(function (b) { b.dead = true; burst(b.x, b.y, b.star ? '#fff3a0' : TIERS[b.t].c, 14, 260); });
    bodies = bodies.filter(function (b) { return !b.dead; });
    danger = 0; G.over = false; G.running = true; G.paused = false; G.continued = true; G.cool = 0.4;
  };

  /* Отрисовка */
  function drawBg() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#8a3fc4'); g.addColorStop(0.5, '#6a2fa0'); g.addColorStop(1, '#3a1660');
    ctx.fillStyle = g; ctx.fillRect(-OFFX - 2, 0, VW + 4, H);
    // конфетные полоски
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#fff';
    for (var x = -OFFX - H; x < W + OFFX; x += 70) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 30, H); ctx.lineTo(x + 30 + H, 0); ctx.lineTo(x + H, 0); ctx.fill(); }
    ctx.restore();
    // банка
    var L = JAR.l - 14, R = JAR.r + 14, T = JAR.top - 10, B = JAR.floor + 16;
    ctx.save();
    rrect(L, T, R - L, B - T, 34);
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
    // стеклянный блик
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#fff';
    rrect(L + 14, T + 30, 16, B - T - 80, 8); ctx.fill();
    ctx.restore();
    // горлышко
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    rrect(L - 6, T - 14, R - L + 12, 16, 8); ctx.fill();
    // линия опасности
    var warn = danger > 0.2;
    ctx.save();
    ctx.setLineDash([14, 10]); ctx.lineWidth = 4;
    ctx.strokeStyle = warn ? (Math.floor(time * 8) % 2 ? '#ff3b5c' : '#ffd0d8') : 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(JAR.l, DANGER_Y); ctx.lineTo(JAR.r, DANGER_Y); ctx.stroke();
    ctx.restore();
  }
  function rrect(x, y, w, hh, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + hh - r); ctx.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh); ctx.lineTo(x + r, y + hh);
    ctx.quadraticCurveTo(x, y + hh, x, y + hh - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  // Боковые панели на широком экране: лестница героев, к которым стремится игрок
  function drawSides() {
    var right = W + Math.min(OFFX * 0.5, 170);
    if (OFFX < 120) return;
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    rrect(right - 80, 150, 160, 700, 40); ctx.fill();
    for (var i = 0; i < TIERS.length; i++) {
      var y = 820 - i * 62, rr = 14 + i * 1.6, open = i <= Math.max(G.maxTier, 1);
      ctx.globalAlpha = open ? 1 : 0.28;
      Art.gummy(ctx, right, y, rr, i, 0, Math.sin(time * 3 + i) * 0.08, 0, false);
    }
    ctx.globalAlpha = 1;
  }
  function drawPiece(p, x, y, sc) {
    if (p.star) Art.star(ctx, x, y, p.r * sc, time * 2);
    else Art.gummy(ctx, x, y, TIERS[p.t].r * sc, p.t, 0, Math.sin(time * 4) * 0.15, 0, false);
  }
  function draw() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    var sh = shakeT > 0 ? (Math.random() - 0.5) * 10 * shakeT : 0;
    ctx.save(); ctx.translate(sh + OFFX, 0);
    drawBg();
    if (G.wide) drawSides();
    if (G.running || G.over) {
      // «Далее»
      if (G.next) {
        var bx = G.wide ? -Math.min(OFFX * 0.5, 170) : W / 2, by = G.wide ? 380 : 86, bs = G.wide ? 1.6 : 1;
        ctx.fillStyle = 'rgba(255,255,255,.9)'; rrect(bx - 46 * bs, by - 46 * bs, 92 * bs, 92 * bs, 26 * bs); ctx.fill();
        ctx.fillStyle = '#5b2a86'; ctx.font = '800 ' + Math.round(15 * bs) + 'px Nunito, Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(LANG === 'ru' ? 'Далее' : LANG === 'tr' ? 'Sıradaki' : 'Next', bx, by - 24 * bs);
        var nr = G.next.star ? 24 : TIERS[G.next.t].r, sc = Math.min(1, 28 / nr) * bs;
        drawPiece(G.next, bx, by + 12 * bs, sc);
      }
      // прицел и текущая
      if (!G.over && G.cur && !G.hammer) {
        var ax = clampAim(G.aimX, G.cur.r);
        ctx.save(); ctx.setLineDash([4, 10]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.4)';
        ctx.beginPath(); ctx.moveTo(ax, SPAWN_Y + G.cur.r); ctx.lineTo(ax, JAR.floor); ctx.stroke(); ctx.restore();
        ctx.globalAlpha = G.cool > 0 ? 0.5 : 1;
        drawPiece(G.cur, ax, SPAWN_Y, 1);
        ctx.globalAlpha = 1;
      }
    }
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (b.star) { Art.star(ctx, b.x, b.y, b.r, b.ang); continue; }
      var popS = 1 - b.pop * 0.5 + Math.sin(b.pop * 9) * b.pop * 0.1;
      Art.gummy(ctx, b.x, b.y, b.r * popS, b.t, b.ang, b.sq, b.blink < 0 ? 1 : 0, b.scared);
    }
    if (G.hammer) {
      ctx.fillStyle = 'rgba(255,204,51,.12)'; ctx.fillRect(JAR.l, JAR.top, JAR.r - JAR.l, JAR.floor - JAR.top);
    }
    for (i = 0; i < parts.length; i++) {
      var p = parts[i], al = 1 - p.t / p.life;
      ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.sz * al + 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.font = '900 28px Nunito, Trebuchet MS, sans-serif';
    for (i = 0; i < floats.length; i++) {
      var f = floats[i]; ctx.globalAlpha = Math.max(0, 1 - f.t / 0.9);
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(43,16,70,.8)'; ctx.strokeText(f.txt, f.x, f.y - f.t * 60);
      ctx.fillStyle = f.c; ctx.fillText(f.txt, f.x, f.y - f.t * 60);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  function fx(dt) {
    for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; if (p.t > p.life) parts.splice(i, 1); }
    for (i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 0.9) floats.splice(i, 1); }
    if (shakeT > 0) shakeT -= dt;
  }
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (ts - (lastT || ts)) / 1000); lastT = ts;
    if (!G.paused && (G.running)) {
      acc += dt;
      while (acc >= STEP) { update(STEP); acc -= STEP; }
    } else acc = 0;
    if (!G.paused) fx(dt);
    draw();
  }
  G.pickInfo = function () { return { danger: danger }; };
  return G;
})();
