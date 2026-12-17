#!/usr/bin/env python3
from pathlib import Path
import re,json,hashlib
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text(); rev=re.search(r'\?v=(\d+)',html).group(1)
assets=['./','./index.html','./repair.html','./manifest.webmanifest','./asset-manifest.json']
for item in re.findall(r'(?:src|href)="([^"<>]+)"',html):
    if item.startswith(('http:','https:','#')) or "'" in item: continue
    if (root/item.split('?')[0]).is_file(): assets.append('./'+item.removeprefix('./'))
for name in ['cas.worker.js','symbolic.py','numerical.worker.js','src/workers/cas.worker.js','src/workers/symbolic.py','src/workers/numerical.worker.js','src/math/engine.js','src/math/foundation.js','src/math/offline-core.js','src/math/core.js','src/math/engineering.mjs','src/storage/backup.mjs','src/ui/pwa.js','src/ui/engineering-workspace.mjs','src/ui/numeric-client.js']:
    if (root/name).is_file(): assets.append('./'+name+'?v='+rev)
for f in sorted((root/'src').rglob('*')):
    if f.is_file() and f.suffix in ('.js','.mjs','.py'):
        assets.append('./'+f.relative_to(root).as_posix()+'?v='+rev)
        if f.suffix=='.mjs': assets.append('./'+f.relative_to(root).as_posix())
for icon in json.loads((root/'manifest.webmanifest').read_text())['icons']: assets.append('./'+icon['src'])
if 'COW_MATH_LOCAL=true' in (root/'vendor/math-config.js').read_text():
    assert (root/'vendor/math.min.js').is_file(); assets.append('./vendor/math.min.js?v='+rev)
assets=list(dict.fromkeys(assets))
hashes={}
for item in assets:
    name=item.split('?')[0].removeprefix('./') or 'index.html'
    if name=='asset-manifest.json': continue
    hashes[item]=hashlib.sha256((root/name).read_bytes()).hexdigest()
(root/'asset-manifest.json').write_text(json.dumps({'revision':rev,'assets':assets,'sha256':hashes},indent=2)+'\n')
