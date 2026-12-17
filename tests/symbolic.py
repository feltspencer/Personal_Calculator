import importlib.util, json, pathlib, sympy as sp
p=pathlib.Path(__file__).resolve().parents[1]/'src/workers/symbolic.py'
spec=importlib.util.spec_from_file_location('cow_symbolic',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def run(op,expr,**kw):return json.loads(m.calclab_eval(json.dumps({'operation':op,'expression':expr,**kw})))
def check(name,actual,expected):
 assert actual['ok'],actual
 assert sp.simplify(sp.sympify(actual['exact'],locals=m.SYMBOLS)-expected)==0,actual
 print('PASS',name)
x,t,s=m.SYMBOLS['x'],m.SYMBOLS['t'],m.SYMBOLS['s']
check('differentiate',run('derivative','x^3',order=1),3*x*x)
check('indefinite integral',run('integrate','2*x'),x*x)
check('definite integral',run('definite','x^2',lower='0',upper='1'),sp.Rational(1,3))
check('Laplace transform',run('laplace','exp(-2*t)'),1/(s+2))
check('inverse Laplace transform',run('inverse_laplace','1/(s+2)'),sp.exp(-2*t)*sp.Heaviside(t))
check('partial fraction decomposition',run('apart','1/(s*(s+1))',variable='s'),1/s-1/(s+1))
assert run('limit','1/x',point='0',side='both')['status']=='does-not-exist';print('PASS two-sided limit disagreement')
assert not run('simplify','__import__("os")')['ok'];print('PASS unsafe expression rejected')
check('fourth root',run('simplify','nthRoot(81,4)'),3)
check('negative odd root',run('simplify','nthRoot(-27,3)'),-3)
check('negative root degree',run('simplify','nthRoot(16,-2)'),sp.Rational(1,4))
assert not run('simplify','nthRoot(16,0)')['ok'];print('PASS zero degree rejected')
assert not run('simplify','nthRoot(-16,2)')['ok'];print('PASS negative even root rejected')
print('13 tests passed (native Python/SymPy, not Pyodide browser runtime)')
