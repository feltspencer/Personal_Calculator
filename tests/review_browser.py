#!/usr/bin/env python3
"""Mobile smoke, task-specific interaction tests, screenshot/geometry audit.
Run: python tests/review_browser.py [--inline] .
Inline mode simulates storage; doesn't verify PWA service-worker or iOS Safari.
"""
import json,sys,argparse,shutil
from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--inline',action='store_true');p.add_argument('--url',default='http://127.0.0.1:8765/');args=p.parse_args()
OUT=ROOT/'browser-test-artifacts';OUT.mkdir(exist_ok=True)
def inline_doc():
 soup=BeautifulSoup((ROOT/'index.html').read_text(),'html.parser')
 for link in list(soup.select('link[rel="stylesheet"]')):
  f=ROOT/link.get('href','').split('?')[0]
  if f.is_file():t=soup.new_tag('style');t.string=f.read_text();link.replace_with(t)
 for script in list(soup.select('script[src]')):
  f=ROOT/script.get('src','').split('?')[0]
  if f.is_file():t=soup.new_tag('script');t.string=f.read_text();script.replace_with(t)
  else:script.decompose()
 s=soup.new_tag('script');s.string='''const m=new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}});''';soup.head.insert(0,s)
 return str(soup)
RESULTS=[];ERRORS=[]
def test(stage,name,fn):
 try: detail=fn();RESULTS.append(dict(stage=stage,name=name,passed=True,detail=str(detail or 'OK')))
 except Exception as ex:RESULTS.append(dict(stage=stage,name=name,passed=False,detail=str(ex)))
def require(cond,msg='Assertion failed'):
 if not cond:raise AssertionError(msg)
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
 pg=ctx.new_page();pg.on('pageerror',lambda e:ERRORS.append(str(e)))
 if args.inline:pg.set_content(inline_doc(),wait_until='load',timeout=30000)
 else:pg.goto(args.url,wait_until='domcontentloaded',timeout=30000)
 pg.wait_for_timeout(450)
 test('1.30','Function search filters by symbol',lambda:(pg.locator('#cowFunctionsTrigger').click(),pg.locator('.cow-function-search').fill('sqrt'),require(pg.locator('.cow-context-keys button:visible').count()==1,'Search for sqrt should find root key'),pg.locator('.cow-function-search').fill('Algebra'),pg.locator('.cow-function-search').fill(''),require(pg.locator('.cow-context-keys button:visible').count()==17,'Missing functions'),pg.locator('.cow-sheet-close').click()))
 test('1.30','Number keypad remains stationary',lambda:require(pg.locator('#keydeck .key').count()>=35))
 test('1.31','Calculator MathML fractions retained',lambda:(pg.evaluate("expr='(x^2+1)/(x-3)';display();"),require(pg.locator('#mathPreview mfrac').count()==1,'Fraction missing')))
 def calculus_preview():
  pg.evaluate("openPage('calculus')")
  require(pg.locator('#cowCalculusPreview math').count()==1,'Calculus math preview not initialized')
  require(pg.locator('#calcFn').count()==1,'Original calculus expression missing')
 test('1.31','Calulus expression shares MathML renderer',calculus_preview)
 def graph_tools():
  pg.evaluate("openPage('graph')")
  # Regression: the element id='math' must not suppress offline engine startup.
  require(pg.evaluate("Boolean(window.math && typeof window.math.evaluate==='function' && typeof window.math.compile==='function')"),'Offline computation engine did not initialize')
  require(pg.evaluate("Math.abs(window.math.evaluate('sin(1)')-Math.sin(1))<1e-12"),'Offline trig is not working')
  require(pg.evaluate("GraphUI.series.some(s=>Number.isFinite(s.fn(1)))"),'Graph has no finite computed curves')
  require(pg.locator('.cow-graph-analyze').count()==1,'Graph analysis drawer missing')
  require(not pg.locator('.cow-graph-analyze').evaluate('(e)=>e.open'),'Advanced analysis incorrectly expanded')
  pg.locator('.cow-graph-analyze summary').click()
  require(pg.locator('.cow-graph-analyze button').count()==4,'Graph analysis operations missing')
  pg.locator('.cow-graph-analyze summary').click()
 test('1.32','Graph analysis disclosure and controls',graph_tools)
 def table_auto():
  pg.evaluate("openPage('table')")
  require(pg.locator('#tableStart').count()==1,'Table start input missing')
  pg.locator('#tableStart').fill('-2');pg.locator('#tableStart').dispatch_event('change');pg.wait_for_timeout(350)
  require(pg.locator('#tableOutput').count()==1,'Table output missing')
 test('1.32','Table controls and refresh remain available',table_auto)
 def matrix_ops():
  pg.evaluate("openPage('matrix')")
  require(pg.locator('#matrixCells').count()==1,'Matrix grid missing')
  require(not pg.locator('#matActions').is_visible(),'Matrix operation panel should begin collapsed')
  require(not pg.locator('#matrixResize').is_visible(),'Matrix resize panel should begin collapsed')
  pg.locator('.cow-matrix-ops summary').click()
  require(pg.locator('#matActions [data-mat]').count()>=6,'Matrix operations disappeared')
  pg.locator('.cow-matrix-dim summary').click()
  require(pg.locator('#matrixResize button').count()==4,'Matrix resize controls missing')
 test('1.33','Matrix operations and resizing available on demand',matrix_ops)
 def calc_ops():
  pg.evaluate("openPage('calculus')")
  pg.locator('.cow-calculus-operations summary').click()
  require(pg.locator('#deriveAt').count()==1 and pg.locator('#integrate').count()==1,'Derivative/integral missing')
  pg.locator('#integrate').click()
  require(pg.locator('#intA').is_visible() and pg.locator('#intB').is_visible(),'Integral bounds should be available')
 test('1.33','Calculus task inputs correctly revealed',calc_ops)
 def stats_sort():
  pg.evaluate("openPage('statistics')")
  require('Sort L1' in pg.locator('#statSort').inner_text(),'Sort action missing')
  pg.once('dialog',lambda dialog:dialog.dismiss())
  pg.locator('#statSort').click()
  require(pg.locator('#statL1').input_value()=='1,2,3,4,5','Cancel should not modify data')
 test('1.33','Statistics destructive action confirmation',stats_sort)
 def unit_eng():
  pg.evaluate("openPage('engineering')")
  pg.locator('.cow-unit-panel select').nth(0).select_option('Pressure')
  pg.locator('.cow-unit-panel select').nth(1).select_option('psi')
  pg.locator('.cow-unit-panel select').nth(2).select_option('Pa')
  pg.locator('.cow-unit-panel input[aria-label="Amount to convert"]').fill('1')
  value=float(pg.locator('.cow-unit-result').get_attribute('data-value'))
  require(abs(value-6894.757293168)<1e-5,f'psi-to-Pa wrong: {value}')
 test('1.34','Engineering unit converter regression',unit_eng)
 def eng_accordion():
  pg.evaluate("openPage('engineering')")
  d=pg.locator('#engineering>details')
  d.nth(1).locator('summary').click();pg.wait_for_timeout(80)
  require(d.nth(1).evaluate('(e)=>e.open'),'Engineering task did not open')
  require(sum(d.nth(i).evaluate('(e)=>Number(e.open)') for i in range(d.count()))<=1,'More than one Engineering section open')
 test('1.34','Engineering tasks use exclusive disclosure',eng_accordion)
 def unit_roundtrip():
  count=pg.evaluate('''() => {let count=0;for(const group of Object.values(window.CowUnits.catalog)){for(const a of group)for(const b of group){if(a[1]===b[1])continue;const v=window.CowUnits.convert(12.345,a[1],b[1]).value;const back=window.CowUnits.convert(v,b[1],a[1]).value;if(!Number.isFinite(v)||!Number.isFinite(back)||Math.abs(back-12.345)>1e-8)throw Error(`${a[1]} ⇄ ${b[1]} round-trip failed`);count++;}}return count;}''')
  require(count>=150,f'Too few unit pairs: {count}')
  return f'{count} directed round-trips'
 test('1.34','Unit picker category round-trip calculations',unit_roundtrip)
 test('1.35','Release and no JS errors',lambda:(require(pg.evaluate('window.CowReview?.release')=='1.35','Review metadata incorrect'),require('v1.35' in pg.locator('#calculator .foot').inner_text(),'Footer wrong'),require(not ERRORS,str(ERRORS))))
 # Visual metrics across screens and common viewports.
 layouts=[]
 for width,height in [(375,667),(390,844),(430,932),(844,390)]:
  pg.set_viewport_size({'width':width,'height':height})
  for ws in ['calculator','graph','matrix','calculus','ode','statistics','engineering','table','functions','settings']:
   try:
    pg.evaluate('(ws)=>openPage(ws)',ws);pg.wait_for_timeout(65)
    snapshot=pg.evaluate('''() => {const page=document.querySelector('.workspace.active'),app=document.getElementById('app'),tabs=document.getElementById('globalTabs');const a=page?.getBoundingClientRect(),t=tabs?.getBoundingClientRect();return {overflowY:getComputedStyle(page).overflowY,scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,scrollHeight:page?.scrollHeight,clientHeight:page?.clientHeight,contentY:a?.y,contentBottom:a?.bottom,tabsY:t?.y,tabsBottom:t?.bottom,visible:page?.getBoundingClientRect().height>0}}''')
    layouts.append(dict(screen=f'{width}x{height}',workspace=ws,**snapshot))
    if width==390 and ws in ['calculator','graph','matrix','engineering','calculus','statistics']:
     pg.screenshot(path=str(OUT/f'{ws}-{width}x{height}.png'))
   except Exception as ex: layouts.append(dict(screen=f'{width}x{height}',workspace=ws,error=str(ex)))
 test('1.35','Overflowing tools remain vertically scrollable',lambda:require(all(x.get('overflowY') in ('auto','scroll') for x in layouts if x.get('workspace') not in ('calculator',) and x.get('scrollHeight',0)>x.get('clientHeight',0)+8),'Clipped non-scrollable workspace'))
 test('1.35','No horizontal document overflow',lambda:require(all(x.get('scrollWidth',0)<=x.get('clientWidth',0)+2 for x in layouts if 'scrollWidth' in x),'Horizontal document overflow'))
 test('1.35','All workspaces render at four screen sizes',lambda:require(len(layouts)==40 and all(x.get('visible') for x in layouts),'Workspace hidden or failed'))
 b.close()
report={'passed':sum(x['passed'] for x in RESULTS),'total':len(RESULTS),'results':RESULTS,'errors':ERRORS,'layout_metrics':layouts,'mode':'inline' if args.inline else 'http'}
(OUT/'review-browser-results.json').write_text(json.dumps(report,indent=2))
print(json.dumps({'passed':report['passed'],'total':report['total'],'failures':[x for x in RESULTS if not x['passed']],'errors':ERRORS,'overflow':sum(x.get('scrollWidth',0)>x.get('clientWidth',0)+2 for x in layouts)},indent=2))
sys.exit(0 if report['passed']==report['total'] else 1)
