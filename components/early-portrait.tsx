/**
 * The opening. Dots drift across the screen and gather into the portrait, starting while the page still loads.
 * It is plain script in the page itself, so it waits for nothing but the dots. The 3D hall starts once the portrait
 * has settled and takes over in a single frame, so its dots must look the same: the placing matches `portraitPlace`
 * in components/3d/portrait-place.ts, and size, colour and strength match `dotsVertex` in world/shaders.ts.
 */
const script = `(function(){
var c=document.querySelector("[data-early]");if(!c||!window.fetch)return;
var state=window.__early={done:false};
var load=window.__portrait=fetch("/portrait.bin?v=1").then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()});
function finish(){if(state.done)return;state.done=true;dispatchEvent(new Event("portrait-ready"))}
load.then(function(b){
var p=new Uint16Array(b),n=p.length/3,g=c.getContext("2d"),W=0,H=0,s,x,y,q,beside=false,slow=0,clock=0,last=0;
var R=new Float32Array(n*4),k=7;for(var i=0;i<n*4;i++){k=(k*16807)%2147483647;R[i]=k/2147483647}
var FLOAT=450,SPREAD=750,FLIGHT=1050,END=FLOAT+SPREAD+FLIGHT;
if(matchMedia("(prefers-reduced-motion: reduce)").matches||scrollY>40)clock=END;
function place(){
W=document.documentElement.clientWidth;c.style.width=W+"px";H=c.offsetHeight;
var t=document.querySelector("[data-hero-text]"),h=Math.min(t.closest("section").offsetHeight,H);
beside=W>=1024||(W>=560&&H<=480&&W>H);
if(beside){s=Math.min(W*.5,h*.86);x=W*.72;y=h*.5}
else{var room=t.querySelector("h1").getBoundingClientRect().top+scrollY-60;s=Math.min(W*1.12,Math.max(room/.76,150));x=W/2;y=60+Math.max(room/.76-s,0)*.35+s/2}
q=Math.min(devicePixelRatio||1,2);
var w=Math.round(W*q),e=Math.round(H*q);if(c.width!==w||c.height!==e){c.width=w;c.height=e}
g.setTransform(q,0,0,q,0,0)}
function pass(hot){
g.fillStyle=hot?"#ff6a3d":"#efe9dd";
var shown=Math.min(clock/320,1);
for(var i=0;i<n;i++){
var a=R[i*4],d=R[i*4+1],f=R[i*4+2],m=R[i*4+3],u=p[i*3]/65535,v=p[i*3+1]/65535,tone=p[i*3+2]/65535;
var t=(clock-FLOAT-SPREAD*(f*.65+v*.35))/FLIGHT;t=t<0?0:t>1?1:t;
if((f>.86&&t<.92)!==hot||(slow>4&&t<.6&&i%3))continue;
var o=t<.5?4*t*t*t:1-Math.pow(2-2*t,3)/2,z=1-o;
var X=x+(u-.5)*s,Y=y+(v-.5)*s,r=Math.max((.011+tone*.01)*s/9.8,.5)*.86,A=(.3+tone*.7)*(q>1?.855:.825);
if(z>0){
var turn=m*6.283+o*5,arc=Math.sin(o*3.1416)*s*.13*(.3+d);
X=X*o+z*(a*W+Math.sin(clock*.0011+m*6.283)*30)+Math.cos(turn)*arc;
Y=Y*o+z*(d*H+Math.cos(clock*.0009+f*6.283)*30)+Math.sin(turn)*arc;
r*=1+z*m*1.6;A=A*o+z*(.15+m*.6);
/* Quieter where the words are, so they can be read from the start. */
if(beside&&X<W*.5)A*=1-.72*Math.min((W*.5-X)/(W*.08),1)}
g.globalAlpha=A*shown;
if(r<1.3)g.fillRect(X-r*.886,Y-r*.886,r*1.772,r*1.772);else{g.beginPath();g.arc(X,Y,r,0,6.3);g.fill()}}}
function draw(){g.clearRect(0,0,W,H);pass(false);if(clock<END)pass(true)}
function step(now){
if(!c.isConnected)return;
/* A busy moment while the page loads never makes the dots jump. Where every frame is slow, fewer dots fly, on time. */
var dt=last?now-last:16;last=now;if(dt>26)slow++;
clock+=Math.min(dt,slow>4?80:34);
if(clock>=END)clock=END;draw();
if(clock<END)requestAnimationFrame(step);else finish()}
place();requestAnimationFrame(step);
function again(){if(!c.isConnected||document.documentElement.dataset.drawn!==undefined)return;place();draw()}
document.fonts&&document.fonts.ready.then(again);addEventListener("resize",again);
}).catch(finish)})()`;

export function EarlyPortrait() {
  return (
    <>
      <link rel="preload" href="/portrait.bin?v=1" as="fetch" crossOrigin="anonymous" fetchPriority="high" />
      <canvas data-early aria-hidden="true" suppressHydrationWarning className="early-portrait" />
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}
