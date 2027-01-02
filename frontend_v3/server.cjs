// Serve only the public frontend files, including under a subfolder on a static host.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const mime = {html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',jpg:'image/jpeg'};
const allowed = /^\/(?:(?:dai-so-tuyen-tinh|giai-tich-ham-mot-bien)\/(?:(?:app|login|register|index|choose|settings)\.html|(?:css|js|assets\/images)\/[\w-]+\.(?:css|js|jpg))|index\.html|shared\/[\w-]+\.(?:css|js))$/;
const server = http.createServer((req,res) => {
  let pathname = req.url.split('?')[0];
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  if (pathname === '/api/tutor') return res.writeHead(200,{'Content-Type':'application/json'}).end('{"configured":false}');
  if (pathname === '/favicon.ico') return res.writeHead(204).end();
  if (/^\/(dai-so-tuyen-tinh|giai-tich-ham-mot-bien)$/.test(pathname)) return res.writeHead(302,{Location:pathname+'/'}).end();
  if (pathname.endsWith('/')) pathname+='index.html';
  if (!allowed.test(pathname)) return res.writeHead(404).end();
  fs.readFile(path.join(__dirname,pathname),(err,body)=>{
    if(err) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':mime[path.extname(pathname).slice(1)]}).end(body);
  });
});
const port = Number(process.argv[2] || process.env.PORT || 8813);
server.listen(port,'127.0.0.1',()=>console.log('MathHelp v3 http://localhost:'+port+'/'));
