// 📄 CURRÍCULO DE MOTORISTA PRONTO — R$ 9,90
// O motorista preenche (ou manda o currículo antigo) → a IA monta → vê a PRÉVIA com marca d'água → paga no Pix → baixa o PDF.
// Nada fica guardado no servidor: os dados ficam só no celular dele (e somem quando ele fecha a página).
import { gerarLinkWhatsapp } from '../services/whatsapp.service.js';

const WHATS_TRA = '5588981363953';
const PRECO = 'R$ 9,90';
const VEICULOS = ['Toco', 'Truck', 'Carreta', 'Bitrem', 'Rodotrem', 'Baú', 'Graneleiro', 'Tanque', 'Caçamba', 'Munck', 'Prancha', 'Boiadeiro', 'Ônibus', 'Van'];
const CNHS = ['A', 'B', 'C', 'D', 'E'];

const st = { cv: null, foto: '', arquivo: null, pix: null, pago: false, timer: null, modo: 'novo' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.cv-pag{max-width:760px;margin:0 auto;padding:18px 14px 60px;font-family:inherit}
.cv-topo{background:linear-gradient(135deg,var(--cor-primaria-escura,#0f2d1a),var(--cor-primaria,#1c6e3a));color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:16px}
.cv-topo h1{margin:0 0 6px;font-size:1.6rem;line-height:1.15}
.cv-topo p{margin:0;opacity:.92}
.cv-preco{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.cv-passos{display:flex;gap:8px;margin:0 0 16px;flex-wrap:wrap}
.cv-passos span{flex:1;min-width:120px;background:#fff;border-radius:10px;padding:8px 10px;font-size:.85rem;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.cv-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.cv-box h2{font-size:1.05rem;margin:0 0 10px}
.cv-box label{display:block;font-size:.85rem;font-weight:600;margin:10px 0 4px}
.cv-box input[type=text],.cv-box input[type=tel],.cv-box input[type=email],.cv-box textarea{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:10px;font:inherit}
.cv-box textarea{min-height:80px;resize:vertical}
.cv-chips{display:flex;flex-wrap:wrap;gap:6px}
.cv-chips label{display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:500;background:#f1f4f1;border-radius:999px;padding:7px 12px;cursor:pointer}
.cv-chips input{accent-color:var(--cor-primaria,#1c6e3a)}
.cv-exp{border:1px dashed #cfd6cf;border-radius:10px;padding:10px;margin-top:8px}
.cv-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:var(--cor-primaria,#1c6e3a);color:#fff;margin-top:12px}
.cv-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}
.cv-btn:disabled{opacity:.6}
.cv-aviso{font-size:.8rem;color:#555;margin-top:8px}
.cv-erro{background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px}
.cv-folha{position:relative;background:#fff;color:#1a1a1a;width:100%;max-width:700px;margin:0 auto;box-shadow:0 2px 10px rgba(0,0,0,.15);font-size:13px;line-height:1.45;overflow:hidden}
.cv-folha .cab{display:flex;gap:16px;align-items:center;background:#0f2d1a;color:#fff;padding:20px}
.cv-folha .cab img{width:110px;height:110px;border-radius:50%;object-fit:cover;border:4px solid #a3e635;flex:none}
.cv-folha .cab h3{margin:0;font-size:22px;letter-spacing:.3px}
.cv-folha .cab .tit{color:#a3e635;font-weight:700;margin:2px 0 6px}
.cv-folha .cab .ct{font-size:12px;opacity:.9}
.cv-folha .corpo{padding:16px 20px 26px}
.cv-folha h4{margin:14px 0 6px;font-size:12px;letter-spacing:1px;color:#1c6e3a;border-bottom:2px solid #a3e635;padding-bottom:3px}
.cv-folha ul{margin:4px 0 0 18px;padding:0}
.cv-folha .exp{margin-top:8px}
.cv-folha .exp b{display:block}
.cv-folha .exp small{color:#666}
.cv-folha .rod{text-align:center;font-size:10px;color:#999;padding:0 0 10px}
.cv-marca{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-around;align-items:center;overflow:hidden}
.cv-marca span{transform:rotate(-30deg);font-size:30px;font-weight:900;color:rgba(200,30,30,.18);white-space:nowrap;letter-spacing:1px}
.cv-marca img{position:absolute;top:50%;left:50%;width:72%;max-width:460px;transform:translate(-50%,-50%) rotate(-12deg);opacity:.22}
.cv-arqs{display:flex;gap:8px;flex-wrap:wrap}
.cv-arqs label{flex:1;min-width:140px;margin:0;text-align:center;background:#e9efe9;border-radius:12px;padding:12px;font-weight:700;cursor:pointer}
.cv-arqs input{display:none}
.cv-ok{font-size:.85rem;color:#1c6e3a;font-weight:700;margin-top:6px}
.cv-modos{display:flex;gap:8px;margin:0 0 14px}
.cv-modos button{flex:1;border:2px solid #cfd6cf;background:#fff;border-radius:14px;padding:12px 8px;font:inherit;font-weight:800;cursor:pointer;color:#1a1a1a}
.cv-modos button small{display:block;font-weight:500;font-size:.78rem;color:#555;margin-top:2px}
.cv-modos button.on{border-color:var(--cor-primaria,#1c6e3a);background:#eaf6ec}
.cv-pix{text-align:center}
.cv-pix img{width:230px;height:230px}
.cv-pix textarea{font-size:.75rem;min-height:70px}
@media (max-width:520px){.cv-folha .cab{flex-direction:column;text-align:center}.cv-folha{font-size:12px}}
`;

function chips(nome, lista) {
  return `<div class="cv-chips">${lista.map((v) => `<label><input type="checkbox" name="${nome}" value="${esc(v)}"> ${esc(v)}</label>`).join('')}</div>`;
}
function blocoExp(i) {
  return `<div class="cv-exp" data-exp="${i}">
    <label>Empresa</label><input type="text" name="exp_empresa" placeholder="Ex.: Transportes São José">
    <label>Função</label><input type="text" name="exp_cargo" placeholder="Ex.: Motorista de carreta">
    <label>Tempo (de quando até quando)</label><input type="text" name="exp_periodo" placeholder="Ex.: 2019 a 2024">
    <label>O que fazia</label><textarea name="exp_atividades" placeholder="Ex.: rodava CE–SP com carga seca, fazia entrega em supermercado"></textarea>
  </div>`;
}

export function renderCurriculo(container) {
  clearInterval(st.timer);
  Object.assign(st, { cv: null, foto: '', arquivo: null, pix: null, pago: false, modo: 'novo' });
  container.innerHTML = `
  <style>${CSS}</style>
  <section class="cv-pag">
    <div class="cv-topo">
      <h1>📄 Currículo de motorista pronto</h1>
      <p>Monta um currículo novo ou conserta o teu: troca empresa, atualiza a CNH, muda a foto. Fica pronto em poucos minutos e tu vê como ficou antes de pagar.</p>
      <span class="cv-preco">${PRECO} no Pix</span>
    </div>
    <div class="cv-modos"><button type="button" data-modo="novo" class="on">🆕 Fazer currículo novo<small>preenche teus dados</small></button><button type="button" data-modo="consertar">🔧 Consertar meu currículo<small>manda o teu e diz o que mudar</small></button></div>
    <div class="cv-passos"><span>1️⃣ Preenche ou manda o teu currículo</span><span>2️⃣ Vê a prévia pronta</span><span>3️⃣ Paga ${PRECO} no Pix</span><span>4️⃣ Baixa o PDF</span></div>
    <div id="cv-etapa"></div>
    <div id="cv-res"></div>
  </section>`;
  etapaForm(container);
}

function etapaForm(container) {
  const el = container.querySelector('#cv-etapa');
  el.innerHTML = `
  <form id="cv-form">
    <div class="cv-box">
      <h2 id="cv-arq-tit">📎 Já tem currículo? (opcional)</h2>
      <p class="cv-aviso" style="margin:0 0 6px" id="cv-arq-txt">Manda a foto ou o PDF que a gente aproveita e corrige. Pode preencher só o que faltar.</p>
      <div class="cv-arqs"><label>📷 Tirar foto do currículo<input type="file" class="cv-arq" accept="image/*" capture="environment"></label><label>📁 Escolher foto ou PDF<input type="file" class="cv-arq" accept="image/*,application/pdf"></label></div>
      <div class="cv-ok" id="cv-arq-ok"></div>
    </div>
    <div class="cv-box" data-so="consertar" style="display:none">
      <h2>✍️ O que tu quer mudar?</h2>
      <p class="cv-aviso" style="margin:0 0 6px">Escreve do teu jeito, uma coisa por linha.</p>
      <textarea name="pedido" style="min-height:140px" placeholder="Ex.:&#10;Tirar a empresa Transportes X (2015 a 2017)&#10;Colocar a Transportadora Y, motorista de carreta, de 2023 até hoje&#10;Minha CNH agora é E&#10;Trocar o telefone pra (88) 9 9999-9999&#10;Trocar a foto pela nova"></textarea>
      <label>📷 Foto nova (só se quiser trocar ou colocar foto)</label>
      <div class="cv-arqs"><label>🤳 Tirar selfie agora<input type="file" class="cv-foto" accept="image/*" capture="user"></label><label>📁 Escolher da galeria<input type="file" class="cv-foto" accept="image/*"></label></div>
      <div class="cv-ok cv-foto-ok"></div>
    </div>
    <div class="cv-box" data-so="novo">
      <h2>🙋 Teus dados</h2>
      <label>Nome completo</label><input type="text" name="nome" autocomplete="name">
      <label>Cidade / Estado</label><input type="text" name="cidade" placeholder="Ex.: Sobral-CE">
      <label>WhatsApp</label><input type="tel" name="telefone" placeholder="(88) 9 9999-9999">
      <label>E-mail (se tiver)</label><input type="email" name="email">
      <label>Idade (se quiser colocar)</label><input type="text" name="idade" inputmode="numeric">
      <label>📷 Tua foto pro currículo (de frente, rosto bem visível)</label>
      <div class="cv-arqs"><label>🤳 Tirar selfie agora<input type="file" class="cv-foto" accept="image/*" capture="user"></label><label>📁 Escolher da galeria<input type="file" class="cv-foto" accept="image/*"></label></div>
      <div class="cv-ok cv-foto-ok"></div>
    </div>
    <div class="cv-box" data-so="novo">
      <h2>🚚 Habilitação e veículos</h2>
      <label>CNH (marque a tua categoria)</label>${chips('cnh', CNHS)}
      <label>Cursos (MOPP, direção defensiva, operador de munck…)</label><input type="text" name="cursos">
      <label>Veículos que dirige</label>${chips('veiculos', VEICULOS)}
      <label>Rotas que conhece</label><input type="text" name="rotas" placeholder="Ex.: BR-222, BR-116, Nordeste–Sudeste">
      <label>Disponível pra viajar?</label>${chips('viajar', ['Sim, viagens longas', 'Só viagens curtas', 'Só na cidade'])}
      <label>Função que procura</label><input type="text" name="cargo" placeholder="Ex.: Motorista carreteiro">
    </div>
    <div class="cv-box" data-so="novo">
      <h2>💼 Experiências</h2>
      <div id="cv-exps">${blocoExp(0)}</div>
      <button type="button" class="cv-btn sec" id="cv-mais">➕ Adicionar outra empresa</button>
      <label>Mais alguma coisa? (referência, mecânica básica, outra informação)</label><textarea name="extras"></textarea>
    </div>
    <div class="cv-box">
      <label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="cv-lgpd" required> Autorizo usar esses dados só pra montar o meu currículo. Nada fica guardado no site.</label>
      <button class="cv-btn" type="submit">✨ Montar meu currículo</button>
      <div id="cv-msg"></div>
    </div>
  </form>`;
  let n = 1;
  el.querySelector('#cv-mais').onclick = () => { if (n < 5) el.querySelector('#cv-exps').insertAdjacentHTML('beforeend', blocoExp(n++)); };
  el.querySelectorAll('.cv-foto').forEach((inp) => { inp.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; st.foto = await fotoQuadrada(f); el.querySelectorAll('.cv-foto-ok').forEach((o) => { o.innerHTML = `✅ Foto pronta <img src="${st.foto}" style="width:44px;height:44px;border-radius:50%;vertical-align:middle;margin-left:6px">`; }); }; });
  const pag = el.closest('.cv-pag');
  const trocarModo = (m) => {
    st.modo = m;
    pag.querySelectorAll('.cv-modos button').forEach((b) => b.classList.toggle('on', b.dataset.modo === m));
    el.querySelectorAll('[data-so]').forEach((b) => { b.style.display = b.dataset.so === m ? '' : 'none'; });
    el.querySelector('#cv-arq-tit').textContent = m === 'consertar' ? '📎 Manda o teu currículo' : '📎 Já tem currículo? (opcional)';
    el.querySelector('#cv-arq-txt').textContent = m === 'consertar' ? 'Tira uma foto bem nítida (a folha toda, sem cortar) ou escolhe o PDF.' : 'Manda a foto ou o PDF que a gente aproveita e corrige. Pode preencher só o que faltar.';
    el.querySelector('button[type=submit]').textContent = m === 'consertar' ? '🔧 Consertar meu currículo' : '✨ Montar meu currículo';
  };
  pag.querySelectorAll('.cv-modos button').forEach((b) => { b.onclick = () => { if (pag.querySelector('#cv-etapa').style.display !== 'none') trocarModo(b.dataset.modo); }; });
  el.querySelectorAll('.cv-arq').forEach((inp) => { inp.onchange = async (e) => {
    const f = e.target.files[0]; st.arquivo = null; const ok = el.querySelector('#cv-arq-ok'); ok.textContent = ''; if (!f) return;
    if (f.type === 'application/pdf') { if (f.size > 4.5e6) return alert('PDF grande demais (máximo 4 MB).'); st.arquivo = { tipo: f.type, base64: await base64(f) }; }
    else st.arquivo = { tipo: 'image/jpeg', base64: (await imagemReduzida(f, 1600)).split(',')[1] };
    ok.textContent = '✅ Currículo antigo recebido: ' + f.name;
  }; });
  el.querySelector('#cv-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), msg = el.querySelector('#cv-msg'), bt = e.target.querySelector('button[type=submit]');
    const pedido = String(fd.get('pedido') || '').trim();
    if (st.modo === 'consertar') {
      if (!st.arquivo) { msg.innerHTML = '<div class="cv-erro">⚠️ Manda a foto ou o PDF do teu currículo lá em cima.</div>'; return; }
      if (!pedido && !st.foto) { msg.innerHTML = '<div class="cv-erro">⚠️ Escreve o que tu quer mudar no currículo.</div>'; return; }
    }
    const dados = st.modo === 'consertar' ? {} : {
      nome: fd.get('nome'), cidade: fd.get('cidade'), telefone: fd.get('telefone'), email: fd.get('email'), idade: fd.get('idade'),
      cnh: fd.getAll('cnh').join(', '), cursos: fd.get('cursos'), veiculos: fd.getAll('veiculos').join(', '), rotas: fd.get('rotas'),
      disponibilidade: fd.getAll('viajar').join(', '), funcao_que_procura: fd.get('cargo'), extras: fd.get('extras'),
      experiencias: [...el.querySelectorAll('.cv-exp')].map((b) => ({
        empresa: b.querySelector('[name=exp_empresa]').value, cargo: b.querySelector('[name=exp_cargo]').value,
        periodo: b.querySelector('[name=exp_periodo]').value, atividades: b.querySelector('[name=exp_atividades]').value,
      })).filter((x) => x.empresa || x.cargo || x.atividades),
    };
    bt.disabled = true; bt.textContent = st.modo === 'consertar' ? '⏳ Consertando teu currículo… (uns 20 segundos)' : '⏳ Montando teu currículo… (uns 20 segundos)'; msg.innerHTML = '';
    try {
      const r = await fetch('/api/curriculo-gerar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(st.modo === 'consertar' ? { modo: 'consertar', pedido, arquivo: st.arquivo, fotoNova: !!st.foto } : { dados, arquivo: st.arquivo }) });
      const j = await r.json();
      if (!r.ok || !j.cv) throw new Error(j.erro || 'Não deu certo agora.');
      st.cv = j.cv; if (!st.cv.email && dados.email) st.cv.email = dados.email;
      etapaPrevia(document.querySelector('.cv-pag'));
    } catch (err) {
      msg.innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`; bt.disabled = false; bt.textContent = st.modo === 'consertar' ? '🔧 Consertar meu currículo' : '✨ Montar meu currículo';
    }
  };
}

function folha(cv, comMarca) {
  const L = (a) => (Array.isArray(a) ? a : String(a || '').split(/[,;]\s*/)).map((x) => String(x || '').trim()).filter(Boolean);
  const sec = (t, h) => (h ? `<h4>${t}</h4>${h}` : '');
  const exps = (cv.experiencias || []).filter((x) => x && (x.empresa || x.cargo)).map((x) => `<div class="exp"><b>${esc(x.empresa)}${x.cargo ? ' · ' + esc(x.cargo) : ''}</b>${x.periodo ? `<small>${esc(x.periodo)}</small>` : ''}${L(x.atividades).length ? `<ul>${L(x.atividades).map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}</div>`).join('');
  const contato = [cv.cidade, cv.telefone, cv.email, cv.idade ? cv.idade + (/\d$/.test(cv.idade) ? ' anos' : '') : ''].filter(Boolean).map(esc).join(' · ');
  const foto = st.foto || 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#1c6e3a"/><circle cx="50" cy="38" r="18" fill="#a3e635"/><rect x="22" y="62" width="56" height="30" rx="15" fill="#a3e635"/></svg>');
  return `<div class="cv-folha" id="cv-folha">
    <div class="cab">${st.foto || st.modo !== 'consertar' ? `<img src="${foto}" alt="">` : ''}<div><h3>${esc(cv.nome || '')}</h3><div class="tit">${esc(cv.titulo || '')}</div><div class="ct">${contato}</div></div></div>
    <div class="corpo">
      ${sec('OBJETIVO', cv.objetivo ? `<p style="margin:0">${esc(cv.objetivo)}</p>` : '')}
      ${sec('HABILITAÇÃO E CURSOS', [cv.cnh ? 'CNH ' + esc(String(cv.cnh).replace(/^CNH\s*/i, '')) : '', ...L(cv.cursos).map(esc)].filter(Boolean).length ? `<p style="margin:0">${[cv.cnh ? 'CNH ' + esc(String(cv.cnh).replace(/^CNH\s*/i, '')) : '', ...L(cv.cursos).map(esc)].filter(Boolean).join(' · ')}</p>` : '')}
      ${sec('VEÍCULOS', L(cv.veiculos).length ? `<p style="margin:0">${L(cv.veiculos).map(esc).join(', ')}</p>` : '')}
      ${sec('EXPERIÊNCIA', exps)}
      ${sec('ROTAS QUE CONHECE', cv.rotas ? `<p style="margin:0">${esc(cv.rotas)}</p>` : '')}
      ${sec('DISPONIBILIDADE', cv.disponibilidade ? `<p style="margin:0">${esc(cv.disponibilidade)}</p>` : '')}
      ${sec('INFORMAÇÕES ADICIONAIS', L(cv.extras).length ? `<ul>${L(cv.extras).map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '')}
    </div>
    <div class="rod">feito na TRA · tralienigena.com.br</div>
    ${comMarca ? `<div class="cv-marca"><img src="/images/et-tra-marca.png" alt="">${'<span>REPRODUÇÃO PROIBIDA · TR ALIENÍGENA</span>'.repeat(7)}</div>` : ''}
  </div>`;
}

function etapaPrevia(pag) {
  pag.querySelector('#cv-etapa').style.display = 'none';
  const el = pag.querySelector('#cv-res');
  window.scrollTo(0, 0);
  el.innerHTML = `
    <div class="cv-box"><h2>👀 Olha como ficou</h2><p class="cv-aviso" style="margin:0">Essa é a prévia. Depois do Pix, a marca d'água some e tu baixa o PDF.</p></div>
    ${folha(st.cv, true)}
    <div class="cv-box" style="margin-top:14px">
      <button class="cv-btn" id="cv-pagar">💳 Pagar ${PRECO} no Pix e baixar</button>
      <button class="cv-btn sec" id="cv-voltar">✏️ ${st.modo === 'consertar' ? 'Pedir outra mudança' : 'Corrigir meus dados'}</button>
      <div id="cv-pixbox"></div>
    </div>`;
  el.querySelector('#cv-voltar').onclick = () => { clearInterval(st.timer); el.innerHTML = ''; const f = pag.querySelector('#cv-etapa'); f.style.display = ''; const b = f.querySelector('button[type=submit]'); b.disabled = false; b.textContent = st.modo === 'consertar' ? '🔧 Consertar meu currículo' : '✨ Montar meu currículo'; window.scrollTo(0, 0); };
  el.querySelector('#cv-pagar').onclick = async (e) => {
    const bt = e.target, box = el.querySelector('#cv-pixbox');
    bt.disabled = true; bt.textContent = '⏳ Gerando o Pix…';
    try {
      const r = await fetch('/api/curriculo-pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: st.cv.email, nome: st.cv.nome }) });
      const j = await r.json();
      if (!r.ok || !j.id) throw new Error(j.erro || 'Não deu certo agora.');
      st.pix = j; bt.style.display = 'none';
      box.innerHTML = `<div class="cv-pix"><h2>📲 Paga no Pix</h2>
        ${j.qr ? `<img src="data:image/png;base64,${j.qr}" alt="QR Code do Pix">` : ''}
        <label>Pix copia e cola</label><textarea readonly>${esc(j.copiaecola)}</textarea>
        <button class="cv-btn sec" id="cv-copiar">📋 Copiar código do Pix</button>
        <p class="cv-aviso" id="cv-espera">⏳ Esperando o pagamento… Assim que cair, o teu currículo libera aqui sozinho (não fecha a página).</p></div>`;
      box.querySelector('#cv-copiar').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(j.copiaecola); box.querySelector('#cv-copiar').textContent = '✅ Copiado! Cola no app do teu banco'; };
      let voltas = 0;
      st.timer = setInterval(async () => {
        if (++voltas > 200) return clearInterval(st.timer);
        try { const s = await (await fetch('/api/curriculo-status?id=' + encodeURIComponent(j.id))).json(); if (s.pago) { clearInterval(st.timer); st.pago = true; etapaPago(pag); } } catch (err) {}
      }, 4000);
    } catch (err) {
      bt.disabled = false; bt.textContent = `💳 Pagar ${PRECO} no Pix e baixar`; box.innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`;
    }
  };
}

function etapaPago(pag) {
  const el = pag.querySelector('#cv-res');
  window.scrollTo(0, 0);
  const msgZap = 'Olá! Fiz meu currículo no site da TRA e quero saber das vagas.';
  el.innerHTML = `
    <div class="cv-box"><h2>✅ Pagamento confirmado!</h2><p class="cv-aviso" style="margin:0">Baixa o PDF agora e guarda no celular. Ele não fica salvo no site.</p></div>
    ${folha(st.cv, false)}
    <div class="cv-box" style="margin-top:14px">
      <button class="cv-btn" id="cv-pdf">⬇️ Baixar meu currículo em PDF</button>
      <a class="cv-btn sec" style="text-align:center;text-decoration:none" href="/vagas">💼 Ver as vagas pra motorista</a>
      <a class="cv-btn sec" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="${gerarLinkWhatsapp(WHATS_TRA, msgZap)}">💬 Falar com a TRA no WhatsApp</a>
    </div>`;
  el.querySelector('#cv-pdf').onclick = async (e) => {
    const bt = e.target; bt.disabled = true; bt.textContent = '⏳ Gerando o PDF…';
    try {
      await carregarScript('https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js');
      const nome = 'Curriculo ' + String(st.cv.nome || 'motorista').trim();
      await window.html2pdf().set({ margin: 0, filename: nome + '.pdf', image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(el.querySelector('#cv-folha')).save();
      bt.textContent = '✅ PDF baixado! (toca de novo se precisar)';
    } catch (err) { bt.textContent = '⚠️ Não baixou. Toca de novo'; }
    bt.disabled = false;
  };
}

function carregarScript(src) {
  if (window.html2pdf) return Promise.resolve();
  return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
}
function base64(f) { return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(f); }); }
function carregarImg(f) { return new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = URL.createObjectURL(f); }); }
async function imagemReduzida(f, max) {
  const i = await carregarImg(f), k = Math.min(1, max / Math.max(i.width, i.height));
  const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
}
async function fotoQuadrada(f) {
  const i = await carregarImg(f), lado = Math.min(i.width, i.height);
  const c = document.createElement('canvas'); c.width = c.height = 500;
  c.getContext('2d').drawImage(i, (i.width - lado) / 2, Math.max(0, (i.height - lado) / 2 - lado * 0.08), lado, lado, 0, 0, 500, 500);
  return c.toDataURL('image/jpeg', 0.88);
}
