// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。离线手册小试验。标量、门控和向量分别处理。
const clamp01=x=>Math.min(1,Math.max(0,x));
const sigmoid=x=>1/(1+Math.exp(-x));
const softplus=x=>Math.max(x,0)+Math.log1p(Math.exp(-Math.abs(x)));
const leaky=(x,a)=>x>=0?x:a*x;
const gelu=x=>0.5*x*(1+Math.tanh(Math.sqrt(2/Math.PI)*(x+0.044715*x*x*x)));
const scalar={
 ReLU:x=>Math.max(0,x),ReLU6:x=>Math.min(6,Math.max(0,x)),
 LeakyReLU:x=>leaky(x,0.01),PReLU:x=>leaky(x,0.25),RReLU:x=>leaky(x,(1/8+1/3)/2),
 ELU:x=>x>0?x:Math.expm1(x),CELU:x=>x>0?x:2*Math.expm1(x/2),
 SELU:x=>1.0507009873554805*(x>0?x:1.6732632423543772*Math.expm1(x)),
 GELU:gelu,SiLU:x=>x*sigmoid(x),Mish:x=>x*Math.tanh(softplus(x)),Hardswish:x=>x*clamp01((x+3)/6),
 Sigmoid:sigmoid,LogSigmoid:x=>-softplus(-x),Hardsigmoid:x=>clamp01((x+3)/6),SparseSigmoid:x=>clamp01((x+1)/2),
 Tanh:Math.tanh,Hardtanh:x=>Math.max(-1,Math.min(1,x)),Softsign:x=>x/(1+Math.abs(x)),
 Softplus:softplus,SparsePlus:x=>x<=-1?0:x>=1?x:(x+1)**2/4,Squareplus:x=>(x+Math.hypot(x,2))/2,Exponential:Math.exp,
 Linear:x=>x,Step:x=>x>=0?1:0,Threshold:x=>x>1?x:0,
 Hardshrink:x=>Math.abs(x)>.5?x:0,Softshrink:x=>Math.sign(x)*Math.max(Math.abs(x)-.5,0),Tanhshrink:x=>x-Math.tanh(x)
};
const gates={GLU:sigmoid,ReGLU:scalar.ReLU,GEGLU:gelu,SwiGLU:scalar.SiLU};
function activate(fn,xs){
 if(Object.hasOwn(scalar,fn))return [scalar[fn](xs[0])];
 if(Object.hasOwn(gates,fn))return [xs[0]*gates[fn](xs[1])];
 if(fn==='Sparsemax'){
  let sum=0,tau=0;
  xs.slice().sort((a,b)=>b-a).forEach((x,i)=>{sum+=x;if(1+(i+1)*x>sum)tau=(sum-1)/(i+1)});
  return xs.map(x=>Math.max(0,x-tau));
 }
 if(!['Softmax','LogSoftmax','Softmin','Softmax2d'].includes(fn))throw Error('未登记的激活函数 '+fn);
 const raw=fn==='Softmin'?xs.map(x=>-x):xs;
 const peak=Math.max(...raw),shift=raw.map(x=>x-peak);
 const norm=Math.log(shift.reduce((sum,x)=>sum+Math.exp(x),0));
 return shift.map(x=>fn==='LogSoftmax'?x-norm:Math.exp(x-norm));
}
function neurons(root,g,s,item){
 const fn=item.fn,vector=g.mode==='vector',gate=g.mode==='gate',ink=packages[g.pkg][1];
 const panel=el('div',null,'neural'),row=el('div',null,'line');
 const subset=groups.filter(t=>t.pkg===8);
 row.append(choices(subset.map(t=>[groups.indexOf(t),t.name]),current,'激活分组',v=>openGroup(+v)));
 const select=choices(g.items.map((it,j)=>[j,it.label]),s.j,'激活函数',j=>change(+j));
 select.className='neuron';row.append(select);panel.append(row);
 const controls=el('div',null,'adjust'),graph=el('canvas'),readout=el('div',null,'reading');
 graph.width=960;graph.height=350;graph.setAttribute('role','img');readout.setAttribute('aria-live','polite');
 const labels=vector?(fn==='Softmax2d'?['通道 1','通道 2','通道 3']:['分数 1','分数 2','分数 3']):gate?['值','门']:['输入 x'];
 const xs=s.inputs??=(vector?[1,2,3]:gate?[2,1]:[-1]);
 const fmt=x=>Number(x.toFixed(5)).toString();
 function draw(){
  const ys=activate(fn,xs);
  const msg='输出  '+ys.map(fmt).join('   /   ');
  readout.textContent=msg;graph.setAttribute('aria-label',item.label+'，输入 '+xs.join('、')+'，'+msg);
  const c=graph.getContext('2d');c.clearRect(0,0,960,350);c.save();c.scale(2,2);
  c.font='13px system-ui';c.textBaseline='middle';c.lineWidth=1;
  if(vector){
   const scale=Math.max(1,...ys.map(Math.abs));
   ys.forEach((y,i)=>{
    const h=21+53*i;c.fillStyle='#334962';c.fillText(labels[i],12,h+8);
    c.fillStyle='#e5e9f1';c.fillRect(72,h,307,16);c.fillStyle=ink;
    const w=Math.abs(y)/scale*307;c.fillRect(y<0?379-w:72,h,w,16);c.fillText(fmt(y),389,h+8)
   });
  }else{
   const fnAt=x=>activate(fn,gate?[xs[0],x]:[x])[0],a=gate?xs[1]:xs[0];
   const samples=Array.from({length:321},(_,i)=>fnAt(i/20-8));
   const hi=Math.max(1,...samples),lo=Math.min(0,...samples);
   const X=x=>263+x*24.5,Y=y=>144-(y-lo)*126/(hi-lo);
   c.strokeStyle='#cbd4df';c.beginPath();
   for(const x of [-8,-4,0,4,8]){c.moveTo(X(x),13);c.lineTo(X(x),147);c.fillStyle='#40536a';c.fillText(String(x),X(x)-6,162)}
   for(const y of new Set([hi,0,lo])){c.moveTo(67,Y(y));c.lineTo(459,Y(y));c.fillText(String(+y.toPrecision(4)),5,Y(y))}
   c.stroke();c.beginPath();c.strokeStyle=ink;c.lineWidth=2.5;
   samples.forEach((y,i)=>{
    const x=i/20-8,skip=(fn==='Step'&&x===0)||(fn==='Threshold'&&i===181)||(fn==='Hardshrink'&&(i===150||i===171));
    if(!i||skip)c.moveTo(X(x),Y(y));else c.lineTo(X(x),Y(y))
   });c.stroke();c.beginPath();c.fillStyle='#d26419';c.arc(X(a),Y(ys[0]),5,0,Math.PI*2);c.fill();
  }
  c.restore()
 }
 labels.forEach((name,i)=>{
  const label=el('label',name),v=el('input'),y=el('output',xs[i]);v.type='range';v.min=-8;v.max=8;v.step=.05;v.value=xs[i];v.setAttribute('aria-label',name);
  v.onpointerdown=()=>remember();v.onkeydown=e=>{if(!e.repeat)remember()};
  v.oninput=()=>{xs[i]=Number(v.value);y.textContent=v.value;draw()};label.append(v,y);controls.append(label)
 });
 panel.append(controls,graph,readout,el('p',vector?(fn==='LogSoftmax'?'条形从右往左显示对数的大小。':'改变一项输入，观察整组输出。'):gate?'横轴为门的输入。拖动「值」改变整条曲线。':'横轴是输入，橙点对应当前输出。','small'));
 root.append(panel);draw()
}
