// Uso:  node herramientas/hornear.mjs   →  abre http://localhost:8124/herramientas/hornear.html
// Sirve el proyecto en local y guarda las imágenes que hornea la página.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' };
http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    try {
        if (q.method === 'POST' && u.pathname === '/guardar') {
            const n = u.searchParams.get('n'); if (!/^[\w-]+\.webp$/.test(n)) throw 0;
            const t = []; for await (const c of q) t.push(c);
            await fs.writeFile(path.join(raiz, 'imagenes/web/cielo', n), Buffer.concat(t)); return r.end('ok');
        }
        const f = path.join(raiz, decodeURIComponent(u.pathname)); if (!f.startsWith(raiz)) throw 0;
        r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(await fs.readFile(f));
    } catch { if (!r.headersSent) r.writeHead(404); r.end(); }
}).listen(8124, '127.0.0.1', () => console.log('http://localhost:8124/herramientas/hornear.html'));
