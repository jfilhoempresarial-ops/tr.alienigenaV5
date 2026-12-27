// 🧠 27/12 (Júlio) · Treino Psicotécnico do Caminhoneiro: ranking da semana (guardado no painel TRA Empresas, doPost tipo "psico")
// GET ?acao=ranking → os 10 melhores dos últimos 7 dias · POST { acao:'salvar', nome, cidade, nota, reflexo } → salva e devolve a posição
// Mesma senha do currículo (PAINEL_CURRICULO_URL e PAINEL_CURRICULO_SEGREDO na Vercel).
import { lerCorpo, responder } from './_curriculo-util.js';

export default async function handler(req, res) {
  const url = process.env.PAINEL_CURRICULO_URL, segredo = process.env.PAINEL_CURRICULO_SEGREDO;
  if (!url || !segredo) return responder(res, 200, { ok: false, ranking: [] });
  let corpo = { tipo: 'psico', segredo, acao: 'ranking' };
  if (req.method === 'POST') {
    let b = {}; try { b = await lerCorpo(req); } catch (e) { return responder(res, 400, { ok: false }); }
    const nome = String(b.nome || '').replace(/\s+/g, ' ').trim().slice(0, 40), nota = Math.round(Number(b.nota));
    if (nome.length < 2 || !(nota >= 0 && nota <= 100)) return responder(res, 400, { ok: false, erro: 'Dados inválidos.' });
    corpo = { tipo: 'psico', segredo, acao: 'salvar', nome, cidade: String(b.cidade || '').replace(/\s+/g, ' ').trim().slice(0, 40), nota, reflexo: Math.round(Number(b.reflexo) || 0) };
  }
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), redirect: 'follow' });
    let j = {}; try { j = JSON.parse(await r.text()); } catch (e) {}
    if (req.method !== 'POST') res.setHeader('Cache-Control', 's-maxage=120');
    return responder(res, 200, { ok: !!j.ok, ranking: j.ranking || [], posicao: j.posicao || 0 });
  } catch (e) { return responder(res, 200, { ok: false, ranking: [] }); }
}
