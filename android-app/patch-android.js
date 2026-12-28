// Дописывает в Android-проект id приложения AdMob и цвет фона.
// Свой id возьмите в AdMob: Приложения → Настройки приложения → «Идентификатор приложения».
// Пока стоит ТЕСТОВЫЙ id Google — с ним реклама тестовая и денег не приносит.
const fs = require('fs');
const ADMOB_APP_ID = process.env.ADMOB_APP_ID || 'ca-app-pub-3940256099942544~3347511713';
const man = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(man, 'utf8');
if (!m.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  m = m.replace(/<application([^>]*)>/, '<application$1>\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />');
  fs.writeFileSync(man, m);
}
const str = 'android/app/src/main/res/values/strings.xml';
let s = fs.readFileSync(str, 'utf8');
if (!s.includes('admob_app_id')) s = s.replace('</resources>', '    <string name="admob_app_id">' + ADMOB_APP_ID + '</string>\n</resources>');
else s = s.replace(/<string name="admob_app_id">[^<]*<\/string>/, '<string name="admob_app_id">' + ADMOB_APP_ID + '</string>');
fs.writeFileSync(str, s);
// Иконка и заставка Мармеладии вместо стандартных картинок Capacitor
const path = require('path');
const RES = 'android/app/src/main/res';
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const a = path.join(src, f), b = path.join(dst, f);
    if (fs.statSync(a).isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
copyDir(path.join(__dirname, 'res'), RES);
fs.mkdirSync(RES + '/mipmap-anydpi-v26', { recursive: true });
const adaptive = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@mipmap/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
fs.writeFileSync(RES + '/mipmap-anydpi-v26/ic_launcher.xml', adaptive);
fs.writeFileSync(RES + '/mipmap-anydpi-v26/ic_launcher_round.xml', adaptive);
for (const d of fs.readdirSync(RES)) {
  if (!d.startsWith('drawable')) continue;
  const f = path.join(RES, d, 'splash.png');
  if (fs.existsSync(f)) fs.unlinkSync(f);
}
fs.mkdirSync(RES + '/drawable', { recursive: true });
fs.writeFileSync(RES + '/drawable/splash.xml',
  '<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item><color android:color="#2b1046"/></item>\n    <item android:width="180dp" android:height="180dp" android:gravity="center" android:drawable="@drawable/splash_logo"/>\n</layer-list>\n');
const styles = RES + '/values/styles.xml';
let st = fs.readFileSync(styles, 'utf8');
if (!st.includes('windowSplashScreenBackground')) {
  st = st.replace(/(<style name="AppTheme.NoActionBarLaunch"[^>]*>)/, '$1\n        <item name="windowSplashScreenBackground">#2b1046</item>');
  fs.writeFileSync(styles, st);
}
console.log('AdMob app id:', ADMOB_APP_ID);
