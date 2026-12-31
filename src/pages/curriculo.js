// 📄 CURRÍCULO DE MOTORISTA PRONTO — R$ 9,90
// O motorista preenche (ou manda o currículo antigo) → a IA monta → vê a PRÉVIA com marca d'água → paga no Pix → baixa o PDF.
// Nada fica guardado no servidor: os dados ficam só no celular dele (e somem quando ele fecha a página).
import { gerarLinkWhatsapp } from '../services/whatsapp.service.js';
import { mostrarCupomLoja } from '../components/cupom-loja.js';
import { buscarVagas, buscarOutrasVagas } from '../services/vagas.service.js';

const WHATS_TRA = '5588981363953';
const PRECO = 'R$ 9,90';
const PRECO_TURBO = 'R$ 11,89'; // 9,90 + 1,99 (currículo turbinado)
const EXTRA_TURBO = 'R$ 1,99';
const AREAS = { motorista: '🚛 Motorista', ajudante: '💪 Ajudante', operador: '🚜 Operador de máquina', outra: '📝 Outra função' };
const MAQUINAS = ['Retroescavadeira', 'Pá carregadeira', 'Escavadeira', 'Motoniveladora', 'Rolo compactador', 'Trator', 'Empilhadeira', 'Munck', 'Guindaste', 'Colheitadeira', 'Bobcat'];
const TAREFAS_AJ = ['Carga e descarga', 'Entrega na cidade', 'Viagem com motorista', 'Mudança', 'Material de construção', 'Bebidas', 'Supermercado / atacado', 'Conferência de mercadoria', 'Amarração e lona'];
const CNHS_OPC = ['Não tenho', 'A', 'B', 'C', 'D', 'E'];
const VEICULOS = ['Toco', 'Truck', 'Carreta', 'Bitrem', 'Rodotrem', 'Baú', 'Graneleiro', 'Tanque', 'Caçamba', 'Munck', 'Prancha', 'Boiadeiro', 'Ônibus', 'Van'];
const CNHS = ['A', 'B', 'C', 'D', 'E'];

const st = { cv: null, foto: '', arquivo: null, pix: null, pago: false, timer: null, modo: 'novo', area: 'motorista', turbo: false, cvSimples: null };
// 💾 Rascunho salvo SÓ no celular do cliente (localStorage): se cair a internet ou fechar a página, nada se perde.
const RASC = 'tra_curriculo_rascunho_v1';
const RASC_DIAS = 7; // 24/12 (Júlio): o currículo pago fica 7 dias no celular, só pra baixar (sem editar)
function rascLer() {
  try { const r = JSON.parse(localStorage.getItem(RASC) || 'null'); if (r && Date.now() - (r.pagoEm || r.em || 0) < RASC_DIAS * 864e5) return r; } catch (e) {}
  return null;
}
function rascSalvar(parcial) {
  const r = Object.assign(rascLer() || {}, parcial, { em: Date.now() });
  try { localStorage.setItem(RASC, JSON.stringify(r)); return; } catch (e) {}
  try { delete r.arquivo; localStorage.setItem(RASC, JSON.stringify(r)); } catch (e) {} // arquivo grande demais: guarda o resto
}
function rascApagar() { try { localStorage.removeItem(RASC); } catch (e) {} }
// 📄 25/12 (Júlio): CURRÍCULOS PRONTOS (pagos) ficam numa lista neste celular por 7 dias, cada um com Abrir PDF e WhatsApp.
// Assim dá pra fazer vários no mesmo celular (o teu e o de um colega): o pago sai do rascunho e o formulário fica livre.
const PAGOS = 'tra_curriculo_pagos_v1';
function pagosLer() { try { const L = JSON.parse(localStorage.getItem(PAGOS) || '[]'); return (Array.isArray(L) ? L : []).filter((x) => x && x.cv && Date.now() - (x.pagoEm || 0) < RASC_DIAS * 864e5); } catch (e) { return []; } }
function pagosGuardar(L) { L = L.slice(0, 12); for (let i = 0; i < 3; i++) { try { localStorage.setItem(PAGOS, JSON.stringify(L)); return true; } catch (e) { L = L.map((x, k) => (k >= L.length - 1 - i ? Object.assign({}, x, { foto: '' }) : x)); } } return false; }
function pagosAdd(item) { const L = pagosLer().filter((x) => x.id !== item.id); L.unshift(item); pagosGuardar(L); }
function pagosMigrar() { const r = rascLer(); if (r && r.pago && r.cv) { pagosAdd({ id: (r.pix && r.pix.id) || String(r.pagoEm || Date.now()), nome: r.cv.nome || '', cv: r.cv, foto: r.foto || '', pagoEm: r.pagoEm || Date.now() }); rascApagar(); } }
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.cv-pag{max-width:760px;margin:0 auto;padding:18px 14px 60px;font-family:inherit}
.cv-topo{background:linear-gradient(135deg,var(--cor-primaria-escura,#0f2d1a),var(--cor-primaria,#1c6e3a));color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:16px}
.cv-topo h1{margin:0 0 6px;font-size:1.5rem;line-height:1.2}
.cv-cta{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:900;font-size:1.05rem;border:0;border-radius:999px;padding:10px 20px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.25)}
.cv-topo p{margin:0;opacity:.92}
.cv-preco{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.cv-passos{display:flex;gap:6px;margin:0 0 14px;flex-wrap:wrap}
.cv-passos span{flex:1;min-width:120px;background:#fff;border-radius:8px;padding:5px 8px;font-size:.78rem;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.cv-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.cv-box h2{font-size:1.05rem;margin:0 0 10px}
.cv-box label{display:block;font-size:.85rem;font-weight:600;margin:10px 0 4px}
.cv-box input[type=text],.cv-box input[type=tel],.cv-box input[type=email],.cv-box textarea{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:10px;font:inherit}
.cv-box textarea{min-height:80px;resize:vertical}
.cv-chips{display:flex;flex-wrap:wrap;gap:6px}
.cv-chips label{display:inline-flex;align-items:center;gap:6px;margin:0;white-space:nowrap;font-weight:500;background:#f1f4f1;border-radius:999px;padding:7px 12px;cursor:pointer}
.cv-chips input{accent-color:var(--cor-primaria,#1c6e3a)}
.cv-exp{border:1px dashed #cfd6cf;border-radius:10px;padding:10px;margin-top:8px}
.cv-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:var(--cor-primaria,#1c6e3a);color:#fff;margin-top:12px}
.cv-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}
.cv-btn:disabled{opacity:.6}
.cv-aviso{font-size:.8rem;color:#555;margin-top:8px}
.cv-erro{background:#fde8e8;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px}
.cv-folha{position:relative;background:#fff;color:#222;width:100%;max-width:700px;margin:0 auto;box-shadow:0 2px 10px rgba(0,0,0,.15);font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.45;overflow:hidden}
.cv-folha .onda{position:absolute;pointer-events:none}
.cv-folha .onda.o1{top:-10px;right:-10px;width:62%}
.cv-folha .onda.o2{bottom:-10px;right:-10px;width:42%;transform:rotate(180deg)}
.cv-folha .cab{position:relative;display:flex;gap:16px;align-items:flex-start;justify-content:space-between;padding:26px 28px 6px}
.cv-folha .cab h3{margin:0;font-family:'Arial Black','Segoe UI Black',Arial,sans-serif;font-weight:900;font-size:clamp(24px,7vw,40px);line-height:1.05;letter-spacing:1px;color:#111;text-transform:uppercase;overflow-wrap:break-word}
.cv-folha .cab .tit{color:#555;font-weight:700;margin:6px 0 4px;font-size:13px}
.cv-folha .cab .ct{font-size:12px;color:#333;line-height:1.6}
.cv-folha .cab img{width:30%;max-width:170px;aspect-ratio:5/6;border-radius:12px;object-fit:cover;flex:none;position:relative}
.cv-folha .corpo{position:relative;padding:4px 28px 26px}
.cv-folha h4{margin:16px 0 6px;font-size:13px;font-weight:900;letter-spacing:1px;color:#1a1a1a;background:#cbc6bf;border-radius:7px;padding:5px 12px}
.cv-folha .tx{margin:0 4px}
.cv-folha ul{margin:2px 0 0 20px;padding:0}
.cv-folha .exp{margin:8px 4px 0}
.cv-folha .exp .emp{font-weight:900;font-size:14px;color:#111}
.cv-folha .exp .lin{margin:2px 0 0 16px}
.cv-folha .exp .ativ{display:flex;gap:10px;margin:2px 0 0 16px}
.cv-folha .exp .ativ ul{margin:0 0 0 16px}
.cv-folha .rod{position:relative;text-align:center;font-size:10px;color:#888;padding:0 0 10px;border-top:1px solid #e5e5e5;margin:0 28px;padding-top:6px}
.cv-marca{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-around;align-items:center;overflow:hidden}
.cv-marca span{transform:rotate(-30deg);font-size:30px;font-weight:900;color:rgba(200,30,30,.18);white-space:nowrap;letter-spacing:1px}
.cv-marca img{position:absolute;top:50%;left:50%;width:72%;max-width:460px;transform:translate(-50%,-50%) rotate(-12deg);opacity:.22}
.cv-arqs{display:flex;gap:8px;flex-wrap:wrap}
.cv-arqs label{flex:1;min-width:130px;margin:0;text-align:center;background:#e9efe9;border-radius:8px;padding:8px;font-size:.88rem;font-weight:600;cursor:pointer}
.cv-arqs input{display:none}
.cv-ok{font-size:.85rem;color:#1c6e3a;font-weight:700;margin-top:6px}
.cv-modos{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.cv-modos button{flex:0 1 auto;border:1.5px solid #cfd6cf;background:#fff;border-radius:8px;padding:6px 12px;font:inherit;font-size:.88rem;font-weight:600;cursor:pointer;color:#1a1a1a}
.cv-modos button small{display:none}
.cv-modos button.on{border-color:var(--cor-primaria,#1c6e3a);background:#eaf6ec}
.cv-turbo{background:#fffbea;border:2px dashed #e0b400}
.cv-pix{text-align:center}
.cv-pix img{width:230px;height:230px}
.cv-pix textarea{font-size:.75rem;min-height:70px}
@media (max-width:520px){.cv-folha .cab{gap:10px;padding:18px 14px 4px}.cv-folha .corpo{padding:4px 14px 20px}.cv-folha .exp .ativ{display:block}.cv-folha{font-size:12px}}
`;

function chips(nome, lista) {
  return `<div class="cv-chips">${lista.map((v) => `<label><input type="checkbox" name="${nome}" value="${esc(v)}"> ${esc(v)}</label>`).join('')}</div>`;
}
const VIAJAR = ['Sim, viagens longas', 'Só viagens curtas', 'Só na cidade'];
function blocoExp(i) {
  return `<div class="cv-exp" data-exp="${i}">
    <label>Empresa</label><input type="text" name="exp_empresa" placeholder="Ex.: Transportes São José">
    <label>Função</label><input type="text" name="exp_cargo" placeholder="Ex.: Motorista de carreta, ajudante, operador">
    <label>Tempo (de quando até quando)</label><input type="text" name="exp_periodo" placeholder="Ex.: 2019 a 2024">
    <label>O que fazia</label><textarea name="exp_atividades" placeholder="Ex.: rodava CE–SP com carga seca, fazia entrega em supermercado"></textarea>
  </div>`;
}

export function renderCurriculo(container, modoInicial) {
  clearInterval(st.timer);
  pagosMigrar(); // o pago que estava no rascunho vai pra lista de prontos
  Object.assign(st, { cv: null, foto: '', arquivo: null, pix: null, pago: false, modo: 'novo', area: 'motorista', turbo: false, cvSimples: null });
  container.innerHTML = `
  <style>${CSS}</style>
  <section class="cv-pag">
    <div class="cv-topo">
      <h1>📄 Monte teu currículo por apenas ${PRECO}!</h1>
      <p>Currículo profissional, com foto, pronto em poucos minutos. Pra motorista, ajudante, operador ou qualquer função. Tu vê como ficou antes de pagar.</p>
      <button type="button" class="cv-cta" id="cv-cta">👉 Clique aqui e monte agora</button>
    </div>
    <div class="cv-modos"><button type="button" data-modo="novo" class="on">🆕 Fazer novo<small>preenche teus dados</small></button><button type="button" data-modo="consertar">🔧 Consertar o meu<small>manda o teu e diz o que mudar</small></button><button type="button" data-modo="enviar">📨 Só enviar<small>grátis: manda o teu currículo</small></button></div>
    <div class="cv-passos"><span>1️⃣ Preenche ou manda o teu currículo</span><span>2️⃣ Vê a prévia pronta</span><span>3️⃣ Paga ${PRECO} no Pix</span><span>4️⃣ Baixa o PDF</span></div>
    <div id="cv-prontos"></div>
    <div id="cv-etapa"></div>
    <div id="cv-res"></div>
  </section>`;
  etapaForm(container);
  listaProntos(container);
  const cta = container.querySelector('#cv-cta');
  if (cta) cta.onclick = () => { const alvo = container.querySelector('.cv-modos'); if (alvo) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  let pedido = modoInicial || ''; if (!pedido) try { pedido = new URLSearchParams(location.search).get('modo') || ''; } catch (e) {}
  if (['novo', 'consertar', 'enviar'].includes(pedido)) {
    const r0 = rascLer();
    if (r0 && r0.cv && !r0.pago && (r0.modo || 'novo') !== pedido) rascSalvar({ cv: null, pix: null, enviadoTra: false }); // veio pelo botão: começa no modo pedido
    const bt = container.querySelector(`.cv-modos button[data-modo="${pedido}"]`); if (bt) bt.click();
  }
  // ♻️ Já tinha prévia / Pix / pagamento? Volta direto pra onde parou.
  const r = rascLer();
  if (r && r.cv) {
    st.cv = r.cv; st.modo = r.modo || 'novo'; st.turbo = !!r.turbo; st.cvSimples = r.cvSimples || null;
    const pag = container.querySelector('.cv-pag');
    if (r.modo === 'enviar' && r.enviadoTra) etapaEnviado(pag);
    else { etapaPrevia(pag); if (r.pix && Date.now() - (r.pix.em || 0) < 30 * 60e3) mostrarPix(pag, r.pix); }
  }
}

function lerCampos(form) {
  const campos = {}, checks = {};
  form.querySelectorAll('input[type=text],input[type=tel],input[type=email],textarea').forEach((i) => { if (i.name && !i.name.startsWith('exp_')) campos[i.name] = i.value; });
  form.querySelectorAll('.cv-chips input[type=checkbox],.cv-chips input[type=radio]').forEach((i) => { if (i.checked) (checks[i.name] = checks[i.name] || []).push(i.value); });
  const exps = [...form.querySelectorAll('.cv-exp')].map((b) => ({ empresa: b.querySelector('[name=exp_empresa]').value, cargo: b.querySelector('[name=exp_cargo]').value, periodo: b.querySelector('[name=exp_periodo]').value, atividades: b.querySelector('[name=exp_atividades]').value }));
  return { campos, checks, exps };
}
function porCampos(form, f) {
  Object.entries(f.campos || {}).forEach(([k, v]) => { const i = form.querySelector(`[name="${k}"]`); if (i) i.value = v; });
  Object.entries(f.checks || {}).forEach(([k, lista]) => form.querySelectorAll(`.cv-chips input[name="${k}"]`).forEach((i) => { i.checked = lista.includes(i.value); }));
  const blocos = form.querySelectorAll('.cv-exp');
  (f.exps || []).forEach((x, n) => { const b = blocos[n]; if (!b) return; b.querySelector('[name=exp_empresa]').value = x.empresa || ''; b.querySelector('[name=exp_cargo]').value = x.cargo || ''; b.querySelector('[name=exp_periodo]').value = x.periodo || ''; b.querySelector('[name=exp_atividades]').value = x.atividades || ''; });
}

const textoBotao = () => (st.modo === 'consertar' ? '🔧 Consertar meu currículo' : st.modo === 'enviar' ? '📨 Enviar meu currículo pra TRA' : '✨ Montar meu currículo');

function etapaForm(container) {
  const el = container.querySelector('#cv-etapa');
  el.innerHTML = `
  <form id="cv-form" autocomplete="on" novalidate>
    <div class="cv-box" data-so="novo enviar">
      <h2>🎯 Pra qual trabalho é o currículo?</h2>
      <div class="cv-modos" style="flex-wrap:wrap;margin:0">${Object.entries(AREAS).map(([k, v]) => `<button type="button" data-area-bt="${k}" ${k === 'motorista' ? ' class="on"' : ''}>${v}</button>`).join('')}</div>
    </div>
    <div class="cv-box">
      <h2 id="cv-arq-tit">📎 Já tem currículo? (opcional)</h2>
      <p class="cv-aviso" style="margin:0 0 6px" id="cv-arq-txt">Manda a foto ou o PDF que a gente aproveita e corrige. Pode preencher só o que faltar.</p>
      <div class="cv-arqs"><label>📷 Tirar foto do currículo<input type="file" class="cv-arq" accept="image/*" capture="environment"></label><label>📁 Escolher foto ou PDF<input type="file" class="cv-arq" accept="image/*,application/pdf"></label></div>
      <div class="cv-ok" id="cv-arq-ok"></div>
      <button type="button" class="cv-btn" id="cv-ler" style="display:none">📥 Ler meu currículo e preencher os campos (pra editar aqui)</button>
    </div>
    <div class="cv-box" data-so="consertar" style="display:none">
      <h2>✍️ O que tu quer mudar?</h2>
      <p class="cv-aviso" style="margin:0 0 6px">Escreve do teu jeito, uma coisa por linha.</p>
      <textarea name="pedido" style="min-height:140px" placeholder="Ex.:&#10;Tirar a empresa Transportes X (2015 a 2017)&#10;Colocar a Transportadora Y, motorista de carreta, de 2023 até hoje&#10;Minha CNH agora é E&#10;Trocar o telefone pra (88) 9 9999-9999&#10;Trocar a foto pela nova"></textarea>
      <label>📷 Foto nova (só se quiser trocar ou colocar foto)</label>
      <div class="cv-arqs"><label>🤳 Tirar selfie agora<input type="file" class="cv-foto" accept="image/*" capture="user"></label><label>📁 Escolher da galeria<input type="file" class="cv-foto" accept="image/*"></label></div>
      <div class="cv-ok cv-foto-ok"></div>
    </div>
    <div class="cv-box" data-so="novo consertar enviar">
      <h2>🙋 Teus dados <small style="font-weight:500;font-size:.75rem;color:#555">(obrigatórios, menos o e-mail)</small></h2><p class="cv-aviso" data-so="consertar enviar" style="margin:-4px 0 8px">📎 Mandou o currículo lá em cima? Pode deixar em branco: a gente tira nome, endereço e telefones dele. Só preenche o que quiser mudar.</p>
      <label>Nome completo</label><input type="text" name="nome" autocomplete="name">
      <label>Estado civil</label><div class="cv-chips">${['Solteiro(a)', 'Casado(a)', 'União estável', 'Divorciado(a)', 'Viúvo(a)'].map((v) => `<label><input type="radio" name="estadoCivil" value="${v}"> ${v}</label>`).join('')}</div>
      <label>Endereço (rua, número e bairro)</label><input type="text" name="endereco" placeholder="Ex.: Rua São José, 123, Centro" autocomplete="street-address">
      <label>Cidade / Estado</label><input type="text" name="cidade" placeholder="Ex.: Sobral-CE" autocomplete="address-level2">
      <label>WhatsApp / telefone</label><input type="tel" name="telefone" placeholder="(88) 9 9999-9999" autocomplete="tel-national" inputmode="tel">
      <label>Telefone pra recado (e com quem falar)</label><input type="text" name="telRecado" placeholder="Ex.: (88) 9 8888-7777 (Maria, esposa)" inputmode="tel">
      <label>E-mail (se tiver)</label><input type="text" name="email" autocomplete="email" inputmode="email" autocapitalize="off">
      <label>Idade</label><input type="text" name="idade" inputmode="numeric">
      <div data-so="novo enviar"><label>Estudou até (escolaridade)</label><input type="text" name="escolaridade" placeholder="Ex.: Ensino médio completo">
      <label>📷 Tua foto pro currículo (de frente, rosto bem visível)</label>
      <div class="cv-arqs"><label>🤳 Tirar selfie agora<input type="file" class="cv-foto" accept="image/*" capture="user"></label><label>📁 Escolher da galeria<input type="file" class="cv-foto" accept="image/*"></label></div>
      <div class="cv-ok cv-foto-ok"></div></div>
    </div>
    <div class="cv-box" data-so="novo" data-area="motorista">
      <h2>🚛 Habilitação e veículos</h2>
      <label>CNH (marque a tua categoria)</label>${chips('m_cnh', CNHS)}
      <label>Tempo de experiência como motorista</label><input type="text" name="m_tempo" placeholder="Ex.: 8 anos">
      <label>Veículos que já dirigiu</label>${chips('m_veiculos', VEICULOS)}
      <label>Cursos (MOPP, direção defensiva, carga indivisível…)</label><input type="text" name="m_cursos">
      <label>Rotas que conhece</label><input type="text" name="m_rotas" placeholder="Ex.: BR-222, BR-116, Nordeste–Sudeste">
      <label>Disponível pra viajar?</label>${chips('m_viajar', VIAJAR)}
      <label>Função que procura</label><input type="text" name="m_cargo" placeholder="Ex.: Motorista carreteiro">
    </div>
    <div class="cv-box" data-so="novo" data-area="ajudante" style="display:none">
      <h2>💪 Experiência de ajudante</h2>
      <label>Já trabalhou com</label>${chips('a_tarefas', TAREFAS_AJ)}
      <label>Tempo de experiência como ajudante</label><input type="text" name="a_tempo" placeholder="Ex.: 3 anos">
      <label>Tem CNH?</label>${chips('a_cnh', CNHS_OPC)}
      <label>Cursos (NR-11, empilhadeira, primeiros socorros…)</label><input type="text" name="a_cursos">
      <label>Disponível pra viajar?</label>${chips('a_viajar', VIAJAR)}
      <label>Função que procura</label><input type="text" name="a_cargo" placeholder="Ex.: Ajudante de motorista">
    </div>
    <div class="cv-box" data-so="novo" data-area="operador" style="display:none">
      <h2>🚜 Máquinas e habilitação</h2>
      <label>Máquinas que opera</label>${chips('o_maquinas', MAQUINAS)}
      <label>Tempo de experiência como operador</label><input type="text" name="o_tempo" placeholder="Ex.: 5 anos">
      <label>CNH</label>${chips('o_cnh', CNHS_OPC)}
      <label>Cursos (NR-11, NR-12, curso de operador, certificado…)</label><input type="text" name="o_cursos">
      <label>Tipo de obra ou serviço (terraplanagem, mineração, agrícola…)</label><input type="text" name="o_obras">
      <label>Disponível pra viajar?</label>${chips('o_viajar', VIAJAR)}
      <label>Função que procura</label><input type="text" name="o_cargo" placeholder="Ex.: Operador de retroescavadeira">
    </div>
    <div class="cv-box" data-so="novo" data-area="outra" style="display:none">
      <h2>📝 Tua função</h2>
      <label>Função que procura</label><input type="text" name="x_cargo" placeholder="Ex.: Auxiliar de logística">
      <label>Tempo de experiência nessa função</label><input type="text" name="x_tempo" placeholder="Ex.: 2 anos">
      <label>Cursos e formação</label><input type="text" name="x_cursos" placeholder="Ex.: Técnico em logística, informática básica">
      <label>O que sabe fazer (habilidades)</label><textarea name="x_habilidades" placeholder="Ex.: controle de estoque, separação de pedidos, Excel básico"></textarea>
      <label>Tem CNH?</label>${chips('x_cnh', CNHS_OPC)}
    </div>
    <div class="cv-box" data-so="novo">
      <h2>💼 Experiências</h2>
      <div id="cv-exps">${blocoExp(0)}</div>
      <button type="button" class="cv-btn sec" id="cv-mais">➕ Adicionar outra empresa</button>
      <label>Mais alguma coisa? (referência, mecânica básica, outra informação)</label><textarea name="extras"></textarea>
    </div>
    <div class="cv-box">
      <label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="cv-lgpd" required> <span id="cv-lgpd-txt">Autorizo usar esses dados só pra montar o meu currículo. Nada fica guardado no site: o rascunho fica salvo só neste celular.</span></label>
      <button class="cv-btn" type="submit">✨ Montar meu currículo</button>
      <div id="cv-msg"></div>
    </div>
  </form>`;
  let n = 1;
  el.querySelector('#cv-mais').onclick = () => { if (n < 5) { el.querySelector('#cv-exps').insertAdjacentHTML('beforeend', blocoExp(n++)); guardar(); } };
  const form = el.querySelector('#cv-form');
  const guardar = () => rascSalvar({ form: lerCampos(form), modo: st.modo, area: st.area });
  form.addEventListener('input', guardar);
  form.addEventListener('change', guardar);
  el.querySelectorAll('.cv-foto').forEach((inp) => { inp.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; st.foto = await fotoQuadrada(f); rascSalvar({ foto: st.foto }); el.querySelectorAll('.cv-foto-ok').forEach((o) => { o.innerHTML = `✅ Foto pronta <img src="${st.foto}" style="width:44px;height:44px;border-radius:50%;vertical-align:middle;margin-left:6px">`; }); }; });
  const pag = el.closest('.cv-pag');
  const trocarModo = (m) => {
    st.modo = m;
    pag.querySelectorAll('.cv-modos button[data-modo]').forEach((b) => b.classList.toggle('on', b.dataset.modo === m));
    el.querySelectorAll('[data-so]').forEach((b) => { b.style.display = b.dataset.so.split(' ').includes(m) && (!b.dataset.area || b.dataset.area === st.area) ? '' : 'none'; });
    el.querySelector('#cv-arq-tit').textContent = m === 'novo' ? '📎 Já tem currículo? (opcional)' : '📎 Manda o teu currículo';
    el.querySelector('#cv-arq-txt').textContent = m === 'novo' ? 'Manda a foto ou o PDF que a gente aproveita e corrige. Pode preencher só o que faltar.' : 'Tira uma foto bem nítida (a folha toda, sem cortar) ou escolhe o PDF.';
    el.querySelector('button[type=submit]').textContent = textoBotao();
    el.querySelector('#cv-lgpd-txt').textContent = m === 'enviar' ? 'Autorizo a TRA a guardar meu currículo e enviar para empresas que estão contratando. Posso pedir pra tirar quando quiser pelo WhatsApp da TRA.' : 'Autorizo usar esses dados só pra montar o meu currículo. Nada fica guardado no site: o rascunho fica salvo só neste celular.';
  };
  const trocarArea = (a) => {
    st.area = AREAS[a] ? a : 'motorista';
    el.querySelectorAll('[data-area-bt]').forEach((b) => b.classList.toggle('on', b.dataset.areaBt === st.area));
    trocarModo(st.modo);
  };
  el.querySelectorAll('[data-area-bt]').forEach((b) => { b.onclick = () => { trocarArea(b.dataset.areaBt); guardar(); }; });
  pag.querySelectorAll('.cv-modos button[data-modo]').forEach((b) => { b.onclick = () => { if (pag.querySelector('#cv-etapa').style.display !== 'none') { trocarModo(b.dataset.modo); guardar(); return; }
    if (st.pago || confirm('Começar outro currículo? O que está na tela sai daqui.')) { const cont = pag.parentElement; rascApagar(); renderCurriculo(cont, b.dataset.modo); setTimeout(() => { const f = cont.querySelector('#cv-etapa'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); } }; });
  // ♻️ Volta o que ele já tinha digitado
  const r = rascLer();
  if (r && (r.form || r.foto || r.arquivo)) {
    const f = r.form || {};
    while (n < Math.min(5, (f.exps || []).length)) el.querySelector('#cv-exps').insertAdjacentHTML('beforeend', blocoExp(n++));
    porCampos(form, f);
    if (r.foto) { st.foto = r.foto; el.querySelectorAll('.cv-foto-ok').forEach((o) => { o.innerHTML = `✅ Foto pronta <img src="${st.foto}" style="width:44px;height:44px;border-radius:50%;vertical-align:middle;margin-left:6px">`; }); }
    if (r.arquivo) { st.arquivo = r.arquivo; el.querySelector('#cv-arq-ok').textContent = '✅ Currículo recebido: ' + (r.arquivoNome || 'arquivo'); }
    if (r.area) trocarArea(r.area);
    if (r.modo === 'consertar') trocarModo('consertar');
    el.insertAdjacentHTML('afterbegin', `<div class="cv-box" id="cv-volta" style="background:#eaf6ec"><b>💾 Voltou tudo o que tu tinha preenchido.</b><p class="cv-aviso" style="margin:4px 0 0">Fica salvo só neste celular, mesmo se cair a internet.</p><button type="button" class="cv-btn sec" id="cv-zerar">🗑️ Apagar tudo e começar do zero</button></div>`);
    el.querySelector('#cv-zerar').onclick = () => { if (confirm('Apagar tudo o que tu preencheu?')) { rascApagar(); renderCurriculo(container); } };
  }
  el.querySelectorAll('.cv-arq').forEach((inp) => { inp.onchange = async (e) => {
    const f = e.target.files[0]; st.arquivo = null; const ok = el.querySelector('#cv-arq-ok'); ok.textContent = ''; if (!f) return;
    if (f.type === 'application/pdf') { if (f.size > 4.5e6) return alert('PDF grande demais (máximo 4 MB).'); st.arquivo = { tipo: f.type, base64: await base64(f) }; }
    else st.arquivo = { tipo: 'image/jpeg', base64: (await imagemReduzida(f, 1600)).split(',')[1] };
    ok.textContent = '✅ Currículo recebido: ' + f.name;
    rascSalvar({ arquivo: st.arquivo, arquivoNome: f.name });
    const bl = el.querySelector('#cv-ler'); if (bl) bl.style.display = '';
  }; });
  // 📥 25/12 (Júlio): a IA LÊ o currículo (foto/PDF), preenche TODOS os campos do formulário e tira a FOTO da pessoa dele
  // → a pessoa edita aqui mesmo (tira empresa, muda telefone, troca a foto) e monta o PDF novo.
  const btLer = el.querySelector('#cv-ler');
  if (btLer) { if (st.arquivo) btLer.style.display = '';
    btLer.onclick = async () => {
      if (!st.arquivo) return alert('Manda a foto ou o PDF do currículo primeiro.');
      const msg = el.querySelector('#cv-msg'); btLer.disabled = true; btLer.textContent = '⏳ Lendo teu currículo… (uns 20 segundos)';
      try {
        const r = await fetch('/api/curriculo-gerar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modo: 'ler', arquivo: st.arquivo, opcoes: { cnh_motorista: CNHS, cnh_outros: CNHS_OPC, veiculos: VEICULOS, maquinas: MAQUINAS, tarefas: TAREFAS_AJ, viajar: VIAJAR } }) });
        const j = await r.json(); if (!r.ok || !j.ler) throw new Error(j.erro || 'Não consegui ler agora.');
        const L = j.ler, area = AREAS[L.area] ? L.area : 'motorista', P = { motorista: 'm_', ajudante: 'a_', operador: 'o_', outra: 'x_' }[area];
        const so = (lista, ops) => (Array.isArray(lista) ? lista : String(lista || '').split(/[,;]/)).map((x) => String(x || '').trim()).map((x) => ops.find((o) => semAcento(o) === semAcento(x))).filter(Boolean);
        const tx = (v) => String(v == null ? '' : v).trim();
        const campos = { nome: tx(L.nome), endereco: tx(L.endereco), cidade: tx(L.cidade), telefone: tx(L.telefone), telRecado: tx(L.telRecado), email: tx(L.email), idade: tx(L.idade), escolaridade: tx(L.escolaridade), extras: tx(L.extras) };
        campos[P + 'tempo'] = tx(L.tempo); campos[P + 'cursos'] = tx(L.cursos); campos[P + 'cargo'] = tx(L.cargo);
        if (area === 'motorista') campos.m_rotas = tx(L.rotas); if (area === 'operador') campos.o_obras = tx(L.obras); if (area === 'outra') campos.x_habilidades = tx(L.habilidades);
        const checks = { estadoCivil: so([L.estadoCivil], ['Solteiro(a)', 'Casado(a)', 'União estável', 'Divorciado(a)', 'Viúvo(a)']) };
        checks[P + 'cnh'] = so(L.cnh, area === 'motorista' ? CNHS : CNHS_OPC);
        if (area === 'motorista') checks.m_veiculos = so(L.veiculos, VEICULOS); if (area === 'operador') checks.o_maquinas = so(L.maquinas, MAQUINAS); if (area === 'ajudante') checks.a_tarefas = so(L.tarefas, TAREFAS_AJ);
        if (area !== 'outra') checks[P + 'viajar'] = so(L.viajar, VIAJAR);
        const exps = (Array.isArray(L.experiencias) ? L.experiencias : []).filter((x) => x && (x.empresa || x.cargo)).slice(0, 5).map((x) => ({ empresa: tx(x.empresa), cargo: tx(x.cargo), periodo: tx(x.periodo), atividades: Array.isArray(x.atividades) ? x.atividades.join('\n') : tx(x.atividades) }));
        let foto = st.foto || '';
        if (L.foto && Number(L.foto.w) > 0 && Number(L.foto.h) > 0) { try { foto = await fotoDoCurriculo(st.arquivo, L.foto); } catch (er) {} }
        const cont = el.closest('.cv-pag').parentElement;
        rascSalvar({ form: { campos, checks, exps }, modo: 'novo', area, foto, arquivo: null, arquivoNome: '', cv: null, pix: null, lido: true });
        renderCurriculo(cont, 'novo');
        const et = cont.querySelector('#cv-etapa');
        if (et) { et.insertAdjacentHTML('afterbegin', '<div class="cv-box" style="border-left:5px solid #1c6e3a"><b>✅ Li teu currículo e preenchi os campos.</b><p class="cv-aviso" style="margin:4px 0 0">Confere tudo aqui embaixo: muda o que quiser (tira empresa, troca telefone, ' + (foto ? 'troca a foto' : 'coloca uma foto') + ') e toque em ✨ Montar meu currículo pra ver a prévia e baixar o PDF novo.</p></div>'); et.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      } catch (err) { btLer.disabled = false; btLer.textContent = '📥 Ler meu currículo e preencher os campos (pra editar aqui)'; if (msg) msg.innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`; alert(err.message); }
    }; }
  el.querySelector('#cv-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), msg = el.querySelector('#cv-msg'), bt = e.target.querySelector('button[type=submit]');
    if (!el.querySelector('#cv-lgpd').checked) { msg.innerHTML = '<div class="cv-erro">⚠️ Marque a autorização aqui em cima do botão.</div>'; return; }
    const pedido = String(fd.get('pedido') || '').trim();
    // 25/12 (Júlio): no 🔧 Consertar e no 📨 Só enviar com o currículo anexado, a IA tira nome, endereço, telefones etc. do próprio currículo: os campos ficam opcionais (o que for digitado vale mais)
    const leDoArquivo = (st.modo === 'consertar' || st.modo === 'enviar') && !!st.arquivo;
    const faltaDado = leDoArquivo ? '' : (() => { const t = (k) => String(fd.get(k) || '').trim();
      if (t('nome').length < 5 || t('nome').split(' ').length < 2) return 'Escreve teu nome completo.';
      if (!t('estadoCivil')) return 'Marca teu estado civil.';
      if (t('endereco').length < 5) return 'Escreve teu endereço (rua, número e bairro).';
      if (t('cidade').length < 3) return 'Escreve tua cidade.';
      if (t('telefone').replace(/\D/g, '').length < 10) return 'Coloca teu WhatsApp com DDD.';
      if (t('telRecado').replace(/\D/g, '').length < 10) return 'Coloca um telefone pra recado, com DDD.';
      if (!t('idade')) return 'Escreve tua idade.';
      return ''; })();
    if (faltaDado) { msg.innerHTML = `<div class="cv-erro">⚠️ ${faltaDado}</div>`; return; }
    if (st.modo === 'enviar') {
      if (!st.arquivo) { msg.innerHTML = '<div class="cv-erro">⚠️ Manda a foto ou o PDF do teu currículo lá em cima.</div>'; return; }
    }
    if (st.modo === 'consertar') {
      if (!st.arquivo) { msg.innerHTML = '<div class="cv-erro">⚠️ Manda a foto ou o PDF do teu currículo lá em cima.</div>'; return; }
      if (!pedido && !st.foto) { msg.innerHTML = '<div class="cv-erro">⚠️ Escreve o que tu quer mudar no currículo.</div>'; return; }
    }
    const g = (k) => String(fd.get(k) || '').trim(), gl = (k) => fd.getAll(k).filter((v) => v !== 'Não tenho').join(', ');
    const P = { motorista: 'm_', ajudante: 'a_', operador: 'o_', outra: 'x_' }[st.area];
    const pessoais = { nome: g('nome'), estado_civil: g('estadoCivil'), endereco: g('endereco'), cidade: g('cidade'), telefone: g('telefone'), telefone_recado: g('telRecado'), email: g('email'), idade: g('idade') };
    Object.keys(pessoais).forEach((k) => { if (!pessoais[k]) delete pessoais[k]; }); // vazio não apaga o que está no currículo
    const dados = st.modo === 'consertar' ? pessoais : {
      area: AREAS[st.area].replace(/^\S+\s/, ''),
      ...pessoais, escolaridade: g('escolaridade'),
      cnh: gl(P + 'cnh'), cursos: g(P + 'cursos'), tempo_de_experiencia: g(P + 'tempo'), funcao_que_procura: g(P + 'cargo'),
      veiculos_que_dirige: gl('m_veiculos'), rotas: st.area === 'motorista' ? g('m_rotas') : '',
      maquinas_que_opera: st.area === 'operador' ? gl('o_maquinas') : '', tipo_de_obra: st.area === 'operador' ? g('o_obras') : '',
      ja_trabalhou_com: st.area === 'ajudante' ? gl('a_tarefas') : '', habilidades: st.area === 'outra' ? g('x_habilidades') : '',
      disponibilidade: fd.getAll(P + 'viajar').join(', '), extras: g('extras'),
      experiencias: [...el.querySelectorAll('.cv-exp')].map((b) => ({
        empresa: b.querySelector('[name=exp_empresa]').value, cargo: b.querySelector('[name=exp_cargo]').value,
        periodo: b.querySelector('[name=exp_periodo]').value, atividades: b.querySelector('[name=exp_atividades]').value,
      })).filter((x) => x.empresa || x.cargo || x.atividades),
    };
    if (st.area !== 'motorista') dados.veiculos_que_dirige = '';
    bt.disabled = true; bt.textContent = st.modo === 'consertar' ? '⏳ Consertando teu currículo… (uns 20 segundos)' : st.modo === 'enviar' ? '⏳ Enviando teu currículo… (uns 20 segundos)' : '⏳ Montando teu currículo… (uns 20 segundos)'; msg.innerHTML = '';
    try {
      const r = await fetch('/api/curriculo-gerar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(st.modo === 'consertar' ? { modo: 'consertar', pedido, arquivo: st.arquivo, fotoNova: !!st.foto, pessoais } : { dados, arquivo: st.arquivo }) });
      const j = await r.json();
      if (!r.ok || !j.cv) throw new Error(j.erro || 'Não deu certo agora.');
      st.cv = j.cv; const dig = { nome: pessoais.nome, estadoCivil: pessoais.estado_civil, endereco: pessoais.endereco, cidade: pessoais.cidade, telefone: pessoais.telefone, telRecado: pessoais.telefone_recado, email: pessoais.email, idade: pessoais.idade };
      Object.keys(dig).forEach((k) => { if (dig[k]) st.cv[k] = dig[k]; else if (st.cv[k] == null) st.cv[k] = ''; });
      // ✍️ o que a IA leu do currículo aparece preenchido nos campos (pra conferir ou mudar)
      const formEl = e.target; ['nome', 'endereco', 'cidade', 'telefone', 'telRecado', 'email', 'idade'].forEach((k) => { const i = formEl.querySelector('[name=' + k + ']'); if (i && !i.value && st.cv[k]) i.value = st.cv[k]; });
      if (st.cv.estadoCivil && !formEl.querySelector('input[name=estadoCivil]:checked')) { const ec = [...formEl.querySelectorAll('input[name=estadoCivil]')].find((x) => x.value.toLowerCase().slice(0, 5) === String(st.cv.estadoCivil).toLowerCase().slice(0, 5)); if (ec) ec.checked = true; }
      try { formEl.dispatchEvent(new Event('change')); } catch (er) {}
      if (st.modo !== 'consertar') st.cv.area = st.area;
      st.turbo = false; st.cvSimples = null;
      rascSalvar({ cv: st.cv, pix: null, pago: false, turbo: false, cvSimples: null, enviadoTra: false });
      if (st.modo === 'enviar') { etapaAnalise(document.querySelector('.cv-pag')); return; } // 💡 27/12 (Júlio): antes de enviar, a análise do currículo e a oferta do profissional
      etapaPrevia(document.querySelector('.cv-pag'));
    } catch (err) {
      msg.innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`; bt.disabled = false; bt.textContent = textoBotao();
    }
  };
}

// 〰️ linhas cinza onduladas (enfeite do modelo, canto de cima e de baixo)
function ondas() {
  let p = '';
  for (let k = 0; k < 14; k++) { const d = k * 9; p += `<path d="M ${40 + d} 0 C ${120 + d} ${60 + d / 2}, ${60 + d} ${140 + d / 3}, ${260} ${180 + d}" fill="none" stroke="#9a9a9a" stroke-width="0.7" opacity="0.55"/>`; }
  return p;
}
function folha(cv, comMarca) {
  const L = (a) => (Array.isArray(a) ? a : String(a || '').split(/[,;]\s*/)).map((x) => String(x || '').trim()).filter(Boolean);
  const sec = (t, h) => (h ? `<h4>${t}</h4>${h}` : '');
  const p = (t) => `<p class="tx">${esc(t)}</p>`, ul = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const exps = (cv.experiencias || []).filter((x) => x && (x.empresa || x.cargo)).map((x) => `<div class="exp"><div class="emp">• ${esc(x.empresa || x.cargo)}</div>` +
    (x.empresa && x.cargo ? `<div class="lin"><b>Função:</b> ${esc(x.cargo)}</div>` : '') + (x.periodo ? `<div class="lin"><b>Período de atuação:</b> ${esc(x.periodo)}</div>` : '') +
    (L(x.atividades).length ? `<div class="ativ"><b style="white-space:nowrap">Atividades exercidas:</b>${ul(L(x.atividades))}</div>` : '') + '</div>').join('');
  const idEc = [cv.idade ? cv.idade + (/\d$/.test(cv.idade) ? ' anos' : '') : '', cv.estadoCivil].filter(Boolean).join(' · ');
  const contato = [idEc, [cv.endereco, cv.cidade].filter(Boolean).join(' · '), cv.telefone ? 'Telefone: ' + cv.telefone : '', cv.telRecado ? 'Recado: ' + cv.telRecado : '', cv.email ? 'E-mail: ' + cv.email : ''].filter(Boolean).map(esc).join('<br>');
  const nomeT = String(cv.nome || '').trim().replace(/\s+/g, ' '), tam = nomeT.length <= 16 ? 40 : nomeT.length <= 24 ? 33 : nomeT.length <= 32 ? 27 : 23; // 📏 o nome inteiro cabe: quanto maior, menor a letra
  const foto = st.foto || 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><rect width="100" height="120" fill="#e5e5e5"/><circle cx="50" cy="45" r="20" fill="#b5b5b5"/><rect x="20" y="72" width="60" height="40" rx="20" fill="#b5b5b5"/></svg>');
  const cnhCursos = [cv.cnh ? 'CNH ' + String(cv.cnh).replace(/^CNH\s*/i, '') : '', ...L(cv.cursos)].filter(Boolean);
  const onda = `viewBox="0 0 300 260" xmlns="http://www.w3.org/2000/svg"`;
  return `<div class="cv-folha" id="cv-folha">
    <svg class="onda o1" ${onda}>${ondas()}</svg><svg class="onda o2" ${onda}>${ondas()}</svg>
    <div class="cab"><div style="min-width:0"><h3 data-tam="${tam}" style="font-size:clamp(17px, ${(tam / 10).toFixed(1)}vw, ${tam}px)">${esc(nomeT)}</h3><div class="tit">${esc(cv.titulo || '')}</div><div class="ct">${contato}</div></div>${st.foto || st.modo !== 'consertar' ? `<img src="${foto}" alt="">` : ''}</div>
    <div class="corpo">
      ${sec('OBJETIVO', cv.objetivo ? p(cv.objetivo) : '')}
      ${sec('RESUMO PROFISSIONAL', cv.resumo ? p(cv.resumo) : '')}
      ${sec('EXPERIÊNCIA PROFISSIONAL', exps)}
      ${sec('ESCOLARIDADE', cv.escolaridade ? p(cv.escolaridade) : '')}
      ${sec(cv.area === 'outra' ? 'FORMAÇÃO E CURSOS' : 'HABILITAÇÃO E CURSOS', cnhCursos.length ? ul(cnhCursos) : '')}
      ${sec('VEÍCULOS QUE DIRIGE', L(cv.veiculos).length ? p(L(cv.veiculos).join(', ')) : '')}
      ${sec('MÁQUINAS QUE OPERA', L(cv.maquinas).length ? p(L(cv.maquinas).join(', ')) : '')}
      ${sec('HABILIDADES', L(cv.habilidades).length ? ul(L(cv.habilidades)) : '')}
      ${sec('COMPETÊNCIAS', L(cv.competencias).length ? ul(L(cv.competencias)) : '')}
      ${sec('ROTAS QUE CONHECE', cv.rotas ? p(cv.rotas) : '')}
      ${sec('DISPONIBILIDADE', cv.disponibilidade ? p(cv.disponibilidade) : '')}
      ${sec('INFORMAÇÕES ADICIONAIS', L(cv.extras).length ? ul(L(cv.extras)) : '')}
    </div>
    <div class="rod">Currículo · ${esc(nomeT)}</div>
    ${comMarca ? `<div class="cv-marca"><img src="/images/et-tra-marca.png" alt="">${'<span>REPRODUÇÃO PROIBIDA · TR ALIENÍGENA</span>'.repeat(7)}</div>` : ''}
  </div>`;
}

// 💡 27/12 (Júlio): ANÁLISE RÁPIDA do currículo enviado (sem custo de IA: confere o que já veio lido) e a oferta do currículo profissional
function analisarCv(cv, temFoto) {
  const bom = [], falta = [], exps = (cv.experiencias || []).filter((x) => x && (x.empresa || x.cargo));
  const temEmpresa = exps.some((x) => String(x.empresa || '').trim().length > 1);
  if (String(cv.tempo_de_experiencia || cv.tempo || '').trim() || exps.length) bom.push(exps.length ? exps.length + ' experiência' + (exps.length > 1 ? 's' : '') + ' de trabalho' : 'tempo de experiência'); else falta.push('Não mostra o tempo de experiência');
  if (!temEmpresa) falta.push('Não tem as empresas onde você trabalhou');
  if (!temFoto) falta.push('Não tem foto (a empresa confia mais quando vê o rosto)');
  if (!String(cv.objetivo || cv.titulo || '').trim()) falta.push('Falta o objetivo (a função que você procura)');
  if (!String(cv.resumo || '').trim() && !(cv.competencias || cv.habilidades || '').length) falta.push('Faltam suas habilidades e um resumo profissional');
  if (String(cv.cnh || '').trim()) bom.push('CNH ' + String(cv.cnh).replace(/^cnh\s*/i, ''));
  if (String(cv.cursos || '').trim()) bom.push('cursos');
  return { bom: bom, falta: falta.slice(0, 4), nota: falta.length <= 1 ? 'bom' : falta.length <= 3 ? 'medio' : 'fraco' };
}
async function enviarPraTra(pag) {
  const r2 = await fetch('/api/curriculo-enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cv: st.cv, foto: st.foto, pago: false, turbo: false, autorizo: true, oferta: 'recusou' }) });
  const j2 = await r2.json();
  if (!r2.ok || !j2.ok) throw new Error(j2.erro || 'Não consegui enviar agora. Tenta de novo em 1 minuto.');
  rascSalvar({ enviadoTra: true, modo: 'enviar' });
  etapaEnviado(pag);
}
function etapaAnalise(pag) {
  pag.querySelector('#cv-etapa').style.display = 'none';
  const el = pag.querySelector('#cv-res'), A = analisarCv(st.cv || {}, !!st.foto), nome = String((st.cv || {}).nome || '').trim().split(' ')[0];
  const nomeBonito = nome ? nome.charAt(0).toUpperCase() + nome.slice(1).toLowerCase() : '';
  window.scrollTo(0, 0);
  el.innerHTML = `
    <div class="cv-box"><h2>👋 Olá${nomeBonito ? ', ' + esc(nomeBonito) : ''}!</h2>
      <p class="cv-aviso" style="margin:0 0 8px">${A.nota === 'bom' ? 'Teu currículo já está bem completo! 👏' : 'A gente deu uma lida rápida no teu currículo.'}${A.bom.length ? ' Ele já tem ' + esc(A.bom.join(', ')) + ', isso é ótimo. 👍' : ''}</p>
      ${A.falta.length ? `<p style="margin:6px 0 4px;font-weight:700">Pra chamar mais atenção da empresa, dá pra melhorar:</p>${A.falta.map((x) => `<div style="margin:3px 0">❌ ${esc(x)}</div>`).join('')}` : ''}
    </div>
    <div class="cv-box cv-turbo"><h2 style="margin:0 0 6px">✨ Currículo profissional por ${PRECO}</h2>
      <p class="cv-aviso" style="margin:0">A gente monta teu currículo bonito e organizado, com foto, pronto pra mandar, usando os dados que tu já enviou (sem digitar tudo de novo). Depois a gente manda pra empresa do mesmo jeito.</p>
      <button class="cv-btn" id="cv-quero">✨ Quero meu currículo profissional · ${PRECO}</button></div>
    <div class="cv-box"><button class="cv-btn sec" id="cv-assim">📨 Enviar meu currículo assim mesmo</button><div id="cv-amsg"></div></div>`;
  el.querySelector('#cv-quero').onclick = () => { st.modo = 'novo'; rascSalvar({ modo: 'novo' }); try { fetch('/api/curriculo-enviar?oferta=aceitou', { method: 'GET' }); } catch (e) {} etapaPrevia(pag); };
  el.querySelector('#cv-assim').onclick = async (ev) => { ev.target.disabled = true; ev.target.textContent = '⏳ Enviando…';
    try { await enviarPraTra(pag); } catch (err) { el.querySelector('#cv-amsg').innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`; ev.target.disabled = false; ev.target.textContent = '📨 Enviar meu currículo assim mesmo'; } };
}

function etapaEnviado(pag) {
  pag.querySelector('#cv-etapa').style.display = 'none';
  setTimeout(() => mostrarCupomLoja('curriculo'), 2500); // 🎁 31/12: currículo enviado = presente da loja
  const el = pag.querySelector('#cv-res');
  window.scrollTo(0, 0);
  el.innerHTML = `
    <div class="cv-box" style="background:#eaf6ec"><h2>✅ Teu currículo chegou na TRA!</h2><p class="cv-aviso" style="margin:0">Quando aparecer vaga pra tua função, a gente indica pra empresa e te chama no WhatsApp.</p></div>
    <div class="cv-box cv-turbo"><h2 style="margin:0 0 6px">📄 Quer um currículo mais profissional?</h2>
      <p class="cv-aviso" style="margin:0">A gente já organizou o teu. Vê como ele fica no modelo profissional, com foto, e baixa em PDF por ${PRECO}.</p>
      <button class="cv-btn" id="cv-verprof">👀 Ver meu currículo profissional</button></div>
    <div class="cv-box" id="cv-vagas"></div>
    <a class="cv-btn sec" style="text-align:center;text-decoration:none" href="/curriculo" id="cv-novo">Mandar outro currículo</a>`;
  el.querySelector('#cv-verprof').onclick = () => { st.modo = 'novo'; rascSalvar({ modo: 'novo' }); etapaPrevia(pag); };
  el.querySelector('#cv-novo').onclick = () => rascApagar();
  mostrarVagas(el, st.cv);
}

function etapaPrevia(pag) {
  pag.querySelector('#cv-etapa').style.display = 'none';
  const el = pag.querySelector('#cv-res');
  window.scrollTo(0, 0);
  el.innerHTML = `
    <div class="cv-box"><h2>👀 Olha como ficou</h2><p class="cv-aviso" style="margin:0">Essa é a prévia. Depois do Pix, a marca d'água some e tu baixa o PDF.</p></div>
    ${folha(st.cv, true)}
    <div class="cv-box" style="margin-top:14px">
      ${st.turbo ? `<p class="cv-aviso" style="margin:0 0 6px">✨ Versão turbinada. Confere se está tudo certo antes de pagar.</p>` : ''}
      <button class="cv-btn" id="cv-pagar">💳 Pagar ${st.turbo ? PRECO_TURBO : PRECO} no Pix e baixar</button>
      <button class="cv-btn sec" id="cv-voltar">✏️ ${st.modo === 'consertar' ? 'Pedir outra mudança' : 'Corrigir meus dados'}</button>
      <div id="cv-pixbox"></div>
    </div>
    <div class="cv-box cv-turbo" id="cv-turbobox">${st.turbo
      ? `<b>✨ Tu escolheu o currículo turbinado (+${EXTRA_TURBO})</b><button class="cv-btn sec" id="cv-simples">↩️ Voltar pro simples (${PRECO})</button>`
      : `<h2 style="margin:0 0 6px">👽 Quer um currículo turbinado? +${EXTRA_TURBO}</h2>
        <p class="cv-aviso" style="margin:0">A inteligência artificial analisa teu currículo e deixa ele mais completo: resumo profissional, atividades bem descritas e competências. O modelo é o mesmo e as informações são as tuas: não inventa empresa, data nem curso.</p>
        <button class="cv-btn" id="cv-turbo" style="background:#e0b400;color:#111">✨ Turbinar meu currículo (+${EXTRA_TURBO})</button><div id="cv-turbomsg"></div>`}</div>
    <div class="cv-box" id="cv-vagas"></div>
    <div class="cv-box" id="cv-enviar"></div>`;
  mostrarVagas(el, st.cv); boxEnviar(el);
  const bTurbo = el.querySelector('#cv-turbo');
  if (bTurbo) bTurbo.onclick = async () => {
    bTurbo.disabled = true; bTurbo.textContent = '⏳ Turbinando teu currículo… (uns 20 segundos)';
    try {
      const r = await fetch('/api/curriculo-gerar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modo: 'melhorar', cv: st.cv }) });
      const j = await r.json();
      if (!r.ok || !j.cv) throw new Error(j.erro || 'Não deu certo agora.');
      st.cvSimples = st.cv; st.cv = Object.assign({}, j.cv, { area: st.cv.area }); st.turbo = true;
      rascSalvar({ cv: st.cv, cvSimples: st.cvSimples, turbo: true, pix: null });
      etapaPrevia(pag);
    } catch (err) { bTurbo.disabled = false; bTurbo.textContent = `✨ Turbinar meu currículo (+${EXTRA_TURBO})`; el.querySelector('#cv-turbomsg').innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`; }
  };
  const bSimples = el.querySelector('#cv-simples');
  if (bSimples) bSimples.onclick = () => { clearInterval(st.timer); st.cv = st.cvSimples || st.cv; st.turbo = false; st.cvSimples = null; rascSalvar({ cv: st.cv, cvSimples: null, turbo: false, pix: null }); etapaPrevia(pag); };
  el.querySelector('#cv-voltar').onclick = () => { clearInterval(st.timer); st.turbo = false; st.cvSimples = null; rascSalvar({ cv: null, pix: null, turbo: false, cvSimples: null }); el.innerHTML = ''; const f = pag.querySelector('#cv-etapa'); f.style.display = ''; const b = f.querySelector('button[type=submit]'); b.disabled = false; b.textContent = textoBotao(); window.scrollTo(0, 0); };
  el.querySelector('#cv-pagar').onclick = async (e) => {
    const bt = e.target, box = el.querySelector('#cv-pixbox');
    bt.disabled = true; bt.textContent = '⏳ Gerando o Pix…';
    try {
      const r = await fetch('/api/curriculo-pix', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: st.cv.email, nome: st.cv.nome, plano: st.turbo ? 'turbo' : 'simples' }) });
      const j = await r.json();
      if (!r.ok || !j.id) throw new Error((j.erro || 'Não deu certo agora.') + (j.detalhe ? ' (Mercado Pago: ' + j.detalhe + ')' : ''));
      j.em = Date.now(); rascSalvar({ pix: j });
      mostrarPix(pag, j);
    } catch (err) {
      bt.disabled = false; bt.textContent = `💳 Pagar ${st.turbo ? PRECO_TURBO : PRECO} no Pix e baixar`; box.innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`;
    }
  };
}

function mostrarPix(pag, j) {
      const el = pag.querySelector('#cv-res'), box = el.querySelector('#cv-pixbox'), bt = el.querySelector('#cv-pagar');
      st.pix = j; bt.style.display = 'none';
      const tb = el.querySelector('#cv-turbobox'); if (tb) tb.style.display = 'none';
      box.innerHTML = `<div class="cv-pix"><h2>📲 Paga no Pix</h2>
        ${j.qr ? `<img src="data:image/png;base64,${j.qr}" alt="QR Code do Pix">` : ''}
        <label>Pix copia e cola</label><textarea readonly>${esc(j.copiaecola)}</textarea>
        <button class="cv-btn sec" id="cv-copiar">📋 Copiar código do Pix</button>
        <p class="cv-aviso" id="cv-espera">⏳ Esperando o pagamento… Assim que cair, o teu currículo libera aqui sozinho (não fecha a página).</p></div>`;
      box.querySelector('#cv-copiar').onclick = () => { navigator.clipboard && navigator.clipboard.writeText(j.copiaecola); box.querySelector('#cv-copiar').textContent = '✅ Copiado! Cola no app do teu banco'; };
      let voltas = 0;
      st.timer = setInterval(async () => {
        if (++voltas > 200) return clearInterval(st.timer);
        try { const s = await (await fetch('/api/curriculo-status?id=' + encodeURIComponent(j.id))).json(); if (s.pago) { clearInterval(st.timer); st.pago = true; pagosAdd({ id: j.id, nome: st.cv.nome || '', cv: st.cv, foto: st.foto || '', pagoEm: Date.now() }); rascApagar(); etapaPago(pag); listaProntos(pag.parentElement); } } catch (err) {}
      }, 4000);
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
      <button class="cv-btn" id="cv-zap" style="background:#25d366">📲 Mandar o PDF pro WhatsApp</button>

      <a class="cv-btn sec" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="${gerarLinkWhatsapp(WHATS_TRA, msgZap)}">💬 Falar com a TRA no WhatsApp</a>
      <button class="cv-btn sec" id="cv-outro">🆕 Fazer outro currículo</button>
      <p class="cv-aviso">📅 Ele fica em <b>📄 Currículos prontos</b> (lá em cima) neste celular por ${RASC_DIAS} dias, pra abrir o PDF de novo. Depois de pago não dá pra editar; pra fazer o de outra pessoa, toque em 🆕 Fazer novo, 🔧 Consertar ou 📨 Só enviar.</p>
    </div>
    <div class="cv-box" id="cv-vagas"></div>
    <div class="cv-box" id="cv-enviar"></div>`;
  mostrarVagas(el, st.cv); boxEnviar(el);
  el.querySelector('#cv-outro').onclick = () => { rascApagar(); renderCurriculo(pag.parentElement, 'novo'); }; // o pago já está em 📄 Currículos prontos
  el.querySelector('#cv-zap').onclick = async (e) => {
    const bt = e.target; bt.disabled = true; bt.textContent = '⏳ Preparando o PDF…';
    const nome = 'Curriculo ' + String(st.cv.nome || 'motorista').trim();
    try {
      const blob = await gerarPdf(el.querySelector('#cv-folha'), nome, true);
      const arq = new File([blob], nome + '.pdf', { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) { await navigator.share({ files: [arq], title: nome, text: 'Meu currículo' }); bt.textContent = '✅ Pronto! (toca de novo se precisar)'; }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome + '.pdf'; a.click(); bt.textContent = '✅ PDF baixado: abre o WhatsApp e anexa o arquivo'; }
    } catch (err) { bt.textContent = err && err.name === 'AbortError' ? '📲 Mandar o PDF pro WhatsApp' : '⚠️ Não deu. Toca de novo'; }
    bt.disabled = false;
  };
  el.querySelector('#cv-pdf').onclick = async (e) => {
    const bt = e.target; bt.disabled = true; bt.textContent = '⏳ Gerando o PDF…';
    try {
      await gerarPdf(el.querySelector('#cv-folha'), 'Curriculo ' + String(st.cv.nome || 'motorista').trim());
      bt.textContent = '✅ PDF baixado! (toca de novo se precisar)';
    } catch (err) { bt.textContent = '⚠️ Não baixou. Toca de novo'; }
    bt.disabled = false;
  };
}

// 📄 lista dos currículos prontos deste celular (cada um: Abrir PDF · WhatsApp)
function listaProntos(container) {
  const box = container.querySelector('#cv-prontos'); if (!box) return;
  const L = pagosLer(); if (!L.length) { box.innerHTML = ''; return; }
  const dt = (t) => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
  box.innerHTML = `<div class="cv-box"><h2 style="margin:0 0 6px">📄 Currículos prontos neste celular</h2>
    ${L.map((x, i) => `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #eee;padding:8px 0">
      <div style="flex:1;min-width:150px"><b>${esc(x.nome || 'Currículo')}</b><br><small style="color:#666">pago em ${dt(x.pagoEm)} · fica até ${dt(x.pagoEm + RASC_DIAS * 864e5)}</small></div>
      <button type="button" class="cv-btn" style="width:auto;margin:0;padding:9px 12px;font-size:.95rem" data-pronto-pdf="${i}">📄 Abrir PDF</button>
      <button type="button" class="cv-btn" style="width:auto;margin:0;padding:9px 12px;font-size:.95rem;background:#25d366" data-pronto-zap="${i}">📲 WhatsApp</button></div>`).join('')}
    <p class="cv-aviso" style="margin:6px 0 0">Pra fazer o de outra pessoa, use os botões 🆕 Fazer novo, 🔧 Consertar ou 📨 Só enviar aqui embaixo.</p></div>`;
  const gera = async (x) => {
    const antes = st.foto; st.foto = x.foto || '';
    const tmp = document.createElement('div'); tmp.style.cssText = 'position:absolute;left:-10000px;top:0;width:794px'; tmp.innerHTML = folha(x.cv, false); document.body.appendChild(tmp);
    try { return await gerarPdf(tmp.querySelector('#cv-folha') || tmp.firstElementChild, 'Curriculo ' + String(x.nome || 'motorista').trim(), true); } finally { tmp.remove(); st.foto = antes; }
  };
  box.querySelectorAll('[data-pronto-pdf]').forEach((b) => { b.onclick = async () => {
    const x = L[Number(b.dataset.prontoPdf)], t0 = b.textContent; b.disabled = true; b.textContent = '⏳ Gerando…';
    try { const blob = await gera(x), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Curriculo ' + String(x.nome || '').trim() + '.pdf'; document.body.appendChild(a); a.click(); a.remove();
      b.textContent = '✅ Baixado: toque pra abrir'; } catch (e) { b.textContent = '⚠️ Tenta de novo'; }
    setTimeout(() => { b.textContent = t0; b.disabled = false; }, 2500); }; });
  box.querySelectorAll('[data-pronto-zap]').forEach((b) => { b.onclick = async () => {
    const x = L[Number(b.dataset.prontoZap)], t0 = b.textContent, nome = 'Curriculo ' + String(x.nome || 'motorista').trim(); b.disabled = true; b.textContent = '⏳ Preparando…';
    try { const blob = await gera(x), arq = new File([blob], nome + '.pdf', { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) await navigator.share({ files: [arq], title: nome, text: 'Currículo' });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome + '.pdf'; a.click(); }
      b.textContent = t0; } catch (e) { b.textContent = e && e.name === 'AbortError' ? t0 : '⚠️ Tenta de novo'; }
    setTimeout(() => { b.textContent = t0; b.disabled = false; }, 2000); }; });
}

// 💼 Vagas abertas (SINE + outras) que combinam com a função e a cidade do currículo
const semAcento = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const TERMOS_AREA = { motorista: ['motorista'], ajudante: ['ajudante', 'auxiliar de carga', 'carga e descarga', 'carregador', 'conferente'], operador: ['operador'] };
const PALAVRAS_FRACAS = ['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'cnh', 'anos', 'com', 'experiencia'];
function termosDaFuncao(cv) {
  if (TERMOS_AREA[cv.area]) return TERMOS_AREA[cv.area];
  const t = semAcento(String(cv.titulo || '').split('·')[0] + ' ' + (cv.objetivo || '').split(/[.,]/)[0]);
  if (/motorista/.test(t)) return TERMOS_AREA.motorista;
  if (/operador/.test(t)) return TERMOS_AREA.operador;
  if (/ajudante/.test(t)) return TERMOS_AREA.ajudante;
  const ps = semAcento(String(cv.titulo || '').split('·')[0]).split(/[^a-z]+/).filter((w) => w.length > 3 && !PALAVRAS_FRACAS.includes(w));
  return ps.length ? [ps.sort((a, b) => b.length - a.length)[0]] : [];
}
async function vagasQueCombinam(cv) {
  const termos = termosDaFuncao(cv);
  if (!termos.length) return [];
  const minhaCidade = semAcento(String(cv.cidade || '').split(/[-,/]/)[0]).trim();
  const limite = (p) => Promise.race([p.catch(() => ({ itens: [] })), new Promise((ok) => setTimeout(() => ok({ itens: [] }), 9000))]);
  const [a, b] = await Promise.all([limite(buscarVagas()), limite(buscarOutrasVagas())]);
  const todas = [...(a.itens || []).map((v) => ({ ...v, fonte: 'sine' })), ...(b.itens || []).map((v) => ({ ...v, fonte: 'outras' }))];
  return todas
    .filter((v) => termos.some((t) => semAcento(v.cargo).includes(t)))
    .filter((v) => cv.area !== 'motorista' || !/ajudante|auxiliar/.test(semAcento(v.cargo)))
    .map((v) => ({ ...v, perto: !!minhaCidade && semAcento(v.cidadeBase || v.cidade).trim() === minhaCidade }))
    .sort((x, y) => Number(y.perto) - Number(x.perto) || (y.quantidade || 1) - (x.quantidade || 1))
    .slice(0, 6);
}
// 📨 Mandar o currículo pra TRA (Banco de Currículos: a TRA envia pras empresas que estão contratando). Grátis.
let envioAtivo = null;
async function boxEnviar(el) {
  const box = el.querySelector('#cv-enviar');
  if (!box) return;
  box.style.display = 'none';
  if (envioAtivo === null) { try { envioAtivo = !!(await (await fetch('/api/curriculo-enviar')).json()).ativo; } catch (e) { envioAtivo = false; } }
  if (!envioAtivo) return;
  box.style.display = '';
  const r = rascLer() || {};
  if (r.enviadoTra) { box.innerHTML = '<h2>✅ Teu currículo já está com a TRA</h2><p class="cv-aviso" style="margin:0">Quando aparecer vaga pra tua função, a gente manda pra empresa e te chama no WhatsApp.</p>'; return; }
  box.innerHTML = `<h2>📨 Manda teu currículo pra TRA</h2>
    <p class="cv-aviso" style="margin:0 0 8px">A TRA recebe pedido de empresa que está contratando motorista, ajudante e operador. Deixa teu currículo com a gente que a gente indica. É de graça.</p>
    <label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:0"><input type="checkbox" id="cv-autorizo"> Autorizo a TRA a guardar meu currículo e enviar para empresas que estão contratando. Posso pedir pra tirar quando quiser pelo WhatsApp da TRA.</label>
    <button class="cv-btn" id="cv-mandar">📨 Mandar meu currículo pra TRA</button><div id="cv-enviomsg"></div>`;
  box.querySelector('#cv-mandar').onclick = async (e) => {
    const bt = e.target, msg = box.querySelector('#cv-enviomsg');
    if (!box.querySelector('#cv-autorizo').checked) { msg.innerHTML = '<div class="cv-erro">⚠️ Marca a autorização aí em cima.</div>'; return; }
    bt.disabled = true; bt.textContent = '⏳ Enviando…'; msg.innerHTML = '';
    try {
      const r2 = await fetch('/api/curriculo-enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cv: st.cv, foto: st.foto, pago: st.pago, turbo: st.turbo, autorizo: true }) });
      const j = await r2.json();
      if (!r2.ok || !j.ok) throw new Error(j.erro || 'Não deu certo agora.');
      rascSalvar({ enviadoTra: true }); boxEnviar(el);
    } catch (err) { bt.disabled = false; bt.textContent = '📨 Mandar meu currículo pra TRA'; msg.innerHTML = `<div class="cv-erro">⚠️ ${esc(err.message)}</div>`; }
  };
}

async function mostrarVagas(el, cv) {
  const box = el.querySelector('#cv-vagas');
  if (!box) return;
  box.innerHTML = '<p class="cv-aviso" style="margin:0">⏳ Procurando vagas abertas pra ti…</p>';
  let lista = [];
  try { lista = await vagasQueCombinam(cv); } catch (e) {}
  if (!lista.length) { box.innerHTML = `<h2>💼 Vagas abertas</h2><p class="cv-aviso" style="margin:0">Hoje não achamos vaga aberta da tua função. As vagas mudam todo dia: <a href="/vagas">ver todas as vagas</a>.</p>`; return; }
  const slug = (c) => semAcento(c).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  box.innerHTML = `<h2>💼 Vagas abertas que combinam contigo</h2>
    ${lista.map((v) => {
      const cid = v.cidadeBase ? v.cidadeBase.charAt(0) + v.cidadeBase.slice(1).toLowerCase() : (v.cidade || '');
      const link = v.fonte === 'outras' ? (v.link || '/vagas/outras') : '/vagas' + (v.cidadeBase ? '/' + slug(v.cidadeBase) : '');
      return `<a href="${esc(link)}"${/^https?:/.test(link) ? ' target="_blank" rel="noopener nofollow"' : ''} style="display:block;text-decoration:none;color:inherit;border:1px solid #e3e7e3;border-radius:10px;padding:10px;margin-top:8px">
        <b>${esc(v.cargo)}</b>${(v.quantidade || 1) > 1 ? ` · ${v.quantidade} vagas` : ''}<br>
        <small>📍 ${esc(cid)}${v.perto ? ' (na tua cidade)' : ''}${v.empresa ? ' · ' + esc(v.empresa) : ''} · ${v.fonte === 'sine' ? 'SINE' : 'Outras vagas'}</small></a>`;
    }).join('')}
    <a class="cv-btn sec" style="text-align:center;text-decoration:none" href="/vagas">Ver todas as vagas</a>`;
}

// 📄 PDF A4: copia o currículo numa largura fixa de folha (794 px), no TOPO da página (sem depender da rolagem do celular),
// fotografa (html2canvas) e divide em páginas A4 (jsPDF). Antes saía em branco quando a página estava rolada.
async function gerarPdf(folhaEl, nome, soArquivo) {
  await carregarScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js', 'html2canvas');
  await carregarScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js', 'jspdf');
  const caixa = document.createElement('div');
  caixa.style.cssText = 'position:absolute;top:0;left:0;width:794px;background:#fff;z-index:-1;pointer-events:none';
  const copia = folhaEl.cloneNode(true); copia.removeAttribute('id'); copia.setAttribute('data-pdf', '1'); copia.style.cssText = 'max-width:none;width:794px;box-shadow:none;margin:0';
  const h3 = copia.querySelector('.cab h3'); if (h3 && h3.dataset.tam) h3.style.fontSize = h3.dataset.tam + 'px'; // no PDF (folha A4) o nome usa o tamanho cheio
  caixa.appendChild(copia); document.body.appendChild(caixa);
  const sx = window.scrollX, sy = window.scrollY;
  try {
    window.scrollTo(0, 0);
    await Promise.all([...copia.querySelectorAll('img')].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; }))));
    let cortes = [];
    // ✂️ pontos onde pode virar a página (medidos na cópia que vira imagem): antes de um título ou de uma linha, nunca no meio da faixa cinza nem separando o título do texto dele
    const medir = (doc) => {
      const c = doc.querySelector('[data-pdf]'); if (!c) return; const topo = c.getBoundingClientRect().top;
      cortes = [...c.querySelectorAll('.corpo h4, .exp, .emp, .lin, .ativ li, .tx, .corpo > ul li, .rod')].filter((e) => {
        const ant = e.previousElementSibling || (e.tagName === 'LI' ? e.parentElement.previousElementSibling : null);
        return !(ant && ant.tagName === 'H4') && !(e.tagName === 'LI' && !e.previousElementSibling && e.parentElement.parentElement.classList.contains('ativ'));
      }).map((e) => e.getBoundingClientRect().top - topo - 6).sort((x, z) => x - z);
    };
    const cv = await window.html2canvas(copia, { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0, windowWidth: 794, width: 794, x: 0, y: 0, onclone: medir });
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const pxPag = Math.floor(cv.width * 297 / 210); // altura de uma página A4 em pixels do desenho
    const k = cv.width / 794; cortes = cortes.map((c) => Math.round(c * k));
    const margem = Math.round(28 * k); // espaço no alto das páginas seguintes
    for (let y = 0, n = 0; y < cv.height - 10; n++) {
      const cabe = pxPag - (n ? margem : 0);
      let fim = y + cabe;
      if (fim < cv.height) { const bons = cortes.filter((c) => c > y + cabe * 0.4 && c <= fim); if (bons.length) fim = bons[bons.length - 1]; } else fim = cv.height;
      const h = fim - y, top = n ? margem : 0, pg = document.createElement('canvas'); pg.width = cv.width; pg.height = h + top;
      const g = pg.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, pg.width, pg.height); g.drawImage(cv, 0, y, cv.width, h, 0, top, cv.width, h);
      if (n) pdf.addPage();
      pdf.addImage(pg.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, pg.height * 210 / cv.width);
      y = fim;
    }
    if (soArquivo) return pdf.output('blob');
    pdf.save(nome + '.pdf');
  } finally { caixa.remove(); window.scrollTo(sx, sy); }
}
function ateQuando() { const r = rascLer(), t = new Date((r && (r.pagoEm || r.em)) || Date.now()); t.setDate(t.getDate() + RASC_DIAS); return String(t.getDate()).padStart(2, '0') + '/' + String(t.getMonth() + 1).padStart(2, '0'); }
function carregarScript(src, global) {
  if (window[global]) return Promise.resolve();
  return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
}
function base64(f) { return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(f); }); }
function carregarImg(f) { return new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = URL.createObjectURL(f); }); }
async function imagemReduzida(f, max) {
  const i = await carregarImg(f), k = Math.min(1, max / Math.max(i.width, i.height));
  const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85);
}
// 📷 recorta a foto da pessoa de dentro do currículo (imagem ou página 1 do PDF), pela caixa em % que a IA achou
async function fotoDoCurriculo(arq, cx) {
  let fonte;
  if (arq.tipo === 'application/pdf') {
    await carregarScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', 'pdfjsLib');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    const bin = atob(arq.base64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const pdf = await window.pdfjsLib.getDocument({ data: u8 }).promise, pg = await pdf.getPage(1), vp = pg.getViewport({ scale: 2.2 });
    fonte = document.createElement('canvas'); fonte.width = vp.width; fonte.height = vp.height;
    await pg.render({ canvasContext: fonte.getContext('2d'), viewport: vp }).promise;
  } else fonte = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = 'data:' + (arq.tipo || 'image/jpeg') + ';base64,' + arq.base64; });
  const W0 = fonte.width, H0 = fonte.height, pad = 0.02;
  let x = Math.max(0, (Number(cx.x) / 100 - pad) * W0), y = Math.max(0, (Number(cx.y) / 100 - pad) * H0), w = Math.min(W0 - x, (Number(cx.w) / 100 + 2 * pad) * W0), h = Math.min(H0 - y, (Number(cx.h) / 100 + 2 * pad) * H0);
  if (w < 20 || h < 20) throw new Error('foto pequena');
  const W = 420, H = 500, k = W / H; // 3x4, centrado na caixa
  if (w / h > k) { const nw = h * k; x += (w - nw) / 2; w = nw; } else { const nh = w / k; y += (h - nh) / 2; h = nh; }
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(fonte, x, y, w, h, 0, 0, W, H);
  return c.toDataURL('image/jpeg', 0.88);
}
async function fotoQuadrada(f) {
  // retrato 3x4 (estilo foto de currículo), puxando um pouco pra cima pra pegar o rosto
  const i = await carregarImg(f), W = 420, H = 500, k = W / H;
  let w = i.width, h = w / k; if (h > i.height) { h = i.height; w = h * k; }
  const x = (i.width - w) / 2, y = Math.max(0, Math.min(i.height - h, (i.height - h) / 2 - h * 0.08));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  c.getContext('2d').drawImage(i, x, y, w, h, 0, 0, W, H);
  return c.toDataURL('image/jpeg', 0.88);
}
