// Atualiza public/dados/produtos.json a partir do catálogo público da CP (que vem do Noturno).
// uso: node scripts/produtos.js [arquivo.json]   sem arquivo, busca no site
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const arq = process.argv[2];
const j = arq ? JSON.parse(readFileSync(arq, 'utf8')) : await (await fetch('https://cpdistribuidorapa.com.br/api/produtos')).json();
const fotos = j.produtos.find((p) => p.foto).foto.replace(/[^/]+$/, '');
const preco = (s) => { const m = /([\d.]+),(\d\d)/.exec(s || ''); return m ? +(m[1].replace(/\./g, '') + '.' + m[2]) : 0; };
const itens = j.produtos.map((p) => [+p.id, p.nome.trim(), p.cat, (p.espec || '').trim(), preco(p.preco), +p.estoque || 0, p.foto ? p.foto.replace(fotos, '') : '']);
mkdirSync(new URL('../public/dados/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/dados/produtos.json', import.meta.url), JSON.stringify({ atualizado: j.atualizadoEm, fotos, itens }));
console.log(itens.length, 'produtos;', itens.filter((i) => !i[4]).length, 'sem preço');
