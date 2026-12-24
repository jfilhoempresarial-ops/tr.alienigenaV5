// 💳 Cria o Pix do currículo no Mercado Pago (R$ 9,90 simples · R$ 11,89 turbinado). Chave: MP_ACCESS_TOKEN (Vercel > Settings > Environment Variables).
import crypto from 'node:crypto';
import { lerCorpo, responder, PRECO_CURRICULO, PRECO_TURBO } from './_curriculo-util.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  const token = tokenMp();
  if (!token) return responder(res, 503, { erro: 'O pagamento ainda não está liberado. Tente mais tarde.' });
  let b = {};
  try { b = await lerCorpo(req); } catch (e) {}
  const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(b.email || '')) ? String(b.email) : (process.env.CURRICULO_EMAIL_PADRAO || 'contato@tralienigena.com.br');
  const nome = String(b.nome || 'Motorista').slice(0, 60).trim().split(/\s+/);
  const valor = b.plano === 'turbo' ? PRECO_TURBO : PRECO_CURRICULO;
  // 📧 o Mercado Pago recusa quando o e-mail do pagador é o mesmo da conta que recebe: na 2ª tentativa vai um e-mail neutro
  const emails = [email, 'cliente.' + Date.now().toString(36) + '@tralienigena.com.br'];
  let ultimo = '';
  for (const em of emails) {
    try {
      const r = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'X-Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          transaction_amount: valor,
          description: b.plano === 'turbo' ? 'Curriculo turbinado - TRA' : 'Curriculo pronto - TRA',
          payment_method_id: 'pix',
          payer: { email: em, first_name: nome[0] || 'Motorista', last_name: nome.slice(1).join(' ') || 'TRA' },
          date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString().replace('Z', '-00:00'),
        }),
      });
      const j = await r.json();
      const t = (j.point_of_interaction && j.point_of_interaction.transaction_data) || {};
      if (r.ok && t.qr_code) return responder(res, 200, { id: String(j.id), copiaecola: t.qr_code, qr: t.qr_code_base64 });
      ultimo = [j.message, j.error, (j.cause || []).map((c) => c.description || c.code).join(', ')].filter(Boolean).join(' · ');
      console.error('Pix do currículo recusado pelo Mercado Pago:', r.status, JSON.stringify(j).slice(0, 800));
    } catch (e) { ultimo = e.message; console.error('Pix do currículo: erro de conexão', e.message); }
  }
  return responder(res, 502, { erro: 'Não consegui gerar o Pix agora. Tente de novo.', detalhe: String(ultimo).slice(0, 200) });

}

// 🔑 limpa a chave do Mercado Pago (espaço, quebra de linha, aspas ou "Bearer" colados por engano na Vercel)
function tokenMp() {
  return String(process.env.MP_ACCESS_TOKEN || '').replace(/^\s*["']?\s*(Bearer\s+)?/i, '').replace(/["']?\s*$/, '').replace(/\s+/g, '');
}
