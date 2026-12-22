// Builds tools/finish-art.ipynb: cuts out and sizes the tries chosen in art/picks/<batch>.txt.
// Run: node tools/build-finish.ts <batch>      No graphics card needed. The notebook's input must be the drawing run that made this batch.
// A saved run only ever gets the NEWEST drawing run as its input. For an older one: open that run's Output page,
// menu > New dataset (keep it Private), and attach the dataset instead of the notebook.
// Picks file, one per line:  folder/name  try  [longest side in pixels]
import { readFileSync, writeFileSync } from 'node:fs';
import { readLists } from './picture-lists.ts';

const root = new URL('../', import.meta.url), batch = process.argv[2];
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const known = new Map(readLists().map((p) => [p.id, p]));
const SIZE: Record<string, number> = { thing: 640, crowd: 420, scene: 1600 };
const picks = read(`art/picks/${batch}.txt`).split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean).map((line) => {
  const [name, n, size] = line.split(/\s+/), id = name.replace('/', '--'), p = known.get(id);
  if (!p) throw new Error(`Not in any list: ${name}`);
  if (!(+n >= 1 && +n <= (p.tries ?? 1))) throw new Error(`${name}: there is no try ${n}`);
  return { id, try: +n, scene: p.kind === 'scene', size: +(size ?? SIZE[p.kind]) };
});
if (new Set(picks.map((p) => p.id)).size !== picks.length) throw new Error('A picture is picked twice');
const code = (text: string) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: text.split(/(?<=\n)/) });
const notebook = {
  cells: [
    { cell_type: 'markdown', metadata: {}, source: [`# Leokadia's Playroom: finishing\n\nBatch **${batch}**: ${picks.length} chosen pictures. No graphics card needed. Internet: On.`] },
    code(`%%writefile /kaggle/working/make_art.py\n${read('tools/make_art.py')}`),
    code(`%%writefile /kaggle/working/manifest.json\n${JSON.stringify({ batch, model: {}, stylePrefix: '', pictures: [], picks }, null, 1)}`),
    code(`import os, subprocess, sys, time
import glob
found = glob.glob('/kaggle/input/**/*-originals.zip', recursive=True) + glob.glob('/kaggle/input/**/raw', recursive=True)
assert any('playroom-art-${batch}-originals' in f for f in found) or glob.glob('/kaggle/input/**/raw/${picks[0].id}-t*.png', recursive=True), found   # small batches come as loose files
os.chdir('/kaggle/working')
os.environ.update(ART_OUT='/tmp/art', ART_PACK_TO='/kaggle/working', ART_MANIFEST='/kaggle/working/manifest.json', ART_STOP_AT=str(time.time() + 10 * 3600), PYTHONUNBUFFERED='1')
for command in ([sys.executable, '-m', 'pip', 'install', '-q', 'virtualenv'], [sys.executable, '-m', 'virtualenv', '-q', '/tmp/cutout-env'],
                ['/tmp/cutout-env/bin/python', '-m', 'pip', 'install', '-q', 'rembg[cpu]==2.0.88'], ['/tmp/cutout-env/bin/python', 'make_art.py', 'finish']):
    subprocess.run(command, check=True)`),
  ],
  metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' }, language_info: { name: 'python' }, kaggle: { accelerator: 'none', isGpuEnabled: false, isInternetEnabled: true, language: 'python', sourceType: 'notebook' } },
  nbformat: 4, nbformat_minor: 4,
};
writeFileSync(new URL('tools/finish-art.ipynb', root), JSON.stringify(notebook, null, 1) + '\n');
console.log(`tools/finish-art.ipynb: ${picks.length} pictures`);