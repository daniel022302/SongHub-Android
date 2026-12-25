const fs=require('fs'),path=require('path');
module.exports=function(s,hook){
 const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/^\uFEFF/,'');
 const ids=read('duet-picks.txt').trim().split(/\s+/);
 const data=JSON.parse(fs.readFileSync('catalog.json','utf8')),picks={};
 for(let x of data)if(ids.includes(x.c))picks[x.c]=x.n.toLowerCase().trim();
 if(Object.keys(picks).length!==ids.length)throw Error('Missing duet ID');
 const html=read('catalogue.html'),script=read('catalogue.js').replace('__PICKS__',JSON.stringify(picks).replace(/</g,'\\u003c'));
 const tab='<div id="tab-songs" class="tab-content">';
 s=hook(s,tab,tab+'\n'+html);
 s=hook(s,'const data = JSON.parse(event.data); roomUpdate(data);','const data = JSON.parse(event.data); if(data.type==="room_results"){videoResults(data);return} roomUpdate(data);');
 const a=s.indexOf('    function filterSongs()'),b=s.indexOf('    function renderSongs()',a);
 if(a<0||b<a)throw Error('Filter hook');
 s=s.slice(0,a)+script+'\n'+s.slice(b);
 s=hook(s,'Math.min(filteredSongs.length, 300)','Math.min(filteredSongs.length, limit)');
 s=s.replace('        listContainer.innerHTML = html;', '        listContainer.innerHTML = html;\n        if(maxShow<filteredSongs.length){const more=document.createElement("button");more.id="moreTitles";more.textContent="Show more songs";more.onclick=()=>{limit+=300;renderSongs()};listContainer.appendChild(more)}');
 s=hook(s,'function openSongModal(song) {',`function openSongModal(song) {
 document.getElementById('editDuet').textContent=isDuet(song)?'Remove from my Duets':'Add to my Duets';`);
 s=hook(s,'<button class="modal-btn cancel" onclick="closeSongModal()">','<button class="modal-btn" id="editDuet" style="background:#5b3988;color:white" onclick="editDuet()">Add to my Duets</button><button class="modal-btn cancel" onclick="closeSongModal()">');
 s=hook(s,'escapeHtml(song.title) + \'</span>\' +','escapeHtml(song.title) + (isDuet(song)?\'<span class="duetBadge">DUET</span>\':\'\') + \'</span>\' +');
 return s;
}

