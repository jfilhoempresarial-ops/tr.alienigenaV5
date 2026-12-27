// 🧮 CALCULADORA DE FRETE DO CAMINHONEIRO — grátis
// O motorista põe a viagem (km, consumo, diesel, pedágio, gastos) e o valor oferecido → vê o custo, o lucro, o R$/km e se o frete "vale ou não vale".
// Guarda os últimos valores no celular. O piso mínimo oficial fica na calculadora da ANTT (link): a tabela muda várias vezes por ano.

const LS = 'tra_calc_frete';
const CAMPOS = [
  ['km', 'Distância da viagem (km)', 'Ex.: 1200', 'Só a ida, carregado'],
  ['kmVolta', 'Volta vazio (km)', 'Ex.: 0', 'Se for voltar sem carga, quantos km'],
  ['consumo', 'Consumo do caminhão (km por litro)', 'Ex.: 2,3', 'Quantos km faz com 1 litro'],
  ['diesel', 'Preço do diesel (R$ por litro)', 'Ex.: 6,49', ''],
  ['pedagio', 'Pedágio (R$)', 'Ex.: 380', 'Se o contratante paga o vale-pedágio, deixe 0'],
  ['arla', 'ARLA 32 (R$)', 'Ex.: 60', ''],
  ['comida', 'Comida, banho e pernoite (R$)', 'Ex.: 250', ''],
  ['chapa', 'Chapa / descarga (R$)', 'Ex.: 150', ''],
  ['manut', 'Pneu e manutenção (R$ por km)', 'Ex.: 0,50', 'Quanto você separa por km rodado pro desgaste'],
  ['outros', 'Outros gastos (R$)', 'Ex.: 100', 'Seguro, rastreador, parcela da viagem…'],
  ['comissao', 'Comissão do motorista (%)', 'Ex.: 12', 'Se você paga motorista; dono que dirige deixa 0'],
  ['frete', 'Valor do frete oferecido (R$)', 'Ex.: 7500', ''],
  ['piso', 'Piso mínimo da ANTT (R$) · opcional', 'Ex.: 6900', 'Calcule no site oficial da ANTT (link abaixo)'],
];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v) => { const n = Number(String(v || '').replace(/\./g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
const numKm = (v) => { const s = String(v || '').trim(); return s.indexOf(',') >= 0 ? num(s) : (Number(s) > 0 ? Number(s) : 0); }; // 2.3 ou 2,3
const brl = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CSS = `
.cf-pag{max-width:720px;margin:0 auto;padding:18px 14px 60px}
.cf-topo{background:linear-gradient(135deg,var(--cor-primaria-escura,#0f2d1a),var(--cor-primaria,#1c6e3a));color:#fff;border-radius:16px;padding:22px 18px;margin-bottom:16px}
.cf-topo h1{margin:0 0 6px;font-size:1.55rem;line-height:1.15}.cf-topo p{margin:0;opacity:.92}
.cf-gratis{display:inline-block;margin-top:12px;background:#a3e635;color:#0f2d1a;font-weight:800;border-radius:999px;padding:6px 14px}
.cf-box{background:#fff;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.cf-grade{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}
.cf-grade label{display:block;font-size:.85rem;font-weight:600;margin:8px 0 3px}
.cf-grade input{width:100%;box-sizing:border-box;border:1px solid #cfd6cf;border-radius:10px;padding:10px;font:inherit;font-size:1rem}
.cf-grade small{display:block;color:#777;font-size:.72rem;margin-top:2px}
.cf-btn{display:block;width:100%;border:0;border-radius:12px;padding:15px;font-size:1.05rem;font-weight:800;cursor:pointer;background:var(--cor-primaria,#1c6e3a);color:#fff;margin-top:12px;text-align:center;text-decoration:none;box-sizing:border-box}
.cf-btn.sec{background:#e9efe9;color:#1a1a1a;font-weight:700}
.cf-ver{border-radius:14px;padding:16px;text-align:center;color:#fff;margin-bottom:12px}
.cf-ver b{display:block;font-size:1.6rem}.cf-ver.ok{background:#17803a}.cf-ver.apertado{background:#c98a00}.cf-ver.nao{background:#c0262d}
.cf-lin{display:flex;justify-content:space-between;border-bottom:1px dashed #e1e6e1;padding:7px 2px;font-size:.98rem}
.cf-lin.tot{font-weight:800;border-bottom:2px solid #cfd6cf}
.cf-alerta{background:#fdecec;color:#9b1c1c;border-radius:10px;padding:10px;margin-top:10px;font-size:.92rem}
.cf-dica{background:#f1f6f1;border-radius:10px;padding:10px;margin-top:10px;font-size:.9rem}
.cf-mais{display:flex;gap:8px;flex-wrap:wrap}.cf-mais a{flex:1;min-width:200px}
@media (max-width:520px){.cf-grade{grid-template-columns:1fr}}
`;

export function renderCalculadoraFrete(app) {
  let salvo = {}; try { salvo = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) {}
  app.innerHTML = `<style>${CSS}</style><div class="cf-pag">
    <div class="cf-topo"><h1>🧮 Calculadora de Frete do Caminhoneiro</h1>
      <p>Antes de aceitar a carga, veja quanto a viagem vai custar, quanto sobra no seu bolso e se o frete vale a pena.</p>
      <span class="cf-gratis">100% grátis</span></div>
    <div class="cf-box"><div class="cf-grade">
      ${CAMPOS.map(([k, t, ph, d]) => `<div><label for="cf-${k}">${t}</label><input id="cf-${k}" data-k="${k}" inputmode="decimal" placeholder="${ph}" value="${esc(salvo[k] || '')}">${d ? `<small>${d}</small>` : ''}</div>`).join('')}
    </div>
    <button class="cf-btn" id="cf-calc">Calcular</button>
    <a class="cf-btn sec" href="https://calculadorafrete.antt.gov.br/" target="_blank" rel="noopener">🔎 Ver o piso mínimo na calculadora oficial da ANTT</a>
    </div>
    <div id="cf-res"></div>
    <div class="cf-box"><b>Mais da TRA pro motorista</b><div class="cf-mais" style="margin-top:8px">
      <a class="cf-btn sec" href="/simulado">📝 Prova Simulado Detran · R$ 4,99</a><a class="cf-btn sec" href="/curriculo">📄 Currículo pronto</a><a class="cf-btn sec" href="/fretes">🚚 Fretes</a><a class="cf-btn sec" href="/vagas">💼 Vagas</a>
    </div></div></div>`;
  app.querySelector('#cf-calc').onclick = () => calcular(app);
  if (salvo.km && salvo.frete) calcular(app, true);
}

function calcular(app, silencioso) {
  const v = {}; app.querySelectorAll('[data-k]').forEach((i) => { v[i.dataset.k] = i.value.trim(); });
  try { localStorage.setItem(LS, JSON.stringify(v)); } catch (e) {}
  const km = num(v.km), volta = num(v.kmVolta), consumo = numKm(v.consumo), diesel = numKm(v.diesel), frete = num(v.frete), piso = num(v.piso);
  const res = app.querySelector('#cf-res');
  if (!km || !consumo || !diesel || !frete) { if (!silencioso) res.innerHTML = '<div class="cf-box"><div class="cf-alerta">Preencha pelo menos a distância, o consumo, o preço do diesel e o valor do frete.</div></div>'; return; }
  const kmTot = km + volta, litros = kmTot / consumo, cDiesel = litros * diesel, cManut = kmTot * numKm(v.manut);
  const fixos = num(v.pedagio) + num(v.arla) + num(v.comida) + num(v.chapa) + num(v.outros);
  const comissao = frete * Math.min(num(v.comissao), 100) / 100;
  const custo = cDiesel + cManut + fixos + comissao, lucro = frete - custo, margem = lucro / frete * 100;
  const empate = (cDiesel + cManut + fixos) / (1 - Math.min(num(v.comissao), 100) / 100 || 1);
  const ver = lucro <= 0 ? ['nao', '❌ NÃO VALE', 'Esse frete dá prejuízo.'] : margem < 15 ? ['apertado', '⚠️ APERTADO', 'Sobra pouco. Tente negociar.'] : ['ok', '✅ VALE', 'Esse frete paga os custos e deixa lucro.'];
  const L = (t, val, cl) => `<div class="cf-lin ${cl || ''}"><span>${t}</span><span>${val}</span></div>`;
  const txtZap = '🧮 Calculei o frete na TRA:%0A' + encodeURIComponent(`Viagem ${km} km${volta ? ' + ' + volta + ' km vazio' : ''} · Frete ${brl(frete)} · Custo ${brl(custo)} · Sobra ${brl(lucro)} (${margem.toFixed(1).replace('.', ',')}%) · ${ver[1].replace(/[^A-ZÃÉ ]/g, '').trim()}`) + '%0A' + encodeURIComponent('Faça o seu: tralienigena.com.br/calculadora-frete');
  res.innerHTML = `<div class="cf-box">
    <div class="cf-ver ${ver[0]}"><b>${ver[1]}</b>${ver[2]}</div>
    ${L('🛣️ Km total rodado', kmTot.toLocaleString('pt-BR') + ' km')}
    ${L('⛽ Diesel (' + litros.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' litros)', brl(cDiesel))}
    ${cManut ? L('🔧 Pneu e manutenção', brl(cManut)) : ''}
    ${num(v.pedagio) ? L('🚧 Pedágio', brl(num(v.pedagio))) : ''}${num(v.arla) ? L('💧 ARLA 32', brl(num(v.arla))) : ''}
    ${num(v.comida) ? L('🍽️ Comida, banho e pernoite', brl(num(v.comida))) : ''}${num(v.chapa) ? L('📦 Chapa / descarga', brl(num(v.chapa))) : ''}
    ${num(v.outros) ? L('➕ Outros gastos', brl(num(v.outros))) : ''}${comissao ? L('👨‍✈️ Comissão do motorista', brl(comissao)) : ''}
    ${L('💸 Custo total da viagem', brl(custo), 'tot')}
    ${L('💰 Frete oferecido', brl(frete))}
    ${L(lucro >= 0 ? '✅ Sobra no bolso' : '❌ Prejuízo', brl(lucro) + ' (' + margem.toFixed(1).replace('.', ',') + '%)', 'tot')}
    ${L('📏 Frete por km rodado', brl(frete / kmTot) + '/km')}
    ${L('📏 Custo por km rodado', brl(custo / kmTot) + '/km')}
    ${L('⚖️ Frete mínimo pra não ter prejuízo', brl(empate))}
    ${piso && frete < piso ? `<div class="cf-alerta">🚨 O frete oferecido está <b>abaixo do piso mínimo da ANTT</b> (${brl(piso)}). Contratar abaixo do piso é proibido pela Lei 13.703/2018.</div>` : ''}
    ${piso && frete >= piso ? `<div class="cf-dica">✔️ O frete está acima do piso mínimo da ANTT (${brl(piso)}).</div>` : ''}
    <div class="cf-dica">💡 O piso da ANTT não inclui o pedágio: pela lei, o vale-pedágio é pago à parte pelo contratante. E o piso é o mínimo legal, não garante que a viagem pague o seu custo: por isso confira sempre a conta acima.</div>
    <a class="cf-btn" href="https://wa.me/?text=${txtZap}" target="_blank" rel="noopener">📤 Mandar esse cálculo no WhatsApp</a>
    <p style="font-size:.75rem;color:#777;margin-top:8px">Conta aproximada, com os valores que você informou. Confira antes de fechar o frete.</p></div>`;
  if (!silencioso) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
