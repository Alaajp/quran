# القرآن الكريم — تطبيق ويب (PWA)

مجاني، بلا إعلانات، بلا تتبّع، ويعمل دون إنترنت (ما عدا التلاوات التي تُبث مباشرة).

## الميزات
قراءة السور والأجزاء · بحث عربي دون تشكيل وبحث في الترجمة · علامات ومتابعة القراءة · تلاوة آية بآية (5 قرّاء) · تفسير الجلالين · ترجمة إنجليزية · مواقيت الصلاة والقبلة (تُحسب على الجهاز) · الجزء والحزب ومواضع السجود · واجهة عربية وإنجليزية (الملف `i18n.js`) · وضع داكن وحجم خط.

## نص القرآن
ملف `data/quran.json` مطابق حرفياً لنص Tanzil Simple (Version 1.1) المنزّل مباشرة من https://tanzil.net/download
(مع pause marks و sajdah signs و rub-el-hizb signs و tatweel، الصيغة: Text with aya numbers). لإعادة التحقق في أي وقت:

```powershell
cd "D:\Quran-App"
python tools\verify_tanzil.py "$HOME\Downloads\quran-simple.txt"
```

يجب أن ينتهي الناتج بـ `differences: 0`.

## النشر على GitHub Pages
```powershell
cd "D:\Quran-App"
git init
git add .
git commit -m "Quran PWA"
git branch -M main
git remote add origin https://github.com/USERNAME/quran.git
git push -u origin main
```
ثم في المستودع: Settings → Pages → Branch: main → Save.

عند أي تحديث لاحق غيّر `quran-v1` في `sw.js` إلى `quran-v2` وهكذا، وإلا بقيت النسخة القديمة عند المستخدمين.

## النشر على Google Play
1. انشر على GitHub Pages أولاً.
2. افتح https://www.pwabuilder.com وأدخل رابط التطبيق ثم Package for stores → Android.
3. ارفع ملف `assetlinks.json` الذي يعطيك إياه إلى `.well-known/` في المستودع.
4. ارفع ملف `.aab` إلى Google Play Console، واستخدم رابط `privacy.html` كسياسة خصوصية.

## التراخيص
انظر `LICENSES.md`. يجب إبقاء صفحة «حول التطبيق» كما هي لأنها تحمل الإسناد المطلوب.
