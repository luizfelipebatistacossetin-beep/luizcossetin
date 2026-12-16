// Abre só os arquivos de public/ (igual à Vercel): o banco roda dentro do navegador. Uso: npm run previa
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'public'); const porta = +process.env.PORT || 8091;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const alvo = normalize(join(raiz, p === '/' ? 'index.html' : p)); if (!alvo.startsWith(raiz + sep)) { res.writeHead(403); return res.end(); }
  try { const b = await readFile(alvo); res.writeHead(200, { 'Content-Type': MIME[extname(alvo)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); return res.end(b); } catch { res.writeHead(404); return res.end('Não encontrado'); }
}).listen(porta, '127.0.0.1', () => console.log(`Prévia em http://localhost:${porta}`));
