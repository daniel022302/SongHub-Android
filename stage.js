const screenBox=el('screen'),bg=document.createElement('video');
bg.muted=true;bg.autoplay=true;bg.loop=true;bg.playsInline=true;bg.preload='auto';
bg.style.cssText='position:absolute;inset:0;object-fit:cover;width:100%;height:100%;z-index:0;pointer-events:none';
screenBox.prepend(bg);
const css=document.createElement('style');css.textContent='#screen>div,#screen>small{position:relative;z-index:1;text-shadow:0 2px 6px black,0 1px 3px #000;background:#070a175c;border-radius:10px;padding:3px 9px}#screen>small{position:absolute}#screen>iframe{z-index:3}#screen>div:empty{display:none}#screen:fullscreen{border:0;width:100vw;height:100vh;aspect-ratio:auto;background:#000}#screen:fullscreen video{object-fit:contain}#screen.clean>div,#screen.clean>small{display:none}#screen #title{font-size:clamp(20px,2.1vw,38px)}#videoButtons{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}#videoButtons button{padding:7px 10px;font-size:13px}#videoButtons button[aria-pressed=true]{color:#102a31;background:#a6e5d8}';document.head.append(css);
const bar=document.createElement('div');bar.id='videoButtons';screenBox.after(bar);
function control(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;bar.append(b);return b}
function chooseBG(key){
 if(screenBox.querySelector('iframe'))send({action:'close'});
 bg.src='/'+key+'.mp4';bg.play().catch(()=>{playBG.textContent='Play video'});
 city.setAttribute('aria-pressed',String(key==='amsterdam'));ball.setAttribute('aria-pressed',String(key==='lebron'));
}
const city=control('Amsterdam',()=>chooseBG('amsterdam')),ball=control('LeBron',()=>chooseBG('lebron')),playBG=control('Pause video',()=>bg.paused?bg.play():bg.pause());
bg.onplaying=()=>playBG.textContent='Pause video';bg.onpause=()=>playBG.textContent='Play video';bg.onerror=()=>playBG.textContent='Video unavailable';
const textToggle=control('Hide text',()=>{textToggle.textContent=screenBox.classList.toggle('clean')?'Show text':'Hide text'});
control('Full screen',()=>screenBox.requestFullscreen());
chooseBG('amsterdam');

let lastFilm;
async function send(b){await fetch('/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});refresh()}
async function refresh(){
 try{const x=await (await fetch('/state')).json();stage(x.now,x.line,x.role,x.sec,x.paused,x.films);
 if(lastFilm!==x.film?.id){lastFilm=x.film?.id;if(x.film)playFilm(x.film);else closeFilm()}
 el('live').textContent='Ready for phone requests'
 }catch{el('live').textContent='Connection lost. Restart the laptop hub.'}
}
refresh();setInterval(refresh,500)

