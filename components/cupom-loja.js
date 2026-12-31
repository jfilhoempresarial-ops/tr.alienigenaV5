// 🎁 31/12/2026 (Júlio): CONVERTER A AUDIÊNCIA DA TRA EM CLIENTE DA LOJA
// Depois que o motorista faz alguma coisa no site (manda currículo, chama um frete, abre uma vaga), aparece um presente:
// 15% de desconto na Loja do Alienígena com o cupom SITETRA. Aparece no máximo 1 vez a cada 3 dias por celular.
import { registrarEvento } from '../services/analytics.js';

export const CUPOM_LOJA = 'SITETRA';
const DESCONTO = '15%';
const LOJA_URL = 'https://lojadoalienigena.com.br/?utm_source=site_tra&utm_medium=popup&utm_campaign=cupom_sitetra';
const LOJA_ZAP = '5588988621481';
const PAUSA_DIAS = 3;
const CHAVE = 'tra_cupom_loja_visto';

function podeMostrar() {
  try { const t = Number(localStorage.getItem(CHAVE) || 0); return !t || Date.now() - t > PAUSA_DIAS * 864e5; } catch (e) { return true; }
}

/** Mostra o presente da loja. origem = 'curriculo' | 'frete' | 'vaga' (vai pra mensagem e pro relatório) */
export function mostrarCupomLoja(origem = 'site', { forcar = false } = {}) {
  if (document.getElementById('tra-cupom-loja')) return;
  if (!forcar && !podeMostrar()) return;
  try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) {}
  const msg = encodeURIComponent(`Fala, Loja do Alienígena! Vim do site da TRA (${origem}) e quero usar o cupom ${CUPOM_LOJA} de ${DESCONTO} de desconto.`);
  const ov = document.createElement('div');
  ov.id = 'tra-cupom-loja';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'Presente da TRA: desconto na Loja do Alienígena');
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px';
  ov.innerHTML = `
    <div style="background:#fff;color:#111;border-radius:18px;max-width:420px;width:100%;padding:18px 16px 14px;box-shadow:0 10px 40px rgba(0,0,0,.35);text-align:center;font-family:inherit">
      <div style="font-size:42px;line-height:1">🎁</div>
      <h2 style="margin:6px 0 4px;font-size:1.3rem">Presente da TRA pra ti, motorista!</h2>
      <p style="margin:0 0 10px;color:#333">Ganhou <b>${DESCONTO} de desconto</b> na <b>Loja do Alienígena</b>: blusa, boné, adesivo e acessório pro caminhão.</p>
      <div style="border:2px dashed #17803a;border-radius:12px;padding:10px;margin:0 0 10px;background:#eef8f0">
        <div style="font-size:.85rem;color:#555">Teu cupom</div>
        <div style="font-size:1.8rem;font-weight:900;letter-spacing:2px;color:#17803a">${CUPOM_LOJA}</div>
        <button type="button" data-cupom="copiar" style="margin-top:4px;border:0;background:none;color:#17803a;font-weight:700;text-decoration:underline;cursor:pointer">📋 Copiar o cupom</button>
      </div>
      <a data-cupom="zap" href="https://wa.me/${LOJA_ZAP}?text=${msg}" target="_blank" rel="noopener" style="display:block;background:#25d366;color:#fff;text-decoration:none;font-weight:800;padding:13px;border-radius:12px;margin-bottom:8px">💬 Pedir pelo WhatsApp da loja</a>
      <a data-cupom="loja" href="${LOJA_URL}" target="_blank" rel="noopener" style="display:block;background:#17803a;color:#fff;text-decoration:none;font-weight:800;padding:13px;border-radius:12px;margin-bottom:8px">🛒 Ver a loja</a>
      <p style="margin:6px 0 8px;font-size:.8rem;color:#666">Vale também na loja física: BR-222, KM 222 · Sobral-CE, em frente ao Posto Trevo. É só falar o cupom.</p>
      <button type="button" data-cupom="fechar" style="border:0;background:none;color:#666;cursor:pointer;padding:6px">Agora não</button>
    </div>`;
  document.body.appendChild(ov);
  try { registrarEvento('cupom_loja_visto', { origem }); } catch (e) {}
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cupom]');
    if (e.target === ov || (b && b.dataset.cupom === 'fechar')) { ov.remove(); try { registrarEvento('cupom_loja_fechou', { origem }); } catch (er) {} return; }
    if (!b) return;
    const acao = b.dataset.cupom;
    try { registrarEvento('cupom_loja_' + acao, { origem }); } catch (er) {}
    if (acao === 'copiar') {
      const ok = () => { b.textContent = '✅ Copiado!'; };
      try { navigator.clipboard.writeText(CUPOM_LOJA).then(ok, ok); } catch (er) { ok(); }
    }
  });
}

/** Liga os gatilhos no site inteiro: depois de chamar um frete ou abrir/contatar uma vaga, mostra o presente quando o motorista volta pro site */
export function iniciarCupomLoja() {
  let pendente = '';
  document.addEventListener('click', (e) => {
    if (!e.target.closest) return;
    const naVaga = /^\/vagas/.test(location.pathname);
    const a = e.target.closest(naVaga ? '.frete-card__whatsapp, a.btn-whatsapp, a.btn-ligar, a.btn-email, a.btn-localizacao' : '.frete-card__whatsapp');
    if (!a) return;
    pendente = a.classList.contains('frete-card__whatsapp') ? 'frete' : 'vaga';
    setTimeout(() => { if (pendente && document.visibilityState === 'visible') { const o = pendente; pendente = ''; mostrarCupomLoja(o); } }, 2500);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && pendente) { const o = pendente; pendente = ''; setTimeout(() => mostrarCupomLoja(o), 600); }
  });
}
