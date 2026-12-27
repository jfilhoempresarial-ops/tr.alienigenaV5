// 📝 SIMULADO DE TRÂNSITO DO CAMINHONEIRO — R$ 4,99
// 5 questões grátis pra provar → paga no Pix → libera as 30 questões comentadas + PDF com o gabarito.
// O conteúdo pago vem do servidor (/api/produto) só depois do Pix aprovado. O celular guarda o pagamento: volta depois sem pagar de novo.
const PRODUTO = 'simulado-transito', PRECO = 'R$ 4,99', CHAVE_LS = 'tra_pago_' + PRODUTO;
const GRATIS = [
  { p: 'A placa octogonal (8 lados), vermelha, escrita PARE, significa:', a: ['Dê a preferência', 'Parada obrigatória', 'Proibido parar', 'Pare só se vier carro'], c: 1, e: 'É a R-1, parada obrigatória: o veículo tem que parar totalmente antes de seguir.' },
  { p: 'Com o caminhão parado na pista por pane, o triângulo deve ficar a pelo menos quantos metros atrás do veículo?', a: ['5 metros', '10 metros', '30 metros', 'Não precisa'], c: 2, e: 'A regra do Contran manda o triângulo a no mínimo 30 metros da traseira. Em curva ou à noite, mais longe ainda, pra dar tempo de quem vem atrás ver.' },
  { p: 'O "ponto cego" do caminhão é:', a: ['O farol queimado', 'A área ao redor que o motorista não enxerga pelos retrovisores', 'O buraco da pista', 'O painel apagado'], c: 1, e: 'Caminhão tem pontos cegos grandes nas laterais, na frente e atrás. Por isso: retrovisor regulado, seta com antecedência e cuidado redobrado com moto e pedestre.' },
  { p: 'Usar o cinto de segurança é obrigatório:', a: ['Só na estrada', 'Só pro motorista', 'Para o motorista e os passageiros, em todas as vias', 'Só em viagem longa'], c: 2, e: 'O art. 65 do CTB obriga o cinto para o condutor e os passageiros em todas as vias do país.' },
  { p: 'Dirigir com sono ou muito cansado:', a: ['Não tem problema se tomar café', 'Aumenta muito o risco de acidente: o certo é parar e descansar', 'Só é perigoso de dia', 'Melhora com som alto'], c: 1, e: 'O cansaço é uma das "condições adversas" do condutor. Café e som não tiram o sono: o único remédio é parar e descansar.' },
];
const st = { fase: 'gratis', q: GRATIS, i: 0, resp: [], pix: null, timer: null, conteudo: null };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lsLer = () => { try { return localStorage.getItem(CHAVE_LS) || ''; } catch (e) { return ''; } };
const lsGravar = (v) => { try { localStorage.setItem(CHAVE_LS, v); } catch (e) {} };

const CSS = `
.sm-pag{max-width:720px;margin:0 auto;padding:18px 14px 60px}
.sm-topo{background:linear-gradient(135deg,var(--cor-primaria-escura,#0f2d1a),var(--cor-primaria,#1c6e3a));color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:16px}
.sm-topo h1{margin:0 0 6px;font-size:1.55rem;line-height:1.15}.sm-topo p{margin:0;opacity:.92}
.sm-preco{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.sm-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.sm-prog{font-size:.85rem;color:#555;margin-bottom:6px;display:flex;justify-content:space-between}
.sm-barra{height:6px;background:#e9efe9;border-radius:9px;overflow:hidden;margin-bottom:12px}.sm-barra i{display:block;height:100%;background:var(--cor-primaria,#1c6e3a)}
.sm-q{font-size:1.1rem;font-weight:700;margin:0 0 12px;line-height:1.35}
.sm-op{display:block;width:100%;text-align:left;border:2px solid #dfe6df;background:#f7f9f7;color:#1a1a1a;border-radius:12px;padding:13px;margin:8px 0;font:inherit;font-size:1rem;cursor:pointer}
.sm-op.certa{border-color:#17803a;background:#e6f6ea}.sm-op.errada{border-color:#c0262d;background:#fdecec}
.sm-op:disabled{cursor:default;color:#1a1a1a}
.sm-exp{background:#f1f6f1;border-left:4px solid var(--cor-primaria,#1c6e3a);border-radius:8px;padding:10px 12px;margin-top:10px;font-size:.95rem}
.sm-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:var(--cor-primaria,#1c6e3a);color:#fff;margin-top:12px}
.sm-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}.sm-btn:disabled{opacity:.6}
.sm-nota{font-size:2.6rem;font-weight:900;text-align:center;margin:6px 0}
.sm-lista li{margin:4px 0}.sm-aviso{font-size:.8rem;color:#555;margin-top:8px}
.sm-erro{background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px}
.sm-pix{text-align:center}.sm-pix img{width:230px;height:230px}.sm-pix textarea{width:100%;box-sizing:border-box;font-size:.75rem;min-height:70px;border:1px solid #cfd6cf;border-radius:10px;padding:8px}
.sm-box input[type=text]{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:10px;font:inherit}
`;

export function renderSimulado(app) {
  clearInterval(st.timer);
  document.title = 'Prova Simulado Detran do Caminhoneiro · questões comentadas · TRA';
  app.innerHTML = `<style>${CSS}</style><div class="sm-pag">
    <div class="sm-topo"><h1>📝 Prova Simulado Detran do Caminhoneiro</h1>
      <p>30 questões com a explicação de cada resposta: Lei do Motorista (descanso), pontos na CNH, Lei Seca, placas, velocidade, direção defensiva na serra e primeiros socorros.</p>
      <span class="sm-preco">${PRECO} · com PDF do gabarito</span>
      <small style="display:block;margin-top:10px;opacity:.85">Questões no estilo da prova teórica do Detran. A TRA não é o Detran: é um treino pra você chegar preparado.</small></div>
    <div id="sm-corpo"></div>
    <div class="sm-box"><b>📚 Outros simulados</b>${[['/simulado-placas', '🚧 Simulado de Placas de Trânsito'], ['/simulado-caminhoes', '🚛 Simulado de Marcas e Modelos de Caminhão'], ['/simulado-problemas', '🔧 Simulado de Problemas do Caminhão'], ['/psicotecnico', '🧠 Treino Psicotécnico (grátis)']].map((x) => `<a href="${x[0]}" style="display:block;padding:12px;border:1.5px solid #1f7a3a;border-radius:12px;margin-top:8px;color:#14381f;background:#eef7ef;font-weight:700;text-decoration:none">${x[1]}</a>`).join('')}</div></div>`;
  const id = lsLer();
  if (id) { liberar(id, true); return; }
  st.fase = 'gratis'; st.q = GRATIS; st.i = 0; st.resp = [];
  pintar();
}

function corpo() { return document.getElementById('sm-corpo'); }

function pintar() {
  const el = corpo(); if (!el) return;
  if (st.i >= st.q.length) return st.fase === 'gratis' ? fimGratis() : fimPago();
  const q = st.q[st.i], r = st.resp[st.i], pct = Math.round(st.i / st.q.length * 100);
  el.innerHTML = `<div class="sm-box">
    <div class="sm-prog"><span>${st.fase === 'gratis' ? '🎁 Amostra grátis' : '📝 Simulado completo'}</span><span>Questão ${st.i + 1} de ${st.q.length}</span></div>
    <div class="sm-barra"><i style="width:${pct}%"></i></div>
    <p class="sm-q">${esc(q.p)}</p>
    ${q.a.map((t, k) => `<button class="sm-op ${r != null ? (k === q.c ? 'certa' : k === r ? 'errada' : '') : ''}" data-op="${k}" ${r != null ? 'disabled' : ''}>${String.fromCharCode(65 + k)}) ${esc(t)}</button>`).join('')}
    ${r != null ? `<div class="sm-exp">${r === q.c ? '✅ <b>Acertou!</b> ' : '❌ <b>Resposta certa: ' + String.fromCharCode(65 + q.c) + '.</b> '}${esc(q.e)}</div><button class="sm-btn" id="sm-prox">${st.i + 1 < st.q.length ? 'Próxima ➜' : 'Ver meu resultado'}</button>` : ''}
  </div>`;
  el.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => { st.resp[st.i] = Number(b.dataset.op); pintar(); }; });
  const px = el.querySelector('#sm-prox'); if (px) px.onclick = () => { st.i++; pintar(); window.scrollTo(0, 0); };
}

function acertos() { return st.q.reduce((t, q, k) => t + (st.resp[k] === q.c ? 1 : 0), 0); }

function fimGratis() {
  const n = acertos();
  corpo().innerHTML = `<div class="sm-box"><p style="text-align:center;margin:0">Na amostra grátis você acertou</p><div class="sm-nota">${n} de ${GRATIS.length}</div>
      <p>No simulado completo são <b>30 questões</b> no mesmo estilo, cada uma com a explicação e o artigo da lei:</p>
      <ul class="sm-lista"><li>⏱️ Lei do Motorista: tempo de direção e descanso</li><li>🪪 Pontos na CNH, suspensão e EAR</li><li>🍺 Lei Seca e bafômetro</li><li>🚧 Placas, velocidade e ultrapassagem</li><li>⛰️ Serra, freio motor, fading e aquaplanagem</li><li>🚑 Primeiros socorros</li></ul>
      <p>Serve pra revisar as regras, estudar pra prova da reciclagem e ficar por dentro do que mudou na lei. Depois de pagar, você ainda baixa o <b>PDF com o gabarito comentado</b>.</p></div>
    <div class="sm-box"><label style="font-weight:600;font-size:.9rem">Seu nome (opcional)</label><input type="text" id="sm-nome" maxlength="60" placeholder="Ex.: José da Silva">
      <button class="sm-btn" id="sm-pagar">💳 Liberar o simulado completo · ${PRECO} no Pix</button>
      <button class="sm-btn sec" id="sm-de-novo">🔁 Fazer a amostra de novo</button>
      <p class="sm-aviso">Pagou, liberou na hora. Fica guardado neste celular: pode voltar depois sem pagar de novo.</p><div id="sm-msg"></div></div>`;
  corpo().querySelector('#sm-pagar').onclick = pagar;
  corpo().querySelector('#sm-de-novo').onclick = () => { st.i = 0; st.resp = []; pintar(); };
}

async function pagar() {
  const bt = corpo().querySelector('#sm-pagar'), msg = corpo().querySelector('#sm-msg');
  bt.disabled = true; bt.textContent = '⏳ Gerando o Pix…'; msg.innerHTML = '';
  try {
    const nome = (corpo().querySelector('#sm-nome') || {}).value || '';
    const r = await fetch('/api/produto?acao=pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produto: PRODUTO, nome }) });
    const j = await r.json(); if (!r.ok || !j.id) throw new Error(j.erro || 'Não consegui gerar o Pix.');
    st.pix = j; mostrarPix();
  } catch (e) { bt.disabled = false; bt.textContent = '💳 Tentar de novo'; msg.innerHTML = `<div class="sm-erro">⚠️ ${esc(e.message)}</div>`; }
}

function mostrarPix() {
  const p = st.pix;
  corpo().innerHTML = `<div class="sm-box sm-pix"><h2 style="margin:0 0 8px;font-size:1.1rem">Pague ${PRECO} no Pix</h2>
    ${p.qr ? `<img src="data:image/png;base64,${p.qr}" alt="QR Code do Pix">` : ''}
    <p style="font-size:.9rem">Ou copie o código e cole no app do seu banco (Pix Copia e Cola):</p>
    <textarea readonly id="sm-cc">${esc(p.copiaecola)}</textarea>
    <button class="sm-btn" id="sm-copiar">📋 Copiar o código do Pix</button>
    <p id="sm-esp" style="font-weight:700;margin-top:12px">⏳ Esperando o pagamento… (libera sozinho)</p>
    <button class="sm-btn sec" id="sm-ja">✅ Já paguei</button></div>`;
  corpo().querySelector('#sm-copiar').onclick = (e) => { const t = corpo().querySelector('#sm-cc'); t.select(); try { navigator.clipboard.writeText(p.copiaecola); } catch (er) { document.execCommand('copy'); } e.target.textContent = '✅ Copiado! Agora cole no app do banco'; };
  corpo().querySelector('#sm-ja').onclick = () => liberar(p.id, false, true);
  clearInterval(st.timer); let n = 0;
  st.timer = setInterval(() => { if (++n > 120) return clearInterval(st.timer); liberar(p.id, false, false); }, 5000);
}

async function liberar(id, inicio, avisar) {
  try {
    const r = await fetch('/api/produto?acao=liberar&produto=' + PRODUTO + '&id=' + encodeURIComponent(id)), j = await r.json();
    if (j.pago && j.conteudo) {
      clearInterval(st.timer); lsGravar(id); st.conteudo = j.conteudo;
      st.fase = 'pago'; st.q = j.conteudo.questoes; st.i = 0; st.resp = [];
      corpo().innerHTML = `<div class="sm-box"><p style="margin:0">✅ <b>Simulado liberado!</b> São ${st.q.length} questões. Responda com calma: cada uma mostra a explicação.</p>
        <button class="sm-btn sec" id="sm-pdf0">⬇️ Baixar o PDF com o gabarito comentado</button><button class="sm-btn" id="sm-comecar">Começar o simulado ➜</button></div>`;
      corpo().querySelector('#sm-comecar').onclick = () => pintar();
      corpo().querySelector('#sm-pdf0').onclick = (e) => baixarPdf(e.target);
      return;
    }
    if (inicio) { lsGravar(''); st.fase = 'gratis'; st.q = GRATIS; st.i = 0; st.resp = []; pintar(); return; }
    if (avisar) { const e = document.getElementById('sm-esp'); if (e) e.textContent = '⏳ Ainda não chegou. Se já pagou, espere uns segundos que libera sozinho.'; }
  } catch (e) { if (inicio) { st.fase = 'gratis'; st.q = GRATIS; pintar(); } }
}

function fimPago() {
  const n = acertos(), tot = st.q.length, pct = Math.round(n / tot * 100);
  const erradas = st.q.map((q, k) => ({ q, k })).filter((x) => st.resp[x.k] !== x.q.c);
  corpo().innerHTML = `<div class="sm-box"><p style="text-align:center;margin:0">Você acertou</p><div class="sm-nota">${n} de ${tot}</div>
      <p style="text-align:center;font-weight:700;color:${pct >= 70 ? '#17803a' : '#c0262d'}">${pct}% · ${pct >= 70 ? '👏 Mandou bem! Mais de 70% de acerto.' : '📚 Vale estudar mais: refaça o simulado e leia as explicações.'}</p>
      ${erradas.length ? `<p><b>Pra revisar (${erradas.length}):</b></p><ul class="sm-lista">${erradas.map((x) => `<li>${esc(x.q.p)}<br><small>✔️ ${esc(x.q.a[x.q.c])}</small></li>`).join('')}</ul>` : ''}
      <button class="sm-btn" id="sm-pdf">⬇️ Baixar o PDF com o gabarito comentado</button>
      <button class="sm-btn sec" id="sm-refazer">🔁 Refazer o simulado</button>
      <p class="sm-aviso">Conteúdo educativo baseado no Código de Trânsito Brasileiro e na Lei do Motorista (versão ${esc((st.conteudo || {}).versao || '')}). A lei muda: confira sempre a versão atual.</p></div>`;
  corpo().querySelector('#sm-pdf').onclick = (e) => baixarPdf(e.target);
  corpo().querySelector('#sm-refazer').onclick = () => { st.i = 0; st.resp = []; pintar(); };
}

function carregarScript(src, global) {
  if (window[global]) return Promise.resolve();
  return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => erro(new Error('Não consegui carregar o gerador de PDF.')); document.head.appendChild(s); });
}

async function baixarPdf(bt) {
  const txt = bt.textContent; bt.disabled = true; bt.textContent = '⏳ Montando o PDF…';
  try {
    await carregarScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'jspdf');
    const c = st.conteudo, pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 180, X = 15;
    let y = 18;
    const linha = (t, tam, cor, neg) => { pdf.setFont('helvetica', neg ? 'bold' : 'normal'); pdf.setFontSize(tam); pdf.setTextColor(...(cor || [26, 26, 26]));
      pdf.splitTextToSize(String(t), L).forEach((l) => { if (y > 282) { pdf.addPage(); y = 18; } pdf.text(l, X, y); y += tam * 0.45; }); };
    pdf.setFillColor(15, 45, 26); pdf.rect(0, 0, 210, 30, 'F'); pdf.setTextColor(255, 255, 255); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(17);
    pdf.text(c.titulo, X, 14); pdf.setFontSize(10); pdf.setFont('helvetica', 'normal'); pdf.text('TR Alienígena · tralienigena.com.br · gabarito comentado', X, 22); y = 40;
    c.questoes.forEach((q, k) => {
      if (y > 250) { pdf.addPage(); y = 18; }
      linha((k + 1) + '. ' + q.p, 11.5, null, true); y += 1;
      q.a.forEach((a, i) => linha('   ' + String.fromCharCode(65 + i) + ') ' + a + (i === q.c ? '   (CERTA)' : ''), 10.5, i === q.c ? [23, 128, 58] : [60, 60, 60], i === q.c));
      y += 1; linha('Resposta: ' + String.fromCharCode(65 + q.c) + ' · ' + q.e, 10, [70, 70, 70]); y += 4;
    });
    y += 4; linha('Conteúdo educativo baseado no Código de Trânsito Brasileiro (Lei 9.503/1997) e na Lei 13.103/2015. Versão ' + c.versao + '. Confira sempre a lei atualizada.', 8.5, [120, 120, 120]);
    pdf.save('Simulado de Transito do Caminhoneiro - TRA.pdf');
    bt.textContent = '✅ PDF baixado';
  } catch (e) { bt.textContent = '⚠️ ' + e.message; }
  setTimeout(() => { bt.disabled = false; bt.textContent = txt; }, 4000);
}
