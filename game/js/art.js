/* Рисование персонажей. Вся графика процедурная — без картинок. */
var TIERS = [
  { r: 21, c: '#ff8fbf', d: '#d9488a', l: '#ffd1e6' },
  { r: 28, c: '#ff4d5e', d: '#b51f33', l: '#ffb0b8' },
  { r: 36, c: '#ff9a3c', d: '#c85e10', l: '#ffd3a8' },
  { r: 45, c: '#ffd23f', d: '#c99700', l: '#fff1a8' },
  { r: 55, c: '#7ddc5a', d: '#3f9a24', l: '#cff5bd' },
  { r: 66, c: '#2ec4b6', d: '#13857a', l: '#aef0e9' },
  { r: 78, c: '#3f8cff', d: '#1d4fb8', l: '#b8d4ff' },
  { r: 91, c: '#9b5cff', d: '#5f2bc2', l: '#dac6ff' },
  { r: 105, c: '#c9773b', d: '#80431a', l: '#f1c9a6' },
  { r: 120, c: '#ff6fd8', d: '#8a3fc4', l: '#ffe0f6', rainbow: true },
  { r: 136, c: '#ffcc33', d: '#c08a00', l: '#fff3b0', king: true }
];

var Art = (function () {
  var A = {};
  function fill(ctx, t, r) {
    var g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    if (t.rainbow) {
      g = ctx.createLinearGradient(-r, -r, r, r);
      ['#ff5f6d', '#ffb347', '#ffe259', '#7ddc5a', '#3fd0ff', '#9b5cff', '#ff6fd8'].forEach(function (c, i, a) { g.addColorStop(i / (a.length - 1), c); });
      return g;
    }
    g.addColorStop(0, t.l); g.addColorStop(0.45, t.c); g.addColorStop(1, t.d);
    return g;
  }
  // tier, радиус, угол, сплющивание (-1..1), моргание (0..1), испуг
  A.gummy = function (ctx, x, y, r, tier, ang, squash, blink, scared) {
    var t = TIERS[tier];
    ctx.save();
    ctx.translate(x, y);
    var sx = 1 + squash * 0.12, sy = 1 - squash * 0.12;
    ctx.scale(sx, sy);
    // тень
    ctx.fillStyle = 'rgba(40,10,60,.22)';
    ctx.beginPath(); ctx.ellipse(r * 0.06, r * 0.12, r, r, 0, 0, Math.PI * 2); ctx.fill();
    // тело (чуть «мармеладная» волнистая кромка)
    ctx.rotate(ang);
    ctx.beginPath();
    var bumps = 9, amp = r * 0.025;
    for (var i = 0; i <= 48; i++) {
      var a = i / 48 * Math.PI * 2, rr = r + Math.sin(a * bumps) * amp;
      var px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill(ctx, t, r); ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.06); ctx.strokeStyle = t.rainbow ? '#6b2aa8' : t.d; ctx.stroke();
    // сахарная посыпка
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (var k = 0; k < 6; k++) {
      var sa = k * 1.9 + tier, sr = r * (0.35 + (k % 3) * 0.17);
      ctx.beginPath(); ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, Math.max(1.2, r * 0.035), 0, Math.PI * 2); ctx.fill();
    }
    ctx.rotate(-ang);
    // блик
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.28, r * 0.15, -0.6, 0, Math.PI * 2); ctx.fill();
    // лицо (не крутится вместе с телом — так милее)
    face(ctx, r, tier, blink, scared);
    if (t.king) crown(ctx, r);
    ctx.restore();
  };
  function face(ctx, r, tier, blink, scared) {
    var ex = r * 0.3, ey = -r * 0.05, er = r * (tier < 3 ? 0.17 : 0.14);
    ctx.fillStyle = '#2b1046';
    for (var s = -1; s <= 1; s += 2) {
      if (blink > 0.5) {
        ctx.lineWidth = Math.max(2, r * 0.05); ctx.strokeStyle = '#2b1046'; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * ex - er, ey); ctx.quadraticCurveTo(s * ex, ey + er * 0.7, s * ex + er, ey); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(s * ex, ey, er * 0.85, er * (scared ? 1.25 : 1.05), 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(s * ex - er * 0.3, ey - er * 0.35, er * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2b1046';
      }
    }
    // щёчки
    ctx.fillStyle = 'rgba(255,90,140,.45)';
    ctx.beginPath(); ctx.ellipse(-r * 0.55, r * 0.18, r * 0.13, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.55, r * 0.18, r * 0.13, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    // рот: у каждого уровня свой характер
    ctx.strokeStyle = '#2b1046'; ctx.lineWidth = Math.max(2, r * 0.055); ctx.lineCap = 'round';
    var my = r * 0.25, mw = r * 0.18;
    ctx.beginPath();
    if (scared) { ctx.ellipse(0, my + r * 0.04, mw * 0.5, mw * 0.6, 0, 0, Math.PI * 2); ctx.fillStyle = '#2b1046'; ctx.fill(); return; }
    switch (tier % 4) {
      case 0: ctx.arc(0, my - mw * 0.4, mw, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); break;
      case 1: ctx.moveTo(-mw, my); ctx.quadraticCurveTo(-mw / 2, my + mw * 0.7, 0, my); ctx.quadraticCurveTo(mw / 2, my + mw * 0.7, mw, my); ctx.stroke(); break;
      case 2: ctx.arc(0, my, mw * 0.8, 0, Math.PI); ctx.closePath(); ctx.fillStyle = '#7a1838'; ctx.fill(); ctx.stroke(); break;
      default: ctx.arc(0, my - mw * 0.2, mw * 0.7, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
        ctx.fillStyle = '#ff5f8f'; ctx.beginPath(); ctx.ellipse(mw * 0.2, my + mw * 0.55, mw * 0.25, mw * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  function crown(ctx, r) {
    var w = r * 0.9, h = r * 0.42, y = -r * 0.98;
    ctx.beginPath();
    ctx.moveTo(-w / 2, y); ctx.lineTo(-w / 2, y - h * 0.6); ctx.lineTo(-w / 4, y - h * 0.25); ctx.lineTo(0, y - h);
    ctx.lineTo(w / 4, y - h * 0.25); ctx.lineTo(w / 2, y - h * 0.6); ctx.lineTo(w / 2, y); ctx.closePath();
    ctx.fillStyle = '#ffe066'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#c08a00'; ctx.stroke();
    ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.arc(0, y - h * 0.4, r * 0.06, 0, Math.PI * 2); ctx.fill();
  }
  A.star = function (ctx, x, y, r, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.shadowColor = '#fff6a0'; ctx.shadowBlur = 18;
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.48 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath();
    var g = ctx.createRadialGradient(0, 0, 2, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#fff3a0'); g.addColorStop(1, '#ffc400');
    ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = '#e0a000'; ctx.stroke();
    ctx.restore();
  };
  return A;
})();
