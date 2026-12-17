#!/usr/bin/env python3
"""Download the original pinned Math.js distribution and license; run BEFORE deploy."""
from pathlib import Path
from urllib.request import urlopen
import hashlib, json, subprocess, sys
root=Path(__file__).resolve().parents[1]
base='https://cdn.jsdelivr.net/npm/mathjs@13.2.0/'
# Download both before modifying configuration; network failure leaves app usable.
def get(url):
    with urlopen(url,timeout=60) as r: return r.read()
p=root/'vendor'/'math.min.js'; license_path=root/'vendor'/'MATHJS-LICENSE.txt'
if p.is_file() and license_path.is_file() and '--redownload' not in sys.argv:
    js=p.read_bytes(); license=license_path.read_bytes(); print('Reusing existing local Math.js distribution.')
else:
    js=get(base+'lib/browser/math.js'); license=get(base+'LICENSE')
if len(js)<100000 or len(license)<100: raise SystemExit('Unexpected download size; not installing.')
p=root/'vendor'/'math.min.js'; p.write_bytes(js)
# Check actual version/shape using Node when available; do not activate invalid downloads.
import shutil
if shutil.which('node'):
    subprocess.run(['node','-e',"const m=require(process.argv[1]); if(m.version!=='13.2.0'||m.evaluate('2+2')!==4)process.exit(1)",str(p)],check=True)
(root/'vendor'/'MATHJS-LICENSE.txt').write_bytes(license)
(root/'vendor'/'math-config.js').write_text("self.COW_MATH_LOCAL=true; self.COW_MATH_URL='./vendor/math.min.js';\n")
import re
html=root/'index.html'; text=html.read_text(); old=re.search(r'\?v=(\d+)',text).group(1); new=str(int(old)+1)
for f in [html,root/'sw.js',root/'repair.html',* (root/'src').rglob('*.js'),* (root/'src').rglob('*.mjs')]:
    txt=f.read_text(); f.write_text(txt.replace("?v="+old,"?v="+new).replace("'"+old+"'","'"+new+"'"))
html.write_text(html.read_text().replace('https://cdnjs.cloudflare.com/ajax/libs/mathjs/13.2.0/math.min.js','vendor/math.min.js?v='+new))
release=root/'RELEASE-MANIFEST.json'; metadata=json.loads(release.read_text());metadata['revision']=new;release.write_text(json.dumps(metadata,indent=2)+'\n')
subprocess.run([sys.executable,str(root/'tools/generate-assets.py')],check=True)
print('Installed Math.js 13.2.0. SHA256:',hashlib.sha256(js).hexdigest())
print('Deploy the entire folder; change the service-worker revision for an already-deployed release.')
