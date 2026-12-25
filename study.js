// Study cards: typeset text, formulas, graphs, charts and worked answers drawn to a canvas.
const FONT='Oxanium,"Segoe UI",system-ui,sans-serif', PAD=26, MAXW=860;
const S=(v,n=400)=>String(v??'').slice(0,n), N=v=>{const n=Number(v);return Number.isFinite(n)?n:0};

/* ---- safe maths: a small parser, no eval ---- */
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,ln:Math.log,log:Math.log10,exp:Math.exp,sqrt:Math.sqrt,abs:Math.abs};
export function compile(src){
 const t=S(src).toLowerCase().replace(/\*\*/g,'^').replace(/[−–]/g,'-').match(/\d+\.?\d*|\.\d+|[a-z]+|[-+*/^()]/g)||[];let i=0;
 const sum=()=>{let a=prod();while(t[i]==='+'||t[i]==='-'){const o=t[i++],l=a,r=prod();a=o==='+'?x=>l(x)+r(x):x=>l(x)-r(x)}return a};
 const starts=k=>k!==undefined&&/^[\d.a-z(]/.test(k);
 const prod=()=>{let a=sign();for(;;){const l=a;if(t[i]==='*'){i++;const r=sign();a=x=>l(x)*r(x)}else if(t[i]==='/'){i++;const r=sign();a=x=>l(x)/r(x)}else if(starts(t[i])){const r=pow();a=x=>l(x)*r(x)}else return a}};
 const sign=()=>{if(t[i]==='-'){i++;const r=sign();return x=>-r(x)}if(t[i]==='+'){i++;return sign()}return pow()};
 const pow=()=>{const b=atom();if(t[i]==='^'){i++;const e=sign();return x=>{const B=b(x),E=e(x);return B<0&&Math.abs(E*3-Math.round(E*3))<1e-9&&E%1?-Math.pow(-B,E):Math.pow(B,E)}}return b};
 const atom=()=>{const k=t[i++];if(k==='('){const a=sum();if(t[i++]!==')')throw Error('bracket');return a}if(k==='x')return x=>x;if(k==='pi')return()=>Math.PI;if(k==='e')return()=>Math.E;if(FN[k]){const f=FN[k],a=t[i]==='('?atom():pow();return x=>f(a(x))}if(k!==undefined&&/^[\d.]/.test(k)){const n=parseFloat(k);return()=>n}throw Error('unknown '+k)};
 const f=sum();if(i<t.length)throw Error('extra '+t[i]);return f}

/* ---- formula pictures ---- */
let mj=null;
function mathjax(){return mj??=new Promise((ok,no)=>{window.MathJax={startup:{typeset:false},svg:{fontCache:'none'},options:{enableMenu:false}};const s=document.createElement('script');s.src='lib/tex-svg-full.js';s.onerror=()=>{mj=null;no(Error('Formula typesetting did not load'))};s.onload=()=>window.MathJax.startup.promise.then(()=>ok(window.MathJax),no);document.head.append(s)})}
async function tex(latex,ink,ex=21,maxW=MAXW-2*PAD){
 const M=await mathjax(),svg=M.tex2svg(S(latex,1500),{display:true}).querySelector('svg');
 if(svg.querySelector('[data-mml-node="merror"]'))throw Error('bad formula');
 let w=parseFloat(svg.getAttribute('width'))*ex,h=parseFloat(svg.getAttribute('height'))*ex;const k=Math.min(1,maxW/w);w*=k;h*=k;
 svg.setAttribute('width',w*2);svg.setAttribute('height',h*2);svg.setAttribute('color',ink);svg.style.color=ink;
 const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));await im.decode();return{im,w,h}}

/* ---- drawing helpers ---- */
const probe=document.createElement('canvas').getContext('2d');
function wrap(text,size,wt,maxW){probe.font=`${wt} ${size}px ${FONT}`;const out=[];for(const para of S(text,2000).split('\n')){let l='';for(const w of para.split(/\s+/)){const n=l?l+' '+w:w;if(probe.measureText(n).width>maxW&&l){out.push(l);l=w}else l=n}out.push(l)}return out}
const wide=(ls,size,wt)=>{probe.font=`${wt} ${size}px ${FONT}`;return Math.max(0,...ls.map(l=>probe.measureText(l).width))};
function txt(lines,size,wt,colKey='ink'){return{w:wide(lines,size,wt),h:lines.length*size*1.3,draw(g,x,y,c){g.font=`${wt} ${size}px ${FONT}`;g.fillStyle=c[colKey];g.textBaseline='middle';g.textAlign='left';lines.forEach((l,i)=>g.fillText(l,x,y+size*1.3*(i+.5)))}}}
async function math(latex,c,ex){try{const m=await tex(latex,c.ink,ex);return{w:m.w,h:m.h+8,draw(g,x,y){g.drawImage(m.im,x,y+4,m.w,m.h)}}}catch{return txt(wrap(latex,26,500,MAXW-2*PAD),26,500)}}
const nice=r=>{const p=10**Math.floor(Math.log10(r)),m=r/p;return(m<1.5?1:m<3.500?2:m<7.500?5:10)*p};
const fmt=v=>Math.abs(v)<1e-9?'0':Math.abs(v)>=1e6||Math.abs(v)<.001?v.toExponential(1):String(+v.toFixed(3));
const HUES=['#22e6ff','#ffb52e','#ff6fb5','#8fe05a','#8fa6ff','#ff7a5c','#d9d9d9','#c79bff'],PAPER=['#00788a','#b36b00','#b3246d','#3f7d14','#3d51c4','#bd3a1c','#555','#7a3fc0'];
const lab=(g,t,x,y,c,al='center',size=18,wt=500)=>{g.font=`${wt} ${size}px ${FONT}`;g.fillStyle=c;g.textAlign=al;g.textBaseline='middle';g.fillText(t,x,y)};

function plot(s){const W=680,H=440,fs=(Array.isArray(s.functions)?s.functions:[s.functions]).slice(0,5).map(f=>typeof f==='string'?{expr:f}:f||{}).map(f=>{try{return{f:compile(f.expr),n:S(f.label||'y = '+f.expr,40)}}catch{return null}}).filter(Boolean);
 if(!fs.length)return null;let a=s.xmin==null?-10:N(s.xmin),b=s.xmax==null?10:N(s.xmax);if(!(b>a)){a=-10;b=10}
 const ys=[];for(const{f}of fs)for(let i=0;i<=300;i++){const y=f(a+(b-a)*i/300);if(Number.isFinite(y))ys.push(y)}if(!ys.length)return null;ys.sort((p,q)=>p-q);
 let lo=ys[Math.floor(ys.length*.04)],hi=ys[Math.floor(ys.length*.96)];if(ys[ys.length-1]-ys[0]<(hi-lo)*2.500){lo=ys[0];hi=ys[ys.length-1]}lo=Math.min(lo,0);hi=Math.max(hi,0);if(hi-lo<1e-6){lo-=1;hi+=1}const m=(hi-lo)*.1;lo-=m;hi+=m;
 return{w:W,h:H,draw(g,x0,y0,c){const X=x=>x0+(x-a)/(b-a)*W,Y=y=>y0+H-(y-lo)/(hi-lo)*H,sx=nice((b-a)/9),sy=nice((hi-lo)/7),ax=Math.min(Math.max(Y(0),y0),y0+H),ay=Math.min(Math.max(X(0),x0),x0+W);
  g.lineWidth=1;g.strokeStyle=c.grid;for(let x=Math.ceil(a/sx)*sx;x<=b+1e-9;x+=sx){g.beginPath();g.moveTo(X(x),y0);g.lineTo(X(x),y0+H);g.stroke()}for(let y=Math.ceil(lo/sy)*sy;y<=hi;y+=sy){g.beginPath();g.moveTo(x0,Y(y));g.lineTo(x0+W,Y(y));g.stroke()}
  g.lineWidth=2;g.strokeStyle=c.dim;g.beginPath();g.moveTo(x0,ax);g.lineTo(x0+W,ax);g.moveTo(ay,y0);g.lineTo(ay,y0+H);g.stroke();
  g.save();g.beginPath();g.rect(x0,y0,W,H);g.clip();g.lineJoin='round';fs.forEach(({f},k)=>{g.strokeStyle=c.hues[k%8];g.lineWidth=4;g.beginPath();let pen=false,py=0;for(let i=0;i<=W*2;i++){const v=f(a+(b-a)*i/(W*2));const y=Y(v);if(!Number.isFinite(v)||pen&&Math.abs(y-py)>H*1.500){pen=false;if(!Number.isFinite(v))continue}pen?g.lineTo(x0+i/2,Math.max(-1e4,Math.min(1e4,y))):g.moveTo(x0+i/2,Math.max(-1e4,Math.min(1e4,y)));pen=true;py=y}g.stroke()});g.restore();
  for(let x=Math.ceil(a/sx)*sx;x<=b+1e-9;x+=sx)if(Math.abs(x)>sx/9)lab(g,fmt(x),X(x),Math.min(ax+16,y0+H-10),c.dim,'center',16);
  for(let y=Math.ceil(lo/sy)*sy;y<=hi;y+=sy)if(Math.abs(y)>sy/9){const l=ay-x0<50;lab(g,fmt(y),l?ay+8:ay-8,Y(y),c.dim,l?'left':'right',16)}
  if(fs.length===1){const f=fs[0].f,dot=(x,y,t,up)=>{g.fillStyle=c.ink;g.beginPath();g.arc(X(x),Y(y),6,0,7);g.fill();lab(g,t,Math.min(Math.max(X(x),x0+60),x0+W-60),Y(y)+(up?-20:20),c.ink,'center',17,600)};let n=0,p=f(a);for(let i=1;i<=800&&n<5;i++){const x1=a+(b-a)*(i-1)/800,x2=a+(b-a)*i/800,q=f(x2);if(Number.isFinite(p)&&Number.isFinite(q)&&(p===0||p*q<0)&&Math.abs(q-p)<(hi-lo)/2){let l=x1,r=x2;if(p!==0)for(let k=0;k<40;k++){const mid=(l+r)/2;f(l)*f(mid)<=0?r=mid:l=mid}dot(l,0,`(${fmt(+l.toFixed(2))}, 0)`,true);n++}p=q}}
  lab(g,S(s.xlabel||'x',30),x0+W,ax-16,c.ink,'right',18,600);lab(g,S(s.ylabel||'y',30),ay+10,y0+10,c.ink,'left',18,600);
  let lx=x0;if(fs.length>1||!s.title)fs.forEach((f,k)=>{lab(g,f.n,lx+22,y0+H+26,c.ink,'left',18,600);g.fillStyle=c.hues[k%8];g.fillRect(lx,y0+H+23,16,5);g.font=`600 18px ${FONT}`;lx+=g.measureText(f.n).width+46})},extra:34}}

function diagram(s){const W=560,H=440,ls=(s.lines||[]).slice(0,8).map(l=>({n:S(l.label,40),d:!!l.dashed,p:(l.points||[]).slice(0,60).map(p=>[N(p[0]),N(p[1])])})).filter(l=>l.p.length>1);if(!ls.length)return null;
 return{w:W+90,h:H+34,draw(g,x0,y0,c){x0+=30;const X=x=>x0+x/10*W,Y=y=>y0+H-y/10*H;g.strokeStyle=c.ink;g.lineWidth=3;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y0+H);g.lineTo(x0+W,y0+H);g.stroke();
  for(const[x,y,dx,dy]of[[x0,y0,6,10],[x0+W,y0+H,-10,6]]){g.beginPath();g.moveTo(x+(dx>0?-6:-10),y+(dx>0?10:-6));g.lineTo(x,y);g.lineTo(x+dx,y+dy);g.stroke()}
  g.lineCap='round';ls.forEach((l,k)=>{g.strokeStyle=c.hues[k%8];g.lineWidth=l.d?2.500:4.500;g.setLineDash(l.d?[8,9]:[]);g.beginPath();const P=l.p.map(p=>[X(p[0]),Y(p[1])]);g.moveTo(...P[0]);for(let i=1;i<P.length-1;i++)g.quadraticCurveTo(...P[i],(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);g.lineTo(...P[P.length-1]);g.stroke();g.setLineDash([]);const e=P[P.length-1];if(l.n)lab(g,l.n,e[0]+8,e[1],c.hues[k%8],'left',20,700)});
  for(const p of(s.marks||[]).slice(0,10)){const x=X(N(p.x)),y=Y(N(p.y));g.fillStyle=c.ink;g.beginPath();g.arc(x,y,7,0,7);g.fill();lab(g,S(p.label,24),x+12,y-16,c.ink,'left',19,700)}
  lab(g,S(s.ylabel,30),x0+12,y0+4,c.ink,'left',19,600);lab(g,S(s.xlabel,30),x0+W,y0+H+22,c.ink,'right',19,600)}}}

function chart(s){const L=(s.labels||[]).slice(0,12).map(l=>S(l,24)),v=(s.values||[]).slice(0,L.length).map(N),W=640,H=360;if(!L.length||v.length<L.length)return null;
 if(s.chart==='pie'){const tot=v.reduce((a,b)=>a+Math.max(b,0),0)||1;return{w:600,h:330,draw(g,x,y,c){let a=-Math.PI/2;v.forEach((n,i)=>{const e=a+Math.max(n,0)/tot*Math.PI*2;g.fillStyle=c.hues[i%8];g.beginPath();g.moveTo(x+165,y+165);g.arc(x+165,y+165,155,a,e);g.fill();g.strokeStyle=c.bg;g.lineWidth=3;g.stroke();a=e;const ly=y+165+(i-(v.length-1)/2)*Math.min(36,320/v.length);g.fillStyle=c.hues[i%8];g.fillRect(x+360,ly-8,16,16);lab(g,`${L[i]}  ${fmt(v[i])}  (${Math.round(Math.max(n,0)/tot*100)}%)`,x+386,ly,c.ink,'left',19,600)})}}}
 const hi=Math.max(...v,0),lo=Math.min(...v,0),r=hi-lo||1;return{w:W,h:H+34,draw(g,x0,y0,c){const Y=n=>y0+30+(hi-n)/r*(H-40),bw=W/v.length,st=nice(r/5);g.lineWidth=1;g.strokeStyle=c.grid;for(let y=Math.ceil(lo/st)*st;y<=hi+1e-9;y+=st){g.beginPath();g.moveTo(x0,Y(y));g.lineTo(x0+W,Y(y));g.stroke()}
  if(s.chart==='line'){g.strokeStyle=c.hues[0];g.lineWidth=4;g.lineJoin='round';g.beginPath();v.forEach((n,i)=>g.lineTo(x0+bw*(i+.5),Y(n)));g.stroke()}
  v.forEach((n,i)=>{const x=x0+bw*(i+.5);g.fillStyle=c.hues[0];if(s.chart==='line'){g.beginPath();g.arc(x,Y(n),6,0,7);g.fill()}else g.fillRect(x-bw*.32,Math.min(Y(n),Y(0)),bw*.64,Math.max(2,Math.abs(Y(n)-Y(0))));lab(g,fmt(n)+S(s.unit,6),x,Y(n)+(n<0?18:-16),c.ink,'center',18,600);g.save();g.beginPath();g.rect(x-bw/2+2,y0+H,bw-4,34);g.clip();lab(g,L[i],x,y0+H+18,c.dim,'center',Math.min(18,Math.max(13,bw/6)));g.restore()});
  g.strokeStyle=c.dim;g.lineWidth=2;g.beginPath();g.moveTo(x0,Y(0));g.lineTo(x0+W,Y(0));g.stroke()}}}

export async function drawCard(s,dark=true){
 try{await document.fonts.load(`600 40px Oxanium`)}catch{}
 const c=dark?{bg:'rgba(4,30,33,.86)',ink:'#f3fbfa',dim:'#b9d2d0',grid:'rgba(220,255,250,.16)',hues:HUES,edge:'rgba(220,255,250,.28)',hot:'#ff9a83'}:{bg:'#fff',ink:'#101818',dim:'#54646',grid:'#dfe6e5',hues:PAPER,edge:'#c9d3d2',hot:'#b3341a'};if(!dark)c.dim='#546464';
 const parts=[],W=MAXW-2*PAD;if(s.title)parts.push(txt(wrap(S(s.title,120),27,700,W),27,700));
 if(s.type==='formula')parts.push(await math(s.latex,c,24));
 else if(s.type==='graph')parts.push(plot(s));else if(s.type==='diagram')parts.push(diagram(s));else if(s.type==='chart')parts.push(chart(s));
 else if(s.type==='steps'){for(const t of(s.steps||[]).slice(0,10)){if(t.text)parts.push(txt(wrap(t.text,22,500,W),22,500,'dim'));if(t.latex)parts.push(await math(t.latex,c,18))}if(s.answer_latex)parts.push(txt(['Answer'],21,700,'hot'),await math(s.answer_latex,c,21));else if(s.answer)parts.push(txt(wrap(s.answer,24,700,W),24,700,'hot'))}
 else parts.push(txt(wrap(S(s.text,1200),40,600,W),40,600));
 const p=parts.filter(Boolean);if(!p.length||s.type!=='steps'&&!parts[parts.length-1])p.push(txt(['Could not draw this one'],24,500));
 const gap=12,w=Math.ceil(Math.max(...p.map(q=>q.w))+2*PAD),h=Math.ceil(p.reduce((a,q)=>a+q.h+(q.extra||0)+gap,0)-gap+2*PAD),k=Math.min(2,4096/Math.max(w,h));
 const cv=document.createElement('canvas');cv.width=w*k;cv.height=h*k;const g=cv.getContext('2d');g.scale(k,k);g.fillStyle=c.bg;g.strokeStyle=c.edge;g.lineWidth=1.500;g.beginPath();g.roundRect(1,1,w-2,h-2,20);g.fill();g.stroke();
 let y=PAD;for(const q of p){q.draw(g,PAD,y,c);y+=q.h+(q.extra||0)+gap}
 return{cv,w,h}}
export {READ,SOLVE} from './prompts.js';
