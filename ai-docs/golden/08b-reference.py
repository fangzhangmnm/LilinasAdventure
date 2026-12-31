# GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
"""Independent test vectors for the algorithm register. Run separately from Node."""
import json
from fractions import Fraction
from math import factorial as fac, isfinite, isqrt
from pathlib import Path
import subprocess

import numpy as np
import scipy
from scipy import linalg, integrate, fft
import mpmath
from mpmath import mp

# Exact coefficient check: denominator times exp matches numerator through order 26.
c = [Fraction(fac(26-j)*fac(13),fac(26)*fac(j)*fac(13-j)) for j in range(14)]
for k in range(27):
    assert sum((-1)**j*c[j]/fac(k-j) for j in range(min(13,k)+1)) == (c[k] if k<14 else 0)

samples = {}
def add(name,*args):
    samples[name] = list(map(float,args))

for f in 'sin cos tan'.split():
    for x in [0.7,1647099.,3294197.9999999995,3294198.,1e20]:
        add(f+'@'+str(x),x)
for f in 'asin acos atan exp expm1 log log2 log10 log1p cbrt sinh cosh tanh asinh atanh'.split():
    add(f,0.7)
add('acosh',1.7)
add('atan2',-7,4)
add('pow',1.2,-2.5)
add('hypot',3e200,4e200)
for x in [1.,5.371920351148152,5.371920351148153,100.,1e8,1e16]:
    add('matrix@R'+str(x),0,-x,x,0)
for x in [1.,2.**30,2.**60]:
    add('matrix@J'+str(x),1,x,0,1)
add('matrix@nil',0,2**60,0,0)
add('matrix@diag',1,0,0,-20)
add('matrix@dense',1,2,3,4)
# Claude Code · 2026-12-31: inverses against exact fractions; 3 x 3 and below are written out, 4 x 4 is eliminated.
near = 2.**27
add('inverse@near',near,near-1,near+1,near)
for n in [3,4]:
    add(f'inverse@H{n}',*[1/(i+j+1) for i in range(n) for j in range(n)])

# Eigenvalues and singular values against mpmath at two precisions.
for key,x in dict(X=[0,1,1,0],general=[1,2,3,4],turn=[0,-1,1,0],shift=[0,0,1,1,0,0,0,1,0],jordan=[1,1,0,0,1,1,0,0,1],
                  H4=samples['inverse@H4'],graded=[1,1e-6,1e-12,1e-6,1e-6,1e-12,1e-12,1e-12,1e-12]).items():
    add('eigenvalues@'+key,*x)
for key,x in dict(general=[1,2,3,4],near=samples['inverse@near'],H4=samples['inverse@H4'],graded=[1,1,1,1e-8,2e-8,3e-8,1e-16,3e-16,7e-16]).items():
    add('singular@'+key,*x)
def spectrum(name,x,precision):
    with mp.workdps(precision):
        n = isqrt(len(x))
        A = mp.matrix([[mp.mpf(v) for v in x[i*n:i*n+n]] for i in range(n)])
        if name=='singular':
            return sorted((float(v) for v in mp.svd_r(A,compute_uv=False)),reverse=True)
        # Exact zeros where the high-precision result is nothing but rounding.
        values = [mp.chop(v,mp.mpf(10)**(-precision//4)) for v in mp.eig(A,left=False,right=False)]
        order = sorted((float(mp.re(v)),float(mp.im(v))) for v in values)
        return [v[0] for v in order]+[v[1] for v in order]
def ordered(values):
    order = sorted((float(v.real),float(v.imag)) for v in np.asarray(values,dtype=complex))
    return [v[0] for v in order]+[v[1] for v in order]

# How often a matrix is halved is asked of the program itself, so that the ideal column is of the same steps.
half = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {halvings} from './src/tensor/linalg.ts'; import {nested} from './src/tensor/index.ts';"
    "console.log(JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(process.argv[1])).map(([k,x])=>[k,halvings(nested([x.slice(0,2),x.slice(2)]))]))))",
    json.dumps({k:x for k,x in samples.items() if k.startswith('matrix@')})],
    cwd=Path(__file__).resolve().parents[2],text=True))
def exact_inverse(x):
    n = isqrt(len(x))
    rows = [[Fraction(v) for v in x[i*n:i*n+n]]+[Fraction(int(i==j)) for j in range(n)] for i in range(n)]
    for i in range(n):
        top = next(r for r in range(i,n) if rows[r][i])
        rows[i],rows[top] = rows[top],rows[i]
        rows[i] = [v/rows[i][i] for v in rows[i]]
        for r in range(n):
            if r!=i:
                rows[r] = [v-rows[r][i]*w for v,w in zip(rows[r],rows[i])]
    return [float(v) for row in rows for v in row[n:]]
def inverted(f,square):
    # a library that says there is none: null in every place
    try:
        y = f(square).ravel().tolist()
    except np.linalg.LinAlgError:
        y = [np.nan]*square.size
    return finite(y)
def finite(y):
    return [v if isfinite(v) else None for v in y]

def request(key):
    return key.partition('@')[0]
batch = ''.join(' '.join([request(k),*map(repr,x)])+'\n' for k,x in samples.items())
out = subprocess.check_output(['julia','--startup-file=no','--history-file=no',
                               Path(__file__).with_suffix('.jl')],input=batch,text=True).splitlines()
versions = dict(numpy=np.__version__,scipy=scipy.__version__,julia=out.pop(0),mpmath=mpmath.__version__)

def high(name,x,precision,s=None):
    with mp.workdps(precision):
        a = list(map(mp.mpf,x))
        if name=='matrix':
            A = mp.matrix([a[:2],a[2:]])
            # Closed forms for rotation and triangular matrices; generic exp for the dense case.
            if a[0]==a[3]==0 and a[1]==-a[2]:
                t = a[2]
                E = mp.matrix([[mp.cos(t),-mp.sin(t)],[mp.sin(t),mp.cos(t)]])
            elif a[2]==0 and a[0]==a[3]:
                E = mp.exp(a[0])*mp.matrix([[1,a[1]],[0,1]])
            elif a[2]==a[1]==0:
                E = mp.diag([mp.exp(a[0]),mp.exp(a[3])])
            else:
                E = mp.expm(A)
            # Ideal Padé, exact rational coefficients converted directly at working precision.
            def poly(X):
                Y = mp.zeros(2)
                for q in reversed(c):
                    Y = X*Y + mp.eye(2)*q.numerator/q.denominator
                return Y
            X = A/(2**s)
            Y = poly(-X)**-1 * poly(X)
            for _ in range(s):
                Y = Y*Y
            rel = max(map(abs,Y-E))/max(map(abs,E))
            return list(map(float,E)), s, mp.nstr(rel,5)
        f = {'atan2':mp.atan2, 'pow':mp.power, 'log2':lambda t:mp.log(t,2),
             'hypot':mp.hypot}.get(name) or getattr(mp,name)
        return [float(f(*a))], None, None

rows = {}
for (key,x),j in zip(samples.items(),out,strict=True):
    name = request(key)
    if name=='inverse':
        square = np.array(x).reshape(isqrt(len(x)),-1)
        rows[key] = dict(x=x,ref=exact_inverse(x),julia=finite(map(float,j.split())),
                         numpy=inverted(np.linalg.inv,square),scipy=inverted(linalg.inv,square))
        continue
    if name in ('eigenvalues','singular'):
        square = np.array(x).reshape(isqrt(len(x)),-1)
        ref = spectrum(name,x,80)
        assert ref == spectrum(name,x,120), key
        f = (lambda m:ordered(m.eigvals(square))) if name=='eigenvalues' else (lambda m:(np.linalg.svd(square,compute_uv=False) if m is np.linalg else linalg.svdvals(square)).tolist())
        rows[key] = dict(x=x,ref=ref,julia=list(map(float,j.split())),numpy=f(np.linalg),scipy=f(linalg))
        continue
    ref,s,rel = high(name,x,650 if name=='matrix' else 180,half.get(key))
    check,_,other = high(name,x,560 if name=='matrix' else 100,half.get(key))
    assert ref == check and rel == other, key
    row = dict(x=x,ref=ref,julia=list(map(float,j.split())))
    if name=='matrix':
        row.update(s=s,ideal=rel,scipy=linalg.expm(np.array(x).reshape(2,2)).ravel().tolist())
    else:
        f = getattr(np,{'pow':'power','atan2':'arctan2'}.get(name,name))
        row.update(numpy=[float(f(*x))])
    rows[key] = row

# SIR over one second with recovery 0 has logistic closed form.
initial = .125
with mp.workdps(100):
    sir = float(1/(1+7*mp.exp(-1)))
ode = integrate.solve_ivp(lambda t,y:[-y[0]*y[1],y[0]*y[1]],(0,1),[1-initial,initial],
                          method='DOP853',rtol=1e-13,atol=1e-15)
assert ode.success
rows['sir_infected'] = dict(x=[1,0,initial],ref=[sir],scipy=[float(ode.y[1,-1])])
# Periodic Hann window, bin-amplitude convention. Only interior bins have a conjugate partner.
scope = {}
for key,unit,k in [('interior',[0,1,0,-1]*2,2),('nyquist',[1,-1]*4,4)]:
    samples = np.array(unit,dtype=float)
    weights = np.hanning(len(samples)+1)[:-1]
    y = (samples-samples.mean())*weights
    scale = (1 if k==len(y)//2 else 2)/weights.sum()
    scope[key] = dict(x=unit,k=k,ref=1,numpy=float(abs(np.fft.rfft(y)[k])*scale),
                      scipy=float(abs(fft.rfft(y)[k])*scale))
print(json.dumps(dict(versions=versions,rows=rows,scope=scope),allow_nan=False,indent=2))
