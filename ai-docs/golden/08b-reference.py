# GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
"""Independent test vectors for the algorithm register. Run separately from Node."""
import json
from fractions import Fraction
from math import factorial as fac, ceil, log2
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

def request(key):
    return key.partition('@')[0]
batch = ''.join(' '.join([request(k),*map(repr,x)])+'\n' for k,x in samples.items())
out = subprocess.check_output(['julia','--startup-file=no','--history-file=no',
                               Path(__file__).with_suffix('.jl')],input=batch,text=True).splitlines()
versions = dict(numpy=np.__version__,scipy=scipy.__version__,julia=out.pop(0),mpmath=mpmath.__version__)

def high(name,x,precision):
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
            s = max(0,ceil(log2(max(abs(x[0])+abs(x[2]),abs(x[1])+abs(x[3]))/5.371920351148152)))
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
    ref,s,rel = high(name,x,650 if name=='matrix' else 180)
    check,_,other = high(name,x,560 if name=='matrix' else 100)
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
