// ⏱️ PONTO RÁPIDO DA EQUIPE (tralienigena.com.br/ponto) · abre na hora, sem carregar o painel
// 1ª vez no celular: código + senha → o celular guarda uma chave que SÓ bate o ponto daquela pessoa (a senha não fica guardada) · depois é 1 toque
const K = 'tra_ponto_site';
const ler = () => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
const salvar = (v) => { try { if (v) localStorage.setItem(K, JSON.stringify(v)); else localStorage.removeItem(K); } catch (e) { /* ok */ } };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
.pt-pag{min-height:100vh;background:#0f1a12;color:#fff;display:flex;align-items:flex-start;justify-content:center;padding:28px 16px;box-sizing:border-box;font-family:-apple-system,Roboto,sans-serif}
.pt-box{width:100%;max-width:380px;text-align:center}.pt-box h1{font-size:24px;margin:0 0 4px}.pt-sub{color:#9fb3a5;margin:0 0 20px;font-size:14px}
.pt-box input{width:100%;box-sizing:border-box;padding:15px;font-size:18px;border-radius:12px;border:2px solid #2c4a35;background:#0b130d;color:#fff;margin-bottom:10px}
.pt-btn{display:block;width:100%;padding:18px;font-size:20px;font-weight:800;border:0;border-radius:14px;background:#ffd66b;color:#0f1a12;cursor:pointer}.pt-btn:disabled{opacity:.6}
.pt-card{margin:6px 0 14px;padding:16px;border:2px solid #ffd66b;border-radius:16px;background:#1b2414}
.pt-msg{min-height:22px;margin:12px 0;font-size:15px}.pt-link{color:#9fb3a5;font-size:13px;background:none;border:0;text-decoration:underline;cursor:pointer;margin-top:12px}
.pt-hora{font-size:44px;font-weight:800;margin:4px 0 0}
`;
async function api(corpo) {
  const r = await fetch('/api/aet-servico?acao=ponto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  let j = {}; try { j = await r.json(); } catch (e) { /* ok */ }
  if (!r.ok) throw new Error(j.erro || 'Sem conexão. Tente de novo.'); return j;
}
export function renderPonto(app) {
  document.title = 'Ponto · TRA'; document.body.classList.add('rcl-app'); // sem menu, rodapé nem botões flutuantes
  if (!document.getElementById('pt-esconde')) { const st = document.createElement('style'); st.id = 'pt-esconde'; st.textContent = 'body.rcl-app #navbar,body.rcl-app #footer,body.rcl-app #whatsapp-float,body.rcl-app #ticker-cotacoes{display:none!important}'; document.head.appendChild(st); }
  { let m = document.querySelector('meta[name="robots"]'); if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); } m.content = 'noindex'; }
  app.innerHTML = `<style>${CSS}</style><div class="pt-pag"><div class="pt-box"><h1>⏱️ Ponto TRA</h1><p class="pt-sub" id="pt-relogio"></p><div id="pt-corpo"></div><div class="pt-msg" id="pt-msg"></div></div></div>`;
  const rel = () => { const e = document.getElementById('pt-relogio'); if (!e) return clearInterval(tm); e.textContent = new Date().toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  const tm = setInterval(rel, 15000); rel(); tela();
}
function msg(t, cor) { const m = document.getElementById('pt-msg'); if (m) { m.style.color = cor || '#9fb3a5'; m.textContent = t; } }
function tela() {
  const c = document.getElementById('pt-corpo'); if (!c) return; const p = ler();
  if (!p) {
    c.innerHTML = `<input id="pt-cod" inputmode="numeric" placeholder="Seu código (ex.: 103)" autocomplete="username"><input id="pt-pw" type="password" placeholder="Sua senha" autocomplete="current-password">
      <button class="pt-btn" id="pt-bater">⏱️ Bater o ponto</button><p class="pt-sub" style="margin-top:10px">Na 1ª vez use o seu código e a sua senha do painel. Depois, neste celular, é 1 toque.</p>`;
    c.querySelector('#pt-bater').onclick = () => bater(null); return;
  }
  c.innerHTML = `<div class="pt-card"><div style="font-size:13px;color:#9fb3a5">Ponto de</div><div style="font-size:24px;font-weight:800">${esc(p.nome)} <span style="font-size:14px;color:#9fb3a5">(${esc(p.cod)})</span></div>
    <div id="pt-hoje" style="font-size:14px;color:#9fb3a5;margin:6px 0 12px">Conferindo…</div><button class="pt-btn" id="pt-bater" disabled>⏱️ Bater o ponto</button></div>
    <button class="pt-link" id="pt-trocar">Não é você? Trocar</button>`;
  c.querySelector('#pt-trocar').onclick = () => { salvar(null); msg(''); tela(); };
  c.querySelector('#pt-bater').onclick = () => bater(p);
  api({ codigo: p.cod, tok: p.tok }).then((r) => { const h = document.getElementById('pt-hoje'), b = document.getElementById('pt-bater'); if (!h || !b) return;
    h.textContent = ((r.batidas || []).length ? 'Hoje: ' + r.batidas.join(' · ') : 'Nenhuma batida hoje') + (r.prox ? '' : ' · ✅ completo');
    if (r.prox) { b.disabled = false; b.textContent = '⏱️ Bater: ' + r.prox; } else b.textContent = '✅ Ponto de hoje completo'; })
    .catch((e) => { const h = document.getElementById('pt-hoje'); if (h) h.textContent = '⚠️ ' + e.message; if (/de novo/.test(e.message)) { salvar(null); setTimeout(tela, 1500); } else { const b = document.getElementById('pt-bater'); if (b) b.disabled = false; } });
}
async function bater(p) {
  const cod = p ? p.cod : (document.getElementById('pt-cod') || {}).value, pw = p ? '' : (document.getElementById('pt-pw') || {}).value;
  if (!p && (!cod || !pw)) return msg('Digite o seu código e a sua senha.', '#ffb4b4');
  const b = document.getElementById('pt-bater'); if (b) { b.disabled = true; b.textContent = '⏳ Batendo o ponto…'; } msg('');
  try { const r = await api({ bater: true, codigo: cod, senha: pw, tok: p ? p.tok : '' });
    if (r.tok) salvar({ cod: String(r.codigo || cod), nome: r.nome, tok: r.tok });
    tela(); const c = document.getElementById('pt-corpo');
    msg('✅ ' + r.nome + ': ' + r.feito + ' às ' + r.hora, '#7ee787');
    if (c) c.insertAdjacentHTML('afterbegin', `<div class="pt-hora">${esc(r.hora)}</div><div style="color:#7ee787;font-weight:700;margin-bottom:10px">✅ ${esc(r.feito)}</div>`);
  } catch (e) { msg(e.message, '#ffb4b4'); if (b) { b.disabled = false; b.textContent = '⏱️ Bater o ponto'; } }
}
