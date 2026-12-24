"""Lists clips whose words were heard differently: voice\\.venv\\Scripts\\python.exe voice\\kaggle_check.py <unpacked folder>

Compares what the recogniser heard (heard-*.json) with the words asked for. Spaces, capitals, accents and punctuation don't count,
and digits are not compared with number words. Short lines are listed apart: they are often misheard even when the clip is fine."""
import difflib
import glob
import json
import os
import re
import sys
import unicodedata


def load(folder, name):
    found = {}
    for f in glob.glob(os.path.join(folder, name)):
        found.update(json.load(open(f, encoding='utf-8')))
    return found


def plain(s):
    s = unicodedata.normalize('NFD', s.lower().replace('ł', 'l'))
    return re.sub(r'[^a-z0-9]', '', s)


def main():
    asked, heard = load(sys.argv[1], 'results-*.json'), load(sys.argv[1], 'heard-*.json')
    print(f'{len(asked)} clips, {len(heard)} listened to')
    rows = []
    for k, r in asked.items():
        a, b = plain(r['text']), plain(heard.get(k, ''))
        rows.append((difflib.SequenceMatcher(None, a, b).ratio(), k, r['text'], heard.get(k, '(not listened to)'), r['checked'], bool(re.search(r'\d', b)), len(a)))
    rows.sort()
    for title, some in (('LONG LINES', [r for r in rows if r[6] > 12 and r[0] < .75 and not r[5]]),
                        ('NUMBERS', [r for r in rows if r[5] and r[0] < .6]),
                        ('SHORT LINES', [r for r in rows if r[6] <= 12 and r[0] < .5 and not r[5]]),
                        ('ODD LENGTH', [r for r in rows if not r[4]])):
        print(f'\n{title}: {len(some)}')
        for score, k, text, got, *_ in some:
            print(f'  {score:.2f} {k}: {text}  ->  {got}')
    print(f'\nmatching at least 90%: {sum(r[0] >= .9 for r in rows)} of {len(rows)}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
