// Servidor da loja: entrega as telas e responde /api. Banco: PostgreSQL (DATABASE_URL) ou PGlite na pasta dados/.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from './banco.js';
import { criarApi } from './public/core/api.js';
import { instalar } from './public/core/instalar.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), 'public');
const porta = +process.env.PORTA || +process.env.PORT || 8090;
const db = await abrirBanco(process.env.DATABASE_URL, join(raiz, '..', 'dados'));
const prod = join(raiz, 'dados', 'produtos.json');
const senha = process.env.ADMIN_SENHA || [...crypto.getRandomValues(new Uint8Array(5))].map((b) => (b % 36).toString(36)).join('') + '7';
if (await instalar(db, { produtos: existsSync(prod) ? JSON.parse(readFileSync(prod, 'utf8')) : null, senha, previa: process.env.EXEMPLO === '1', passo: console.log }) && !process.env.ADMIN_SENHA) console.log(`Primeiro acesso: usuário admin, senha ${senha} (troque ao entrar)`);
const chamar = criarApi(db);

// IA do assistente: Ollama rodando neste servidor (sem API paga). Só quem entrou no sistema usa.
// Os comandos que a IA pede rodam na tela de quem perguntou, pelas rotas normais, com a permissão dessa pessoa.
const OLLAMA = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const MODELO_IA = process.env.OLLAMA_MODELO || 'qwen2.5:7b';
const falhaIA = (msg) => Object.assign(new Error(msg), { status: 503, aviso: true });
async function ia(rota, d) {
  if (rota === 'ia_estado') {
    try { const r = await fetch(OLLAMA + '/api/tags', { signal: AbortSignal.timeout(4000) }); const t = await r.json(); const tem = (t.models || []).some((m) => [MODELO_IA, MODELO_IA + ':latest'].includes(m.name)); return { ligada: tem, modelo: MODELO_IA, motivo: tem ? '' : `O modelo ${MODELO_IA} não está baixado no servidor (ollama pull ${MODELO_IA}).` }; } catch { return { ligada: false, modelo: MODELO_IA, motivo: 'O Ollama não está ligado no servidor.' }; }
  }
  const msgs = (Array.isArray(d.mensagens) ? d.mensagens : []).slice(-24).filter((m) => m && ['system', 'user', 'assistant'].includes(m.role)).map((m) => ({ role: m.role, content: String(m.content || '').slice(0, 16000) }));
  if (!msgs.length) throw Object.assign(new Error('Mensagem vazia.'), { status: 400, aviso: true });
  let r; try { r = await fetch(OLLAMA + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODELO_IA, messages: msgs, format: 'json', stream: false, keep_alive: '30m', options: { temperature: 0.1, num_ctx: 8192 } }), signal: AbortSignal.timeout(240000) }); } catch { throw falhaIA('A IA do servidor não respondeu. Veja se o Ollama está ligado.'); }
  if (!r.ok) throw falhaIA(`A IA do servidor deu erro (${r.status}).`);
  const j = await r.json(); return { conteudo: (j.message && j.message.content) || '' };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const corpo = (req) => new Promise((ok, erro) => { const p = []; let t = 0; req.on('data', (b) => { t += b.length; if (t > 2e7) { erro(Object.assign(new Error('Arquivo grande demais.'), { status: 413, aviso: true })); req.destroy(); } else p.push(b); }); req.on('end', () => ok(Buffer.concat(p).toString('utf8'))); req.on('error', erro); });

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'SAMEORIGIN'); res.setHeader('Referrer-Policy', 'same-origin');
  try {
    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) { res.writeHead(405); return res.end(); }
      const token = (/(?:^|;\s*)cp=([0-9a-f]{64})/.exec(req.headers.cookie || '') || [])[1];
      const rota = url.pathname.slice(5); const dados = JSON.parse((await corpo(req)) || '{}'); let r;
      if (rota === 'ia_chat' || rota === 'ia_estado') { await chamar('eu', {}, { token, loja: req.headers['x-loja'] }); r = await ia(rota, dados); } else r = await chamar(rota, dados, { token, loja: req.headers['x-loja'] });
      const cab = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
      if (url.pathname === '/api/login') { cab['Set-Cookie'] = `cp=${r.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=57600${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`; delete r.token; }
      res.writeHead(200, cab); return res.end(JSON.stringify(r));
    }
    if (url.pathname === '/modo.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{"servidor":true}'); }
    const alvo = normalize(join(raiz, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
    if (!alvo.startsWith(raiz + sep)) { res.writeHead(403); return res.end(); }
    const b = await readFile(alvo); res.writeHead(200, { 'Content-Type': MIME[extname(alvo)] || 'application/octet-stream', 'Cache-Control': /vendor/.test(alvo) ? 'max-age=86400' : 'no-cache' }); res.end(b);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') { res.writeHead(404); return res.end('Não encontrado'); }
    if (!e.aviso) console.error(url.pathname, e);
    res.writeHead(e.status || 500, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ erro: e.aviso ? e.message : 'Erro no servidor. Tente de novo.' }));
  }
}).listen(porta, () => console.log(`Sistema da CP em http://localhost:${porta}`));
