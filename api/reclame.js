// 📢 27/12 (Júlio) · Reclame Aqui Motorista: o site manda pra cá e daqui vai pro painel TRA Empresas (doPost, tipo "reclame"),
// com a mesma senha do currículo (PAINEL_CURRICULO_URL e PAINEL_CURRICULO_SEGREDO nas variáveis da Vercel; nada no código).
// acao: buscar (procura no Google pelo painel) · avaliar · responder (empresa responde a uma avaliação).
import { lerCorpo, responder } from './_curriculo-util.js';

const lim = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  const url = process.env.PAINEL_CURRICULO_URL, segredo = process.env.PAINEL_CURRICULO_SEGREDO;
  if (!url || !segredo) return responder(res, 503, { erro: 'Ainda não está liberado. Tente mais tarde.' });
  let b;
  try { b = await lerCorpo(req); } catch (e) { return responder(res, 400, { erro: e.message }); }
  const acao = String(b.acao || '');
  let dados;
  if (acao === 'buscar') {
    const g = b.geo && isFinite(b.geo.lat) && isFinite(b.geo.lng) ? { lat: Number(b.geo.lat), lng: Number(b.geo.lng) } : null;
    if (lim(b.q, 80).length < 2 && !g) return responder(res, 400, { erro: 'Escreva o nome do lugar.' });
    dados = { q: lim(b.q, 80), cidade: lim(b.cidade, 60), geo: g };
  } else if (acao === 'avaliar') {
    const est = Number(b.estrelas);
    if (!(est >= 1 && est <= 5)) return responder(res, 400, { erro: 'Dê a nota nas estrelas.' });
    if (lim(b.nome, 60).length < 2) return responder(res, 400, { erro: 'Coloque seu nome.' });
    const l = b.lugar || {}, geo = l.geo && isFinite(l.geo.lat) && isFinite(l.geo.lng) ? { lat: Number(l.geo.lat), lng: Number(l.geo.lng) } : null;
    const itens = {}; ['banheiro', 'agua', 'dormir', 'acompanhante', 'taxa'].forEach((k) => { const v = b.itens && b.itens[k]; itens[k] = v === true ? true : v === false ? false : null; });
    const fotos = (Array.isArray(b.fotos) ? b.fotos : []).map((u) => String(u || '')).filter((u) => /^https:\/\/res\.cloudinary\.com\/djajspfnl\//.test(u)).slice(0, 3);
    dados = { lugar: { empresaId: lim(l.empresaId, 60), placeId: lim(l.placeId, 120), novo: !!l.novo, nome: lim(l.nome, 90), cidade: lim(l.cidade, 60), endereco: lim(l.endereco, 160), tipo: lim(l.tipo, 20), geo },
      estrelas: Math.round(est), operacao: lim(b.operacao, 20), espera: lim(b.espera, 6), itens, fotos, indica: b.indica === true ? true : b.indica === false ? false : null, comentario: lim(b.comentario, 600), nome: lim(b.nome, 60), whatsapp: lim(b.whatsapp, 20) };
    if (!dados.lugar.empresaId && !dados.lugar.nome) return responder(res, 400, { erro: 'Escolha o lugar.' });
  } else if (acao === 'responder') {
    dados = { avaliacaoId: lim(b.avaliacaoId, 60), nome: lim(b.nome, 80), whatsapp: lim(b.whatsapp, 20), texto: lim(b.texto, 600) };
    if (!dados.avaliacaoId || dados.texto.length < 5 || dados.whatsapp.replace(/\D/g, '').length < 10) return responder(res, 400, { erro: 'Preencha nome, WhatsApp e a resposta.' });
  } else return responder(res, 400, { erro: 'Ação inválida.' });
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ tipo: 'reclame', segredo, acao, ...dados }), redirect: 'follow' });
    let j = {}; try { j = JSON.parse(await r.text()); } catch (e) {}
    if (!j.ok) return responder(res, 502, { erro: j.erro || 'Não deu certo agora. Tenta de novo em 1 minuto.' });
    return responder(res, 200, j);
  } catch (e) {
    return responder(res, 502, { erro: 'Não deu certo agora. Tenta de novo em 1 minuto.' });
  }
}
