#!/usr/bin/env python3
"""Cow-culator browser regression: live URL or restricted-environment inlined source.
Usage: python tests/browser_smoke.py --inline
       python tests/browser_smoke.py --url http://127.0.0.1:8765/
Requires: pip install playwright beautifulsoup4; python -m playwright install chromium
"""
import argparse,json,sys,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--inline',action='store_true');parser.add_argument('--url',default='http://127.0.0.1:8765/');parser.add_argument('--output',default='browser-test-artifacts');args=parser.parse_args()
out=ROOT/args.output;out.mkdir(exist_ok=True)

def make_inline():
    soup=BeautifulSoup((ROOT/'index.html').read_text(),'html.parser')
    for link in list(soup.select('link[rel="stylesheet"]')):
        f=ROOT/link.get('href','').split('?')[0]
        if f.is_file():
            el=soup.new_tag('style');el.string=f.read_text();link.replace_with(el)
    for script in list(soup.select('script[src]')):
        f=ROOT/script.get('src','').split('?')[0]
        if f.is_file():
            el=soup.new_tag('script');el.string=f.read_text();script.replace_with(el)
        else: script.decompose()
    # An about:blank document has opaque-origin storage. Provide isolated ephemeral
    # storage only for inline-mode UI tests; live tests use real browser storage.
    pre=soup.new_tag('script')
    pre.string='''const __cowStorage = new Map();Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>__cowStorage.has(k)?__cowStorage.get(k):null,setItem:(k,v)=>__cowStorage.set(k,String(v)),removeItem:k=>__cowStorage.delete(k),clear:()=>__cowStorage.clear()}});'''
    soup.head.insert(0,pre)
    return str(soup)

results=[];errors=[]
def check(name,fn):
    try:
        detail=fn();results.append(dict(name=name,pass_=True,detail=str(detail or 'OK')))
    except Exception as e:
        results.append(dict(name=name,pass_=False,detail=str(e)))

def require(ok,msg):
    if not ok:raise AssertionError(msg)

with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,executable_path=(shutil.which('chromium') or None),args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    page=ctx.new_page();page.on('pageerror',lambda error:errors.append(str(error)))
    if args.inline:page.set_content(make_inline(),wait_until='load',timeout=30000)
    else:page.goto(args.url,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_timeout(450)
    check('No uncaught initialization errors',lambda:require(not errors,errors))
    check('Correct release and footer',lambda:require(page.evaluate("window.CowExperience?.release")=='1.35' and 'v1.35' in page.locator('#calculator .foot').inner_text(),'Release metadata mismatch'))
    check('Keypad rendered',lambda:require(page.locator('#keydeck .key').count()>=35,'Keypad failed to mount'))
    check('Versioned MathML renderer',lambda:require(page.locator('#mathPreview math').count()==1,'MathML missing'))
    def math_test():
        page.evaluate("expr='36^()'; display();")
        require(page.locator('#mathPreview msup').count()==1,'Exponent must render as superscript')
        require(page.locator('#mathPreview .math-hole').count()==1,'Empty exponent slot not visible')
        require(page.locator('#expression').is_visible(),'Source editing fallback should remain available')
        require(page.locator('#calcMathTools button:visible').count()==2,'Only two contextual slot-navigation buttons should appear')
        pv=page.locator('#mathPreview').bounding_box();lcd=page.locator('.lcd').bounding_box()
        require(pv['y']>=lcd['y'] and pv['y']+pv['height']<=lcd['y']+lcd['height']+2,'Equation preview outside LCD')
        page.evaluate("expr='(x^2+1)/(x-3)'; display();")
        require(page.locator('#mathPreview mfrac').count()==1,'Fraction was not displayed with MathML')
        page.screenshot(path=str(out/'math-preview.png'))
    check('Fractions and exponents visibly formatted, slot buttons contextual',math_test)
    def drawer_test():
        page.evaluate("expr='';display();")
        require(page.locator('#calcMathTools button:visible').count()==0,'Unused slot controls occupy the page')
        old=page.locator('#keydeck').bounding_box()
        page.locator('#cowFunctionsTrigger').click()
        require(page.locator('#cowFunctionsDialog').evaluate('(e)=>e.open'),'Function sheet not opened')
        require(page.locator('.cow-function-section').count()==4,'Expected all four visible function sections')
        require(page.locator('.cow-context-keys button').count()==17,'Expected all function buttons without switching category')
        require(page.locator('.cow-context-picks').count()==0,'Old category switching tabs should be removed')
        require(page.locator('.cow-sheet-close svg').count()==1,'Close button must use a clear X symbol')
        new=page.locator('#keydeck').bounding_box()
        require(abs(old['y']-new['y'])<1 and abs(old['height']-new['height'])<1,'Opening sheet shifts keypad')
        page.screenshot(path=str(out/'functions-open.png'))
        page.locator('.cow-sheet-close').click()
        require(not page.locator('#cowFunctionsDialog').evaluate('(e)=>e.open'),'Function sheet cannot close')
    check('More functions overlay does not shift keypad',drawer_test)
    def undo_test():
        undo=page.locator('#calcUndo');redo=page.locator('#calcRedo')
        require(undo.locator('svg').count()==1 and redo.locator('svg').count()==1,'Missing editing icons')
        require('Undo' in undo.get_attribute('aria-label') and 'Redo' in redo.get_attribute('aria-label'),'Missing accessible names')
    check('Undo and redo use distinct SVG icons',undo_test)
    def unit_test():
        page.evaluate("openPage('engineering')")
        require(page.locator('.cow-unit-panel').count()==1,'New converter missing')
        page.locator('.cow-unit-panel select').nth(0).select_option('Pressure')
        page.locator('.cow-unit-panel select').nth(1).select_option('psi')
        page.locator('.cow-unit-panel select').nth(2).select_option('Pa')
        page.locator('.cow-unit-panel input[aria-label="Amount to convert"]').fill('1')
        val=float(page.locator('.cow-unit-result').get_attribute('data-value'))
        require(abs(val-6894.757293168)<1e-5,f'Unit conversion wrong {val}')
        page.locator('.cow-swap').click(force=True)
        require(page.locator('.cow-unit-result').get_attribute('data-value') is not None,'Swap conversion failed')
    check('Unit conversion remained operational',unit_test)
    page.evaluate("openPage('calculator');expr='x^2+1';display()")
    def transfer_test():
        page.locator('#cowFunctionsTrigger').click(); page.locator('.cow-transfer summary').click()
        page.locator('.cow-transfer-choices button').first.click()
        require(page.evaluate('page')=='graph','Transfer did not open graph: '+page.locator('.cow-transfer-status').inner_text())
        require(page.evaluate("functionStore.some(f=>f.expr==='x^2+1')"),'Transfer did not retain expression')
    check('Expression transfer to graph',transfer_test)
    page.evaluate("openPage('calculator')")
    page.screenshot(path=str(out/'main-calculator.png'))
    b.close()
report={'mode':'inline' if args.inline else 'live URL','url':None if args.inline else args.url,'results':[{'name':x['name'],'pass':x['pass_'],'detail':x['detail']} for x in results],'passed':sum(x['pass_'] for x in results),'total':len(results),'page_errors':errors}
(out/'browser-test-results.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
if report['passed']!=report['total']:sys.exit(1)
