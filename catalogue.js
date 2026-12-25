const picks=__PICKS__;
let shelf='all',duetEdits={},limit=300,searchTimer,pendingSearch='';
try{duetEdits=JSON.parse(localStorage.getItem('sh_duets_v1')||'{}')||{}}catch(e){}
const field=id=>document.getElementById(id);
const songKey=s=>Number(s.code)+'|'+s.title.toLowerCase().trim()+'|'+s.artist.toLowerCase().trim();
function isDuet(s){
 const k=songKey(s);
 if(Object.prototype.hasOwnProperty.call(duetEdits,k))return !!duetEdits[k];
 return picks[Number(s.code)]===s.title.toLowerCase().trim()
}
function chooseShelf(value,button){
 shelf=value;
 document.querySelectorAll('#catalogTabs button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 field('duetBar').hidden=value!=='duets';field('tubePage').hidden=value!=='tube';
 document.querySelectorAll('#tab-songs .search-container,#tab-songs .segmented-control,#songList').forEach(e=>e.hidden=value==='tube');
 if(value==='tube'){
  const t=field('searchInput').value.trim();if(t&&!field('tubeTerm').value)field('tubeTerm').value=t;
 }else filterSongs()
}
function editDuet(){
 let s=selectedSongForModal;if(!s)return;
 let add=!isDuet(s);duetEdits[songKey(s)]=add;
 try{localStorage.setItem('sh_duets_v1',JSON.stringify(duetEdits))}catch(e){}
 closeSongModal();filterSongs();showToast(add?'Saved in Duets on this phone':'Removed from your Duets')
}
function filterSongs(){
 const query=field('searchInput').value.trim().toLowerCase(),mode=field('duoMode').value;
 limit=300;
 filteredSongs=songs.filter(s=>{
  if(shelf==='duets'){
   if(mode==='picks'&&!isDuet(s))return false;
   if(mode==='mine'&&!duetEdits[songKey(s)])return false;
   if(mode==='possible'&&(isDuet(s)||!(/(&|\b(?:and|feat|featuring|ft|with|duet)\b)/i.test(s.artist)||/\bduet\b/i.test(s.title))))return false;
  }
  return !query||s.title.toLowerCase().includes(query)||s.artist.toLowerCase().includes(query)||s.code.includes(query)
 });
 field('duoTotal').textContent=filteredSongs.length.toLocaleString()+' versions';
 renderSongs();
 field('songList').scrollTop=0
}
function requests(){
 roomEl('roomBtn').click();roomEl('videoURL').scrollIntoView({block:'center'})
}
function searchVideos(e){
 e.preventDefault();
 let query=field('tubeTerm').value.trim();
 if(query.length<2){field('tubeNote').textContent='Enter at least two characters.';return}
 if(!ws||ws.readyState!==1){field('tubeNote').textContent='Connect to SongHub first.';return}
 if(field('karaokeOnly').checked&&!/\bkaraoke\b/i.test(query))query+=' karaoke';
 pendingSearch=Date.now().toString(36);
 field('tubeResults').textContent='';field('tubeNote').textContent='Searching YouTube…';field('tubeGo').disabled=true;
 clearTimeout(searchTimer);
 searchTimer=setTimeout(()=>videoResults({request:pendingSearch,failed:true}),16000);
 ws.send(JSON.stringify({action:'room_search',payload:query,request:pendingSearch}))
}
function videoResults(d){
 if(!pendingSearch||d.request!==pendingSearch)return;
 pendingSearch='';clearTimeout(searchTimer);field('tubeGo').disabled=false;
 const list=field('tubeResults'),info=field('tubeNote');list.textContent='';
 if(d.failed){info.textContent='Search is unavailable. Use Links & requests to paste a YouTube link.';return}
 info.textContent=d.hits.length?'YouTube · '+d.hits.length+' results. Adding a request does not start playback.':'No results. Try a different title or artist.';
 for(const h of d.hits){
  const row=document.createElement('div'),text=document.createElement('div'),meta=document.createElement('small'),add=document.createElement('button');
  row.className='ytRow';text.textContent=h.title;meta.textContent=[h.channel,h.duration].filter(Boolean).join(' · ');
  text.appendChild(meta);row.appendChild(text);add.textContent='Add';
  add.onclick=()=>{
   if(!nickname()){const n=prompt('Your singer name');if(!n||!n.trim())return;roomEl('roomName').value=n.trim().slice(0,24);remember()}
   if(roomSend('room_add',h.id,h.title.slice(0,72))){add.textContent='Sent';add.disabled=true;info.textContent='Check Links & requests to open on TV.'}
  };
  row.appendChild(add);list.appendChild(row)
 }
}
field('tubeForm').onsubmit=searchVideos;
