// 📝 27/12 (Júlio) · SIMULADOS EXTRAS (R$ 4,99 cada, mesmo esquema do Simulado Detran)
// · /simulado-placas ...... 🚧 Placas de trânsito (com o desenho de cada placa)
// · /simulado-caminhoes ... 🚛 Marcas, modelos e tipos de caminhão
// · /simulado-problemas ... 🔧 Principais problemas do caminhão (o que fazer)
// 5 questões grátis → Pix de R$ 4,99 → 30 questões comentadas. No fim o motorista põe o NOME e recebe a NOTA,
// e baixa o PDF do treinamento (apostila + as 30 questões com gabarito comentado, com o nome e a nota na capa).
// O conteúdo pago vem do servidor (/api/produto) só depois do Pix. O celular guarda o pagamento.
import { desenharPlaca } from '../components/placas.js';
import { renderCarrosselBanners } from '../components/carrossel-banners.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
.sx-pag{max-width:720px;margin:0 auto;padding:18px 14px 60px;color:#1a1a1a}
.sx-topo{background:linear-gradient(135deg,#0f2d1a,#1c6e3a);color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:16px}
.sx-topo h1{margin:0 0 6px;font-size:1.5rem;line-height:1.15}.sx-topo p{margin:0;opacity:.92}
.sx-preco{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.sx-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.sx-prog{font-size:.85rem;color:#555;margin-bottom:6px;display:flex;justify-content:space-between}
.sx-barra{height:6px;background:#e9efe9;border-radius:9px;overflow:hidden;margin-bottom:12px}.sx-barra i{display:block;height:100%;background:#1c6e3a}
.sx-q{font-size:1.1rem;font-weight:700;margin:0 0 12px;line-height:1.35}.sx-placa{display:flex;justify-content:center;margin:4px 0 12px}
.sx-op{display:block;width:100%;text-align:left;border:2px solid #dfe6df;background:#f7f9f7;color:#1a1a1a;border-radius:12px;padding:13px;margin:8px 0;font:inherit;font-size:1rem;cursor:pointer}
.sx-op.certa{border-color:#17803a;background:#e6f6ea}.sx-op.errada{border-color:#c0262d;background:#fdecec}.sx-op:disabled{cursor:default;color:#1a1a1a}
.sx-exp{background:#f1f6f1;border-left:4px solid #1c6e3a;border-radius:8px;padding:10px 12px;margin-top:10px;font-size:.95rem}
.sx-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:#1c6e3a;color:#fff;margin-top:12px;text-align:center;text-decoration:none;box-sizing:border-box}
.sx-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}.sx-btn:disabled{opacity:.6}
.sx-nota{font-size:2.8rem;font-weight:900;text-align:center;margin:6px 0;color:#0f2d1a}.sx-aviso{font-size:.8rem;color:#555;margin-top:8px}
.sx-erro{background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px}
.sx-pix{text-align:center}.sx-pix img{width:230px;height:230px}.sx-pix textarea{width:100%;box-sizing:border-box;font-size:.75rem;min-height:70px;border:1px solid #cfd6cf;border-radius:10px;padding:8px}
.sx-box input[type=text]{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:11px;font:inherit;color:#1a1a1a;background:#fff}
.sx-outros a{display:block;padding:12px;border:1.5px solid #1f7a3a;border-radius:12px;margin-top:8px;color:#14381f;background:#eef7ef;font-weight:700;text-decoration:none}`;

export const SIMULADOS = {
  placas: {
    produto: 'simulado-placas', rota: '/simulado-placas', icone: '🚧', titulo: 'Simulado de Placas de Trânsito', arquivo: 'Treinamento Placas de Transito - TRA.pdf',
    desc: '30 placas e sinais pra você treinar: regulamentação, advertência, indicação, obras e as faixas da pista. Cada uma com o desenho e a explicação.',
    lista: ['🔴 Placas de regulamentação (proibido, obrigatório, limites)', '🟨 Placas de advertência (curva, lombada, declive, animais)', '🟩 Indicação, serviços e obras', '〰️ Faixas da pista e quem manda: agente, semáforo ou placa'],
    gratis: [
      { p: 'A placa em forma de LOSANGO, com fundo AMARELO, é de:', s: { t: 'adv', c: 'curvaD' }, a: ['Regulamentação (obrigação)', 'Advertência (perigo à frente)', 'Indicação de cidade', 'Serviço (posto, restaurante)'], c: 1, e: 'Losango amarelo avisa um perigo ou situação à frente (curva, lombada, animais…). É a placa de advertência: reduza e fique atento.' },
      { p: 'O que significa esta placa?', s: { t: 'reg', x: '60' }, a: ['Velocidade mínima de 60 km/h', 'Velocidade máxima permitida de 60 km/h', 'Distância de 60 metros', 'Peso máximo de 60 toneladas'], c: 1, e: 'Círculo branco com borda vermelha e o número = velocidade MÁXIMA permitida naquele trecho.' },
      { p: 'Esta placa (triângulo com a ponta pra baixo) manda:', s: { t: 'de' }, a: ['Parar sempre', 'Dar a preferência a quem vem na via', 'Seguir em frente', 'Proibido entrar'], c: 1, e: 'É a "Dê a preferência": reduza e só entre se não vier ninguém na via preferencial.' },
      { p: 'Esta placa avisa:', s: { t: 'adv', c: 'lombada' }, a: ['Ponte estreita', 'Saliência ou lombada à frente', 'Pista escorregadia', 'Fim do asfalto'], c: 1, e: 'Saliência/lombada à frente: reduza antes, principalmente carregado, pra não danificar a suspensão e a carga.' },
      { p: 'Placa de fundo LARANJA na rodovia indica:', s: { t: 'obra', c: 'obras' }, a: ['Ponto turístico', 'Obras na pista', 'Posto de combustível', 'Divisa de estado'], c: 1, e: 'O laranja é a cor da sinalização de obras: atenção redobrada, velocidade reduzida e trabalhadores na pista.' },
    ],
  },
  caminhoes: {
    produto: 'simulado-caminhoes', rota: '/simulado-caminhoes', icone: '🚛', titulo: 'Simulado de Marcas e Modelos de Caminhão', arquivo: 'Treinamento Marcas e Modelos de Caminhao - TRA.pdf',
    desc: '30 questões sobre as marcas, os modelos, as fábricas no Brasil, Euro 6, Arla 32 e os tipos de composição (toco, truck, bitrem, rodotrem).',
    lista: ['🏭 As marcas e de onde elas vêm', '🚛 Os modelos de cada marca (Constellation, FH, Actros, XF, S-Way…)', '🌿 Euro 5, Euro 6 (Proconve P8) e Arla 32', '🔗 4x2, 6x4, cavalo mecânico, bitrem e rodotrem'],
    gratis: [
      { p: 'O FH é um caminhão de qual marca?', a: ['Scania', 'Volvo', 'Mercedes-Benz', 'DAF'], c: 1, e: 'O FH é o pesado rodoviário da Volvo, marca sueca com fábrica em Curitiba-PR.' },
      { p: 'O Constellation é de qual marca?', a: ['Volkswagen', 'Iveco', 'Ford', 'Volvo'], c: 0, e: 'Constellation é da Volkswagen Caminhões e Ônibus, feito em Resende-RJ. Da mesma marca: Delivery (leves) e Meteor (extrapesado).' },
      { p: 'Actros, Axor, Atego e Accelo são modelos da:', a: ['DAF', 'Scania', 'Mercedes-Benz', 'Iveco'], c: 2, e: 'São da Mercedes-Benz: Accelo (leve), Atego (médio/semipesado), Axor e Actros (pesados). O Arocs é o fora-de-estrada.' },
      { p: 'O Arla 32 serve pra:', a: ['Limpar o radiador', 'Reduzir a poluição (NOx) no escapamento', 'Aumentar a potência', 'Substituir o diesel'], c: 1, e: 'O Arla 32 (solução de ureia) é usado no sistema SCR pra reduzir o óxido de nitrogênio (NOx) da fumaça.' },
      { p: 'Um caminhão "4x2" tem:', a: ['4 eixos e 2 com tração', '2 eixos, 1 deles com tração', '4 rodas no total', '2 eixos com tração'], c: 1, e: '4x2 = 4 posições de roda (2 eixos), 2 delas com tração (1 eixo). É o "toco".' },
    ],
  },
  problemas: {
    produto: 'simulado-problemas', rota: '/simulado-problemas', icone: '🔧', titulo: 'Simulado de Problemas do Caminhão', arquivo: 'Treinamento Problemas do Caminhao - TRA.pdf',
    desc: '30 situações do dia a dia: fumaça, luz no painel, freio a ar, superaquecimento, embreagem, pneu, Arla, bateria. O que é e o que fazer.',
    lista: ['💨 O que a cor da fumaça diz', '🚨 Luzes do painel: quando parar na hora', '🛑 Freio a ar, freio motor e descida de serra', '🛞 Pneu, embreagem, cardã, bateria, Arla e check-list'],
    gratis: [
      { p: 'Fumaça PRETA saindo do escapamento geralmente indica:', a: ['Queima de óleo', 'Excesso de combustível ou falta de ar (filtro de ar sujo, bico injetor)', 'Água no motor', 'Tudo normal'], c: 1, e: 'Fumaça preta = combustão "rica": muito diesel pra pouco ar. Confira filtro de ar, bicos injetores e o turbo.' },
      { p: 'A luz da PRESSÃO DO ÓLEO acendeu com o caminhão rodando. O certo é:', a: ['Continuar até o próximo posto', 'Parar em local seguro e desligar o motor logo', 'Acelerar pra subir a pressão', 'Ignorar se o motor não fizer barulho'], c: 1, e: 'Sem pressão de óleo o motor pode fundir em minutos. Pare com segurança, desligue e verifique o nível antes de qualquer coisa.' },
      { p: 'Por que drenar os reservatórios de ar do freio?', a: ['Pra economizar diesel', 'Pra tirar a água que se acumula lá dentro', 'Pra aumentar a pressão', 'Não precisa drenar'], c: 1, e: 'O ar comprimido gera água por condensação. Água no sistema enferruja e pode travar válvulas: drene todo dia (ou confira o secador de ar).' },
      { p: 'A calibragem certa do pneu deve ser feita:', a: ['Com o pneu quente, depois da viagem', 'Com o pneu frio', 'Só quando o pneu parecer murcho', 'Tanto faz'], c: 1, e: 'Pneu quente marca pressão mais alta. Calibre frio, na pressão do fabricante pra carga que você leva.' },
      { p: 'Na descida longa de serra, carregado, o certo é:', a: ['Descer em ponto morto', 'Usar marcha reduzida e o freio motor, com o freio de serviço só pra ajudar', 'Segurar só no freio de serviço', 'Desligar o motor'], c: 1, e: 'Só no pedal o freio superaquece e perde força ("fading"). Marcha reduzida + freio motor seguram o caminhão.' },
    ],
  },
};

export function renderSimuladoExtra(app, chave) {
  const S = SIMULADOS[chave], LS = 'tra_pago_' + S.produto, PRECO = 'R$ 4,99';
  const st = { fase: 'gratis', q: S.gratis, i: 0, resp: [], conteudo: null, timer: null, nome: '' };
  const lsLer = () => { try { return localStorage.getItem(LS) || ''; } catch (e) { return ''; } };
  const lsGravar = (v) => { try { localStorage.setItem(LS, v); } catch (e) {} };
  document.title = S.titulo + ' · questões comentadas e PDF · TRA';
  app.innerHTML = `<style>${CSS}</style><div class="sx-pag">
    <div class="sx-topo"><h1>${S.icone} ${esc(S.titulo)}</h1><p>${esc(S.desc)}</p>
      <span class="sx-preco">${PRECO} · com PDF do treinamento</span></div>
    <div id="carrossel-sx" class="carrossel-categoria"></div><div id="sx-corpo"></div>
    <div class="sx-box sx-outros"><b>📚 Outros simulados</b>${Object.keys(SIMULADOS).filter((k) => k !== chave).map((k) => `<a href="${SIMULADOS[k].rota}">${SIMULADOS[k].icone} ${esc(SIMULADOS[k].titulo)}</a>`).join('')}
      <a href="/simulado">📝 Prova Simulado Detran</a><a href="/psicotecnico">🧠 Treino Psicotécnico (grátis)</a></div></div>`;
  const corpo = () => app.querySelector('#sx-corpo');
  try { renderCarrosselBanners('carrossel-sx', 'educacao'); } catch (e) {}
  const acertos = () => st.q.reduce((t, q, k) => t + (st.resp[k] === q.c ? 1 : 0), 0);

  function pintar() {
    const el = corpo(); if (!el) return;
    if (st.i >= st.q.length) return st.fase === 'gratis' ? fimGratis() : fimPago();
    const q = st.q[st.i], r = st.resp[st.i], pct = Math.round(st.i / st.q.length * 100);
    el.innerHTML = `<div class="sx-box">
      <div class="sx-prog"><span>${st.fase === 'gratis' ? '🎁 Amostra grátis' : '📝 Simulado completo'}</span><span>Questão ${st.i + 1} de ${st.q.length}</span></div>
      <div class="sx-barra"><i style="width:${pct}%"></i></div>
      <p class="sx-q">${esc(q.p)}</p>${q.s ? `<div class="sx-placa" data-com-emoji>${desenharPlaca(q.s)}</div>` : ''}
      ${q.a.map((t, k) => `<button class="sx-op ${r != null ? (k === q.c ? 'certa' : k === r ? 'errada' : '') : ''}" data-op="${k}" ${r != null ? 'disabled' : ''}>${String.fromCharCode(65 + k)}) ${esc(t)}</button>`).join('')}
      ${r != null ? `<div class="sx-exp">${r === q.c ? '✅ <b>Acertou!</b> ' : '❌ <b>Resposta certa: ' + String.fromCharCode(65 + q.c) + '.</b> '}${esc(q.e)}</div><button class="sx-btn" id="sx-prox">${st.i + 1 < st.q.length ? 'Próxima ➜' : 'Ver minha nota'}</button>` : ''}
    </div>`;
    el.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => { st.resp[st.i] = Number(b.dataset.op); pintar(); }; });
    const px = el.querySelector('#sx-prox'); if (px) px.onclick = () => { st.i++; pintar(); window.scrollTo(0, 0); };
  }

  function fimGratis() {
    corpo().innerHTML = `<div class="sx-box"><p style="text-align:center;margin:0">Na amostra grátis você acertou</p><div class="sx-nota">${acertos()} de ${S.gratis.length}</div>
      <p>No simulado completo são <b>30 questões</b> comentadas:</p><ul>${S.lista.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p>No fim você coloca seu nome, recebe a <b>nota</b> e baixa o <b>PDF do treinamento</b> (apostila + gabarito comentado).</p></div>
      <div class="sx-box"><label style="font-weight:600;font-size:.9rem">Seu nome (opcional)</label><input type="text" id="sx-nome" maxlength="60" placeholder="Ex.: José da Silva">
        <button class="sx-btn" id="sx-pagar">💳 Liberar o simulado completo · ${PRECO} no Pix</button>
        <button class="sx-btn sec" id="sx-denovo">🔁 Fazer a amostra de novo</button>
        <p class="sx-aviso">Pagou, liberou na hora. Fica guardado neste celular: pode voltar depois sem pagar de novo.</p><div id="sx-msg"></div></div>`;
    corpo().querySelector('#sx-pagar').onclick = pagar;
    corpo().querySelector('#sx-denovo').onclick = () => { st.i = 0; st.resp = []; pintar(); };
  }

  function fimPago() {
    const n = acertos(), tot = st.q.length, nota = Math.round(n / tot * 100) / 10;
    corpo().innerHTML = `<div class="sx-box"><p style="margin:0 0 6px"><b>Coloque seu nome pra receber a nota e o PDF:</b></p>
      <input type="text" id="sx-nm" maxlength="60" placeholder="Seu nome" value="${esc(st.nome)}"><button class="sx-btn" id="sx-vernota">🎓 Ver minha nota</button></div>`;
    corpo().querySelector('#sx-vernota').onclick = () => {
      st.nome = corpo().querySelector('#sx-nm').value.trim() || 'Motorista';
      const erradas = st.q.map((q, k) => ({ q, k })).filter((x) => st.resp[x.k] !== x.q.c);
      corpo().innerHTML = `<div class="sx-box"><p style="text-align:center;margin:0">${esc(st.nome)}, sua nota é</p><div class="sx-nota">${String(nota).replace('.', ',')}</div>
        <p style="text-align:center;margin:0">${n} acertos de ${tot} · <b style="color:${nota >= 7 ? '#17803a' : '#c0262d'}">${nota >= 9 ? '🏆 Excelente!' : nota >= 7 ? '👏 Aprovado no treino!' : '📚 Bora revisar e fazer de novo'}</b></p>
        ${erradas.length ? `<p><b>Pra revisar (${erradas.length}):</b></p><ul>${erradas.map((x) => `<li>${esc(x.q.p)}<br><small>✔️ ${esc(x.q.a[x.q.c])}</small></li>`).join('')}</ul>` : ''}
        <button class="sx-btn" id="sx-pdf">⬇️ Baixar o PDF do treinamento</button>
        <a class="sx-btn sec" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Tirei ' + String(nota).replace('.', ',') + ' no ' + S.titulo + ' da TRA 🚛 Duvido tu bater! https://www.tralienigena.com.br' + S.rota)}">📤 Desafiar um parceiro no WhatsApp</a>
        <button class="sx-btn sec" id="sx-refazer">🔁 Refazer o simulado</button></div>`;
      corpo().querySelector('#sx-pdf').onclick = (e) => baixarPdf(e.target, nota, n, tot);
      corpo().querySelector('#sx-refazer').onclick = () => { st.i = 0; st.resp = []; pintar(); window.scrollTo(0, 0); };
    };
  }

  async function pagar() {
    const bt = corpo().querySelector('#sx-pagar'), msg = corpo().querySelector('#sx-msg');
    bt.disabled = true; bt.textContent = '⏳ Gerando o Pix…'; msg.innerHTML = '';
    try {
      st.nome = (corpo().querySelector('#sx-nome') || {}).value || '';
      const r = await fetch('/api/produto?acao=pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produto: S.produto, nome: st.nome }) });
      const p = await r.json(); if (!r.ok || !p.id) throw new Error(p.erro || 'Não consegui gerar o Pix.');
      corpo().innerHTML = `<div class="sx-box sx-pix"><h2 style="margin:0 0 8px;font-size:1.1rem">Pague ${PRECO} no Pix</h2>
        ${p.qr ? `<img src="data:image/png;base64,${p.qr}" alt="QR Code do Pix">` : ''}<p style="font-size:.9rem">Ou copie o código e cole no app do banco (Pix Copia e Cola):</p>
        <textarea readonly id="sx-cc">${esc(p.copiaecola)}</textarea><button class="sx-btn" id="sx-copiar">📋 Copiar o código do Pix</button>
        <p id="sx-esp" style="font-weight:700;margin-top:12px">⏳ Esperando o pagamento… (libera sozinho)</p><button class="sx-btn sec" id="sx-ja">✅ Já paguei</button></div>`;
      corpo().querySelector('#sx-copiar').onclick = (e) => { corpo().querySelector('#sx-cc').select(); try { navigator.clipboard.writeText(p.copiaecola); } catch (er) { document.execCommand('copy'); } e.target.textContent = '✅ Copiado! Agora cole no app do banco'; };
      corpo().querySelector('#sx-ja').onclick = () => liberar(p.id, false, true);
      clearInterval(st.timer); let n = 0;
      st.timer = setInterval(() => { if (!document.body.contains(bt) && !corpo()) return clearInterval(st.timer); if (++n > 120) return clearInterval(st.timer); liberar(p.id, false, false); }, 5000);
    } catch (e) { bt.disabled = false; bt.textContent = '💳 Tentar de novo'; msg.innerHTML = `<div class="sx-erro">⚠️ ${esc(e.message)}</div>`; }
  }

  async function liberar(id, inicio, avisar) {
    try {
      const j = await (await fetch('/api/produto?acao=liberar&produto=' + S.produto + '&id=' + encodeURIComponent(id))).json();
      if (j.pago && j.conteudo) {
        clearInterval(st.timer); lsGravar(id); st.conteudo = j.conteudo; st.fase = 'pago'; st.q = j.conteudo.questoes; st.i = 0; st.resp = [];
        corpo().innerHTML = `<div class="sx-box"><p style="margin:0">✅ <b>Simulado liberado!</b> São ${st.q.length} questões. Cada uma mostra a explicação.</p><button class="sx-btn" id="sx-comecar">Começar o simulado ➜</button></div>`;
        corpo().querySelector('#sx-comecar').onclick = () => pintar();
        return;
      }
      if (inicio) { lsGravar(''); pintar(); return; }
      if (avisar) { const e = app.querySelector('#sx-esp'); if (e) e.textContent = '⏳ Ainda não chegou. Se já pagou, espere uns segundos que libera sozinho.'; }
    } catch (e) { if (inicio) pintar(); }
  }

  function carregarScript(src, global) {
    if (window[global]) return Promise.resolve();
    return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => erro(new Error('Não consegui carregar o gerador de PDF.')); document.head.appendChild(s); });
  }
  // 📄 PDF do treinamento: capa com nome e nota · apostila · as 30 questões com gabarito comentado
  async function baixarPdf(bt, nota, n, tot) {
    const txt = bt.textContent; bt.disabled = true; bt.textContent = '⏳ Montando o PDF…';
    try {
      await carregarScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'jspdf');
      const c = st.conteudo, pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 180, X = 15; let y = 18;
      const limpa = (t) => String(t).replace(/[^\u0000-\u00ff\u2013\u2014\u2022\u201c\u201d\u2018\u2019]/g, '').replace(/\s+/g, ' ').trim();
      const linha = (t, tam, cor, neg, rec) => { pdf.setFont('helvetica', neg ? 'bold' : 'normal'); pdf.setFontSize(tam); pdf.setTextColor(...(cor || [26, 26, 26]));
        pdf.splitTextToSize(limpa(t), L - (rec || 0)).forEach((l) => { if (y > 280) { pdf.addPage(); y = 18; } pdf.text(l, X + (rec || 0), y); y += tam * 0.47; }); };
      // capa
      pdf.setFillColor(15, 45, 26); pdf.rect(0, 0, 210, 297, 'F'); pdf.setTextColor(163, 230, 53); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(13); pdf.text('TR ALIENÍGENA · TREINAMENTO DO CAMINHONEIRO', X, 40);
      pdf.setTextColor(255, 255, 255); pdf.setFontSize(26); pdf.splitTextToSize(limpa(c.titulo), L).forEach((l, i) => pdf.text(l, X, 70 + i * 12));
      pdf.setFontSize(13); pdf.setFont('helvetica', 'normal'); pdf.text('Aluno: ' + limpa(st.nome || 'Motorista'), X, 120); pdf.text('Nota no simulado: ' + String(nota).replace('.', ',') + '  (' + n + ' acertos de ' + tot + ')', X, 130);
      pdf.text('Data: ' + new Date().toLocaleDateString('pt-BR'), X, 140); pdf.setFontSize(10); pdf.text('tralienigena.com.br · BR-222, KM 222 · Sobral-CE', X, 280);
      // apostila
      pdf.addPage(); y = 20;
      linha('PARTE 1 · O QUE VOCÊ PRECISA SABER', 15, [15, 45, 26], true); y += 3;
      (c.apostila || []).forEach((sec) => { if (y > 255) { pdf.addPage(); y = 20; } y += 2; linha(sec.t, 12.5, [28, 110, 58], true); y += 1;
        sec.p.forEach((p) => { linha('•  ' + p, 10.5, [40, 40, 40], false, 2); y += 1.2; }); y += 2; });
      // questões
      if (y > 200) { pdf.addPage(); y = 20; } else y += 8;
      linha('PARTE 2 · AS 30 QUESTÕES COM GABARITO COMENTADO', 15, [15, 45, 26], true); y += 4;
      c.questoes.forEach((q, k) => {
        if (y > 245) { pdf.addPage(); y = 20; }
        linha((k + 1) + '. ' + q.p + (q.d ? ' [' + q.d + ']' : ''), 11, null, true); y += 0.5;
        q.a.forEach((a, i) => linha('   ' + String.fromCharCode(65 + i) + ') ' + a + (i === q.c ? '   (CERTA)' : ''), 10, i === q.c ? [23, 128, 58] : [70, 70, 70], i === q.c));
        y += 0.5; linha('Por quê: ' + q.e, 9.5, [80, 80, 80]); y += 3.5;
      });
      y += 3; linha((c.fonte || 'Conteúdo educativo da TR Alienígena.') + ' Versão ' + c.versao + '.', 8.5, [120, 120, 120]);
      const tp = pdf.getNumberOfPages(); for (let i = 2; i <= tp; i++) { pdf.setPage(i); pdf.setFontSize(8); pdf.setTextColor(140, 140, 140); pdf.text('TR Alienígena · ' + limpa(c.titulo) + ' · página ' + i + ' de ' + tp, X, 290); }
      pdf.save(S.arquivo);
      bt.textContent = '✅ PDF baixado';
    } catch (e) { bt.textContent = '⚠️ ' + e.message; }
    setTimeout(() => { bt.disabled = false; bt.textContent = txt; }, 4000);
  }

  const id = lsLer();
  if (id) liberar(id, true); else pintar();
}
