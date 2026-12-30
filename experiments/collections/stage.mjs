// GPT-6（小版本、变体未知）· Codex · 2026-12-30（美东）
// SVG view of the last committed block state. The view has no game actions.
const group=(x,y,content)=>`<g transform="translate(${Number(x)} ${Number(y)})">${content}</g>`;
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const shadow='<ellipse rx="32" ry="6" fill="#142639" opacity=".24"/>';
const tree='<path d="M-4 0V-40h8V0" fill="#806554"/><path d="M0-95L-20-51H-13L-31-21Q0-15 30-21L12-51H19Z" fill="#488674"/><path d="M0-95L0-22L-31-21L-13-51H-20Z" fill="#65a079"/>';
const crystal='<path d="M0 0L-16-22L-10-40L0-29L8-62L17-42L9 0Z" fill="#5f90bc"/><path d="M0 0L8-62L17-42L9 0Z" fill="#82dcd9"/>';
function landscape(day){
  return `<defs><linearGradient id="sky" x2="0%" y2="100%"><stop stop-color="${day?"#91dcd7":"#132446"}"/><stop offset="1" stop-color="${day?"#ffefbe":"#52639c"}"/></linearGradient></defs>
  <path fill="url(#sky)" d="M0 0H960V188H0z"/>
  <circle cx="653" cy="48" r="32" fill="#fff8cf"/>${day?"":'<circle cx="665" cy="37" r="30" fill="#283c67"/>'}
  ${day?times(5,i=>group((87+i*261)%950,23+(i*17)%35,'<path d="M-45 0Q-42-13-20-10Q-7-36 14-13Q35-16 48 0Z" fill="#fffdeb" opacity=".78"/>')):
    times(55,i=>group((i*193)%958,(i*31)%102,'<path fill="#f3eabc" d="M0-2L1-1L3 0L1 1L0 3L-1 1L-3 0L-1-1Z"/>'))}
  <path d="M0 116L80 83L137 92L275 31L399 98L531 54L663 110L790 63L960 101V155H0Z" fill="${day?"#89bb9f":"#384e75"}"/>
  <path d="M0 109Q120 80 240 112T480 104T720 116T960 92V164H0Z" fill="${day?"#689d72":"#273955"}"/>
  ${[8,34,140,375,402,425,593,710,884,950].map((x,i)=>group(x,138,'<g transform="scale('+(0.53+(i%4)*.2)+')">'+(day?tree:crystal)+'</g>')).join("")}
  <path d="M0 130H960V188H0Z" fill="${day?"#97c879":"#547690"}"/><path d="M0 138H960V166H0Z" fill="${day?"#edd69b":"#859aa7"}"/>
  <path d="M0 171H960V188H0Z" fill="${day?"#59885a":"#2b4767"}"/>
  ${times(56,i=>group(i*17,169+i%3,`<path d="M-8 0L-13 -8L-2 -3L0 -11L6 -4L12 -8L9 0" fill="${i%2?(day?"#599453":"#3f647e"):(day?"#71aa58":"#577e92")}"/>`))}
  ${times(29,i=>group(14+33*i,141+(i*7)%22,'<ellipse rx="5" ry="1.3" fill="#5b513f" opacity=".18"/>'))}`;
}
const gate='<path d="M-32 0V-52a32 32 0 0164 0V0Z" fill="#c0bba2" stroke="#4c6253" stroke-width="4"/><path d="M-20 0V-52a20 20 0 0140 0V0Z" fill="#28585a"/><path d="M-10-36H10m-8-8 8 8-8 8" stroke="#ffdf6f" stroke-width="5" fill="none"/><path d="M-6-86H6V-69H-6Z" fill="#f1de9a"/>';
function slime(i,hp){
  const fill=["#73d682","#d9a2f3","#78dbe6"][i%3];
  return shadow+`<g class="sway" stroke="#214754" stroke-width="3" stroke-linejoin="round">
    <path d="M-31-11C-29-39-14-47 0-47S29-39 31-11Q32 1 14-1L0-2L-14-1Q-32 1-31-11Z" fill="${fill}"/>
    <path d="M-21-32Q-17-38-10-39" fill="none" stroke="#fff" stroke-linecap="round" opacity=".85"/>
    <path d="M-7-24v5M7-24v5" stroke-linecap="round" stroke-width="5"/>
    <path d="M-4-14q4 5 8 0" fill="none" stroke-width="2"/></g>
    <rect x="-24" y="-64" width="48" height="8" rx="4" fill="#244d43"/><rect x="-22" y="-62" width="${Math.max(0,Math.min(44,Number(hp)*22))}" height="4" rx="2" fill="#ffe283"/>`;
}
function hammer(gold){
  return shadow+`<g transform="rotate(24 0 -45)" stroke="#182f49" stroke-width="3">
    <rect x="-6" y="-58" width="12" height="59" rx="3" fill="#c7926e"/>
    <path d="M-34-79H34V-44H-34Z" fill="${gold?"#edaa45":"#529ac7"}"/>
    <path d="M-28-72H28M-24-78V-45M24-78V-45" stroke="${gold?"#ffea8c":"#a7faff"}" stroke-width="5"/><path d="M0-71L10-61L0-51L-10-61Z" fill="#f9f6c4"/></g>
    <rect x="-39" y="-117" width="78" height="23" rx="10" fill="#132c42"/><text y="-100" fill="#fff3d7" font-size="15" font-weight="bold" text-anchor="middle">${gold?"金 · 假锤":"蓝 · 真锤"}</text>`;
}
function heroine(strike){
  return shadow+`<g stroke="#472b34" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-12-49Q-22-31-39-37Q-26-17-3-34" fill="#c74645"/>
    <path d="M-8-17L-10-3H-15M7-17L10-3H16" fill="none" stroke-width="7"/>
    <path d="M-10-41L-19-16Q0-11 17-17L8-43Z" fill="#cb4947"/>
    <path d="M-16-55V-46Q-14-35 3-36Q20-36 19-52L14-65L-12-63Z" fill="#ffdfad"/>
    <path d="M-17-43Q-26-46-20-64L-8-82L-4-71Q13-76 20-56L5-61L1-54L-6-58L-13-46Z" fill="#a22c45"/>
    <path d="M-4-49v3M11-49v3"/><path d="M-11-36Q0-31 11-36" stroke="#f8ce74" fill="none"/>
    <g transform="translate(15 -26) rotate(${strike?70:21})"><path d="M0 5V-9"/><path d="M-4-9L-3-34L0-42L4-34V-9Z" fill="#e8ffff"/>
    <path d="M-7-8H7" stroke="#87552d" stroke-width="6"/><circle r="4" fill="#ffcf91"/></g></g>`;
}
export function stage(s,strike=false){
  const day=s.get("scene")===1,player=s.get("player");
  let body=landscape(day);
  if(day){
    body+=group(s.get("gate"),149,gate);
    for(const [i,actor] of [...s.get("targets")].entries()){
      const x=s.get("pos").at(i+1),hp=s.get("health").get(actor);
      if(hp>0)body+=group(x,148,slime(i,hp));
      else if(s.get("drops").has(actor))body+=group(x,129,'<path fill="#ffeb9a" stroke="#4d5748" stroke-width="3" d="M0-15L13 0L0 15L-13 0Z"/>');
    }
  }else body+=group(s.get("goldX"),149,hammer(true))+group(s.get("blueX"),149,hammer(false));
  body+=group(player,158,heroine(strike));
  body+=`<rect x="13" y="11" rx="11" width="137" height="28" fill="#193e40" opacity=".9"/><text x="27" y="31" fill="#fff9d5" font-size="16" font-weight="bold">${day?"01　风铃草地":"02　双锤山谷"}</text>`;
  return `<svg viewBox="0 0 960 188" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="点地面移动">${body}</svg>`;
}
