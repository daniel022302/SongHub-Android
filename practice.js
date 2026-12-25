class PracticeSocket {
 constructor(){
  this.readyState=1;this.songs=new Map();this.line=[];this.now=null;this.films=[];this.cues={};this.time=0;this.paused=false;
  window.practice=this;
  setTimeout(()=>this.onopen(),60);
  setInterval(()=>{if(this.now&&!this.paused){this.time++;this.stage()}},1000)
 }
 emit(data){this.onmessage({data:JSON.stringify(data)})}
 stage(){const cues=this.cues[this.now?.c]||[];parent.stage(this.now,this.line,cues.filter(c=>c.time<=this.time).at(-1)?.role,this.time,this.paused,this.films)}
 state(){
  this.emit({type:'state_update',queue:this.line.map(x=>x.c),names:this.line.map(x=>x.singer),lead:this.now?.singer||'',studioCode:this.now?.c||'',cueCount:(this.cues[this.now?.c]||[]).length,films:this.films});
  this.stage()
 }
 play(item){this.now=item||null;this.time=0;this.paused=false;parent.closeFilm()}
 async send(msg){
  const {action:a,payload:p,singer,label,request}=JSON.parse(msg);
  if(a==='get_database'){
   let rows=await(await fetch('/catalog')).json();rows.forEach(x=>this.songs.set(String(Number(x.c)),x));this.emit({songs:rows});
   switchTab('songs',document.querySelectorAll('.nav-item')[2]);field('tabDuos').click();fitLists();return
  }
  if(a==='room_search'){
   try{let r=await fetch('/search?'+encodeURIComponent(p),{headers:{'X-Preview':'yes'}});if(!r.ok)throw Error();this.emit({type:'room_results',hits:await r.json(),request})}
   catch{this.emit({type:'room_results',failed:true,request})}return
  }
  if(a==='get_favorites'){this.emit({type:'favorites',favorites:[]});return}
  if(['play','reserve','priority'].includes(a)){
   let s=this.songs.get(String(Number(p)));if(!s)return;
   let item={...s,singer:singer||'Guest'};
   if(a==='play')this.play(this.line.find(x=>x.c===s.c)||item);
   else if(a==='reserve')this.line.push(item);
   else this.line.unshift(item)
  }else if(a==='remove'){let k=this.line.findIndex(x=>x.c===p);if(k>=0)this.line.splice(k,1)}
  else if(a==='next')this.play(this.line.shift());
  else if(a==='stop')this.play(null);
  else if(a==='replay')this.play(this.now);
  else if(a==='play_pause')this.paused=!this.paused;
  else if(a==='room_cue'&&this.now){
   const code=this.now.c;let t=this.cues[code]||[];
   if(p==='clear')t=[];else t=t.filter(x=>x.time!==this.time).concat({role:p,time:this.time}).sort((x,y)=>x.time-y.time);
   this.cues[code]=t
  }else if(a==='room_add'&&/^[\w-]{11}$/.test(p)&&this.films.length<30)this.films.push({id:String(Date.now()),key:p,who:singer,label});
  else if(a==='room_open'){let f=this.films.find(x=>x.id===p);if(f){this.paused=true;parent.playFilm(f)}}
  else if(a==='room_remove')this.films=this.films.filter(x=>x.id!==p);
  this.state()
 }
}
