'use strict';
/* تطبيق القرآن الكريم — مجاني، بلا إعلانات، بلا تتبّع. */

const $ = s => document.querySelector(s);
const view = $('#view'), bar = $('#bar'), sheet = $('#sheet'), backdrop = $('#backdrop');

/* ---------- تخزين محلي آمن ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* يعمل دون حفظ */ } }
};
const settings = Object.assign({ size: 28, tr: LANG === 'en', reciter: 'ar.alafasy', theme: 'auto' }, store.get('q.settings', {}));
let marks = store.get('q.marks', []);            // [[سورة, آية], ...]
const saveSettings = () => store.set('q.settings', settings);

const RECITERS = [
  ['ar.alafasy', tx('مشاري العفاسي')],
  ['ar.husary', tx('محمود خليل الحصري')],
  ['ar.minshawi', tx('محمد صديق المنشاوي')],
  ['ar.abdulbasitmurattal', tx('عبد الباسط عبد الصمد (مرتل)')],
  ['ar.mahermuaiqly', tx('ماهر المعيقلي')]
];
const AUDIO_BASE = 'https://cdn.islamic.network/quran/audio/';
const BITRATES = [128, 64, 192];

/* ---------- أدوات ---------- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k];
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
}
const put = (el, ...kids) => el.replaceChildren(...kids.flat().filter(k => k != null && k !== false));
const arDigits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);   // أرقام النص القرآني دائماً عربية
const arNum = n => LANG === 'ar' ? arDigits(n) : String(n);        // أرقام الواجهة حسب اللغة
const BACK = LANG === 'ar' ? '→' : '←', FWD = LANG === 'ar' ? '←' : '→';
const norm = s => s
  .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim();
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}
function applyLook() {
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.style.setProperty('--qsize', settings.size + 'px');
}

/* ---------- البيانات ---------- */
const cache = {};
function load(name) {
  if (!cache[name]) {
    cache[name] = fetch('data/' + name + '.json').then(r => {
      if (!r.ok) throw new Error(name);
      return r.json();
    }).catch(e => { delete cache[name]; throw e; });
  }
  return cache[name];
}
let META, Q, OFFSETS = [], BASMALA = '';
let JUZ = [], QUARTERS = [], SAJDA = new Set();   // مواضع الأجزاء وأرباع الأحزاب والسجدات (برقم الآية التسلسلي)
async function boot() {
  [META, Q] = await Promise.all([load('meta'), load('quran')]);
  let acc = 0;
  META.s.forEach(s => { OFFSETS.push(acc); acc += s[4]; });
  BASMALA = Q[0][0];
  const g = p => OFFSETS[p[0] - 1] + p[1];
  JUZ = META.j.map(g);
  QUARTERS = (META.h || []).map(g);
  SAJDA = new Set((META.sj || []).map(g));
}
const gIdx = (s, a) => OFFSETS[s - 1] + a;
function lastLE(arr, g) {
  let lo = 0, hi = arr.length - 1, r = 0;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= g) { r = m; lo = m + 1; } else hi = m - 1; }
  return r;
}
const juzOf = g => lastLE(JUZ, g) + 1;
const hizbOf = g => (lastLE(QUARTERS, g) >> 2) + 1;
const posLabel = (s, a) => tx('الجزء ') + arNum(juzOf(gIdx(s, a))) + tx(' · الحزب ') + arNum(hizbOf(gIdx(s, a)));
/* عنوان يظهر قبل الآية التي يبدأ عندها جزء أو حزب أو ربع حزب */
function startLabel(g) {
  const ji = JUZ.indexOf(g), qi = QUARTERS.indexOf(g);
  if (ji < 0 && qi < 0) return null;
  const parts = [];
  if (ji >= 0) parts.push(tx('الجزء ') + arNum(ji + 1));
  if (qi >= 0) parts.push(['', tx('ربع '), tx('نصف '), tx('ثلاثة أرباع ')][qi & 3] + tx('الحزب ') + arNum((qi >> 2) + 1));
  return parts.join(' · ');
}
const sNameAr = s => META.s[s - 1][0];
const sName = s => META.s[s - 1][LANG === 'ar' ? 0 : 1];
const sCount = s => META.s[s - 1][4];
/* نص الآية للعرض: البسملة في أول السورة تُعرض كعنوان مستقل دون تغيير النص المخزَّن */
function ayahText(s, a) {
  const t = Q[s - 1][a - 1];
  if (a === 1 && s !== 1 && s !== 9) {
    // المقارنة بالحروف فقط: تشكيل البسملة يختلف قليلاً في أول بعض السور (مثل التين والقدر)
    const w = t.split(' ');
    if (w.length > 4 && norm(w.slice(0, 4).join(' ')) === norm(BASMALA)) return w.slice(4).join(' ');
  }
  return t;
}
const isMarked = (s, a) => marks.some(m => m[0] === s && m[1] === a);

/* ---------- الشريط العلوي ---------- */
function setBar(title, back) {
  put(bar, 
    back ? h('button', { 'aria-label': tx('رجوع'), onclick: () => { location.hash = back; } }, BACK) : null,
    h('h1', null, title),
    h('button', { 'aria-label': tx('مواقيت الصلاة والقبلة'), onclick: () => { location.hash = '#/prayer'; } }, '🕌'),
    h('button', { 'aria-label': tx('الإعدادات'), onclick: openSettings }, '⚙'),
    h('button', { 'aria-label': tx('حول التطبيق والتراخيص'), onclick: () => { location.hash = '#/about'; } }, 'ⓘ')
  );
  document.title = title;
  document.documentElement.style.setProperty('--barh', bar.offsetHeight + 'px');
}

/* ---------- الرئيسية ---------- */
function searchBox(value) {
  const input = h('input', { type: 'search', placeholder: tx('ابحث في القرآن أو الترجمة…'), 'aria-label': tx('بحث'), value: value || '', enterkeyhint: 'search' });
  return h('form', { class: 'search', role: 'search', onsubmit: e => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) location.hash = '#/search/' + encodeURIComponent(q);
  } }, input, h('button', { class: 'btn', type: 'submit' }, tx('بحث')));
}
function renderHome(tab) {
  tab = tab || 'suras';
  setBar(tx('القرآن الكريم'));
  const last = store.get('q.last', null);
  const tabs = [['suras', tx('السور')], ['juz', tx('الأجزاء')], ['marks', tx('العلامات')]];
  const list = h('ul', { class: 'list' });
  if (tab === 'suras') {
    META.s.forEach((s, i) => list.append(h('li', null, h('button', { class: 'row', onclick: () => { location.hash = '#/s/' + (i + 1); } },
      h('span', { class: 'num' }, arNum(i + 1)),
      h('span', { class: 't' }, h('b', null, sName(i + 1)), h('small', null, (LANG === 'en' ? s[2] + ' · ' : '') + (s[3] === 'Meccan' ? tx('مكية') : tx('مدنية')) + ' · ' + arNum(s[4]) + tx(' آية'))),
      LANG === 'en' ? h('span', { class: 'arname', lang: 'ar' }, s[0]) : null))));
  } else if (tab === 'juz') {
    META.j.forEach((j, i) => list.append(h('li', null, h('button', { class: 'row', onclick: () => { location.hash = '#/s/' + j[0] + '/' + j[1]; } },
      h('span', { class: 'num' }, arNum(i + 1)),
      h('span', { class: 't' }, h('b', null, tx('الجزء ') + arNum(i + 1)), h('small', null, tx('يبدأ من ') + sName(j[0]) + tx(' · الآية ') + arNum(j[1])))))));
  } else if (!marks.length) {
    list.append(h('li', null, h('p', { class: 'msg' }, tx('لا توجد علامات بعد. اضغط على أي آية ثم اختر «علامة».'))));
  } else {
    marks.forEach(m => list.append(h('li', null, h('button', { class: 'row', onclick: () => { location.hash = '#/s/' + m[0] + '/' + m[1]; } },
      h('span', { class: 't' }, h('small', null, sName(m[0]) + tx(' · الآية ') + arNum(m[1])), h('span', { class: 'ar' }, ayahText(m[0], m[1])))))));
  }
  put(view, 
    searchBox(),
    last ? h('button', { class: 'resume', onclick: () => { location.hash = '#/s/' + last[0] + '/' + last[1]; } },
      h('small', null, tx('متابعة القراءة')), tx('سورة ') + sName(last[0]) + tx(' · الآية ') + arNum(last[1])) : null,
    h('div', { class: 'tabs', role: 'tablist' }, tabs.map(t =>
      h('button', { role: 'tab', 'aria-selected': String(t[0] === tab), onclick: () => { location.hash = '#/home/' + t[0]; } }, t[1]))),
    list
  );
  window.scrollTo(0, 0);
}

/* ---------- القارئ ---------- */
let current = 0;       // السورة المعروضة
let EN = null;
async function renderReader(s, a) {
  if (!(s >= 1 && s <= 114)) return renderHome();
  current = s;
  setBar(tx('سورة ') + sName(s), '#/home');
  if (settings.tr && !EN) { try { EN = await load('en'); } catch (e) { toast(tx('تعذّر تحميل الترجمة')); } }
  const meta = META.s[s - 1];
  const frag = document.createDocumentFragment();
  frag.append(h('div', { class: 'pos', id: 'pos', 'aria-live': 'off' }, posLabel(s, a >= 1 && a <= meta[4] ? a : 1)));
  frag.append(h('div', { class: 'sura-head' }, h('b', null, tx('سورة ') + sName(s)), LANG === 'en' ? h('span', { class: 'arname', lang: 'ar' }, meta[0]) : null,
    h('small', null, (meta[3] === 'Meccan' ? tx('مكية') : tx('مدنية')) + ' · ' + arNum(meta[4]) + tx(' آية'))));
  if (s !== 1 && s !== 9) frag.append(h('p', { class: 'basmala' }, BASMALA));
  for (let i = 1; i <= meta[4]; i++) {
    const g = gIdx(s, i), sl = startLabel(g), sj = SAJDA.has(g);
    if (sl) frag.append(h('div', { class: 'divider' }, h('span', null, sl)));
    frag.append(h('div', { class: 'ayah' + (isMarked(s, i) ? ' mark' : '') + (sj ? ' sajda' : ''), id: 'a' + i, 'data-a': i, tabindex: '0', role: 'button' },
      h('p', { class: 'q' }, ayahText(s, i) + ' ', h('span', { class: 'n' }, '﴿' + arDigits(i) + '﴾'), sj ? h('span', { class: 'sj' }, tx('سجدة')) : null),
      settings.tr && EN ? h('p', { class: 'tr', lang: 'en' }, EN[s - 1][i - 1]) : null));
  }
  frag.append(h('div', { class: 'pager' },
    s > 1 ? h('button', { class: 'btn ghost', onclick: () => { location.hash = '#/s/' + (s - 1); } }, BACK + ' ' + sName(s - 1)) : null,
    s < 114 ? h('button', { class: 'btn ghost', onclick: () => { location.hash = '#/s/' + (s + 1); } }, sName(s + 1) + ' ' + FWD) : null));
  put(view, frag);
  markPlaying();
  const target = a && document.getElementById('a' + a);
  if (target) {
    target.classList.add('target');
    const jump = () => { if (document.contains(target)) target.scrollIntoView({ block: 'start', behavior: 'instant' }); };
    jump();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(jump); // الخط قد يغيّر الارتفاعات بعد تحميله
    setTimeout(() => target.classList.remove('target'), 2500);
  } else window.scrollTo(0, 0);
  store.set('q.last', [s, target ? a : 1]);
}
view.addEventListener('click', e => {
  const el = e.target.closest('.ayah');
  if (el && current) openAyah(current, +el.dataset.a);
});
view.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('ayah')) { e.preventDefault(); openAyah(current, +e.target.dataset.a); }
});
let scrollTimer, posTick = false;
function topAyah() {
  const y = (bar.offsetHeight || 60) + 70;
  const el = document.elementFromPoint(window.innerWidth / 2, y);
  return el && el.closest('.ayah');
}
window.addEventListener('scroll', () => {
  if (!current || !location.hash.startsWith('#/s/')) return;
  if (!posTick) {                       // تحديث شريط الجزء والحزب أثناء التمرير
    posTick = true;
    requestAnimationFrame(() => {
      posTick = false;
      const ay = topAyah(), p = document.getElementById('pos');
      if (ay && p && current) p.textContent = posLabel(current, +ay.dataset.a);
    });
  }
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const ay = topAyah();
    if (ay) store.set('q.last', [current, +ay.dataset.a]);
  }, 400);
}, { passive: true });

/* ---------- النوافذ السفلية ---------- */
let lastFocus = null;
function openSheet(...kids) {
  lastFocus = document.activeElement;
  put(sheet, ...kids);
  sheet.hidden = false; backdrop.hidden = false; sheet.scrollTop = 0;
  const f = sheet.querySelector('button,select'); if (f) f.focus();
}
function closeSheet() {
  sheet.hidden = true; backdrop.hidden = true;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
backdrop.addEventListener('click', closeSheet);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

function openAyah(s, a) {
  const ref = tx('سورة ') + sName(s) + tx(' · الآية ') + arNum(a);
  const text = ayahText(s, a);
  const extra = h('div');
  const marked = isMarked(s, a);
  async function show(kind) {
    put(extra, h('p', { class: 'src' }, tx('جارٍ التحميل…')));
    try {
      if (kind === 'tafsir') {
        const T = await load('tafsir');
        put(extra, h('p', { class: 'tafsir' }, T[s - 1][a - 1]), h('p', { class: 'src' }, tx('تفسير الجلالين')));
      } else {
        EN = EN || await load('en');
        put(extra, h('p', { class: 'tr', lang: 'en' }, EN[s - 1][a - 1]), h('p', { class: 'src' }, 'Translation: Talal Itani — ClearQuran.com (CC BY-NC-ND)'));
      }
    } catch (e) { put(extra, h('p', { class: 'src' }, tx('تعذّر التحميل. تحقق من الاتصال ثم حاول مجدداً.'))); }
  }
  openSheet(
    h('h2', null, ref),
    h('p', { class: 'src' }, posLabel(s, a) + (SAJDA.has(gIdx(s, a)) ? tx(' · ۩ موضع سجدة تلاوة') : '')),
    h('p', { class: 'q' }, text),
    extra,
    h('div', { class: 'acts' },
      h('button', { onclick: () => { closeSheet(); play(s, a); } }, tx('▶ استماع')),
      h('button', { onclick: () => show('tafsir') }, tx('التفسير')),
      h('button', { onclick: () => show('en') }, tx('الترجمة')),
      h('button', { onclick: () => { toggleMark(s, a); closeSheet(); } }, marked ? tx('إزالة العلامة') : tx('🔖 علامة')),
      h('button', { onclick: () => copy(text + ' ﴿' + sNameAr(s) + ': ' + arDigits(a) + '﴾') }, tx('نسخ')),
      h('button', { onclick: closeSheet }, tx('إغلاق')))
  );
}
function toggleMark(s, a) {
  if (isMarked(s, a)) marks = marks.filter(m => !(m[0] === s && m[1] === a));
  else { marks.push([s, a]); marks.sort((x, y) => x[0] - y[0] || x[1] - y[1]); }
  store.set('q.marks', marks);
  const el = current === s && document.getElementById('a' + a);
  if (el) el.classList.toggle('mark', isMarked(s, a));
  toast(isMarked(s, a) ? tx('أُضيفت العلامة') : tx('أُزيلت العلامة'));
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(tx('تم النسخ')); }
  catch (e) { toast(tx('تعذّر النسخ على هذا المتصفح')); }
}
function openSettings() {
  const sizeLabel = h('span', null, arNum(settings.size));
  const setSize = d => {
    settings.size = Math.min(48, Math.max(20, settings.size + d));
    sizeLabel.textContent = arNum(settings.size); saveSettings(); applyLook();
  };
  const sel = (opts, val, on) => {
    const s = h('select', { onchange: e => on(e.target.value) }, opts.map(o => h('option', { value: o[0], selected: o[0] === val }, o[1])));
    return s;
  };
  openSheet(
    h('h2', null, tx('الإعدادات')),
    h('div', { class: 'field' }, h('span', null, tx('اللغة')),
      sel([['ar', 'العربية'], ['en', 'English']], LANG, v => { settings.lang = v; if (v === 'en') settings.tr = true; saveSettings(); location.reload(); })),
    h('div', { class: 'field' }, h('span', null, tx('حجم الخط')),
      h('div', { class: 'step' }, h('button', { 'aria-label': tx('تصغير'), onclick: () => setSize(-2) }, '−'), sizeLabel, h('button', { 'aria-label': tx('تكبير'), onclick: () => setSize(2) }, '+'))),
    h('div', { class: 'field' }, h('span', null, tx('إظهار الترجمة الإنجليزية')),
      sel([['0', tx('لا')], ['1', tx('نعم')]], settings.tr ? '1' : '0', v => { settings.tr = v === '1'; saveSettings(); route(); })),
    h('div', { class: 'field' }, h('span', null, tx('القارئ')),
      sel(RECITERS, settings.reciter, v => { settings.reciter = v; saveSettings(); })),
    h('div', { class: 'field' }, h('span', null, tx('المظهر')),
      sel([['auto', tx('حسب الجهاز')], ['light', tx('فاتح')], ['dark', tx('داكن')]], settings.theme, v => { settings.theme = v; saveSettings(); applyLook(); })),
    h('p', null, h('button', { class: 'btn', onclick: closeSheet }, tx('تم')))
  );
}

/* ---------- التلاوة ---------- */
const audio = new Audio();
audio.preload = 'auto';
const P = { s: 0, a: 0, br: 0 };
function audioUrl() {
  return AUDIO_BASE + BITRATES[P.br] + '/' + settings.reciter + '/' + (OFFSETS[P.s - 1] + P.a) + '.mp3';
}
function play(s, a) {
  P.s = s; P.a = a; P.br = 0;
  $('#player').hidden = false;
  $('#pLabel').textContent = sName(s) + ' · ' + arNum(a);
  audio.src = audioUrl();
  audio.play().catch(() => {});
  markPlaying(true);
}
function markPlaying(scroll) {
  document.querySelectorAll('.ayah.playing').forEach(e => e.classList.remove('playing'));
  if (!P.s || P.s !== current || $('#player').hidden) return;
  const el = document.getElementById('a' + P.a);
  if (el) { el.classList.add('playing'); if (scroll) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
function step(d) {
  const a = P.a + d;
  if (a < 1 || a > sCount(P.s)) { if (d > 0) stop(); return; }
  play(P.s, a);
}
function stop() {
  audio.pause(); audio.removeAttribute('src');
  $('#player').hidden = true; markPlaying();
}
audio.addEventListener('ended', () => step(1));
audio.addEventListener('error', () => {
  if (!P.s || !audio.getAttribute('src')) return;
  if (P.br < BITRATES.length - 1) { P.br++; audio.src = audioUrl(); audio.play().catch(() => {}); }
  else { toast(navigator.onLine ? tx('تعذّر تشغيل التلاوة لهذا القارئ') : tx('التلاوة تحتاج اتصالاً بالإنترنت')); stop(); }
});
audio.addEventListener('play', () => { $('#pToggle').textContent = '⏸'; });
audio.addEventListener('pause', () => { $('#pToggle').textContent = '▶'; });
$('#pToggle').addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
$('#pPrev').addEventListener('click', () => step(-1));
$('#pNext').addEventListener('click', () => step(1));
$('#pClose').addEventListener('click', stop);

/* ---------- البحث ---------- */
let INDEX = null;
async function renderSearch(q) {
  setBar(tx('بحث'), '#/home');
  const out = h('div', null, h('p', { class: 'msg' }, tx('جارٍ البحث…')));
  put(view, searchBox(q), out);
  window.scrollTo(0, 0);
  const latin = /[a-z]/i.test(q);
  const hits = [];
  try {
    if (latin) {
      EN = EN || await load('en');
      const needle = q.toLowerCase();
      EN.forEach((sura, si) => sura.forEach((t, ai) => { if (t.toLowerCase().includes(needle)) hits.push([si + 1, ai + 1]); }));
    } else {
      const needle = norm(q);
      if (!needle) { put(out, h('p', { class: 'msg' }, tx('اكتب كلمة للبحث.'))); return; }
      INDEX = INDEX || Q.map(sura => sura.map(norm));
      INDEX.forEach((sura, si) => sura.forEach((t, ai) => { if (t.includes(needle)) hits.push([si + 1, ai + 1]); }));
    }
  } catch (e) { put(out, h('p', { class: 'msg' }, tx('تعذّر تحميل بيانات البحث.'))); return; }
  if (!hits.length) { put(out, h('p', { class: 'msg' }, tx('لا توجد نتائج لـ «') + q + tx('». جرّب كلمة أقصر أو دون تشكيل.'))); return; }
  const MAX = 300;
  const list = h('ul', { class: 'list' }, hits.slice(0, MAX).map(m =>
    h('li', null, h('button', { class: 'row', onclick: () => { location.hash = '#/s/' + m[0] + '/' + m[1]; } },
      h('span', { class: 't' }, h('small', null, sName(m[0]) + tx(' · الآية ') + arNum(m[1])),
        h('span', { class: 'ar' }, ayahText(m[0], m[1])),
        latin ? h('span', { class: 'en', lang: 'en' }, EN[m[0] - 1][m[1] - 1]) : null)))));
  put(out, h('p', { class: 'msg' }, arNum(hits.length) + tx(' نتيجة') + (hits.length > MAX ? tx(' (تُعرض أول ') + arNum(MAX) + ')' : '')), list);
}

/* ---------- حول التطبيق ---------- */
function renderAbout() {
  setBar(tx('حول التطبيق'), '#/home');
  const link = (u, t) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t || u);
  put(view, h('div', { class: 'about' },
    h('p', null, tx('تطبيق مجاني لوجه الله تعالى: بلا إعلانات، بلا حسابات، ولا يجمع أي بيانات. العلامات والإعدادات تُحفظ على جهازك فقط.')),
    h('h2', null, tx('نص القرآن الكريم')),
    h('p', null, tx('النص من مشروع تنزيل (Tanzil Project) — النص الإملائي، برخصة Creative Commons Attribution 3.0. يُنشر النص كما هو دون أي تغيير. المصدر: '), link('https://tanzil.net', 'tanzil.net')),
    h('h2', null, tx('التفسير')),
    h('p', null, tx('تفسير الجلالين لجلال الدين المحلي وجلال الدين السيوطي (من التراث، في الملك العام). النسخة الرقمية من '), link('https://tanzil.net/trans/', 'tanzil.net'), tx('، للاستخدام غير التجاري.')),
    h('h2', null, tx('الترجمة الإنجليزية')),
    h('p', null, 'Quran in English — Talal Itani, ', link('https://www.clearquran.com', 'ClearQuran.com'), tx('. رخصة Creative Commons Attribution-NonCommercial-NoDerivs. تُعرض دون تعديل.')),
    h('h2', null, tx('التلاوات')),
    h('p', null, tx('تُبث التلاوات مباشرة عبر شبكة Islamic Network ('), link('https://alquran.cloud', 'alquran.cloud'), tx(') ولا تُخزَّن داخل التطبيق. حقوق التسجيلات لأصحابها من القرّاء والجهات المنتجة.')),
    h('h2', null, tx('مواقيت الصلاة والقبلة')),
    h('p', null, tx('تُحسب المواقيت واتجاه القبلة فلكياً على جهازك. إن سمحت باستخدام موقعك فهو يبقى على الجهاز ولا يُرسل إلى أي خادم. قائمة المدن من حزمة city-timezones (رخصة MIT، بيانات Natural Earth).')),
    h('h2', null, tx('الخط والبيانات')),
    h('ul', null,
      h('li', null, tx('خط Amiri — رخصة SIL Open Font License 1.1.')),
      h('li', null, tx('ملفات البيانات جُمعت عبر '), link('https://github.com/fawazahmed0/quran-api', 'fawazahmed0/quran-api'), tx(' (Unlicense) وأسماء السور عبر حزمة quran على npm.'))),
    h('h2', null, tx('ملاحظة')),
    h('p', null, tx('إن وجدت خطأً في النص فالرجاء إبلاغ الناشر لتصحيحه فوراً.')),
    h('p', null, link('privacy.html', tx('سياسة الخصوصية')))
  ));
  window.scrollTo(0, 0);
}

/* ---------- التوجيه ---------- */
function route() {
  if (!sheet.hidden) { sheet.hidden = true; backdrop.hidden = true; }
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] !== 's') current = 0;
  if (typeof prayerCleanup === 'function') prayerCleanup();
  if (p[0] === 'prayer' && typeof renderPrayer === 'function') return renderPrayer();
  if (p[0] === 's') return renderReader(+p[1], +p[2] || 0);
  if (p[0] === 'search') { let q = p.slice(1).join('/'); try { q = decodeURIComponent(q); } catch (e) {} return renderSearch(q); }
  if (p[0] === 'about') return renderAbout();
  return renderHome(p[1]);
}
window.addEventListener('hashchange', route);

applyLook();
[['#pPrev', tx('الآية السابقة')], ['#pNext', tx('الآية التالية')], ['#pToggle', tx('تشغيل أو إيقاف')], ['#pClose', tx('إغلاق المشغل')]].forEach(x => $(x[0]).setAttribute('aria-label', x[1]));
put(view, h('p', { class: 'msg' }, tx('جارٍ التحميل…')));
boot().then(route).catch(() => {
  put(view, h('p', { class: 'msg' }, tx('تعذّر تحميل بيانات المصحف. تحقق من الاتصال ثم أعد فتح التطبيق.')));
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
