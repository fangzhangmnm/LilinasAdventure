// GPT-6（小版本、变体未知）· Codex · 2026-12-29 美东。离线样稿，定义域与参数见 registry。
const sigmoid=x=>1/(1+Math.exp(-x));
const ramp=(x,a=0)=>x>=0?x:a*x;
const saturation=(x,V,K)=>V*x/(K+x);
const curves={
 Step:(x,t)=>+(x>=t),ReLU:ramp,Sigmoid:(x,b)=>sigmoid(b*x),Tanh:Math.tanh,
 Softplus:(x,b)=>b===0?NaN:(b>0?Math.max(x,0):Math.min(x,0))+Math.log1p(Math.exp(-Math.abs(b*x)))/b,
 SiLU:(x,b)=>x*sigmoid(b*x),
 NormalGELU:x=>{let term=x,sum=x;for(let k=1;k<=80;k++){term*=x*x/(2*k+1);sum+=term}return x*(.5+Math.exp(-x*x/2)*sum/Math.sqrt(2*Math.PI))},
 GELU:x=>.5*x*(1+Math.tanh(Math.sqrt(2/Math.PI)*(x+.044715*x*x*x))),
 LIF:(x,t,r)=>x<=1?0:1000/(r+t*Math.log1p(1/(x-1))),
 Hill:(x,k,n)=>x**n/(x**n+k**n),Michaelis:saturation,
 Call:(x,k)=>ramp(x-k),Discount:(x,r)=>Math.exp(-r*x),
 Spring:(x,k)=>-k*x,Resonance:(x,z)=>1/Math.hypot(1-x*x,2*z*x),
 Relax:(x,t)=>Math.exp(-x/t),Weibull:(x,s,m)=>-Math.expm1(-((x/s)**m)),
 Holling:(x,a,h)=>saturation(x,1/h,1/(a*h)),Growth:(x,r,k)=>r*x*(1-x/k)
};
function slider(parent,s,key,[label,min,max,initial,step],refresh){
 const row=el('label',label),input=el('input'),out=el('output');
 const v=s.values[key]??initial;
 Object.assign(input,{type:'range',min,max,step,value:v});out.value=v;
 input.onfocus=()=>remember();
 input.oninput=()=>{out.value=input.value;s.values[key]=+input.value;refresh()};
 row.append(input,out);parent.append(row);return ()=>+input.value
}
const fmt=x=>Number(x.toPrecision(5)).toString();
function neurons(root,g,s,item){
 const card=el('div',null,'neural'),canvas=el('canvas'),result=el('div',null,'reading');
 const title=el('div',null,'line');title.append(choices(g.items.map((r,j)=>[j,r.label]),s.j,'响应曲线',v=>change(+v)),result);
 card.append(title,el('div',item.formula,'equation'),canvas);
 const controls=[item.x,...item.params].map((spec,i)=>slider(card,s,i?item.fn+i:'x:'+spec.slice(0,3).join(),spec,draw));
 const twin={LIF:'ReLU',Michaelis:'Holling',Holling:'Michaelis',ReLU:'Call',Call:'ReLU',Relax:'Discount',Discount:'Relax'}[item.fn];
 if(twin){const e=entry(groups.flatMap(q=>q.items).find(q=>q.fn===twin).code);card.append(btn('对照另一门学科 · '+e.label,()=>openGroup(e.i,e.j),'thin'))}
 canvas.width=900;canvas.height=356;root.append(card);draw();
 function draw(){
  const [x,...p]=controls.map(f=>f()),f=t=>curves[item.fn](t,...p),[,lo,hi]=item.x;
  const vals=Array.from({length:601},(_,i)=>f(lo+(hi-lo)*i/600));
  const max=Math.max(0,...vals),min=Math.min(0,...vals),span=max-min||1;
  const X=t=>78+(t-lo)/(hi-lo)*788,Y=y=>298-263*(y-min)/span;
  result.textContent='→ '+fmt(f(x));canvas.setAttribute('aria-label',item.label+' '+x+' → '+fmt(f(x)));
  const c=canvas.getContext('2d');c.clearRect(0,0,900,356);
  c.lineWidth=2;c.font='23px system-ui';c.fillStyle='#455b6d';
  for(let i=0;i<=4;i++){
   c.strokeStyle='#e4ecee';c.beginPath();c.moveTo(78+197*i,35);c.lineTo(78+197*i,298);c.moveTo(78,35+65.75*i);c.lineTo(866,35+65.75*i);c.stroke()
  }
  c.strokeStyle='#91aaba';c.beginPath();c.moveTo(X(0),35);c.lineTo(X(0),298);c.moveTo(78,Y(0));c.lineTo(866,Y(0));c.stroke();
  c.textAlign='center';for(const v of new Set([lo,(hi+lo)/2,hi]))c.fillText(v,X(v),334);
  c.textAlign='right';for(const v of new Set([min,max]))c.fillText(fmt(v),70,Y(v)+7,65);
  c.strokeStyle='#067967';c.lineWidth=5;c.beginPath();
  vals.forEach((v,i)=>{if(i&&item.fn==='Step'&&v!==vals[i-1])c.moveTo(X(p[0]),Y(v));c.lineTo(78+788*i/600,Y(v))});c.stroke();
  c.fillStyle='#cc5823';c.beginPath();c.arc(X(x),Y(f(x)),10,0,2*Math.PI);c.fill()
 }
}
