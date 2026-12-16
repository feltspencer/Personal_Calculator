from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
base=Path(__file__).parent
s=BeautifulSoup((base/'index.html').read_text(),'html.parser')
for link in list(s.find_all('link')):
 if link.get('href')=='ui11.css':
  tag=s.new_tag('style');tag.string=(base/'ui11.css').read_text();link.replace_with(tag)
for tag in list(s.find_all('script')):
 src=tag.get('src')
 if src and src.startswith('http'):tag.decompose()
 elif src:
  del tag['src'];tag.string=(base/src).read_text()
html=str(s)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--no-proxy-server'])
 for width,height in [(390,844),(375,667),(430,932)]:
  pg=b.new_page(viewport={'width':width,'height':height},device_scale_factor=2,is_mobile=True,has_touch=True)
  pg.evaluate("Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem(){return null},setItem(){},removeItem(){}}})")
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.set_content(html,wait_until='domcontentloaded')
  pg.wait_for_timeout(100)
  geo=pg.evaluate('''()=>{const a=document.querySelector('#app'),keys=document.querySelector('#keydeck'),doc=document.documentElement;return {windowH:innerHeight,appH:a.getBoundingClientRect().height,deckH:keys.getBoundingClientRect().height,buttonCount:keys.children.length,scrollWidth:doc.scrollWidth,screenWidth:innerWidth}}''')
  assert not errors, errors
  assert geo['scrollWidth']<=geo['screenWidth']+1,geo
  assert geo['buttonCount']==40,geo
  assert geo['deckH']>180,geo
  pg.evaluate("action('CLEAR'); action('2'); action('+'); action('3'); action('×'); action('4'); action('ENTER')")
  assert pg.locator('#answer').inner_text()=='14',pg.locator('#answer').inner_text()
  pg.evaluate("action('CLEAR');action('sin');action('π');action('÷');action('2');action(')');action('ENTER')")
  assert float(pg.locator('#answer').inner_text())==1.0,pg.locator('#answer').inner_text()
  pg.locator('#openSettings').click();assert pg.locator('#numberSettings').is_visible();pg.locator('#closeUtility').click()
  pg.locator('#quickHistory').click();pg.locator('#closeUtility').click()
  pg.locator('#openSettings').click();assert pg.locator('#numberSettings').is_visible();pg.locator('#closeUtility').click()
  pg.locator('#menu').click();pg.locator('#drawer [data-page=functions]').click();pg.wait_for_timeout(230)
  assert pg.locator('#fnKeypad button').count()==40
  # set Y1 = x^2 via custom shared editor (no input focus)
  pg.locator('#fnKeypad button').filter(has_text='CLEAR').first.click()
  pg.locator('#fnKeypad button').filter(has_text='x').first.click()
  pg.locator('#fnKeypad button').filter(has_text='^').first.click()
  pg.locator('#fnKeypad button').filter(has_text='2').first.click()
  assert pg.locator('#functionEditor .fn-field').first.inner_text()=='x^2',pg.locator('#functionEditor .fn-field').first.inner_text()
  pg.locator('#functionsDone').click()
  pg.locator('#menu').click();pg.locator('#drawer [data-page=table]').click()
  assert pg.locator('.table-grid tbody tr').count()==15
  # default first row is x=-3, so x squared -> 9
  assert pg.locator('.table-grid tbody tr').first.locator('td').nth(1).inner_text()=='9'
  pg.locator('#menu').click();pg.locator('#drawer [data-page=graph]').click()
  assert pg.locator('#graphCanvas').is_visible()
  assert 'ERROR' not in pg.locator('#graphInfo').inner_text(),pg.locator('#graphInfo').inner_text()
  pg.locator('#graph details.graph-details summary').click()
  assert pg.locator('#traceStep').is_visible()
  print(f'PASS viewport {width}x{height}: calculator, custom function editor, table, graph, settings; geometry={geo}')
  pg.close()
 b.close()
