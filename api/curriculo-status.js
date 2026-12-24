// ✅ Confere se o Pix do currículo foi pago (status "approved" no Mercado Pago).
import { responder, PRECO_CURRICULO } from './_curriculo-util.js';

export default async function handler(req, res) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return responder(res, 503, { erro: 'Pagamento indisponível.' });
  const id = String((req.query && req.query.id) || new URL(req.url, 'http://x').searchParams.get('id') || '').replace(/\D/g, '');
  if (!id) return responder(res, 400, { erro: 'Pagamento inválido.' });
  try {
    const r = await fetch('https://api.mercadopago.com/v1/payments/' + id, { headers: { Authorization: 'Bearer ' + token } });
    const j = await r.json();
    const pago = r.ok && j.status === 'approved' && Number(j.transaction_amount) >= PRECO_CURRICULO - 0.001;
    return responder(res, 200, { pago, status: j.status || '' });
  } catch (e) {
    return responder(res, 502, { erro: 'Não consegui conferir agora.' });
  }
}
