import base64, json, os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','voice'))
from content import *
SVG = os.path.join(os.path.dirname(os.path.abspath(__file__)),'twemoji')
STICKERS = ['1f31f','1f496','1f308','1f984','1f42c','1f98a','1f43c','1f981','1f427','1f422','1f40c','1f33b','1f680','1f366','1f9c1','1f451','1f995','1f996','1f419','1f433','1f99c','1f9a9','1f428','1f42f','1f992','1f993','1f340','1f36d','1f382','1f381','1f31e','1f3a0']
UI = ['1f3e0','1f50a','1f442','1f50d','1f446','2b50','1f31f','1f522','1f4ac','1f3a8','1f46a','1f58d','1fae7','1f9e9','1f443','1f5d1','1f682','1f697','1f955','1f418','1f353','1f425','1f42e','1f388']
content = {
  'text': all_clips(), 'numEn': NUM_EN, 'numPl': NUM_PL, 'praiseCount': len(PRAISE), 'stickers': STICKERS,
  'critters': [c[1] for c in CRITTERS],
  'animals': [dict(id=a[0], art=a[1], en=a[2], pl=a[3], soundEn=a[4], soundPl=a[5]) for a in ANIMALS],
  'colours': [dict(id=c[0], hex=c[1], en=c[2], pl=c[3]) for c in COLOURS],
  'shapes': [dict(id=s[0], en=s[1], pl=s[2]) for s in SHAPES],
  'vehicles': [dict(id=v[0], art=v[1], en=v[2], pl=v[3], soundEn=v[4], soundPl=v[5]) for v in VEHICLES],
  'feed': [dict(id=f[0], art=f[1], food=f[2], foodArt=f[3]) for f in FEED],
  'body': [dict(id=b[0]) for b in BODY],
  'bigsmall': BIGSMALL,
  'family': [dict(id=f[0], en=f[1], pl=f[2]) for f in FAMILY],
}
codes = set(STICKERS + UI + content['critters'] + [a['art'] for a in content['animals']] + [v['art'] for v in content['vehicles']] + [f['art'] for f in content['feed']] + [f['foodArt'] for f in content['feed']] + BIGSMALL)
art = {c: 'data:image/svg+xml;base64,' + base64.b64encode(open(f'{SVG}/{c}.svg','rb').read()).decode() for c in sorted(codes)}
tpl = open('template.html').read()
def js(o): return json.dumps(o, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c')
page = tpl.replace('__CONTENT__', js(content)).replace('__ART__', js(art))
os.makedirs('dist', exist_ok=True)
open('dist/index.html','w').write(page)
import shutil; shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','voice','audio.json'), 'dist/audio.json')
audio = open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','voice','audio.json')).read()
head = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"></head><body>'
alone = head + page.replace('<script>\n/* ====', '<script>window.AUDIO_PACK=' + audio + ';</script>\n<script>\n/* ====', 1) + '</body></html>'
assert 'AUDIO_PACK=' in alone
open('dist/leokadias-playroom.html','w').write(alone)
for f in os.listdir('dist'): print(f, os.path.getsize('dist/'+f)//1024, 'KB')
