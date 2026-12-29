// 🚛 PEÇA SUA AET (Detran-CE) · uma função só
//   POST /api/aet-servico?acao=ler     { arquivos:[{nome,tipo,base64}] }  → a IA do painel lê o documento do proprietário (CRLV)
//   POST /api/aet-servico?acao=rota    { trechos:[{de,para,via}] }        → o painel monta a rota no formato do Detran (só estaduais) e o mapa
//   POST /api/aet-servico?acao=enviar  { pix, pedido }                     → confere o Pix de R$ 49,90 no Mercado Pago e manda o pedido pro painel
// Usa as mesmas variáveis do currículo: PAINEL_CURRICULO_URL, PAINEL_CURRICULO_SEGREDO e MP_ACCESS_TOKEN.
// 🔐 A senha do portal de AET só PASSA por aqui (não é gravada nem aparece em log): vai direto pro painel, que apaga ao finalizar ou em 48 h.
import { lerCorpo, responder } from './_curriculo-util.js';
import { PRODUTOS } from './_produtos.js';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  const acao = new URL(req.url, 'http://x').searchParams.get('acao') || '';
  let b = {}; try { b = await lerCorpo(req); } catch (e) { return responder(res, 400, { erro: 'Arquivo grande demais ou dados inválidos.' }); }
  try {
    if (acao === 'ler') {
      const arquivos = (Array.isArray(b.arquivos) ? b.arquivos : []).slice(0, 4).map((a) => ({ nome: String(a.nome || '').slice(0, 60), tipo: String(a.tipo || ''), base64: String(a.base64 || '') }));
      if (!arquivos.length) return responder(res, 400, { erro: 'Mande a foto do documento.' });
      const r = await painel({ tipo: 'aet_ler', arquivos });
      if (!r.ok) return responder(res, 502, { erro: r.erro || 'Não consegui ler o documento. Tente uma foto mais nítida.' });
      const d = r.dados || {}; delete d.notas; delete d.vazios; // o que é só pro despachante não vai pro cliente
      return responder(res, 200, { dados: d });
    }
    if (acao === 'ponto') { // ⏱️ 28/12: ponto rápido da equipe (tralienigena.com.br/ponto) · a senha só passa por aqui, quem confere é o painel
      const cod = String(b.codigo || '').replace(/\D/g, '').slice(0, 6), tok = String(b.tok || '').slice(0, 80), senha = String(b.senha || '').slice(0, 60);
      if (!cod) return responder(res, 400, { erro: 'Digite o seu código.' });
      const r = await painel(b.bater ? { tipo: 'aet_ponto_bater', codigo: cod, senha, tok } : { tipo: 'aet_ponto_info', codigo: cod, tok });
      if (!r.ok) return responder(res, 400, { erro: r.erro || 'Não consegui bater o ponto.' });
      delete r.ok; return responder(res, 200, r);
    }
    if (acao === 'conversa') { // 28/12: conversa sobre o caminho: responde e, se pedir mudança, devolve o roteiro novo
      const o = b.opcao || {}, p = b.plano || {}, L = (A, n) => (Array.isArray(A) ? A : []).slice(0, n).map((x) => String(x || '').slice(0, 50));
      const r = await painel({ tipo: 'aet_conversa', mensagem: String(b.mensagem || '').slice(0, 600), de: String(b.de || '').slice(0, 50), para: String(b.para || '').slice(0, 50),
        plano: { ida: L(p.ida, 25), volta: L(p.volta, 25), evitar: L(p.evitar, 6) }, km: Number(o.km) || 0, brs: L(o.brs, 12),
        linhas: (Array.isArray(o.linhas) ? o.linhas : []).slice(0, 120).map((l) => ({ mun: String(l.mun || '').slice(0, 40), rod: String(l.rod || '').slice(0, 10), t: Number(l.t) || 0 })),
        historico: (Array.isArray(b.historico) ? b.historico : []).slice(-6).map((h) => ({ p: String(h.p || '').slice(0, 200), r: String(h.r || '').slice(0, 300) })) });
      if (!r.ok) return responder(res, 400, { erro: r.erro || 'Não consegui responder agora.' });
      delete r.ok; return responder(res, 200, r);
    }
    if (acao === 'duvida') { // 28/12: pergunta sobre o caminho, respondida sem refazer o mapa
      const o = b.opcao || {};
      const r = await painel({ tipo: 'aet_duvida', pergunta: String(b.pergunta || '').slice(0, 500), de: String(b.de || '').slice(0, 50), para: String(b.para || '').slice(0, 50), texto: String(b.texto || '').slice(0, 600),
        km: Number(o.km) || 0, brs: (Array.isArray(o.brs) ? o.brs : []).slice(0, 12).map((x) => String(x).slice(0, 80)), linhas: (Array.isArray(o.linhas) ? o.linhas : []).slice(0, 120).map((l) => ({ mun: String(l.mun || '').slice(0, 40), rod: String(l.rod || '').slice(0, 10), t: Number(l.t) || 0 })),
        historico: (Array.isArray(b.historico) ? b.historico : []).slice(-4).map((h) => ({ p: String(h.p || '').slice(0, 200), r: String(h.r || '').slice(0, 300) })) });
      if (!r.ok) return responder(res, 400, { erro: r.erro || 'Não consegui responder agora.' });
      return responder(res, 200, { resposta: r.resposta || '' });
    }
    if (acao === 'entender') { // 28/12: a IA lê o "passando por" e devolve o roteiro pro cliente confirmar antes do mapa
      const r = await painel({ tipo: 'aet_entender', de: String(b.de || '').slice(0, 50), para: String(b.para || '').slice(0, 50), via: String(b.via || '').slice(0, 600), viaVolta: String(b.viaVolta || '').slice(0, 300), mesmo: b.mesmo !== false, ajuste: String(b.ajuste || '').slice(0, 300) });
      if (!r.ok) return responder(res, 502, { erro: r.erro || 'Não consegui entender o trecho.' });
      return responder(res, 200, { ida: r.ida || [], volta: r.volta || [], evitar: r.evitar || [], rodovias: r.rodovias || [], resumo: r.resumo || '' });
    }
    if (acao === 'rota') {
      const trechos = (Array.isArray(b.trechos) ? b.trechos : []).slice(0, 6).map((t) => ({ de: String(t.de || '').slice(0, 50), para: String(t.para || '').slice(0, 50), via: String(t.via || '').slice(0, 300), inv: !!t.inv, ...(Array.isArray(t.cidades) ? { cidades: t.cidades.slice(0, 23).map((x) => String(x || '').slice(0, 50)) } : {}) }));
      const r = await painel({ tipo: 'aet_rota', trechos, evitar: String(b.evitar || '').slice(0, 300), ajuste: String(b.ajuste || '').slice(0, 300) });
      if (!r.ok) return responder(res, 502, { erro: r.erro || 'Não consegui montar a rota. Confira o nome das cidades.' });
      return responder(res, 200, { opcoes: r.opcoes || [] });
    }
    if (acao === 'enviar') {
      const pix = String(b.pix || '').replace(/\D/g, ''), p = PRODUTOS.aet;
      if (!pix) return responder(res, 400, { erro: 'Pagamento não encontrado.' });
      const token = String(process.env.MP_ACCESS_TOKEN || '').replace(/^\s*["']?\s*(Bearer\s+)?/i, '').replace(/["']?\s*$/, '').replace(/\s+/g, '');
      const mp = await fetch('https://api.mercadopago.com/v1/payments/' + pix, { headers: { Authorization: 'Bearer ' + token } }).then((x) => x.json());
      if (!(mp.status === 'approved' && mp.external_reference === 'tra:aet' && Number(mp.transaction_amount) >= p.preco - 0.001)) return responder(res, 402, { erro: 'O pagamento ainda não foi confirmado.' });
      const r = await painel({ tipo: 'aet_pedido', pix, valor: Number(mp.transaction_amount), pedido: b.pedido || {} });
      if (!r.ok) return responder(res, 502, { erro: 'Recebemos o pagamento, mas não consegui registrar o pedido. Chame a TRA no WhatsApp.' });
      return responder(res, 200, { ok: true, id: r.id || '' });
    }
    return responder(res, 400, { erro: 'Ação inválida.' });
  } catch (e) {
    return responder(res, 502, { erro: 'O sistema demorou pra responder. Tente de novo.' });
  }
}

async function painel(obj) {
  const url = process.env.PAINEL_CURRICULO_URL, segredo = process.env.PAINEL_CURRICULO_SEGREDO;
  if (!url || !segredo) throw new Error('Painel não configurado.');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 55000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ segredo }, obj)), redirect: 'follow', signal: ctl.signal });
    const txt = await r.text();
    return JSON.parse(txt);
  } finally { clearTimeout(t); }
}
