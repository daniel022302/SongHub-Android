class Wifi{
 constructor(){this.readyState=1;this.sig='';setTimeout(()=>{this.onopen();this.poll()},50)}
 emit(data){this.onmessage({data:JSON.stringify(data)})}
 async poll(){
 try{let x=await(await fetch('state')).json(),s={type:'state_update',queue:x.line.map(s=>s.c),names:x.line.map(s=>s.singer),lead:x.now?.singer||'',studioCode:x.now?.c||'',films:x.films,cueCount:x.cueCount};
 const k=JSON.stringify(s);if(k!==this.sig){this.sig=k;this.emit(s)}
 document.getElementById('connectionText').textContent='Laptop';
 }catch{document.getElementById('connectionText').textContent='Offline'}
 clearTimeout(this.timer);this.timer=setTimeout(()=>this.poll(),900)
 }
 async send(msg){
 const b=JSON.parse(msg),a=b.action;
 try{
 if(a==='get_database'){const rows=await(await fetch('catalog')).json();this.emit({songs:rows});switchTab('songs',document.querySelectorAll('.nav-item')[2]);field('tabDuos').click();return}
 if(a==='room_search'){const hits=await(await fetch('search?'+encodeURIComponent(b.payload))).json();this.emit({type:'room_results',request:b.request,hits});return}
 if(a==='room_sync'||a==='get_state'){this.sig='';return this.poll()}
 if(a.startsWith('get_')||a.startsWith('digit'))return;
 const r=await fetch('action',{method:'POST',headers:{'Content-Type':'application/json'},body:msg});if(!r.ok)throw Error();this.poll()
 }catch{if(a==='room_search')this.emit({type:'room_results',request:b.request,failed:true});else showToast('Check laptop connection')}
 }
}
