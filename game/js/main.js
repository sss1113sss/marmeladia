/* Экраны, кнопки, сохранения, реклама. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var BOOST_PRICE = 40, GIFT = 30;
  var save = { best: 0, coins: 0, maxEver: 0, hammer: 1, shake: 1, gift: '', sound: true, music: true, tut: false };
  var screen = 'menu', uiPause = false, ext = {}, buyKind = null, overShown = false, overTimer = null;

  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function persist(now) { Platform.save(save, now); }
  function show(id) {
    ['menu', 'pause', 'over', 'collection', 'top', 'buy'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    var playing = id === null || id === 'pause' || id === 'buy';
    $('hud').classList.toggle('hidden', !playing && id !== 'over');
    $('boosters').classList.toggle('hidden', !playing);
  }
  function setScreen(s) { screen = s; show(s === 'play' ? null : s); sync(); }
  function sync() {
    var extP = Object.keys(ext).some(function (k) { return ext[k]; });
    Game.paused = uiPause || extP || screen !== 'play';
    if (screen === 'play' && !Game.paused && Game.running) Platform.gameplayStart(); else Platform.gameplayStop();
    if (extP) Sfx.pauseAll(); else Sfx.resumeAll();
  }
  function setExt(k, v) { ext[k] = v; sync(); }

  var toastT = null;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add('hidden'); }, 1800); }
  function hint(msg) { var e = $('hint'); if (!msg) { e.classList.add('hidden'); return; } e.textContent = msg; e.classList.remove('hidden'); }

  function refresh() {
    $('best').textContent = save.best; $('menuBest').textContent = save.best; $('coins').textContent = save.coins;
    $('nHammer').textContent = save.hammer > 0 ? save.hammer : '+'; $('nHammer').classList.toggle('plus', save.hammer <= 0);
    $('nShake').textContent = save.shake > 0 ? save.shake : '+'; $('nShake').classList.toggle('plus', save.shake <= 0);
    [['btnSound', 'btnSound2'], ['btnMusic', 'btnMusic2']].forEach(function (pair, i) {
      var on = i ? save.music : save.sound, txt = T(i ? (on ? 'musicOn' : 'musicOff') : (on ? 'soundOn' : 'soundOff'));
      pair.forEach(function (id) { $(id).textContent = txt; });
    });
    Sfx.sound = save.sound; Sfx.music = save.music;
    var g = $('btnGift'); g.classList.toggle('hidden', save.gift === today()); g.textContent = T('gift');
    $('btnPrivacy').classList.toggle('hidden', !Platform.privacyOptions);
  }

  /* --- Игра --- */
  function startRun() {
    clearTimeout(overTimer);
    Game.newGame(); overShown = false; uiPause = false; setScreen('play'); refresh();
    if (!save.tut) { hint(T('hint')); }
  }
  Game.on.score = function (s) {
    $('score').textContent = s;
    if (s > save.best) { save.best = s; $('best').textContent = s; }
  };
  Game.on.coins = function (c) { save.coins += c; $('coins').textContent = save.coins; };
  Game.on.merge = function (t, first) {
    if (!save.tut) { save.tut = true; hint(null); persist(); }
    if (t > save.maxEver) { save.maxEver = t; toast(T('newFriend', { n: T('names')[t] })); persist(); }
  };
  Game.on.combo = function (n) { toast(T('combo', { n: Math.min(n, 5) })); };
  Game.on.star = function () { if (!save.starSeen) { save.starSeen = true; toast(T('star')); } };
  Game.on.over = function () {
    if (overShown) return; overShown = true;
    hint(null); Game.hammer = false; $('bHammer').classList.remove('on');
    var isNew = Game.score >= save.best && Game.score > 0;
    save.best = Math.max(save.best, Game.score); persist(true); Platform.setScore(save.best);
    $('oScore').textContent = Game.score; $('oBest').textContent = save.best; $('oCoins').textContent = Game.coinsRun;
    $('oNew').classList.toggle('hidden', !isNew);
    $('btnContinue').textContent = T('cont'); $('btnContinue').classList.toggle('hidden', Game.continued);
    $('btnDouble').textContent = T('double'); $('btnDouble').disabled = Game.coinsRun <= 0;
    overTimer = setTimeout(function () { setScreen('over'); }, 700);
  };

  /* --- Ввод --- */
  var aiming = false;
  var cv = $('cv');
  cv.addEventListener('pointerdown', function (e) {
    Sfx.unlock(); if (save.music) Sfx.startMusic();
    if (screen !== 'play' || Game.paused || !Game.running) return;
    var p = Game.toLocal(e.clientX, e.clientY);
    if (Game.hammer) {
      if (Game.hammerAt(p.x, p.y)) { save.hammer--; Game.hammer = false; $('bHammer').classList.remove('on'); hint(null); persist(); refresh(); }
      return;
    }
    aiming = true; Game.aimX = p.x;
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', function (e) {
    if (screen !== 'play') return;
    if (aiming || e.pointerType === 'mouse') Game.aimX = Game.toLocal(e.clientX, e.clientY).x;
  });
  function release() { if (aiming) { aiming = false; Game.drop(); } }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', function () { aiming = false; });
  window.addEventListener('keydown', function (e) {
    if (screen !== 'play' || Game.paused) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') Game.aimX -= 24;
    else if (e.key === 'ArrowRight' || e.key === 'd') Game.aimX += 24;
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); Game.drop(); }
    else if (e.key === 'Escape' || e.key === 'p') openPause();
    Game.aimX = Math.max(0, Math.min(W, Game.aimX));
  });

  /* --- Кнопки --- */
  function on(id, f) { $(id).addEventListener('click', function (e) { Sfx.unlock(); Sfx.click(); f(e); }); }
  function openPause() { if (screen !== 'play' || Game.over) return; uiPause = true; screen = 'pause'; show('pause'); sync(); }
  on('btnPlay', function () { if (save.music) Sfx.startMusic(); startRun(); });
  on('btnPause', openPause);
  on('btnResume', function () { uiPause = false; setScreen('play'); });
  on('btnRestart', function () { uiPause = false; startRun(); });
  on('btnHome', function () { uiPause = false; Game.running = false; persist(); setScreen('menu'); refresh(); });
  // Пока реклама открывается, повторные нажатия не действуют
  function afterAd(f) { if (!Platform.adBusy) Platform.showInterstitial().then(f); }
  on('btnAgain', function () { afterAd(startRun); });
  on('btnHome2', function () { afterAd(function () { setScreen('menu'); refresh(); }); });
  on('btnContinue', function () {
    Platform.showRewarded().then(function (ok) {
      if (!ok) { toast(T('adFail')); return; }
      overShown = false; Game.continueRun(); setScreen('play');
    });
  });
  on('btnDouble', function () {
    Platform.showRewarded().then(function (ok) {
      if (!ok) { toast(T('adFail')); return; }
      save.coins += Game.coinsRun; $('oCoins').textContent = Game.coinsRun * 2; $('btnDouble').disabled = true; persist(); refresh();
    });
  });
  function toggle(k) { save[k] = !save[k]; if (k === 'music' && save.music) Sfx.startMusic(); persist(); refresh(); }
  ['btnSound', 'btnSound2'].forEach(function (id) { on(id, function () { toggle('sound'); }); });
  ['btnMusic', 'btnMusic2'].forEach(function (id) { on(id, function () { toggle('music'); }); });

  on('btnPrivacy', function () { Platform.showPrivacyOptions(); });
  on('btnGift', function () {
    var g = $('btnGift');
    save.gift = today(); save.coins += GIFT; persist(); refresh(); toast(T('giftTaken') + ' +' + GIFT);
    // Предложение удвоить — только если игрок сам захочет
    g.classList.remove('hidden'); g.textContent = T('giftX2');
    g.onclick = function () {
      g.onclick = null; g.classList.add('hidden');
      Platform.showRewarded().then(function (ok) { if (ok) { save.coins += GIFT; persist(); refresh(); toast('+' + GIFT); } else toast(T('adFail')); });
    };
  });

  // Бустеры
  function boost(kind) {
    if (screen !== 'play' || !Game.running) return;
    if (save[kind] <= 0) { openBuy(kind); return; }
    if (kind === 'shake') { Game.shake(); save.shake--; persist(); refresh(); return; }
    Game.hammer = !Game.hammer; $('bHammer').classList.toggle('on', Game.hammer); hint(Game.hammer ? T('pickTarget') : null);
  }
  on('bHammer', function () { boost('hammer'); });
  on('bShake', function () { boost('shake'); });
  function openBuy(kind) {
    buyKind = kind; uiPause = true; screen = 'buy'; show('buy'); sync();
    $('buyTitle').textContent = T(kind); $('buyText').textContent = T(kind + 'Info');
    $('buyAd').textContent = T('getFree');
    $('buyCoins').textContent = T('buyFor', { n: BOOST_PRICE }); $('buyCoins').disabled = save.coins < BOOST_PRICE;
  }
  function closeBuy() { uiPause = false; setScreen('play'); }
  on('buyAd', function () {
    Platform.showRewarded().then(function (ok) { if (ok) { save[buyKind]++; persist(); refresh(); closeBuy(); } else toast(T('adFail')); });
  });
  on('buyCoins', function () {
    if (save.coins < BOOST_PRICE) { toast(T('notEnough')); return; }
    save.coins -= BOOST_PRICE; save[buyKind]++; persist(); refresh(); closeBuy();
  });

  // Коллекция и рейтинг
  on('btnCollection', function () {
    var list = $('collList'); list.innerHTML = '';
    TIERS.forEach(function (t, i) {
      var d = document.createElement('div'), c = document.createElement('canvas'), open = i <= Math.max(save.maxEver, 1);
      c.width = 144; c.height = 144; var x = c.getContext('2d'); x.scale(144 / (t.r * 2.5), 144 / (t.r * 2.5));
      Art.gummy(x, t.r * 1.25, t.r * 1.3, t.r, i, 0, 0, 0, false);
      if (!open) d.className = 'lock';
      d.appendChild(c); var s = document.createElement('span'); s.textContent = open ? T('names')[i] : '?'; d.appendChild(s);
      list.appendChild(d);
    });
    setScreen('collection');
  });
  on('btnTop', function () {
    var ol = $('topList'); ol.innerHTML = '';
    setScreen('top');
    Platform.getTop().then(function (rows) {
      if (!rows || !rows.length) { var li = document.createElement('li'); li.textContent = T('noTop', { n: save.best }); ol.appendChild(li); return; }
      rows.forEach(function (r) {
        var li = document.createElement('li'); if (r.me) li.className = 'me';
        var a = document.createElement('span'); a.textContent = r.rank + '. ' + (r.me ? T('you') : r.name);
        var b = document.createElement('b'); b.textContent = r.score; li.appendChild(a); li.appendChild(b); ol.appendChild(li);
      });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.back'), function (b) {
    b.addEventListener('click', function () { Sfx.click(); if (screen === 'buy') closeBuy(); else { setScreen('menu'); refresh(); } });
  });

  /* --- Пауза при сворачивании и во время рекламы --- */
  document.addEventListener('visibilitychange', function () { setExt('hidden', document.hidden); if (document.hidden) persist(true); });
  window.addEventListener('blur', function () { setExt('blur', true); });
  window.addEventListener('focus', function () { setExt('blur', false); });
  Platform.onPause(function () { setExt('platform', true); });
  Platform.onResume(function () { setExt('platform', false); });

  function layout() {
    var r = Game.resize();
    var hud = $('hud'), bo = $('boosters');
    var k = Math.max(0.75, Math.min(1.25, r.s * 1.35));
    hud.style.left = r.x + 'px'; hud.style.width = (r.w / k) + 'px'; hud.style.right = 'auto'; hud.style.top = Math.max(0, r.y) + 'px';
    hud.style.transformOrigin = 'top left'; hud.style.transform = 'scale(' + k + ')';
    bo.classList.toggle('side', r.wide && r.fieldX - r.x > 120);
    if (bo.classList.contains('side')) {
      var pw = r.fieldX - r.x;
      bo.style.left = r.x + 'px'; bo.style.width = (pw / k) + 'px'; bo.style.bottom = (r.y + r.h * 0.12) + 'px';
    } else {
      bo.style.left = r.fieldX + 'px'; bo.style.width = (r.fieldW / k) + 'px'; bo.style.bottom = Math.max(0, r.y) + 'px';
    }
    bo.style.right = 'auto'; bo.style.transformOrigin = 'bottom left'; bo.style.transform = 'scale(' + k + ')';
  }
  window.addEventListener('resize', layout);

  // Защита от случайного меню/выделения на мобильных
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* --- Запуск --- */
  function boot(hot) {
    Platform.init().then(function () {
      LANG = pickLang(Platform.lang);
      applyI18n();
      return Platform.load();
    }).then(function (data) {
      if (data && typeof data === 'object') for (var k in data) if (k in save || k === 'starSeen') save[k] = data[k];
      if (hot && hot.save) for (var k2 in hot.save) save[k2] = hot.save[k2];
      Game.attach(cv); layout(); refresh();
      $('loading').classList.add('hidden');
      if (hot && hot.run) { Game.restore(hot.run); screen = 'play'; openPause(); }
      else setScreen('menu');
      Platform.ready();
      Platform.setScore(save.best);
    });
    var h = window.claude && window.claude.hot;
    if (h && h.snapshot) h.snapshot(function () { return { save: save, run: Game.serialize() }; });
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(function (d) { boot(d || {}); }); else boot(window.claude && window.claude.hot && window.claude.hot.data || {});
})();
