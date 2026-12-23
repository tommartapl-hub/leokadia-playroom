// Builds tools/make-art.ipynb from tools/make_art.py and art/manifest.json.
// Both are copied inside, so there is only one file to upload to Kaggle.
// Run: node tools/build-notebook.ts [batch[+picks of another batch]]   e.g. find-4+extra-1 also redraws the pictures
// listed in art/picks/extra-1.txt (same seeds, so the same pictures).
import { readFileSync, writeFileSync } from 'node:fs';
import { readLists } from './picture-lists.ts';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const script = read('tools/make_art.py');
const manifest = JSON.parse(read('art/manifest.json'));

type Picture = { id: string; batch: string; width: number; height: number; tries?: number; cutout: boolean; references: string[] };
// The early batches are written out in the manifest; the big ones live in art/lists.
const all: Picture[] = [...manifest.pictures, ...readLists()];
const [wanted, again] = (process.argv[2] || '').split('+');
if (wanted) manifest.batch = wanted;
const redo = new Set(again ? read(`art/picks/${again}.txt`).split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.trim().split(/\s+/)[0].replace('/', '--')) : []);
if (new Set(all.map((p) => p.id)).size !== all.length) throw new Error('Two pictures share an id');
// Only the current batch goes into the notebook.
manifest.pictures = all.filter((p) => p.batch === manifest.batch || (p.batch === again && redo.has(p.id)));
const total = (manifest.pictures as Picture[]).reduce((sum, p) => sum + (p.tries ?? 1), 0);
// A big batch keeps its originals on Kaggle: only the choosing sheets are downloaded.
const bulk = total > 200;
const cutouts = (manifest.pictures as Picture[]).some((p) => p.cutout);
if (!total) throw new Error(`No pictures in batch ${manifest.batch}`);
for (const p of manifest.pictures) {
  if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error(`Bad id: ${p.id}`);
  if (p.width % 16 || p.height % 16) throw new Error(`${p.id}: sizes must divide by 16`);
}

const references = [...new Set((manifest.pictures as Picture[]).flatMap((p) => p.references))];
const lines = (text: string) => text.split(/(?<=\n)/);
const code = (text: string) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: lines(text) });
const note = (text: string) => ({ cell_type: 'markdown', metadata: {}, source: lines(text) });

const cells = [
  note(`# Leokadia's Playroom: picture maker\n\nPicture list: **${manifest.batch}** (${total} pictures)\n\nBefore running, check the settings panel: **Accelerator: GPU T4 x2** and **Internet: On**.`),
  code(`# Time limits for this run, in hours. Drawing stops first, leaving time for cut-outs and packing.
DRAW_HOURS = 6
STOP_HOURS = 9

import os, subprocess, sys, time
os.chdir('/kaggle/working')
start = time.time()
${bulk ? `os.environ.update(ART_OUT='/tmp/art', ART_PACK_TO='/kaggle/working', ART_BULK='1', ART_MAX_PICTURES='${total}')
` : ''}os.environ.update(ART_DRAW_UNTIL=str(start + DRAW_HOURS * 3600), ART_STOP_AT=str(start + STOP_HOURS * 3600),
                  ART_MANIFEST='/kaggle/working/manifest.json', PYTHONUNBUFFERED='1', HF_HUB_DISABLE_PROGRESS_BARS='1',
                  HF_HUB_DISABLE_TELEMETRY='1', TOKENIZERS_PARALLELISM='false')

def run(*command):
    began = time.time()
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) as p:
        for line in p.stdout:
            print(line, end='')
    if p.returncode:
        raise RuntimeError(f'STOP: this step did not work ({" ".join(command[:4])}). Send Claude the messages above.')
    print(f'Done in {time.time() - began:.0f}s')`),
  code(`%%writefile /kaggle/working/make_art.py\n${script}`),
  code(`%%writefile /kaggle/working/manifest.json\n${JSON.stringify(manifest, null, 1)}`),
  ...(references.length ? [note('Approved character drawings that the new pictures are copied from.'), code(`import base64, pathlib
pathlib.Path('/tmp/references').mkdir(exist_ok=True)
for name, data in ${JSON.stringify(Object.fromEntries(references.map((r) => [r, readFileSync(new URL('art/references/' + r, root)).toString('base64')])))}.items():
    pathlib.Path('/tmp/references', name).write_bytes(base64.b64decode(data))`)] : []),
  note('## 1. Install the tools and check the graphics cards'),
  code(`run(sys.executable, '-m', 'pip', 'install', '-q', 'diffusers==0.43.0', 'transformers==5.27.1', 'accelerate==1.16.0', 'huggingface-hub==2.8.0', 'virtualenv')
${cutouts ? `# The background remover needs different versions of shared parts, so it lives in its own folder.
# It installs in the background while the drawing starts.
run(sys.executable, '-m', 'virtualenv', '-q', '/tmp/cutout-env')
cutout_install = subprocess.Popen(['/tmp/cutout-env/bin/python', '-m', 'pip', 'install', '-q', 'rembg[cpu]==2.0.88'])` : '# No backgrounds to remove in this batch.'}
run(sys.executable, 'make_art.py', 'check')`),
  note('## 2. Read the descriptions'),
  code(`run(sys.executable, 'make_art.py', 'encode')`),
  note('## 3. Choose the number format'),
  code(`run(sys.executable, 'make_art.py', 'precision')`),
  note('## 4. Draw, remove backgrounds and pack\n\nIf something goes wrong here, everything finished so far is still packed.'),
  code(`try:
    run(sys.executable, 'make_art.py', 'draw')
finally:
${cutouts ? `    try:
        if cutout_install.wait():
            raise RuntimeError('STOP: the background remover did not install')
        run('/tmp/cutout-env/bin/python', 'make_art.py', 'cutout')
    finally:
        run(sys.executable, 'make_art.py', 'pack')` : `    run(sys.executable, 'make_art.py', 'pack')`}`),
  code(`import glob
from IPython.display import Image, display
for sheet in sorted(glob.glob(os.environ.get('ART_OUT', '/kaggle/working/art') + '/contact-sheet-*.jpg'))[:5]:
    display(Image(sheet))`),
];

const notebook = {
  cells,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python' },
    kaggle: { accelerator: 'nvidiaTeslaT4', isGpuEnabled: true, isInternetEnabled: true, language: 'python', sourceType: 'notebook' },
  },
  nbformat: 4,
  nbformat_minor: 4,
};
writeFileSync(new URL('tools/make-art.ipynb', root), JSON.stringify(notebook, null, 1) + '\n');
console.log(`tools/make-art.ipynb: ${total} pictures, ${cells.length} cells`);
