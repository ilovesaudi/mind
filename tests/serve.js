// Static server for local checks. usage: node serve.js <root> <port> [--emu]  (--emu adds the Firebase emulator hosts to the CSP)
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '../site'), port = +process.argv[3] || 8099, emu = process.argv.includes('--emu');
let csp = fs.readFileSync(path.join(__dirname, '../security.conf'), 'utf8').match(/Content-Security-Policy "([^"]*)"/)[1];
if (emu) csp = csp.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080 http://localhost:9099 http://localhost:8080");
const mt = { '.css': 'text/css', '.woff2': 'font/woff2', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(root, u);
  if (!path.resolve(f).startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('nf'); } r.writeHead(200, { 'Content-Type': mt[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff' }); r.end(d); }); }).listen(port, () => console.log('up', port));
