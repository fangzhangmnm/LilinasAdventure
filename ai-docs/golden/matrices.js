// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。复 Clifford 生成元只存相位和 Pauli 字。
// 相位以 i 的幂表示。正号在前，μ 从零起。奇数维最后一个生成元的符号独立选择。
function gammaWord(d,p,mu,basis,sign=1){
 if(![d,p,mu].every(Number.isSafeInteger)||d<1||mu<0||mu>=d||p<0||p>d||![1,-1].includes(sign))throw RangeError('维数、符号或指标越界');
 if(['Dirac','Weyl'].includes(basis)){
  if(d!==4||p!==1)throw RangeError('此预设限于 (+−−−)');
  return mu?{phase:1,word:'Y'+'XYZ'[mu-1]}:{phase:0,word:basis==='Dirac'?'ZI':'XI'}
 }
 if(!['Z','X'].includes(basis))throw RangeError('未知表象');
 const n=Math.floor(d/2),j=Math.floor(mu/2);
 let phase=+(mu>=p),word='Z'.repeat(j);
 if(j<n)word+=('XY'[mu%2]+'I'.repeat(n-j-1));else if(sign<0)phase+=2;
 if(basis==='X'){
  // 每个因子都以 Hadamard 变换换基。
  if(word.includes('Y'))phase+=2;
  word=word.replace(/[XZ]/g,c=>c==='X'?'Z':'X')
 }
 return {phase:phase%4,word}
}
function expandWord({phase,word}){
 if(word.length>4)throw RangeError('预览只展开到 16 阶');
 const P={I:[0,null,null,0],X:[null,0,0,null],Y:[null,3,1,null],Z:[0,null,null,2]};
 let a=[[phase]];
 for(const c of word){
  const b=a;
  a=Array.from({length:2*b.length},(_,r)=>Array.from({length:2*b.length},(_,s)=>{
   const u=b[r>>1][s>>1],v=P[c][2*(r%2)+s%2];return u==null||v==null?null:(u+v)%4
  }))
 }
 return a
}
// 任意实 2×2 示例。A = mI+B，B²=qI。近零用级数，避免重根处作除法。
function exp2([a,b,c,d]){
 const m=(a+d)/2,h=(a-d)/2,q=h*h+b*c,t=Math.sqrt(Math.abs(q));
 const u=q<0?Math.cos(t):Math.cosh(t),v=t<1e-5?1+q/6+q*q/120:(q<0?Math.sin(t):Math.sinh(t))/t;
 return [u+h*v,b*v,c*v,u-h*v].map(x=>x*Math.exp(m))
}
function matrixLab(root,g,s,item){
 const card=el('div',null,'neural'),bar=el('div',null,'line'),view=el('div',null,'matview');
 bar.append(choices(g.items.map((e,i)=>[i,e.label]),s.j,'矩阵试算',n=>change(+n)));card.append(bar);root.append(card);
 function table(rows,dest=view){
  const t=el('table',null,'matrix');
  for(const row of rows){const tr=t.insertRow();for(const v of row){const td=tr.insertCell();td.textContent=v;if(v==='0')td.style.color='#80909c'}}
  dest.append(t)
 }
 const options=(label,list,chosen,set)=>{
  const sel=choices(list,chosen,label,v=>{remember();set(v);render()});bar.append(sel)
 };
 const v=s.values,range=(n,f)=>Array.from({length:n},(_,i)=>[i,f(i)]);
 if(s.j===2){
  const cases={'转动':[0,-1,1,0],'剪切':[0,1,0,0],'零矩阵':[0,0,0,0],'伸缩':[1,0,0,-1]};
  for(const [name,data] of Object.entries(cases))bar.append(btn(name,()=>{remember();v.a=data;render()},'thin'));
  card.append(el('div','A  ·  编辑实矩阵，单元范围 −10 到 10','equation'));
  const grid=el('div',null,'matinputs');card.append(grid);
  const cells=(v.a??cases['转动']).map((x,i)=>{
   const e=el('input');Object.assign(e,{type:'number',step:'any',value:x,min:-10,max:10});e.setAttribute('aria-label','A'+(1+(i>>1))+(1+i%2));
   e.onfocus=()=>remember();e.oninput=()=>{v.a=cells.map(e=>e.value);draw()};grid.append(e);return e
  });
  const time=slider(card,s,'time',['t',-3,3,1,.01],draw);
  card.append(view);draw();
  function draw(){
   view.replaceChildren();
   const a=cells.map(e=>e.valueAsNumber*time());
   if(!a.every(Number.isFinite)||cells.some(e=>!e.validity.valid)){view.append('请填完四个数，每格在 −10 到 10 之间。');return}
   for(const [name,r] of [['矩阵指数  expm(tA)',exp2(a)],['逐项指数  exp(tA)',a.map(Math.exp)]]){
    view.append(el('strong',name));table([r.slice(0,2).map(fmt),r.slice(2).map(fmt)])
   }
  }
  item.hint='把 t 拉到零。矩阵指数给出单位阵，逐项指数给出全 1。这里只试实 2×2 的闭式公式，显示约五位有效数字。';return
 }
 let w,square=1;
 if(s.j===0){
  const key=v.pauli??'Y';options('Pauli',['I','X','Y','Z'].map(x=>[x,x==='I'?'单位阵 I':'σ'+x]),key,x=>v.pauli=x);w={phase:0,word:key}
 }else{
  const d=v.d??4,p=v.p??1,mu=v.mu??1,basis=v.basis??'Dirac';
  options('维数',range(64,i=>'D = '+(i+1)).map(([i,l])=>[i+1,l]),d,x=>{v.d=+x;v.p=Math.min(p,+x);v.mu=Math.min(mu,+x-1);v.basis='Z'});
  options('度规正负数',range(d+1,i=>'( +'+i+' , −'+(d-i)+' )'),p,x=>{v.p=+x;v.basis='Z'});
  const bases=[['Z','Pauli 串 · Z 基'],['X','Pauli 串 · X 基']];
  if(d===4&&p===1)bases.unshift(['Dirac','Dirac'],['Weyl','Weyl']);
  options('表象',bases,basis,x=>v.basis=x);
  options('上指标',range(d,i=>'γ^'+i),mu,x=>v.mu=+x);
  if(d%2)options('末项符号',[[1,'末项 +'],[-1,'末项 −']],v.sign??1,x=>v.sign=+x);
  w=gammaWord(d,p,mu,basis,v.sign??1);square=mu<p?1:-1
 }
 const n=2**w.word.length;
 const formula=['','i · ','−','−i · '][w.phase]+(w.word.split('').join(' ⊗ ')||'1');
 view.append(el('div',formula,'equation'),el('strong',n+' × '+n+'　 ·　 G² = '+(square===1?'I':'−I')));
 if(n<=16)table(expandWord(w).map(row=>row.map(t=>t===null?'0':['1','i','−1','−i'][t])));
 else view.append(el('p','只展示精确张量积，不展开稠密矩阵。'));
 card.append(view);
 if(s.j===0){
  const out=el('div',null,'matview'),a=expandWord(w);
  card.append(el('div','exp(−iθG) = cos θ I − i sin θ G','equation'));
  const angle=slider(card,s,'theta',['θ / π',-1,1,.25,.01],rotate);
  card.append(out);rotate();
  function rotate(){
   const t=angle()*Math.PI,c=Math.cos(t),sn=Math.sin(t);
   const print=x=>Math.abs(x)<1e-14?'0':fmt(x);
   out.replaceChildren();
   table(a.map((row,r)=>row.map((phase,col)=>{
    const u=print((r===col?c:0)+(phase==null?0:[0,1,0,-1][phase]*sn));
    const v=print(phase==null?0:[-1,0,1,0][phase]*sn);
    if(v==='0')return u;
    return (u==='0'?'':u+(+v>0?'+':''))+v+'i'
   })),out)
  }
 }
 item.hint=s.j===0?'X、Y、Z 是泡利矩阵。I 用来对照。':'复数表示。度规先正后负，γ 用上指标，从 0 开始。试在 (+−−−) 下切换 γ⁰ 的 Dirac 和 Weyl 表象。I、X、Y、Z 依次指单位阵和三块泡利矩阵。'
}
