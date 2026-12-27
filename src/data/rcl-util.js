// 📢 Reclame Aqui Motorista · contas que valem no site (navegador) e na página pronta pro Google (/api/rcl-pagina)
export const RCL_BASE = '/reclame-aqui-motorista';
export const ESPERAS = [['2h', 'Até 2 horas'], ['meio', 'Meio dia'], ['1d', '1 dia'], ['2d', '2 dias ou mais']];
// 27/12: cada item tem "tem" e "não tem" (true / false · sem marcar = não respondeu) · [chave, ícone, sim, não, "sim" é bom?]
export const ITENS = [
  ['banheiro', '🚻', 'Tem banheiro', 'Não tem banheiro', true], ['agua', '💧', 'Tem água', 'Não tem água', true],
  ['dormir', '🛏️', 'Dá pra dormir com segurança', 'Não dá pra dormir com segurança', true],
  ['acompanhante', '👩', 'Aceita acompanhante', 'Não aceita acompanhante', true], ['taxa', '💸', 'Cobra descarga/chapa', 'Não cobra descarga/chapa', false],
];
// texto curto do que o motorista marcou: ✅ bom · ❌ ruim
export function itensTexto(it) { it = it || {}; return ITENS.filter((x) => it[x[0]] === true || it[x[0]] === false).map((x) => { const sim = it[x[0]] === true, bom = sim === x[4]; return (bom ? '✅ ' : '❌ ') + (sim ? x[2] : x[3]); }); }
export const TIPOS = [
  ['descarga', '🏭 Local de carga e descarga'], ['posto', '⛽ Posto/Conveniência'], ['restaurante', '🍽️ Restaurante/Hospedagem'],
  ['mecanico', '🔧 Mecânico'], ['borracharia', '🛞 Borracharia'], ['outro', '📍 Outro'],
];
export const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// 🔎 busca do jeito que o motorista fala: sem acento, th→t, ph→f, y→i, w→v, letra dobrada vira uma, "h" mudo some
export const chaveBusca = (t) => norm(t).replace(/th/g, 't').replace(/ph/g, 'f').replace(/y/g, 'i').replace(/w/g, 'v').replace(/(?:^|\s)h/g, ' ').replace(/([a-z])\1+/g, '$1').replace(/\s+/g, ' ').trim();
function quase(a, b) { // no máximo 1 letra diferente (palavra de 4 letras ou mais)
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return d + (a.length - i) + (b.length - j) <= 1;
}
// todas as palavras digitadas aparecem no nome (inteira, começo de palavra ou com 1 erro)
// palavras que o motorista coloca mas que nem sempre estão no nome ("Supermercado Mateus" = "Mix Mateus")
const GENERICAS = ['supermercado', 'mercado', 'mercadinho', 'loja', 'empresa', 'deposito', 'armazem', 'distribuidora', 'industria', 'fabrica', 'grupo', 'rede', 'comercial', 'ltda', 'de', 'da', 'do', 'dos', 'das', 'e', 'o', 'a'];
export function bate(q, nome) {
  const todas = chaveBusca(q).split(' ').filter((p) => p.length >= 2), ws = chaveBusca(nome).split(' ');
  const fortes = todas.filter((p) => GENERICAS.indexOf(p) < 0), ps = fortes.length ? fortes : todas; // "supermercado mateus" procura "mateus"
  if (!ps.length) return false;
  return ps.every((p) => ws.some((w) => w === p || w.startsWith(p) || (p.length >= 4 && quase(p, w))));
}
export const slugDe = (nome, cidade) => (norm(nome) + (cidade ? ' ' + norm(cidade) : '')).replace(/ /g, '-').slice(0, 90) || 'lugar';
export const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const estrelasDe = (a) => Number(a.estrelas) || (Number(a.nota) || 0) / 2;
// ⭐ estrelas desenhadas (o site troca emoji por ícone; aqui é desenho próprio, cheia ou vazia, sempre visível)
const PONTA = 'M12 2.5l2.9 6.2 6.6.7-4.9 4.5 1.4 6.6L12 17.1 6 20.5l1.4-6.6L2.5 9.4l6.6-.7z';
export const estrelaSvg = (cheia, tam = 22, n = 0) => `<svg ${n ? `data-n="${n}" ` : ''}viewBox="0 0 24 24" width="${tam}" height="${tam}" style="vertical-align:middle;cursor:${n ? 'pointer' : 'default'}" aria-hidden="true"><path d="${PONTA}" fill="${cheia ? '#f5a623' : 'none'}" stroke="${cheia ? '#f5a623' : '#b8b8b8'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
export const estrelasHtml = (n, tam = 20) => [1, 2, 3, 4, 5].map((i) => estrelaSvg(i <= Math.round(n), tam)).join('');
export const estrelasTxt = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const ms = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : v && v.seconds ? v.seconds * 1000 : Date.parse(v) || 0);

// 🏅 reputação (só com 5 avaliações ou mais): a nota, com desconto se a espera costuma ser longa e bônus se a empresa responde
export const REPUTACOES = [
  [4.3, 'otima', '🏆 Ótima', '#1f7a3a'], [3.6, 'boa', '👍 Boa', '#4c9a2a'], [2.8, 'regular', '😐 Regular', '#c27c0e'],
  [2.0, 'ruim', '😡 Ruim', '#d9480f'], [0, 'nao', '⛔ Não recomendada', '#b3261e'],
];
export function reputacao(e) {
  if (!e || e.n < 5) return { k: 'novo', nome: '🆕 Sem índice ainda', cor: '#6b7280', falta: 5 - (e ? e.n : 0) };
  let s = e.media - (e.pctEsperaLonga >= 50 ? 0.3 : 0) + (e.pctRespondidas >= 50 ? 0.2 : 0);
  const r = REPUTACOES.find((x) => s >= x[0]) || REPUTACOES[REPUTACOES.length - 1];
  return { k: r[1], nome: r[2], cor: r[3], indice: Math.max(0, Math.min(10, s * 2)) };
}

// junta as avaliações por lugar (nome + cidade)
export function agrupar(avaliacoes) {
  const mapa = new Map();
  avaliacoes.forEach((a) => {
    const slug = slugDe(a.empresaNome, a.empresaCidade);
    if (!mapa.has(slug)) mapa.set(slug, { slug, nome: a.empresaNome || 'Lugar', cidade: a.empresaCidade || '', cat: (a.empresaCategorias || [])[0] || '', empresaId: '', avs: [] });
    const e = mapa.get(slug); e.avs.push(a); if (a.empresaId) e.empresaId = a.empresaId;
  });
  return [...mapa.values()].map((e) => {
    e.avs.sort((x, y) => ms(y.criadoEm) - ms(x.criadoEm));
    e.n = e.avs.length;
    e.media = e.avs.reduce((t, a) => t + estrelasDe(a), 0) / e.n;
    e.ruins = e.avs.filter((a) => estrelasDe(a) <= 2).length;
    const esp = {}; e.avs.forEach((a) => { if (a.espera) esp[a.espera] = (esp[a.espera] || 0) + 1; });
    const top = Object.keys(esp).sort((x, y) => esp[y] - esp[x])[0];
    e.esperaComum = top ? (ESPERAS.find((x) => x[0] === top) || [])[1] : '';
    const comEsp = Object.values(esp).reduce((t, v) => t + v, 0);
    e.pctEsperaLonga = comEsp ? Math.round(((esp['1d'] || 0) + (esp['2d'] || 0)) * 100 / comEsp) : 0;
    // % de "tem" entre quem respondeu aquele item (null = ninguém respondeu)
    e.pctItens = {}; ITENS.forEach(([k]) => { const r = e.avs.filter((a) => a.itens && (a.itens[k] === true || a.itens[k] === false)); e.pctItens[k] = r.length ? Math.round(r.filter((a) => a.itens[k] === true).length * 100 / r.length) : null; });
    const ind = e.avs.filter((a) => a.indica === true || a.indica === false); e.pctIndica = ind.length ? Math.round(ind.filter((a) => a.indica === true).length * 100 / ind.length) : null;
    e.fotos = e.avs.reduce((l, a) => l.concat(a.fotos || []), []).slice(0, 12);
    e.respondidas = e.avs.filter((a) => a.resposta && a.resposta.texto).length;
    e.pctRespondidas = Math.round(e.respondidas * 100 / e.n);
    e.ultima = ms(e.avs[0] && e.avs[0].criadoEm);
    e.rep = reputacao(e);
    return e;
  });
}
export const urlEmpresa = (e) => RCL_BASE + '/' + e.slug;
export const tipoNome = (k) => ((TIPOS.find((t) => t[0] === k) || [])[1] || '').replace(/^\S+\s/, '');
export const dataBr = (v) => { const t = ms(v); return t ? new Date(t).toLocaleDateString('pt-BR') : ''; };
