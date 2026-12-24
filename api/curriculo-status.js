// ✅ Confere se o Pix do currículo foi pago (status "approved" no Mercado Pago).
import { responder, PRECO_CURRICULO } from './_curriculo-util.js';

export default async function handler(req, res) {
  const token = tokenMp();
  if (!token) return responder(res, 503, { erro: 'Pagamento indisponível.' });
  const id = String((req.query && req.query.id) || new URL(req.url, 'http://x').searchParams.get('id') || '').replace(/\D/g, '');
  if (!id) return responder(res, 400, { erro: 'Pagamento inválido.' });
  try {
    const r = await fetch('https://api.mercadopago.com/v1/payments/' + id, { headers: { Authorization: 'Bearer ' + token } });
    const j = await r.json();
    const pago = r.ok && j.status === 'approved' && Number(j.transaction_amount) >= PRECO_CURRICULO - 0.001;
    if (pago) await avisarPainel(id, Number(j.transaction_amount));
    return responder(res, 200, { pago, status: j.status || '' });
  } catch (e) {
    return responder(res, 502, { erro: 'Não consegui conferir agora.' });
  }
}

// 📊 Conta o pagamento no painel TRA Empresas (cartão 📨 Currículos do site). O painel não conta o mesmo Pix duas vezes.
// Usa as mesmas variáveis do envio: PAINEL_CURRICULO_URL e PAINEL_CURRICULO_SEGREDO. Sem elas, só não conta.
async function avisarPainel(id, valor) {
  const url = process.env.PAINEL_CURRICULO_URL, segredo = process.env.PAINEL_CURRICULO_SEGREDO;
  if (!url || !segredo) return;
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
    await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ tipo: 'curriculo_pago', segredo, id, valor }), redirect: 'follow', signal: ctl.signal });
    clearTimeout(t);
  } catch (e) {}
}

// 🔑 limpa a chave do Mercado Pago (espaço, quebra de linha, aspas ou "Bearer" colados por engano na Vercel)
function tokenMp() {
  return String(process.env.MP_ACCESS_TOKEN || '').replace(/^\s*["']?\s*(Bearer\s+)?/i, '').replace(/["']?\s*$/, '').replace(/\s+/g, '');
}
