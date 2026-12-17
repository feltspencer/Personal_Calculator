"""CalcLab 1.5 restricted SymPy entry point for Pyodide.

No sympify or parse_expr of user text: only a whitelist of arithmetic AST
nodes and named mathematical functions can construct symbolic expressions.
"""
import ast
import json
import math
import sympy as sp

SYMBOLS={name:sp.Symbol(name,real=True) for name in ('x','y','t','a','b','s')}
CONSTANTS={'pi':sp.pi,'e':sp.E,'E':sp.E}
FUNCTIONS={'sin':sp.sin,'cos':sp.cos,'tan':sp.tan,'asin':sp.asin,
           'acos':sp.acos,'atan':sp.atan,'sinh':sp.sinh,'cosh':sp.cosh,
           'tanh':sp.tanh,'sqrt':sp.sqrt,'cbrt':lambda x:sp.real_root(x,3),'exp':sp.exp,'log':sp.log,
           'ln':sp.log,'abs':sp.Abs,'Abs':sp.Abs,'sign':sp.sign}

class SafeMathError(Exception):
    pass

def safe_expression(source):
    if not isinstance(source,str) or not 0<len(source)<=180:
        raise SafeMathError('Provide a mathematical expression (up to 180 characters).')
    source=(source.replace('π','pi').replace('−','-')
                  .replace('×','*').replace('÷','/').replace('^','**'))
    if len(source)>210:
        raise SafeMathError('Expression is too long.')
    try:
        tree=ast.parse(source,mode='eval')
    except (SyntaxError,ValueError):
        raise SafeMathError('The expression has a syntax error.') from None
    nodes=0
    def convert(node,depth=0):
        nonlocal nodes
        nodes+=1
        if nodes>90 or depth>22:
            raise SafeMathError('Expression is too complex.')
        if isinstance(node,ast.Constant) and type(node.value) in (int,float):
            if not math.isfinite(node.value) or abs(node.value)>1e100:
                raise SafeMathError('Numeric literal is out of range.')
            return sp.Integer(node.value) if type(node.value) is int else sp.Float(str(node.value))
        if isinstance(node,ast.Name):
            if node.id in SYMBOLS: return SYMBOLS[node.id]
            if node.id in CONSTANTS: return CONSTANTS[node.id]
            raise SafeMathError('Unknown symbol: '+node.id)
        if isinstance(node,ast.UnaryOp) and isinstance(node.op,(ast.UAdd,ast.USub)):
            v=convert(node.operand,depth+1)
            return -v if isinstance(node.op,ast.USub) else v
        if isinstance(node,ast.BinOp):
            left,right=convert(node.left,depth+1),convert(node.right,depth+1)
            if isinstance(node.op,ast.Add):return left+right
            if isinstance(node.op,ast.Sub):return left-right
            if isinstance(node.op,ast.Mult):return left*right
            if isinstance(node.op,ast.Div):return left/right
            if isinstance(node.op,ast.Pow):
                if right.is_number and right.is_real:
                    try:
                        p=float(right)
                        if not math.isfinite(p) or abs(p)>100:raise SafeMathError('Power is too large.')
                    except (TypeError,ValueError,OverflowError):
                        raise SafeMathError('Unsupported power.') from None
                return left**right
            raise SafeMathError('Only +, -, *, /, and ^ are supported.')
        if isinstance(node,ast.Call):
            if isinstance(node.func,ast.Name) and node.func.id=='nthRoot' and not node.keywords and len(node.args)==2:
                x,y=(convert(arg,depth+1) for arg in node.args)
                if y.is_zero or (x.is_zero and y.is_negative):raise SafeMathError('Undefined root.')
                if y.is_number and (not y.is_real or abs(float(y))>100):raise SafeMathError('Root degree out of range.')
                if x.is_negative and y.is_number and not (y.is_integer and y.is_odd):raise SafeMathError('Undefined real root.')
                return sp.real_root(x,y) if y.is_integer and y.is_odd else sp.root(x,y)
            if not isinstance(node.func,ast.Name) or node.func.id not in FUNCTIONS or node.keywords or len(node.args)!=1:
                raise SafeMathError('Unsupported function call.')
            return FUNCTIONS[node.func.id](convert(node.args[0],depth+1))
        raise SafeMathError('Unsupported expression construct.')
    return convert(tree.body)

def calclab_eval(payload_json):
    try:
        payload=json.loads(payload_json)
        if not isinstance(payload,dict):raise SafeMathError('Invalid calculation request.')
        op=payload.get('operation','')
        if op not in ('integrate','definite','derivative','limit','simplify','laplace','inverse_laplace','apart'):
            raise SafeMathError('Unsupported symbolic operation.')
        expr=safe_expression(payload.get('expression',''))
        var=payload.get('variable','x')
        if var not in ('x','y','t','s'):raise SafeMathError('Variable must be x, y, t, or s.')
        x=SYMBOLS[var]
        params=payload.get('parameters',{})
        if payload.get('useParameters',False):
            if not isinstance(params,dict):raise SafeMathError('Invalid parameters.')
            substitution={}
            for k in ('a','b'):
                if k in params:
                    v=params[k]
                    if type(v) not in (int,float) or not math.isfinite(v) or abs(v)>1e10:
                        raise SafeMathError('Invalid parameter '+k)
                    substitution[SYMBOLS[k]]=sp.Float(str(v))
            expr=expr.subs(substitution)
        if op=='integrate':result=sp.integrate(expr,x)
        elif op=='definite':
            lo,hi=safe_expression(payload.get('lower','0')),safe_expression(payload.get('upper','1'))
            if lo.free_symbols or hi.free_symbols:raise SafeMathError('Bounds must be constant.')
            result=sp.integrate(expr,(x,lo,hi))
        elif op=='derivative':
            order=payload.get('order',1)
            if type(order) is not int or not 1<=order<=6:raise SafeMathError('Derivative order must be 1–6.')
            result=sp.diff(expr,x,order)
        elif op=='limit':
            endpoint=safe_expression(payload.get('point','0'))
            if endpoint.free_symbols:raise SafeMathError('Limit point must be constant.')
            side=payload.get('side','both')
            if side not in ('both','left','right'):raise SafeMathError('Invalid limit direction.')
            if side=='both':
                l=sp.limit(expr,x,endpoint,dir='-')
                r=sp.limit(expr,x,endpoint,dir='+')
                if l != r and sp.simplify(l-r)!=0:
                    return json.dumps({'ok':True,'status':'does-not-exist','exact':f'left: {l}; right: {r}',
                                       'latex':f'\\lim_{{{var}\\to {sp.latex(endpoint)}^-}}={sp.latex(l)},\\quad \\lim_{{{var}\\to {sp.latex(endpoint)}^+}}={sp.latex(r)}',
                                       'approximate':None,'warning':'Two-sided limit does not exist.'})
                result=l
            else:result=sp.limit(expr,x,endpoint,dir='-' if side=='left' else '+')
        elif op=='laplace':result=sp.laplace_transform(expr,SYMBOLS['t'],SYMBOLS['s'],noconds=True)
        elif op=='inverse_laplace':result=sp.inverse_laplace_transform(expr,SYMBOLS['s'],SYMBOLS['t'])
        elif op=='apart':result=sp.apart(expr,x)
        else:result=sp.simplify(expr)
        has_integral=bool(result.has(sp.Integral,sp.LaplaceTransform,sp.InverseLaplaceTransform))
        approx=None
        if not result.free_symbols and result.is_number:
            try:
                val=sp.N(result,16)
                approx=str(val) if val.is_finite else None
            except (ValueError,TypeError):pass
        return json.dumps({'ok':True,'status':'unevaluated' if has_integral else 'ok',
                           'exact':str(result),'latex':sp.latex(result),'approximate':approx,
                           'warning':'SymPy left part of the operation unevaluated.' if has_integral else ''})
    except (SafeMathError,ValueError,ArithmeticError,TypeError) as exc:
        return json.dumps({'ok':False,'error':str(exc)})
    except Exception as exc:
        return json.dumps({'ok':False,'error':'Symbolic computation could not complete: '+type(exc).__name__})
