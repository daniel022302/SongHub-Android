const http=require('node:http'), fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const work=path.resolve(__dirname,'../../work'), get=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/^\uFEFF/,'');
const ip=Object.values(os.networkInterfaces()).flat().find(x=>x.family==='IPv4'&&x.address.startsWith('192.168.1.'))?.address;
if(!ip)throw Error('Connect to home Wi-Fi');
const restore=JSON.parse(process.env.SONGHUB_RESUME||'null');
const port=8797, local='127.0.0.1:'+port, lan=ip+':'+port, route=restore?.route||'/'+crypto.randomBytes(12).toString('hex')+'/', link='http://'+lan+route;
const qr=execFileSync(path.join(work,'kit/jdk-17.0.21.1+2/bin/java.exe'),['-cp',path.join(work,'kit/core-3.5.3.jar'),path.join(__dirname,'QR.java'),link],{windowsHide:true});
const catalog=fs.readFileSync(path.join(work,'catalog.json')),songs=new Map(JSON.parse(catalog).map(s=>[String(Number(s.c)),s]));
const html=fs.readFileSync(path.join(work,'editable/assets/webremote/remote.html'),'utf8').replace('<head>','<head><script src="wifi.js"></script>').replace('ws = new WebSocket(wsUrl);','ws = new Wifi();').replace('innerText = "Connected"','innerText = "Laptop"').replaceAll('Ask TV to open','Show on PC').replaceAll('on the TV','on the PC').replace('Confirm on the TV','Confirm on the PC');
if(html.includes('new WebSocket(')||!html.includes('new Wifi()'))throw Error('Remote did not patch');
const host=get('preview.html').replace(/<iframe id="phone".*?<\/iframe>/,'<section style="margin:0;align-self:start;text-align:center"><h2>Scan to join</h2><p>Connect your phone to the same Wi-Fi.</p><img src="/qr.png" alt="Phone remote QR" style="width:92%;max-width:325px;border-radius:12px"><p style="font:14px monospace;overflow-wrap:anywhere;color:#a6e5d8">'+link+'</p><p><a style="color:white" target="_blank" href="/remote">Open the remote on this PC</a></p><p id="live">Connecting…</p></section>').replace('SongHub rehearsal','SongHub · Laptop hub').replace('Laptop only','Wi-Fi room').replace('Reset session','Refresh screen').replace("el('phone').contentWindow.practice.send(JSON.stringify({action}))","send({action})").replace("if(now&&!el('pause').disabled&&el('pause').textContent==='Pause')cmd('play_pause');playFilm(x)","send({action:'room_open',payload:x.id})").replace('id="close" hidden onclick="closeFilm()"','id="close" hidden onclick="send({action:&#39;close&#39;})"').replace('</body>','').replace('</html>','').replace('</script>','</script><script src="/stage.js"></script></html>');
const line=[],films=[],cues=new Map();let now=null,start=0,stopped=null,film=null;
const clock=()=>now?Math.floor(((stopped??Date.now())-start)/1000):0;
if(restore){const {state:s}=restore;line.push(...s.line);films.push(...s.films);now=s.now;film=s.film;start=Date.now()-s.sec*1000;stopped=s.paused?Date.now():null}
function play(x){now=x||null;start=Date.now();stopped=null;film=null}
function state(){let t=clock(),marks=cues.get(now?.c)||[];return {now,line,films,film,role:marks.filter(x=>x.time<=t).at(-1)?.role,sec:t,paused:stopped!==null,cueCount:marks.length}}
const clean=(x,n)=>String(x||'').replace(/[\x00-\x1f]/g,'').trim().slice(0,n);
function change(b){
 const {action:a,payload:p}=b, who=clean(b.singer,24)||'Guest';
 if(['play','reserve','priority'].includes(a)){
  let s=songs.get(String(Number(p)));if(!s||line.length>=100)return;
  let item={...s,singer:who};if(a==='reserve')line.push(item);else if(a==='priority')line.unshift(item);else play(line.find(x=>x.c===s.c)||item)
 }else if(a==='remove'){let k=line.findIndex(x=>x.c===p);if(k>=0)line.splice(k,1)}
 else if(a==='next')play(line.shift());
 else if(a==='stop')play(null);
 else if(a==='replay')play(now);
 else if(a==='play_pause'&&now){if(stopped===null)stopped=Date.now();else{start+=Date.now()-stopped;stopped=null}}
 else if(a==='room_cue'&&now&&b.code===now.c&&['her','his','both','normal','clear'].includes(p)){
  let t=clock(),m=cues.get(now.c)||[];cues.set(now.c,p==='clear'?[]:m.filter(x=>x.time!==t).concat({role:p,time:t}).sort((x,y)=>x.time-y.time))
 }else if(a==='room_add'&&typeof p==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(p)&&films.length<30)films.push({id:crypto.randomUUID(),key:p,who,label:clean(b.label,72)});
 else if(a==='room_open'){let x=films.find(x=>x.id===p);if(x){film=x;if(now&&stopped===null)stopped=Date.now()}}
 else if(a==='room_remove'){let k=films.findIndex(x=>x.id===p);if(k>=0)films.splice(k,1)}
 else if(a==='close')film=null;
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://www.youtube.com; frame-ancestors 'none'");
 const send=(b,type='application/json')=>{res.setHeader('Content-Type',type+'; charset=utf-8');res.end(b)};
 const fail=n=>{res.statusCode=n;res.end()};
 let isHost=req.socket.remoteAddress==='127.0.0.1'&&req.headers.host===local;
 if(!isHost&&(!req.socket.remoteAddress.startsWith('192.168.1.')||req.headers.host!==lan||!req.url.startsWith(route)))return fail(403);
 const r=req.url.slice(isHost?1:route.length);
 try{
 if(isHost&&['GET','HEAD'].includes(req.method)&&['amsterdam.mp4','lebron.mp4'].includes(r))return require('./media.cjs')(req,res,r);
 if(req.method==='GET'){
  if(r==='')return send(isHost?host:html,'text/html');
  if(isHost&&r==='remote')return send(html,'text/html');
  if(isHost&&r==='qr.png')return send(qr,'image/png');
  if(isHost&&r==='canals.jpg')return send(fs.readFileSync(path.join(work,'canals-preview.jpg')),'image/jpeg');
  if(isHost&&r==='stage.js')return send(get('stage.js'),'text/javascript');
  if(r==='wifi.js')return send(get('wifi.js'),'text/javascript');
  if(r==='catalog')return send(catalog);
  if(r==='state')return send(JSON.stringify(state()));
  if(r.startsWith('search?')&&r.length<1200){let s=await fetch('http://127.0.0.1:8796/'+r,{headers:{'X-Preview':'yes'},signal:AbortSignal.timeout(13500)});if(!s.ok)return fail(502);return send(await s.text())}
 }
 if(r==='action'&&req.method==='POST'&&req.headers.origin==='http://'+req.headers.host&&req.headers['content-type']==='application/json'){
 let data='';req.setEncoding('utf8');for await(let c of req){data+=c;if(data.length>3000)return fail(413)}
 change(JSON.parse(data));return send(JSON.stringify(state()))
 }
 fail(404)
 }catch{fail(400)}
});
server.listen(port,'0.0.0.0',()=>console.log(link))
