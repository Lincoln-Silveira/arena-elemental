import fs from "fs";
import path from "path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
};

const files = {};
const walk = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else {
      const rel = `/${path.relative("dist", full)}`;
      files[rel] = [types[path.extname(full)] || "application/octet-stream", fs.readFileSync(full).toString("base64")];
    }
  }
};

walk("dist");
fs.mkdirSync("worker", { recursive: true });

const worker = `const F=${JSON.stringify(files)};
const dec=b=>{const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const C={};
export default{async fetch(req){const url=new URL(req.url);
if(url.hostname.startsWith('www.')){url.hostname=url.hostname.slice(4);return Response.redirect(url.toString(),301);}
let p=decodeURIComponent(url.pathname);if(p.endsWith('/'))p+='index.html';let f=F[p];if(!f){f=F['/index.html'];p='/index.html';}
const body=C[p]||(C[p]=dec(f[1]));
const h={'content-type':f[0]};h['cache-control']=p.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache';
return new Response(body,{headers:h});}};`;

fs.writeFileSync("worker/worker.js", worker);
const code = `async () => { const src = ${JSON.stringify(worker)};
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify({main_module:'worker.js',compatibility_date:'2026-11-01'})], {type:'application/json'}));
form.append('worker.js', new Blob([src], {type:'application/javascript+module'}), 'worker.js');
const r = await cloudflare.request({method:'PUT', path:\`/accounts/\${accountId}/workers/scripts/arena-elemental\`, body: form});
const s = await cloudflare.request({method:'POST', path:\`/accounts/\${accountId}/workers/scripts/arena-elemental/subdomain\`, body:{enabled:true, previews_enabled:false}});
return {ok:r.success, id:r.result?.id, sub:s.success}; }`;
fs.writeFileSync("worker/deploy-code.js", code);
console.log(fs.statSync("worker/worker.js").size);
