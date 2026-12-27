// 💳 CLUBE TRA · uma função só · o "banco" do clube é o painel TRA Empresas (doPost tipo "clube"); aqui só confere pagamento no Mercado Pago
//   POST /api/clube-servico?acao=…   beneficios · login · eu · codigo · parc_login · validar · usar · parc_rel → passam direto pro painel
//                            ativar      { pix, plano, dados | token }  → confere o Pix (clube-mensal / clube-trimestral) e ativa/renova
//                            cartao      { dados | token }              → cria a assinatura no cartão (Mercado Pago) e devolve o link
//                            ativar_cartao { preId, dados | token }     → confere que a assinatura foi autorizada e ativa
// Variáveis (as mesmas de sempre): PAINEL_CURRICULO_URL, PAINEL_CURRICULO_SEGREDO, MP_ACCESS_TOKEN.
import { lerCorpo, responder } from './_curriculo-util.js';
import { PRODUTOS } from './_produtos.js';

export const config = { maxDuration: 30 };
const PASSA = ['beneficios', 'login', 'codigo', 'parc_login', 'validar', 'usar', 'parc_rel'];
const SITE = 'https://www.tralienigena.com.br';

export default async function handler(req, res) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  const acao = new URL(req.url, 'http://x').searchParams.get('acao') || '';
  let b = {}; try { b = await lerCorpo(req); } catch (e) { return responder(res, 400, { erro: 'Dados inválidos.' }); }
  try {
    if (PASSA.includes(acao)) return devolve(res, await painel(Object.assign({}, limpa(b), { acao })));
    if (acao === 'eu') {
      let r = await painel({ acao: 'eu', token: String(b.token || '') });
      const s = r.socio || {};
      if (r.ok && s.preId && (!s.ativo || s.validoAte <= hojeMais(3))) { // 💳 cartão: confere se a assinatura continua em dia e estende
        const pre = await mp('/preapproval/' + encodeURIComponent(s.preId));
        if (pre && pre.status === 'authorized' && pre.next_payment_date) { const e = await painel({ acao: 'estender_cartao', token: b.token, proximo: pre.next_payment_date }); if (e.ok) r.socio = e.socio; }
      }
      return devolve(res, r);
    }
    if (acao === 'ativar') {
      const plano = String(b.plano || ''), p = PRODUTOS[plano], pix = String(b.pix || '').replace(/\D/g, '');
      if (!p || !/^clube-/.test(plano) || !pix) return responder(res, 400, { erro: 'Pagamento inválido.' });
      const j = await mp('/v1/payments/' + pix);
      if (!(j && j.status === 'approved' && j.external_reference === 'tra:' + plano && Number(j.transaction_amount) >= p.preco - 0.001)) return responder(res, 402, { erro: 'O pagamento ainda não foi confirmado.' });
      return devolve(res, await painel({ acao: 'ativar', plano, pix, valor: Number(j.transaction_amount), dados: b.dados || {}, token: b.token || '' }));
    }
    if (acao === 'cartao') {
      const d = b.dados || {}, email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || '')) ? String(d.email) : '';
      if (!email) return responder(res, 400, { erro: 'Pra assinar no cartão, informe um e-mail válido.' });
      const r = await mp('/preapproval', { reason: 'Clube TRA - mensal', external_reference: 'tra:clube-cartao', payer_email: email, back_url: SITE + '/clube?cartao=1', status: 'pending',
        auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: PRODUTOS['clube-mensal'].preco, currency_id: 'BRL' } });
      if (!r || !r.init_point) return responder(res, 502, { erro: 'Não consegui abrir a assinatura no cartão agora. Tente o Pix.', detalhe: String((r && (r.message || r.error)) || '').slice(0, 160) });
      return responder(res, 200, { id: r.id, link: r.init_point });
    }
    if (acao === 'ativar_cartao') {
      const id = String(b.preId || '').replace(/[^0-9A-Za-z]/g, ''); if (!id) return responder(res, 400, { erro: 'Assinatura não encontrada.' });
      const pre = await mp('/preapproval/' + id);
      if (!(pre && pre.status === 'authorized' && pre.external_reference === 'tra:clube-cartao')) return responder(res, 402, { erro: 'A assinatura no cartão ainda não foi autorizada.' });
      return devolve(res, await painel({ acao: 'ativar', plano: 'clube-cartao', preId: id, valor: Number((pre.auto_recurring || {}).transaction_amount) || 0, proximo: pre.next_payment_date || '', dados: b.dados || {}, token: b.token || '' }));
    }
    return responder(res, 400, { erro: 'Ação inválida.' });
  } catch (e) {
    return responder(res, 502, { erro: 'O sistema demorou pra responder. Tente de novo.' });
  }
}

function devolve(res, r) { return responder(res, r && r.ok ? 200 : 400, r || { erro: 'Erro.' }); }
function limpa(b) { const o = {}; ['cpf', 'senha', 'token', 'usuario', 'num', 'codigo', 'acomp'].forEach((k) => { if (b[k] != null) o[k] = String(b[k]).slice(0, 200); }); return o; }
function hojeMais(n) { return new Date(Date.now() - 3 * 3600000 + n * 86400000).toISOString().slice(0, 10); }
async function mp(caminho, corpo) {
  const token = String(process.env.MP_ACCESS_TOKEN || '').replace(/^\s*["']?\s*(Bearer\s+)?/i, '').replace(/["']?\s*$/, '').replace(/\s+/g, '');
  const r = await fetch('https://api.mercadopago.com' + caminho, corpo ? { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : { headers: { Authorization: 'Bearer ' + token } });
  return r.json();
}
async function painel(obj) {
  const url = process.env.PAINEL_CURRICULO_URL, segredo = process.env.PAINEL_CURRICULO_SEGREDO;
  if (!url || !segredo) throw new Error('Painel não configurado.');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ segredo, tipo: 'clube' }, obj)), redirect: 'follow', signal: ctl.signal });
    return JSON.parse(await r.text());
  } finally { clearTimeout(t); }
}
