// 📢 27/12 (Júlio) · RECLAME AQUI MOTORISTA
// O motorista avalia onde carrega e descarrega: estrelas, quanto tempo esperou, se tinha banheiro, água, lugar pra descansar,
// se foi bem tratado e se cobraram taxa. Primeiro procura no cadastro da TRA; se não achar, procura no Google (pelo painel);
// se não existir, "➕ Incluir este lugar" com a localização.
// · Estrelas e ícones aparecem na hora. Comentário, lugar novo e resposta da empresa passam pela aprovação da TRA (um toque no painel).
// · Nome é obrigatório (aparece só o primeiro nome + inicial). WhatsApp é opcional e fica só com a TRA (nunca aparece no site).
// · Tudo passa por /api/reclame (Vercel) → painel TRA Empresas, que grava no site. A avaliação também fica nas "Últimas avaliações".
import { buscarTodasEmpresas } from '../services/empresas.service.js';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config.js';

const TIPOS = [
  ['descarga', '🏭 Local de carga e descarga'], ['posto', '⛽ Posto/Conveniência'], ['restaurante', '🍽️ Restaurante/Hospedagem'],
  ['mecanico', '🔧 Mecânico'], ['borracharia', '🛞 Borracharia'], ['outro', '📍 Outro'],
];
const ESPERAS = [['2h', 'Até 2 horas'], ['meio', 'Meio dia'], ['1d', '1 dia'], ['2d', '2 dias ou mais']];
const ITENS = [
  ['banheiro', '🚻', 'Tem banheiro'], ['agua', '💧', 'Tem água'], ['dormir', '🛏️', 'Dá pra dormir com segurança'],
  ['acompanhante', '👩', 'Pode ficar com acompanhante'], ['taxa', '💸', 'Cobra descarga/chapa'],
];

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const estrelas = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const COR = '#b3261e';
const BTN = `display:block;width:100%;box-sizing:border-box;padding:13px;border:0;border-radius:12px;font:inherit;font-weight:800;font-size:1rem;cursor:pointer`;
const CAMPO = `display:block;width:100%;box-sizing:border-box;padding:11px;border:1px solid #ccc;border-radius:10px;font:inherit;font-size:1rem;margin:4px 0 10px`;

async function api(corpo) {
  const r = await fetch('/api/reclame', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.erro || 'Não deu certo agora. Tenta de novo em 1 minuto.');
  return j;
}

async function lerAvaliacoes() {
  // as mais recentes do site (índice simples) e filtra as do Reclame Aqui aqui mesmo
  const snap = await getDocs(query(collection(db, 'avaliacoes'), orderBy('criadoEm', 'desc'), limit(400)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a) => a.tipo === 'reclame');
}

export async function renderReclame(container) {
  const st = { empresas: null, avaliacoes: [], cidade: '', alvo: null };
  container.innerHTML = `<section style="max-width:720px;margin:0 auto;padding:12px">
    <div style="background:linear-gradient(135deg,${COR},#e8590c);color:#fff;border-radius:18px;padding:18px">
      <h1 style="margin:0;font-size:1.5rem">📢 Reclame Aqui Motorista</h1>
      <p style="margin:6px 0 0;opacity:.95">Avalie onde você carrega e descarrega. Quanto tempo esperou, se tinha banheiro, água e se foi bem tratado. Sua avaliação ajuda o próximo motorista.</p>
    </div>
    <div id="rcl-passo" style="margin-top:14px"></div>
    <h2 style="margin:22px 0 6px;font-size:1.2rem">🏆 Ranking por cidade</h2>
    <div id="rcl-cidades"></div>
    <div id="rcl-ranking"><p style="color:#666">Carregando…</p></div>
    <h2 style="margin:22px 0 6px;font-size:1.2rem">🕑 Últimas avaliações</h2>
    <div id="rcl-ultimas"><p style="color:#666">Carregando…</p></div>
  </section>`;
  const $ = (s) => container.querySelector(s);

  // ── passo 1: procurar o lugar ──
  function passoBusca(msg) {
    st.alvo = null;
    $('#rcl-passo').innerHTML = `<div style="background:#fff;border:1px solid #eee;border-radius:16px;padding:14px">
      ${msg ? `<p style="background:#eef7ef;color:#14381f;border-radius:10px;padding:10px;margin:0 0 10px;font-weight:700">${msg}</p>` : ''}
      <b>⭐ Avaliar um lugar</b>
      <form id="rcl-f" style="margin-top:8px">
        <input id="rcl-q" placeholder="Nome da empresa (ex.: Cimento Apodi)" style="${CAMPO}" required>
        <input id="rcl-c" placeholder="Cidade (ex.: Sobral)" style="${CAMPO}">
        <button style="${BTN};background:${COR};color:#fff">🔎 Procurar</button>
      </form>
      <div id="rcl-res"></div></div>`;
    $('#rcl-f').onsubmit = (e) => { e.preventDefault(); procurar($('#rcl-q').value, $('#rcl-c').value); };
  }

  async function procurar(q, cidade) {
    const res = $('#rcl-res');
    res.innerHTML = '<p style="color:#666">Procurando no cadastro da TRA…</p>';
    if (!st.empresas) { try { st.empresas = await buscarTodasEmpresas(); } catch (e) { st.empresas = []; } }
    const nq = norm(q), nc = norm(cidade);
    const achadas = st.empresas.filter((e) => norm(e.nome).includes(nq) && (!nc || norm(e.cidade).includes(nc))).slice(0, 8);
    const item = (x, i, origem) => `<button data-esc="${origem}:${i}" style="display:block;width:100%;text-align:left;margin:6px 0;padding:11px;border:1px solid #ddd;border-radius:12px;background:#fafafa;font:inherit;cursor:pointer"><b>${esc(x.nome)}</b><br><small style="color:#666">${esc(x.endereco || '')}${x.cidade ? ' · ' + esc(x.cidade) : ''}</small></button>`;
    res.innerHTML = (achadas.length ? `<p style="margin:10px 0 0"><b>No cadastro da TRA:</b></p>${achadas.map((x, i) => item(x, i, 's')).join('')}` : '<p style="margin:10px 0 0">Não achei no cadastro da TRA.</p>') +
      `<button id="rcl-google" style="${BTN};background:#eef7ef;color:#14381f;margin-top:8px">🌐 Procurar no Google</button><div id="rcl-g"></div>`;
    const ligar = (lista, origem) => res.querySelectorAll(`[data-esc^="${origem}:"]`).forEach((b) => { b.onclick = () => passoAvaliar(lista[Number(b.dataset.esc.split(':')[1])], origem); });
    ligar(achadas, 's');
    $('#rcl-google').onclick = async () => {
      const g = $('#rcl-g');
      g.innerHTML = '<p style="color:#666">Procurando no Google…</p>';
      let lista = [];
      try { lista = (await api({ acao: 'buscar', q, cidade })).lugares || []; } catch (e) { g.innerHTML = `<p style="color:${COR}">${esc(e.message)}</p>`; return; }
      g.innerHTML = (lista.length ? `<p style="margin:10px 0 0"><b>No Google:</b></p>${lista.map((x, i) => item(x, i, 'g')).join('')}` : '<p>Também não achei no Google.</p>') +
        `<button id="rcl-novo" style="${BTN};background:#fff;color:${COR};border:2px dashed ${COR};margin-top:8px">➕ Incluir este lugar</button>`;
      ligar(lista, 'g');
      $('#rcl-novo').onclick = () => passoAvaliar({ nome: q, cidade, novo: true }, 'n');
    };
  }

  // ── passo 2: avaliar ──
  function passoAvaliar(lugar, origem) {
    st.alvo = { ...lugar, origem };
    const novo = origem === 'n';
    $('#rcl-passo').innerHTML = `<div style="background:#fff;border:1px solid #eee;border-radius:16px;padding:14px">
      <button id="rcl-volta" style="background:none;border:0;color:#1f7a3a;font-weight:700;padding:0;cursor:pointer">⬅ Voltar</button>
      <h3 style="margin:8px 0">${novo ? '➕ Lugar novo' : esc(lugar.nome)}</h3>
      ${novo ? `<label>Nome do lugar<input id="rcl-nn" value="${esc(lugar.nome)}" style="${CAMPO}"></label>
        <label>Cidade<input id="rcl-nc" value="${esc(lugar.cidade || '')}" style="${CAMPO}"></label>
        <label>Que lugar é?<select id="rcl-nt" style="${CAMPO}">${TIPOS.map((t) => `<option value="${t[0]}">${t[1]}</option>`).join('')}</select></label>
        <button type="button" id="rcl-gps" style="${BTN};background:#eef7ef;color:#14381f;margin-bottom:10px">📍 Estou aqui: salvar a localização</button>` : ''}
      ${origem === 'g' ? `<label>Que lugar é?<select id="rcl-nt" style="${CAMPO}">${TIPOS.map((t) => `<option value="${t[0]}">${t[1]}</option>`).join('')}</select></label>` : ''}
      <p style="margin:6px 0 2px"><b>Nota geral</b></p>
      <div id="rcl-est" style="font-size:2.2rem;color:#f5a623;letter-spacing:4px;cursor:pointer">${[1, 2, 3, 4, 5].map((n) => `<span data-n="${n}">☆</span>`).join('')}</div>
      <p style="margin:10px 0 4px"><b>Você foi</b></p>
      <div id="rcl-op">${[['carregar', 'Carregar'], ['descarregar', 'Descarregar'], ['os dois', 'Os dois']].map((o) => `<button type="button" data-op="${o[0]}" class="chip">${o[1]}</button>`).join(' ')}</div>
      <p style="margin:10px 0 4px"><b>Quanto tempo esperou?</b></p>
      <div id="rcl-esp">${ESPERAS.map((o) => `<button type="button" data-esp="${o[0]}" class="chip">${o[1]}</button>`).join(' ')}</div>
      <p style="margin:10px 0 4px"><b>Tinha / aconteceu</b> <small style="color:#666">(toque pra marcar)</small></p>
      <div id="rcl-it">${ITENS.map((o) => `<button type="button" data-it="${o[0]}" class="chip">${o[1]} ${o[2]}</button>`).join(' ')}</div>
      <label style="display:block;margin-top:12px">Conte como foi <small style="color:#666">(opcional · passa pela TRA antes de aparecer)</small><textarea id="rcl-com" rows="3" maxlength="600" style="${CAMPO}"></textarea></label>
      <label>Seu nome *<input id="rcl-nome" maxlength="60" style="${CAMPO}" placeholder="Aparece só o primeiro nome"></label>
      <label>Seu WhatsApp <small style="color:#666">(opcional · só a TRA vê)</small><input id="rcl-wa" inputmode="tel" maxlength="20" style="${CAMPO}"></label>
      <p id="rcl-erro" style="color:${COR};font-weight:700"></p>
      <button id="rcl-env" style="${BTN};background:${COR};color:#fff">📢 Enviar avaliação</button></div>`;
    const sel = { estrelas: 0, operacao: '', espera: '', itens: {} };
    $('#rcl-volta').onclick = () => passoBusca();
    $('#rcl-est').querySelectorAll('[data-n]').forEach((s) => { s.onclick = () => { sel.estrelas = Number(s.dataset.n); $('#rcl-est').querySelectorAll('[data-n]').forEach((x) => { x.textContent = Number(x.dataset.n) <= sel.estrelas ? '★' : '☆'; }); }; });
    const grupo = (id, attr, campo) => $(id).querySelectorAll(`[${attr}]`).forEach((b) => { b.onclick = () => { sel[campo] = b.getAttribute(attr); $(id).querySelectorAll(`[${attr}]`).forEach((x) => x.classList.toggle('chip--ativo', x === b)); }; });
    grupo('#rcl-op', 'data-op', 'operacao'); grupo('#rcl-esp', 'data-esp', 'espera');
    $('#rcl-it').querySelectorAll('[data-it]').forEach((b) => { b.onclick = () => { const k = b.dataset.it; sel.itens[k] = !sel.itens[k]; b.classList.toggle('chip--ativo', sel.itens[k]); }; });
    let geo = null;
    if (novo) $('#rcl-gps').onclick = () => {
      const b = $('#rcl-gps');
      if (!navigator.geolocation) { b.textContent = 'Seu celular não deixou pegar a localização'; return; }
      b.textContent = 'Pegando a localização…';
      navigator.geolocation.getCurrentPosition((p) => { geo = { lat: p.coords.latitude, lng: p.coords.longitude }; b.textContent = '✅ Localização salva'; },
        () => { b.textContent = '❌ Não consegui. Libere a localização e toque de novo'; }, { enableHighAccuracy: true, timeout: 15000 });
    };
    $('#rcl-env').onclick = async () => {
      const erro = $('#rcl-erro'), nome = $('#rcl-nome').value.trim();
      if (!sel.estrelas) { erro.textContent = 'Toque nas estrelas pra dar a nota.'; return; }
      if (nome.length < 2) { erro.textContent = 'Coloque seu nome.'; return; }
      const lugarEnv = novo ? { novo: true, nome: $('#rcl-nn').value.trim(), cidade: $('#rcl-nc').value.trim(), tipo: $('#rcl-nt').value, geo }
        : origem === 's' ? { empresaId: lugar.id } : { placeId: lugar.placeId, nome: lugar.nome, endereco: lugar.endereco, cidade: lugar.cidade, tipo: $('#rcl-nt').value, geo: lugar.lat ? { lat: lugar.lat, lng: lugar.lng } : null };
      if (novo && (!lugarEnv.nome || !lugarEnv.cidade)) { erro.textContent = 'Coloque o nome do lugar e a cidade.'; return; }
      const b = $('#rcl-env'); b.disabled = true; b.textContent = 'Enviando…'; erro.textContent = '';
      try {
        const r = await api({ acao: 'avaliar', lugar: lugarEnv, estrelas: sel.estrelas, operacao: sel.operacao, espera: sel.espera, itens: sel.itens, comentario: $('#rcl-com').value.trim(), nome, whatsapp: $('#rcl-wa').value.trim() });
        const temCom = !!$('#rcl-com').value.trim();
        passoBusca('✅ Avaliação publicada! ' + (temCom ? 'O comentário aparece depois que a TRA conferir. ' : '') + (r.lugarNovo ? 'O lugar entra no mapa da TRA depois da conferência.' : 'Valeu, motorista!'));
        carregar();
      } catch (e) { erro.textContent = e.message; b.disabled = false; b.textContent = '📢 Enviar avaliação'; }
    };
    $('#rcl-passo').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── a empresa responde ──
  function abrirResposta(av) {
    const box = container.querySelector(`[data-resp-box="${av.id}"]`);
    if (!box) return;
    box.innerHTML = `<div style="background:#f6f6f6;border-radius:10px;padding:10px;margin-top:8px">
      <input data-r="nome" placeholder="Seu nome e cargo na empresa *" style="${CAMPO}">
      <input data-r="wa" placeholder="WhatsApp da empresa (só a TRA vê) *" inputmode="tel" style="${CAMPO}">
      <textarea data-r="txt" rows="3" maxlength="600" placeholder="Sua resposta (passa pela TRA antes de aparecer)" style="${CAMPO}"></textarea>
      <button data-r="env" style="${BTN};background:#14381f;color:#fff">Enviar resposta</button><p data-r="msg" style="font-weight:700"></p></div>`;
    const g = (k) => box.querySelector(`[data-r="${k}"]`);
    g('env').onclick = async () => {
      if (g('nome').value.trim().length < 3 || g('wa').value.replace(/[^0-9]/g, '').length < 10 || g('txt').value.trim().length < 5) { g('msg').textContent = 'Preencha nome, WhatsApp e a resposta.'; return; }
      g('env').disabled = true;
      try { await api({ acao: 'responder', avaliacaoId: av.id, nome: g('nome').value.trim(), whatsapp: g('wa').value.trim(), texto: g('txt').value.trim() }); g('msg').textContent = '✅ Recebido! A resposta aparece depois que a TRA conferir.'; }
      catch (e) { g('msg').textContent = e.message; g('env').disabled = false; }
    };
  }

  function cardAvaliacao(a) {
    const it = a.itens || {};
    const icones = ITENS.filter((x) => it[x[0]]).map((x) => `<span title="${x[2]}">${x[1]} ${x[2]}</span>`).join(' · ');
    const espera = (ESPERAS.find((e) => e[0] === a.espera) || [])[1];
    return `<div style="background:#fff;border:1px solid #eee;border-radius:14px;padding:12px;margin:8px 0">
      <b>${esc(a.empresaNome)}</b>${a.empresaCidade ? ` <small style="color:#666">· ${esc(a.empresaCidade)}</small>` : ''}
      <div style="color:#f5a623;font-size:1.2rem">${estrelas(a.estrelas || (a.nota || 0) / 2)}</div>
      <small style="color:#444">${[a.operacao ? 'Foi ' + esc(a.operacao) : '', espera ? '⏱️ Esperou ' + espera.toLowerCase() : ''].filter(Boolean).join(' · ')}</small>
      ${icones ? `<p style="margin:6px 0 0;font-size:.9rem">${icones}</p>` : ''}
      ${a.comentario ? `<p style="font-style:italic;color:#555;margin:6px 0">“${esc(a.comentario)}”</p>` : ''}
      <small style="color:#777">— ${esc(a.nomeAvaliador || 'Motorista')}</small>
      ${a.resposta && a.resposta.texto ? `<div style="border-left:3px solid #1f7a3a;padding:6px 10px;margin-top:8px;background:#eef7ef;border-radius:0 8px 8px 0"><small><b>Resposta da empresa</b>${a.resposta.nome ? ' · ' + esc(a.resposta.nome) : ''}</small><br>${esc(a.resposta.texto)}</div>`
        : `<button data-resp="${a.id}" style="background:none;border:0;color:#1f7a3a;font-weight:700;padding:6px 0 0;cursor:pointer;font-size:.85rem">🏢 Sou dessa empresa e quero responder</button>`}
      <div data-resp-box="${a.id}"></div></div>`;
  }

  function desenharRanking() {
    const porLugar = new Map();
    st.avaliacoes.forEach((a) => {
      const k = a.empresaId || a.empresaNome;
      if (!porLugar.has(k)) porLugar.set(k, { nome: a.empresaNome, cidade: a.empresaCidade || '', soma: 0, n: 0 });
      const p = porLugar.get(k); p.soma += a.estrelas || (a.nota || 0) / 2; p.n += 1;
    });
    const lugares = [...porLugar.values()].map((p) => ({ ...p, media: p.soma / p.n }));
    const cidades = [...new Set(lugares.map((l) => l.cidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    $('#rcl-cidades').innerHTML = cidades.length > 1 ? `<div class="fretes-pagina__filtros"><button class="chip ${!st.cidade ? 'chip--ativo' : ''}" data-cid="">Todas</button>${cidades.map((c) => `<button class="chip ${st.cidade === c ? 'chip--ativo' : ''}" data-cid="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
    $('#rcl-cidades').querySelectorAll('[data-cid]').forEach((b) => { b.onclick = () => { st.cidade = b.dataset.cid; desenharRanking(); }; });
    const daqui = lugares.filter((l) => !st.cidade || l.cidade === st.cidade);
    if (!daqui.length) { $('#rcl-ranking').innerHTML = '<p style="color:#666">Ainda sem avaliações. Seja o primeiro!</p>'; return; }
    const linha = (l) => `<li style="margin:4px 0"><b>${esc(l.nome)}</b> <span style="color:#f5a623">${estrelas(l.media)}</span> <small style="color:#666">${l.media.toFixed(1)} · ${l.n} avaliaç${l.n > 1 ? 'ões' : 'ão'}${l.cidade && !st.cidade ? ' · ' + esc(l.cidade) : ''}</small></li>`;
    const piores = [...daqui].sort((a, b) => a.media - b.media || b.n - a.n).slice(0, 5);
    const melhores = [...daqui].sort((a, b) => b.media - a.media || b.n - a.n).slice(0, 5);
    $('#rcl-ranking').innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
      <div style="background:#fdecea;border-radius:14px;padding:12px"><b>😡 Piores pra esperar</b><ol style="margin:6px 0 0;padding-left:20px">${piores.map(linha).join('')}</ol></div>
      <div style="background:#eef7ef;border-radius:14px;padding:12px"><b>😀 Melhores</b><ol style="margin:6px 0 0;padding-left:20px">${melhores.map(linha).join('')}</ol></div></div>`;
  }

  async function carregar() {
    try { st.avaliacoes = await lerAvaliacoes(); } catch (e) { st.avaliacoes = []; console.error(e); }
    desenharRanking();
    $('#rcl-ultimas').innerHTML = st.avaliacoes.length ? st.avaliacoes.slice(0, 30).map(cardAvaliacao).join('') : '<p style="color:#666">Ainda sem avaliações. Seja o primeiro!</p>';
    $('#rcl-ultimas').querySelectorAll('[data-resp]').forEach((b) => { b.onclick = () => { b.remove(); abrirResposta(st.avaliacoes.find((a) => a.id === b.dataset.resp)); }; });
  }

  passoBusca();
  carregar();
}
