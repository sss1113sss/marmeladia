/* Звук без файлов: всё синтезируется через Web Audio. */
var Sfx = (function () {
  var A = { sound: true, music: true };
  var ctx = null, master = null, musicGain = null, sfxGain = null, musicTimer = null, step = 0, suspendedByGame = false;
  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.55; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    } catch (e) { ctx = null; return false; }
    return true;
  }
  A.unlock = function () { if (!ensure()) return; if (ctx.state === 'suspended' && !suspendedByGame) ctx.resume().catch(function(){}); };
  A.pauseAll = function () { suspendedByGame = true; if (ctx && ctx.state === 'running') ctx.suspend().catch(function(){}); };
  A.resumeAll = function () { suspendedByGame = false; if (ctx && ctx.state === 'suspended') ctx.resume().catch(function(){}); };

  function tone(f, t0, dur, type, vol, slide) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.4, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sfxGain); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
  A.drop = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(520, t, 0.12, 'triangle', 0.25, 0.6); };
  A.bump = function (k) { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(180 + Math.random() * 40, t, 0.07, 'sine', Math.min(0.25, 0.05 + k * 0.2), 0.7); };
  A.merge = function (tier, combo) {
    if (!A.sound || !ensure()) return;
    var t = ctx.currentTime, base = 330 * Math.pow(2, scale[Math.min(tier + (combo > 1 ? 1 : 0), 11)] / 12);
    tone(base, t, 0.16, 'sine', 0.45, 1.5);
    tone(base * 1.5, t + 0.04, 0.18, 'triangle', 0.22);
  };
  A.star = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [0, 4, 7, 12].forEach(function (s, i) { tone(660 * Math.pow(2, s / 12), t + i * 0.06, 0.2, 'triangle', 0.25); }); };
  A.pop = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; tone(900, t, 0.1, 'square', 0.12, 0.3); };
  A.over = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [7, 4, 0, -5].forEach(function (s, i) { tone(392 * Math.pow(2, s / 12), t + i * 0.14, 0.26, 'triangle', 0.3); }); };
  A.win = function () { if (!A.sound || !ensure()) return; var t = ctx.currentTime; [0, 4, 7, 12, 16].forEach(function (s, i) { tone(523 * Math.pow(2, s / 12), t + i * 0.08, 0.3, 'triangle', 0.3); }); };
  A.click = function () { if (!A.sound || !ensure()) return; tone(700, ctx.currentTime, 0.05, 'sine', 0.2); };

  // Лёгкая фоновая мелодия: пентатоника, 8 тактов по кругу
  var mel = [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 9, 12, 9, 7, 4, 7, 9, 7, 4, 2, 0, 2, 4, 2, 0, -3, 0, 2, 4, 0];
  var bass = [-12, -12, -8, -8, -10, -10, -5, -5];
  function musicTick() {
    if (!ctx || !A.music || ctx.state !== 'running') return;
    var t = ctx.currentTime + 0.05, n = mel[step % mel.length];
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = 392 * Math.pow(2, n / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.3);
    if (step % 4 === 0) {
      var b = ctx.createOscillator(), bg = ctx.createGain();
      b.type = 'sine'; b.frequency.value = 196 * Math.pow(2, bass[(step / 4 | 0) % bass.length] / 12);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.7, t + 0.03); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      b.connect(bg); bg.connect(musicGain); b.start(t); b.stop(t + 1);
    }
    step++;
  }
  A.startMusic = function () { if (musicTimer || !ensure()) return; musicTimer = setInterval(musicTick, 240); };
  return A;
})();
