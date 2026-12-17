"""Restricted CAS entry point. User math is parsed with a bounded AST, never eval.
Symbols are real by default; complex-domain equation solving is explicitly selected.
"""
import ast
import io
import json
import math
import re
import tokenize
import sympy as sp

SYMBOLS={name:sp.Symbol(name,real=True) for name in ('x','y','t','a','b','s')}
CONSTANTS={'pi':sp.pi,'e':sp.E,'E':sp.E,'i':sp.I,'I':sp.I,'inf':sp.oo,'oo':sp.oo}
FUNCTIONS={'sin':sp.sin,'cos':sp.cos,'tan':sp.tan,'asin':sp.asin,'acos':sp.acos,'atan':sp.atan,
           'sinh':sp.sinh,'cosh':sp.cosh,'tanh':sp.tanh,'asinh':sp.asinh,'acosh':sp.acosh,'atanh':sp.atanh,
           'sqrt':sp.sqrt,'cbrt':lambda x:sp.real_root(x,3),'exp':sp.exp,'log':sp.log,'ln':sp.log,'log10':lambda x:sp.log(x,10),
           'abs':sp.Abs,'Abs':sp.Abs,'sign':sp.sign,'floor':sp.floor,'ceil':sp.ceiling,'ceiling':sp.ceiling,
           'factorial':sp.factorial,'Heaviside':sp.Heaviside,'DiracDelta':sp.DiracDelta,'erf':sp.erf,'gamma':sp.gamma}
class SafeMathError(Exception):pass

def symbol(name,complex_domain=False):
    if not isinstance(name,str) or not re.fullmatch(r'[A-Za-z][A-Za-z0-9_]{0,23}',name) or '__' in name or name in CONSTANTS or name in FUNCTIONS or name in ('nthRoot','diff'):
        raise SafeMathError('Invalid variable name: '+str(name))
    return sp.Symbol(name) if complex_domain else SYMBOLS.get(name,sp.Symbol(name,real=True))

def normalize(source):
    if not isinstance(source,str) or not 0<len(source.strip())<=500:raise SafeMathError('Enter an expression (up to 500 characters).')
    source=source.strip().replace('π','pi').replace('∞','inf').replace('−','-').replace('×','*').replace('÷','/').replace('^','**').replace('²','**2').replace('³','**3')
    # Insert explicit multiplication between adjacent atoms, but never split a name.
    # An unknown name followed by parentheses is rejected below as a function call.
    try: ts=[z for z in tokenize.generate_tokens(io.StringIO(source).readline) if z.type not in (tokenize.NEWLINE,tokenize.NL,tokenize.ENDMARKER)]
    except (tokenize.TokenError,IndentationError):raise SafeMathError('Incomplete expression.') from None
    out=[];prev=None
    for z in ts:
        if z.type not in (tokenize.NUMBER,tokenize.NAME,tokenize.OP):raise SafeMathError('Unsupported expression construct.')
        if prev and ((prev.type in (tokenize.NUMBER,tokenize.NAME) or prev.string==')') and (z.type in (tokenize.NUMBER,tokenize.NAME) or z.string=='(')):
            if not (prev.type==tokenize.NAME and z.string=='('):out.append('*')
        out.append(z.string);prev=z
    return ''.join(out)

def safe_expression(source,complex_domain=False,denominators=None):
    source=normalize(source)
    try:tree=ast.parse(source,mode='eval')
    except (SyntaxError,ValueError):raise SafeMathError('The expression has a syntax error.') from None
    nodes=0
    def convert(node,depth=0):
        nonlocal nodes
        nodes+=1
        if nodes>160 or depth>28:raise SafeMathError('Expression is too complex.')
        if isinstance(node,ast.Constant) and type(node.value) in (int,float):
            if not math.isfinite(node.value) or abs(node.value)>1e100:raise SafeMathError('Numeric literal is out of range.')
            raw=ast.get_source_segment(source,node)
            if raw is None or not re.fullmatch(r'(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?',raw) or len(raw)>120:raise SafeMathError('Unsupported number.')
            if re.search('[eE]',raw) and abs(int(re.split('[eE]',raw)[1]))>100:raise SafeMathError('Number exponent is out of range.')
            return sp.Rational(raw)
        if isinstance(node,ast.Name):
            if node.id in CONSTANTS:return CONSTANTS[node.id]
            return symbol(node.id,complex_domain)
        if isinstance(node,ast.UnaryOp) and isinstance(node.op,(ast.UAdd,ast.USub)):
            v=convert(node.operand,depth+1);return -v if isinstance(node.op,ast.USub) else v
        if isinstance(node,ast.BinOp):
            left,right=convert(node.left,depth+1),convert(node.right,depth+1)
            if isinstance(node.op,ast.Add):return left+right
            if isinstance(node.op,ast.Sub):return left-right
            if isinstance(node.op,ast.Mult):return left*right
            if isinstance(node.op,ast.Div):
                if right.is_zero:raise SafeMathError('Division by zero.')
                if denominators is not None:denominators.append(right)
                return left/right
            if isinstance(node.op,ast.Pow):
                if right.is_number:
                    if right.is_real is not True or not math.isfinite(float(right)) or abs(float(right))>100:raise SafeMathError('Power is out of range.')
                if denominators is not None and right.is_negative:denominators.append(left)
                if left.is_Integer and right.is_Integer and abs(int(right))*max(1,abs(int(left)).bit_length())>20000:raise SafeMathError('Integer result is too large.')
                return left**right
            raise SafeMathError('Only +, -, *, / and ^ are supported.')
        if isinstance(node,ast.Call):
            if not isinstance(node.func,ast.Name) or node.keywords:raise SafeMathError('Unsupported function call.')
            name=node.func.id
            if name=='nthRoot' and len(node.args)==2:
                x,y=(convert(arg,depth+1) for arg in node.args)
                if y.is_zero or (x.is_zero and y.is_negative):raise SafeMathError('Undefined root.')
                if y.is_number and (not y.is_real or abs(float(y))>100):raise SafeMathError('Root degree out of range.')
                if x.is_negative and y.is_number and not (y.is_integer and y.is_odd):raise SafeMathError('Undefined real root.')
                return sp.real_root(x,y) if y.is_integer and y.is_odd else sp.root(x,y)
            if name=='factorial' and len(node.args)==1:
                arg=convert(node.args[0],depth+1)
                if arg.is_number and (arg.is_integer is not True or arg.is_negative or arg>1000):raise SafeMathError('Factorial requires an integer from 0 to 1000.')
                return sp.factorial(arg)
            if name not in FUNCTIONS or len(node.args)!=1:raise SafeMathError('Unsupported function: '+name)
            return FUNCTIONS[name](convert(node.args[0],depth+1))
        raise SafeMathError('Unsupported expression construct.')
    return convert(tree.body)

def bounded_int(p,key,default,lo,hi):
    v=p.get(key,default)
    if type(v) is not int or not lo<=v<=hi:raise SafeMathError(f'{key} must be an integer from {lo} to {hi}.')
    return v

def equation(source,parse):
    if source.count('=')>1:raise SafeMathError('Enter one equality per line.')
    parts=source.split('=')
    return parse(parts[0])-(parse(parts[1]) if len(parts)==2 else 0)

def output(result,warning='',extra=None):
    unresolved=bool(getattr(result,'has',lambda *a:False)(sp.Integral,sp.Derivative,sp.Limit,sp.Sum,sp.Product,sp.LaplaceTransform,sp.InverseLaplaceTransform,sp.FourierTransform,sp.InverseFourierTransform,sp.ConditionSet))
    status='unevaluated' if unresolved else 'ok'
    if unresolved:warning=(warning+' ' if warning else '')+'Part of the operation remains unevaluated.'
    exact=str(result);approx=None
    if getattr(result,'is_number',False) and not result.free_symbols:
        try:
            v=sp.N(result,16)
            if v.is_finite:approx=str(v)
        except (ValueError,TypeError):pass
    # Presentation MathML, not executable HTML. The front end also whitelists tags.
    try:ml=sp.printing.mathml(result,printer='presentation')
    except Exception:ml=''
    if len(exact)>30000 or len(ml)>150000:raise SafeMathError('Result is too large to display.')
    return {'ok':True,'status':status,'exact':exact,'latex':sp.latex(result),'mathml':ml,'approximate':approx,'warning':warning,**(extra or {})}

def calclab_eval(payload_json):
    try:
        p=json.loads(payload_json)
        if not isinstance(p,dict):raise SafeMathError('Invalid calculation request.')
        op=p.get('operation','');domain=p.get('domain','real')
        if domain not in ('real','complex'):raise SafeMathError('Unknown solution domain.')
        complex_domain=domain=='complex';denominators=[];parse=lambda s:safe_expression(s,complex_domain,denominators)
        x=symbol(p.get('variable','x'),complex_domain);source=p.get('expression','')
        warning='';extra={};result=None
        if op in ('solve','rearrange','polynomial','inequality','system','linear_system','implicit','ode'):
            if op in ('system','linear_system'):
                lines=source.strip().splitlines();names=p.get('variables','x,y').split(',')
                if not 1<=len(lines)<=6 or not 1<=len(names)<=6:raise SafeMathError('Use 1–6 equations and variables.')
                vs=[symbol(n.strip(),complex_domain) for n in names]
                if len(set(vs))!=len(vs):raise SafeMathError('Duplicate variable names.')
                eqs=[equation(line,parse) for line in lines]
                if op=='linear_system':result=sp.linsolve(eqs,vs)
                else:result=sp.nonlinsolve(eqs,vs)
                if isinstance(result,sp.FiniteSet):
                    def valid_candidate(values):
                        if domain=='real' and any(z.is_real is False for z in values):return False
                        sub=dict(zip(vs,values))
                        return all(sp.simplify(den.subs(sub,simultaneous=True)).is_zero is not True for den in denominators)
                    result=sp.FiniteSet(*(v for v in result if valid_candidate(v)))
                warning='Check parameter-dependent reality and original domain restrictions; parametric solutions may require further restrictions.'
                extra['variables']=[str(v) for v in vs]
            elif op=='inequality':
                m=re.fullmatch(r'(.+?)(<=|>=|!=|<|>)(.+)',source)
                if not m:raise SafeMathError('Enter an inequality, e.g. x^2<4.')
                a,b=parse(m[1]),parse(m[3]);rel={'<':sp.Lt,'>':sp.Gt,'<=':sp.Le,'>=':sp.Ge,'!=':sp.Ne}[m[2]]
                result=sp.solve_univariate_inequality(rel(a,b),x,relational=False)
                for den in denominators:
                    if x in den.free_symbols:result=sp.Complement(result,sp.solveset(den,x,domain=sp.S.Reals))
                warning='Check other original domain restrictions, including parameters.'
            elif op=='implicit':
                y=symbol(p.get('dependent','y'),complex_domain)
                if x==y:raise SafeMathError('Independent and dependent variables must differ.')
                eq=equation(source,parse);den=sp.diff(eq,y)
                if den.is_zero:raise SafeMathError('Dependent derivative denominator is zero.')
                result=sp.simplify(-sp.diff(eq,x)/den);warning='Valid where the dependent partial derivative is nonzero.'
            elif op=='ode':
                if complex_domain:raise SafeMathError('ODE mode uses real variables.')
                indep=x;dependent=symbol(p.get('dependent','y'));dy=symbol('d'+str(dependent));ddy=symbol('dd'+str(dependent));f=sp.Function(str(dependent))(indep)
                if indep in (dependent,dy,ddy):raise SafeMathError('Use distinct ODE variables.')
                eq=equation(source,parse).subs({dependent:f,dy:sp.diff(f,indep),ddy:sp.diff(f,indep,2)},simultaneous=True)
                if not eq.has(sp.Derivative):raise SafeMathError('Include a derivative placeholder, such as dy or ddy.')
                ics={};point=parse(p.get('point','0'))
                if point.free_symbols:raise SafeMathError('Initial point must be constant.')
                for key,target in [('initial',f),('initial_derivative',sp.diff(f,indep))]:
                    raw=p.get(key,'')
                    if raw.strip():ics[target.subs(indep,point)]=parse(raw)
                result=sp.dsolve(eq,f,ics=ics or None)
                warning='Exact ODE solution; check the equation, domain, and initial conditions. Implicit solutions may require rearrangement.'
                if isinstance(result,sp.Equality) and result.lhs==f:extra['reusable']=str(result.rhs)
            else:
                eq=equation(source,parse)
                if op=='polynomial' and not eq.is_polynomial(x):raise SafeMathError('Enter a polynomial in the selected variable.')
                if op=='rearrange':
                    result=sp.FiniteSet(*(v for v in sp.solve(eq,x,check=True) if all(sp.simplify(den.subs(x,v)).is_zero is not True for den in denominators)));warning='Candidate branches; check denominators, radical domains and original equation. Degenerate parameter cases may need separate analysis.' if result else 'No explicit candidate returned; this is not a proof of no solution.'
                else:
                    solution_domain=sp.S.Reals if domain=='real' else sp.S.Complexes
                    result=sp.solveset(eq,x,domain=solution_domain)
                    for den in denominators:
                        if x in den.free_symbols:
                            excluded=sp.solveset(den,x,domain=solution_domain);result=sp.Complement(result,excluded)
                    warning='Check other restrictions from the original expression (logarithms, radicals, and parameter cases).'
                if isinstance(result,sp.FiniteSet) and len(result)<=30:extra['solutions']=[str(z) for z in result]
        else:
            expr=parse(source)
            if p.get('useParameters',False):
                params=p.get('parameters',{});sub={}
                if not isinstance(params,dict) or len(params)>100:raise SafeMathError('Invalid parameters.')
                for k,v in params.items():
                    if type(v) not in (int,float) or not math.isfinite(v) or abs(v)>1e100:raise SafeMathError('Invalid parameter '+k)
                    key=symbol(k,complex_domain)
                    if key!=x or op in ('simplify','factor','expand','trigsimp','expand_trig','decimal'):sub[key]=sp.Rational(str(v))
                expr=expr.subs(sub,simultaneous=True)
            if op=='integrate':result=sp.integrate(expr,x);warning='Indefinite integral: add an arbitrary constant C.';extra['indefinite']=True
            elif op=='definite':
                lo,hi=parse(p.get('lower','0')),parse(p.get('upper','1'))
                if x in lo.free_symbols or x in hi.free_symbols:raise SafeMathError('Bounds cannot contain the integration variable.')
                result=sp.integrate(expr,(x,lo,hi))
            elif op=='derivative':result=sp.diff(expr,x,bounded_int(p,'order',1,1,6))
            elif op=='limit':
                endpoint=parse(p.get('point','0'));side=p.get('side','both')
                if endpoint.free_symbols or side not in ('both','left','right'):raise SafeMathError('Invalid limit point or direction.')
                if side=='both' and endpoint not in (sp.oo,-sp.oo):
                    l,r=sp.limit(expr,x,endpoint,dir='-'),sp.limit(expr,x,endpoint,dir='+')
                    if l!=r and sp.simplify(l-r)!=0:return json.dumps({'ok':True,'status':'does-not-exist','exact':f'left: {l}; right: {r}','latex':'','mathml':'','approximate':None,'warning':'Two-sided limit does not exist.'})
                    result=l
                else:result=sp.limit(expr,x,endpoint,dir='-' if side=='left' or endpoint==sp.oo else '+')
            elif op=='laplace':
                result,plane,cond=sp.laplace_transform(expr,SYMBOLS['t'],SYMBOLS['s']);warning=f'Unilateral transform. Convergence: Re(s) > {plane}; conditions: {cond}.'
            elif op=='inverse_laplace':result=sp.inverse_laplace_transform(expr,SYMBOLS['s'],SYMBOLS['t']);warning='Unilateral inverse; causal Heaviside factors may appear.'
            elif op in ('fourier','inverse_fourier'):
                f=symbol('k');result=(sp.fourier_transform(expr,x,f) if op=='fourier' else sp.inverse_fourier_transform(expr,x,f));warning='Fourier convention uses exp(±2πixk). Check convergence.'
            elif op=='apart':result=sp.apart(expr,x)
            elif op=='factor':result=sp.factor(expr)
            elif op=='expand':result=sp.expand(expr)
            elif op=='collect':result=sp.collect(expr,x)
            elif op=='substitute':result=expr.subs(x,parse(p.get('replacement','0')))
            elif op=='trigsimp':result=sp.trigsimp(expr)
            elif op=='expand_trig':result=sp.expand_trig(expr)
            elif op=='decimal':result=sp.N(expr,bounded_int(p,'order',12,2,40));warning='Approximate result (not exact).'
            elif op=='simplify':result=sp.simplify(expr);warning='Equivalent on the original domain; excluded points may remain excluded.'
            elif op=='taylor':
                center=parse(p.get('point','0'));n=bounded_int(p,'order',6,1,30);series=sp.series(expr,x,center,n);result=series;extra['reusable']=str(series.removeO()) if hasattr(series,'removeO') else str(series);warning='Truncated local expansion; convergence is not guaranteed away from the expansion point.'
            elif op in ('sum','product'):
                lo,hi=parse(p.get('lower','1')),parse(p.get('upper','10'))
                if lo.is_integer is not True or (hi not in (sp.oo,-sp.oo) and hi.is_integer is not True) or abs(lo)>100000 or (hi.is_finite and abs(hi-lo)>100000):raise SafeMathError('Use integer bounds; finite range at most 100,000 terms.')
                result=(sp.summation if op=='sum' else sp.product)(expr,(x,lo,hi));warning='Check convergence for infinite limits.' if not hi.is_finite else ''
            elif op in ('fourier_series','sine_series','cosine_series'):
                lo,hi=parse(p.get('lower','-pi')),parse(p.get('upper','pi'));n=bounded_int(p,'order',3,1,15)
                if lo.free_symbols or hi.free_symbols or (hi-lo).is_positive is not True:raise SafeMathError('Use increasing real constant bounds.')
                if op=='fourier_series':
                    period=hi-lo;result=sp.integrate(expr,(x,lo,hi))/period
                    for j in range(1,n+1):
                        c=sp.cos(2*sp.pi*j*(x-lo)/period);s=sp.sin(2*sp.pi*j*(x-lo)/period)
                        result+=2/period*(sp.integrate(expr*c,(x,lo,hi))*c+sp.integrate(expr*s,(x,lo,hi))*s)
                else:
                    if lo!=0:raise SafeMathError('Half-range expansions require lower bound 0.')
                    result=sp.integrate(expr,(x,0,hi))/hi if op=='cosine_series' else sp.S.Zero
                    for j in range(1,n+1):
                        basis=(sp.sin if op=='sine_series' else sp.cos)(sp.pi*j*x/hi);result+=2/hi*sp.integrate(expr*basis,(x,0,hi))*basis
                result=sp.simplify(result);warning=f'Truncated Fourier expansion through harmonic {n}; boundary values and convergence depend on the periodic extension.'
            else:raise SafeMathError('Unsupported symbolic operation.')
            if not isinstance(result,(sp.Set,sp.Relational if hasattr(sp,'Relational') else sp.Equality)) and getattr(result,'is_finite',None) is False:warning=(warning+' ' if warning else '')+'Result is nonfinite or divergent.'
            if op not in ('limit','sum','product') and 'reusable' not in extra and isinstance(result,sp.Expr):extra['reusable']=str(result)
        if extra.get('reusable') and isinstance(result,sp.Expr) and len(result.free_symbols)==1:extra['resultVariable']=str(next(iter(result.free_symbols)))
        if op=='ode' and extra.get('reusable'):extra['resultVariable']=str(x)
        return json.dumps(output(result,warning,extra))
    except (SafeMathError,ValueError,ArithmeticError,TypeError,NotImplementedError) as exc:return json.dumps({'ok':False,'error':str(exc) or type(exc).__name__})
    except Exception as exc:return json.dumps({'ok':False,'error':'Symbolic computation could not complete: '+type(exc).__name__})
