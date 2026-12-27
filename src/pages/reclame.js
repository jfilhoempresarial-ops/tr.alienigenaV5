// 📢 27/12 (Júlio) · RECLAME AQUI MOTORISTA · um "site dentro do site": abre com cabeçalho próprio (sem o menu da TRA)
// · /reclame-aqui-motorista ............ início: busca, mais reclamadas, melhores, últimas avaliações, ranking por cidade
// · /reclame-aqui-motorista/<empresa> .. página da empresa: reputação, espera mais comum, o que tem, avaliações e respostas
// O motorista avalia onde carrega, descarrega e é atendido. 🔓 27/12: nota, comentário e lugar novo entram NA HORA (a TRA confere depois
// no painel e tira o que for falso ou ofensivo). Só a resposta da empresa passa pela TRA. Nome obrigatório (aparece primeiro nome + inicial); WhatsApp opcional, só a TRA vê.
// Visual da TRA (verde, o ET), não copia o site de nenhuma outra empresa. A página pronta pro Google sai do /api/rcl-pagina.
import { buscarTodasEmpresas } from '../services/empresas.service.js';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config.js';
import { definirSeo } from '../components/seo.js';
import { renderCarrosselBanners } from '../components/carrossel-banners.js';
import { RCL_BASE, ESPERAS, ITENS, TIPOS, norm, chaveBusca, bate, esc, estrelasDe, estrelasHtml, estrelaSvg, itensTexto, agrupar, urlEmpresa, tipoNome, dataBr } from '../data/rcl-util.js';

const VERDE = '#14381f', VERDE2 = '#1f7a3a', AMARELO = '#f5a623';
const BTN = 'display:block;width:100%;box-sizing:border-box;padding:13px;border:0;border-radius:12px;font:inherit;font-weight:800;font-size:1rem;cursor:pointer';
const CAMPO = 'display:block;width:100%;box-sizing:border-box;padding:11px;border:1px solid #ccc;border-radius:10px;font:inherit;font-size:1rem;margin:4px 0 10px';
const CARD = 'background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:14px;margin:10px 0';
let CACHE = null; // { em, avaliacoes, empresas }

async function api(corpo) {
  const r = await fetch('/api/reclame', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.erro || 'Não deu certo agora. Tenta de novo em 1 minuto.');
  return j;
}
// 📷 foto do motorista: diminui pra 1200 px (JPEG) e sobe pro Cloudinary do site (preset sem assinatura, o mesmo do cadastro de empresas)
async function subirFoto(arq) {
  const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = URL.createObjectURL(arq); });
  const w = Math.min(1200, img.width), h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
  const fd = new FormData(); fd.append('file', blob, 'foto.jpg'); fd.append('upload_preset', 'tralienigena_unsigned'); fd.append('folder', 'reclame');
  const r = await fetch('https://api.cloudinary.com/v1_1/djajspfnl/image/upload', { method: 'POST', body: fd }); const j = await r.json();
  if (!j.secure_url) throw new Error('foto'); return j.secure_url;
}
async function carregarDados(forcar) {
  if (CACHE && !forcar && Date.now() - CACHE.em < 120000) return CACHE;
  const snap = await getDocs(query(collection(db, 'avaliacoes'), where('tipo', '==', 'reclame'), limit(1000)));
  const avaliacoes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  CACHE = { em: Date.now(), avaliacoes, empresas: agrupar(avaliacoes) };
  return CACHE;
}
function estiloApp() {
  document.body.classList.add('rcl-app');
  if (document.getElementById('rcl-estilo')) return;
  const s = document.createElement('style'); s.id = 'rcl-estilo';
  s.textContent = 'body.rcl-app #navbar,body.rcl-app #footer,body.rcl-app #whatsapp-float,body.rcl-app #ticker-cotacoes{display:none!important}' +
    'body.rcl-app{background:#f3f5f2}.rcl-wrap{max-width:860px;margin:0 auto;padding:0 12px 40px}' +
    '.rcl-trilho{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px;scroll-snap-type:x mandatory}.rcl-trilho>a{flex:0 0 220px;scroll-snap-align:start}' +
    '.rcl-chip{display:inline-block;margin:4px 4px 0 0;padding:8px 12px;border-radius:999px;border:1.5px solid #1f7a3a;background:#fff;color:#14381f;font:inherit;font-weight:700;font-size:.9rem;cursor:pointer}.rcl-chip.on{background:#1f7a3a;color:#fff}';
  document.head.appendChild(s);
}
const selo = (rep) => `<span style="display:inline-block;padding:3px 9px;border-radius:999px;background:${rep.cor};color:#fff;font-weight:800;font-size:.8rem">${rep.nome}</span>`;
function cabecalho() {
  return `<header style="background:linear-gradient(135deg,${VERDE},${VERDE2});color:#fff">
    <div class="rcl-wrap" style="padding-top:14px;padding-bottom:18px">
      <div style="display:flex;align-items:center;gap:10px">
        <a href="${RCL_BASE}" style="display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;flex:1">
          <img src="/images/logo-tra.png" alt="TRA" style="width:64px;height:40px;object-fit:cover;border-radius:10px;background:#fff">
          <span><b style="font-size:1.25rem;letter-spacing:.3px">RECLAME AQUI MOTORISTA</b><small style="display:block;opacity:.9">a voz do motorista sobre onde ele carrega, descarrega e é atendido</small></span>
        </a>
        <a href="/" style="color:#fff;font-size:.85rem;text-decoration:none;border:1px solid rgba(255,255,255,.6);border-radius:999px;padding:5px 10px;white-space:nowrap">TRA ↩</a>
      </div>
      <form id="rcl-busca" style="display:flex;gap:6px;margin-top:14px"><input id="rcl-bq" placeholder="🔎 Pesquisar empresa ou cidade" style="flex:1;padding:12px;border:0;border-radius:12px;font:inherit;font-size:1rem"><button style="border:0;border-radius:12px;background:${AMARELO};color:${VERDE};font-weight:800;padding:0 14px">Buscar</button></form>
      <button id="rcl-avaliar" style="${BTN};margin-top:10px;background:#fff;color:${VERDE}">📢 Fazer minha avaliação</button>
    </div></header>`;
}
function cardEmpresa(e) {
  return `<a href="${urlEmpresa(e)}" style="${CARD};margin:0;display:block;text-decoration:none;color:inherit">
    <b style="display:block;line-height:1.2">${esc(e.nome)}</b><small style="color:#666">${esc(e.cidade)}${e.cat ? ' · ' + esc(tipoNome(e.cat) || e.cat) : ''}</small>
    <div style="color:${AMARELO};font-size:1.1rem;margin-top:4px">${estrelasHtml(e.media, 18)} <b style="color:#222;font-size:.95rem">${e.media.toFixed(1).replace('.', ',')}</b></div>
    <div style="margin-top:4px">${selo(e.rep)}</div>
    <small style="display:block;color:#444;margin-top:6px">${e.n} avaliaç${e.n > 1 ? 'ões' : 'ão'}${e.ruins ? ' · ' + e.ruins + ' reclamaç' + (e.ruins > 1 ? 'ões' : 'ão') : ''}${e.esperaComum ? ' · ⏱️ ' + esc(e.esperaComum.toLowerCase()) : ''}</small></a>`;
}
function cardAvaliacao(a, comEmpresa) {
  const espera = (ESPERAS.find((x) => x[0] === a.espera) || [])[1];
  const tem = itensTexto(a.itens).join(' · ');
  return `<div style="${CARD}">
    ${comEmpresa ? `<a href="${urlEmpresa({ slug: a._slug })}" style="color:${VERDE};font-weight:800;text-decoration:none">${esc(a.empresaNome)}</a> <small style="color:#666">${esc(a.empresaCidade || '')}</small>` : ''}
    <div style="color:${AMARELO};font-size:1.15rem">${estrelasHtml(estrelasDe(a), 18)}</div>
    <small style="color:#444">${[a.operacao ? 'Foi ' + esc(a.operacao) : '', espera ? '⏱️ Esperou ' + espera.toLowerCase() : ''].filter(Boolean).join(' · ')}</small>
    ${tem ? `<p style="margin:6px 0 0;font-size:.9rem">${tem}</p>` : ''}
    ${a.indica === true || a.indica === false ? `<p style="margin:6px 0 0;font-weight:700;color:${a.indica ? VERDE2 : '#b3261e'}">${a.indica ? '👍 Indica esse lugar' : '👎 Não indica esse lugar'}</p>` : ''}
    ${a.comentario ? `<p style="color:#333;margin:8px 0;white-space:pre-line">“${esc(a.comentario)}”</p>` : ''}
    ${(a.fotos || []).length ? `<div style="display:flex;gap:6px;margin:6px 0">${a.fotos.slice(0, 3).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="foto do motorista" loading="lazy" style="width:84px;height:84px;object-fit:cover;border-radius:10px"></a>`).join('')}</div>` : ''}
    <small style="color:#777">— ${esc(a.nomeAvaliador || 'Motorista')}${dataBr(a.criadoEm) ? ' · ' + dataBr(a.criadoEm) : ''}</small>
    ${a.resposta && a.resposta.texto ? `<div style="border-left:3px solid ${VERDE2};padding:8px 10px;margin-top:8px;background:#eef7ef;border-radius:0 10px 10px 0"><small><b>🏢 Resposta da empresa</b>${a.resposta.nome ? ' · ' + esc(a.resposta.nome) : ''}</small><br>${esc(a.resposta.texto)}</div>`
      : `<button data-resp="${a.id}" style="background:none;border:0;color:${VERDE2};font-weight:700;padding:8px 0 0;cursor:pointer;font-size:.85rem">🏢 Sou dessa empresa e quero responder</button>`}
    <div data-resp-box="${a.id}"></div></div>`;
}

export async function renderReclame(container, slug) {
  estiloApp();
  container.innerHTML = cabecalho() + `<div class="rcl-wrap"><div id="rcl-passo"></div><div id="rcl-corpo"><p style="color:#666;padding:20px 0">Carregando…</p></div></div>
    <footer class="rcl-wrap" style="color:#666;font-size:.8rem;text-align:center">Reclame Aqui Motorista é um espaço da <a href="/" style="color:${VERDE2}">TR Alienígena</a> · as avaliações são dos motoristas · empresas podem responder</footer>`;
  const $ = (s) => container.querySelector(s);
  let D = { avaliacoes: [], empresas: [] }, cidade = '';
  try { D = await carregarDados(); } catch (e) { console.error(e); }
  D.avaliacoes.forEach((a) => { const e = D.empresas.find((x) => x.avs.includes(a)); a._slug = e ? e.slug : ''; });

  $('#rcl-busca').onsubmit = (ev) => { ev.preventDefault(); mostrarBusca($('#rcl-bq').value); };
  $('#rcl-avaliar').onclick = () => passoBusca();

  function ligarRespostas() {
    container.querySelectorAll('[data-resp]').forEach((b) => { b.onclick = () => { b.remove(); abrirResposta(b.dataset.resp); }; });
  }

  // ── início ──
  function inicio() {
    definirSeo({
      titulo: 'Reclame Aqui Motorista · reputação dos locais de carga e descarga avaliados por caminhoneiros',
      descricao: 'Caminhoneiro, veja a reputação das empresas onde você carrega e descarrega: tempo de espera, banheiro, água, segurança e respeito, avaliados por motoristas, ajudantes e operadores. Avalie também.',
    });
    const E = D.empresas;
    const reclamadas = [...E].filter((e) => e.ruins).sort((a, b) => b.ruins - a.ruins || a.media - b.media).slice(0, 10);
    const melhores = [...E].filter((e) => e.media >= 3.5).sort((a, b) => b.media - a.media || b.n - a.n).slice(0, 10);
    const cidades = [...new Set(E.map((e) => e.cidade).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const daCidade = E.filter((e) => !cidade || e.cidade === cidade).sort((a, b) => a.media - b.media || b.n - a.n);
    $('#rcl-corpo').innerHTML = `
      <div id="carrossel-reclame" class="carrossel-categoria" style="margin-top:12px"></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;text-align:center">
        <div style="${CARD};margin:0"><b style="font-size:1.4rem">${D.avaliacoes.length}</b><br><small>avaliações</small></div>
        <div style="${CARD};margin:0"><b style="font-size:1.4rem">${E.length}</b><br><small>empresas</small></div>
        <div style="${CARD};margin:0"><b style="font-size:1.4rem">${D.avaliacoes.filter((a) => a.resposta && a.resposta.texto).length}</b><br><small>respostas</small></div>
      </div>
      <h2 style="margin:18px 0 4px">😡 Mais reclamadas</h2>
      ${reclamadas.length ? `<div class="rcl-trilho">${reclamadas.map(cardEmpresa).join('')}</div>` : '<p style="color:#666">Ainda sem reclamações. Seja o primeiro a avaliar!</p>'}
      <h2 style="margin:12px 0 4px">🏆 Melhores pra carregar e descarregar</h2>
      ${melhores.length ? `<div class="rcl-trilho">${melhores.map(cardEmpresa).join('')}</div>` : '<p style="color:#666">Ainda sem avaliações boas. Conta onde você foi bem tratado!</p>'}
      <h2 style="margin:12px 0 4px">🏙️ Ranking por cidade</h2>
      <div>${cidades.map((c) => `<button class="rcl-chip ${cidade === c ? 'on' : ''}" data-cid="${esc(c)}">${esc(c)}</button>`).join('')}${cidade ? '<button class="rcl-chip" data-cid="">✖ todas</button>' : ''}</div>
      ${daCidade.length ? `<ol style="${CARD};padding-left:34px">${daCidade.slice(0, 15).map((e) => `<li style="margin:6px 0"><a href="${urlEmpresa(e)}" style="color:${VERDE};font-weight:700;text-decoration:none">${esc(e.nome)}</a> <span>${estrelasHtml(e.media, 15)}</span> <small>${e.media.toFixed(1).replace('.', ',')} · ${e.n}${cidade ? '' : ' · ' + esc(e.cidade)}</small> ${selo(e.rep)}</li>`).join('')}</ol>` : ''}
      <h2 style="margin:12px 0 4px">🕑 Últimas avaliações</h2>
      ${D.avaliacoes.length ? [...D.avaliacoes].sort((a, b) => (b.criadoEm && b.criadoEm.seconds || 0) - (a.criadoEm && a.criadoEm.seconds || 0)).slice(0, 20).map((a) => cardAvaliacao(a, true)).join('') : '<p style="color:#666">Ainda sem avaliações.</p>'}
      <div style="${CARD};background:#fffbea"><b>Como funciona a reputação</b><br><small>Com 5 avaliações ou mais a empresa ganha o selo: 🏆 Ótima · 👍 Boa · 😐 Regular · 😡 Ruim · ⛔ Não recomendada. Conta a nota dos motoristas, a espera (1 dia ou mais pesa contra) e se a empresa responde (ajuda).</small></div>`;
    container.querySelectorAll('[data-cid]').forEach((b) => { b.onclick = () => { cidade = b.dataset.cid; inicio(); }; });
    try { renderCarrosselBanners('carrossel-reclame', 'reclame'); } catch (e) {}
    ligarRespostas();
  }

  // ── página da empresa ──
  function paginaEmpresa(e) {
    definirSeo({
      titulo: `${e.nome}${e.cidade ? ' · ' + e.cidade : ''}: reclamações e avaliações de motoristas · Reclame Aqui Motorista`,
      descricao: `${e.nome}${e.cidade ? ' em ' + e.cidade : ''}: nota ${e.media.toFixed(1).replace('.', ',')} de 5 em ${e.n} avaliações de caminhoneiros.${e.esperaComum ? ' Espera mais comum: ' + e.esperaComum.toLowerCase() + '.' : ''} Veja banheiro, água, segurança e as respostas da empresa.`,
    });
    const pc = e.pctItens;
    $('#rcl-corpo').innerHTML = `
      <p style="margin:12px 0 0"><a href="${RCL_BASE}" style="color:${VERDE2};font-weight:700;text-decoration:none">⬅ Início</a></p>
      <div style="${CARD}">
        <h1 style="margin:0;font-size:1.35rem">${esc(e.nome)}</h1>
        <small style="color:#666">${esc(e.cidade)}${e.cat ? ' · ' + esc(tipoNome(e.cat) || e.cat) : ''}</small>
        <div style="display:flex;align-items:center;gap:12px;margin-top:10px;flex-wrap:wrap">
          <div style="font-size:2.2rem;font-weight:800">${e.media.toFixed(1).replace('.', ',')}</div>
          <div><div>${estrelasHtml(e.media, 24)}</div><small>${e.n} avaliaç${e.n > 1 ? 'ões' : 'ão'}</small></div>
          <div style="margin-left:auto;text-align:right">${selo(e.rep)}${e.rep.falta ? `<br><small style="color:#666">faltam ${e.rep.falta} avaliações pro selo</small>` : ''}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:12px;font-size:.92rem">
          <div>⏱️ Espera mais comum: <b>${esc(e.esperaComum || 'sem dados')}</b></div>
          ${e.pctIndica != null ? `<div>👍 Indicam o lugar: <b>${e.pctIndica}%</b></div>` : ''}
          ${ITENS.map((x) => `<div>${x[1]} ${x[2].replace(/^Tem |^Dá pra |^Aceita |^Cobra /, (m) => m)}: <b>${pc[x[0]] == null ? 'sem resposta' : pc[x[0]] + '% sim'}</b></div>`).join('')}
          <div>🏢 Empresa respondeu: <b>${e.respondidas} de ${e.n}</b></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px">
          <button id="rcl-av-emp" style="${BTN};background:${VERDE2};color:#fff">📢 Avaliar</button>
          <button id="rcl-sou" style="${BTN};background:#eef7ef;color:${VERDE}">🏢 Sou dessa empresa</button>
        </div>
        <button id="rcl-comp" style="${BTN};margin-top:8px;background:#fff;color:${VERDE2};border:1.5px solid ${VERDE2}">📤 Mandar pros parceiros no WhatsApp</button>
      </div>
      <h2 style="margin:12px 0 4px">Avaliações dos motoristas</h2>
      ${e.avs.map((a) => cardAvaliacao(a, false)).join('')}`;
    $('#rcl-av-emp').onclick = () => passoAvaliar(e.empresaId ? { id: e.empresaId, nome: e.nome, cidade: e.cidade } : { nome: e.nome, cidade: e.cidade, novo: true }, e.empresaId ? 's' : 'n');
    $('#rcl-sou').onclick = () => { const b = container.querySelector('[data-resp]'); if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.click(); } else alert('Todas as avaliações já têm resposta.'); };
    $('#rcl-comp').onclick = () => { const txt = `${e.nome}${e.cidade ? ' (' + e.cidade + ')' : ''}: nota ${e.media.toFixed(1).replace('.', ',')} no Reclame Aqui Motorista. Veja como é lá antes de ir: https://www.tralienigena.com.br${urlEmpresa(e)}`; window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); };
    ligarRespostas();
  }

  function mostrarBusca(q) {
    const nq = norm(q); if (!nq) { inicio(); return; }
    const achou = D.empresas.filter((e) => norm(e.nome + ' ' + e.cidade).includes(nq));
    $('#rcl-corpo').innerHTML = `<p style="margin:12px 0 0"><a href="${RCL_BASE}" style="color:${VERDE2};font-weight:700;text-decoration:none">⬅ Início</a></p>
      <h2 style="margin:8px 0">Resultado pra "${esc(q)}"</h2>
      ${achou.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">${achou.map(cardEmpresa).join('')}</div>` : '<p>Nenhuma empresa avaliada com esse nome ainda.</p>'}
      <button id="rcl-av-b" style="${BTN};margin-top:12px;background:${VERDE2};color:#fff">📢 Avaliar "${esc(q)}"</button>`;
    $('#rcl-av-b').onclick = () => passoBusca('', q);
  }

  // ── avaliar: 1) procurar o lugar ──
  function passoBusca(msg, q0) {
    $('#rcl-passo').innerHTML = `<div style="${CARD};border:2px solid ${VERDE2}">
      ${msg ? `<p style="background:#eef7ef;color:${VERDE};border-radius:10px;padding:10px;margin:0 0 10px;font-weight:700">${msg}</p>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center"><b>📢 Avaliar um lugar</b><button id="rcl-fechar" style="background:none;border:0;color:#333;font-size:1.2rem;cursor:pointer">✕</button></div>
      <form id="rcl-f" style="margin-top:8px">
        <button type="button" id="rcl-perto" style="${BTN};background:#eef7ef;color:${VERDE};margin-bottom:10px">📍 Estou no local: usar minha localização</button>
        <input id="rcl-q" placeholder="ou digite o nome da empresa (ex.: Mateus)" value="${esc(q0 || '')}" style="${CAMPO}">
        <input id="rcl-c" placeholder="Cidade (ex.: Sobral)" style="${CAMPO}">
        <button style="${BTN};background:${VERDE2};color:#fff">🔎 Procurar</button>
      </form><div id="rcl-res"></div></div>`;
    $('#rcl-fechar').onclick = () => { $('#rcl-passo').innerHTML = ''; };
    $('#rcl-f').onsubmit = (ev) => { ev.preventDefault(); if (!$('#rcl-q').value.trim() && !GEO) { $('#rcl-q').focus(); return; } procurar($('#rcl-q').value, $('#rcl-c').value); };
    // 📍 27/12 (Júlio): acha os lugares perto de onde o motorista está (com ou sem nome digitado)
    $('#rcl-perto').onclick = () => { const b = $('#rcl-perto');
      if (!navigator.geolocation) { b.textContent = 'Seu celular não deixou pegar a localização'; return; }
      b.textContent = '📍 Pegando sua localização…';
      navigator.geolocation.getCurrentPosition((p) => { GEO = { lat: p.coords.latitude, lng: p.coords.longitude }; b.textContent = '✅ Localização ok: mostrando os lugares perto de você'; procurar($('#rcl-q').value, $('#rcl-c').value); },
        () => { b.textContent = '❌ Não consegui. Libere a localização do celular e toque de novo'; }, { enableHighAccuracy: true, timeout: 15000 }); };
    if (msg) return;
    $('#rcl-passo').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // 🔎 27/12 (Júlio): procura SOZINHO no cadastro da TRA e no Google, de uma vez, e mostra as sugestões juntas.
  // Aceita do jeito que o motorista fala: "mateus" acha "Mix Mateus", sem acento, letra trocada (th/t, y/i, letra dobrada) e um erro de digitação.
  let EMPS = null, GEO = null;
  const distKm = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  async function procurar(q, cid) {
    const res = $('#rcl-res'); res.innerHTML = '<p style="color:#666">🔎 Procurando…</p>';
    if (!EMPS) { try { EMPS = await buscarTodasEmpresas(); } catch (e) { EMPS = []; } }
    const temQ = !!String(q || '').trim(), perto = (e) => GEO && isFinite(Number(e.lat)) && isFinite(Number(e.lng)) && Number(e.lat) ? distKm(GEO, { lat: Number(e.lat), lng: Number(e.lng) }) : null;
    const daBase = EMPS.filter((e) => (temQ ? bate(q, e.nome) : GEO && perto(e) != null && perto(e) <= 30) && (!cid || bate(cid, e.cidade || '') || bate(cid, e.endereco || '')))
      .map((e) => ({ o: 's', id: e.id, nome: e.nome, endereco: e.endereco || '', cidade: e.cidade || '', km: perto(e) }))
      .sort((a, b) => (a.km == null ? 1e9 : a.km) - (b.km == null ? 1e9 : b.km)).slice(0, 8);
    // lugares que já têm avaliação aqui mas ainda não estão no cadastro
    const jaAval = D.empresas.filter((e) => temQ && !e.empresaId && bate(q, e.nome) && (!cid || bate(cid, e.cidade))).slice(0, 5)
      .map((e) => ({ o: 'n', nome: e.nome, cidade: e.cidade, endereco: '' }));
    let google = [];
    try { google = ((await api({ acao: 'buscar', q: temQ ? q : '', cidade: cid, geo: GEO })).lugares || []).map((g) => ({ ...g, o: 'g', km: GEO && g.lat ? distKm(GEO, { lat: g.lat, lng: g.lng }) : null })); } catch (e) {}
    const visto = new Set(daBase.concat(jaAval).map((x) => chaveBusca(x.nome) + '|' + chaveBusca(x.cidade)));
    google = google.filter((g) => !visto.has(chaveBusca(g.nome) + '|' + chaveBusca(g.cidade)));
    const todos = daBase.concat(jaAval, google);
    const item = (x, i) => `<button data-esc="${i}" style="display:block;width:100%;text-align:left;margin:6px 0;padding:11px;border:1px solid #ddd;border-radius:12px;background:#fafafa;color:#1f2937;font:inherit;cursor:pointer">
      <b style="color:#14381f">${esc(x.nome)}</b> <small style="color:${x.o === 'g' ? '#6b7280' : VERDE2}">${x.o === 'g' ? '· Google' : '· TRA'}${x.km != null ? ' · ' + (x.km < 1 ? Math.round(x.km * 1000) + ' m' : x.km.toFixed(1).replace('.', ',') + ' km') : ''}</small><br><small style="color:#555">${esc(x.endereco || '')}${x.cidade && !String(x.endereco || '').includes(x.cidade) ? (x.endereco ? ' · ' : '') + esc(x.cidade) : ''}</small></button>`;
    res.innerHTML = (todos.length ? `<p style="margin:10px 0 0"><b>É algum desses? Toque no certo:</b></p>${todos.map(item).join('')}` : '<p style="margin:10px 0 0">Não achei nenhum lugar com esse nome.</p>') +
      `<button id="rcl-novo" style="${BTN};background:#fff;color:${VERDE2};border:2px dashed ${VERDE2};margin-top:8px">➕ Não é nenhum desses: incluir ${temQ ? '"' + esc(q) + '"' : 'o lugar onde estou'}</button>`;
    res.querySelectorAll('[data-esc]').forEach((b) => { b.onclick = () => { const x = todos[Number(b.dataset.esc)]; passoAvaliar(x.o === 's' ? { id: x.id, nome: x.nome, cidade: x.cidade } : x, x.o); }; });
    $('#rcl-novo').onclick = () => passoAvaliar({ nome: q, cidade: cid, novo: true, geo: GEO }, 'n');
  }

  // ── avaliar: 2) a nota ──
  function passoAvaliar(lugar, origem) {
    const novo = origem === 'n';
    $('#rcl-passo').innerHTML = `<div style="${CARD};border:2px solid ${VERDE2}">
      <div style="display:flex;justify-content:space-between;align-items:center"><button id="rcl-volta" style="background:none;border:0;color:${VERDE2};font-weight:700;padding:0;cursor:pointer">⬅ Voltar</button><button id="rcl-fechar" style="background:none;border:0;color:#333;font-size:1.2rem;cursor:pointer">✕</button></div>
      <h3 style="margin:8px 0">${novo ? '➕ Lugar novo' : esc(lugar.nome)}</h3>
      ${novo ? `<label>Nome do lugar<input id="rcl-nn" value="${esc(lugar.nome || '')}" style="${CAMPO}"></label>
        <label>Cidade<input id="rcl-nc" value="${esc(lugar.cidade || '')}" style="${CAMPO}"></label>
        <button type="button" id="rcl-gps" style="${BTN};background:#eef7ef;color:${VERDE};margin-bottom:10px">📍 Estou aqui: salvar a localização</button>` : ''}
      ${novo || origem === 'g' ? `<label>Que lugar é?<select id="rcl-nt" style="${CAMPO}">${TIPOS.map((t) => `<option value="${t[0]}">${t[1]}</option>`).join('')}</select></label>` : ''}
      <p style="margin:6px 0 2px"><b>Nota geral</b></p>
      <div id="rcl-est" style="display:flex;gap:6px">${[1, 2, 3, 4, 5].map((n) => estrelaSvg(false, 44, n)).join('')}</div>
      <small id="rcl-est-txt" style="color:#666">Toque na estrela da nota (1 = péssimo, 5 = ótimo). Errou? É só tocar em outra.</small>
      <p style="margin:10px 0 4px"><b>Você foi</b></p>
      <div id="rcl-op">${[['carregar', 'Carregar'], ['descarregar', 'Descarregar'], ['os dois', 'Os dois'], ['ser atendido', 'Ser atendido']].map((o) => `<button type="button" data-op="${o[0]}" class="rcl-chip">${o[1]}</button>`).join('')}</div>
      <p style="margin:10px 0 4px"><b>Quanto tempo esperou?</b></p>
      <div id="rcl-esp">${ESPERAS.map((o) => `<button type="button" data-esp="${o[0]}" class="rcl-chip">${o[1]}</button>`).join('')}</div>
      <p style="margin:10px 0 4px"><b>Como era lá?</b> <small style="color:#666">(marque o que souber)</small></p>
      <div id="rcl-it">${ITENS.map((o) => `<div style="margin:4px 0"><button type="button" data-it="${o[0]}" data-v="1" class="rcl-chip">✅ ${o[2]}</button><button type="button" data-it="${o[0]}" data-v="0" class="rcl-chip">❌ ${o[3]}</button></div>`).join('')}</div>
      <label style="display:block;margin-top:12px">Conte o que aconteceu <small style="color:#666">(opcional · seja respeitoso: ofensa é tirada do site)</small><textarea id="rcl-com" rows="4" maxlength="600" style="${CAMPO}"></textarea></label>
      <p style="margin:6px 0 4px"><b>📷 Fotos</b> <small style="color:#666">(opcional · até 3)</small></p>
      <label class="rcl-chip" style="display:inline-block">📷 Anexar foto<input type="file" accept="image/*" multiple id="rcl-fotos" style="display:none"></label>
      <div id="rcl-fv" style="display:flex;gap:6px;margin:6px 0 10px"></div>
      <p style="margin:6px 0 4px"><b>Você indica esse lugar?</b></p>
      <div id="rcl-ind"><button type="button" data-ind="1" class="rcl-chip">👍 Sim, indico</button><button type="button" data-ind="0" class="rcl-chip">👎 Não indico</button></div>
      <label style="display:block;margin-top:10px">Seu nome *<input id="rcl-nome" maxlength="60" style="${CAMPO}" placeholder="Aparece só o primeiro nome e a inicial"></label>
      <label>Seu WhatsApp <small style="color:#666">(opcional · só a TRA vê)</small><input id="rcl-wa" inputmode="tel" maxlength="20" style="${CAMPO}"></label>
      <p id="rcl-erro" style="color:#b3261e;font-weight:700"></p>
      <button id="rcl-env" style="${BTN};background:${VERDE2};color:#fff">📢 Enviar avaliação</button></div>`;
    const sel = { estrelas: 0, operacao: '', espera: '', itens: {} };
    $('#rcl-volta').onclick = () => passoBusca();
    $('#rcl-fechar').onclick = () => { $('#rcl-passo').innerHTML = ''; };
    const NOTAS = ['', '😡 Péssimo', '😕 Ruim', '😐 Regular', '🙂 Bom', '🤩 Ótimo'];
    const pintaEst = () => { $('#rcl-est').innerHTML = [1, 2, 3, 4, 5].map((n) => estrelaSvg(n <= sel.estrelas, 44, n)).join(''); $('#rcl-est-txt').textContent = sel.estrelas ? 'Sua nota: ' + sel.estrelas + ' · ' + NOTAS[sel.estrelas] + ' (toque em outra pra mudar)' : 'Toque na estrela da nota.'; };
    $('#rcl-est').onclick = (ev) => { const st = ev.target.closest('[data-n]'); if (!st) return; sel.estrelas = Number(st.getAttribute('data-n')); pintaEst(); };
    const grupo = (id, attr, campo) => $(id).querySelectorAll(`[${attr}]`).forEach((b) => { b.onclick = () => { sel[campo] = b.getAttribute(attr); $(id).querySelectorAll(`[${attr}]`).forEach((x) => x.classList.toggle('on', x === b)); }; });
    grupo('#rcl-op', 'data-op', 'operacao'); grupo('#rcl-esp', 'data-esp', 'espera');
    // ✅ tem · ❌ não tem · tocar de novo desmarca
    $('#rcl-it').querySelectorAll('[data-it]').forEach((b) => { b.onclick = () => { const k = b.dataset.it, v = b.dataset.v === '1';
      sel.itens[k] = sel.itens[k] === v ? undefined : v; $('#rcl-it').querySelectorAll(`[data-it="${k}"]`).forEach((x) => x.classList.toggle('on', sel.itens[k] === (x.dataset.v === '1'))); }; });
    $('#rcl-ind').querySelectorAll('[data-ind]').forEach((b) => { b.onclick = () => { const v = b.dataset.ind === '1'; sel.indica = sel.indica === v ? undefined : v;
      $('#rcl-ind').querySelectorAll('[data-ind]').forEach((x) => x.classList.toggle('on', sel.indica === (x.dataset.ind === '1'))); }; });
    // 📷 até 3 fotos: diminui no celular e manda direto pro Cloudinary do site (o mesmo do cadastro de empresas)
    sel.fotos = [];
    const pintaFotos = () => { $('#rcl-fv').innerHTML = sel.fotos.map((f, i) => `<div style="position:relative"><img src="${f.prev}" style="width:72px;height:72px;object-fit:cover;border-radius:10px;opacity:${f.url ? 1 : .5}"><button type="button" data-tira="${i}" style="position:absolute;top:-6px;right:-6px;border:0;border-radius:50%;width:22px;height:22px;background:#b3261e;color:#fff;font-size:12px;cursor:pointer;padding:0">✕</button></div>`).join('');
      $('#rcl-fv').querySelectorAll('[data-tira]').forEach((b) => { b.onclick = () => { sel.fotos.splice(Number(b.dataset.tira), 1); pintaFotos(); }; }); };
    $('#rcl-fotos').onchange = async (ev) => {
      const arqs = [...(ev.target.files || [])].slice(0, 3 - sel.fotos.length); ev.target.value = '';
      for (const arq of arqs) { const f = { prev: URL.createObjectURL(arq), url: '' }; sel.fotos.push(f); pintaFotos();
        try { f.url = await subirFoto(arq); } catch (e) { sel.fotos.splice(sel.fotos.indexOf(f), 1); $('#rcl-erro').textContent = 'Não consegui subir uma foto. Tente de novo.'; } pintaFotos(); }
    };
    let geo = lugar.geo || null;
    if (novo && geo) $('#rcl-gps').textContent = '✅ Localização salva';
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
                if (sel.fotos.some((f) => !f.url)) { erro.textContent = 'Espere as fotos terminarem de subir.'; b.disabled = false; b.textContent = '📢 Enviar avaliação'; return; }
        const r = await api({ acao: 'avaliar', lugar: lugarEnv, estrelas: sel.estrelas, operacao: sel.operacao, espera: sel.espera, itens: sel.itens, indica: sel.indica, fotos: sel.fotos.map((f) => f.url), comentario: $('#rcl-com').value.trim(), nome, whatsapp: $('#rcl-wa').value.trim() });
        passoBusca('✅ Avaliação publicada! ' + (r.lugarNovo ? 'O lugar já entrou no cadastro da TRA. ' : '') + 'Valeu, motorista, você ajuda quem vem depois!');
        try { D = await carregarDados(true); D.avaliacoes.forEach((a) => { const e = D.empresas.find((x) => x.avs.includes(a)); a._slug = e ? e.slug : ''; }); } catch (e) {}
        rota();
      } catch (e) { erro.textContent = e.message; b.disabled = false; b.textContent = '📢 Enviar avaliação'; }
    };
    $('#rcl-passo').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── a empresa responde ──
  function abrirResposta(id) {
    const box = container.querySelector(`[data-resp-box="${id}"]`); if (!box) return;
    box.innerHTML = `<div style="background:#f6f6f6;border-radius:10px;padding:10px;margin-top:8px">
      <input data-r="nome" placeholder="Seu nome e cargo na empresa *" style="${CAMPO}">
      <input data-r="wa" placeholder="WhatsApp da empresa (só a TRA vê) *" inputmode="tel" style="${CAMPO}">
      <textarea data-r="txt" rows="3" maxlength="600" placeholder="Sua resposta (passa pela TRA antes de aparecer)" style="${CAMPO}"></textarea>
      <button data-r="env" style="${BTN};background:${VERDE};color:#fff">Enviar resposta</button><p data-r="msg" style="font-weight:700"></p></div>`;
    const g = (k) => box.querySelector(`[data-r="${k}"]`);
    g('env').onclick = async () => {
      if (g('nome').value.trim().length < 3 || g('wa').value.replace(/[^0-9]/g, '').length < 10 || g('txt').value.trim().length < 5) { g('msg').textContent = 'Preencha nome, WhatsApp e a resposta.'; return; }
      g('env').disabled = true;
      try { await api({ acao: 'responder', avaliacaoId: id, nome: g('nome').value.trim(), whatsapp: g('wa').value.trim(), texto: g('txt').value.trim() }); g('msg').textContent = '✅ Recebido! A resposta aparece depois que a TRA conferir.'; }
      catch (e) { g('msg').textContent = e.message; g('env').disabled = false; }
    };
  }

  function rota() {
    if (slug) {
      const e = D.empresas.find((x) => x.slug === slug);
      if (e) { paginaEmpresa(e); return; }
      $('#rcl-corpo').innerHTML = `<div style="${CARD}"><b>Ainda não tem avaliação desse lugar.</b><br><a href="${RCL_BASE}" style="color:${VERDE2}">Ver o início</a></div>`;
      return;
    }
    inicio();
  }
  rota();
}
