'use strict';
// Chỉ phục vụ giao diện Giải tích trên máy cục bộ.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg'};
const valid=/^(?:(?:index|register|login|settings|app)\.html|css\/[a-z-]+\.css|js\/[a-z0-9-]+\.js|assets\/images\/[a-z0-9-]+\.jpg)$/;
const app=http.createServer((req,res)=>{
  const resource=req.url.split('?')[0].slice(1)||'index.html';
  if(!['GET','HEAD'].includes(req.method)||!valid.test(resource)){
    res.writeHead(404);res.end();return;
  }
  fs.readFile(path.join(__dirname,resource),(err,file)=>{
    if(err){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':types[path.extname(resource)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});
    res.end(file);
  });
});
if(require.main===module)app.listen(8796,'127.0.0.1',()=>console.log('MathHelp · http://localhost:8796/'));
module.exports=app;
