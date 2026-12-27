// 📢 27/12 (Júlio) · Reclame Aqui Motorista PRONTO PRO GOOGLE
// O Google nem sempre espera o site montar a tela. Esta função entrega a página já com título, descrição, nota, avaliações e
// os dados no padrão que o Google lê (schema.org: avaliações de terceiros), e depois o site normal assume a tela.
// · /reclame-aqui-motorista ............ início (vercel.json manda pra cá)
// · /reclame-aqui-motorista/<empresa> .. página da empresa
// · /sitemap-reclame.xml ............... mapa com todas as empresas avaliadas (cadastrar no Google Search Console)
// Lê as avaliações direto do Firestore (mesma leitura pública do site). Sem chave nova: usa VITE_FIREBASE_PROJECT_ID e VITE_FIREBASE_API_KEY da Vercel.
import { agrupar, esc, estrelasTxt, estrelasDe, urlEmpresa, tipoNome, ESPERAS, itensTexto, RCL_BASE } from '../src/data/rcl-util.js';

const SITE = 'https://www.tralienigena.com.br';
function fsDe(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return ((v.arrayValue && v.arrayValue.values) || []).map(fsDe);
  if ('mapValue' in v) { const o = {}, f = (v.mapValue && v.mapValue.fields) || {}; Object.keys(f).forEach((k) => { o[k] = fsDe(f[k]); }); return o; }
  return null;
}
async function lerAvaliacoes() {
  const p = process.env.VITE_FIREBASE_PROJECT_ID, k = process.env.VITE_FIREBASE_API_KEY;
  if (!p) return [];
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${p}/databases/(default)/documents:runQuery${k ? '?key=' + k : ''}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'avaliacoes' }], where: { fieldFilter: { field: { fieldPath: 'tipo' }, op: 'EQUAL', value: { stringValue: 'reclame' } } }, limit: 1000 } }),
  });
  if (!r.ok) return [];
  const j = await r.json();
  return (Array.isArray(j) ? j : []).filter((x) => x.document).map((x) => { const o = { id: String(x.document.name).split('/').pop() }; const f = x.document.fields || {}; Object.keys(f).forEach((kk) => { o[kk] = fsDe(f[kk]); }); return o; });
}
const n1 = (v) => v.toFixed(1).replace('.', ',');

function htmlAvaliacao(a) {
  const espera = (ESPERAS.find((x) => x[0] === a.espera) || [])[1], it = itensTexto(a.itens).map((t) => t.replace(/^\S+\s/, ''));
  return `<article><p>${estrelasTxt(estrelasDe(a))} · ${esc(a.nomeAvaliador || 'Motorista')}${espera ? ' · esperou ' + esc(espera.toLowerCase()) : ''}${a.indica === true ? ' · indica o lugar' : a.indica === false ? ' · não indica o lugar' : ''}</p>` +
    `${it.length ? '<p>' + it.map(esc).join(' · ') + '</p>' : ''}` +
    `${a.comentario ? '<p>“' + esc(a.comentario) + '”</p>' : ''}${a.resposta && a.resposta.texto ? '<p><b>Resposta da empresa:</b> ' + esc(a.resposta.texto) + '</p>' : ''}</article>`;
}

function montar(empresas, slug) {
  if (slug) {
    const e = empresas.find((x) => x.slug === slug);
    if (!e) return null;
    const titulo = `${e.nome}${e.cidade ? ' · ' + e.cidade : ''}: reclamações e avaliações de motoristas · Reclame Aqui Motorista`;
    const desc = `${e.nome}${e.cidade ? ' em ' + e.cidade : ''}: nota ${n1(e.media)} de 5 em ${e.n} avaliações de caminhoneiros.${e.esperaComum ? ' Espera mais comum: ' + e.esperaComum.toLowerCase() + '.' : ''} Veja banheiro, água, segurança e as respostas da empresa.`;
    const dados = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: e.nome, url: SITE + urlEmpresa(e),
      address: { '@type': 'PostalAddress', addressLocality: e.cidade || undefined, addressCountry: 'BR' },
      aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(e.media.toFixed(1)), bestRating: 5, worstRating: 1, ratingCount: e.n },
      review: e.avs.slice(0, 10).map((a) => ({ '@type': 'Review', author: { '@type': 'Person', name: a.nomeAvaliador || 'Motorista' }, datePublished: String(a.criadoEm || '').slice(0, 10) || undefined,
        reviewRating: { '@type': 'Rating', ratingValue: Math.round(estrelasDe(a)), bestRating: 5, worstRating: 1 }, reviewBody: a.comentario || undefined })) };
    const corpo = `<section><p><a href="${RCL_BASE}">Reclame Aqui Motorista</a></p><h1>${esc(e.nome)}${e.cidade ? ' · ' + esc(e.cidade) : ''}</h1>` +
      `<p>${e.cat ? esc(tipoNome(e.cat) || e.cat) + ' · ' : ''}Nota ${n1(e.media)} de 5 · ${e.n} avaliações · Reputação: ${esc(e.rep.nome)}</p>` +
      `<p>Espera mais comum: ${esc(e.esperaComum || 'sem dados')}${e.pctIndica != null ? ' · ' + e.pctIndica + '% indicam' : ''}${['banheiro', 'agua', 'dormir'].map((k) => e.pctItens[k] == null ? '' : ' · ' + ({ banheiro: 'Banheiro', agua: 'Água', dormir: 'Dormir com segurança' })[k] + ': ' + e.pctItens[k] + '% sim').join('')} · Empresa respondeu ${e.respondidas} de ${e.n}</p>` +
      e.avs.slice(0, 30).map(htmlAvaliacao).join('') + '</section>';
    return { titulo, desc, url: SITE + urlEmpresa(e), dados, corpo };
  }
  const titulo = 'Reclame Aqui Motorista · reputação dos locais de carga e descarga avaliados por caminhoneiros';
  const desc = 'Caminhoneiro, veja a reputação das empresas onde você carrega e descarrega: tempo de espera, banheiro, água, segurança e respeito, avaliados por motoristas, ajudantes e operadores. Avalie também.';
  const piores = [...empresas].filter((e) => e.ruins).sort((a, b) => b.ruins - a.ruins).slice(0, 20);
  const dados = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Reclame Aqui Motorista', url: SITE + RCL_BASE, publisher: { '@type': 'Organization', name: 'TR Alienígena', url: SITE } };
  const corpo = `<section><h1>Reclame Aqui Motorista</h1><p>${esc(desc)}</p><h2>Mais reclamadas</h2><ul>` +
    piores.map((e) => `<li><a href="${urlEmpresa(e)}">${esc(e.nome)}${e.cidade ? ' · ' + esc(e.cidade) : ''}</a> · nota ${n1(e.media)} · ${e.n} avaliações</li>`).join('') +
    `</ul><h2>Todas as empresas avaliadas</h2><ul>` + empresas.map((e) => `<li><a href="${urlEmpresa(e)}">${esc(e.nome)}${e.cidade ? ' · ' + esc(e.cidade) : ''}</a></li>`).join('') + '</ul></section>';
  return { titulo, desc, url: SITE + RCL_BASE, dados, corpo };
}

export default async function handler(req, res) {
  const q = req.query || {};
  let avs = [];
  try { avs = await lerAvaliacoes(); } catch (e) {}
  const empresas = agrupar(avs);
  if (q.sitemap) {
    const urls = [SITE + RCL_BASE].concat(empresas.map((e) => SITE + urlEmpresa(e)));
    res.setHeader('Content-Type', 'application/xml; charset=utf-8'); res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.end('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => `  <url><loc>${esc(u)}</loc><changefreq>daily</changefreq></url>`).join('\n') + '\n</urlset>\n');
  }
  // o "esqueleto" do site já publicado (com os arquivos certos do Vite)
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.tralienigena.com.br';
  let base = '';
  try { const r = await fetch(`https://${host}/index.html`); base = await r.text(); } catch (e) {}
  if (!base || !/<main id="app">/.test(base)) { res.statusCode = 302; res.setHeader('Location', '/'); return res.end(); }
  const slug = String(q.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 90);
  const p = montar(empresas, slug);
  if (!p) { res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(base.replace('<title>', '<meta name="robots" content="noindex"><title>')); }
  const head = `<title>${esc(p.titulo)}</title><meta name="description" content="${esc(p.desc)}"><link rel="canonical" href="${esc(p.url)}">` +
    `<meta property="og:title" content="${esc(p.titulo)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${esc(p.url)}"><meta property="og:type" content="website"><meta property="og:image" content="${SITE}/images/et-tra-marca.png">` +
    `<script type="application/ld+json" data-seo-pagina="1">${JSON.stringify(p.dados).replace(/</g, '\\u003c')}</script>`;
  const html = base.replace(/<title>[^<]*<\/title>/, head).replace('<main id="app"></main>', `<main id="app">${p.corpo}</main>`);
  res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
  res.end(html);
}
