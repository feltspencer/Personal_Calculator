from pathlib import Path
from bs4 import BeautifulSoup
import subprocess,json,sys,re,zipfile
root=Path(__file__).resolve().parents[1]
issues=[]
for f in root.glob('*.js'):
 p=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
 if p.returncode:issues.append(f'JS syntax {f.name}: {p.stderr.strip()}')
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
for i,s in enumerate(soup.select('script:not([src])')):
 if s.string:
  p=subprocess.run(['node','--check'],input=s.string,capture_output=True,text=True)
  if p.returncode:issues.append('Inline JS syntax #'+str(i))
ids=[a.get('id') for a in soup.select('[id]')]
if len(ids)!=len(set(ids)):issues.append('Duplicate HTML IDs')
missing=[]
for a in soup.select('[src],[href]'):
 val=a.get('src') or a.get('href')
 if not val or val.startswith(('https:','http:','data:','#')):continue
 f=root/val.split('?')[0]
 if not f.exists():missing.append(val)
if missing:issues.append('Missing referenced assets: '+', '.join(missing))
sw=(root/'sw.js').read_text()
if "calclab-v1350" not in sw or "'?v=1350'" not in sw or "'refinement.js'" not in sw:issues.append('Outdated service worker revision or cache list')
if 'refinement.js?v=1350' not in str(soup):issues.append('Refinement script missing from page')
if not any('v1.35' in x for x in soup.stripped_strings):issues.append('Footer version absent')
if (root/'RELEASE-MANIFEST.json').exists() and json.loads((root/'RELEASE-MANIFEST.json').read_text()).get('version')!='1.35':issues.append('Release manifest wrong')
print(json.dumps({'release':'1.35','javascriptFiles':len(list(root.glob('*.js'))),'inlineScripts':len(soup.select('script:not([src])')),'htmlIds':len(ids),'missingAssets':missing,'issues':issues},indent=2))
if issues:sys.exit(1)
