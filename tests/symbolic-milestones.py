"""Native SymPy milestone regression, independent of browser/Pyodide transport."""
import importlib.util,json,pathlib,sys,sympy as s
p=pathlib.Path(__file__).resolve().parents[1]/'src/workers/symbolic.py'
spec=importlib.util.spec_from_file_location('cas',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
x,t,k=s.symbols('x t k',real=True)
count=0
def run(op,expression,**kw):
 r=json.loads(m.calclab_eval(json.dumps(dict(operation=op,expression=expression,**kw))))
 assert r['ok'],r
 return r
def eq(op,expression,expected,**kw):
 r=run(op,expression,**kw); actual=s.sympify(r['exact'],locals={**m.SYMBOLS,'k':k});assert s.simplify(actual-expected)==0,(actual,expected);check(op+' '+expression, bool(r['mathml']));return r
def check(name,value):
 global count
 assert value,name
 count+=1;print('PASS',name)
group=sys.argv[1] if len(sys.argv)>1 else 'all'
if group in ('all','2200'):
 eq('expand','(x+2)^3',x**3+6*x*x+12*x+8)
 check('factor structure',run('factor','x^2-5x+6')['exact']=='(x - 3)*(x - 2)')
 eq('derivative','2x^3',6*x*x)
 eq('simplify','0.1+0.2',s.Rational(3,10))
 eq('substitute','x^2+1',10,replacement='3')
 eq('implicit','x^2+y^2=1',-x/m.SYMBOLS['y'],dependent='y')
 eq('derivative','x^2',2*x,useParameters=True,parameters={'x':5})
 check('unsafe attribute',not json.loads(m.calclab_eval(json.dumps(dict(operation='simplify',expression='x.__class__'))))['ok'])
if group in ('all','2210'):
 check('real roots',set(run('solve','x^2-5x+6=0')['solutions'])=={'2','3'})
 check('complex roots',set(run('polynomial','x^2+1=0',domain='complex')['solutions'])=={'I','-I'})
 check('denominator exclusion',run('solve','(x-1)/(x-1)=1')['exact']=='Union(Interval.open(-oo, 1), Interval.open(1, oo))')
 check('linear system',run('linear_system','x+y=3\nx-y=1',variables='x,y')['exact']=='{(2, 1)}')
 check('nonlinear system',run('system','x^2=4\ny=x',variables='x,y')['exact']=='{(-2, -2), (2, 2)}')
 check('inequality',run('inequality','x^2<4')['exact']=='Interval.open(-2, 2)')
 check('system excludes cancelled denominator',run('system','x^2=1\ny=(x-1)/(x-1)',variables='x,y')['exact']=='{(-1, 1)}')
 check('inequality excludes cancelled denominator',run('inequality','(x-1)/(x-1)>0')['exact']=='Union(Interval.open(-oo, 1), Interval.open(1, oo))')
 check('rearrange',run('rearrange','v=u+a*t',variable='a')['solutions']==['(-u + v)/t'])
if group in ('all','2230'):
 r=run('ode','dy+2y=0',variable='t',dependent='y',initial='1',point='0');check('first order IVP',s.simplify(s.sympify(r['reusable'],locals=m.SYMBOLS)-s.exp(-2*t))==0)
 r=run('ode','ddy+4y=0',variable='t',dependent='y',initial='1',initial_derivative='0',point='0');check('second order IVP',s.simplify(s.sympify(r['reusable'],locals=m.SYMBOLS)-s.cos(2*t))==0)
 check('general solution includes constant','C1' in run('ode','dy+2*y=0',variable='t',dependent='y')['exact'])
if group in ('all','2250'):
 eq('sum','n',55,variable='n',lower='1',upper='10')
 eq('sum','1/2^n',2,variable='n',lower='0',upper='oo')
 eq('product','n',120,variable='n',lower='1',upper='5')
 r=run('taylor','sin(x)',order=6);check('Taylor polynomial',s.simplify(s.sympify(r['reusable'],locals=m.SYMBOLS)-(x-x**3/6+x**5/120))==0)
 eq('fourier_series','cos(x)',s.cos(x),lower='-pi',upper='pi',order=2)
 eq('sine_series','sin(x)',s.sin(x),lower='0',upper='pi',order=2)
 eq('cosine_series','cos(x)',s.cos(x),lower='0',upper='pi',order=2)
 eq('fourier','exp(-pi*x^2)',s.exp(-s.pi*k*k))
print(count,'native symbolic checks passed')
