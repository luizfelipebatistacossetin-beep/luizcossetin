// Catálogo do site: depois da troca, quem manda produto, preço, estoque e foto para o site é este sistema (antes era a ponte do Noturno).
// O site não muda: ele continua lendo a mesma tabela "produtos" e a mesma pasta "fotos" do Supabase.
// Só envia quando o administrador clica em Ligar (Configurações › Catálogo do site). A chave fica só no config.cmd do servidor.
// A ponte antiga e este envio não podem ficar ligados juntos: um apagaria o que o outro mandou.

const LIMITE_SAIDA = 0.2; // se mais de 20% do site fosse sumir, para e avisa (proteção contra banco vazio ou importação pela metade)
const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const texto = (v) => String(v ?? '').trim() || null;

// O que o site mostra de cada produto. Estoque = só o da matriz (Tucumã não conta), menos o que está reservado.
const SQL = `select p.id, p.descricao, p.ref_original, p.aplicacao, p.preco, p.situacao, p.no_site, m.descricao marca, g.descricao grupo,
  case when p.foto1 like 'data:%' then 'data' when p.foto1 like 'https://%' then p.foto1 end foto, case when p.foto1 like 'data:%' then md5(p.foto1) end foto_md5,
  coalesce(e.qtde,0) - coalesce((select sum(r.qtde) from reserva r where r.produto_id=p.id and r.loja_id=$1 and r.situacao='ATIVA'),0) estoque
  from produto p left join marca m on m.id=p.marca_id left join grupo g on g.id=p.grupo_id left join estoque e on e.produto_id=p.id and e.loja_id=$1 order by p.id`;

export function criarCatalogo(db, { url, chave, buscar = fetch, agora = () => new Date() }) {
  const base = String(url || '').replace(/\/+$/, ''); const pronto = !!(base && chave);
  // chaves antigas (começam com eyJ) também precisam do Authorization
  const cab = (x = {}) => ({ apikey: chave, ...(String(chave).startsWith('eyJ') ? { Authorization: `Bearer ${chave}` } : {}), ...x });
  const pedir = async (cam, o = {}) => {
    const r = await buscar(base + cam, { ...o, headers: cab(o.headers), signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`O catálogo respondeu ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r;
  };
  const lerEstado = async () => ((await db.q("select valor from config where chave='catalogo'", []))[0] || { valor: {} }).valor;
  const gravarEstado = (o) => db.q("insert into config(chave,valor) values('catalogo',$1::jsonb) on conflict(chave) do update set valor=config.valor||excluded.valor", [JSON.stringify(o)]);

  async function noSite() {
    const m = new Map();
    for (let i = 0; ; i += 1000) {
      const l = await (await pedir(`/rest/v1/produtos?select=id_interno,nome,categoria,marca,preco,estoque,foto_url,ativo&order=id_interno.asc&limit=1000&offset=${i}`)).json();
      for (const x of l) m.set(String(x.id_interno), x);
      if (l.length < 1000) return m;
    }
  }

  // Compara o sistema com o site, sem gravar nada
  async function montar() {
    const est = await lerEstado(); const loja = ((await db.q('select id from loja order by coalesce(matriz,false) desc, id limit 1', []))[0] || { id: 1 }).id;
    const site = await noSite(); const prods = await db.q(SQL, [loja]); const fotos = est.fotos || {}; const linhas = []; const subir = []; const semFoto = [];
    for (const p of prods) {
      const id = String(p.id); const s = site.get(id); const nome = texto(p.descricao); if (!nome) continue;
      let foto = null;
      if (p.foto === 'data') { if (fotos[id] && fotos[id].md5 === p.foto_md5) foto = fotos[id].url; else subir.push({ id: p.id, md5: p.foto_md5 }); } else if (p.foto) foto = p.foto;
      // Primeira vez: produto que tem foto no site e ainda não tem no sistema fica com a foto do site
      else if (!est.iniciado && s && s.foto_url) { foto = s.foto_url; semFoto.push([p.id, s.foto_url]); }
      linhas.push({ id_interno: id, codigo: texto(p.ref_original), nome, descricao: texto(p.aplicacao), categoria: (s && s.categoria) || texto(p.grupo), marca: texto(p.marca), preco: num(p.preco), estoque: num(p.estoque), foto_url: foto, ativo: p.situacao === 'ATIVO' && p.no_site !== false });
    }
    const tem = new Map(linhas.map((l) => [l.id_interno, l])); const ativos = [...site.values()].filter((x) => x.ativo);
    const saem = ativos.filter((x) => !(tem.get(String(x.id_interno)) || {}).ativo);
    const entram = linhas.filter((l) => l.ativo && !(site.get(l.id_interno) || {}).ativo);
    const juntos = linhas.filter((l) => l.ativo && (site.get(l.id_interno) || {}).ativo).map((l) => [l, site.get(l.id_interno)]);
    const dif = (a, b) => Math.abs((num(a) || 0) - (num(b) || 0)) > 0.004;
    return { est, linhas, subir, semFoto, saem, resumo: { no_site: ativos.length, no_sistema: linhas.filter((l) => l.ativo).length, entram: entram.length, saem: saem.length, preco: juntos.filter(([a, b]) => dif(a.preco, b.preco)).length, estoque: juntos.filter(([a, b]) => dif(a.estoque, b.estoque)).length, fotos: subir.length, exemplos_saem: saem.slice(0, 8).map((x) => `${x.id_interno} - ${x.nome}`) } };
  }

  const muitos = (r) => r.no_site > 20 && r.saem > r.no_site * LIMITE_SAIDA;

  async function enviar({ forcar = false } = {}) {
    if (!pronto) throw new Error('Falta o endereço e a chave do catálogo no config.cmd do servidor.');
    const m = await montar(); const quando = agora().toISOString();
    if (!m.linhas.some((l) => l.ativo)) throw new Error('Nenhum produto ativo no sistema. O site não foi mexido.');
    if (!forcar && muitos(m.resumo)) throw new Error(`${m.resumo.saem} de ${m.resumo.no_site} produtos sumiriam do site. Nada foi enviado. Confira se todos os produtos foram importados.`);
    // fotos tiradas no próprio sistema: só as novas ou trocadas
    const fotos = { ...(m.est.fotos || {}) }; const porId = new Map(m.linhas.map((l) => [l.id_interno, l])); let falhas = 0; let novas = 0;
    for (const f of m.subir) {
      const id = String(f.id); const v = (((await db.q('select foto1 from produto where id=$1', [f.id]))[0] || {}).foto1) || ''; const x = /^data:(image\/[a-z]+);base64,(.+)$/s.exec(v);
      try {
        if (!x || !TIPOS[x[1]]) throw new Error('formato de foto não aceito');
        const nome = `S_PRODUTO_${id}.${TIPOS[x[1]]}`;
        await pedir(`/storage/v1/object/fotos/${nome}`, { method: 'POST', headers: { 'Content-Type': x[1], 'x-upsert': 'true', 'cache-control': '3600' }, body: Buffer.from(x[2], 'base64') });
        fotos[id] = { md5: f.md5, url: `${base}/storage/v1/object/public/fotos/${nome}?v=${f.md5.slice(0, 12)}` }; porId.get(id).foto_url = fotos[id].url; novas += 1;
      } catch (e) { falhas += 1; porId.get(id).foto_url = (fotos[id] || {}).url || null; if (falhas <= 3) console.error(`Catálogo: foto do produto ${id}:`, e.message); }
    }
    for (let i = 0; i < m.linhas.length; i += 500) await pedir('/rest/v1/produtos?on_conflict=id_interno', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(m.linhas.slice(i, i + 500).map((l) => ({ ...l, atualizado_em: quando }))) });
    // o que não existe mais no sistema sai do site (fica inativo, não é apagado)
    await pedir(`/rest/v1/produtos?atualizado_em=lt.${encodeURIComponent(quando)}&ativo=eq.true`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: '{"ativo":false}' });
    for (const [id, u] of m.semFoto) await db.q("update produto set foto1=$2 where id=$1 and coalesce(foto1,'')=''", [id, u]);
    const r = { ...m.resumo, fotos: novas, fotos_falha: falhas };
    await gravarEstado({ iniciado: true, fotos, ultimo: quando, erro: null, enviados: r.no_sistema }); return r;
  }

  let rodando = null;
  const enviarUm = (o) => (rodando = rodando || enviar(o).catch(async (e) => { await gravarEstado({ erro: e.message, erro_em: agora().toISOString() }).catch(() => {}); throw e; }).finally(() => { rodando = null; }));

  return {
    pronto, enviar: enviarUm,
    conferir: async () => { if (!pronto) throw new Error('Falta o endereço e a chave do catálogo no config.cmd do servidor.'); const { resumo } = await montar(); return { ...resumo, bloqueia: muitos(resumo) }; },
    estado: async () => { const e = await lerEstado(); return { pronto, ligado: !!e.ligado, ultimo: e.ultimo || null, enviados: e.enviados || 0, erro: e.erro || null, erro_em: e.erro_em || null }; },
    async ligar(sim) { if (sim && !pronto) throw new Error('Falta o endereço e a chave do catálogo no config.cmd do servidor.'); if (sim) await enviarUm(); await gravarEstado({ ligado: !!sim }); },
    agendar(minutos = 5) { const ver = async () => { try { if ((await lerEstado()).ligado) await enviarUm(); } catch (e) { console.error('Catálogo do site:', e.message); } }; setInterval(ver, Math.max(1, minutos) * 60000); setTimeout(ver, 20000); },
  };
}
