'use strict';
/* لغة الواجهة: العربية هي الأصل، والإنجليزية ترجمة لكل نص يظهر للمستخدم.
   Interface language: Arabic is the source; EN maps each Arabic string to English. */
const LANG = (() => {
  let saved = null;
  try { saved = (JSON.parse(localStorage.getItem('q.settings') || '{}') || {}).lang; } catch (e) { /* no storage */ }
  if (saved === 'ar' || saved === 'en') return saved;
  return /^ar\b/i.test(navigator.language || '') ? 'ar' : 'en';
})();
document.documentElement.lang = LANG;
document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';

const UI_EN = {
  // reciters
  'مشاري العفاسي': 'Mishary Alafasy', 'محمود خليل الحصري': 'Mahmoud Khalil Al-Husary', 'محمد صديق المنشاوي': 'Mohamed Siddiq Al-Minshawi',
  'عبد الباسط عبد الصمد (مرتل)': 'Abdul Basit Abdus-Samad (Murattal)', 'ماهر المعيقلي': 'Maher Al-Muaiqly',
  // structure
  'الجزء ': 'Juz ', ' · الحزب ': ' · Hizb ', 'الحزب ': 'Hizb ', 'ربع ': '¼ ', 'نصف ': '½ ', 'ثلاثة أرباع ': '¾ ',
  'سورة ': 'Surah ', 'مكية': 'Meccan', 'مدنية': 'Medinan', ' آية': ' ayahs', ' · الآية ': ' · Ayah ', 'يبدأ من ': 'Starts at ',
  'سجدة': 'Sajdah', ' · ۩ موضع سجدة تلاوة': ' · ۩ Sajdah (prostration) ayah',
  // bar and home
  'رجوع': 'Back', 'مواقيت الصلاة والقبلة': 'Prayer times and Qibla', 'الإعدادات': 'Settings', 'حول التطبيق والتراخيص': 'About and licences',
  'ابحث في القرآن أو الترجمة…': 'Search the Quran or the translation…', 'بحث': 'Search', 'القرآن الكريم': 'The Holy Quran',
  'السور': 'Surahs', 'الأجزاء': 'Juz', 'العلامات': 'Bookmarks',
  'لا توجد علامات بعد. اضغط على أي آية ثم اختر «علامة».': 'No bookmarks yet. Tap any ayah, then choose “Bookmark”.',
  'متابعة القراءة': 'Continue reading', 'جارٍ التحميل…': 'Loading…',
  // reader and ayah sheet
  'تعذّر تحميل الترجمة': 'Could not load the translation', 'تفسير الجلالين': 'Tafsir al-Jalalayn (Arabic)',
  'تعذّر التحميل. تحقق من الاتصال ثم حاول مجدداً.': 'Could not load. Check your connection and try again.',
  '▶ استماع': '▶ Listen', 'التفسير': 'Tafsir', 'الترجمة': 'Translation', 'إزالة العلامة': 'Remove bookmark', '🔖 علامة': '🔖 Bookmark',
  'نسخ': 'Copy', 'إغلاق': 'Close', 'أُضيفت العلامة': 'Bookmark added', 'أُزيلت العلامة': 'Bookmark removed',
  'تم النسخ': 'Copied', 'تعذّر النسخ على هذا المتصفح': 'Copying is not available in this browser',
  'الآية السابقة': 'Previous ayah', 'الآية التالية': 'Next ayah', 'تشغيل أو إيقاف': 'Play or pause', 'إغلاق المشغل': 'Close player',
  // settings
  'حجم الخط': 'Font size', 'تصغير': 'Smaller', 'تكبير': 'Larger', 'إظهار الترجمة الإنجليزية': 'Show English translation',
  'لا': 'No', 'نعم': 'Yes', 'القارئ': 'Reciter', 'المظهر': 'Theme', 'حسب الجهاز': 'Follow device', 'فاتح': 'Light', 'داكن': 'Dark', 'تم': 'Done',
  'اللغة': 'Language',
  // audio and search
  'تعذّر تشغيل التلاوة لهذا القارئ': 'Could not play this reciter', 'التلاوة تحتاج اتصالاً بالإنترنت': 'Recitation needs an internet connection',
  'جارٍ البحث…': 'Searching…', 'اكتب كلمة للبحث.': 'Type a word to search.', 'تعذّر تحميل بيانات البحث.': 'Could not load the search data.',
  'لا توجد نتائج لـ «': 'No results for “', '». جرّب كلمة أقصر أو دون تشكيل.': '”. Try a shorter word, or Arabic without diacritics.',
  ' نتيجة': ' results', ' (تُعرض أول ': ' (showing the first ',
  // about
  'حول التطبيق': 'About',
  'تطبيق مجاني لوجه الله تعالى: بلا إعلانات، بلا حسابات، ولا يجمع أي بيانات. العلامات والإعدادات تُحفظ على جهازك فقط.':
    'A free app with no ads and no accounts that collects no data. Bookmarks and settings are stored on your device only.',
  'نص القرآن الكريم': 'Quran text',
  'النص من مشروع تنزيل (Tanzil Project) — النص الإملائي، برخصة Creative Commons Attribution 3.0. يُنشر النص كما هو دون أي تغيير. المصدر: ':
    'The text is from the Tanzil Project (Simple text), under Creative Commons Attribution 3.0, reproduced verbatim with no changes. Source: ',
  'تفسير الجلالين لجلال الدين المحلي وجلال الدين السيوطي (من التراث، في الملك العام). النسخة الرقمية من ':
    'Tafsir al-Jalalayn by Jalal ad-Din al-Mahalli and Jalal ad-Din as-Suyuti (a classical work in the public domain), in Arabic. Digital edition from ',
  '، للاستخدام غير التجاري.': ', for non-commercial use.',
  'الترجمة الإنجليزية': 'English translation',
  '. رخصة Creative Commons Attribution-NonCommercial-NoDerivs. تُعرض دون تعديل.': '. Creative Commons Attribution-NonCommercial-NoDerivs licence. Shown unmodified.',
  'التلاوات': 'Recitations',
  'تُبث التلاوات مباشرة عبر شبكة Islamic Network (': 'Recitations are streamed directly from the Islamic Network (',
  ') ولا تُخزَّن داخل التطبيق. حقوق التسجيلات لأصحابها من القرّاء والجهات المنتجة.': ') and are not stored in the app. The recordings belong to their reciters and producers.',
  'تُحسب المواقيت واتجاه القبلة فلكياً على جهازك. إن سمحت باستخدام موقعك فهو يبقى على الجهاز ولا يُرسل إلى أي خادم. قائمة المدن من حزمة city-timezones (رخصة MIT، بيانات Natural Earth).':
    'Prayer times and the Qibla direction are calculated astronomically on your device. If you allow location access, your location stays on the device and is never sent to any server. The city list is from the city-timezones package (MIT licence, Natural Earth data).',
  'الخط والبيانات': 'Font and data', 'خط Amiri — رخصة SIL Open Font License 1.1.': 'Amiri font, SIL Open Font License 1.1.',
  'ملفات البيانات جُمعت عبر ': 'Data files were gathered through ', ' (Unlicense) وأسماء السور عبر حزمة quran على npm.': ' (Unlicense); surah names come from the quran package on npm.',
  'ملاحظة': 'Note', 'إن وجدت خطأً في النص فالرجاء إبلاغ الناشر لتصحيحه فوراً.': 'If you find an error in the text, please tell the publisher so it can be corrected immediately.',
  'سياسة الخصوصية': 'Privacy policy',
  'تعذّر تحميل بيانات المصحف. تحقق من الاتصال ثم أعد فتح التطبيق.': 'Could not load the Quran data. Check your connection and reopen the app.',
  // prayer methods and names
  'رابطة العالم الإسلامي': 'Muslim World League', 'أم القرى (مكة المكرمة)': 'Umm al-Qura (Makkah)', 'الهيئة المصرية العامة للمساحة': 'Egyptian General Authority of Survey',
  'جامعة العلوم الإسلامية بكراتشي': 'University of Islamic Sciences, Karachi', 'أمريكا الشمالية (ISNA)': 'North America (ISNA)', 'دبي': 'Dubai', 'الكويت': 'Kuwait', 'قطر': 'Qatar',
  'الفجر': 'Fajr', 'الشروق': 'Sunrise', 'الظهر': 'Dhuhr', 'العصر': 'Asr', 'المغرب': 'Maghrib', 'العشاء': 'Isha',
  // location
  'تحديد الموقع غير مدعوم على هذا الجهاز': 'Location is not supported on this device', 'جارٍ تحديد الموقع…': 'Finding your location…', 'موقعي الحالي': 'My location',
  'لم يُسمح بالوصول إلى الموقع. اختر المدينة يدوياً.': 'Location access was not allowed. Choose your city manually.',
  'تعذّر تحديد الموقع. اختر المدينة يدوياً.': 'Could not find your location. Choose your city manually.',
  'تعذّر تحميل قائمة المدن': 'Could not load the city list', 'اكتب اسم المدينة بالعربية أو الإنجليزية': 'Type a city name in English or Arabic', 'بحث عن مدينة': 'Search for a city',
  'لا توجد مدينة بهذا الاسم. جرّب الاسم بالإنجليزية أو أقرب مدينة كبيرة.': 'No city with that name. Try another spelling or the nearest large city.',
  'اختيار المدينة': 'Choose a city',
  // compass
  'بوصلة القبلة': 'Qibla compass', 'أنت الآن باتجاه القبلة ✓': 'You are facing the Qibla ✓', 'استدر يميناً ': 'Turn right ', 'استدر يساراً ': 'Turn left ',
  'لم يُسمح باستخدام مستشعر الاتجاه': 'The orientation sensor was not allowed',
  'هذا الجهاز لا يوفّر بوصلة. استخدم الزاوية المذكورة مع بوصلة أخرى.': 'This device has no compass. Use the angle shown with another compass.',
  'ضع الهاتف أفقياً وحرّكه على شكل ∞ لمعايرة البوصلة…': 'Hold the phone flat and move it in a figure ∞ to calibrate the compass…',
  'لم تصل قراءة من البوصلة على هذا الجهاز. استخدم الزاوية المذكورة مع بوصلة أخرى.': 'No compass reading on this device. Use the angle shown with another compass.',
  // prayer page
  'الصلاة والقبلة': 'Prayer and Qibla', '📍 موقعي الحالي': '📍 My location', 'تغيير المدينة': 'Change city', 'اختيار مدينة': 'Choose a city',
  'لعرض مواقيت الصلاة واتجاه القبلة، حدّد مكانك أو اختر مدينتك.': 'To see prayer times and the Qibla direction, use your location or choose your city.',
  'يُستخدم موقعك على جهازك فقط لحساب المواقيت، ولا يُرسل إلى أي خادم.': 'Your location is used on your device only to calculate the times and is never sent to any server.',
  'اقتراح حسب المنطقة الزمنية لهاتفك:': 'Suggested from your phone’s time zone:',
  'باقٍ على ': 'Time until ', ' س ': ' h ', ' د': ' min', 'حسب موقعك الحالي': 'From your current location', 'مدينة مختارة': 'Chosen city',
  'بعض المواقيت لا يمكن حسابها في هذا الموقع وهذا التاريخ (خطوط العرض العليا).': 'Some times cannot be calculated at this location on this date (high latitude).',
  'طريقة الحساب': 'Calculation method', 'تلقائي: ': 'Automatic: ', 'وقت العصر': 'Asr time', 'الجمهور (شافعي، مالكي، حنبلي)': 'Standard (Shafi, Maliki, Hanbali)', 'حنفي': 'Hanafi',
  'المواقيت محسوبة فلكياً وقد تختلف دقائق عن تقويم بلدك الرسمي. اختر طريقة الحساب المعتمدة في بلدك.':
    'Times are calculated astronomically and may differ by a few minutes from your official local timetable. Choose the method used in your country.',
  'اتجاه القبلة': 'Qibla direction', 'القبلة عند ': 'The Qibla is at ', '° من الشمال باتجاه عقارب الساعة · المسافة إلى مكة ': '° clockwise from north · Distance to Makkah ', ' كم': ' km',
  'الشمال في أعلى الرسم. شغّل البوصلة ليدور الرسم مع هاتفك.': 'North is at the top. Start the compass to make the dial turn with your phone.',
  'تشغيل البوصلة': 'Start compass',
  'إن بدا الاتجاه خاطئاً: انزع غطاء الهاتف إن كان فيه معدن أو مغناطيس، وأبعد الهاتف عن الأجهزة والمعادن، ثم حرّكه على شكل ∞ للمعايرة. البوصلة تقيس الشمال المغناطيسي، فقد تنحرف درجات قليلة عن الاتجاه الدقيق.':
    'If the direction looks wrong: remove the phone case if it has metal or a magnet, move away from devices and metal, then move the phone in a figure ∞ to calibrate. The compass measures magnetic north, so it can be a few degrees off the exact direction.',
  'ضع الهاتف أفقياً والشاشة للأعلى لقراءة صحيحة.': 'Hold the phone flat with the screen facing up for a correct reading.'
};
const tx = s => (LANG === 'ar' || UI_EN[s] === undefined) ? s : UI_EN[s];
