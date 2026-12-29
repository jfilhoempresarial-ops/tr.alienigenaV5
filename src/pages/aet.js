// 🚛 PEÇA SUA AET (Detran-CE) — R$ 49,90 do serviço no Pix (a taxa do Detran o motorista resolve no portal)
// 1) foto do documento do proprietário (a IA lê) · 2) carga e nota fiscal · 3) trecho de ida e volta no mapa (confere e corrige)
// 4) contato e acesso ao portal de AET · 5) confere tudo · 6) paga no Pix → o pedido chega pronto no painel da TRA.
// 🔐 A senha do portal de AET não fica guardada no site nem no celular: vai direto pra TRA e é apagada quando a AET fica pronta (ou em 48 h).
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
const MAX_ARQ = 4;
const WHATS_TRA = '5588981363953', EMAIL_TRA = 'contato@tralienigena.com.br', PRECO = 'R$ 49,90', PRODUTO = 'aet';
const HORA_INI = 8, HORA_FIM = 17; // atendimento: 8h às 17h, segunda a sábado · depois das 17h fica pronta até as 10h do próximo dia útil
const st = { passo: 1, arqs: [], dados: null, carga: '', nf: null, obs: '', de: '', para: '', via: '', mesmoCaminho: true, viaVolta: '', ajuste: '', plano: null, duvidas: [], opcoes: null, escolha: 0,
  nome: '', tel: '', email: '', temCadastro: null, login: '', senha: '', pix: null, timer: null, enviado: null, ocupado: '', erro: '' };
// 💾 28/12: o pedido fica salvo no celular enquanto o cliente preenche (caiu a internet? volta de onde parou) · a senha nunca é salva
const SALVA = 'tra_aet_rascunho_v1', SALVA_KEYS = ['passo', 'dados', 'carga', 'nf', 'obs', 'de', 'para', 'via', 'mesmoCaminho', 'viaVolta', 'ajuste', 'plano', 'opcoes', 'escolha', 'nome', 'tel', 'email', 'temCadastro', 'login', 'pix'];
let restaurado = null, jaCarregou = false;
function salvar() { if (st.enviado) return; try { const o = { em: Date.now() }; SALVA_KEYS.forEach((k) => { o[k] = st[k]; }); localStorage.setItem(SALVA, JSON.stringify(o)); } catch (e) { try { const o = { em: Date.now() }; SALVA_KEYS.filter((k) => k !== 'opcoes').forEach((k) => { o[k] = st[k]; }); if (o.passo > 3) o.passo = 3; localStorage.setItem(SALVA, JSON.stringify(o)); } catch (e2) { /* sem espaço */ } } }
function apagarSalvo() { try { localStorage.removeItem(SALVA); } catch (e) { /* ok */ } }
function carregarSalvo() {
  if (jaCarregou) return; jaCarregou = true;
  try { const o = JSON.parse(localStorage.getItem(SALVA) || 'null'); if (!o || Date.now() - (o.em || 0) > 3 * 864e5) return apagarSalvo();
    SALVA_KEYS.forEach((k) => { if (o[k] !== undefined) st[k] = o[k]; }); if (st.passo === 6 && !st.pix) st.passo = 5; restaurado = o.em; } catch (e) { /* ok */ }
}
const IDS_SALVA = { 'ae-carga': 'carga', 'ae-obs': 'obs', 'ae-de': 'de', 'ae-para': 'para', 'ae-via': 'via', 'ae-viav': 'viaVolta', 'ae-ajuste': 'ajuste', 'ae-nome': 'nome', 'ae-tel': 'tel', 'ae-email': 'email', 'ae-login': 'login' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const so = (s) => String(s || '').replace(/\D/g, '');

const CSS = `
.ae-pag{max-width:760px;margin:0 auto;padding:18px 14px 60px}
.ae-topo{background:linear-gradient(135deg,var(--cor-primaria-escura,#0f2d1a),var(--cor-primaria,#1c6e3a));color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:14px}
.ae-topo h1{margin:0 0 6px;font-size:1.55rem;line-height:1.15}.ae-topo p{margin:0;opacity:.92}
.ae-preco{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.ae-passos{display:flex;gap:4px;margin:0 0 14px}.ae-passos span{flex:1;height:6px;border-radius:9px;background:#dfe6df}.ae-passos span.on{background:var(--cor-primaria,#1c6e3a)}
.ae-volta{background:#fff8e1;border:1px solid #f5d27a;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:.9rem}.ae-volta button{margin-left:6px;border:0;background:none;color:#b45309;font-weight:700;text-decoration:underline;cursor:pointer;font:inherit}
.ae-ces{margin:10px 0;padding:10px 12px;background:#ecfdf3;border:1px solid #b7e4c7;border-radius:12px}.ae-ces h3{margin:0 0 6px;font-size:.98rem;color:#14532d}.ae-ces li{margin:4px 0;font-size:.92rem}.ae-ces b{color:#14532d}
.ae-entendi{border:2px solid #f3d58b;background:#fffbeb}.ae-rot{font-size:.95rem;line-height:1.5;margin:2px 0 4px}
.ae-duv{margin:10px 0;padding:10px 12px;background:#eef6ff;border:1px solid #bcd7f5;border-radius:12px}.ae-duv .ae-btn{margin:8px 0 4px}.ae-duv-p{font-weight:700;font-size:.9rem;margin-top:6px}.ae-duv-r{font-size:.92rem;margin:2px 0 6px;white-space:pre-wrap}
.ae-ajuste{margin:10px 0;padding:10px 12px;background:#fff8e6;border:1px solid #f3d58b;border-radius:12px}.ae-ajuste .ae-btn{margin:8px 0 4px}
.ae-lmap{height:380px;border-radius:12px;margin:8px 0 4px;z-index:0}.ae-lmap.cheia{position:fixed;inset:0;height:auto;border-radius:0;z-index:9998;margin:0}
.ae-leg{display:flex;gap:14px;align-items:center;font-size:.85rem;margin-bottom:6px}.ae-leg i{display:inline-block;width:22px;height:6px;border-radius:3px;margin-right:5px;vertical-align:middle}
.ae-cheia{margin-left:auto;border:1px solid #c9d3c9;background:#fff;border-radius:999px;padding:5px 10px;font:inherit;font-size:.8rem;cursor:pointer}.ae-cheia.fixo{position:fixed;top:12px;right:12px;z-index:9999;font-size:.95rem;font-weight:700}
.ae-tip{background:rgba(255,255,255,.92);border:0;box-shadow:0 1px 3px rgba(0,0,0,.3);font-weight:700;font-size:11px;padding:2px 6px;color:#14532d}
.ae-mapa-img{width:100%;height:auto;border-radius:12px;display:block;cursor:zoom-in}.ae-zoom{position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:9999;display:flex;align-items:center;justify-content:center;padding:8px}.ae-zoom img{max-width:100%;max-height:100%;border-radius:8px}
.ae-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.ae-box h2{font-size:1.1rem;margin:0 0 10px}
.ae-box label{display:block;font-size:.85rem;font-weight:600;margin:10px 0 4px}
.ae-box input[type=text],.ae-box input[type=tel],.ae-box input[type=email],.ae-box input[type=password],.ae-box textarea{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:10px;font:inherit;font-size:1rem}
.ae-dois{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}
.ae-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:var(--cor-primaria,#1c6e3a);color:#fff;margin-top:12px;text-align:center;text-decoration:none;box-sizing:border-box}
.ae-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}.ae-btn:disabled{opacity:.6}
.ae-arqs{display:flex;gap:8px;flex-wrap:wrap}.ae-arqs label{flex:1;min-width:140px;margin:0;text-align:center;background:#e9efe9;border-radius:12px;padding:12px;font-weight:700;cursor:pointer}.ae-arqs input{display:none}
.ae-ok{font-size:.88rem;color:#1c6e3a;font-weight:700;margin-top:6px}
.ae-erro{background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px}
.ae-dica{background:#f1f6f1;border-radius:10px;padding:10px;margin-top:10px;font-size:.88rem}
.ae-sn{display:flex;gap:8px}.ae-sn button{flex:1;border:2px solid #c9d3c9;background:#f7f9f7;color:#1d2a22;-webkit-text-fill-color:#1d2a22;opacity:1;border-radius:12px;padding:12px;font:inherit;font-weight:700;cursor:pointer}.ae-sn button svg{color:inherit}
.ae-sn button.on{border-color:var(--cor-primaria,#1c6e3a);background:#e6f6ea;color:#14532d;-webkit-text-fill-color:#14532d}
.ae-op{border:2px solid #dfe6df;border-radius:12px;padding:10px;margin-top:10px;cursor:pointer}.ae-op.on{border-color:var(--cor-primaria,#1c6e3a);background:#f3faf4}
.ae-op img{width:100%;max-width:520px;display:block;margin:8px auto 0;border-radius:10px}
.ae-lin{font-size:.85rem;color:#333;margin-top:6px}.ae-br{color:#b3261e;font-weight:700;font-size:.88rem;margin-top:6px}
.ae-res div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px dashed #e1e6e1;padding:6px 2px;font-size:.95rem}.ae-res b{text-align:right}
.ae-pix{text-align:center}.ae-pix img{width:230px;height:230px}.ae-pix textarea{font-size:.75rem;min-height:70px}
@media (max-width:520px){.ae-dois{grid-template-columns:1fr}}
`;

export function renderAet(app) {
  clearInterval(st.timer); carregarSalvo();
  app.innerHTML = `<style>${CSS}</style><div class="ae-pag">
    <div class="ae-topo"><h1>🚛 Peça sua AET · Detran-CE</h1>
      <p>Manda a foto do documento, diz a carga e o trecho, confere no mapa e pronto: a TRA faz a sua AET no portal do Detran pra você.</p>
      <span class="ae-preco">${PRECO} o serviço · pronta em até 3 horas*</span></div>
    <div class="ae-passos">${[1, 2, 3, 4, 5, 6].map((n) => `<span data-p="${n}"></span>`).join('')}</div>
    ${restaurado && !st.enviado ? `<div class="ae-volta" id="ae-volta">💾 Continuamos de onde você parou. <button type="button" id="ae-zerar">Começar do zero</button></div>` : ''}
    <div id="ae-corpo"></div>
    <p style="font-size:.78rem;color:#666">* Pedido pago das ${HORA_INI}h às ${HORA_FIM}h (segunda a sábado): pronta em até 3 horas. Depois das ${HORA_FIM}h, fica pronta até as 10h do próximo dia útil. O prazo também depende do sistema do Detran. A taxa do Detran, quando houver, é paga no próprio portal.</p>
  </div>`;
  pintar();
  app.addEventListener('input', (e) => { const t = e.target; if (!t) return; const k = IDS_SALVA[t.id];
    if (k) st[k] = t.value; else if (t.dataset && t.dataset.d && st.dados) st.dados[t.dataset.d] = t.value; else return; salvar(); });
  const z = app.querySelector('#ae-zerar'); if (z) z.onclick = () => { if (!confirm('Apagar o que você já preencheu e começar do zero?')) return; apagarSalvo(); location.reload(); };
}

const corpo = () => document.getElementById('ae-corpo');
function marcarPassos() { document.querySelectorAll('.ae-passos span').forEach((s) => s.classList.toggle('on', Number(s.dataset.p) <= st.passo)); }
function erroHtml() { return st.erro ? `<div class="ae-erro">⚠️ ${esc(st.erro)}</div>` : ''; }
function ir(p) { st.passo = p; st.erro = ''; pintar(); window.scrollTo(0, 0); }

function pintar() {
  marcarPassos(); salvar();
  const el = corpo(); if (!el) return;
  ({ 1: passoDoc, 2: passoCarga, 3: passoTrecho, 4: passoContato, 5: passoConferir, 6: passoPagar }[st.passo] || passoDoc)(el);
}

// ── 1) documento do proprietário ──
const CAMPOS_V = [['placa', 'Placa do caminhão / cavalo'], ['carreta', 'Placa da carreta (se tiver)'], ['veiculo', 'Marca / modelo'], ['ano', 'Ano'], ['eixos', 'Eixos do caminhão'],
  ['eixosCarreta', 'Eixos da carreta'], ['pbtc', 'PBTC (toneladas)'], ['proprietario', 'Proprietário'], ['proprietarioDoc', 'CPF ou CNPJ do proprietário']];
function passoDoc(el) {
  const d = st.dados;
  el.innerHTML = `<div class="ae-box"><h2>1. Documento do veículo (do proprietário)</h2>
    <p style="margin:0 0 8px">Mande <b>um ou mais documentos</b> (até ${MAX_ARQ}), em foto ou PDF:</p>
    <ul style="margin:0 0 8px;padding-left:20px;font-size:.92rem"><li>📄 documento do <b>caminhão</b> (CRLV)</li><li>📄 documento da <b>carreta</b> (CRLV), se tiver</li><li>📋 a <b>AET antiga</b>, se já tiver uma</li></ul>
    <p style="margin:0 0 8px;font-size:.85rem;color:#555">Pode mandar só um, dois ou todos: quanto mais documento, mais certinho a gente preenche.</p>
    ${st.arqs.length < MAX_ARQ ? `<div class="ae-arqs"><label>📷 Tirar foto<input type="file" class="ae-arq" accept="image/*" capture="environment"></label><label>📁 Escolher fotos ou PDF<input type="file" class="ae-arq" accept="image/*,application/pdf" multiple></label></div>` : `<div class="ae-lin">✅ Já são ${MAX_ARQ} documentos (o máximo). Pra trocar, toque em "tirar".</div>`}
    ${st.arqs.length ? `<div class="ae-ok">${st.arqs.map((a, i) => `✅ ${esc(a.nome)} <a href="#" data-tira="${i}" style="color:#b3261e">tirar</a>`).join('<br>')}</div>` : ''}
    <button class="ae-btn" id="ae-ler" ${st.arqs.length ? '' : 'disabled'}>${st.ocupado === 'ler' ? (st.arqs.length > 1 ? '⏳ Lendo os documentos… (uns 30 segundos)' : '⏳ Lendo o documento… (uns 20 segundos)') : (st.arqs.length > 1 ? '🔎 Ler os ' + st.arqs.length + ' documentos' : '🔎 Ler o documento')}</button>
    ${erroHtml()}</div>
    ${d ? `<div class="ae-box"><h2>Confira os dados do veículo</h2><p style="margin:0 0 6px;font-size:.88rem">A leitura é automática: corrija o que estiver errado.</p><div class="ae-dois">
      ${CAMPOS_V.map(([k, t]) => `<div><label>${t}</label><input type="text" data-d="${k}" value="${esc(d[k] || '')}"></div>`).join('')}</div>
      <button class="ae-btn" id="ae-p1">Continuar ➜</button></div>` : ''}`;
  el.querySelectorAll('.ae-arq').forEach((i) => { i.onchange = async () => { const fs = Array.from(i.files || []); if (!fs.length) return; st.erro = '';
    for (const f of fs) { if (st.arqs.length >= MAX_ARQ) { st.erro = 'No máximo ' + MAX_ARQ + ' documentos.'; break; }
      try { const a = await arquivo(f); const tot = st.arqs.reduce((n, x) => n + x.base64.length, 0) + a.base64.length;
        if (tot > 4.2e6) { st.erro = 'Os arquivos ficaram grandes demais juntos. Mande FOTO no lugar do PDF.'; break; } st.arqs.push(a); } catch (e) { st.erro = e.message; } }
    pintar(); }; }); // 28/12: até 4 documentos (CRLV do caminhão, da carreta, AET antiga…)
  el.querySelectorAll('[data-tira]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); st.arqs.splice(Number(a.dataset.tira), 1); pintar(); }; });
  const bl = el.querySelector('#ae-ler'); if (bl) bl.onclick = ler;
  el.querySelectorAll('[data-d]').forEach((i) => { i.oninput = () => { st.dados[i.dataset.d] = i.value; }; });
  const p1 = el.querySelector('#ae-p1'); if (p1) p1.onclick = () => { if (!String(st.dados.placa || '').trim()) { st.erro = 'Falta a placa.'; return pintar(); } if (!st.nome) st.nome = st.dados.proprietario || ''; ir(2); };
}
async function ler() {
  st.ocupado = 'ler'; st.erro = ''; pintar();
  try {
    const r = await fetch('/api/aet-servico?acao=ler', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ arquivos: st.arqs.map((a) => ({ nome: a.nome, tipo: a.tipo, base64: a.base64 })) }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.erro || 'Não consegui ler.');
    st.dados = j.dados || {};
    if (!st.dados.placa) st.erro = 'Não achei a placa no documento. Confira a foto ou escreva os dados abaixo.';
  } catch (e) { st.erro = e.message; st.dados = st.dados || {}; }
  st.ocupado = ''; pintar();
}
function arquivo(f) {
  return new Promise((ok, erro) => {
    const rd = new FileReader();
    rd.onerror = () => erro(new Error('Não consegui abrir o arquivo.'));
    if (f.type === 'application/pdf') {
      if (f.size > 3.2e6) return erro(new Error('PDF grande demais (máximo 3 MB). Mande uma foto.'));
      rd.onload = () => ok({ nome: f.name, tipo: f.type, base64: String(rd.result).split(',')[1] }); return rd.readAsDataURL(f);
    }
    rd.onload = () => { const img = new Image(); img.onload = () => { const m = 1700, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ok({ nome: f.name || 'foto.jpg', tipo: 'image/jpeg', base64: c.toDataURL('image/jpeg', 0.82).split(',')[1] }); }; img.onerror = () => erro(new Error('Esse arquivo não é uma imagem.')); img.src = rd.result; };
    rd.readAsDataURL(f);
  });
}

// ── 2) carga e nota fiscal ──
function passoCarga(el) {
  el.innerHTML = `<div class="ae-box"><h2>2. Carga</h2>
    <label>Qual carga vai levar?</label><input type="text" id="ae-carga" placeholder="Ex.: cimento, grãos, gado, sem carga" value="${esc(st.carga)}">
    <label>Tem nota fiscal da carga?</label><div class="ae-sn"><button data-nf="1" class="${st.nf === true ? 'on' : ''}">✅ Sim</button><button data-nf="0" class="${st.nf === false ? 'on' : ''}">🧾 Isento</button></div>
    <label>Alguma observação? (opcional)</label><textarea id="ae-obs" rows="2" placeholder="Ex.: preciso pra amanhã cedo">${esc(st.obs)}</textarea>
    ${erroHtml()}<button class="ae-btn" id="ae-p2">Continuar ➜</button><button class="ae-btn sec" id="ae-v">⬅ Voltar</button></div>`;
  el.querySelectorAll('[data-nf]').forEach((b) => { b.onclick = () => { st.nf = b.dataset.nf === '1'; st.carga = el.querySelector('#ae-carga').value; st.obs = el.querySelector('#ae-obs').value; pintar(); }; });
  el.querySelector('#ae-v').onclick = () => ir(1);
  el.querySelector('#ae-p2').onclick = () => { st.carga = el.querySelector('#ae-carga').value.trim(); st.obs = el.querySelector('#ae-obs').value.trim();
    if (!st.carga) { st.erro = 'Diga qual a carga.'; return pintar(); } if (st.nf == null) { st.erro = 'Responda se tem nota fiscal.'; return pintar(); } ir(3); };
}

// ── 3) trecho e mapa ──
// 🛣️ 28/12: as rodovias estaduais (CE) do caminho, com as cidades de cada uma, na ordem
function cesHtml(o) {
  const L = o.linhas || []; if (!L.length) return '';
  const blocos = (t) => { const G = []; L.filter((l) => (l.t || 0) === t).forEach((l) => { let u = G[G.length - 1];
    if (!u || u.rod !== l.rod) { u = { rod: l.rod, cid: [] }; G.push(u); } // 28/12: só as cidades que ficam NA própria CE
    if (u.cid[u.cid.length - 1] !== l.mun) u.cid.push(l.mun); });
    const H = []; G.filter((g, k) => g.cid.length > 1 || k === 0 || k === G.length - 1 || !(G[k - 1] && G[k + 1] && G[k - 1].rod === G[k + 1].rod)).forEach((g) => { const u = H[H.length - 1]; if (u && u.rod === g.rod) g.cid.forEach((c) => { if (u.cid[u.cid.length - 1] !== c) u.cid.push(c); }); else H.push(g); }); return H; }; // 28/12: some o pedacinho de 1 cidade só
  const li = (G) => G.map((g) => `<li><b>${esc(g.rod)}</b>: ${g.cid.map(esc).join(' → ')}</li>`).join('');
  const ida = blocos(0), volta = blocos(1);
  return `<div class="ae-ces"><h3>🛣️ Rodovias estaduais (CE) do caminho</h3>
    <div style="font-size:.85rem;font-weight:700">➡️ Ida: ${esc(st.de)} → ${esc(st.para)}</div><ul style="margin:0 0 6px;padding-left:18px">${li(ida)}</ul>
    ${volta.length ? `<div style="font-size:.85rem;font-weight:700">⬅️ Volta: ${esc(st.para)} → ${esc(st.de)}</div><ul style="margin:0;padding-left:18px">${li(volta)}</ul>` : ''}
    <div style="font-size:.78rem;color:#555;margin-top:6px">É essa lista completa (ida e volta) que vai pro pedido da AET no Detran.</div></div>`;
}
document.addEventListener('click', (e) => { const im = e.target.closest && e.target.closest('img[data-zoom]'); if (im) { e.stopPropagation(); const z = document.createElement('div'); z.className = 'ae-zoom'; z.innerHTML = `<img src="${im.src}" alt="Mapa">`; z.onclick = () => z.remove(); document.body.appendChild(z); } }, true);
// 🗺️ 28/12 (Júlio): mapa só do trajeto, igual ao Google Maps: verde = ida, azul = volta, só as cidades principais
function decodPl(str) { const pts = []; let i = 0, lat = 0, lng = 0;
  while (i < str.length) { for (const k of [0, 1]) { let b, sh = 0, r = 0; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); const d = (r & 1) ? ~(r >> 1) : (r >> 1); if (k === 0) lat += d; else lng += d; } pts.push([lat / 1e5, lng / 1e5]); }
  return pts; }
const MAPAS = [];
function desenharMapas(el) {
  MAPAS.splice(0).forEach((m) => { try { m.remove(); } catch (e) { /* ok */ } });
  el.querySelectorAll('[data-lmap]').forEach((box) => { const o = (st.opcoes || [])[Number(box.dataset.lmap)]; if (!o) return;
    ['click', 'touchstart', 'mousedown'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
    const m = L.map(box, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, tap: true }); MAPAS.push(m);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 18 }).addTo(m);
    const linhas = []; (o.pls || []).forEach((pl, i) => { if (!pl) return; const p = decodPl(pl);
      linhas.push(L.polyline(p, i ? { color: '#1565c0', weight: 4, opacity: 0.95, dashArray: '8 8' } : { color: '#17803a', weight: 8, opacity: 0.85 }).addTo(m)); });
    (o.pontos || []).forEach((c, k, A) => { const ponta = k === 0 || k === A.length - 1;
      L.circleMarker([c.lat, c.lng], { radius: ponta ? 8 : 6, color: '#fff', weight: 2, fillColor: ponta ? '#111' : (c.t ? '#1565c0' : '#17803a'), fillOpacity: 1 }).addTo(m)
        .bindTooltip(c.mun, { permanent: true, direction: k % 2 ? 'bottom' : 'top', className: 'ae-tip', offset: [0, k % 2 ? 6 : -6] }); });
    const g = L.featureGroup(linhas); if (linhas.length) m.fitBounds(g.getBounds(), { padding: [24, 24] });
    setTimeout(() => { m.invalidateSize(); if (linhas.length) m.fitBounds(g.getBounds(), { padding: [24, 24] }); }, 120);
  });
  el.querySelectorAll('[data-cheia]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const box = el.querySelector('[data-lmap="' + b.dataset.cheia + '"]'); if (!box) return;
    const on = box.classList.toggle('cheia'); b.textContent = on ? '✕ Fechar' : '⛶ Tela cheia'; if (on) b.classList.add('fixo'); else b.classList.remove('fixo');
    const m = MAPAS[Number(b.dataset.cheia)]; setTimeout(() => { if (m) { m.invalidateSize(); const ls = []; m.eachLayer((l) => { if (l instanceof L.Polyline) ls.push(l); }); if (ls.length) m.fitBounds(L.featureGroup(ls).getBounds(), { padding: [24, 24] }); } }, 150); }; });
}
function trechos() { return [{ de: st.de, para: st.para, via: st.via }, { de: st.para, para: st.de, via: st.mesmoCaminho ? st.via : st.viaVolta, inv: !!st.mesmoCaminho }]; } // 28/12: texto livre; a volta pelo mesmo caminho é invertida no painel
function passoTrecho(el) {
  const O = st.opcoes;
  el.innerHTML = `<div class="ae-box"><h2>3. Trecho (ida e volta)</h2>
    <div class="ae-dois"><div><label>Saída (cidade)</label><input type="text" id="ae-de" placeholder="Ex.: Sobral" value="${esc(st.de)}"></div><div><label>Chegada (cidade)</label><input type="text" id="ae-para" placeholder="Ex.: Crateús" value="${esc(st.para)}"></div></div>
    <label>Informações adicionais sobre o trecho (opcional)</label><div style="font-size:.8rem;color:#555;margin:-2px 0 4px">Escreva do seu jeito: cidades por onde passa, rodovia (CE) que quer pegar, onde entra e sai dela, cidade pra incluir ou tirar, como é a volta. Se deixar em branco, a gente monta o melhor caminho.</div><textarea id="ae-via" rows="3" placeholder="Ex.: Sobral, Miraíma, Itapipoca, depois pela CE-085 até Fortaleza e daí pra Pacajus. Na volta, Pacajus, Cascavel pela CE-040. Tirar Santana do Acaraú.">${esc(st.via)}</textarea>
    <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="ae-mesmo" ${st.mesmoCaminho ? 'checked' : ''}> A volta é pelo mesmo caminho</label>
    ${st.mesmoCaminho ? '' : `<label>Informações da volta (opcional)</label><textarea id="ae-viav" rows="2" placeholder="Escreva do seu jeito. Ex.: volto por Canindé">${esc(st.viaVolta)}</textarea>`}
    <button class="ae-btn" id="ae-mapa">${st.ocupado === 'rota' ? '⏳ Montando a rota… (uns 20 segundos)' : st.ocupado === 'entender' ? '⏳ Lendo o seu trecho…' : '🗺️ Ver no mapa'}</button>${erroHtml()}</div>
    ${st.plano && st.plano.pendente ? `<div class="ae-box ae-entendi"><h2>🧠 Entendi assim. Está certo?</h2>
      ${st.plano.resumo ? `<p style="margin:0 0 8px;font-size:.9rem">${esc(st.plano.resumo)}</p>` : ''}
      <div style="font-weight:700;font-size:.9rem">➡️ Ida</div><div class="ae-rot">${st.plano.ida.map(esc).join(' → ')}</div>
      <div style="font-weight:700;font-size:.9rem;margin-top:6px">⬅️ Volta</div><div class="ae-rot">${st.plano.volta.map(esc).join(' → ')}</div>
      ${(st.plano.rodovias || []).length ? `<div style="margin-top:6px;font-size:.9rem">🛣️ Rodovias que você pediu: <b>${st.plano.rodovias.map(esc).join(', ')}</b></div>` : ''}
      ${(st.plano.evitar || []).length ? `<div style="margin-top:6px;font-size:.9rem">🚫 Sem passar por: <b>${st.plano.evitar.map(esc).join(', ')}</b></div>` : ''}
      <button class="ae-btn" id="ae-plano-ok">✅ Isso mesmo · ver no mapa</button><button class="ae-btn sec" id="ae-plano-no">✏️ Não, vou corrigir o texto</button></div>` : ''}
    ${O ? `<div class="ae-box"><h2>Confira o caminho</h2><p style="margin:0;font-size:.88rem">Toque na opção que você vai fazer. Não é por aí? Mude as informações adicionais e toque em <b>Ver no mapa</b> de novo.</p>
      ${O.map((o, i) => `<div class="ae-op ${st.escolha === i ? 'on' : ''}" data-op="${i}"><b>${st.escolha === i ? '🔘' : '⚪'} ${esc(o.nome)}</b> · ${Math.round(o.km || 0)} km (ida e volta)
        ${cesHtml(o)}
        ${(o.pls || []).some(Boolean) ? `<div class="ae-lmap" data-lmap="${i}"></div><div class="ae-leg"><span><i style="background:#17803a"></i>Ida</span><span><i style="background:#1565c0"></i>Volta</span><button type="button" class="ae-cheia" data-cheia="${i}">⛶ Tela cheia</button></div>`
          : o.mapa ? `<img class="ae-mapa-img" data-zoom="1" src="${o.mapa}" alt="Mapa da rota"><div style="font-size:.78rem;color:#666;text-align:center;margin-top:4px">🔎 Toque no mapa pra ver maior</div>` : ''}
        ${(o.brs || []).length ? `<div class="ae-br" style="font-size:.85rem">⚠️ Também passa por BR (em vermelho no mapa): ${o.brs.map(esc).join(' · ')}. Esse pedaço não entra na AET do Detran-CE.</div>` : '<div class="ae-ok">✅ Só rodovias estaduais (CE)</div>'}
        ${(o.avisos || []).map((a) => `<div class="ae-lin">${esc(a)}</div>`).join('')}
        <div class="ae-lin"><b>Ida:</b> ${esc(st.de)} x ${esc(st.para)} · <b>Volta:</b> ${esc(st.para)} x ${esc(st.de)}</div></div>`).join('')}
      <div class="ae-duv"><label>💬 Converse sobre o caminho</label>
        <div style="font-size:.8rem;color:#555;margin-bottom:4px">Tire dúvida ou peça mudança (ex.: "de Itapipoca pra Fortaleza é pela CE-085?" · "faz a ida pela CE-085" · "tira Santana do Acaraú"). Quando for mudança, o mapa se ajusta sozinho.</div>
        ${(st.duvidas || []).map((d) => `<div class="ae-duv-p">🙋 ${esc(d.p)}</div><div class="ae-duv-r">${d.r ? '👽 ' + esc(d.r) : '⏳ Pensando…'}</div>`).join('')}
        <textarea id="ae-duv" rows="2" placeholder="Escreva aqui…"></textarea>
        <button class="ae-btn" id="ae-perguntar">${st.ocupado === 'duvida' ? '⏳ Respondendo…' : st.ocupado === 'rota' ? '⏳ Ajustando o mapa…' : '💬 Enviar'}</button></div>
      <button class="ae-btn" id="ae-p3">✅ O caminho está certo · Continuar ➜</button></div>` : ''}
    <div class="ae-box" style="padding:10px 16px"><button class="ae-btn sec" id="ae-v" style="margin:0">⬅ Voltar</button></div>`;
  desenharMapas(el);
  const ler3 = () => { st.de = el.querySelector('#ae-de').value.trim(); st.para = el.querySelector('#ae-para').value.trim(); st.via = el.querySelector('#ae-via').value.trim(); const vv = el.querySelector('#ae-viav'); if (vv) st.viaVolta = vv.value.trim(); };
  el.querySelector('#ae-mesmo').onchange = (e) => { ler3(); st.mesmoCaminho = e.target.checked; pintar(); };
  el.querySelector('#ae-v').onclick = () => { ler3(); ir(2); };
  const chaveTxt = () => [st.de, st.para, st.via, st.mesmoCaminho ? '1' : '0', st.viaVolta, st.ajuste].join('|');
  const montar = async () => { // monta o mapa com o roteiro CONFIRMADO (ou direto, se não escreveu nada)
    const P = st.plano && !st.plano.pendente && st.plano.chave === chaveTxt() ? st.plano : null;
    const tr = P ? [{ de: st.de, para: st.para, cidades: P.ida.slice(1, -1) }, { de: st.para, para: st.de, cidades: P.volta.slice(1, -1) }] : trechos();
    const tinha = !!st.opcoes; st.ocupado = 'rota'; st.erro = ''; if (!tinha) st.opcoes = null; pintar();
    try { const r = await fetch('/api/aet-servico?acao=rota', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trechos: tr, ajuste: P ? '' : st.ajuste, evitar: P ? (P.evitar || []).join('; ') : '' }) }), j = await r.json();
      if (!r.ok) throw new Error(j.erro || 'Não consegui montar a rota.'); st.opcoes = j.opcoes || []; st.escolha = 0; st.duvidas = []; if (!st.opcoes.length) st.erro = 'Não achei o caminho. Confira o nome das cidades.'; }
    catch (e) { st.erro = e.message; }
    st.ocupado = ''; pintar(); };
  const verMapa = async () => { if (st.ocupado) return; ler3(); st.ajuste = ''; // 28/12: os ajustes agora são pela conversa
    if (!st.de || !st.para) { st.erro = 'Escreva a cidade de saída e a de chegada.'; return pintar(); }
    if (!(st.via || st.viaVolta || st.ajuste)) { st.plano = null; return montar(); }
    if (st.plano && !st.plano.pendente && st.plano.chave === chaveTxt()) return montar(); // já confirmou esse texto
    st.ocupado = 'entender'; st.erro = ''; pintar(); // 28/12 (Júlio): antes do mapa, mostra o que entendeu e pergunta se está certo
    try { const r = await fetch('/api/aet-servico?acao=entender', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ de: st.de, para: st.para, via: st.via, viaVolta: st.viaVolta, mesmo: st.mesmoCaminho, ajuste: st.ajuste }) }), j = await r.json();
      if (!r.ok) throw new Error(j.erro || 'Não consegui entender o trecho.'); st.plano = { ida: j.ida || [], volta: j.volta || [], evitar: j.evitar || [], rodovias: j.rodovias || [], resumo: j.resumo || '', chave: chaveTxt(), pendente: true }; }
    catch (e) { st.erro = e.message; }
    st.ocupado = ''; pintar(); const bx = document.querySelector('.ae-entendi'); if (bx) bx.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const bPerg = el.querySelector('#ae-perguntar'); if (bPerg) bPerg.onclick = async () => { const tx = el.querySelector('#ae-duv'), q = tx ? tx.value.trim() : ''; if (!q || st.ocupado) return;
    const o = (st.opcoes || [])[st.escolha] || {}, d = { p: q, r: '' }; st.duvidas = (st.duvidas || []).concat([d]).slice(-8); st.ocupado = 'duvida'; pintar();
    const P = st.plano && st.plano.ida ? st.plano : { ida: [st.de, st.para], volta: [st.para, st.de], evitar: [] };
    let j = null;
    try { const r = await fetch('/api/aet-servico?acao=conversa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mensagem: q, de: st.de, para: st.para, plano: P,
        opcao: { km: o.km, brs: o.brs, linhas: o.linhas }, historico: st.duvidas.filter((x) => x.r).map((x) => ({ p: x.p, r: x.r })) }) }); j = await r.json();
      d.r = r.ok ? (j.resposta || 'Certo.') : ('⚠️ ' + (j.erro || 'Não consegui responder agora.')); if (!r.ok) j = null; }
    catch (e) { d.r = '⚠️ Sem conexão. Tente de novo.'; }
    st.ocupado = '';
    if (j && j.mudar && (j.ida || []).length > 1) { // pediu mudança: o roteiro novo já vale (sem perguntar de novo) e o mapa se refaz
      st.plano = { ida: j.ida, volta: j.volta || j.ida.slice().reverse(), evitar: j.evitar || [], rodovias: (st.plano && st.plano.rodovias) || [], resumo: '', chave: chaveTxt(), pendente: false };
      d.r += ' 🗺️ Mapa atualizado.'; await montar(); }
    else pintar();
    const bx = document.querySelector('.ae-duv'); if (bx) bx.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const pOk = el.querySelector('#ae-plano-ok'); if (pOk) pOk.onclick = () => { st.plano.pendente = false; montar(); };
  const pNo = el.querySelector('#ae-plano-no'); if (pNo) pNo.onclick = () => { st.plano = null; pintar(); const t = document.getElementById('ae-via'); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.focus(); } };
  el.querySelector('#ae-mapa').onclick = verMapa;
  const atz = el.querySelector('#ae-atualiza'); if (atz) atz.onclick = verMapa;
  el.querySelectorAll('[data-op]').forEach((d) => { d.onclick = () => { st.escolha = Number(d.dataset.op); pintar(); }; });
  const p3 = el.querySelector('#ae-p3'); if (p3) p3.onclick = () => ir(4);
}

// ── 4) contato e portal de AET ──
function passoContato(el) {
  el.innerHTML = `<div class="ae-box"><h2>4. Seus dados</h2>
    <label>Seu nome</label><input type="text" id="ae-nome" value="${esc(st.nome)}">
    <div class="ae-dois"><div><label>WhatsApp</label><input type="tel" id="ae-tel" placeholder="(88) 9 9999-9999" value="${esc(st.tel)}"></div><div><label>E-mail (recebe a AET)</label><input type="email" id="ae-email" value="${esc(st.email)}"></div></div>
    <label>Você já tem cadastro no portal de AET do Detran-CE?</label><div class="ae-sn"><button data-cad="1" class="${st.temCadastro === true ? 'on' : ''}">✅ Tenho</button><button data-cad="0" class="${st.temCadastro === false ? 'on' : ''}">❌ Não tenho</button></div>
    ${st.temCadastro === true ? `<label>Login do portal de AET (CPF ou CNPJ)</label><input type="text" inputmode="numeric" id="ae-login" placeholder="000.000.000-00" value="${esc(st.login)}">
      <label>Senha do portal de AET</label><input type="password" id="ae-senha" autocomplete="off" value="${esc(st.senha)}">
      <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" id="ae-vsenha"> mostrar a senha</label>
      <div class="ae-dica">🔐 A senha serve só pra entrarmos no portal de AET e fazer a sua autorização. Ela <b>não fica guardada no site</b> e é apagada quando a AET fica pronta. Depois, recomendamos trocar a senha.</div>` : ''}
    ${st.temCadastro === false ? `<div class="ae-dica">Sem problema: a TRA cria o seu cadastro no portal junto com você pelo WhatsApp, usando o seu e-mail. Depois de pagar, a gente te chama.</div>` : ''}
    ${erroHtml()}<button class="ae-btn" id="ae-p4">Continuar ➜</button><button class="ae-btn sec" id="ae-v">⬅ Voltar</button></div>`;
  const ler4 = () => { st.nome = el.querySelector('#ae-nome').value.trim(); st.tel = el.querySelector('#ae-tel').value.trim(); st.email = el.querySelector('#ae-email').value.trim();
    const l = el.querySelector('#ae-login'), s = el.querySelector('#ae-senha'); if (l) st.login = l.value.trim(); if (s) st.senha = s.value; };
  el.querySelectorAll('[data-cad]').forEach((b) => { b.onclick = () => { ler4(); st.temCadastro = b.dataset.cad === '1'; if (st.temCadastro && (!st.login || /@/.test(st.login))) st.login = (st.dados && st.dados.proprietarioDoc) || ''; /* 28/12: o login do portal é o CPF/CNPJ */ pintar(); }; });
  const vs = el.querySelector('#ae-vsenha'); if (vs) vs.onchange = () => { el.querySelector('#ae-senha').type = vs.checked ? 'text' : 'password'; };
  el.querySelector('#ae-v').onclick = () => { ler4(); ir(3); };
  el.querySelector('#ae-p4').onclick = () => { ler4();
    if (!st.nome) { st.erro = 'Escreva seu nome.'; return pintar(); }
    if (so(st.tel).length < 10) { st.erro = 'Escreva o WhatsApp com DDD.'; return pintar(); }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.email)) { st.erro = 'Escreva um e-mail válido (é pra onde vai a AET).'; return pintar(); }
    if (st.temCadastro == null) { st.erro = 'Responda se já tem cadastro no portal de AET.'; return pintar(); }
    if (st.temCadastro && (!st.login || !st.senha)) { st.erro = 'Escreva o CPF/CNPJ e a senha do portal de AET.'; return pintar(); }
    if (st.temCadastro && !/^\d{11}$|^\d{14}$/.test(st.login.replace(/\D/g, ''))) { st.erro = 'O login do portal de AET é o CPF (11 números) ou o CNPJ (14 números), não o e-mail.'; return pintar(); }
    ir(5); };
}

// ── 5) conferência ──
function prazo() {
  const agora = new Date(Date.now() - 3 * 3600000), h = agora.getUTCHours() + agora.getUTCMinutes() / 60, dia = agora.getUTCDay(), hh = (x) => String(Math.floor(x)).padStart(2, '0') + ':' + String(Math.round((x % 1) * 60)).padStart(2, '0');
  if (dia !== 0 && h >= HORA_INI && h < HORA_FIM) return 'até as ' + hh(h + 3) + ' de hoje';
  if (dia !== 0 && h < HORA_INI) return 'até as 11:00 de hoje';
  return 'até as 10:00 ' + (dia === 6 || (dia === 0) ? 'de segunda-feira' : 'de amanhã');
}
function passoConferir(el) {
  const d = st.dados || {}, o = (st.opcoes || [])[st.escolha] || {}, L = (t, v) => `<div><span>${t}</span><b>${esc(v || '—')}</b></div>`;
  el.innerHTML = `<div class="ae-box"><h2>5. Confira tudo antes de pagar</h2><div class="ae-res">
    ${L('Placa', d.placa)}${d.carreta ? L('Carreta', d.carreta) : ''}${L('Veículo', [d.veiculo, d.ano].filter(Boolean).join(' '))}${L('Eixos', [d.eixos, d.eixosCarreta].filter(Boolean).join(' + '))}${L('PBTC', d.pbtc ? d.pbtc + ' t' : '')}
    ${L('Proprietário', d.proprietario)}${L('CPF/CNPJ', d.proprietarioDoc)}${L('Carga', st.carga)}${L('Nota fiscal', st.nf ? 'Sim' : 'Isento')}
    ${L('Ida', st.de + ' x ' + st.para + (st.via ? ' (por ' + st.via + ')' : ''))}${L('Volta', st.para + ' x ' + st.de)}${L('Caminho', (o.nome || '') + (o.km ? ' · ' + Math.round(o.km) + ' km' : ''))}
    ${L('Nome', st.nome)}${L('WhatsApp', st.tel)}${L('E-mail', st.email)}${L('Portal de AET', st.temCadastro ? 'login (CPF/CNPJ) ' + st.login : 'criar cadastro')}</div>
    ${(o.brs || []).length ? '<div class="ae-br">⚠️ Esse caminho passa por BR. A AET do Detran-CE cobre só as estaduais.</div>' : ''}
    <div class="ae-dica">⏱️ Pagando agora, sua AET fica pronta <b>${prazo()}</b> (depende também do sistema do Detran). Você recebe no e-mail e no WhatsApp.<br>Dúvida? Fale com a TRA: <a href="https://wa.me/${WHATS_TRA}" target="_blank" rel="noopener">WhatsApp (88) 9 8136-3953</a> · ${EMAIL_TRA}</div>
    <button class="ae-btn" id="ae-pagar">💳 Está tudo certo · Pagar ${PRECO} no Pix</button><button class="ae-btn sec" id="ae-v">✏️ Corrigir alguma coisa</button>${erroHtml()}</div>`;
  el.querySelector('#ae-v').onclick = () => ir(1);
  el.querySelector('#ae-pagar').onclick = pagar;
}

// ── 6) Pix e envio ──
async function pagar() {
  const b = corpo().querySelector('#ae-pagar'); b.disabled = true; b.textContent = '⏳ Gerando o Pix…';
  try { const r = await fetch('/api/produto?acao=pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produto: PRODUTO, nome: st.nome, email: st.email }) }), j = await r.json();
    if (!r.ok || !j.id) throw new Error(j.erro || 'Não consegui gerar o Pix.'); st.pix = j; ir(6); }
  catch (e) { st.erro = e.message; pintar(); }
}
function passoPagar(el) {
  if (st.enviado) { el.innerHTML = `<div class="ae-box" style="text-align:center"><h2>✅ Pedido recebido!</h2><p>Sua AET fica pronta <b>${esc(st.enviado.prazo)}</b>. Você recebe no e-mail <b>${esc(st.email)}</b> e no WhatsApp.</p>
    ${st.temCadastro ? '<p style="font-size:.9rem">Quando ficar pronta, troque a senha do portal de AET.</p>' : '<p style="font-size:.9rem">A gente vai te chamar no WhatsApp pra criar o seu cadastro no portal.</p>'}
    <a class="ae-btn sec" href="https://wa.me/${WHATS_TRA}" target="_blank" rel="noopener">💬 Falar com a TRA</a><a class="ae-btn sec" href="/calculadora-frete">🧮 Calculadora de Frete (grátis)</a></div>`; return; }
  const p = st.pix || {};
  el.innerHTML = `<div class="ae-box ae-pix"><h2>6. Pague ${PRECO} no Pix</h2>${p.qr ? `<img src="data:image/png;base64,${p.qr}" alt="QR Code do Pix">` : ''}
    <p style="font-size:.9rem">Ou copie o código e cole no app do seu banco (Pix Copia e Cola):</p><textarea readonly id="ae-cc" style="width:100%;box-sizing:border-box">${esc(p.copiaecola)}</textarea>
    <button class="ae-btn" id="ae-copiar">📋 Copiar o código do Pix</button><p id="ae-esp" style="font-weight:700;margin-top:12px">⏳ Esperando o pagamento… (confirma sozinho)</p>
    <button class="ae-btn sec" id="ae-ja">✅ Já paguei</button>${erroHtml()}</div>`;
  el.querySelector('#ae-copiar').onclick = (e) => { try { navigator.clipboard.writeText(p.copiaecola); } catch (er) { el.querySelector('#ae-cc').select(); document.execCommand('copy'); } e.target.textContent = '✅ Copiado! Cole no app do banco'; };
  el.querySelector('#ae-ja').onclick = () => conferir(true);
  clearInterval(st.timer); let n = 0; st.timer = setInterval(() => { if (++n > 120) return clearInterval(st.timer); conferir(false); }, 5000);
}
let enviando = false;
async function conferir(avisar) {
  if (enviando || st.enviado) return;
  try {
    const r = await fetch('/api/produto?acao=liberar&produto=' + PRODUTO + '&id=' + encodeURIComponent(st.pix.id)), j = await r.json();
    if (!j.pago) { if (avisar) { const e = document.getElementById('ae-esp'); if (e) e.textContent = '⏳ Ainda não chegou. Se já pagou, espere uns segundos.'; } return; }
    clearInterval(st.timer); enviando = true;
    const e = document.getElementById('ae-esp'); if (e) e.textContent = '✅ Pagamento confirmado! Enviando o pedido…';
    const pz = prazo(), o = (st.opcoes || [])[st.escolha] || {};
    const pedido = { nome: st.nome, tel: so(st.tel), email: st.email, temCadastro: !!st.temCadastro, login: st.login, senha: st.temCadastro ? st.senha : '', carga: st.carga, notaFiscal: !!st.nf, obs: [st.obs, st.ajuste ? 'Ajuste do caminho: ' + st.ajuste : ''].filter(Boolean).join(' · '),
      dados: st.dados, trechos: trechos(), rota: { nome: o.nome, linhas: o.linhas || [], brs: o.brs || [], km: o.km || 0 }, prazo: pz };
    const r2 = await fetch('/api/aet-servico?acao=enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pix: st.pix.id, pedido }) }), j2 = await r2.json();
    enviando = false;
    if (!r2.ok) throw new Error(j2.erro || 'Não consegui enviar o pedido.');
    st.senha = ''; st.enviado = { prazo: pz }; apagarSalvo(); pintar();
  } catch (er) { enviando = false; st.erro = er.message + ' Toque em "Já paguei" pra tentar de novo ou chame a TRA no WhatsApp.'; pintar(); }
}
