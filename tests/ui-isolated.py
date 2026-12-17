"""Isolated real Chromium DOM/CSS regression. Real Blob-based numerical workers; native SymPy bridge. No live HTTP, service worker or Pyodide transport.
Local assets are inlined (ES modules become data imports) and localStorage is simulated.
Run: python3 -m pip install playwright beautifulsoup4; playwright install chromium;
then python3 tests/ui-isolated.py. Uses CHROMIUM env var if set.
"""
from pathlib import Path
from bs4 import BeautifulSoup as B
from playwright.sync_api import sync_playwright
import re,base64,os,shutil
root=Path(__file__).resolve().parents[1]
s=B((root/'index.html').read_text(),'html.parser')
for link in s.find_all('link',rel='stylesheet'):
    tag=s.new_tag('style');tag.string=(root/link['href'].split('?')[0]).read_text();link.replace_with(tag)
def module_source(file):
    source=file.read_text()
    def dependency(match):
        child=(file.parent/match[2].split('?')[0]).resolve()
        return match[1]+module_url(child)+match[3]
    return re.sub(r"(from\s+['\"])(\.[^'\"]+)(['\"])",dependency,source)
def module_url(file):return 'data:text/javascript;base64,'+base64.b64encode(module_source(file).encode()).decode()
for script in s.find_all('script'):
    if not script.get('src'):continue
    f=root/script['src'].split('?')[0]
    if not f.is_file():script.decompose();continue # CDN deliberately unavailable: basic math fallback
    if script.get('type')=='module':script.string=module_source(f)
    else:script.string=f.read_text()
    del script['src']
    script.attrs.pop('defer',None)
shim=s.new_tag('script');shim.string="""Object.defineProperty(window,'localStorage',{value:new class {constructor(){this.m=new Map()}get length(){return this.m.size}key(i){return [...this.m.keys()][i]??null}getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}});""";s.head.insert(0,shim)
with sync_playwright() as p:
    exe=os.environ.get('CHROMIUM') or shutil.which('chromium')
    browser=p.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[];page.on('pageerror',lambda e:errors.append(e.stack))
    page.set_content(str(s),wait_until='load')
    page.wait_for_function("typeof CowVariables==='object' && !!document.querySelector('#cowStartupStatus')")
    assert not errors,errors
    assert 'Startup checks passed' in page.locator('#cowStartupStatus').text_content(), page.locator('#cowStartupStatus').text_content()
    print('PASS classic scripts, engineering ES modules and startup checks')
    assert page.locator('#globalTabs button svg').count()==5
    assert page.locator('#calcUndo').inner_text()=='UNDO' and page.locator('#calcRedo').inner_text()=='REDO'
    assert page.locator('#calcUndo').is_disabled() and page.locator('#calcRedo').is_disabled()
    for target in ['graph','math','engineering','settings','calculator']:
        page.locator(f'#globalTabs button[data-root={target}]').click()
        assert page.locator('.workspace.active').get_attribute('id')==target
        assert page.locator('#globalTabs button.active').get_attribute('data-root')==target
    print('PASS five visible navigation icons, navigation and selected state')
    page.evaluate("action('CLEAR');action('1');action('2');action('3');CalcLabEditCursor.setPosition(1);action('4')")
    assert page.evaluate('[expr,CalcLabEditCursor.position()]')==['1423',2]
    page.locator('#calcUndo').click();assert page.evaluate('[expr,CalcLabEditCursor.position()]')==['123',1]
    page.locator('#calcRedo').click();assert page.evaluate('[expr,CalcLabEditCursor.position()]')==['1423',2]
    page.locator('#calcUndo').click();page.evaluate("action('5')");assert page.evaluate('expr')=='1523';assert page.locator('#calcRedo').is_disabled()
    page.evaluate("action('CLEAR');action('1');action('2');action('3');CalcLabEditCursor.setPosition(1);action('x²')")
    assert page.evaluate('[expr,CalcLabEditCursor.position()]')==['1^223',3]
    print('PASS cursor insertion, undo, redo, multi-character tokens and invalidation after new edit')
    page.evaluate("action('CLEAR')")
    for face in ['2','+','3','×','4','ENTER']:
        page.locator('#keydeck .key').filter(has=page.locator('.face',has_text=re.compile('^'+re.escape(face)+'$'))).click()
    assert page.evaluate('ans')==14,page.evaluate("[expr,ans,document.getElementById('status').textContent]")
    print('PASS actual calculator button/action arithmetic')
    def pad_fill(selector,value):
        page.locator(selector).click()
        assert page.locator('#cowInputPad').is_visible(),selector
        page.locator('#cowInputPad [data-pad=CLEAR]').click()
        for char in value:
            name={'-':'−'}.get(char,char)
            page.locator('#cowInputKeys button').filter(has_text=re.compile('^'+re.escape(name)+'$')).click()
        page.locator('#cowInputPad [data-pad=DONE]').click()
        assert not page.locator('#cowInputPad').is_visible()
    def key(face):
        page.locator('#keydeck .key').filter(has=page.locator('.face',has_text=re.compile('^'+re.escape(face)+'$'))).click()
    faces=page.locator('#keydeck .face').all_text_contents();assert len(faces)==len(set(faces))==40
    assert not set(faces)&{'M','M+','M-','^','sqrt'}
    assert faces.count('√')==faces.count('xʸ')==1
    mode=page.evaluate('rad');key('RAD' if mode else 'DEG');assert page.evaluate('rad')!=mode;key('DEG' if mode else 'RAD');assert page.evaluate('rad')==mode
    page.evaluate("action('CLEAR');insert('3+2')");key('STO');page.locator('#cowCalcLetters button').filter(has_text=re.compile('^x$')).click()
    assert page.evaluate('CowVariables.scope().x')==5
    page.evaluate("action('CLEAR')");key('x');key('xʸ');key('2');key('ENTER');assert page.evaluate('ans')==25
    key('STO');page.locator('#cowCalcLetters button').filter(has_text=re.compile('^A$')).click();assert page.evaluate('CowVariables.scope().A')==25
    page.evaluate("action('CLEAR')");key('ALPHA');page.locator('#cowCalcLetters button').filter(has_text=re.compile('^A = 25$')).click();key('ENTER');assert page.evaluate('ans')==25
    assert page.evaluate("JSON.parse(localStorage.getItem('cow-variables-v1')).x")==5
    print('PASS unique main keypad, direct RAD/DEG toggle, STO and ALPHA variable evaluation and persistence')
    page.evaluate("action('CLEAR');insert('x^2')");key('SPECIAL');assert not set(page.locator('#cowCalcMenu button').all_text_contents())&{'sin','cos','tan','√','^'}
    page.get_by_role('button',name='∫ definite',exact=True).click();assert page.locator('#cowCalcExpression').input_value()=='x^2'
    # Browser UI contract tested with a deterministic worker response; actual worker code tested separately in VM.
    page.evaluate("window.realCowNumericRun=CowNumeric.run;window.CowNumeric.run=async job=>{window.lastCalcJob=job;return {value:1/3,error:1e-12}}")
    page.locator('#cowCalcRun').click();page.wait_for_function("Math.abs(ans-1/3)<1e-12")
    assert page.evaluate('lastCalcJob.operation')=='integrate';assert page.evaluate('JSON.parse(lastCalcJob.scopeJSON).x')==5
    page.locator('#cowCalcUse').click();assert page.evaluate('expr')=='Ans';assert abs(page.evaluate('ans')-1/3)<1e-12
    page.evaluate("openPage('calculus')");assert not page.locator('#integrate').is_visible();assert not page.locator('#deriveAt').is_visible();assert not page.locator('#derive').is_visible();assert not page.locator('#casRun').is_visible();assert page.locator('#calculus .cow-symbolic-keypad').is_visible()
    print('PASS numerical panel job/Ans contract and symbolic-only Math calculus interface')
    page.evaluate("openPage('calculator')")

    page.evaluate("openPage('functions');CalcLab17.edit(0);CalcLab17.key('CLEAR');CalcLab17.key('x');CalcLab17.key('^');CalcLab17.key('2');CalcLab17.key('UNDO');CalcLab17.key('REDO')")
    assert page.evaluate('CalcLab17.draft()')=='x^2', (page.evaluate('CalcLab17.draft()'),errors);assert page.evaluate('CalcLab17.commit()')
    assert page.evaluate("CalcLabMath.evaluate('f(3)').value")==9
    print('PASS function editor undo/redo, save and shared evaluator')
    page.evaluate("openPage('calculator');action('CLEAR')")
    key('2ND');key('ʸ√x');assert page.evaluate('[expr,CalcLabEditCursor.position()]')==['nthRoot(,)',8]
    assert page.locator('#mathPreview mroot').count()==1
    key('8');key('1');page.locator('#editRight').click();key('4');key('ENTER');assert abs(page.evaluate('ans')-3)<1e-12
    assert page.locator('#mathPreview mroot').count()==1
    page.evaluate("openPage('functions');CalcLab17.edit(2)")
    page.locator('#cl17Clear').click();page.locator('[data-cl17-layer=functions]').click()
    assert page.locator('.cl17-trig').count()==page.locator('.cl17-inverse').count()==page.locator('.cl17-hyperbolic').count()==3
    page.locator('#cl17Keys [data-key=NTHROOT]').click();assert page.evaluate('CalcLab17.draft()')=='nthRoot(,)'
    assert page.locator('#cl17Math mroot').count()==1
    page.locator('[data-cl17-layer=numbers]').click();page.locator('#cl17Keys [data-key="8"]').click();page.locator('#cl17Keys [data-key="1"]').click();page.locator('[data-cl17-command="▶"]').click();page.locator('#cl17Keys [data-key="4"]').click()
    assert page.evaluate('CalcLab17.draft()')=='nthRoot(81,4)'
    page.locator('[data-cl17-command=DEL]').click();assert page.evaluate('CalcLab17.draft()')=='nthRoot(81,)'
    page.locator('[data-cl17-command=UNDO]').click();assert page.evaluate('CalcLab17.draft()')=='nthRoot(81,4)'
    page.locator('#cl17Clear').click();assert page.evaluate('CalcLab17.draft()')==''
    page.locator('[data-cl17-command=UNDO]').click();assert page.evaluate('CalcLab17.draft()')=='nthRoot(81,4)'
    assert page.evaluate('CalcLab17.commit()');assert page.evaluate("CalcLabMath.evaluate('h(3)').value")==3
    page.evaluate("functionStore[2].enabled=false;saveFunctions()")
    print('PASS nth-root keypad template and MathML in both editors; color groups; DEL/CLEAR/undo')
    page.evaluate("CowTable.fromTrace(2)")
    assert page.locator('#tableOutput tbody tr').count()==1
    assert page.evaluate('CowTable.rows()[1][1]')==4
    assert page.evaluate('CowTable.state().start')==-3 and page.evaluate('CowTable.state().end')==11
    page.locator('#tableOutput tbody tr td:first-child button').click();page.get_by_role('button',name='EDIT X / PARAMETER').click();page.get_by_role('button',name='REMOVE ROW').click()
    page.locator('#table .cow-table-modes button').filter(has_text=re.compile('^AUTO$')).click()
    print('PASS connected table and CSV data source')
    page.evaluate("openPage('engineering');document.getElementById('cowVarName').value='v_R';document.getElementById('cowVarValue').value='1000';document.getElementById('cowVarSave').click();document.getElementById('cowSheetRun').click()")
    assert page.evaluate("CalcLabMath.evaluate('v_R*2').value")==2000
    assert 'v_tau' in page.locator('#cowSheetOut').text_content(),page.locator('#cowSheetOut').text_content()
    print('PASS saved engineering variables and worksheet through UI')
    page.evaluate("document.getElementById('cowVectorRun').click();document.getElementById('cowPhasorRun').click();document.getElementById('cowBodeRun').click();document.getElementById('cowUncertaintyRun').click();document.getElementById('cowSystemRun').click()")
    for id in ['cowVectorOut','cowPhasorOut','cowBodeOut','cowUncertaintyOut','cowSystemOut']:
        text=page.locator('#'+id).text_content();assert text and not text.startswith('ERROR'),(id,text)
    print('PASS vector, phasor, Bode, uncertainty and nonlinear workspace handlers')
    page.evaluate("openPage('calculator')")
    # Modal overlays: background geometry unchanged, close by action, backdrop, Escape and cancel.
    page.evaluate("action('CLEAR');insert('x^2')")
    before=page.locator('#keydeck').bounding_box();key('SPECIAL')
    assert page.evaluate("document.querySelector('#cowCalcTools').matches(':modal')")
    assert page.locator('#keydeck').bounding_box()==before
    assert page.locator('.transfer-tools').count()==0
    assert page.locator('#calculator button[aria-label=PREV], #calculator button[aria-label=NEXT]').count()==0
    page.get_by_role('button',name='Use expression in…',exact=True).click()
    page.get_by_role('button',name='Graph expression',exact=True).click()
    assert page.evaluate('page')=='graph' and not page.locator('#cowCalcTools').is_visible()
    page.evaluate("openPage('calculator')");key('SPECIAL');page.get_by_role('button',name='Use expression in…',exact=True).click();page.get_by_role('button',name='Table of values',exact=True).click()
    assert page.evaluate('page')=='table' and not page.locator('#cowCalcTools').is_visible()
    page.evaluate("openPage('calculator')");key('SPECIAL');page.get_by_role('button',name='Use expression in…',exact=True).click();page.get_by_role('button',name='Symbolic calculus',exact=True).click()
    assert page.evaluate('page')=='calculus' and not page.locator('#cowCalcTools').is_visible()
    page.evaluate("openPage('calculator');action('CLEAR')");key('SPECIAL');page.get_by_role('button',name='Use expression in…',exact=True).click();page.get_by_role('button',name='Graph expression',exact=True).click()
    assert page.locator('#cowCalcTools').is_visible() and 'Enter an expression' in page.locator('#cowCalcMessage').text_content()
    page.keyboard.press('Escape');assert not page.locator('#cowCalcTools').is_visible()
    key('SPECIAL');page.mouse.click(2,2);assert not page.locator('#cowCalcTools').is_visible()
    key('SPECIAL');page.get_by_role('button',name='a/b fraction',exact=True).click();assert page.evaluate('[expr,CalcLabEditCursor.position()]')==['()/()',1]
    key('1');page.locator('#editRight').click();page.locator('#editRight').click();page.locator('#editRight').click();key('2');key('ENTER');assert page.evaluate('ans')==.5
    key('SPECIAL');page.get_by_role('button',name='∫ definite',exact=True).click();page.locator('#cowCalcCancel').click();assert not page.locator('#cowCalcTools').is_visible()
    print('PASS modal layout, backdrop/Escape/cancel, transfer destinations and fraction editing without slot buttons')
    page.evaluate("action('CLEAR');insert('x^2+3x')")
    assert page.locator('#mathPreview msup').count()==1 and page.locator('#mathPreview mtext').count()==0
    page.evaluate("action('CLEAR');insert('(1/2)/(3/4)')")
    for w,h in [(320,568),(375,667),(390,844),(430,932),(844,390)]:
        page.set_viewport_size({'width':w,'height':h})
        for tab in ['calculator','engineering','settings','graph','math']:
            page.evaluate('(id)=>openPage(id)',tab)
            r=page.locator('#globalTabs').bounding_box();assert r['y']>=0 and r['y']+r['height']<=h+1,(w,h,tab,r)
            assert page.locator('#globalTabs button').count()==5
        page.evaluate("openPage('calculator')")
        assert page.evaluate("""()=>{const deck=document.querySelector('#keydeck'),last=deck.lastElementChild.getBoundingClientRect(),foot=document.querySelector('#calculator .foot').getBoundingClientRect();return getComputedStyle(document.querySelector('#calculator .foot')).display==='none'||last.bottom<=foot.top+1}"""),(w,h,page.evaluate("[document.querySelector('#keydeck').lastElementChild.getBoundingClientRect().bottom,document.querySelector('#calculator .foot').getBoundingClientRect().top]"))
        assert page.evaluate("(()=>{const p=document.querySelector('#mathPreview'),m=p.querySelector('math');const a=p.getBoundingClientRect(),b=m.getBoundingClientRect();return b.top>=a.top-1&&b.bottom<=a.bottom+1})()"),(w,h,page.evaluate("[document.querySelector('#mathPreview').getBoundingClientRect().toJSON(),document.querySelector('#mathPreview math').getBoundingClientRect().toJSON()]"))
        assert page.evaluate("(()=>{const k=document.querySelector('#keydeck button:last-child').getBoundingClientRect(),n=document.querySelector('#globalTabs').getBoundingClientRect();return k.bottom<=n.top+1&&k.height>15&&document.querySelector('#calculator').scrollTop===0})()"),(w,h)
        r=page.locator('#globalTabs').bounding_box();assert r['y']+r['height']<=h+1
    print('PASS five viewport sizes, all five workspaces; all keypad keys and nested fraction notation visible without workspace scrolling')
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("functionStore.forEach((f,i)=>{f.expr=i===0?'x^2-1':i===1?'x+1':'';f.enabled=i<2});saveFunctions();openPage('graph');GraphUI.setBounds({xmin:-4,xmax:4,ymin:-4,ymax:8});GraphUI.draw()")
    assert page.locator('#graphLegend button').count()==2
    assert page.evaluate('CalcLab14Graph.lastDraw.series')==2
    page.get_by_role('button',name='Window',exact=True).click()
    assert page.locator('#graphSheet').is_visible()
    pad_fill('#graphDraftxmin','10');page.get_by_role('button',name='Apply window').click()
    assert 'Minimum' in page.locator('#graphWindowStatus').text_content()
    pad_fill('#graphDraftxmin','-5');page.get_by_role('button',name='Apply window').click()
    assert page.evaluate('GraphUI.bounds.xmin')==-5 and not page.locator('#graphSheet').is_visible()
    print('PASS graph window overlay, invalid range rejection and exact apply')
    page.get_by_role('button',name='Analyze',exact=True).click();page.locator('#activeFn').select_option('0');page.locator('#graphAnalysisType').select_option('zero');page.locator('#graphAnalyze').click()
    assert page.locator('#graphAnalysisResults button').count()==2
    page.locator('#graphAnalysisResults button').first.click();assert not page.locator('#graphSheet').is_visible();assert abs(abs(page.evaluate('GraphUI.traceX'))-1)<1e-6
    page.get_by_role('button',name='Go to…',exact=True).click();pad_fill('#graphTraceExact','2');page.get_by_role('button',name='Go to value').click()
    assert abs(page.evaluate('CalcLab14Graph.lastDraw.trace.y')-3)<1e-8
    print('PASS root analysis, result selection and exact tracing')
    page.get_by_role('button',name='Functions',exact=True).click();page.get_by_role('button',name='Show Y2 on graph and table').click();assert page.evaluate('GraphUI.series.length')==1
    page.get_by_role('button',name='Show Y2 on graph and table').click();assert page.evaluate('GraphUI.series.length')==2
    page.keyboard.press('Escape');assert not page.locator('#graphSheet').is_visible()
    print('PASS graph function visibility overlay and dismissal')
    page.evaluate("GraphUI.compile();GraphUI.annotation={key:GraphUI.compileKey,index:0,operation:'derivative',x:2,value:4};GraphUI.draw()")
    assert 'Slope Y1' in page.locator('#graphInfo').text_content()
    page.evaluate("functionStore[0].expr='x^3';saveFunctions();GraphUI.draw()")
    assert page.evaluate('GraphUI.annotation===null')
    print('PASS plot annotation and stale-result invalidation')
    for w,h in [(320,568),(375,667),(390,844),(430,932),(844,390)]:
        page.set_viewport_size({'width':w,'height':h});page.evaluate("openPage('graph');GraphUI.draw()")
        r=page.locator('#graphCanvas').bounding_box();assert r['height']>90 and r['width']>100,(w,h,r)
        assert page.evaluate("document.querySelector('#graph').scrollHeight<=document.querySelector('#graph').clientHeight+2"),(w,h)
    print('PASS plot viewport fit at five screen sizes')
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("openPage('table')")
    page.locator('#table .cow-table-nav button').filter(has_text=re.compile('^Range$')).click()
    pad_fill('#tableStart','0');pad_fill('#cowTableEnd','20');pad_fill('#tableStep','1')
    page.get_by_role('button',name='APPLY RANGE',exact=True).click()
    assert page.evaluate('CowTable.rows().length')==22
    assert page.locator('#tableOutput tbody tr').count()==15
    page.locator('#tableNext').click();assert page.locator('#tableOutput tbody tr').count()==6
    assert page.locator('#tableNext').is_disabled()
    page.locator('#tablePrev').click();assert page.locator('#tablePrev').is_disabled()
    page.locator('#table .cow-table-nav button').filter(has_text=re.compile('^Range$')).click()
    pad_fill('#tableStep','0');page.get_by_role('button',name='APPLY RANGE',exact=True).click()
    assert 'nonzero' in page.locator('#cowTableSheet').text_content()
    page.locator('#cowTableSheet header button').click();assert page.evaluate('CowTable.state().step')==1
    print('PASS finite table range, paging, full CSV data and transactional invalid-range rejection')
    page.locator('#table .cow-table-modes button').filter(has_text=re.compile('^ASK$')).click()
    assert page.locator('#tableOutput tbody tr').count()==0
    page.get_by_role('button',name='ADD VALUE',exact=True).click();pad_fill('#cowTableAsk','2.5');page.locator('#cowTableSheet').get_by_role('button',name='ADD VALUE',exact=True).click()
    assert page.evaluate('CowTable.rows()[1][0]')==2.5
    assert page.evaluate('CowTable.rows()[1][1]')==15.625
    page.locator('#tableOutput tbody tr td:nth-child(2) button').click()
    assert '15.625' in page.locator('#cowTableSheet').text_content()
    page.get_by_role('button',name='EDIT X / PARAMETER').click();pad_fill('#cowTableAsk','3');page.get_by_role('button',name='UPDATE VALUE').click()
    assert page.evaluate('CowTable.rows()[1][1]')==27
    page.locator('#tableOutput tbody tr td:nth-child(2) button').click();page.get_by_role('button',name='TRACE ON GRAPH').click()
    assert page.evaluate('GraphUI.traceX')==3 and page.evaluate('page')=='graph'
    page.evaluate('CowTable.fromTrace(4)');assert page.evaluate('CowTable.state().manual')==[3,4]
    page.locator('#tableOutput tbody tr').last.locator('button').first.click();page.get_by_role('button',name='EDIT X / PARAMETER').click();page.get_by_role('button',name='REMOVE ROW').click()
    assert page.evaluate('CowTable.state().manual')==[3]
    assert page.evaluate("JSON.parse(localStorage.getItem('cow-table-view-v1')).manual[0]")==3
    print('PASS ASK mode, cell precision, manual row editing/removal, graph trace and persistence')
    page.evaluate("functionStore[0].expr='1/x';saveFunctions();CowTable.fromTrace(0)")
    assert page.evaluate('CowTable.rows().at(-1)[1]') is None
    page.evaluate("functionStore[0].expr='2';saveFunctions();CalcLab14Graph.setMode('polar');generateTable()")
    assert page.evaluate('CowTable.rows()[0][0]')=='θ (rad)'
    assert page.evaluate('CowTable.rows().at(-1).slice(1,4)')==[2,2,0]
    page.evaluate("CalcLab14Graph.setMode('parametric');functionStore[0].expr='t|t^2';saveFunctions();generateTable()")
    assert page.evaluate('CowTable.rows()[0][0]')=='t'
    assert page.evaluate('CowTable.rows()[1].slice(1,3)')==[3,9]
    page.evaluate("CalcLab14Graph.setMode('cartesian');openPage('engineering')")
    print('PASS table undefined values, polar and parametric coordinate columns')
    # Text entry through the app's own keyboard; no browser keyboard or fill().
    page.evaluate("document.querySelector('#cowVarName').closest('details').open=true")
    page.locator('#cowVarName').click();page.locator('#cowInputPad [data-pad=CLEAR]').click();page.locator('#cowInputPad [data-pad="layer:letters"]').click()
    for char in 'v_test':page.locator('#cowInputKeys button').filter(has_text=re.compile('^'+re.escape(char)+'$')).click()
    page.locator('#cowInputPad [data-pad=DONE]').click();assert page.locator('#cowVarName').input_value()=='v_test'
    page.locator('#cowVarName').click();page.locator('#cowInputPad [data-pad=CLEAR]').click();page.locator('#cowInputPad [data-pad=CANCEL]').click();assert page.locator('#cowVarName').input_value()=='v_test'
    assert page.evaluate("[...document.querySelectorAll('input:not([type]),input[type=text],input[type=number],textarea')].every(e=>e.readOnly)"),page.evaluate("[...document.querySelectorAll('input:not([type]),input[type=text],input[type=number],textarea')].filter(e=>!e.readOnly).map(e=>e.outerHTML)")
    page.evaluate("let extraInput=document.createElement('input');extraInput.id='lateInput';document.body.append(extraInput)")
    page.wait_for_function("document.getElementById('lateInput').readOnly && document.getElementById('lateInput').inputMode==='none'")
    page.evaluate("document.getElementById('lateInput').remove()")
    print('PASS application-wide readonly input audit, dynamic fields, alphabetic custom pad, and cancel')
    for w,h in [(320,568),(375,667),(390,844),(430,932),(844,390)]:
        page.set_viewport_size({'width':w,'height':h});page.evaluate("openPage('table')")
        assert page.evaluate("document.querySelector('#table').scrollHeight<=document.querySelector('#table').clientHeight+2"),(w,h)
        assert page.locator('#tableOutput').bounding_box()['height']>40,(w,h)
        page.locator('#table .cow-table-nav button').filter(has_text=re.compile('^Range$')).click()
        page.locator('#tableStart').click();assert page.locator('#cowInputPad').is_visible()
        assert page.locator('#cowInputPad [data-pad=DONE]').is_visible()
        page.locator('#cowInputPad [data-pad=CANCEL]').click();page.locator('#cowTableSheet header button').click()
    print('PASS table workspace and nested keypad at five viewport sizes')
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("functionStore[0].expr='x^2';saveFunctions();openPage('graph');GraphUI.trace=true;GraphUI.traceX=2;GraphUI.draw()")
    page.get_by_role('button',name='Send trace point to table').click()
    assert page.evaluate('page')=='table' and page.evaluate('CowTable.state().manual.includes(2)')
    assert page.evaluate('CowTable.state().start')==0 and page.evaluate('CowTable.state().end')==20
    page.evaluate('CowTable.fromTrace(2)');assert page.evaluate('CowTable.state().manual.filter(x=>x===2).length')==1
    assert page.locator('#tableOutput tbody td:first-child button').first.evaluate('(e)=>getComputedStyle(e).color')=='rgb(239, 244, 244)'
    assert page.locator('#tableOutput tbody td:nth-child(2) button').first.evaluate('(e)=>getComputedStyle(e).color')=='rgb(23, 54, 46)'
    page.get_by_role('button',name='Tools…').click();assert page.locator('#cowTableCSV').is_visible();page.locator('#cowTableSheet header button').click()
    page.locator('#table .cow-table-nav button').filter(has_text=re.compile('^Range$')).click();page.locator('#tableStart').click()
    assert page.locator('#cowInputKeys [data-pad="7"]').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(232, 235, 226)'
    assert page.locator('#cowInputPad [data-pad="CLEAR"]').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgb(118, 83, 62)'
    page.locator('#cowInputPad [data-pad=CANCEL]').click();page.locator('#cowTableSheet header button').click()
    print('PASS trace transfer preserves AUTO range and deduplicates ASK; table cell contrast and keypad palette; tools overlay')
    page.evaluate("functionStore.forEach(f=>f.enabled=false);saveFunctions();generateTable()")
    assert page.locator('#tableOutput thead th').count()==1
    assert 'No function columns' in page.locator('#tableLegend').text_content()
    page.locator('#tableOutput tbody td:first-child button').first.click();assert page.get_by_role('button',name='TRACE ON GRAPH').is_disabled()
    page.locator('#cowTableSheet header button').click()
    print('PASS empty function selection remains usable and invalid graph transfer disabled')
    # 2.1.5: selector rows, view alignment and pi entry using real keypad clicks.
    page.evaluate("functionStore.forEach((f,i)=>{f.expr=i===0?'x^2':i===1?'x+1':'';f.enabled=i===0});tableVisible=[true,true,true,true,true,true];saveFunctions();openPage('graph')")
    assert page.locator('#graph .plot-nav button').all_text_contents()==['Functions','Table','Window','Analyze']
    assert 'Cartesian' in page.locator('#graph .plot-title strong').text_content()
    page.locator('#graph .plot-nav button').nth(1).click()
    assert page.locator('#table .cow-table-nav button').all_text_contents()==['Functions','Graph','Range','Tools…']
    assert 'Cartesian' in page.locator('#table .cow-table-top strong').text_content()
    page.locator('#table .cow-table-modes button').filter(has_text=re.compile('^AUTO$')).click()
    assert page.get_by_role('button',name='Range',exact=True).count()==1
    assert not page.locator('#table .cow-table-footer').get_by_role('button',name='ADD VALUE').is_visible()
    page.locator('#table .cow-table-nav button').first.click()
    assert page.locator('#tableChoose .cow-column-row').count()==6
    assert 'Hidden on graph' in page.locator('#tableChoose .cow-column-row').nth(1).text_content()
    page.get_by_role('button',name='Show Y2 in table').click()
    assert page.evaluate('functionStore[1].enabled') and page.evaluate('CowTable.rows()[0].includes("Y2")')
    page.get_by_role('button',name='Hide Y2 in table').click()
    assert page.evaluate('functionStore[1].enabled') and not page.evaluate('CowTable.rows()[0].includes("Y2")')
    page.get_by_role('button',name='Edit Y2: x+1').click()
    assert page.evaluate('page')=='functions' and page.evaluate('CalcLab17.draft()')=='x+1'
    page.evaluate("openPage('table')")
    print('PASS matching navigation, single Range button, full function selector, separate table visibility and direct editor')
    page.get_by_role('button',name='Mode',exact=True).click()
    page.locator('#cowTableSheet').get_by_role('button',name='Polar',exact=True).click()
    assert page.evaluate('CalcLab14Graph.mode()')=='polar' and 'Polar' in page.locator('#table .cow-table-top strong').text_content()
    page.get_by_role('button',name='Mode',exact=True).click()
    page.locator('#cowTableSheet').get_by_role('button',name='Cartesian',exact=True).click()
    page.get_by_role('button',name='Range',exact=True).click()
    page.locator('#tableStep').click()
    page.locator('#cowInputPad [data-pad=CLEAR]').click()
    for k in ['π','÷','2']:
        page.locator('#cowInputKeys button').filter(has_text=re.compile('^'+re.escape(k)+'$')).click()
    page.locator('#cowInputPad [data-pad=DONE]').click()
    assert abs(float(page.locator('#tableStep').input_value())-3.141592653589793/2)<1e-14
    assert page.evaluate("CowInputPad.numericValue('2π')")==2*3.141592653589793
    assert page.evaluate("CowInputPad.numericValue('1e-3')")==0.001
    page.locator('#tableStep').click();page.locator('#cowInputPad [data-pad=CLEAR]').click()
    for k in ['1','÷','0']:
        page.locator('#cowInputKeys button').filter(has_text=re.compile('^'+re.escape(k)+'$')).click()
    page.locator('#cowInputPad [data-pad=DONE]').click()
    assert page.locator('#cowInputPad').is_visible() and 'finite' in page.locator('#cowInputError').text_content()
    page.locator('#cowInputPad [data-pad=CANCEL]').click();page.locator('#cowTableSheet header button').click()
    print('PASS shared Cartesian/Polar modes and numeric keypad pi arithmetic, scientific notation, and invalid input rejection')
    page.get_by_role('button',name='Tools…',exact=True).click()
    assert page.locator('#cowTableCSV').is_visible(), page.locator('#cowTableSheet').inner_text()
    page.locator('#tableFit').click()
    assert not page.locator('#cowTableSheet').is_visible() and page.locator('#tableOutput').evaluate("e=>e.classList.contains('table-condensed')")
    page.get_by_role('button',name='Tools…',exact=True).click()
    assert page.locator('#tableFit').text_content()=='Normal columns';page.locator('#tableFit').click()
    assert not page.locator('#tableOutput').evaluate("e=>e.classList.contains('table-condensed')")
    print('PASS contextual table Tools actions and automatic dismissal after column fitting')
    page.evaluate("GraphUI.trace=false")
    page.get_by_role('button',name='Tools…',exact=True).click();page.locator('#tableFromTrace').click()
    assert 'Select a defined trace point' in page.locator('#cowTableSheet').inner_text()
    page.locator('#cowTableSheet header button').click()
    page.locator('#table .cow-table-nav button').nth(1).click()
    page.get_by_role('button',name='Window',exact=True).click()
    page.locator('#graphDraftxmax').click();page.locator('#cowInputPad [data-pad=CLEAR]').click()
    for k in ['2','π']:
        page.locator('#cowInputKeys button').filter(has_text=re.compile('^'+re.escape(k)+'$')).click()
    page.locator('#cowInputPad [data-pad=DONE]').click();page.get_by_role('button',name='Apply window',exact=True).click()
    assert abs(page.evaluate('GraphUI.bounds.xmax')-2*3.141592653589793)<1e-14
    print('PASS table trace-tool guidance and π-based graph window applied using the custom keypad')
    # Visual rhythm: all main headers match the calculator editing row.
    for w,h in [(320,568),(375,667),(390,844),(430,932),(844,390)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("openPage('calculator')")
        height=page.locator('#calcUndo').bounding_box()['height']
        assert abs(page.locator('#quickHistory').bounding_box()['x']+page.locator('#quickHistory').bounding_box()['width']-page.locator('.calc-tools').bounding_box()['x']-page.locator('.calc-tools').bounding_box()['width'])<2
        for view,sel in [('graph','#graph .plot-nav>button'),('table','#table .cow-table-nav>button')]:
            page.evaluate(f"openPage('{view}')")
            assert abs(page.locator(sel).first.bounding_box()['height']-height)<1,(w,h,view,height,page.locator(sel).first.bounding_box())
    print('PASS matched calculator, graph and table header control heights at five viewports')
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("openPage('graph');GraphUI.setBounds({xmin:-10,xmax:10,ymin:-10,ymax:10});GraphUI.draw()")
    fit=page.locator('#graphFit');assert fit.inner_text()=='Fit'
    fit.click();assert fit.inner_text()=='Reset' and fit.get_attribute('aria-pressed')=='true'
    fit.click();assert fit.inner_text()=='Fit' and page.evaluate('GraphUI.readBounds()')=={'xmin':-10,'xmax':10,'ymin':-10,'ymax':10}
    fit.click();page.locator('#graphZoomIn').click();assert fit.inner_text()=='Fit'
    page.evaluate("functionStore.forEach(f=>f.enabled=false);GraphUI.draw()")
    fit.click();assert fit.inner_text()=='Fit'
    print('PASS Fit/Reset toggle, standard bounds, manual zoom reset and failed fit')
    page.evaluate("openPage('calculator');action('CLEAR');action('4')")
    assert page.locator('#keydeck .special-key').evaluate("e=>getComputedStyle(e).backgroundColor")== 'rgb(39, 94, 116)'
    assert page.locator('#keydeck .imaginary-key').evaluate("e=>getComputedStyle(e).fontStyle")=='italic'
    assert page.locator('#keydeck .editing-key').first.evaluate("e=>getComputedStyle(e).backgroundColor")=='rgb(118, 83, 62)'
    key('2ND');key('x⁻¹');key('ENTER');assert abs(page.evaluate('ans')-.25)<1e-12
    key('CLEAR');key('5');key('2ND');key('n!');key('ENTER');assert page.evaluate('ans')==120
    print('PASS SPECIAL and edit colors, italic imaginary key, shifted reciprocal and factorial')
    page.evaluate("action('CLEAR');insert('12345')")
    # Real touchscreen taps use Chromium's touch input, not synthetic DOM clicks.
    def raw_point(offset):
        return page.evaluate("""offset=>{let i=offset;for(const n of document.querySelector('#expression').childNodes){if(n.nodeType!==3)continue;if(i<=n.length){const r=document.createRange();r.setStart(n,i);r.collapse(true);const b=r.getBoundingClientRect();return [b.left,b.top+b.height/2]}i-=n.length}}""",offset)
    x,y=raw_point(2);page.touchscreen.tap(x,y);assert page.evaluate('CalcLabEditCursor.position()')==2
    key('9');assert page.evaluate('expr')=='129345'
    # Continuous drag on the stable text container; insertion cursor follows the finger.
    x,y=raw_point(1);endx,endy=raw_point(4)
    session=page.context.new_cdp_session(page)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':endx,'y':endy}]})
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert page.evaluate('CalcLabEditCursor.position()')==4,page.evaluate('CalcLabEditCursor.position()')
    page.evaluate("action('CLEAR');insert('(12)/(345)')")
    node=page.locator('#mathPreview [data-start="6"]');b=node.bounding_box();page.touchscreen.tap(b['x']+b['width']*.65,b['y']+b['height']/2)
    assert page.evaluate('CalcLabEditCursor.position()')==8,page.evaluate('CalcLabEditCursor.position()')
    print('PASS real Chromium touch taps and drag cursor on raw expression and fraction preview')
    # Real Chromium Worker transport over local blob assets. No HTTP or service worker.
    page.evaluate("() => {CowNumeric.run=window.realCowNumericRun}")
    worker_paths=['src/workers/numerical.worker.js','vendor/math-config.js','vendor/math.min.js','src/math/foundation.js','src/math/engine.js','src/math/core.js','src/math/offline-core.js']
    worker_assets={Path(name).name:(root/name).read_text() for name in worker_paths}
    page.evaluate(r'''assets=>{
      const NativeWorker=window.Worker, urls={};
      for(const [name,source] of Object.entries(assets))if(name!=='numerical.worker.js')urls[name]=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));
      const bootstrap='const __assetURLs='+JSON.stringify(urls)+';const __nativeImport=importScripts.bind(self);self.importScripts=(...args)=>__nativeImport(...args.map(u=>{const name=u.split("?")[0].split("/").pop();if(!__assetURLs[name])throw Error("Unknown test asset "+name);return __assetURLs[name]}));\n';
      const workerURL=URL.createObjectURL(new Blob([bootstrap,assets['numerical.worker.js']],{type:'application/javascript'}));
      window.Worker=function(url,opts){return new NativeWorker(String(url).includes('numerical.worker.js')?workerURL:url,opts)};
      window.Worker.prototype=NativeWorker.prototype;
    }''',worker_assets)
    page.evaluate("openPage('calculator');action('CLEAR');insert('sqrt(x)');action('SPECIAL')")
    page.locator('#cowCalcMenu').get_by_role('button',name='∫ definite',exact=True).click()
    page.evaluate("document.getElementById('cowCalcLower').value='0';document.getElementById('cowCalcUpper').value='1'")
    page.locator('#cowCalcRun').click()
    page.wait_for_function("!document.getElementById('cowCalcUse').disabled",timeout=15000)
    assert abs(page.evaluate('ans')-2/3)<1e-8
    page.locator('#cowCalcUse').click();assert page.evaluate('expr')=='Ans'
    print('PASS real Chromium numerical worker integration through calculator overlay and Ans')
    result=page.evaluate("""async()=>{const j={...CalcLabMath.snapshot(),full:false,operation:'integrate',expression:'x^2',variable:'x',a:0,b:1};return (await CowNumeric.run(j)).value}""")
    assert abs(result-1/3)<1e-8
    assert page.evaluate("""async()=>{const j={...CalcLabMath.snapshot(),operation:'integrate',expression:'cos(131072*pi*x)',a:0,b:1};const p=CowNumeric.run(j);CowNumeric.cancel();try{await p;return false}catch(e){return /cancelled/.test(e.message)}}""")
    print('PASS actual browser numerical worker fallback and cancellation')
    page.evaluate("openPage('ode')")
    page.locator('#ode').get_by_role('button',name='Setup',exact=True).click()
    page.locator('#odeSelect').select_option('custom')
    page.evaluate("""()=>{for(const [id,val] of Object.entries({odeFn:'y',t0:'0',y0:'1',tEnd:'1',step:'0.05'})){const e=document.getElementById(id);e.value=val;e.dispatchEvent(new Event('change',{bubbles:true}));}const c=document.getElementById('odeUseSecond');c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));}""")
    assert page.locator('#odeFn').evaluate('e=>e.readOnly')
    page.locator('#cowMathSheet').get_by_role('button',name='CLOSE',exact=True).click()
    page.locator('#odeSolve').click();page.wait_for_function("CowODE.points().length>1",timeout=15000)
    assert abs(page.evaluate('CowODE.points().at(-1).y[0]')-2.718281828)<1e-5
    page.locator('#ode').get_by_role('button',name='TIME PLOT',exact=True).click();assert page.locator('#dataPlot').is_visible()
    page.locator('#dataPlot').get_by_role('button',name='Table',exact=True).click();assert page.locator('#dataPlot table tbody tr').count()>0
    print('PASS real Chromium numerical ODE worker, solution transfer and sampled-data table')
    # New Math workflow checks. Native SymPy bridge stands in only for Pyodide transport.
    import importlib.util,json
    spec=importlib.util.spec_from_file_location('cow_cas',root/'src/workers/symbolic.py');cas=importlib.util.module_from_spec(spec);spec.loader.exec_module(cas)
    page.expose_function('nativeCASForTest',lambda payload:json.loads(cas.calclab_eval(json.dumps(payload))))
    page.evaluate("() => {CowCAS.run=async p=>{const r=await nativeCASForTest(p);if(!r.ok)throw Error(r.error);return r}}")
    page.locator('#globalTabs button[data-root=math]').click()
    assert page.locator('#math .cow-math-tile').count()==6
    for label,target in [('Symbolic','calculus'),('Equations','equations'),('Matrices','matrix'),('Differential equations','ode'),('Statistics','statistics'),('Sequences & series','series')]:
        page.locator('#math').get_by_role('button',name=label,exact=True).click()
        assert page.locator('.workspace.active').get_attribute('id')==target
        page.locator('#'+target).get_by_role('button',name='‹ MATH',exact=True).click()
    print('PASS all six Math landing tiles and back navigation')
    sheet=page.locator('#cowMathSheet')
    def mbutton(name):return sheet.get_by_role('button',name=name,exact=True)
    def close_math():mbutton('CLOSE').click()
    page.locator('#math').get_by_role('button',name='Symbolic',exact=True).click()
    page.evaluate("CowMathWorkspace.workbenches.calculus.setExpression('x^3')")
    page.locator('#calculus').get_by_role('button',name='Calculus',exact=True).click()
    mbutton('Derivative').click();assert sheet.get_by_label('Variable',exact=True).evaluate('e=>e.readOnly')
    mbutton('Basic offline').click()
    assert page.evaluate('CowMathWorkspace.workbenches.calculus.result().exact') in ['3 * x ^ 2','3 * x^2']
    page.evaluate("CowMathWorkspace.workbenches.calculus.setExpression('x^2-5x+6')")
    page.locator('#calculus').get_by_role('button',name='Algebra',exact=True).click();mbutton('Factor').click();mbutton('CALCULATE').click()
    page.wait_for_function("CowMathWorkspace.workbenches.calculus.result()?.exact==='(x - 3)*(x - 2)'")
    assert page.locator('#calculus .cow-symbolic-result math').count()>0
    page.locator('#calculus').get_by_role('button',name='HISTORY',exact=True).click();assert '(x - 3)*(x - 2)' in sheet.inner_text();close_math()
    page.locator('#calculus').get_by_role('button',name='USE RESULT…',exact=True).click();mbutton('Use as expression').click();assert page.evaluate('CowMathWorkspace.workbenches.calculus.source()')=='(x - 3)*(x - 2)'
    print('PASS symbolic operation menus, local derivative, native-CAS bridge result, MathML, history and reuse')
    # Closing a different operation must not relabel the previous exact result.
    page.locator('#calculus').get_by_role('button',name='Algebra',exact=True).click();mbutton('Factor').click();mbutton('CALCULATE').click()
    page.wait_for_function("CowMathWorkspace.workbenches.calculus.result()?.exact==='(x - 3)*(x - 2)'")
    page.locator('#calculus').get_by_role('button',name='Calculus',exact=True).click();mbutton('Derivative').click();mbutton('CANCEL').click()
    assert page.evaluate('CowMathWorkspace.workbenches.calculus.operation()')=='factor'
    # Reserve a free shared slot in this isolated test; a transfer may never overwrite an occupied slot.
    page.evaluate("functionStore[5].expr='';functionStore[5].enabled=false;saveFunctions()")
    page.locator('#calculus').get_by_role('button',name='USE RESULT…',exact=True).click();mbutton('Graph').click()
    assert page.locator('#graph').is_visible();assert page.evaluate("functionStore.some(f=>f.expr==='(x - 3)*(x - 2)'&&f.enabled)")
    print('PASS cancelled symbolic operation retains previous result; actual Graph transfer uses a free function slot')

    page.evaluate("openPage('equations');CowMathWorkspace.workbenches.equations.setExpression('x^2-4=0')")
    page.locator('#equations').get_by_role('button',name='Solve',exact=True).click();mbutton('Single equation').click();mbutton('CALCULATE').click()
    page.wait_for_function("CowMathWorkspace.workbenches.equations.result()?.solutions?.length===2")
    assert set(page.evaluate('CowMathWorkspace.workbenches.equations.result().solutions'))=={'-2','2'}
    print('PASS symbolic equation UI with native-CAS bridge')
    page.evaluate("openPage('matrix')")
    page.locator('#matrix').get_by_role('button',name='Operations',exact=True).click();mbutton('Determinant').click()
    assert 'Determinant' in page.locator('#matOutput').inner_text();close_math()
    page.locator('#matrix').get_by_role('button',name='Operations',exact=True).click();mbutton('Eigenvalues / vectors').click();assert 'eigenvectors' in sheet.inner_text();close_math()
    print('PASS matrix operation overlay and eigenvector result')
    page.evaluate("openPage('statistics')")
    before=page.evaluate('CowMathWorkspace.stats().length')
    page.locator('#statistics').get_by_role('button',name='ADD ROW',exact=True).click()
    assert page.locator('#cowInputPad').is_visible()
    page.locator('#cowInputKeys button').filter(has_text=re.compile('^7$')).click();page.locator('#cowInputPad [data-pad=DONE]').click()
    assert page.evaluate('CowMathWorkspace.stats().length')==before+1 and page.evaluate('CowMathWorkspace.stats().at(-1)[0]')==7
    page.locator('#statistics').get_by_role('button',name='Analyze',exact=True).click();mbutton('Summary L1').click();assert 'mean' in sheet.inner_text();close_math()
    page.locator('#statistics').get_by_role('button',name='Tools',exact=True).click();mbutton('Histogram L1').click()
    assert page.locator('#dataPlot').is_visible();assert page.evaluate('CowDataPlot.data().series[0].kind')=='bar'
    page.locator('#dataPlot').get_by_role('button',name='Table',exact=True).click();assert page.locator('#dataPlot table tbody tr').count()>0
    print('PASS statistics custom cell keypad, summary, histogram and sampled-data table')
    page.evaluate("openPage('ode')")
    page.locator('#ode').get_by_role('button',name='Direction field',exact=True).click();mbutton('PLOT FIELD').click()
    assert page.locator('#dataPlot').is_visible();assert page.evaluate('CowDataPlot.data().segments.length')>0
    page.evaluate("openPage('odeExact');CowMathWorkspace.workbenches.odeExact.setExpression('dy+2*y=0')")
    page.locator('#odeExact').get_by_role('button',name='Exact ODE',exact=True).click();mbutton('Exact ODE').click();mbutton('CALCULATE').click()
    page.wait_for_function("CowMathWorkspace.workbenches.odeExact.result()?.exact.includes('C1')")
    print('PASS direction field and exact ODE workflow (native-CAS bridge)')
    page.evaluate("openPage('series');CowMathWorkspace.workbenches.series.setExpression('sin(x)')")
    page.locator('#series').get_by_role('button',name='Series',exact=True).click();mbutton('Taylor series').click();mbutton('CALCULATE').click()
    page.wait_for_function("CowMathWorkspace.workbenches.series.result()?.exact.includes('O(')")
    print('PASS Taylor series workflow (native-CAS bridge)')
    for width,height in [(320,568),(375,667),(390,844),(430,932),(844,390)]:
        page.set_viewport_size({'width':width,'height':height})
        for target in ['math','calculus','equations','matrix','ode','odeExact','statistics','series']:
            page.evaluate('id=>openPage(id)',target)
            result=page.locator('#'+target).evaluate("""e=>{const b=e.getBoundingClientRect();const children=[...e.children].filter(c=>{const s=getComputedStyle(c);return s.display!=='none'&&s.visibility!=='hidden'});return {h:e.clientHeight,scroll:e.scrollHeight,w:e.clientWidth,sw:e.scrollWidth,below:children.map(c=>[c.className,Math.round(c.getBoundingClientRect().bottom-b.bottom)]).filter(([_,v])=>v>3)}}""")
            assert result['h']>0 and result['sw']<=result['w']+3 and not result['below'],(width,height,target,result)
            if os.environ.get('COW_SCREENSHOTS') and width==390 and target in ('math','calculus','matrix','statistics','ode'):
                folder=Path(os.environ['COW_SCREENSHOTS']);folder.mkdir(parents=True,exist_ok=True);page.screenshot(path=str(folder/(target+'.png')))
    print('PASS new Math workspaces visible, primary controls within viewport, and no horizontal workspace overflow at five sizes')
    assert not errors,errors
    print('PASS no uncaught JavaScript errors in isolated UI run')
    browser.close()
