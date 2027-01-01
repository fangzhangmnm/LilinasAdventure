// 08b-calculus.py 用：把莉莉娜自己的答案写出来。node ai-docs/golden/08b-calculus.mjs <进> <出>
// created 2026-12-31 by Claude Code
import {readFileSync,writeFileSync} from 'node:fs';
import * as T from '../../src/tensor/index.ts';
import {derivativeOf,integralOf,rootOf} from '../../src/calculus.ts';
const {lsq,A}=JSON.parse(readFileSync(process.argv[2],'utf8'));
const read=({shape,re,im})=>im?T.fromParts(shape,re,im):T.fromFlat(shape,re),say=x=>x===null?null:{re:[...T.copied(T.re(x))],im:[...T.copied(T.im(x))]};
const a=read(A),n=T.shapeOf(a)[0],i=T.complex(0,1),wave=t=>T.expm(T.mul(a,t));
writeFileSync(process.argv[3],JSON.stringify({
 lsq:lsq.map(([p,q])=>say(T.leastSquares(read(p),read(q)))),
 area:say(integralOf(wave,0,1,()=>{})),slope:say(derivativeOf(wave,.7)),arc:say(integralOf(z=>T.exp(T.mul(z,z)),0,T.complex(1,1),()=>{})),
 hess:say(derivativeOf(v=>derivativeOf(w=>T.log(T.add(1,T.dot(w,T.matmul(a,w)))),v),T.nested([.1,.2,-.1,.3]))),
 steep:say(derivativeOf(z=>T.exp(T.mul(z,z)),T.complex(.3,.4))),root:say(rootOf(x=>T.sub(T.matmul(x,x),T.add(a,T.mul(T.identity(n),9))),T.mul(T.identity(n),3))),zero:say(rootOf(z=>T.sub(T.exp(z),T.complex(-2,0)),T.complex(1,2))),
}));
