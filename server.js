const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname,port=process.env.PORT||3000;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.md':'text/markdown'};
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://x');
 if(url.pathname==='/api/health'){
  res.writeHead(200,{'Content-Type':'application/json'});
  return res.end(JSON.stringify({ok:true,service:'stormdrop',engine:'babylon',time:new Date().toISOString()}));
 }
 let fp=path.join(root,decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!fp.startsWith(root)){res.writeHead(403);return res.end('forbidden')}
 fs.readFile(fp,(err,data)=>{
  if(err){res.writeHead(404);return res.end('not found')}
  res.writeHead(200,{'Content-Type':types[path.extname(fp)]||'application/octet-stream',
   'Cache-Control':fp.includes('/assets/')?'public, max-age=86400':'no-cache'});
  res.end(data);
 });
}).listen(port,()=>console.log('StormDrop v3 on',port));
