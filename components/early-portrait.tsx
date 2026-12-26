/**
 * Draws the dot portrait while the page is still loading, long before the 3D hall is ready. It is plain script in the
 * page itself, so it waits for nothing but the dots. The hall reuses the download and then takes over.
 * The placing must match `portraitPlace` in components/3d/portrait-place.ts.
 */
const script = `(function(){
var c=document.querySelector("[data-early]");if(!c||!window.fetch)return;
var load=window.__portrait=fetch("/portrait.bin?v=1").then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()});
load.then(function(b){
var p=new Uint16Array(b),done=false;
function draw(){
if(done||!c.isConnected)return;
var W=document.documentElement.clientWidth,H=c.offsetHeight,t=document.querySelector("[data-hero-text]"),s,x,y;
var h=Math.min(t.closest("section").offsetHeight,H);
if(W>=1024||(W>=560&&H<=480&&W>H)){s=Math.min(W*.5,h*.86);x=W*.72;y=h*.5}
else{var room=t.querySelector("h1").getBoundingClientRect().top+scrollY-60;s=Math.min(W*1.12,Math.max(room/.76,150));x=W/2;y=60+Math.max(room/.76-s,0)*.35+s/2}
var q=Math.min(devicePixelRatio||1,2),g=c.getContext("2d");c.width=W*q;c.height=H*q;g.scale(q,q);g.fillStyle="#efe9dd";
for(var i=0;i<p.length;i+=3){var a=p[i+2]/65535,r=Math.max((.011+a*.01)*s/9.8,.5);g.globalAlpha=(.3+a*.7)*.9;var u=x-s/2+p[i]/65535*s,v=y-s/2+p[i+1]/65535*s;if(r<1.3)g.fillRect(u-r*.76,v-r*.76,r*1.52,r*1.52);else{g.beginPath();g.arc(u,v,r*.86,0,6.3);g.fill()}}
c.style.opacity=1}
draw();document.fonts&&document.fonts.ready.then(draw);addEventListener("resize",draw);
}).catch(function(){})})()`;

export function EarlyPortrait() {
  return (
    <>
      <link rel="preload" href="/portrait.bin?v=1" as="fetch" crossOrigin="anonymous" fetchPriority="high" />
      <canvas data-early aria-hidden="true" suppressHydrationWarning className="early-portrait" />
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}
