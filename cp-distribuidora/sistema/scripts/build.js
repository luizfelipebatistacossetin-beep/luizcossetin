// Copia as bibliotecas que o navegador usa para public/vendor. Roda na Vercel e na instalação.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(raiz, 'node_modules'); const fora = join(raiz, 'public', 'vendor');
rmSync(fora, { recursive: true, force: true }); mkdirSync(join(fora, 'pglite'), { recursive: true }); mkdirSync(join(fora, 'fontes'), { recursive: true });

// PGlite: só o núcleo, sem extensões
const pg = join(nm, '@electric-sql', 'pglite', 'dist');
for (const f of readdirSync(pg)) if (/^(index\.js|pglite\.(wasm|data|js)|initdb\.(wasm|js)|chunk-.*\.js)$/.test(f)) cpSync(join(pg, f), join(fora, 'pglite', f));
cpSync(join(pg, 'fs'), join(fora, 'pglite', 'fs'), { recursive: true, filter: (x) => !/\.(map|cjs|cts|ts)$/.test(x) });

// IA da prévia (roda no navegador). No servidor da loja a IA é o Ollama.
mkdirSync(join(fora, 'web-llm'), { recursive: true }); cpSync(join(nm, '@mlc-ai', 'web-llm', 'lib', 'index.js'), join(fora, 'web-llm', 'index.js'));

cpSync(join(nm, 'jsbarcode', 'dist', 'JsBarcode.all.min.js'), join(fora, 'jsbarcode.js'));
cpSync(join(nm, '@zxing', 'library', 'umd', 'index.min.js'), join(fora, 'zxing.js'));

let css = '';
for (const [pac, familia, pesos] of [['barlow', 'Barlow', ['400-normal', '500-normal', '600-normal', '700-normal']], ['barlow-condensed', 'Barlow Condensed', ['600-normal', '700-normal', '800-italic']]]) for (const p of pesos) {
  const [peso, estilo] = p.split('-'); const arq = `${pac}-latin-${p}.woff2`;
  cpSync(join(nm, '@fontsource', pac, 'files', arq), join(fora, 'fontes', arq));
  css += `@font-face{font-family:'${familia}';font-style:${estilo};font-weight:${peso};font-display:swap;src:url('${arq}') format('woff2')}\n`;
}
writeFileSync(join(fora, 'fontes', 'fontes.css'), css);
console.log('public/vendor pronto');
