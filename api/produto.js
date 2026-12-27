// 🛒 PRODUTOS DIGITAIS DA TRA (simulados e PDFs) · uma função só (não gasta o limite de funções da Vercel)
//   POST /api/produto?acao=pix      { produto, email?, nome? } → cria o Pix no Mercado Pago (MP_ACCESS_TOKEN, a mesma chave do currículo)
//   GET  /api/produto?acao=liberar&id=PAGAMENTO&produto=ID   → se o Pix foi pago (e é desse produto e no valor certo), devolve o conteúdo
// O conteúdo pago fica SÓ aqui no servidor (arquivos que começam com "_" não viram rota): ninguém baixa sem pagar.
import crypto from 'node:crypto';
import { lerCorpo, responder } from './_curriculo-util.js';
import { PRODUTOS } from './_produtos.js';

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x'), acao = url.searchParams.get('acao') || (req.query && req.query.acao) || '';
  const token = tokenMp();
  if (!token) return responder(res, 503, { erro: 'O pagamento ainda não está liberado. Tente mais tarde.' });
  if (acao === 'pix') return criarPix(req, res, token);
  if (acao === 'liberar') return liberar(url, res, token);
  return responder(res, 400, { erro: 'Ação inválida.' });
}

async function criarPix(req, res, token) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  let b = {}; try { b = await lerCorpo(req); } catch (e) {}
  const p = PRODUTOS[String(b.produto || '')];
  if (!p) return responder(res, 400, { erro: 'Produto não encontrado.' });
  const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(b.email || '')) ? String(b.email) : '';
  const nome = String(b.nome || 'Motorista').slice(0, 60).trim().split(/\s+/);
  // 📧 o Mercado Pago recusa quando o e-mail do pagador é o da própria conta: tenta com um e-mail neutro
  const emails = [email, 'cliente.' + Date.now().toString(36) + '@tralienigena.com.br'].filter(Boolean);
  let ultimo = '';
  for (const em of emails) {
    try {
      const r = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, 'X-Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          transaction_amount: p.preco, description: p.descricao, payment_method_id: 'pix', external_reference: 'tra:' + p.id,
          payer: { email: em, first_name: nome[0] || 'Motorista', last_name: nome.slice(1).join(' ') || 'TRA' },
          date_of_expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString().replace('Z', '-00:00'),
        }),
      });
      const j = await r.json(), t = (j.point_of_interaction && j.point_of_interaction.transaction_data) || {};
      if (r.ok && t.qr_code) return responder(res, 200, { id: String(j.id), copiaecola: t.qr_code, qr: t.qr_code_base64 });
      ultimo = [j.message, j.error].filter(Boolean).join(' · ');
      console.error('Pix do produto recusado:', r.status, JSON.stringify(j).slice(0, 600));
    } catch (e) { ultimo = e.message; }
  }
  return responder(res, 502, { erro: 'Não consegui gerar o Pix agora. Tente de novo.', detalhe: String(ultimo).slice(0, 200) });
}

async function liberar(url, res, token) {
  const id = String(url.searchParams.get('id') || '').replace(/\D/g, ''), p = PRODUTOS[String(url.searchParams.get('produto') || '')];
  if (!id || !p) return responder(res, 400, { erro: 'Pagamento inválido.' });
  try {
    const r = await fetch('https://api.mercadopago.com/v1/payments/' + id, { headers: { Authorization: 'Bearer ' + token } });
    const j = await r.json();
    const pago = r.ok && j.status === 'approved' && j.external_reference === 'tra:' + p.id && Number(j.transaction_amount) >= p.preco - 0.001;
    if (!pago) return responder(res, 200, { pago: false, status: j.status || '' });
    const conteudo = await p.conteudo();
    return responder(res, 200, { pago: true, conteudo });
  } catch (e) {
    return responder(res, 502, { erro: 'Não consegui conferir agora.' });
  }
}

// 🔑 limpa a chave do Mercado Pago (espaço, aspas ou "Bearer" colados por engano na Vercel)
function tokenMp() {
  return String(process.env.MP_ACCESS_TOKEN || '').replace(/^\s*["']?\s*(Bearer\s+)?/i, '').replace(/["']?\s*$/, '').replace(/\s+/g, '');
}
