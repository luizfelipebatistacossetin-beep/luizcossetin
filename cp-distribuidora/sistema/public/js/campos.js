// Campos dos formulários: número em português, data, lista, busca em outro cadastro, foto e produto
import { ENT, precoPara } from '/core/esquema.js';
import { h, ic, api, din, qtd, num4, dt, lerNum, hoje, agora, janela, aviso, num, rs, lerArquivo, tentar, carregar, G, pode } from './util.js';

export const padrao = (c) => { const d = c.def; if (d === undefined) return c.t === 'bool' ? false : null; if (d === 'hoje') return hoje(); if (d === 'agora') return agora(); if (d === 'eu') return G.eu.usuario.funcionario_id || null; if (d === 'true') return true; if (['num', 'dinheiro', 'inteiro', 'ref'].includes(c.t)) return +d; return d; };
const texto = (c, v) => (v === null || v === undefined ? '' : c.t === 'dinheiro' ? din(v) : c.t === 'num' ? num4(v) : String(v));

// devolve o elemento; el.ler() lê, el.por(v, rotulo) escreve, el.travar(bool)
export function campo(c, valor, { rotulo, mudou = () => {}, travado = false, contexto = {} } = {}) {
  let el; let ler; let por; const id = 'c' + Math.random().toString(36).slice(2); const avisa = () => mudou(c.n, ler());
  if (c.t === 'bool') { const i = h('input', { type: 'checkbox', id, checked: !!valor, onchange: avisa }); el = h('label.campo.bool', { for: id }, h('span', c.l), h('span.chave', i, h('i'))); ler = () => i.checked; por = (v) => { i.checked = !!v; }; el.entrada = i; } else if (c.t === 'sel') { const s = h('select', { id, onchange: avisa }, (valor == null || valor === '') && !c.ops.includes('') ? h('option', { value: '' }, '') : null, c.ops.map((o) => h('option', { value: o }, o || '(nenhum)'))); s.value = valor ?? ''; ler = () => s.value || null; por = (v) => { s.value = v ?? ''; }; el = h('label.campo', { for: id }, h('span', c.l, c.req && h('b', ' *')), s); el.entrada = s; } else if (c.t === 'area') { const a = h('textarea', { id, rows: 2, value: valor ?? '', oninput: avisa, class: c.min ? '' : 'mai' }); ler = () => a.value; por = (v) => { a.value = v ?? ''; }; el = h('label.campo', { for: id }, h('span', c.l, c.req && h('b', ' *')), a); el.entrada = a; } else if (c.t === 'ref') { el = campoRef(c, valor, rotulo, avisa, contexto); ler = el.ler; por = el.por; } else if (c.t === 'foto') {
    let v = valor; const img = h('div.fotocx'); const des = () => img.replaceChildren(v ? h('img', { src: v, alt: c.l }) : ic('foto', 34)); des();
    const bt = h('button.mini-bt', { type: 'button', onclick: tentar(async () => { const f = await lerArquivo('image/*', false); if (f) { v = await reduzir(f.dados); des(); avisa(); } }) }, ic('camera', 16), 'Escolher'); const tirar = h('button.mini-bt', { type: 'button', onclick: () => { v = null; des(); avisa(); } }, 'Tirar');
    el = h('div.campo.foto', h('span', c.l), img, h('div.linha', bt, tirar)); ler = () => v; por = (x) => { v = x; des(); }; el.entrada = bt;
  } else {
    const nu = ['dinheiro', 'num', 'inteiro'].includes(c.t); const tipo = c.t === 'data' ? 'date' : c.t === 'hora' ? 'time' : c.t === 'senha' ? 'password' : 'text';
    const i = h('input', { type: tipo, id, value: texto(c, valor), autocomplete: tipo === 'password' ? 'new-password' : 'off', inputmode: nu ? 'decimal' : undefined, class: [nu ? 'd' : '', c.min || nu ? '' : 'mai'].join(' '), oninput: avisa });
    if (nu) { i.addEventListener('focus', () => i.select()); i.addEventListener('blur', () => { const v = lerNum(i.value); if (i.value && v === null) aviso(`${c.l}: número inválido.`, 'erro'); i.value = texto(c, v); }); }
    ler = () => (nu ? lerNum(i.value) : i.value || null); por = (v) => { if (document.activeElement !== i) i.value = texto(c, v); }; el = h('label.campo', { for: id }, h('span', c.l, c.req && h('b', ' *')), i); el.entrada = i;
  }
  el.classList.add('w' + (c.w || 3)); el.ler = ler; el.por = por; el.def = c;
  el.travar = (t) => { const x = t || c.ro; el.classList.toggle('trav', !!x); el.querySelectorAll('input,select,textarea,button').forEach((e) => { if (e.type === 'checkbox' || e.tagName === 'SELECT' || e.tagName === 'BUTTON') e.disabled = !!x; else e.readOnly = !!x; }); if (c.t === 'ref') el.trav = !!x; };
  el.travar(travado); return el;
}
const reduzir = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => { const k = Math.min(1, 900 / Math.max(i.width, i.height)); const cv = h('canvas', { width: i.width * k, height: i.height * k }); cv.getContext('2d').drawImage(i, 0, 0, cv.width, cv.height); ok(cv.toDataURL('image/jpeg', 0.8)); }; i.onerror = () => erro(new Error('Imagem inválida.')); i.src = src; });

// ---------------------------------------------------------------- busca em outro cadastro (com "…")
function campoRef(c, valor, rotulo, avisa, contexto) {
  let v = valor ?? null; let rot = rotulo || ''; let lista = null; let pos = -1; let tmp; const e = ENT[c.ref]; const id = 'r' + Math.random().toString(36).slice(2);
  const i = h('input.mai', { type: 'text', id, value: rot, autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', placeholder: c.vazio || 'Digite para buscar' }); const cx = h('div.refcx');
  const fechar = () => { if (lista) { lista.remove(); lista = null; pos = -1; i.setAttribute('aria-expanded', 'false'); } };
  const escolher = (l) => { v = l ? l.id : null; rot = l ? l.rotulo : ''; i.value = rot; fechar(); el.escolhido = l; avisa(); };
  const abrirLista = async (termo) => {
    if (el.trav) return; let l; if (c.ref === 'produto') l = (await api('produtos', { termo, limite: 12 })).linhas.map((p) => ({ ...p, rotulo: p.descricao, ex: `${p.id} · ${p.marca || ''} · estoque ${qtd(p.estoque)}` })); else l = (await api('ref', { ent: c.ref, termo, limite: 30 })).linhas; if (c.filtro) l = l.filter(c.filtro); if (c.ref === 'forma' && contexto.venda) l = l.filter((x) => x.visivel); if (c.ref === 'funcionario' && c.n === 'vendedor_id') l = l.filter((x) => x.vendedor); if (c.ref === 'funcionario' && c.n === 'entregador_id') l = l.filter((x) => x.entregador);
    if (document.activeElement !== i && !cx.contains(document.activeElement)) return; fechar(); lista = h('div.reflista', { role: 'listbox' }, l.map((x) => h('button', { type: 'button', role: 'option', tabIndex: -1, onmousedown: (ev) => { ev.preventDefault(); escolher(x); } }, h('b', x.rotulo), h('small', x.ex || [x.id, x.doc, x.celular, x.cidade, x.dias && `${x.dias} dias`].filter(Boolean).join(' · ')))), l.length ? null : h('p', 'Nada encontrado.')); cx.append(lista); i.setAttribute('aria-expanded', 'true'); const r = lista.getBoundingClientRect(); if (r.bottom > innerHeight - 8 && r.top > r.height + 50) lista.classList.add('cima'); lista.itens = l; pos = termo && l.length ? 0 : -1; marca();
  };
  const marca = () => [...lista.querySelectorAll('button')].forEach((b, k) => { b.classList.toggle('on', k === pos); if (k === pos) b.scrollIntoView({ block: 'nearest' }); });
  i.addEventListener('input', () => { clearTimeout(tmp); if (!i.value.trim()) { v = null; rot = ''; avisa(); } tmp = setTimeout(tentar(() => abrirLista(i.value)), 180); });
  i.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowDown') { ev.preventDefault(); if (!lista) tentar(abrirLista)(''); else { pos = Math.min(pos + 1, lista.itens.length - 1); marca(); } } else if (ev.key === 'ArrowUp' && lista) { ev.preventDefault(); pos = Math.max(0, pos - 1); marca(); } else if (ev.key === 'Enter' && lista && pos >= 0) { ev.preventDefault(); ev.stopPropagation(); escolher(lista.itens[pos]); } else if (ev.key === 'Escape' && lista) { ev.stopPropagation(); fechar(); } });
  i.addEventListener('focus', () => i.select()); i.addEventListener('blur', () => setTimeout(() => { fechar(); if (!i.readOnly) i.value = rot; }, 150));
  const bt = h('button.tres', { type: 'button', title: 'Abrir a busca', tabIndex: -1, onclick: () => { if (c.ref === 'produto') buscaProduto({}).then((p) => p && escolher({ ...p, rotulo: p.descricao })); else { i.focus(); tentar(abrirLista)(''); } } }, '…');
  const novo = ['cliente', 'fornecedor', 'marca', 'grupo', 'subgrupo'].includes(c.ref) && pode(c.ref, 'g') ? h('button.tres', { type: 'button', title: `Cadastrar ${e.t}`, tabIndex: -1, onclick: () => cadastroRapido(c.ref, i.value === rot ? '' : i.value).then((x) => x && escolher(x)) }, ic('mais', 16)) : null;
  cx.append(i, bt); if (novo) cx.append(novo); const el = h('div.campo', h('label', { for: id }, c.l, c.req && h('b', ' *')), cx); el.entrada = i; el.ler = () => v; el.por = (x, r) => { v = x ?? null; rot = r || ''; i.value = rot; }; el.rotulo = () => rot; return el;
}
export function cadastroRapido(ent, termo) {
  const e = ENT[ent]; const todos = e.abas[0].campos; const usar = { cliente: ['razao', 'tipo', 'doc', 'celular', 'endereco', 'numero', 'bairro', 'cidade'], fornecedor: ['razao', 'doc', 'celular', 'cidade'] }[ent] || [e.rotulo];
  return new Promise((ok) => { let r = null; const cs = usar.map((n) => campo(todos.find((c) => c.n === n), n === e.rotulo ? (termo || '').toUpperCase() : padrao(todos.find((c) => c.n === n)))); janela(`Novo: ${e.t}`, h('div.form', cs), { larga: 'm', icone: 'novo', aoFechar: () => ok(r), botoes: [{ l: 'Abortar', i: 'abortar', f: (f) => f() }, { l: 'Gravar', i: 'gravar', c: 'pri', f: async (f) => { const reg = {}; for (const c of todos) reg[c.n] = padrao(c); cs.forEach((c) => { reg[c.def.n] = c.ler(); }); const x = await api('gravar', { ent, reg }); r = { id: x.id, rotulo: String(reg[e.rotulo]).toUpperCase() }; f(); } }] }); });
}

// ---------------------------------------------------------------- janela de busca de produto (balcão)
export const corEstoque = (p) => (num(p.promo_preco) > 0 && (!p.promo_ini || p.promo_ini <= hoje()) && (!p.promo_fim || p.promo_fim >= hoje()) ? 'promo' : num(p.estoque) <= 0 ? 'zerado' : num(p.minimo) > 0 && num(p.estoque) < num(p.minimo) ? 'minimo' : num(p.maximo) > 0 && num(p.estoque) > num(p.maximo) ? 'maximo' : '');
export function buscaProduto({ termo = '', cliente_id } = {}) {
  return new Promise((ok) => {
    let esc = null; let l = []; let pos = 0; let tmp; let ped = 0; const i = h('input.mai', { type: 'text', value: termo, placeholder: 'Nome, código, referência ou código de barras', autofocus: true, autocomplete: 'off' }); const lst = h('div.plista', { role: 'listbox' });
    const des = () => { lst.replaceChildren(...l.map((p, k) => h('button.pitem', { type: 'button', class: [k === pos ? 'on' : '', corEstoque(p)].join(' '), tabIndex: -1, onclick: () => { pos = k; pegar(); } }, p.foto1 ? h('img', { src: p.foto1, loading: 'lazy', alt: '' }) : h('span.semfoto', ic('foto')), h('div.pt', h('b', p.descricao), h('small', `${p.id} · ${p.marca || 'SEM MARCA'}${p.locacao ? ' · Local ' + p.locacao : ''}${num(p.reserva) ? ` · Reservado ${qtd(p.reserva)}` : ''}`), p.outras && h('small.out', 'Outra loja: ' + p.outras)), h('div.pv', h('b', num(p.preco_final) ? rs(p.preco_final) : 'SEM PREÇO'), h('span.est', 'Estoque ' + qtd(p.estoque))))), l.length ? '' : h('p.vazio', 'Nenhum produto encontrado.')); const on = lst.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
    const buscar = async () => { const meu = ++ped; const r = (await api('produtos', { termo: i.value, cliente_id })).linhas; if (meu !== ped) return; l = r; pos = 0; des(); }; const pegar = () => { if (l[pos]) { esc = l[pos]; j.fechar(); } };
    i.addEventListener('input', () => { clearTimeout(tmp); tmp = setTimeout(tentar(buscar), 160); }); i.addEventListener('keydown', async (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pos = Math.max(0, Math.min(l.length - 1, pos + (e.key === 'ArrowDown' ? 1 : -1))); des(); } else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tmp); const t = i.value; if (t !== i.buscado) { await tentar(buscar)(); i.buscado = t; if (l.length !== 1 && !(l[0] && (l[0].barras === t || String(l[0].id) === t))) return; } pegar(); } });
    const j = janela('Buscar produto', [h('div.buscap', ic('buscar'), i), lst], { larga: 'g', icone: 'produto', aoFechar: () => ok(esc) }); i.buscado = termo; tentar(buscar)();
  });
}
export const precoVenda = (p, cli, q) => precoPara(p, { revenda: cli && cli.revenda, qtde: q, hoje: hoje() });

// ---------------------------------------------------------------- leitor pela câmera
export async function lerCamera() {
  // Fora do https o navegador do celular não entrega a câmera
  if (!window.isSecureContext || !navigator.mediaDevices) { const m = await fetch('/modo.json').then((r) => r.json()).catch(() => ({})); aviso(m.https ? `Para usar a câmera, abra o sistema por https://${location.hostname}:${m.https}` : 'Para usar a câmera, o sistema precisa ser aberto com https. Peça para a Next Level ligar.', 'erro'); return null; }
  const v = h('video', { playsInline: true, muted: true, style: 'width:100%;border-radius:10px;background:#000;max-height:60vh' });
  return new Promise((ok) => {
    let r = null; let parar = () => {}; const j = janela('Aponte para o código de barras', v, { larga: 'm', icone: 'camera', aoFechar: () => { parar(); ok(r); } });
    (async () => {
      try {
        if ('BarcodeDetector' in window) { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); let vivo = true; parar = () => { vivo = false; s.getTracks().forEach((t) => t.stop()); }; v.srcObject = s; await v.play(); const d = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'code_128', 'itf', 'upc_a', 'code_39'] }); while (vivo) { const x = await d.detect(v).catch(() => []); if (x[0]) { r = x[0].rawValue; j.fechar(); break; } await new Promise((k) => setTimeout(k, 120)); } } else { await carregar('/vendor/zxing.js'); const z = new window.ZXing.BrowserMultiFormatReader(); parar = () => z.reset(); await z.decodeFromConstraints({ video: { facingMode: 'environment' } }, v, (x) => { if (x && !r) { r = x.getText(); j.fechar(); } }); }
      } catch (e) { aviso('Não consegui abrir a câmera. Digite o código.', 'erro'); j.fechar(); }
    })();
  });
}
void dt;
