"""يقارن نص التطبيق بنسخة تنزّلها أنت مباشرة من https://tanzil.net/download
اختر: Simple، مع pause marks و sajdah signs و rub-el-hizb signs و tatweel below superscript alefs،
والصيغة "Text (with aya numbers)" ثم شغّل:
    python tools/verify_tanzil.py quran-simple.txt
"""
import json, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
app = json.loads((root / 'data' / 'quran.json').read_text(encoding='utf-8'))
src = {}
for line in pathlib.Path(sys.argv[1]).read_text(encoding='utf-8-sig').splitlines():
    parts = line.split('|', 2)
    if len(parts) == 3 and parts[0].isdigit():
        src[(int(parts[0]), int(parts[1]))] = parts[2].strip()
diff = 0
for s, sura in enumerate(app, 1):
    for a, text in enumerate(sura, 1):
        if src.get((s, a)) != text:
            diff += 1
            if diff <= 10:
                print(f'{s}:{a}\n  app:    {text}\n  tanzil: {src.get((s, a))}')
print(f'ayat in app: {sum(map(len, app))} | ayat in file: {len(src)} | differences: {diff}')
if diff and '--fix' in sys.argv and len(src) == 6236:
    fixed = [[src[(s, a)] for a in range(1, len(sura) + 1)] for s, sura in enumerate(app, 1)]
    (root / 'data' / 'quran.json').write_text(json.dumps(fixed, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('data/quran.json replaced with the Tanzil download.')
