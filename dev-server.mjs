// Servidor local: `npm run dev` → http://localhost:3000 (vitrine) e /admin (painel).
// Usa o mesmo código das funções /api da Vercel. Precisa de um arquivo .env com DATABASE_URL e JWT_SECRET.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as vite } from 'vite';

for (const line of fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').split('\n') : []) {
  const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const v = await vite({ server: { middlewareMode: true }, appType: 'spa' });
const port = +process.env.PORT || 3000;
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) {
    const name = url.pathname.slice(5).replace(/[^\w-]/g, '');
    const file = path.resolve('api', name + '.js');
    if (!name || name.startsWith('_') || !fs.existsSync(file)) { res.statusCode = 404; return res.end('{"error":"not found"}'); }
    const mod = await import(file + '?t=' + fs.statSync(file).mtimeMs);
    return mod.default(req, res);
  }
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) req.url = '/';
  v.middlewares(req, res);
}).listen(port, () => console.log(`Beal rodando em http://localhost:${port}  ·  painel: http://localhost:${port}/admin`));
