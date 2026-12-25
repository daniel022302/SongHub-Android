const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const logo=fs.readFileSync(path.join(__dirname,'../../work/check.html'),'utf8').match(/class="brand-logo" src="(data:image[^"]+)"/)[1];
const page=src('tv.html').replace('LOGO_HERE',logo);
http.createServer(async(req,res)=>{
 if(req.headers.host!=='127.0.0.1:8798'){res.writeHead(403);return res.end()}
 const r=req.url.slice(1);res.setHeader('Cache-Control','no-store');
 if(['amsterdam.mp4','lebron.mp4'].includes(r))return require('./media.cjs')(req,res,r);
 if(!r){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(page)}
 if(['state','qr.png'].includes(r)){try{let x=await fetch('http://127.0.0.1:8797/'+r);res.setHeader('Content-Type',r==='state'?'application/json':'image/png');return res.end(Buffer.from(await x.arrayBuffer()))}catch{}}
 res.writeHead(404);res.end()
}).listen(8798,'127.0.0.1')
