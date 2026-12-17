"""Static-first browser measurements for visual review. Uses inlined app for restricted environments."""
import json,shutil
from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
soup=BeautifulSoup((root/'index.html').read_text(),'html.parser')
for a in list(soup.select('link[rel=stylesheet]')):
 f=root/a['href'].split('?')[0]
 if f.exists():tag=soup.new_tag('style');tag.string=f.read_text();a.replace_with(tag)
for a in list(soup.select('script[src]')):
 f=root/a['src'].split('?')[0]
 if f.exists():tag=soup.new_tag('script');tag.string=f.read_text();a.replace_with(tag)
 else:a.decompose()
pre=soup.new_tag('script');pre.string='''const store=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))}});''';soup.head.insert(0,pre)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
 page.set_content(str(soup))
 results=[]
 for name in ['calculator','graph','functions','table','matrix','calculus','ode','statistics','engineering','history','settings','math']:
  page.evaluate('ws=>openPage(ws)',name)
  row=page.evaluate('''() => {const root=document.querySelector('.workspace.active');const controls=[...root.querySelectorAll('button,input,select,textarea,summary')].filter(e=>{const rect=e.getBoundingClientRect(),style=getComputedStyle(e);return rect.width>0&&rect.height>0&&style.display!=='none'&&style.visibility!=='hidden'});const undersized=controls.filter(x=>{const r=x.getBoundingClientRect();return r.height<40||r.width<40}).map(x=>({label:(x.getAttribute('aria-label')||x.textContent||x.id||'control').trim().slice(0,35),size:[Math.round(x.getBoundingClientRect().width),Math.round(x.getBoundingClientRect().height)]}));return {visibleControls:controls.length,smallControls:undersized.length,examples:undersized.slice(0,6),verticalOverflow:Math.round(Math.max(0,root.scrollHeight-root.clientHeight)),verticalScrollable:['auto','scroll'].includes(getComputedStyle(root).overflowY)}}''')
  results.append(dict(workspace=name,**row))
 (root/'browser-test-artifacts'/'ui-metrics.json').write_text(json.dumps(results,indent=2))
 print(json.dumps(results,indent=2))
 browser.close()
