# GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
"""Regenerate binary64 comparisons separately from the SVG. No library vote."""
from fractions import Fraction
import json
import math
from pathlib import Path
import subprocess

import mpmath
from mpmath import mp
import numpy as np
import scipy
from scipy import integrate, linalg, special as sp

base = Path(__file__).resolve().parent
x, y = Fraction(0.1), Fraction(0.2)
n = 2**27
a, b = [3e200, 4e200], [3e-200, 4e-200]
m = np.array([[n, n-1], [n+1, n]], dtype=np.float64)
# Exact operations on the binary64 inputs, including the cut point of the pulse.
exact = dict(sum=x+y, q=1//x, mod=1%x, round=math.floor(Fraction(math.nextafter(.5,0)) + Fraction(1,2)), tie=-1,
             beta=Fraction(math.factorial(89)*math.factorial(99), math.factorial(189)),
             sind=0, comb=math.comb(200,199), det=n*n-(n-1)*(n+1), area=Fraction(1,3),
             pulse=Fraction(1e-5)*100000)

def references(digits):
    with mp.workdps(digits):
        def length(v):
            return mp.sqrt(sum(mp.mpf(t)**2 for t in v))
        small = mp.log1p(mp.exp(-40))
        result = dict(sin=mp.sin(mp.mpf(math.pi)), hypot=length(a), erf=mp.erf(1),
                      erfc=mp.erfc(8), gamma=mp.gamma(mp.mpf('0.5')),
                      j=mp.besselj(2,3), normal=mp.erfc(8/mp.sqrt(2))/2,
                      sigmoid=1/(1+mp.exp(40)), soft=small, bce=small,
                      gelu=-3*mp.erfc(3/mp.sqrt(2))/2,
                      tanh=-mp.mpf('1.5')*(1+mp.tanh(mp.sqrt(2/mp.pi)*(-3-mp.mpf('0.044715')*27))),
                      norm=length(a), tiny=length(b))
        return {k: float(v) for k,v in (exact | result).items()}

ref = references(170)
assert ref == references(90)
with np.errstate(all='ignore'):
    numpy = dict(sum=np.add(.1,.2), q=np.floor_divide(1.,.1), mod=np.remainder(1.,.1),
                 round=np.rint(np.nextafter(.5,0.)), tie=np.rint(-1.5), sin=np.sin(np.pi), hypot=np.hypot(*a),
                 sigmoid=1/(1+np.exp(40.)), soft=np.logaddexp(0.,-40.),
                 tanh=-1.5*(1+np.tanh(np.sqrt(2/np.pi)*(-3-.044715*27))),
                 norm=np.linalg.norm(a), tiny=np.linalg.norm(b), det=np.linalg.det(m))
sc = dict(sind=sp.sindg(180.), comb=sp.comb(200,199), erf=sp.erf(1.), erfc=sp.erfc(8.),
          gamma=sp.gamma(.5), beta=sp.beta(90.,100.), j=sp.jv(2,3.), normal=sp.ndtr(-8.),
          sigmoid=sp.expit(-40.), soft=sp.softplus(-40.), bce=-sp.log_expit(40.),
          gelu=-3*sp.ndtr(-3.), norm=linalg.norm(a), tiny=linalg.norm(b), det=linalg.det(m),
          area=integrate.quad(lambda t:t*t,0,1)[0],
          pulse=integrate.quad(lambda t:1e5 if t<1e-5 else 0.,0,1)[0])
lines = subprocess.check_output(['julia','--startup-file=no','--history-file=no',
                                 base/'08-reference.jl'],text=True).splitlines()
jl = dict(line.split('\t') for line in lines)
versions = dict(numpy=np.__version__, scipy=scipy.__version__, julia=jl.pop('versions'), mpmath=mpmath.__version__)
assert (numpy.keys() | sc.keys() | jl.keys()) <= ref.keys()
data = {'versions':versions, 'rows':{}}
for k, target in ref.items():
    row = {'ref':repr(target), 'method':'exact' if k in exact else 'mp'}
    for name, column in [('numpy',numpy),('scipy',sc),('julia',jl)]:
        if k in column:
            v = float(column[k])
            row[name] = repr(v) if math.isfinite(v) else str(v).replace('inf','Infinity')
    data['rows'][k] = row
print(json.dumps(data, indent=2, allow_nan=False))
