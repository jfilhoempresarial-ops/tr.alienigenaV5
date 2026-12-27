// 📨 Manda o currículo pro Banco de Currículos da TRA (painel TRA Empresas → pasta no Drive + triagem).
// Variáveis na Vercel (Settings > Environment Variables): PAINEL_CURRICULO_URL (endereço do app do painel) e
// PAINEL_CURRICULO_SEGREDO (a mesma senha guardada no painel em CURRICULO_SEGREDO). Nada disso vai no código.
import { lerCorpo, responder } from './_curriculo-util.js';

export default async function handler(req, res) {
  const url = process.env.PAINEL_CURRICULO_URL, segredo = process.env.PAINEL_CURRICULO_SEGREDO;
  if (req.method === 'GET') { // a página só mostra o botão quando estiver ligado · ?oferta=aceitou conta no painel quem topou o currículo profissional (27/12)
    if (req.query && req.query.oferta === 'aceitou' && url && segredo) { try { await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ tipo: 'cv_oferta', segredo, acao: 'aceitou' }), redirect: 'follow' }); } catch (e) {} }
    return responder(res, 200, { ativo: !!(url && segredo) }); }
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  if (!url || !segredo) return responder(res, 503, { erro: 'O envio pra TRA ainda não está liberado. Tente mais tarde.' });
  let b;
  try { b = await lerCorpo(req); } catch (e) { return responder(res, 400, { erro: e.message }); }
  const cv = b.cv && typeof b.cv === 'object' ? b.cv : null;
  if (!cv || !String(cv.nome || '').trim()) return responder(res, 400, { erro: 'Monte o currículo primeiro.' });
  if (String(cv.telefone || '').replace(/\D/g, '').length < 10) return responder(res, 400, { erro: 'Coloca teu WhatsApp com DDD no currículo pra empresa conseguir te chamar.' });
  if (b.autorizo !== true) return responder(res, 400, { erro: 'Marque a autorização pra gente enviar teu currículo.' });
  if (JSON.stringify(cv).length > 20000) return responder(res, 400, { erro: 'Currículo grande demais.' });
  const foto = /^data:image\/jpeg;base64,/.test(String(b.foto || '')) && String(b.foto).length < 400000 ? b.foto : '';
  const corpo = JSON.stringify({ tipo: 'curriculo', segredo, cv, foto, pago: !!b.pago, turbo: !!b.turbo, oferta: b.oferta === 'recusou' ? 'recusou' : '' });
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: corpo, redirect: 'follow' });
    const t = await r.text();
    let j = {}; try { j = JSON.parse(t); } catch (e) {}
    if (!j.ok) return responder(res, 502, { erro: 'Não consegui enviar agora. Tenta de novo em 1 minuto.' });
    return responder(res, 200, { ok: true, novo: !!j.novo });
  } catch (e) {
    return responder(res, 502, { erro: 'Não consegui enviar agora. Tenta de novo em 1 minuto.' });
  }
}
