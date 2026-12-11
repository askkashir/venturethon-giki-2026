import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root=process.cwd(); const T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.json':'application/json','.wav':'audio/wav','.onnx':'application/octet-stream'};
http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);const f=path.join(root,p);
 if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end('nf');}
 s.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cross-origin-opener-policy':'same-origin','cross-origin-embedder-policy':'require-corp','cross-origin-resource-policy':'same-origin','cache-control':'no-store'});
 fs.createReadStream(f).pipe(s);}).listen(8765,()=>console.log('up'));
