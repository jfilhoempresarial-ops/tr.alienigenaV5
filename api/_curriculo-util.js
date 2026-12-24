// Funções em comum das APIs do currículo (não vira rota: começa com "_")
export function lerCorpo(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((ok, erro) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 8e6) { erro(new Error('Arquivo grande demais.')); req.destroy(); } });
    req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { erro(new Error('Dados inválidos.')); } });
    req.on('error', erro);
  });
}
export function responder(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
export const PRECO_CURRICULO = 9.9;
export const PRECO_TURBO = 11.89; // 9,90 + 1,99
