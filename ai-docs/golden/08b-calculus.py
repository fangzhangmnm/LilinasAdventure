# 最小二乘，和矩阵、复数的积分、求导、求根，对 mpmath 50 位参照的相对误差，SciPy 并排。在莉莉娜仓根运行：python3 ai-docs/golden/08b-calculus.py。需要 numpy、scipy、mpmath。
# created 2026-12-31 by Claude Code
import json,os,subprocess,tempfile,numpy as np,mpmath as mp,scipy.linalg as L,scipy.integrate as I
HERE=os.path.dirname(os.path.abspath(__file__)); S=tempfile.mkdtemp(); mp.mp.dps=50; rng=np.random.default_rng(7)
def put(x): x=np.asarray(x); return dict(shape=list(x.shape),re=np.real(x).ravel().tolist(),**({'im':np.imag(x).ravel().tolist()} if np.iscomplexobj(x) else {}))
def M(x): x=np.atleast_2d(np.asarray(x)); return mp.matrix([[mp.mpc(complex(v)) for v in r] for r in x])
def off(x,y):
  y=np.array([[complex(y[i,j]) for j in range(y.cols)] for i in range(y.rows)]); return float(np.linalg.norm(np.asarray(x).reshape(y.shape)-y)/np.linalg.norm(y))
def cx(d,shape): return (np.array(d['re'])+1j*np.array(d['im'])).reshape(shape)
cases=[('直线拟合 20 点',np.c_[np.ones(20),np.arange(20.)],rng.normal(size=20)+np.arange(20)),('7×3',rng.normal(size=(7,3)),rng.normal(size=(7,2))),('3×7 最短',rng.normal(size=(3,7)),rng.normal(size=(3,2))),
 ('6×4 复数',rng.normal(size=(6,4))+1j*rng.normal(size=(6,4)),rng.normal(size=(6,1))+0j),('Vandermonde 12×8',np.vander(np.linspace(0,1,12),8),np.sin(np.arange(12.))),('40×10',rng.normal(size=(40,10)),rng.normal(size=40)),('大小差 1e8',rng.normal(size=(8,3))*[1,1e4,1e-4],rng.normal(size=8))]
deficient=(rng.integers(-3,4,(7,2))@rng.integers(-3,4,(2,4))).astype(float); cases.append(('7×4 秩 2',deficient,rng.normal(size=7)))
A=rng.normal(size=(4,4)); json.dump(dict(lsq=[[put(a),put(b)] for _,a,b in cases],A=put(A)),open(S+'/i.json','w'))
subprocess.run(['node',HERE+'/08b-calculus.mjs',S+'/i.json',S+'/o.json'],check=True,stderr=subprocess.DEVNULL); out=json.load(open(S+'/o.json'))
for (name,a,b),d in zip(cases,out['lsq']):
  B=M(b.reshape(len(b),-1)); P=M(a); r=np.linalg.matrix_rank(a)
  if r==a.shape[1]: X=mp.lu_solve(P.H*P,P.H*B) if B.cols==1 else mp.inverse(P.H*P)*(P.H*B)
  elif r==a.shape[0]: X=P.H*(mp.inverse(P*P.H)*B)
  else: # A = F G，F、G 满秩
    import scipy.linalg as s; q=s.qr(a,pivoting=True)[2][:r]; F=P.copy(); F=mp.matrix([[P[i,int(j)] for j in q] for i in range(P.rows)]); G=mp.inverse(F.H*F)*(F.H*P); X=G.H*(mp.inverse(G*G.H)*(mp.inverse(F.H*F)*(F.H*B)))
  shape=(a.shape[1],B.cols); print(f"{name:16} 莉莉娜 {off(cx(d,shape),X):.1e}  SciPy {off(L.lstsq(a,b)[0].reshape(shape),X):.1e}")
P=M(A); E=lambda t: mp.expm(P*t); one=mp.eye(4)
area=mp.inverse(P)*(E(1)-one); print(f"∫ expm(tA) 0..1   莉莉娜 {off(cx(out['area'],(4,4)),area):.1e}  SciPy quad_vec {off(I.quad_vec(lambda t:L.expm(A*t),0,1,epsrel=1e-10)[0],area):.1e}")
print(f"d/dt expm(tA)     莉莉娜 {off(cx(out['slope'],(4,4)),P*E(mp.mpf(.7))):.1e}")
v0=mp.matrix([.1,.2,-.1,.3]); Q=P+P.T; q=1+(v0.T*P*v0)[0]; G=Q*v0; print(f"ln(1+vᵀAv) 的二阶导 莉莉娜 {off(cx(out['hess'],(4,4)),Q/q-G*G.T/q**2):.1e}")
one1=lambda v: mp.matrix([[v]]); g=lambda z: mp.exp(z*z); z=mp.mpc(.3,.4)
print(f"∫ exp(z²) 0..1+i  莉莉娜 {off(cx(out['arc'],(1,1)),one1(mp.quad(g,[0,mp.mpc(1,1)]))):.1e}"); print(f"d/dz exp(z²)      莉莉娜 {off(cx(out['steep'],(1,1)),one1(2*z*g(z))):.1e}")
R=mp.sqrtm(P+9*one); print(f"X X = A + 9       莉莉娜 {off(cx(out['root'],(4,4)),R):.1e}"); print(f"exp z = −2        莉莉娜 {off(cx(out['zero'],(1,1)),one1(mp.mpc(mp.log(2),mp.pi))):.1e}")
