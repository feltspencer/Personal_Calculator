from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
from collections import Counter
import json,re,subprocess,hashlib
root=Path(__file__).resolve().parents[1]
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.paths=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  if tag=='script' and 'src' in a:self.paths.append(a['src'])
  if tag=='link' and 'href' in a:self.paths.append(a['href'])
p=Parser();p.feed((root/'index.html').read_text());manifest=json.loads((root/'asset-manifest.json').read_text());rev=manifest['revision'];assets=manifest['assets'];assert not [i for i,c in Counter(p.ids).items() if c>1]
print('PASS unique HTML IDs')
for u in p.paths:
 if urlsplit(u).scheme:continue
 assert (root/urlsplit(u).path).is_file(),u
 assert './'+u.removeprefix('./') in assets,u
print('PASS HTML scripts/styles/icons exist and are precached')
for u in assets:
 f=root/urlsplit(u).path
 assert f.exists(),u
 if '?v=' in u: assert u.endswith('?v='+rev),u
print('PASS cache manifest files and revisions')
for u,digest in manifest['sha256'].items():
 f=root/(urlsplit(u).path.removeprefix('./') or 'index.html');assert hashlib.sha256(f.read_bytes()).hexdigest()==digest,u
print('PASS asset content checksums')
for pth in (root/'src').rglob('*.mjs'):
 for u in re.findall(r"from\s+['\"]([^'\"]+)['\"]",pth.read_text()):
  if not u.startswith('.'):continue
  f=(pth.parent/urlsplit(u).path).resolve();assert f.is_file(),u;assert './'+f.relative_to(root).as_posix()+('?' + urlsplit(u).query if urlsplit(u).query else '') in assets,u
print('PASS native ES module imports and cache keys')
for pth in [*root.glob('*.js'),*(root/'src').rglob('*.js'),*(root/'src').rglob('*.mjs')]:subprocess.run(['node','--check',str(pth)],check=True)
print('PASS JavaScript syntax checks')
print('6 static tests passed')
