# 矩阵函数对 mpmath 60 位参照的误差，和 SciPy 并排。在莉莉娜仓根运行：python3 ai-docs/golden/08b-matfun.py。需要 numpy、scipy、mpmath。
# created 2026-12-31 by Claude Code
import json,subprocess,sys,numpy as np,mpmath as mp,scipy.linalg as L,cmath,warnings
warnings.filterwarnings('ignore')
import tempfile,os
S=tempfile.mkdtemp(); HERE=os.path.dirname(os.path.abspath(__file__)); mp.mp.dps=60
x,w=np.polynomial.legendre.leggauss(7); print('GL', [float(mp.nstr(v,17)) for v in (x+1)/2]); print(list(w/2))
rng=np.random.default_rng(5); M={}
M['1234']=[[1,2],[3,4]]; M['X']=[[0,1],[1,0]]; M['Y']=[[0,-1j],[1j,0]]; M['spd']=[[2,1],[1,2]]; M['tri']=[[1,1e6],[0,2]]; M['jordan']=[[2,1],[0,2]]; M['turn']=[[0,-1],[1,0]]
M['close']=[[1,1],[0,1+1e-9]]; M['r5']=rng.normal(size=(5,5)); M['c5']=rng.normal(size=(5,5))+1j*rng.normal(size=(5,5)); g=rng.normal(size=(6,6)); M['pos6']=g@g.T+np.triu(rng.normal(size=(6,6)))*.3; M['sym6']=g+g.T
M['tri4']=np.triu(rng.normal(size=(4,4)))+np.diag([1,2,3,4.]); M['small']=np.array([[1e-9,2e-9],[3e-9,1e-9]]); M['big']=[[30,1],[2,-20]]; M['r20']=rng.normal(size=(20,20))
M['neg']=[[-1,1],[0,-2]]
cases=[];
for k,m in M.items():
  m=np.array(m); c=bool(np.iscomplexobj(m)); base=dict(k=k,n=len(m),re=np.real(m).ravel().tolist(),im=np.imag(m).ravel().tolist(),complex=c)
  for f in 'sqrtm logm sinm cosm tanm sinhm coshm tanhm'.split(): cases.append(dict(base,f=f))
  for p in (2,-1,3,0.5,1.5,0.3,-0.7,2.9): cases.append(dict(base,f='pow',p=p))
  cases.append(dict(base,f='of',p=2)); cases.append(dict(base,f='of',p=-3))
zs=[[a,b] for a in (-3,-1,-.5,-1e-8,0.,1e-9,.3,1,1.0000001,7,1e10) for b in (-2,-1e-7,1e-12,.4,1,50)]
json.dump(cases,open(S+'/c.json','w')); json.dump(zs,open(S+'/z.json','w'))
subprocess.run(['node',HERE+'/08b-matfun.mjs',S+'/c.json',S+'/o.json',S+'/z.json',S+'/zo.json'],check=True,stderr=subprocess.DEVNULL)
out=json.load(open(S+'/o.json'))
def mpm(c): return mp.matrix(c['n'],c['n'])+mp.matrix([[mp.mpc(c['re'][i*c['n']+j],c['im'][i*c['n']+j]) for j in range(c['n'])] for i in range(c['n'])])
fro=lambda X: mp.sqrt(sum(abs(v)**2 for v in X))
def byeig(A,g):
  E,V=mp.eig(A)
  E=[mp.mpc(e.real,0) if abs(e.imag)<mp.mpf(10)**-45*(1+abs(e)) else e for e in map(mp.mpc,E)]
  return V*mp.diag([g(e) for e in E])*V**-1
def ref(c):
  A=mpm(c); f=c['f']
  if c['k']!='jordan':
    if f=='sqrtm': return byeig(A,mp.sqrt)
    if f=='logm': return byeig(A,mp.log)
    if f=='pow' and c['p']!=int(c['p']): return byeig(A,lambda e: mp.exp(mp.log(e)*mp.mpf(c['p'])))
  if f=='pow':
    p=c['p']
    if p==int(p): return A**int(p)
    return mp.expm(mp.logm(A)*mp.mpf(p)) if True else 0
  if f=='of': return mp.expm(A*mp.log(mp.mpf(c['p'])))
  if f in('sqrtm','logm'): return getattr(mp,f)(A)
  e=lambda s: mp.expm(A*s)
  if f=='cosm': return (e(1j)+e(-1j))/2
  if f=='sinm': return (e(1j)-e(-1j))/2j
  if f=='coshm': return (e(1)+e(-1))/2
  if f=='sinhm': return (e(1)-e(-1))/2
  if f=='tanm': return ((e(1j)+e(-1j))/2)**-1*((e(1j)-e(-1j))/2j)
  return ((e(1)+e(-1))/2)**-1*((e(1)-e(-1))/2)
def sci(c):
  A=(np.array(c['re'])+1j*np.array(c['im'])).reshape(c['n'],-1); A=A if c['complex'] else A.real
  f=c['f']
  try:
    if f=='pow': return np.linalg.matrix_power(A,int(c['p'])) if c['p']==int(c['p']) else L.fractional_matrix_power(A,c['p'])
    if f=='of': return L.expm(A*(np.log(c['p']) if c['p']>0 else cmath.log(c['p'])))
    return getattr(L,f)(A)
  except Exception as e: return np.full(A.shape,np.nan)
for c,o in zip(cases,out):
  n=c['n']
  try: R=ref(c)
  except Exception as e: print(c['k'],c['f'],c.get('p'),'REF',e); continue
  nr=fro(R)
  def err(re,im):
    try: return float(fro(mp.matrix([[mp.mpc(float(re[i*n+j]),float(im[i*n+j])) for j in range(n)] for i in range(n)])-R)/nr) if nr else -1
    except Exception as e: return float('nan')
  a=err(o['re'],o['im']); s=sci(c); b=err(np.real(s).ravel(),np.imag(s).ravel())
  if not(a<1e-14) : print(f"{c['k']:7}{c['f']:6}{str(c.get('p','')):5} ours {a:.1e} scipy {b:.1e} complex {o['complex']} {o['ms']:.0f}ms")
print(len(cases),'cases; max ms',max(o['ms'] for o in out))
zo=json.load(open(S+'/zo.json')); worst={}
for f,v in zo.items():
  for z,q in zip(zs,v):
    Z=mp.mpc(*z); R=getattr(mp,f)(Z); 
    if f!='log10' : 
      e=max(abs(mp.mpf(q[0])-R.real)/(abs(R.real) or 1),abs(mp.mpf(q[1])-R.imag)/(abs(R.imag) or 1)) if None not in q else mp.inf
    else: e=abs(mp.mpc(*q)-R)/abs(R) if R!=0 else abs(mp.mpc(*q))
    worst.setdefault(f,[]).append((float(e),z))
for f,v in worst.items(): print(f,sorted(v,reverse=True,key=lambda t:t[0])[:4])
