const fs=require('node:fs'),path=require('node:path');
module.exports=function(req,res,key){
 const file=path.join(__dirname,'..',key==='amsterdam.mp4'?'Amsterdam-4K-Cities-720p.mp4':'LeBron-Top-40-Career-Plays-720p.mp4');
 if(!fs.existsSync(file)){res.writeHead(404);res.end();return}
 const size=fs.statSync(file).size;
 const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 const start=m?Number(m[1]):0,end=m&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
 res.setHeader('Content-Type','video/mp4');res.setHeader('Accept-Ranges','bytes');
 res.setHeader('Content-Length',end-start+1);
 if(m)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
 res.writeHead(m?206:200);
 if(req.method==='HEAD'){res.end();return}
 const stream=fs.createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res)
}
