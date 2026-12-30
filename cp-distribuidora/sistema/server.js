// Servidor da loja: entrega as telas e responde /api. Banco: PostgreSQL (DATABASE_URL) ou PGlite na pasta dados/.
import http from 'node:http';
import https from 'node:https';
import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from './banco.js';
import { criarApi } from './public/core/api.js';
import { instalar } from './public/core/instalar.js';
import { agendarBackup, estadoBackup } from './backup.js';
import { criarCatalogo } from './catalogo.js';
import { criarEmissor, configDoAmbiente } from './sefaz/emissor.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), 'public');
const porta = +process.env.PORTA || +process.env.PORT || 8090;
const db = await abrirBanco(process.env.DATABASE_URL, join(raiz, '..', 'dados'));
const prod = join(raiz, 'dados', 'produtos.json');
const senha = process.env.ADMIN_SENHA || [...crypto.getRandomValues(new Uint8Array(9))].map((b) => (b % 36).toString(36)).join('') + '7';
if (await instalar(db, { produtos: existsSync(prod) ? JSON.parse(readFileSync(prod, 'utf8')) : null, senha, previa: process.env.EXEMPLO === '1', passo: console.log }) && !process.env.ADMIN_SENHA) console.log(`Primeiro acesso: usuário admin, senha ${senha} (troque ao entrar)`);
// Nota fiscal direto na SEFAZ (pasta sefaz/). Só liga com NFE_CERTIFICADO no config.cmd; sem ele a nota é só simulada.
const emissor = criarEmissor(db, configDoAmbiente(process.env)); const chamar = criarApi(db, { emissor });
if (emissor) { emissor.agendar(); console.log(`Nota fiscal ligada em ${emissor.ambiente === '1' ? 'PRODUÇÃO (com valor fiscal)' : 'TESTE (homologação, sem valor fiscal)'}`); }
async function rotaNota(rota, sessao) {
  const eu = await chamar('eu', {}, sessao); if (!eu.perfil.admin) throw Object.assign(new Error('Só o administrador.'), { status: 403, aviso: true });
  if (!emissor) return { ligado: false }; return rota === 'sefaz_testar' ? emissor.testar() : emissor.estado();
}
// Backup diário (pasta backup/ ao lado do sistema; cópia extra em BACKUP_COPIA). BACKUP_HORA=0 desliga.
const pastaBk = process.env.BACKUP_PASTA || join(raiz, '..', 'backup'); const temBk = process.env.BACKUP_HORA !== '0';
if (temBk) agendarBackup(db, { pasta: pastaBk, copia: process.env.BACKUP_COPIA || '', hora: +process.env.BACKUP_HORA || 22, senha: process.env.BACKUP_SENHA || '' });
async function rotaBackup(sessao) { const eu = await chamar('eu', {}, sessao); if (!eu.perfil.admin) throw Object.assign(new Error('Só o administrador.'), { status: 403, aviso: true }); return { ligado: temBk, ...estadoBackup(pastaBk) }; }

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

// Pedidos do site: o site grava o pedido no Supabase (tabela SITE_TABELA, padrão "pedidos") e este servidor busca a cada 2 minutos.
// Cada pedido vira um orçamento EM ABERTO. A chave do Supabase fica só na variável de ambiente do servidor da loja.
const SB = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''); const SBK = process.env.SUPABASE_KEY || ''; const SBT = process.env.SITE_TABELA || 'pedidos';
async function buscarPedidosSite() {
  if (!SB || !SBK) return; const cab = { apikey: SBK, Authorization: `Bearer ${SBK}`, 'Content-Type': 'application/json' };
  try {
    const r = await fetch(`${SB}/rest/v1/${SBT}?importado=is.false&order=criado_em.asc&limit=50`, { headers: cab, signal: AbortSignal.timeout(20000) }); if (!r.ok) return console.error('Pedidos do site:', r.status);
    for (const p of await r.json()) {
      try { const x = await chamar('pedido_site', { codigo: String(p.id), cliente: p.cliente || {}, itens: p.itens || [], obs: p.obs }, { site: true }); await fetch(`${SB}/rest/v1/${SBT}?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', headers: cab, body: JSON.stringify({ importado: true, orcamento: x.orcamento }) }); console.log(x.msg); } catch (e) { console.error(`Pedido do site ${p.id}:`, e.message); }
    }
  } catch (e) { console.error('Pedidos do site:', e.message); }
}
if (SB && SBK) { setInterval(buscarPedidosSite, 120000); setTimeout(buscarPedidosSite, 5000); }

// Catálogo do site (catalogo.js). Só o administrador confere, liga e desliga, em Configurações.
const catalogo = criarCatalogo(db, { url: process.env.CATALOGO_URL, chave: process.env.CATALOGO_CHAVE });
if (catalogo.pronto) catalogo.agendar(+process.env.CATALOGO_MINUTOS || 5);
async function rotaCatalogo(rota, d, sessao) {
  const eu = await chamar('eu', {}, sessao); if (!eu.perfil.admin) throw Object.assign(new Error('Só o administrador.'), { status: 403, aviso: true });
  try {
    if (rota === 'catalogo_conferir') return { r: await catalogo.conferir() };
    if (rota === 'catalogo_enviar') return { r: await catalogo.enviar({ forcar: d.forcar === true }) };
    if (rota === 'catalogo_ligar') await catalogo.ligar(d.ligar === true);
    return await catalogo.estado();
  } catch (e) { console.error('Catálogo do site:', e.message); throw Object.assign(new Error(e.message), { status: 502, aviso: true }); }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
// Https na rede da loja (a câmera do celular só abre com ele). O instalacao/https.ps1 cria os arquivos da pasta certs/.
const certs = process.env.CERTS_PASTA || join(raiz, '..', 'certs'); const portaS = +process.env.PORTA_HTTPS || 8443; let seguro = null;
if (existsSync(join(certs, 'servidor.pfx'))) { try { seguro = { pfx: readFileSync(join(certs, 'servidor.pfx')), passphrase: readFileSync(join(certs, 'senha.txt'), 'utf8').trim() }; https.createServer(seguro).close(); } catch (e) { seguro = null; console.error('Https não ligou:', e.message); } }
const corpo = (req, max = 2e7) => new Promise((ok, erro) => { const p = []; let t = 0; req.on('data', (b) => { t += b.length; if (t > max) { erro(Object.assign(new Error('Arquivo grande demais.'), { status: 413, aviso: true })); req.destroy(); } else p.push(b); }); req.on('end', () => ok(Buffer.concat(p).toString('utf8'))); req.on('error', erro); });

const atender = async (req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); } // endereço malformado não derruba o sistema
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'SAMEORIGIN'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('Content-Security-Policy', "script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'");
  try {
    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) { res.writeHead(405); return res.end(); }
      const token = (/(?:^|;\s*)cp=([0-9a-f]{64})/.exec(req.headers.cookie || '') || [])[1]; const sessao = { token, loja: req.headers['x-loja'], ip: req.socket.remoteAddress || '' };
      const rota = url.pathname.slice(5); const dados = JSON.parse((await corpo(req, token ? 2e7 : 1e5)) || '{}'); let r;
      if (rota === 'sefaz_estado' || rota === 'sefaz_testar') r = await rotaNota(rota, sessao); else if (rota === 'backup_estado') r = await rotaBackup(sessao); else if (rota.startsWith('catalogo_')) r = await rotaCatalogo(rota, dados, sessao); else if (rota === 'ia_chat' || rota === 'ia_estado') { await chamar('eu', {}, sessao); r = await ia(rota, dados); } else r = await chamar(rota, dados, sessao);
      const cab = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
      if (url.pathname === '/api/login') { cab['Set-Cookie'] = `cp=${r.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=57600${req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`; delete r.token; }
      res.writeHead(200, cab); return res.end(JSON.stringify(r));
    }
    // Pedido direto (outra integração), com a chave SITE_TOKEN no cabeçalho
    if (url.pathname === '/site/pedido' && req.method === 'POST') {
      const tk = process.env.SITE_TOKEN || ''; const veio = String(req.headers['x-site-token'] || '');
      if (tk.length < 16 || veio.length !== tk.length || !timingSafeEqual(Buffer.from(veio), Buffer.from(tk))) { res.writeHead(401); return res.end(); }
      const r = await chamar('pedido_site', JSON.parse((await corpo(req)) || '{}'), { site: true }); res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify(r));
    }
    if (url.pathname === '/modo.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ servidor: true, https: seguro ? portaS : 0 })); }
    // Usado pelo atualizar.ps1: só responde ok se o banco abrir e tiver usuário
    if (url.pathname === '/saude') { const u = (await db.q('select count(*)::int n from usuario', []))[0]; res.writeHead(u.n ? 200 : 500, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: !!u.n })); }
    // Certificado da loja (só a parte pública), para instalar uma vez no celular
    if (url.pathname === '/certificado.crt' && existsSync(join(certs, 'loja.crt'))) { res.writeHead(200, { 'Content-Type': 'application/x-x509-ca-cert', 'Content-Disposition': 'attachment; filename="certificado-cp.crt"' }); return res.end(await readFile(join(certs, 'loja.crt'))); }
    const alvo = normalize(join(raiz, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
    if (alvo === prod) { res.writeHead(404); return res.end('Não encontrado'); } // só a prévia usa
    if (!alvo.startsWith(raiz + sep)) { res.writeHead(403); return res.end(); }
    const b = await readFile(alvo); res.writeHead(200, { 'Content-Type': MIME[extname(alvo)] || 'application/octet-stream', 'Cache-Control': /vendor/.test(alvo) ? 'max-age=86400' : 'no-cache' }); res.end(b);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') { res.writeHead(404); return res.end('Não encontrado'); }
    if (!e.aviso) console.error(url.pathname, e);
    res.writeHead(e.status || 500, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ erro: e.aviso ? e.message : 'Erro no servidor. Tente de novo.' }));
  }
};
http.createServer(atender).listen(porta, () => {
  // o atualizar.ps1 usa este número para parar só este programa
  if (process.env.ARQ_PID) { try { mkdirSync(dirname(process.env.ARQ_PID), { recursive: true }); writeFileSync(process.env.ARQ_PID, String(process.pid)); } catch (e) { console.error('PID:', e.message); } }
  console.log(`Sistema da CP em http://localhost:${porta}`);
});
if (seguro) https.createServer(seguro, atender).on('error', (e) => console.error('Https não ligou:', e.message)).listen(portaS, () => console.log(`Com cadeado (celular) na porta ${portaS}`));
