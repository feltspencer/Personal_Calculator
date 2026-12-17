"""Local desktop Chromium mobile viewport smoke test. Does not emulate iOS WebKit."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import os, sys, json, re
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2,accept_downloads=True)
    # Network unavailable here: deliberately exercise original basic fallback.
    ctx.route('https://cdnjs.cloudflare.com/**',lambda route:route.abort())
    page=ctx.new_page(); errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='load',timeout=25000)
    page.wait_for_function('typeof window.CalcLabMath!=="undefined"')
    print('PASS startup / shared evaluator',flush=True)
    assert page.evaluate("CalcLabMath.evaluate('2+3*4').value")==14
    assert abs(page.evaluate("CalcLabMath.evaluate('sin(pi/2)').value")-1)<1e-10
    page.evaluate("openPage('calculator');action('CLEAR');insert('x^2');action('SPECIAL');[...document.querySelectorAll('#cowCalcMenu button')].find(b=>b.textContent==='∫ definite').click();document.getElementById('cowCalcLower').value='0';document.getElementById('cowCalcUpper').value='1';document.getElementById('cowCalcRun').click()")
    page.wait_for_function("document.getElementById('cowCalcMessage').textContent.includes('0.333333')",timeout=12000)
    print('PASS worker numerical integral',flush=True)
    page.evaluate("action('SPECIAL');[...document.querySelectorAll('#cowCalcMenu button')].find(b=>b.textContent==='d/dx at point').click();document.getElementById('cowCalcExpression').value='abs(x)';document.getElementById('cowCalcPoint').value='0';document.getElementById('cowCalcRun').click()")
    page.wait_for_function("document.getElementById('cowCalcMessage').textContent.includes('slopes disagree')",timeout=12000)
    print('PASS cusp rejection through UI',flush=True)
    page.evaluate("openPage('ode');document.getElementById('odeSelect').value='custom';document.getElementById('odeSelect').dispatchEvent(new Event('change'));document.getElementById('odeFn').value='y';document.getElementById('odeFn').dispatchEvent(new Event('input'));document.getElementById('y0').value='1';document.getElementById('t0').value='0';document.getElementById('tEnd').value='1';document.getElementById('odeSolve').click()")
    page.wait_for_function("document.getElementById('odeOutput').textContent.includes('2.71828')",timeout=12000)
    print('PASS worker ODE / plotting',flush=True)
    page.evaluate("openPage('calculator');action('SPECIAL');[...document.querySelectorAll('#cowCalcMenu button')].find(b=>b.textContent==='∫ definite').click();document.getElementById('cowCalcExpression').value='cos(131072*pi*x)';document.getElementById('cowCalcRun').click();document.getElementById('cowCalcCancel').click()")
    page.wait_for_function("document.getElementById('cowCalcMessage').textContent.includes('cancelled')")
    print('PASS cancel worker',flush=True)
    page.evaluate("localStorage.setItem('calclab-test-preserve','present')")
    page.wait_for_function("navigator.serviceWorker.controller!==null",timeout=35000)
    ctx.set_offline(True)
    page.reload(wait_until='load',timeout=20000)
    page.wait_for_function('typeof window.CalcLabMath!=="undefined"')
    assert page.evaluate("CalcLabMath.evaluate('6*7').value")==42
    assert page.evaluate("localStorage.getItem('calclab-test-preserve')")=='present'
    page.evaluate("openPage('calculator');action('CLEAR');insert('x^2');action('SPECIAL');[...document.querySelectorAll('#cowCalcMenu button')].find(b=>b.textContent==='∫ definite').click();document.getElementById('cowCalcLower').value='0';document.getElementById('cowCalcUpper').value='1';document.getElementById('cowCalcRun').click()")
    page.wait_for_function("document.getElementById('cowCalcMessage').textContent.includes('0.333333')",timeout=12000)
    print('PASS service worker offline reload / retained storage / offline numerical worker',flush=True)
    page.evaluate("document.getElementById('offlineCheck').click()")
    page.wait_for_function("document.getElementById('offlineOutput').textContent.includes('App files:')")
    diagnostic=page.locator('#offlineOutput').text_content();print(diagnostic,flush=True)
    found=re.search(r'App files: (\d+)/(\d+)',diagnostic);assert found and found[1]==found[2]
    assert not errors,errors
    print('PASS no uncaught page errors',flush=True)
    browser.close()
server.shutdown()
