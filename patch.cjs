const fs=require('node:fs'),path=require('node:path');
const root='editable/', base='Llocal/song/Room;';
function edit(file,fn){
 const src=root+file,bak='original-hooks/'+file;
 if(!fs.existsSync(bak)){fs.mkdirSync(path.dirname(bak),{recursive:true});fs.copyFileSync(src,bak)}
 const old=fs.readFileSync(bak,'utf8').replace(/\r/g,'');
 const changed=fn(old);
 if(changed===old)throw Error('Missing target '+file);
 fs.writeFileSync(src,changed)
}
function hook(s,needle,to){
 if(s.split(needle).length!==2)throw Error('Not unique '+needle);
 return s.replace(needle,()=>to)
}
function start(s,method,locals,code,extra=0){
 const prefix=method+'\n    .locals ';
 return hook(s,prefix+locals+'\n',prefix+(locals+extra)+'\n'+code+'\n')
}
for(const suffix of ['','ATV'])edit('smali/com/songhub/android/PlayerActivity'+suffix+'.smali',s=>
 start(s,'.method public final onResume()V',3,'    invoke-static {p0}, '+base+'->attach(Landroid/app/Activity;)V'));
edit('smali/ta1.smali',s=>{
 s=start(s,'.method public final e(Lorg/json/JSONObject;)V',2,'    invoke-static {p1}, '+base+'->state(Lorg/json/JSONObject;)V');
 return start(s,'.method public final onMessage(Lorg/java_websocket/WebSocket;Ljava/lang/String;)V',0,[
 '    invoke-static {p2, p1}, Llocal/song/VideoSearch;->handle(Ljava/lang/String;Lorg/java_websocket/WebSocket;)Z',
 '    move-result v0','    if-eqz v0, :room_message','    return-void','    :room_message',
 '    invoke-static {p2}, '+base+'->command(Ljava/lang/String;)Lorg/json/JSONObject;',
 '    move-result-object v0','    if-eqz v0, :room_original',
 '    invoke-virtual {p0, v0}, Lta1;->e(Lorg/json/JSONObject;)V','    return-void','    :room_original'].join('\n'),1)
});
edit('smali/oo0.smali',s=>{
 s=start(s,'.method public setPlaybackMs(D)V',0,'    invoke-static {p1, p2}, '+base+'->tick(D)V');
 const a=s.indexOf('.method public final g(Ljava/lang/String;)I'),b=s.indexOf('.end method',a);
 let n=0;
 const patched=s.slice(a,b).replace(/^    return (v0|p1)$/gm,(_,r)=>{n++;return '    invoke-static {'+r+'}, '+base+'->tint(I)I\n    move-result '+r+'\n    return '+r});
 if(n!==5)throw Error('Unexpected color routes '+n);
 s=s.slice(0,a)+patched+s.slice(b);
 return s.replace('#42A5F5','#62CDFF').replace('#EF5350','#FF70BD').replace('#66BB6A','#BE88FF')
});
edit('assets/webremote/remote.html',s=>{
 const block=fs.readFileSync(path.join(__dirname,'remote.html'),'utf8').replace(/^\uFEFF/,'');
 s=hook(s,'<div class="connection-status">','<button id="roomBtn">Join · Duet</button><div class="connection-status">');
 s=hook(s,'<div id="tab-queue" class="tab-content">','<div id="tab-queue" class="tab-content"><div id="upNext"></div>');
 s=hook(s,'const data = JSON.parse(event.data);','const data = JSON.parse(event.data); roomUpdate(data);');
 s=hook(s,'sendCommand("get_state");','sendCommand("get_state"); roomSend("room_sync");');
 s=s.replace('ws.send(JSON.stringify({ action: action, payload: payload }));',`if(['reserve','priority'].includes(action)&&!nickname()){
 const who=prompt('Your singer name'); if(!who||!who.trim())return;
 roomEl('roomName').value=who.trim().slice(0,24);remember()}
 ws.send(JSON.stringify({action:action,payload:payload,singer:nickname()}));`);
 const start=s.indexOf('function renderQueue()'),end=s.indexOf("document.getElementById('queueList').addEventListener",start);
 s=s.slice(0,start)+hook(s.slice(start,end),'\x24{songInfoHtml(song)}','\x24{singerNames[i] ? "<strong style=\'color:#8be3d3\'>"+escapeHtml(singerNames[i])+"</strong>" : ""}\x24{songInfoHtml(song)}')+s.slice(end);
 s=hook(s,'</body>',block+'\n</body>');
 s=require('./catalogue.cjs')(s,hook);
 for(const x of s.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(x[1]);
 return s
})

