// 💳 CLUBE TRA — R$ 14,90/mês (Pix ou cartão automático) ou R$ 39,90/trimestre (Pix)
// Telas: início (benefícios) · assinar · área do sócio (carteirinha com QR que muda a cada 30 s, benefícios, onde usou, renovar)
//        · parceiro (lê o QR, confere, registra o uso com acompanhantes, relatório com gráfico)
// O "banco" é o painel da TRA (via /api/clube-servico). No celular fica só o token de acesso (no cartão, os dados do cadastro ficam no navegador só durante a ida e volta do Mercado Pago).
import { renderCarrosselBanners } from '../components/carrossel-banners.js';
const WHATS_TRA = '5588981363953';
const LS_S = 'tra_clube_s', LS_P = 'tra_clube_p';
const BEN_TRA = [['🛍️', 'Loja do Alienígena', '10% de desconto em toda compra + brinde no aniversário'], ['🚛', 'AET Detran-CE', 'R$ 39,90 em vez de R$ 49,90'],
  ['📄', 'Currículo turbinado', 'grátis pra sócio'], ['📝', 'Simulado e PDFs da TRA', 'liberados'], ['🎙️', 'A Voz do Motorista', 'seu recado no programa de rádio']];
const st = { tela: 'inicio', cat: '', pendV: null, cats: null, parceiros: null, plano: 'clube-mensal', f: {}, pix: null, timer: null, eu: null, cod: null, codTimer: null, parc: null, val: null, rel: null, erro: '', ocupado: '', cam: null };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} } };
const brd = (d) => String(d || '').split('-').reverse().join('/');
async function api(acao, corpo) { const r = await fetch('/api/clube-servico?acao=' + acao, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo || {}) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.erro || 'Não deu certo. Tente de novo.'); return j; }

const CSS = `
.cb-pag{max-width:720px;margin:0 auto;padding:18px 14px 60px}
.cb-topo{background:linear-gradient(135deg,#0f2d1a,#1c6e3a);color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:14px}
.cb-topo h1{margin:0 0 6px;font-size:1.6rem}.cb-topo p{margin:0;opacity:.92}
.cb-preco{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.cb-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.cb-box h2{font-size:1.1rem;margin:0 0 10px}
.cb-box label{display:block;font-size:.85rem;font-weight:600;margin:10px 0 4px}
.cb-box input{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:11px;font:inherit;font-size:1rem}
.cb-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:#1c6e3a;color:#fff;margin-top:12px;text-align:center;text-decoration:none;box-sizing:border-box}
.cb-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}.cb-btn:disabled{opacity:.6}
.cb-ben{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed #e1e6e1}.cb-ben b{display:block}.cb-ben span{font-size:1.4rem}
.cb-pl{border:2px solid #dfe6df;border-radius:12px;padding:12px;margin-top:8px;cursor:pointer}.cb-pl.on{border-color:#1c6e3a;background:#f3faf4}
.cb-erro{background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px}
.cb-ok{background:#e6f6ea;color:#14532d;border-radius:10px;padding:12px;margin-top:10px;font-weight:700}
.cb-cart{background:linear-gradient(135deg,#0f2d1a,#1c6e3a);color:#fff;border-radius:18px;padding:18px;text-align:center}
.cb-cart .qr{background:#fff;border-radius:12px;padding:10px;display:inline-block;margin:10px 0}
.cb-cart .cod{font-size:2rem;font-weight:900;letter-spacing:4px}
.cb-barras{display:flex;align-items:flex-end;gap:2px;height:110px;margin:10px 0}.cb-barras i{flex:1;background:#1c6e3a;border-radius:3px 3px 0 0;min-height:2px}
.cb-lin{display:flex;justify-content:space-between;gap:8px;border-bottom:1px dashed #e1e6e1;padding:6px 2px;font-size:.92rem}
.cb-video{width:100%;max-width:420px;border-radius:12px;background:#000;display:block;margin:8px auto}
.cb-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:6px}
.cb-catb{border:1.5px solid #dfe6df;border-radius:12px;padding:12px 10px;background:#fff;color:#14381f;text-align:left;cursor:pointer;font:inherit}
.cb-catb b{display:block;font-size:.95rem;margin:4px 0 2px;color:#14381f}.cb-prev{display:block;font-size:.72rem;color:#6b7a70;margin-top:3px}.cb-catb .ic{font-size:1.5rem;color:#1c6e3a}
.cb-off{display:inline-block;background:#1c6e3a;color:#fff;border-radius:999px;padding:2px 9px;font-size:.8rem;font-weight:800}.cb-breve{display:inline-block;background:#eef1ee;color:#55615a;border-radius:999px;padding:2px 9px;font-size:.8rem;font-weight:700}
.cb-parc{border:1px solid #e1e6e1;border-radius:12px;padding:12px;margin-top:8px}.cb-parc a{color:#1c6e3a;font-weight:700;text-decoration:none;margin-right:12px}
.cb-pix{text-align:center}.cb-pix img{width:230px;height:230px}.cb-pix textarea{width:100%;box-sizing:border-box;font-size:.75rem;min-height:70px}
`;

export function renderClube(app) {
  pararTudo();
  app.innerHTML = `<style>${CSS}</style><div class="cb-pag"><div id="cb"></div></div>`;
  const q = new URLSearchParams(location.search);
  if (q.get('cartao') && q.get('preapproval_id')) { voltaCartao(q.get('preapproval_id')); return; }
  // 📷 o parceiro leu o QR da carteirinha com a câmera comum do celular: /clube?v=NUM.CODIGO
  const v = String(q.get('v') || ''); if (/^\d{3,7}\.\d{6}$/.test(v)) { const p = v.split('.'); st.pendV = { num: p[0], cod: p[1] }; try { history.replaceState({}, '', '/clube'); } catch (e) {} }
  if (st.pendV) { if (ls.get(LS_P)) { st.tela = 'parceiro'; pintar(); const P = st.pendV; st.pendV = null; validar(ls.get(LS_P), P.num, P.cod, 'validar'); return; } st.tela = 'parcEntrar'; st.erro = ''; pintar(); return; }
  st.tela = ls.get(LS_P) ? 'parceiro' : ls.get(LS_S) ? 'socio' : 'inicio';
  pintar();
}
function pararTudo() { clearInterval(st.timer); clearInterval(st.codTimer); pararCamera(); }
const el = () => document.getElementById('cb');
function ir(t) { pararTudo(); st.tela = t; st.erro = ''; pintar(); window.scrollTo(0, 0); }
function erroH() { return st.erro ? `<div class="cb-erro">⚠️ ${esc(st.erro)}</div>` : ''; }
function pintar() { const t = { inicio, assinar, pagar, entrar, socio, parcEntrar, parceiro, categoria }[st.tela] || inicio; t(el()); }

// ── início ──
function inicio(e) {
  e.innerHTML = `<div class="cb-topo"><h1>💳 Clube TRA</h1><p>Desconto e vantagem pro caminhoneiro e a família: na Loja do Alienígena, nos serviços da TRA e nos parceiros.</p>
    <span class="cb-preco">R$ 14,90/mês · ou R$ 39,90 o trimestre</span></div>
    <div id="carrossel-clube" class="carrossel-categoria"></div>
    <div class="cb-box"><h2>🎁 Benefícios · toque na categoria</h2><div id="cb-parc">${st.parceiros ? gradeCats() : '<p style="color:#666">⏳ Carregando os parceiros…</p>'}</div></div>
    <div class="cb-box"><button class="cb-btn" id="a1">✅ Quero assinar</button><button class="cb-btn sec" id="a2">🔑 Já sou sócio · Entrar</button><button class="cb-btn sec" id="a3">🤝 Sou parceiro</button></div>`;
  setTimeout(() => renderCarrosselBanners('carrossel-clube', 'clube'), 0);
  e.querySelector('#a1').onclick = () => ir('assinar'); e.querySelector('#a2').onclick = () => ir('entrar'); e.querySelector('#a3').onclick = () => ir('parcEntrar');
  carregarParc(); ligarCats(e);
}
function carregarParc() { if (st.parceiros) return; api('beneficios').then((j) => { st.parceiros = j.parceiros || []; st.cats = j.categorias || null; const p = document.getElementById('cb-parc'); if (p) { p.innerHTML = gradeCats(); ligarCats(p); } }).catch(() => { st.parceiros = []; const p = document.getElementById('cb-parc'); if (p) { p.innerHTML = gradeCats(); ligarCats(p); } }); }

// ── 🗂️ categorias (27/12): o botão mostra o NOME e "até X% OFF" (o maior desconto dos parceiros) ──
// Categoria ainda sem parceiro: mostra o desconto PREVISTO (PREVISTO abaixo) com "em negociação". Quando fechar o parceiro, vale o % dele.
const PREVISTO = { clube: 50, farmacia: 15, supermercado: 5, autopecas: 10, borracharia: 10, odonto: 20, medica: 15, bar: 10 };
const CATS = [['loja', '🛍️', 'Loja do Alienígena'], ['clube', '🏊', 'Clubes e piscinas'], ['farmacia', '💊', 'Farmácias'], ['supermercado', '🛒', 'Supermercados'], ['autopecas', '🔩', 'Autopeças'], ['borracharia', '🛞', 'Borracharias'],
  ['odonto', '🦷', 'Clínicas odontológicas'], ['medica', '🩺', 'Clínicas médicas'], ['bar', '🍺', 'Bares e botecos'], ['servicos', '🚛', 'Serviços da TRA'], ['outros', '🤝', 'Outros parceiros']];
const LOJA_TRA = { nome: 'Loja do Alienígena', cidade: 'Sobral', beneficio: '10% de desconto em toda compra + brinde no aniversário', pct: 10, endereco: 'BR-222, KM 222 · em frente ao Posto Trevo · Sobral-CE', mapa: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Loja do Alienígena BR-222 Sobral'), whats: WHATS_TRA };
function parcDaCat(k) { const L = (st.parceiros || []).filter((p) => (p.categoria || 'outros') === k); return k === 'loja' ? [LOJA_TRA].concat(L) : L; }
function gradeCats() {
  return '<div class="cb-cats">' + CATS.map((c) => { const L = parcDaCat(c[0]), mx = Math.max(0, ...L.map((p) => Number(p.pct) || 0));
    const tag = c[0] === 'servicos' ? '<span class="cb-off">preço de sócio</span>' : !L.length ? (PREVISTO[c[0]] ? `<span class="cb-off">até ${PREVISTO[c[0]]}% OFF</span><small class="cb-prev">🔜 em negociação</small>` : '<span class="cb-breve">🔜 Em breve</span>') : mx ? `<span class="cb-off">${L.length > 1 ? 'até ' : ''}${mx}% OFF</span>` : `<span class="cb-off">${L.length} parceiro${L.length > 1 ? 's' : ''}</span>`;
    if (c[0] === 'outros' && !L.length) return '';
    return `<button class="cb-catb" data-cat="${c[0]}"><span class="ic">${c[1]}</span><b>${esc(c[2])}</b>${tag}</button>`; }).join('') + '</div>';
}
function ligarCats(e) { e.querySelectorAll('[data-cat]').forEach((b) => { b.onclick = () => { st.cat = b.dataset.cat; st.voltar = st.tela; ir('categoria'); }; }); }
function categoria(e) {
  const c = CATS.find((x) => x[0] === st.cat) || CATS[0], L = parcDaCat(c[0]), logado = !!ls.get(LS_S);
  let corpo = '';
  if (c[0] === 'servicos') corpo = BEN_TRA.filter((b) => !/Loja do Alien/.test(b[1])).map((b) => `<div class="cb-ben"><span>${b[0]}</span><div><b>${esc(b[1])}</b>${esc(b[2])}</div></div>`).join('');
  else if (!L.length) corpo = `<p style="color:#555">${PREVISTO[c[0]] ? `<span class="cb-off">até ${PREVISTO[c[0]]}% OFF</span> desconto previsto, em negociação com os parceiros. ` : ''}🔜 Em breve divulgaremos ${c[0] === 'bar' ? 'os bares e botecos parceiros' : 'as empresas parceiras'} desta categoria. Quer indicar uma? <a href="https://wa.me/${WHATS_TRA}?text=${encodeURIComponent('Olá! Quero indicar um parceiro pro Clube TRA (' + c[2] + ').')}" target="_blank" rel="noopener">Fale com a TRA</a>.</p>`;
  else corpo = L.map((p) => `<div class="cb-parc"><b style="font-size:1.05rem">${esc(p.nome)}</b>${p.cidade ? ' · ' + esc(p.cidade) : ''}<div style="margin:4px 0">${p.pct ? `<span class="cb-off">${p.pct}% OFF</span> ` : ''}${esc(p.beneficio)}</div>
      ${p.endereco ? `<div style="font-size:.9rem;color:#444">📍 ${esc(p.endereco)}</div>` : ''}<div style="margin-top:6px">${p.mapa ? `<a href="${esc(p.mapa)}" target="_blank" rel="noopener">🗺️ Ver no mapa</a>` : p.endereco ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.nome + ' ' + p.endereco)}" target="_blank" rel="noopener">🗺️ Ver no mapa</a>` : ''}${p.whats ? `<a href="https://wa.me/${String(p.whats).length <= 11 ? '55' : ''}${esc(p.whats)}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ''}</div></div>`).join('');
  e.innerHTML = `<div class="cb-box"><h2>${c[1]} ${esc(c[2])}</h2>${corpo}
    ${c[0] !== 'servicos' && L.length ? `<p style="font-size:.9rem;color:#444;margin-top:12px">Na hora de pagar, mostre a carteirinha do Clube TRA: o parceiro lê o QR Code com a câmera do celular e o desconto é confirmado na hora.</p>` : ''}
    ${logado ? '<button class="cb-btn" id="cart">📱 Mostrar minha carteirinha (QR)</button>' : '<button class="cb-btn" id="ass">✅ Quero ser sócio</button><button class="cb-btn sec" id="ent">🔑 Já sou sócio · Entrar</button>'}
    <button class="cb-btn sec" id="v">⬅ Voltar</button></div>`;
  const b1 = e.querySelector('#cart'); if (b1) b1.onclick = () => ir('socio');
  const b2 = e.querySelector('#ass'); if (b2) b2.onclick = () => ir('assinar');
  const b3 = e.querySelector('#ent'); if (b3) b3.onclick = () => ir('entrar');
  e.querySelector('#v').onclick = () => ir(st.voltar === 'socio' ? 'socio' : 'inicio');
}

// ── assinar ──
const PLANOS = [['clube-mensal', '📅 Mensal no Pix', 'R$ 14,90 por mês · você renova no Pix'], ['clube-trimestral', '🗓️ Trimestral no Pix', 'R$ 39,90 a cada 3 meses (sai R$ 13,30 por mês)'], ['clube-cartao', '💳 Mensal no cartão', 'R$ 14,90 cobrado sozinho todo mês']];
function assinar(e) {
  const f = st.f, c = (k, t, tp, ph) => `<label>${t}</label><input id="f-${k}" type="${tp || 'text'}" placeholder="${ph || ''}" value="${esc(k.indexOf('senha') === 0 ? '' : f[k] || '')}">`;
  e.innerHTML = `<div class="cb-box"><h2>✅ Assinar o Clube TRA</h2>
    ${PLANOS.map((p) => `<div class="cb-pl ${st.plano === p[0] ? 'on' : ''}" data-pl="${p[0]}"><b>${st.plano === p[0] ? '🔘' : '⚪'} ${p[1]}</b><br><small>${p[2]}</small></div>`).join('')}
    ${c('nome', 'Nome completo')}${c('cpf', 'CPF', 'tel', '000.000.000-00')}${c('tel', 'WhatsApp', 'tel', '(88) 9 9999-9999')}${c('email', 'E-mail', 'email')}
    ${c('senha', 'Crie uma senha (mín. 6)', 'password')}${c('senha2', 'Repita a senha', 'password')}
    <p style="font-size:.8rem;color:#666">Você entra na sua área com o CPF e essa senha. A TRA não vê a sua senha.</p>
    <button class="cb-btn" id="go">${st.plano === 'clube-cartao' ? '💳 Continuar pro cartão' : '💳 Gerar o Pix'}</button><button class="cb-btn sec" id="v">⬅ Voltar</button>${erroH()}</div>`;
  const ler = () => ['nome', 'cpf', 'tel', 'email', 'senha', 'senha2'].forEach((k) => { st.f[k] = e.querySelector('#f-' + k).value.trim(); });
  e.querySelectorAll('[data-pl]').forEach((d) => { d.onclick = () => { ler(); st.plano = d.dataset.pl; pintar(); }; });
  e.querySelector('#v').onclick = () => ir('inicio');
  e.querySelector('#go').onclick = async () => { ler(); const F = st.f, cpf = F.cpf.replace(/\D/g, '');
    if (F.nome.length < 5) { st.erro = 'Escreva o nome completo.'; return pintar(); } if (cpf.length !== 11) { st.erro = 'CPF inválido.'; return pintar(); }
    if (F.tel.replace(/\D/g, '').length < 10) { st.erro = 'Escreva o WhatsApp com DDD.'; return pintar(); }
    if (st.plano === 'clube-cartao' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(F.email)) { st.erro = 'Pro cartão, o e-mail é obrigatório.'; return pintar(); }
    if (F.senha.length < 6) { st.erro = 'A senha precisa ter pelo menos 6 caracteres.'; return pintar(); } if (F.senha !== F.senha2) { st.erro = 'As senhas não são iguais.'; return pintar(); }
    const dados = { nome: F.nome, cpf: cpf, tel: F.tel, email: F.email, senha: F.senha };
    await comecarPagamento(dados, ''); };
}
async function comecarPagamento(dados, token) {
  st.ocupado = 'pix'; st.erro = '';
  try {
    if (st.plano === 'clube-cartao') { const j = await api('cartao', { dados: dados || { email: (st.eu && st.eu.email) || '' }, token });
      try { sessionStorage.setItem('tra_clube_cartao', JSON.stringify({ dados: dados || null, token: token || '' })); } catch (e) {}
      location.href = j.link; return; }
    const r = await fetch('/api/produto?acao=pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produto: st.plano, nome: (dados || {}).nome || '', email: (dados || {}).email || '' }) }), j = await r.json();
    if (!r.ok || !j.id) throw new Error(j.erro || 'Não consegui gerar o Pix.');
    st.pix = Object.assign(j, { dados: dados || null, token: token || '' }); ir('pagar');
  } catch (er) { st.erro = er.message; pintar(); }
}
function pagar(e) {
  const p = st.pix || {}, pl = PLANOS.find((x) => x[0] === st.plano) || PLANOS[0];
  e.innerHTML = `<div class="cb-box cb-pix"><h2>Pague no Pix · ${esc(pl[1].replace(/^\S+\s/, ''))}</h2>${p.qr ? `<img src="data:image/png;base64,${p.qr}" alt="QR Code do Pix">` : ''}
    <p style="font-size:.9rem">Ou copie o código e cole no app do banco (Pix Copia e Cola):</p><textarea readonly>${esc(p.copiaecola)}</textarea>
    <button class="cb-btn" id="cp">📋 Copiar o código do Pix</button><p id="esp" style="font-weight:700;margin-top:12px">⏳ Esperando o pagamento… (ativa sozinho)</p><button class="cb-btn sec" id="ja">✅ Já paguei</button>${erroH()}</div>`;
  e.querySelector('#cp').onclick = (ev) => { try { navigator.clipboard.writeText(p.copiaecola); } catch (x) {} ev.target.textContent = '✅ Copiado! Cole no app do banco'; };
  e.querySelector('#ja').onclick = () => conferirPix(true);
  clearInterval(st.timer); let n = 0; st.timer = setInterval(() => { if (++n > 120) return clearInterval(st.timer); conferirPix(false); }, 5000);
}
let ativando = false;
async function conferirPix(avisar) {
  if (ativando) return; const p = st.pix; if (!p) return;
  try { ativando = true; const j = await api('ativar', { pix: p.id, plano: st.plano, dados: p.dados, token: p.token }); ativando = false;
    clearInterval(st.timer); ls.set(LS_S, j.token); st.f = {}; st.pix = null; st.msg = '🎉 Assinatura ativa até ' + brd(j.socio.validoAte) + '!'; ir('socio');
  } catch (er) { ativando = false; if (avisar) { const x = document.getElementById('esp'); if (x) x.textContent = '⏳ Ainda não chegou. Se já pagou, espere uns segundos.'; } }
}
async function voltaCartao(preId) {
  el().innerHTML = '<div class="cb-box"><p>⏳ Conferindo a sua assinatura no cartão…</p></div>';
  let s = {}; try { s = JSON.parse(sessionStorage.getItem('tra_clube_cartao') || '{}'); } catch (e) {}
  try { const j = await api('ativar_cartao', { preId, dados: s.dados || {}, token: s.token || ls.get(LS_S) }); try { sessionStorage.removeItem('tra_clube_cartao'); } catch (e) {}
    ls.set(LS_S, j.token); history.replaceState({}, '', '/clube'); st.msg = '🎉 Assinatura no cartão ativa!'; ir('socio'); }
  catch (er) { st.erro = er.message + ' Se você autorizou agora, espere 1 minuto e recarregue a página.'; st.tela = 'inicio'; pintar(); }
}

// ── sócio ──
function entrar(e) {
  e.innerHTML = `<div class="cb-box"><h2>🔑 Entrar · sócio</h2><label>CPF</label><input id="cpf" type="tel" placeholder="000.000.000-00"><label>Senha</label><input id="sn" type="password">
    <button class="cb-btn" id="ok">Entrar</button><button class="cb-btn sec" id="v">⬅ Voltar</button>${erroH()}
    <p style="font-size:.82rem;color:#666;margin-top:10px">Esqueceu a senha? <a href="https://wa.me/${WHATS_TRA}?text=${encodeURIComponent('Olá! Esqueci a senha do Clube TRA.')}" target="_blank" rel="noopener">Chame a TRA no WhatsApp</a>.</p></div>`;
  e.querySelector('#v').onclick = () => ir('inicio');
  e.querySelector('#ok').onclick = async (ev) => { ev.target.disabled = true; try { const j = await api('login', { cpf: e.querySelector('#cpf').value, senha: e.querySelector('#sn').value }); ls.set(LS_S, j.token); ir('socio'); } catch (er) { st.erro = er.message; pintar(); } };
}
function socio(e) {
  const tok = ls.get(LS_S); if (!tok) return ir('entrar');
  if (!st.eu) { e.innerHTML = '<div class="cb-box"><p>⏳ Abrindo a sua área…</p></div>'; api('eu', { token: tok }).then((j) => { st.eu = j; pintar(); }).catch((er) => { ls.set(LS_S, ''); st.erro = er.message; ir('entrar'); }); return; }
  const S = st.eu.socio || {}, U = st.eu.usos || [];
  e.innerHTML = `${st.msg ? `<div class="cb-ok">${esc(st.msg)}</div>` : ''}
    <div class="cb-cart"><div style="font-weight:800;letter-spacing:1px">CLUBE TRA · SÓCIO Nº ${esc(S.num)}</div><div style="font-size:1.2rem;font-weight:800;margin-top:4px">${esc(S.nome)}</div>
      <div style="opacity:.9;font-size:.9rem">CPF final ${esc(S.cpfFim)} · ${S.ativo ? '✅ ativo até ' + brd(S.validoAte) : '❌ vencido em ' + brd(S.validoAte)}</div>
      ${S.ativo ? `<div class="qr" id="qr">⏳</div><div class="cod" id="cod">······</div><div style="font-size:.85rem;opacity:.9" id="resta">Mostre na portaria do parceiro · o código muda a cada 30 s</div>` : '<p>Renove pra usar os benefícios.</p>'}</div>
    <div class="cb-box"><h2>🔁 Renovar</h2>${S.cartao ? '<p>💳 Sua assinatura é no cartão: renova sozinha todo mês.</p>' : `<button class="cb-btn" data-ren="clube-mensal">Renovar 1 mês · R$ 14,90 no Pix</button><button class="cb-btn sec" data-ren="clube-trimestral">Renovar 3 meses · R$ 39,90 no Pix</button>`}${erroH()}</div>
    <div class="cb-box"><h2>🎁 Seus benefícios · toque na categoria</h2><div id="cb-parc">${st.parceiros ? gradeCats() : '<p style="color:#666">⏳ Carregando…</p>'}</div></div>
    <div class="cb-box"><h2>📍 Onde você usou</h2>${U.length ? U.map((u) => `<div class="cb-lin"><span>${esc(u.parceiro)}</span><span>${brd(u.d)} ${esc(u.h)}${u.acomp ? ' · +' + u.acomp : ''}</span></div>`).join('') : '<p style="color:#666">Ainda não usou. Mostre a carteirinha num parceiro!</p>'}
      <button class="cb-btn sec" id="sair">Sair</button></div>`;
  st.msg = '';
  e.querySelectorAll('[data-ren]').forEach((b) => { b.onclick = () => { st.plano = b.dataset.ren; comecarPagamento(null, tok); }; });
  e.querySelector('#sair').onclick = () => { ls.set(LS_S, ''); st.eu = null; ir('inicio'); };
  carregarParc(); ligarCats(e);
  if (S.ativo) { atualizarCodigo(tok); clearInterval(st.codTimer); st.codTimer = setInterval(() => atualizarCodigo(tok), 1000); }
}
let ultCod = 0;
async function carregarScript(src, global) { if (window[global]) return; await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => erro(new Error('falhou')); document.head.appendChild(s); }); }
async function atualizarCodigo(tok) {
  const r = document.getElementById('resta'); if (!r) return clearInterval(st.codTimer);
  if (st.cod && Date.now() < st.cod.vence) { r.textContent = 'Muda em ' + Math.ceil((st.cod.vence - Date.now()) / 1000) + ' s · mostre na portaria do parceiro'; return; }
  if (Date.now() - ultCod < 3000) return; ultCod = Date.now();
  try { const j = await api('codigo', { token: tok }); st.cod = { num: j.num, codigo: j.codigo, vence: Date.now() + j.resta * 1000 };
    const c = document.getElementById('cod'); if (c) c.textContent = j.codigo.slice(0, 3) + ' ' + j.codigo.slice(3);
    await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', 'qrcode');
    const q = window.qrcode(0, 'M'); q.addData('https://www.tralienigena.com.br/clube?v=' + j.num + '.' + j.codigo); // 📷 a câmera comum do celular abre o site direto na conferência q.make();
    const box = document.getElementById('qr'); if (box) box.innerHTML = q.createImgTag(6, 8);
  } catch (er) { const c = document.getElementById('cod'); if (c) c.textContent = '—'; }
}

// ── parceiro ──
function parcEntrar(e) {
  e.innerHTML = `<div class="cb-box"><h2>🤝 Entrar · parceiro</h2>${st.pendV ? '<div class="cb-ok">📷 QR Code lido! Entre com o usuário e a senha de parceiro pra confirmar o desconto (só na primeira vez neste celular).</div>' : ''}<label>Usuário</label><input id="us" autocapitalize="off"><label>Senha</label><input id="sn" type="password">
    <button class="cb-btn" id="ok">Entrar</button><button class="cb-btn sec" id="v">⬅ Voltar</button>${erroH()}
    <p style="font-size:.82rem;color:#666;margin-top:10px">Quer ser parceiro do Clube TRA? <a href="https://wa.me/${WHATS_TRA}?text=${encodeURIComponent('Olá! Quero ser parceiro do Clube TRA.')}" target="_blank" rel="noopener">Fale com a TRA</a>.</p></div>`;
  e.querySelector('#v').onclick = () => ir('inicio');
  e.querySelector('#ok').onclick = async (ev) => { ev.target.disabled = true; try { const j = await api('parc_login', { usuario: e.querySelector('#us').value, senha: e.querySelector('#sn').value }); ls.set(LS_P, j.token); st.parc = j.parceiro; ir('parceiro'); if (st.pendV) { const P = st.pendV; st.pendV = null; validar(j.token, P.num, P.cod, 'validar'); } } catch (er) { st.erro = er.message; pintar(); } };
}
function parceiro(e) {
  const tok = ls.get(LS_P); if (!tok) return ir('parcEntrar');
  const V = st.val;
  e.innerHTML = `<div class="cb-box"><h2>🤝 Conferir sócio</h2>
    <button class="cb-btn" id="ler">📷 Ler o QR Code da carteirinha</button><video class="cb-video" id="vid" playsinline muted style="display:${st.cam ? 'block' : 'none'}"></video>
    <div style="display:flex;gap:8px"><div style="flex:1"><label>Nº do sócio</label><input id="num" type="tel"></div><div style="flex:1"><label>Código (6 números)</label><input id="cod" type="tel" maxlength="7"></div></div>
    <button class="cb-btn sec" id="conf">🔎 Conferir</button>${erroH()}
    ${V ? `<div class="${V.socio.ativo && !V.usouHoje ? 'cb-ok' : 'cb-erro'}" style="margin-top:12px">${V.socio.ativo ? (V.usouHoje ? '⚠️ Já usou o benefício aqui hoje' : '✅ SÓCIO ATIVO') : '❌ ASSINATURA VENCIDA'}<br><span style="font-size:1.15rem">${esc(V.socio.nome)}</span><br>
      <small>Sócio nº ${esc(V.socio.num)} · CPF final ${esc(V.socio.cpfFim)} · válido até ${brd(V.socio.validoAte)} · confira o documento com foto</small><br><small>🎁 ${esc(V.beneficio)}</small></div>
      ${V.registrado ? `<div class="cb-ok">✔️ Uso registrado${V.acomp ? ' com ' + V.acomp + ' acompanhante(s)' : ''}.</div>` : V.socio.ativo && !V.usouHoje ? `${V.limite ? `<label>Quantos acompanhantes? (máx. ${V.limite})</label><input id="ac" type="number" min="0" max="${V.limite}" value="0">` : ''}<button class="cb-btn" id="usar">✔️ Desconto dado · registrar</button>` : ''}` : ''}</div>
    <div class="cb-box"><h2>📊 Relatório</h2><div id="rel">${relH()}</div><button class="cb-btn sec" id="sair">Sair</button></div>`;
  const N = e.querySelector('#num'), C = e.querySelector('#cod'); if (V && V._num) { N.value = V._num; C.value = V._cod; }
  e.querySelector('#ler').onclick = () => lerQr(tok);
  e.querySelector('#conf').onclick = () => validar(tok, N.value, C.value, 'validar');
  const u = e.querySelector('#usar'); if (u) u.onclick = () => validar(tok, V._num, V._cod, 'usar', (e.querySelector('#ac') || {}).value || 0);
  e.querySelector('#sair').onclick = () => { ls.set(LS_P, ''); st.val = null; st.rel = null; ir('inicio'); };
  if (!st.rel) api('parc_rel', { token: tok }).then((j) => { st.rel = j; const r = document.getElementById('rel'); if (r) r.innerHTML = relH(); }).catch((er) => { if (/entre|sess/i.test(er.message)) { ls.set(LS_P, ''); ir('parcEntrar'); } });
}
function relH() {
  const R = st.rel; if (!R) return '<p style="color:#666">⏳ Carregando…</p>';
  const mx = Math.max(1, ...R.dias.map((d) => d.pessoas));
  return `<div class="cb-lin"><span>Últimos 30 dias</span><b>${R.total.usos30} visita(s) · ${R.total.pessoas30} pessoa(s)</b></div><div class="cb-lin"><span>Desde o começo</span><b>${R.total.usos} visita(s) · ${R.total.pessoas} pessoa(s)</b></div>
    <div class="cb-barras">${R.dias.map((d) => `<i title="${brd(d.d)}: ${d.pessoas} pessoa(s)" style="height:${Math.round(d.pessoas / mx * 100)}%"></i>`).join('')}</div><div style="font-size:.75rem;color:#666;text-align:center">pessoas por dia · últimos 30 dias</div>
    ${(R.ultimos || []).map((u) => `<div class="cb-lin"><span>${esc(u.nome)} (nº ${esc(u.num)})</span><span>${brd(u.d)} ${esc(u.h)}${u.acomp ? ' · +' + u.acomp : ''}</span></div>`).join('')}`;
}
async function validar(tok, num, cod, acao, acomp) {
  st.erro = ''; try { const j = await api(acao, { token: tok, num: String(num || '').replace(/\D/g, ''), codigo: String(cod || '').replace(/\D/g, ''), acomp: acomp || 0 });
    st.val = Object.assign(j, { _num: num, _cod: cod }); if (acao === 'usar') st.rel = null; }
  catch (er) { st.erro = er.message; if (acao === 'validar') st.val = null; }
  pararCamera(); pintar();
}
async function lerQr(tok) {
  try { await carregarScript('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js', 'jsQR');
    const v = document.getElementById('vid'), s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); st.cam = s; v.srcObject = s; v.style.display = 'block'; await v.play();
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const passo = () => { if (!st.cam) return; if (v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), r = window.jsQR(d.data, d.width, d.height);
      const m = r && (String(r.data).match(/[?&]v=(\d+)\.(\d{6})/) || String(r.data).match(/^TRA-CLUBE\|(\d+)\|(\d{6})$/)); if (m) { validar(tok, m[1], m[2], 'validar'); return; } } requestAnimationFrame(passo); };
    passo();
  } catch (er) { st.erro = 'Não consegui abrir a câmera. Digite o número e o código que aparecem na carteirinha.'; pararCamera(); pintar(); }
}
function pararCamera() { if (st.cam) { try { st.cam.getTracks().forEach((t) => t.stop()); } catch (e) {} } st.cam = null; }
