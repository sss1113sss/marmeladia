/* Тексты игры. Язык выбирается автоматически (через SDK Яндекса или язык браузера). */
var I18N = {
  ru: {
    title: 'Мармеладия', tagline: 'Бросай. Сливай. Расти до Короля!',
    score: 'Очки', best: 'Рекорд', play: 'Играть', collection: 'Коллекция', top: 'Рейтинг',
    paused: 'Пауза', resume: 'Продолжить', restart: 'Заново', home: 'В меню',
    gameover: 'Банка полна!', newrecord: 'Новый рекорд!', again: 'Ещё раз', back: 'Назад', cancel: 'Отмена',
    soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', musicOn: 'Музыка: вкл', musicOff: 'Музыка: выкл',
    cont: 'Реклама: продолжить игру', double: 'Реклама: монеты x2',
    hammer: 'Молот', shake: 'Встряска',
    hammerInfo: 'Нажми на мармеладку, чтобы убрать её.', shakeInfo: 'Встряхнуть банку.',
    getFree: 'Реклама: получить +1', buyFor: 'Купить за {n}', notEnough: 'Не хватает монет',
    hint: 'Веди пальцем и отпускай. Две одинаковые мармеладки сливаются в большую!',
    pickTarget: 'Выбери мармеладку', newFriend: 'Новый друг: {n}!', star: 'Сахарная звезда! Улучшит того, кого коснётся',
    gift: 'Подарок дня: 30 монет', giftTaken: 'Подарок получен!', giftX2: 'Реклама: ещё 30 монет',
    noTop: 'Рейтинг доступен в версии на Яндекс Играх. Твой рекорд: {n}', you: 'Ты',
    addemo: 'Реклама (демо)', addemotext: 'Здесь платформа покажет рекламу.',
    privacy: 'Настройки согласия на рекламу',
    adFail: 'Реклама сейчас недоступна, попробуй позже', combo: 'Комбо x{n}!',
    names: ['Крошка','Вишенка','Мандаринка','Лимоша','Мятик','Волнушка','Черничка','Сливка','Карамелька','Радужка','Король Мармелад']
  },
  en: {
    title: 'Marmeladia', tagline: 'Drop. Merge. Grow up to the King!',
    score: 'Score', best: 'Best', play: 'Play', collection: 'Collection', top: 'Leaderboard',
    paused: 'Paused', resume: 'Resume', restart: 'Restart', home: 'Menu',
    gameover: 'The jar is full!', newrecord: 'New record!', again: 'Play again', back: 'Back', cancel: 'Cancel',
    soundOn: 'Sound: on', soundOff: 'Sound: off', musicOn: 'Music: on', musicOff: 'Music: off',
    cont: 'Watch ad: continue', double: 'Watch ad: coins x2',
    hammer: 'Hammer', shake: 'Shake',
    hammerInfo: 'Tap a gummy to remove it.', shakeInfo: 'Shake the jar.',
    getFree: 'Watch ad: get +1', buyFor: 'Buy for {n}', notEnough: 'Not enough coins',
    hint: 'Drag and release. Two identical gummies merge into a bigger one!',
    pickTarget: 'Pick a gummy', newFriend: 'New friend: {n}!', star: 'Sugar star! Upgrades whoever it touches',
    gift: 'Daily gift: 30 coins', giftTaken: 'Gift collected!', giftX2: 'Watch ad: 30 more coins',
    noTop: 'The leaderboard works in the Yandex Games version. Your best: {n}', you: 'You',
    addemo: 'Ad (demo)', addemotext: 'The platform shows an ad here.',
    privacy: 'Ad consent settings',
    adFail: 'No ad right now, try later', combo: 'Combo x{n}!',
    names: ['Crumb','Cherry','Tangy','Lemmy','Minty','Splash','Bluey','Plummy','Caramel','Prism','Gummy King']
  },
  tr: {
    title: 'Marmeladia', tagline: 'Bırak. Birleştir. Krala kadar büyü!',
    score: 'Puan', best: 'Rekor', play: 'Oyna', collection: 'Koleksiyon', top: 'Sıralama',
    paused: 'Duraklatıldı', resume: 'Devam', restart: 'Yeniden', home: 'Menü',
    gameover: 'Kavanoz doldu!', newrecord: 'Yeni rekor!', again: 'Tekrar oyna', back: 'Geri', cancel: 'İptal',
    soundOn: 'Ses: açık', soundOff: 'Ses: kapalı', musicOn: 'Müzik: açık', musicOff: 'Müzik: kapalı',
    cont: 'Reklam izle: devam et', double: 'Reklam izle: altın x2',
    hammer: 'Çekiç', shake: 'Salla',
    hammerInfo: 'Kaldırmak için bir şekere dokun.', shakeInfo: 'Kavanozu salla.',
    getFree: 'Reklam izle: +1 al', buyFor: '{n} altına al', notEnough: 'Yeterli altın yok',
    hint: 'Sürükle ve bırak. İki aynı şeker birleşip büyür!',
    pickTarget: 'Bir şeker seç', newFriend: 'Yeni arkadaş: {n}!', star: 'Şeker yıldızı! Dokunduğunu yükseltir',
    gift: 'Günün hediyesi: 30 altın', giftTaken: 'Hediye alındı!', giftX2: 'Reklam izle: 30 altın daha',
    noTop: 'Sıralama Yandex Games sürümünde çalışır. Rekorun: {n}', you: 'Sen',
    addemo: 'Reklam (demo)', addemotext: 'Platform burada reklam gösterir.',
    privacy: 'Reklam izni ayarları',
    adFail: 'Şu an reklam yok, sonra dene', combo: 'Kombo x{n}!',
    names: ['Kırıntı','Kiraz','Mandalina','Limoncuk','Nane','Dalga','Yaban Mersini','Erik','Karamel','Gökkuşağı','Şeker Kral']
  }
};
var LANG = 'ru';
function pickLang(code) {
  code = (code || '').slice(0, 2).toLowerCase();
  if (I18N[code]) return code;
  if (['be', 'kk', 'uk', 'uz', 'ky', 'tg', 'hy', 'az', 'ka'].indexOf(code) >= 0) return 'ru';
  return 'en';
}
function T(key, vars) {
  var s = (I18N[LANG] && I18N[LANG][key]);
  if (s === undefined) s = I18N.en[key];
  if (s === undefined) return key;
  if (vars) for (var k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}
function applyI18n() {
  document.documentElement.lang = LANG;
  document.title = T('title');
  var els = document.querySelectorAll('[data-i]');
  for (var i = 0; i < els.length; i++) els[i].textContent = T(els[i].getAttribute('data-i'));
  var logo = document.querySelector('.logo span'); if (logo) logo.textContent = T('title');
}
