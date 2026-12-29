'use strict';
/* مواقيت الصلاة واتجاه القبلة.
   كل الحسابات تتم على الجهاز نفسه: لا يُرسل الموقع إلى أي خادم. */

const KAABA = [21.4225, 39.8262];
/* [الاسم، زاوية الفجر، زاوية العشاء أو عدد الدقائق بعد المغرب (نصاً)] */
const METHODS = {
  mwl: ['رابطة العالم الإسلامي', 18, 17],
  makkah: ['أم القرى (مكة المكرمة)', 18.5, '90'],
  egypt: ['الهيئة المصرية العامة للمساحة', 19.5, 17.5],
  karachi: ['جامعة العلوم الإسلامية بكراتشي', 18, 18],
  isna: ['أمريكا الشمالية (ISNA)', 15, 15],
  dubai: ['دبي', 18.2, 18.2],
  kuwait: ['الكويت', 18, 17.5],
  qatar: ['قطر', 18, '90']
};
const COUNTRY_METHOD = { SA: 'makkah', AE: 'dubai', KW: 'kuwait', QA: 'qatar', EG: 'egypt', PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi', US: 'isna', CA: 'isna' };
const FIRST = ['SA', 'AE', 'EG', 'SY', 'IQ', 'JO', 'PS', 'LB', 'KW', 'QA', 'BH', 'OM', 'YE', 'SD', 'LY', 'TN', 'DZ', 'MA'];   // ترتيب القائمة الافتراضية للمدن
const PRAYERS = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

/* ---------- الحساب الفلكي ---------- */
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const fix = (a, n) => ((a % n) + n) % n;
function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}
function sunPos(jd) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))), 360) / 15;
  const decl = deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L))));
  const eqt = fix(q / 15 - RA + 12, 24) - 12;
  return { decl, eqt };
}
/* الأوقات كساعات بالتوقيت العالمي منسوبة إلى منتصف ليل التاريخ المعطى (قد تكون سالبة أو أكبر من 24) */
function prayerHours(lat, lng, y, m, d, method, asrFactor) {
  const jd0 = julian(y, m, d), M = METHODS[method] || METHODS.mwl;
  const noonAt = t => 12 - sunPos(jd0 + t / 24).eqt - lng / 15;
  const refine = f => { let t = 12 - lng / 15; for (let i = 0; i < 3; i++) t = f(t); return t; };
  const hourAngle = (angle, t) => {
    const dec = sunPos(jd0 + t / 24).decl;
    const x = (-Math.sin(rad(angle)) - Math.sin(rad(lat)) * Math.sin(rad(dec))) / (Math.cos(rad(lat)) * Math.cos(rad(dec)));
    return Math.abs(x) > 1 ? NaN : deg(Math.acos(x)) / 15;
  };
  const before = angle => refine(t => noonAt(t) - hourAngle(angle, t));
  const after = angle => refine(t => noonAt(t) + hourAngle(angle, t));
  const asr = refine(t => {
    const dec = sunPos(jd0 + t / 24).decl;
    const alt = deg(Math.atan(1 / (asrFactor + Math.tan(rad(Math.abs(lat - dec))))));
    return noonAt(t) + hourAngle(-alt, t);
  });
  const maghrib = after(0.833);
  return {
    fajr: before(M[1]), sunrise: before(0.833), dhuhr: refine(noonAt), asr, maghrib,
    isha: typeof M[2] === 'string' ? maghrib + (+M[2]) / 60 : after(M[2])
  };
}
function ymdIn(tz, t) {
  const o = { year: 'numeric', month: '2-digit', day: '2-digit' };
  if (tz) o.timeZone = tz;
  const p = {};
  new Intl.DateTimeFormat('en-CA', o).formatToParts(t).forEach(x => { p[x.type] = +x.value; });
  return [p.year, p.month, p.day];
}
/* مواقيت يوم محدد (سنة، شهر، يوم) في المنطقة الزمنية للمكان، كتواريخ حقيقية */
function prayerDates(place, ymd, method, asrFactor) {
  const hrs = prayerHours(place.lat, place.lng, ymd[0], ymd[1], ymd[2], method, asrFactor);
  let base = Date.UTC(ymd[0], ymd[1] - 1, ymd[2]);
  const local = ymdIn(place.tz, new Date(base + hrs.dhuhr * 3600000));   // تصحيح قرب خط التاريخ
  const diff = Math.round((Date.UTC(local[0], local[1] - 1, local[2]) - base) / 86400000);
  if (diff) base -= diff * 86400000;
  const out = {};
  for (const k in hrs) out[k] = isNaN(hrs[k]) ? null : new Date(base + Math.round(hrs[k] * 60) * 60000);
  return out;
}
function qiblaBearing(lat, lng) {
  const p1 = rad(lat), p2 = rad(KAABA[0]), dl = rad(KAABA[1] - lng);
  return fix(deg(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl))), 360);
}
function kmBetween(a1, o1, a2, o2) {
  const x = Math.sin(rad(a2 - a1) / 2) ** 2 + Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(rad(o2 - o1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

/* ---------- الإعدادات والمكان ---------- */
const prSet = Object.assign({ method: 'auto', asr: 1 }, store.get('q.prayer', {}));
const savePr = () => store.set('q.prayer', prSet);
const methodFor = place => prSet.method !== 'auto' && METHODS[prSet.method] ? prSet.method : (COUNTRY_METHOD[place.cc] || 'mwl');
const cityName = c => c[1] || c[0];
let prTimer = null, prOpen = false;

function nearestCity(C, lat, lng) {
  let best = null, bd = 1e9;
  for (const c of C.c) {
    if (Math.abs(c[3] - lat) > 3) continue;
    const d = kmBetween(lat, lng, c[3], c[4]);
    if (d < bd) { bd = d; best = c; }
  }
  return best && { c: best, km: bd };
}
function locate(silent) {
  if (!navigator.geolocation) { if (!silent) toast('تحديد الموقع غير مدعوم على هذا الجهاز'); return; }
  if (!silent) toast('جارٍ تحديد الموقع…');
  navigator.geolocation.getCurrentPosition(async pos => {
    const lat = +pos.coords.latitude.toFixed(4), lng = +pos.coords.longitude.toFixed(4);
    const old = store.get('q.place', null);
    if (silent && old && kmBetween(lat, lng, old.lat, old.lng) < 5) return;
    let near = null;
    try { near = nearestCity(await load('cities'), lat, lng); } catch (e) { /* يعمل دون اسم المدينة */ }
    store.set('q.place', { n: near && near.km < 100 ? cityName(near.c) : 'موقعي الحالي', lat, lng, tz: null, cc: near ? near.c[2] : '', gps: true });
    if (prOpen) renderPrayer();
  }, err => {
    if (silent) return;
    toast(err && err.code === 1 ? 'لم يُسمح بالوصول إلى الموقع. اختر المدينة يدوياً.' : 'تعذّر تحديد الموقع. اختر المدينة يدوياً.');
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
}
async function pickCity() {
  let C;
  try { C = await load('cities'); } catch (e) { toast('تعذّر تحميل قائمة المدن'); return; }
  const list = h('ul', { class: 'list' });
  const input = h('input', { type: 'search', placeholder: 'اكتب اسم المدينة بالعربية أو الإنجليزية', 'aria-label': 'بحث عن مدينة' });
  let regions = null;
  try { regions = new Intl.DisplayNames(['ar'], { type: 'region' }); } catch (e) { /* اختياري */ }
  const country = c => { if (c[1]) return ''; try { return regions ? regions.of(c[2]) : c[2]; } catch (e) { return c[2]; } };
  function fill() {
    const q = input.value.trim();
    let res;
    if (!q) { const n = {}; res = C.c.filter(c => c[1] && FIRST.includes(c[2]) && (n[c[2]] = (n[c[2]] || 0) + 1) <= 3).sort((x, y) => FIRST.indexOf(x[2]) - FIRST.indexOf(y[2])); }
    else if (/[a-z]/i.test(q)) { const n = q.toLowerCase(); res = C.c.filter(c => c[0].toLowerCase().includes(n)); }
    else { const n = norm(q); res = C.c.filter(c => c[1] && norm(c[1]).includes(n)); }
    res = res.slice(0, 60);
    put(list, res.length ? res.map(c => h('li', null, h('button', { class: 'row', onclick: () => {
      store.set('q.place', { n: cityName(c), lat: c[3], lng: c[4], tz: C.z[c[5]], cc: c[2], gps: false });
      closeSheet(); renderPrayer();
    } }, h('span', { class: 't' }, h('b', null, cityName(c)), h('small', null, [c[1] ? c[0] : '', country(c)].filter(Boolean).join(' · ')))))) :
      h('li', null, h('p', { class: 'msg' }, 'لا توجد مدينة بهذا الاسم. جرّب الاسم بالإنجليزية أو أقرب مدينة كبيرة.')));
  }
  input.addEventListener('input', fill);
  openSheet(h('h2', null, 'اختيار المدينة'), h('div', { class: 'search' }, input), list, h('p', null, h('button', { class: 'btn ghost', onclick: closeSheet }, 'إغلاق')));
  fill();
  input.focus();
}

/* ---------- البوصلة ---------- */
let oriOn = false, gotHeading = false, qBearing = 0;
function compassSvg(bearing) {
  let ticks = '';
  for (let i = 0; i < 360; i += 30) ticks += '<line x1="0" y1="-100" x2="0" y2="' + (i % 90 ? -93 : -88) + '" transform="rotate(' + i + ')"/>';
  return '<svg viewBox="-112 -112 224 224" class="compass" role="img" aria-label="بوصلة القبلة">' +
    '<g id="dial"><circle r="100" class="ring"/><g class="ticks">' + ticks + '</g>' +
    '<text y="-66" class="nl">ش</text><text x="74" y="6">ق</text><text y="80">ج</text><text x="-74" y="6">غ</text>' +
    '<g transform="rotate(' + bearing.toFixed(1) + ')"><line x1="0" y1="0" x2="0" y2="-80" class="qline"/><rect x="-9" y="-101" width="18" height="18" rx="2" class="kaaba"/><rect x="-9" y="-96" width="18" height="3" class="kband"/></g>' +
    '<circle r="5" class="hub"/></g><path d="M0,-111 l7,11 h-14 z" class="ptr"/></svg>';
}
function turnText(hd) {
  const diff = fix(qBearing - hd + 180, 360) - 180;
  if (Math.abs(diff) < 4) return ['أنت الآن باتجاه القبلة ✓', true];
  return [(diff > 0 ? 'استدر يميناً ' : 'استدر يساراً ') + arNum(Math.round(Math.abs(diff))) + '°', false];
}
function onOri(e) {
  let hd = null;
  if (typeof e.webkitCompassHeading === 'number') hd = e.webkitCompassHeading;
  else if (e.absolute === true && e.alpha != null) hd = 360 - e.alpha;
  if (hd == null || isNaN(hd)) return;
  hd = fix(hd + ((screen.orientation && screen.orientation.angle) || 0), 360);
  gotHeading = true;
  const dial = document.getElementById('dial'), st = document.getElementById('qstatus');
  if (dial) dial.setAttribute('transform', 'rotate(' + (-hd).toFixed(1) + ')');
  if (st) { const t = turnText(hd); st.textContent = t[0]; st.classList.toggle('ok', t[1]); }
}
function stopCompass() {
  window.removeEventListener('deviceorientationabsolute', onOri);
  window.removeEventListener('deviceorientation', onOri);
  oriOn = false;
}
async function startCompass() {
  const st = document.getElementById('qstatus');
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      if (await DeviceOrientationEvent.requestPermission() !== 'granted') { toast('لم يُسمح باستخدام مستشعر الاتجاه'); return; }
    }
  } catch (e) { /* نتابع ونجرّب */ }
  if (!('ondeviceorientationabsolute' in window) && !('ondeviceorientation' in window)) {
    if (st) st.textContent = 'هذا الجهاز لا يوفّر بوصلة. استخدم الزاوية المذكورة مع بوصلة أخرى.';
    return;
  }
  stopCompass();
  window.addEventListener('deviceorientationabsolute', onOri);
  window.addEventListener('deviceorientation', onOri);
  oriOn = true; gotHeading = false;
  if (st) st.textContent = 'ضع الهاتف أفقياً وحرّكه على شكل ∞ لمعايرة البوصلة…';
  setTimeout(() => {
    const s = document.getElementById('qstatus');
    if (oriOn && !gotHeading && s) s.textContent = 'لم تصل قراءة من البوصلة على هذا الجهاز. استخدم الزاوية المذكورة مع بوصلة أخرى.';
  }, 4000);
}

/* ---------- الصفحة ---------- */
function prayerCleanup() { clearInterval(prTimer); prTimer = null; stopCompass(); prOpen = false; }
function fmtTime(d, tz) {
  if (!d) return '—';
  const o = { hour: 'numeric', minute: '2-digit' };
  if (tz) o.timeZone = tz;
  try { return d.toLocaleTimeString('ar-u-nu-arab', o); } catch (e) { return d.toISOString().slice(11, 16); }
}
function fmtDate(t, tz) {
  const o = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  if (tz) o.timeZone = tz;
  let g = '', hj = '';
  try { g = t.toLocaleDateString('ar-u-nu-arab-ca-gregory', o); } catch (e) { /* اختياري */ }
  try { hj = t.toLocaleDateString('ar-SA-u-nu-arab-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: o.timeZone }); } catch (e) { /* اختياري */ }
  return [g, hj].filter(Boolean).join(' · ');
}
function renderPrayer() {
  prayerCleanup();
  prOpen = true;
  setBar('الصلاة والقبلة', '#/home');
  const place = store.get('q.place', null);
  const placeBtns = h('div', { class: 'pager' },
    h('button', { class: 'btn', onclick: () => locate(false) }, '📍 موقعي الحالي'),
    h('button', { class: 'btn ghost', onclick: pickCity }, place ? 'تغيير المدينة' : 'اختيار مدينة'));
  if (!place) {
    put(view, h('div', { class: 'card' },
      h('p', null, 'لعرض مواقيت الصلاة واتجاه القبلة، حدّد مكانك أو اختر مدينتك.'),
      placeBtns,
      h('p', { class: 'src' }, 'يُستخدم موقعك على جهازك فقط لحساب المواقيت، ولا يُرسل إلى أي خادم.')));
    window.scrollTo(0, 0);
    return;
  }
  const method = methodFor(place), now = new Date(), today = ymdIn(place.tz, now);
  const T = prayerDates(place, today, method, prSet.asr);
  let nextKey = null, nextAt = null;
  for (const p of PRAYERS) if (p[0] !== 'sunrise' && T[p[0]] && T[p[0]] > now) { nextKey = p[0]; nextAt = T[p[0]]; break; }
  if (!nextKey) {                                   // بعد العشاء: الفجر التالي
    const tm = ymdIn(place.tz, new Date(now.getTime() + 86400000));
    const T2 = prayerDates(place, tm, method, prSet.asr);
    if (T2.fajr) { nextKey = 'fajr2'; nextAt = T2.fajr; }
  }
  const count = h('p', { class: 'count' });
  function tick() {
    if (!nextAt) { count.textContent = ''; return; }
    const mins = Math.max(0, Math.round((nextAt - Date.now()) / 60000));
    if (mins === 0 && Date.now() > nextAt.getTime() + 30000) { renderPrayer(); return; }
    const name = nextKey === 'fajr2' ? 'الفجر' : PRAYERS.find(p => p[0] === nextKey)[1];
    count.textContent = 'باقٍ على ' + name + ': ' + (mins >= 60 ? arNum(Math.floor(mins / 60)) + ' س ' : '') + arNum(mins % 60) + ' د';
  }
  tick();
  prTimer = setInterval(tick, 30000);
  const sel = (opts, val, on) => h('select', { onchange: e => on(e.target.value) }, opts.map(o => h('option', { value: o[0], selected: String(o[0]) === String(val) }, o[1])));
  qBearing = qiblaBearing(place.lat, place.lng);
  const km = kmBetween(place.lat, place.lng, KAABA[0], KAABA[1]);
  const comp = h('div', { class: 'compass-wrap' });
  comp.innerHTML = compassSvg(qBearing);
  const missing = PRAYERS.some(p => !T[p[0]]);
  put(view,
    h('div', { class: 'card' },
      h('div', { class: 'place' }, h('b', null, place.n), h('small', null, place.gps ? 'حسب موقعك الحالي' : 'مدينة مختارة')),
      h('p', { class: 'src' }, fmtDate(now, place.tz)),
      placeBtns),
    h('div', { class: 'card' },
      h('ul', { class: 'times' }, PRAYERS.map(p => h('li', { class: p[0] === nextKey ? 'next' : (p[0] === 'sunrise' ? 'minor' : '') },
        h('span', null, p[1]), h('b', null, fmtTime(T[p[0]], place.tz))))),
      count,
      missing ? h('p', { class: 'src' }, 'بعض المواقيت لا يمكن حسابها في هذا الموقع وهذا التاريخ (خطوط العرض العليا).') : null,
      h('div', { class: 'field' }, h('span', null, 'طريقة الحساب'),
        sel([['auto', 'تلقائي: ' + METHODS[methodFor(Object.assign({}, place))][0]]].concat(Object.keys(METHODS).map(k => [k, METHODS[k][0]])), prSet.method,
          v => { prSet.method = v; savePr(); renderPrayer(); })),
      h('div', { class: 'field' }, h('span', null, 'وقت العصر'),
        sel([[1, 'الجمهور (شافعي، مالكي، حنبلي)'], [2, 'حنفي']], prSet.asr, v => { prSet.asr = +v; savePr(); renderPrayer(); })),
      h('p', { class: 'src' }, 'المواقيت محسوبة فلكياً وقد تختلف دقائق عن تقويم بلدك الرسمي. اختر طريقة الحساب المعتمدة في بلدك.')),
    h('div', { class: 'card' },
      h('h2', { class: 'ttl' }, 'اتجاه القبلة'),
      h('p', null, 'القبلة عند ' + arNum(Math.round(qBearing)) + '° من الشمال باتجاه عقارب الساعة · المسافة إلى مكة ' + arNum(Math.round(km)) + ' كم'),
      comp,
      h('p', { class: 'count', id: 'qstatus' }, 'الشمال في أعلى الرسم. شغّل البوصلة ليدور الرسم مع هاتفك.'),
      h('div', { class: 'pager' }, h('button', { class: 'btn', onclick: startCompass }, 'تشغيل البوصلة')),
      h('p', { class: 'src' }, 'أبعد الهاتف عن المعادن والمغناطيس. البوصلة تقيس الشمال المغناطيسي، فقد تنحرف درجات قليلة عن الاتجاه الدقيق.')));
  window.scrollTo(0, 0);
  if (place.gps && navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'geolocation' }).then(r => { if (r.state === 'granted' && prOpen) locate(true); }).catch(() => {});
  }
}
