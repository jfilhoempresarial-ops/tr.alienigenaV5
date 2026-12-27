// 🧠 27/12 (Júlio) · TREINO PSICOTÉCNICO DO CAMINHONEIRO (joguinho, /psicotecnico)
// · NÃO é o exame do Detran (esse é aplicado por psicólogo): é um treino de atenção, reflexo, memória e raciocínio com caminhão e estrada.
// · 4 fases (uns 3 min): 🛣️ Atenção (toque só na carreta vermelha) · ⚡ Reflexo (apareceu bicho/obra na pista, FREIA) ·
//   🧠 Memória da rota (5 cidades na ordem) · 🧩 Raciocínio (qual caminhão vem depois na sequência). Nota de 0 a 100.
// · Grátis 3 vezes. Depois, R$ 2,99 no Pix libera 30 dias de treino à vontade (produto "psico-30dias" no /api/produto).
// · 🏆 Ranking da semana (primeiro nome + cidade), guardado no painel pelo /api/psico.
// · No fim: pergunta do momento do motorista e leva pra vagas, currículo, fretes, simulado ou Clube (pra ele ficar no site).
const PRODUTO = 'psico-30dias', PRECO = 'R$ 2,99', GRATIS = 3, LS_N = 'tra_psico_n', LS_PAGO = 'tra_psico_pago';
const VERDE = '#14381f', VERDE2 = '#1f7a3a';
const CIDADES = ['Sobral', 'Tianguá', 'Fortaleza', 'Crateús', 'Itapipoca', 'Quixadá', 'Juazeiro', 'Teresina', 'Picos', 'Caucaia', 'Canindé', 'Iguatu', 'Parnaíba', 'Russas', 'Crato'];
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
const embaralha = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// 🚛 desenho do caminhão (cor da cabine, eixos e se é carreta)
function caminhao(cor, eixos, carreta, w = 92) {
  const bauW = carreta ? 62 : 34, total = 30 + bauW + 6, rodas = [];
  for (let i = 0; i < eixos; i++) rodas.push(i === 0 ? 14 : 30 + bauW - (eixos - 1 - i) * 11 - 6);
  return `<svg viewBox="0 0 ${total} 40" width="${w}" height="${Math.round(w * 40 / total)}" aria-hidden="true">
    <rect x="${30}" y="6" width="${bauW}" height="22" rx="2" fill="${carreta ? '#d7dbd8' : cor}" stroke="#333" stroke-width="1.2"/>
    <path d="M4 28 V14 Q4 9 9 9 H22 L28 16 V28 Z" fill="${cor}" stroke="#333" stroke-width="1.2"/><rect x="9" y="12" width="9" height="6" rx="1" fill="#bfe3ff" stroke="#333" stroke-width=".8"/>
    ${rodas.map((x) => `<circle cx="${x}" cy="31" r="5" fill="#222"/><circle cx="${x}" cy="31" r="2" fill="#aaa"/>`).join('')}</svg>`;
}
const CORES = { vermelho: '#d62828', azul: '#1d4ed8', verde: '#16a34a', amarelo: '#eab308', branco: '#f5f5f5' };

export function renderPsicotecnico(app) {
  document.title = 'Treino Psicotécnico do Caminhoneiro · jogo grátis de atenção e reflexo · TRA';
  app.innerHTML = `<style>
    .ps{max-width:640px;margin:0 auto;padding:14px}.ps-topo{background:linear-gradient(135deg,${VERDE},${VERDE2});color:#fff;border-radius:18px;padding:18px}
    .ps-topo h1{margin:0;font-size:1.45rem}.ps-box{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:16px;margin-top:14px;color:#1a1a1a}
    .ps-btn{display:block;width:100%;box-sizing:border-box;padding:14px;border:0;border-radius:12px;background:${VERDE2};color:#fff;font:inherit;font-weight:800;font-size:1.05rem;cursor:pointer;margin-top:10px}
    .ps-btn.sec{background:#eef7ef;color:${VERDE}}.ps-op{border:2px solid #dfe6df;background:#f7f9f7;color:#1a1a1a;border-radius:12px;padding:8px;cursor:pointer;font:inherit}
    .ps-grade{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.ps-grade button{background:#f7f9f7;border:2px solid #e5e7eb;border-radius:12px;padding:6px;min-height:58px;cursor:pointer}
    .ps-grade button.ok{border-color:#16a34a;background:#e6f6ea}.ps-grade button.err{border-color:#c0262d;background:#fdecec}
    .ps-pista{position:relative;height:170px;border-radius:14px;background:#3b3b3b;overflow:hidden;margin-top:10px}
    .ps-faixa{position:absolute;left:50%;width:8px;height:40px;margin-left:-4px;background:#f5d000;animation:psf .6s linear infinite}
    @keyframes psf{from{top:-40px}to{top:170px}}.ps-obst{position:absolute;left:50%;top:30px;transform:translateX(-50%);font-size:3.2rem}
    .ps-barra{height:10px;border-radius:6px;background:#e5e7eb;overflow:hidden;margin-top:8px}.ps-barra>div{height:100%;background:${VERDE2}}
    .ps-cid{display:inline-block;margin:4px;padding:10px 12px;border-radius:999px;border:2px solid ${VERDE2};background:#fff;color:${VERDE};font:inherit;font-weight:800;cursor:pointer}
    .ps-cid:disabled{opacity:.35}.ps-nota{font-size:3rem;font-weight:900;text-align:center;color:${VERDE}}
  </style><div class="ps"><div class="ps-topo"><h1>🧠 Treino Psicotécnico do Caminhoneiro</h1>
    <p style="margin:6px 0 0">Atenção, reflexo, memória e raciocínio, com caminhão e estrada. 4 fases, uns 3 minutos.</p>
    <small style="display:block;margin-top:8px;opacity:.85">No estilo do exame do Detran. Não é o exame oficial, que é feito por psicólogo: é um treino pra você chegar afiado.</small></div>
    <div id="ps-corpo"></div><div id="ps-rank"></div></div>`;
  const corpo = () => app.querySelector('#ps-corpo');
  const R = { atencao: 0, reflexo: 0, memoria: 0, raciocinio: 0 };
  let vivo = true; const obs = new MutationObserver(() => { if (!document.body.contains(app.querySelector('.ps'))) { vivo = false; obs.disconnect(); } });
  obs.observe(app, { childList: true });

  const pagoAte = () => { try { const p = JSON.parse(lsGet(LS_PAGO) || 'null'); return p && p.ate > Date.now() ? p : null; } catch (e) { return null; } };
  const usadas = () => Number(lsGet(LS_N) || 0);

  function inicio() {
    const p = pagoAte(), n = usadas(), livre = p || n < GRATIS;
    corpo().innerHTML = `<div class="ps-box">
      <p style="margin:0 0 6px"><b>Como funciona</b></p>
      <ol style="margin:0;padding-left:20px;line-height:1.6"><li>🛣️ <b>Atenção:</b> toque só na <b>carreta vermelha</b>.</li><li>⚡ <b>Reflexo:</b> apareceu bicho ou obra na pista? <b>FREIA</b>.</li>
      <li>🧠 <b>Memória:</b> guarde a rota e monte na ordem.</li><li>🧩 <b>Raciocínio:</b> qual caminhão vem depois?</li></ol>
      <p style="margin:10px 0 0;color:#555">${p ? '✅ Treino liberado até ' + new Date(p.ate).toLocaleDateString('pt-BR') + '.' : n < GRATIS ? `🎁 Você tem <b>${GRATIS - n} de ${GRATIS}</b> treinos grátis.` : `Você já usou os ${GRATIS} treinos grátis.`}</p>
      ${livre ? '<button class="ps-btn" id="ps-ir">▶️ Começar o treino</button>' : `<button class="ps-btn" id="ps-pagar">💳 Liberar 30 dias de treino · ${PRECO} no Pix</button><input id="ps-nome" placeholder="Seu nome (opcional)" style="display:block;width:100%;box-sizing:border-box;margin-top:8px;padding:11px;border:1px solid #ccc;border-radius:10px;font:inherit"><div id="ps-msg"></div>`}
    </div>`;
    if (livre) app.querySelector('#ps-ir').onclick = () => { if (!pagoAte()) lsSet(LS_N, String(usadas() + 1)); faseAtencao(); };
    else app.querySelector('#ps-pagar').onclick = pagar;
  }

  // ── 🛣️ fase 1: atenção (30 s) ──
  async function faseAtencao() {
    let acertos = 0, erros = 0, alvos = 0, t = 30;
    corpo().innerHTML = `<div class="ps-box"><b>🛣️ Fase 1 · Atenção</b> <span style="float:right" id="ps-t">30 s</span>
      <p style="margin:6px 0 0">Toque <b>só</b> na carreta <b style="color:#d62828">VERMELHA</b> ${caminhao('#d62828', 3, true, 70)}</p>
      <div class="ps-grade" id="ps-g"></div><p style="margin:8px 0 0">✅ <span id="ps-a">0</span> · ❌ <span id="ps-e">0</span></p></div>`;
    const g = app.querySelector('#ps-g');
    function rodada() {
      const itens = []; for (let i = 0; i < 9; i++) { const alvo = Math.random() < 0.28; if (alvo) alvos++;
        const cor = alvo ? 'vermelho' : sorteia(['azul', 'verde', 'amarelo', 'branco', 'vermelho']), car = alvo ? true : (cor === 'vermelho' ? false : Math.random() < 0.6);
        itens.push({ alvo, html: caminhao(CORES[cor], car ? 3 : 2, car) }); }
      g.innerHTML = itens.map((x, i) => `<button data-i="${i}" data-alvo="${x.alvo ? 1 : 0}">${x.html}</button>`).join('');
      g.querySelectorAll('button').forEach((b) => { b.onclick = () => { if (b.dataset.feito) return; b.dataset.feito = 1;
        if (b.dataset.alvo === '1') { acertos++; b.className = 'ok'; } else { erros++; b.className = 'err'; }
        app.querySelector('#ps-a').textContent = acertos; app.querySelector('#ps-e').textContent = erros; }; });
    }
    rodada();
    while (t > 0 && vivo) { await espera(1000); t--; const e = app.querySelector('#ps-t'); if (e) e.textContent = t + ' s'; if (t % 3 === 0 && t > 0) rodada(); }
    if (!vivo) return;
    R.atencao = Math.max(0, Math.min(30, Math.round(((acertos - erros * 0.7) / Math.max(1, alvos)) * 30)));
    intervalo('⚡ Fase 2 · Reflexo', 'O caminhão vai rodando. Quando aparecer <b>bicho, gente ou obra</b> na pista, toque em <b>FREAR</b> o mais rápido que puder. Não freie antes!', faseReflexo);
  }

  function intervalo(titulo, txt, prox) {
    corpo().innerHTML = `<div class="ps-box"><b>${titulo}</b><p>${txt}</p><button class="ps-btn" id="ps-prox">Bora ➜</button></div>`;
    app.querySelector('#ps-prox').onclick = prox;
  }

  // ── ⚡ fase 2: reflexo (5 freadas) ──
  async function faseReflexo() {
    const tempos = []; let queimou = 0;
    corpo().innerHTML = `<div class="ps-box"><b>⚡ Fase 2 · Reflexo</b> <span style="float:right" id="ps-r">1 de 5</span>
      <div class="ps-pista" data-com-emoji><div class="ps-faixa"></div><div class="ps-faixa" style="animation-delay:-.3s"></div><div class="ps-obst" id="ps-ob"></div>
      <div style="position:absolute;bottom:4px;left:50%;transform:translateX(-50%)">${caminhao('#16a34a', 3, false, 70)}</div></div>
      <button class="ps-btn" id="ps-frear" style="background:#c0262d;font-size:1.3rem">🛑 FREAR</button><p id="ps-rm" style="text-align:center;font-weight:700;min-height:1.4em"></p></div>`;
    const ob = app.querySelector('#ps-ob'), msg = app.querySelector('#ps-rm');
    let apareceu = 0, esperando = false;
    app.querySelector('#ps-frear').onclick = () => {
      if (!esperando) return;
      if (!apareceu) { queimou++; msg.textContent = '😬 Freou antes! Espere aparecer.'; return; }
      const ms = Date.now() - apareceu; tempos.push(ms); apareceu = 0; esperando = false; ob.textContent = '';
      msg.textContent = (ms < 450 ? '🏆 ' : ms < 700 ? '👍 ' : '🐢 ') + (ms / 1000).toFixed(2).replace('.', ',') + ' s';
    };
    for (let i = 0; i < 5 && vivo; i++) {
      app.querySelector('#ps-r').textContent = (i + 1) + ' de 5';
      esperando = true; await espera(1500 + Math.random() * 2500); if (!vivo) return;
      ob.textContent = sorteia(['🐄', '🐐', '🚧', '🚶', '🐕']); apareceu = Date.now();
      const t0 = Date.now(); while (apareceu && Date.now() - t0 < 2000) await espera(50);
      if (apareceu) { tempos.push(2000); apareceu = 0; esperando = false; ob.textContent = ''; msg.textContent = '💥 Não freou a tempo!'; }
      await espera(900); msg.textContent = '';
    }
    if (!vivo) return;
    const media = tempos.reduce((a, b) => a + b, 0) / Math.max(1, tempos.length);
    R.reflexoMs = Math.round(media);
    R.reflexo = Math.max(0, Math.min(30, Math.round(30 * (1 - (media - 350) / 650)) - queimou * 3));
    intervalo('🧠 Fase 3 · Memória da rota', 'Vai aparecer uma rota com 5 cidades por <b>6 segundos</b>. Depois toque nas cidades <b>na mesma ordem</b>.', faseMemoria);
  }

  // ── 🧠 fase 3: memória (rota de 5 cidades) ──
  async function faseMemoria() {
    const rota = embaralha(CIDADES).slice(0, 5);
    corpo().innerHTML = `<div class="ps-box"><b>🧠 Fase 3 · Memória da rota</b><p style="font-size:1.15rem;font-weight:800;color:${VERDE};text-align:center;line-height:1.7">${rota.join(' → ')}</p><div class="ps-barra"><div id="ps-bm" style="width:100%;transition:width 6s linear"></div></div></div>`;
    requestAnimationFrame(() => { const b = app.querySelector('#ps-bm'); if (b) b.style.width = '0%'; });
    await espera(6000); if (!vivo) return;
    const ops = embaralha(rota.concat(embaralha(CIDADES.filter((c) => !rota.includes(c))).slice(0, 3))), escolha = [];
    corpo().innerHTML = `<div class="ps-box"><b>🧠 Monte a rota na ordem</b><p id="ps-mr" style="font-weight:800;color:${VERDE};min-height:1.5em"></p><div>${ops.map((c, i) => `<button class="ps-cid" data-c="${i}">${esc(c)}</button>`).join('')}</div></div>`;
    await new Promise((fim) => app.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { b.disabled = true; escolha.push(ops[Number(b.dataset.c)]);
      app.querySelector('#ps-mr').textContent = escolha.join(' → '); if (escolha.length === 5) fim(); }; }));
    const certas = escolha.filter((c, i) => rota[i] === c).length;
    R.memoria = certas * 4; R.memoriaTxt = certas + ' de 5';
    await espera(600);
    intervalo('🧩 Fase 4 · Raciocínio', 'Olhe a sequência de caminhões e escolha <b>qual vem depois</b>. São 4 perguntas.', faseRaciocinio);
  }

  // ── 🧩 fase 4: raciocínio (sequências) ──
  async function faseRaciocinio() {
    const P = [
      () => { const c = '#1d4ed8'; return { seq: [[c, 2, false], [c, 3, false], [c, 4, true]], certo: [c, 5, true], erradas: [[c, 3, false], [c, 4, true]] }; },
      () => { const a = '#d62828', b = '#eab308'; return { seq: [[a, 3, true], [b, 3, true], [a, 3, true]], certo: [b, 3, true], erradas: [[a, 3, true], ['#16a34a', 3, true]] }; },
      () => { const c = '#16a34a'; return { seq: [[c, 2, false], [c, 2, false], [c, 3, true]], certo: [c, 3, true], erradas: [[c, 2, false], [c, 4, false]] }; },
      () => { const a = '#f5f5f5', b = '#d62828'; return { seq: [[a, 2, false], [b, 3, true], [a, 2, false]], certo: [b, 3, true], erradas: [[a, 2, false], [b, 2, false]] }; },
    ];
    let certas = 0;
    for (let i = 0; i < P.length && vivo; i++) {
      const q = P[i](), ops = embaralha([q.certo].concat(q.erradas));
      corpo().innerHTML = `<div class="ps-box"><b>🧩 Fase 4 · Qual vem depois?</b> <span style="float:right">${i + 1} de ${P.length}</span>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0">${q.seq.map((s) => caminhao(...s, 74)).join('<b>→</b>')}<b>→ ?</b></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${ops.map((o, k) => `<button class="ps-op" data-o="${k}">${caminhao(...o, 80)}</button>`).join('')}</div></div>`;
      await new Promise((fim) => app.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { if (ops[Number(b.dataset.o)] === q.certo) certas++; fim(); }; }));
    }
    if (!vivo) return;
    R.raciocinio = certas * 5; R.raciocinioTxt = certas + ' de ' + P.length;
    resultado();
  }

  function selo(n) { return n >= 85 ? '🏆 Motorista Pressão' : n >= 70 ? '💪 Na liga' : n >= 50 ? '👍 Rodando bem' : '📚 Bora treinar mais'; }

  function resultado() {
    const nota = R.atencao + R.reflexo + R.memoria + R.raciocinio;
    const zap = encodeURIComponent(`Fiz ${nota} pontos no Treino Psicotécnico do Caminhoneiro da TRA 🚛🧠 Duvido tu bater! https://www.tralienigena.com.br/psicotecnico`);
    corpo().innerHTML = `<div class="ps-box"><p style="text-align:center;margin:0">Sua nota</p><div class="ps-nota">${nota}</div><p style="text-align:center;font-weight:800;margin:0">${selo(nota)}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:12px;font-size:.95rem">
        <div>🛣️ Atenção: <b>${R.atencao}/30</b></div><div>⚡ Reflexo: <b>${(R.reflexoMs / 1000).toFixed(2).replace('.', ',')} s</b></div>
        <div>🧠 Memória: <b>${R.memoriaTxt}</b></div><div>🧩 Raciocínio: <b>${R.raciocinioTxt}</b></div></div>
      <p style="margin:12px 0 4px"><b>🏆 Entrar no ranking da semana</b></p>
      <input id="ps-rn" maxlength="40" placeholder="Seu nome" style="display:block;width:100%;box-sizing:border-box;padding:11px;border:1px solid #ccc;border-radius:10px;font:inherit;margin-bottom:6px">
      <input id="ps-rc" maxlength="40" placeholder="Sua cidade" style="display:block;width:100%;box-sizing:border-box;padding:11px;border:1px solid #ccc;border-radius:10px;font:inherit">
      <button class="ps-btn" id="ps-renv">🏆 Salvar no ranking</button>
      <a class="ps-btn sec" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${zap}">📤 Desafiar um parceiro no WhatsApp</a>
      <button class="ps-btn sec" id="ps-denovo">🔁 Treinar de novo</button></div>
      <div class="ps-box"><b>E aí, motorista, como tá a rodagem?</b>
      <div style="display:grid;gap:8px;margin-top:8px">
        <a class="ps-btn sec" style="margin:0;text-decoration:none" href="/vagas">💼 Tô procurando emprego · ver vagas</a>
        <a class="ps-btn sec" style="margin:0;text-decoration:none" href="/curriculo">📄 Ainda não tenho currículo · fazer o meu</a>
        <a class="ps-btn sec" style="margin:0;text-decoration:none" href="/fretes">📦 Sou autônomo · ver fretes</a>
        <a class="ps-btn sec" style="margin:0;text-decoration:none" href="/simulado">📝 Vou fazer a prova · Simulado Detran</a>
        <a class="ps-btn sec" style="margin:0;text-decoration:none" href="/clube">💳 Tô empregado · descontos do Clube TRA</a></div></div>`;
    app.querySelector('#ps-denovo').onclick = inicio;
    app.querySelector('#ps-renv').onclick = async (ev) => {
      const nome = app.querySelector('#ps-rn').value.trim(), cid = app.querySelector('#ps-rc').value.trim(), b = ev.target;
      if (nome.length < 2) { b.textContent = 'Coloque seu nome 👆'; return; }
      b.disabled = true; b.textContent = '⏳ Salvando…';
      try { const r = await fetch('/api/psico', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'salvar', nome, cidade: cid, nota, reflexo: R.reflexoMs }) });
        const j = await r.json(); if (!j.ok) throw new Error(); b.textContent = '✅ Salvo! Você está em ' + (j.posicao || '?') + 'º na semana'; ranking(j.ranking); }
      catch (e) { b.disabled = false; b.textContent = '🏆 Tentar de novo'; }
    };
    corpo().scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function ranking(lista) {
    const el = app.querySelector('#ps-rank'); if (!el) return;
    if (!lista || !lista.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="ps-box"><b>🏆 Ranking da semana</b><ol style="margin:8px 0 0;padding-left:24px;line-height:1.7">${lista.map((x) => `<li><b>${esc(x.nome)}</b>${x.cidade ? ' · ' + esc(x.cidade) : ''} · <b>${x.nota}</b></li>`).join('')}</ol></div>`;
  }
  fetch('/api/psico?acao=ranking').then((r) => r.json()).then((j) => ranking(j.ranking)).catch(() => {});

  // ── 💳 Pix de R$ 2,99 (30 dias) ──
  let timer = null;
  async function pagar() {
    const bt = app.querySelector('#ps-pagar'), msg = app.querySelector('#ps-msg'); bt.disabled = true; bt.textContent = '⏳ Gerando o Pix…';
    try {
      const r = await fetch('/api/produto?acao=pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produto: PRODUTO, nome: (app.querySelector('#ps-nome') || {}).value || '' }) });
      const p = await r.json(); if (!r.ok || !p.id) throw new Error(p.erro || 'Não consegui gerar o Pix.');
      corpo().innerHTML = `<div class="ps-box" style="text-align:center"><b>Pague ${PRECO} no Pix</b>${p.qr ? `<br><img style="max-width:220px" src="data:image/png;base64,${p.qr}" alt="QR Code do Pix">` : ''}
        <textarea readonly id="ps-cc" style="width:100%;box-sizing:border-box;height:70px;margin-top:8px">${esc(p.copiaecola)}</textarea>
        <button class="ps-btn" id="ps-cop">📋 Copiar o código do Pix</button><p id="ps-esp" style="font-weight:700">⏳ Esperando o pagamento… (libera sozinho)</p></div>`;
      app.querySelector('#ps-cop').onclick = (e) => { app.querySelector('#ps-cc').select(); try { navigator.clipboard.writeText(p.copiaecola); } catch (er) { document.execCommand('copy'); } e.target.textContent = '✅ Copiado! Cole no app do banco'; };
      let n = 0; clearInterval(timer);
      timer = setInterval(async () => { if (!vivo || ++n > 120) return clearInterval(timer);
        try { const j = await (await fetch('/api/produto?acao=liberar&produto=' + PRODUTO + '&id=' + encodeURIComponent(p.id))).json();
          if (j.pago) { clearInterval(timer); lsSet(LS_PAGO, JSON.stringify({ id: p.id, ate: Date.now() + 30 * 86400000 })); inicio(); } } catch (e) {} }, 5000);
    } catch (e) { bt.disabled = false; bt.textContent = '💳 Tentar de novo'; if (msg) msg.innerHTML = `<p style="color:#c0262d">⚠️ ${esc(e.message)}</p>`; }
  }

  inicio();
}
