import { buscarTodosFretes, NOME_ESTADO } from '../services/fretes.service.js';
import { renderCarrosselBanners } from '../components/carrossel-banners.js';

const NUMERO_COMERCIAL = '5588988621481';

function converterParaData(campo) {
  if (!campo) return null;
  if (campo instanceof Date) return campo;
  if (typeof campo === 'string') return new Date(campo);
  if (typeof campo.toDate === 'function') return campo.toDate(); // Firestore Timestamp
  if (typeof campo.seconds === 'number') return new Date(campo.seconds * 1000);
  return null;
}

function formatarDataHora(campo) {
  const data = converterParaData(campo);
  if (!data || isNaN(data.getTime())) return 'ainda não atualizado';
  const dataFormatada = data.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const horaFormatada = data.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${dataFormatada}, às ${horaFormatada}`;
}

function obterDataAtualizacaoMaisRecente(fretes) {
  // Os itens já vêm ordenados por criadoEm desc na consulta ao Firestore,
  // então o primeiro item real (não-exemplo) representa a atualização mais recente.
  const primeiroComData = fretes.find((f) => f.criadoEm);
  return primeiroComData ? primeiroComData.criadoEm : null;
}

/**
 * A planilha vira um card por combinação veículo × carroceria (o mesmo frete
 * aparecia 4, 6 vezes). Aqui junta de volta num card só por frete, com a
 * lista de veículos e de carrocerias aceitos.
 */
/**
 * Na planilha às vezes vem tudo numa célula só:
 * "Carreta LS 6 eixos / Bitrem 7 e 9 Eixos / Rodotrem 48 e 50 Ton".
 * Aqui separa em itens (por "/", "," ou ";") e padroniza o jeito de escrever,
 * pra "Bitrem 7 e 9 Eixos" e "Bitrem 7 e 9 eixos" virarem um botão só.
 */
const MINUSCULAS_IMPLEMENTO = ['e', 'de', 'da', 'do', 'com', 'eixo', 'eixos'];

function arrumarImplemento(txt) {
  return String(txt || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((p, i) => {
      const baixa = p.toLowerCase();
      if (/^[a-z]{1,2}$/i.test(p) && p === p.toUpperCase() && i > 0) return p; // LS, 4X2...
      if (i > 0 && MINUSCULAS_IMPLEMENTO.includes(baixa)) return baixa;
      return baixa.charAt(0).toUpperCase() + baixa.slice(1);
    })
    .join(' ');
}

function separarImplementos(valor) {
  return String(valor || '')
    .split(/[,;\/]/)
    .map(arrumarImplemento)
    .filter(Boolean);
}

function juntarFretes(lista) {
  const porChave = new Map();
  for (const f of lista) {
    const chave = [
      f.cidadeOrigem, f.estadoOrigem, f.cidadeDestino, f.estadoDestino,
      f.carga, f.especie, f.preco, f.pesoTon, f.obs,
    ].join('|');
    if (!porChave.has(chave)) {
      porChave.set(chave, { ...f, veiculos: [], carrocerias: [] });
    }
    const junto = porChave.get(chave);
    separarImplementos(f.veiculo).forEach((v) => {
      if (!junto.veiculos.includes(v)) junto.veiculos.push(v);
    });
    separarImplementos(f.carroceria).forEach((c) => {
      if (!junto.carrocerias.includes(c)) junto.carrocerias.push(c);
    });
    if (f.isExemplo) junto.isExemplo = true;
  }
  return [...porChave.values()];
}

// 27/12 (Júlio): o estado às vezes vem com o armazém junto ("MT (Arm. Cargill)"): fica só a sigla
function ufDe(v) { const m = String(v || '').trim().match(/^([A-Za-z]{2})(?![A-Za-z])/); return m ? m[1].toUpperCase() : String(v || '').trim(); }
function cidadeDeSaida(f) {
  return f.cidadeOrigem ? `${String(f.cidadeOrigem).trim()}/${ufDe(f.estadoOrigem)}` : '';
}

/** Conta quantos fretes têm cada valor (um frete pode ter vários veículos). */
function contar(lista, pegarValores) {
  const mapa = new Map();
  lista.forEach((f) => {
    new Set(pegarValores(f)).forEach((v) => {
      if (v) mapa.set(v, (mapa.get(v) || 0) + 1);
    });
  });
  return mapa;
}

/**
 * Botões em ordem alfabética, pelo nome que aparece na tela
 * (estado pelo nome: "Bahia, Ceará..."; não pela sigla).
 * numeric: "Bitrem 7 eixos" vem antes de "Bitrem 9 eixos".
 */
function ordenarAlfabetica(valores, rotulo = (v) => v) {
  return [...valores].sort((a, b) =>
    String(rotulo(a)).localeCompare(String(rotulo(b)), 'pt-BR', { numeric: true, sensitivity: 'base' })
  );
}

function escaparAttr(txt) {
  return String(txt || '').replace(/"/g, '&quot;');
}

export async function renderFretes(container, estadoInicial = null) {
  container.innerHTML = `<p class="loading">Carregando fretes...</p>`;

  let brutos;
  try {
    brutos = await buscarTodosFretes();
  } catch (erro) {
    container.innerHTML = `<p class="erro">Não foi possível carregar os fretes agora. Tente novamente.</p>`;
    console.error(erro);
    return;
  }

  if (brutos.length === 0) {
    container.innerHTML = `<p class="vazio">Nenhum frete disponível no momento.</p>`;
    return;
  }

  const atualizadoEm = obterDataAtualizacaoMaisRecente(brutos);
  const fretes = juntarFretes(brutos);

  // 27/12 (Júlio): filtros simples · veículo, carroceria e cidade de saída (o estado sai: a cidade já vem "Cidade/UF")
  fretes.forEach((f) => { f.uf = ufDe(f.estadoOrigem); });
  const filtro = {
    veiculo: '',
    carroceria: '',
    estado: estadoInicial && fretes.some((f) => f.uf === estadoInicial) ? estadoInicial : '',
    cidade: '',
  };
  let buscaCidade = '';

  function bate(f, ignorar) {
    return (
      (ignorar === 'veiculo' || !filtro.veiculo || f.veiculos.includes(filtro.veiculo)) &&
      (ignorar === 'carroceria' || !filtro.carroceria || f.carrocerias.includes(filtro.carroceria)) &&
      (ignorar === 'estado' || !filtro.estado || f.uf === filtro.estado) &&
      (ignorar === 'cidade' || !filtro.cidade || cidadeDeSaida(f) === filtro.cidade)
    );
  }

  /** Uma linha de botões. Mostra só opções que têm frete com os outros filtros escolhidos. */
  function linhaDeBotoes(titulo, campo, contagem, rotulo = (v) => v, rotuloTodos = '🌐 Todos') {
    const opcoes = ordenarAlfabetica(contagem.keys(), rotulo).filter((v) => contagem.get(v) > 0 || v === filtro[campo]);
    if (!opcoes.length && !filtro[campo]) return '';
    return `
      <p class="fretes-pagina__filtro-titulo">${titulo}</p>
      <div class="fretes-pagina__filtros" data-campo="${campo}">
        <button class="chip ${!filtro[campo] ? 'chip--ativo' : ''}" data-valor="">${rotuloTodos}</button>
        ${opcoes
          .map(
            (v) =>
              `<button class="chip ${filtro[campo] === v ? 'chip--ativo' : ''}" data-valor="${escaparAttr(v)}">${rotulo(v)} (${contagem.get(v) || 0})</button>`
          )
          .join('')}
      </div>
    `;
  }

  // lista que abre com um toque (no lugar de um monte de botões)
  function caixaSelecao(titulo, campo, contagem, rotuloTodos) {
    const opcoes = ordenarAlfabetica(contagem.keys()).filter((v) => contagem.get(v) > 0 || v === filtro[campo]);
    return `<label class="fretes-pagina__filtro-titulo" style="display:block">${titulo}
      <select data-sel="${campo}" style="display:block;width:100%;margin-top:4px;padding:11px;border:1px solid #cfd6cf;border-radius:10px;font:inherit;font-size:1rem;background:#fff">
        <option value="">${rotuloTodos}</option>
        ${opcoes.map((v) => `<option value="${escaparAttr(v)}"${filtro[campo] === v ? ' selected' : ''}>${escaparHtmlFrete(v)} (${contagem.get(v) || 0})</option>`).join('')}
      </select></label>`;
  }
  // cidade de saída: digita e aparece em ordem alfabética
  function caixaCidade() {
    const cont = contar(fretes.filter((f) => bate(f, 'cidade')), (f) => [cidadeDeSaida(f)]);
    const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const todas = ordenarAlfabetica(cont.keys()).filter((v) => cont.get(v) > 0);
    const achadas = buscaCidade ? todas.filter((v) => norm(v).includes(norm(buscaCidade))) : todas;
    return `<p class="fretes-pagina__filtro-titulo">📍 Saindo de</p>
      ${filtro.cidade
        ? `<div style="display:flex;gap:8px;align-items:center"><span class="chip chip--ativo">${escaparHtmlFrete(filtro.cidade)}</span><button class="chip" data-cidade="">✖ trocar cidade</button></div>`
        : `<input id="fretes-busca-cidade" type="search" value="${escaparAttr(buscaCidade)}" placeholder="🔎 Digite sua cidade (ex.: Sorriso)" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #cfd6cf;border-radius:10px;font:inherit;font-size:1rem">
           <div class="fretes-pagina__filtros" id="fretes-cidades" style="max-height:190px;overflow-y:auto;margin-top:6px">${achadas.slice(0, 60).map((v) => `<button class="chip" data-cidade="${escaparAttr(v)}">${escaparHtmlFrete(v)} (${cont.get(v)})</button>`).join('') || '<span style="color:#666">Nenhuma cidade com esse nome.</span>'}</div>`}`;
  }

  function render() {
    const filtrados = fretes.filter((f) => bate(f));

    const porEstado = new Map();
    filtrados.forEach((f) => {
      const uf = f.uf || '??';
      if (!porEstado.has(uf)) porEstado.set(uf, []);
      porEstado.get(uf).push(f);
    });
    const ufsOrdenadas = [...porEstado.keys()].sort((a, b) => {
      if (a === 'CE') return -1;
      if (b === 'CE') return 1;
      return a.localeCompare(b);
    });

    const algumFiltro = filtro.veiculo || filtro.carroceria || filtro.estado || filtro.cidade;

    container.innerHTML = `
      <section class="fretes-pagina">
        <div id="carrossel-fretes" class="carrossel-categoria"></div>

        <div class="fretes-pagina__header">
          <h1>📦 ${fretes.length} frete${fretes.length !== 1 ? 's' : ''} disponíve${fretes.length !== 1 ? 'is' : 'l'}</h1>
          <p>Escolha o seu implemento e a cidade de saída, e toque no frete para ver os detalhes</p>
          <p class="fretes-pagina__atualizado">📅 Atualizado em: ${formatarDataHora(atualizadoEm)}</p>
          <a href="/calculadora-frete" style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;text-decoration:none;color:#14381f;background:#eef7ef;border:1.5px solid #1f7a3a;font-weight:700;line-height:1.2;margin-top:12px"><span style="font-size:1.6em">🧮</span><span>Calcule o frete mínimo da ANTT<small style="display:block;font-weight:400;font-size:.82em;color:#3d5a45;margin-top:2px">grátis · veja se o frete paga a viagem</small></span></a>
        </div>

        <div class="fretes-pagina__painel-filtros">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${caixaSelecao('🚛 Veículo', 'veiculo', contar(fretes.filter((f) => bate(f, 'veiculo')), (f) => f.veiculos), 'Todos')}
            ${caixaSelecao('📦 Carroceria', 'carroceria', contar(fretes.filter((f) => bate(f, 'carroceria')), (f) => f.carrocerias), 'Todas')}
          </div>
          ${caixaCidade()}
          ${algumFiltro ? `<button class="fretes-pagina__limpar" id="fretes-limpar">✖ Limpar filtros</button>` : ''}
        </div>

        ${
          filtrados.length
            ? `<p class="fretes-pagina__resultado">${filtrados.length} frete${filtrados.length !== 1 ? 's' : ''} encontrado${filtrados.length !== 1 ? 's' : ''}</p>
               ${ufsOrdenadas
                 .map((uf) => {
                   const lista = [...porEstado.get(uf)].sort((a, b) =>
                     (a.cidadeOrigem || '').localeCompare(b.cidadeOrigem || '', 'pt-BR')
                   );
                   const nomeEstado = NOME_ESTADO[uf] || uf;
                   return `
                     <div class="fretes-pagina__grupo" id="estado-${uf}">
                       <h2 class="fretes-pagina__grupo-titulo">🚛 ${lista.length} frete${lista.length !== 1 ? 's' : ''} saindo de ${nomeEstado}</h2>
                       <div class="fretes-pagina__lista">
                         ${lista.map(renderCardFrete).join('')}
                       </div>
                     </div>
                   `;
                 })
                 .join('')}`
            : `<p class="vazio">Nenhum frete com esse filtro agora. Tente outro implemento ou outra cidade.</p>`
        }
      </section>
    `;

    renderCarrosselBanners('carrossel-fretes', 'fretes');

    container.querySelectorAll('.frete-card').forEach((card) => {
      card.addEventListener('click', () => card.classList.toggle('frete-card--aberto'));
    });

    container.querySelectorAll('select[data-sel]').forEach((sel) => { sel.addEventListener('change', () => { filtro[sel.dataset.sel] = sel.value; render(); }); });
    container.querySelectorAll('[data-cidade]').forEach((b) => { b.addEventListener('click', () => { filtro.cidade = b.dataset.cidade; filtro.estado = ''; buscaCidade = ''; render(); }); });
    const bc = container.querySelector('#fretes-busca-cidade');
    if (bc) bc.addEventListener('input', () => { buscaCidade = bc.value; const pos = bc.selectionStart; render(); const n = container.querySelector('#fretes-busca-cidade'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } });
    container.querySelectorAll('.fretes-pagina__filtros[data-campo]').forEach((linha) => {
      const campo = linha.dataset.campo;
      linha.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          filtro[campo] = chip.dataset.valor;
          // Mudou o estado: a cidade escolhida pode não ser mais desse estado
          if (campo === 'estado' && filtro.cidade && !filtro.cidade.endsWith(`/${filtro.estado}`)) filtro.cidade = '';
          render();
        });
      });
    });

    const limpar = container.querySelector('#fretes-limpar');
    if (limpar) {
      limpar.addEventListener('click', () => {
        filtro.veiculo = '';
        filtro.carroceria = '';
        filtro.estado = '';
        filtro.cidade = '';
        buscaCidade = '';
        render();
      });
    }
  }

  render();

  if (filtro.estado) {
    const alvo = container.querySelector(`#estado-${filtro.estado}`);
    if (alvo) setTimeout(() => alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }
}

/**
 * Valor do frete do jeito que veio da planilha:
 *  "120" ou "120,50"     → "R$ 120/ton" (número puro = valor por tonelada)
 *  "R$ 3.500 fechado"    → fica como está
 *  vazio                 → "" (o card mostra "Consultar valor")
 */
function escaparHtmlFrete(txt) {
  return String(txt).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

function textoPreco(preco) {
  const p = String(preco == null ? '' : preco).trim();
  if (!p) return '';
  if (/^[\d.,]+$/.test(p)) return `R$ ${p}/ton`;
  return /r\$/i.test(p) ? p : `R$ ${p}`;
}

function renderCardFrete(frete) {
  const rota = `${frete.cidadeOrigem}/${ufDe(frete.estadoOrigem)} → ${frete.cidadeDestino}/${ufDe(frete.estadoDestino)}`;
  const armazem = (String(frete.estadoOrigem || '').match(/\((.+)\)/) || [])[1] || '';
  const precoTexto = textoPreco(frete.preco);
  const preco = precoTexto || 'Consultar valor';
  const peso = frete.pesoTon ? `${frete.pesoTon} toneladas` : '';
  const veiculos = (frete.veiculos || [frete.veiculo]).filter(Boolean).join(', ');
  const carrocerias = (frete.carrocerias || [frete.carroceria]).filter(Boolean).join(', ');
  const mensagem = encodeURIComponent(
    `Olá! Vi no TRA da Estrada o frete de ${frete.carga} saindo de ${frete.cidadeOrigem}/${frete.estadoOrigem} para ${frete.cidadeDestino}/${frete.estadoDestino} (${veiculos} / ${carrocerias}). Tenho interesse!`
  );

  return `
    <div class="frete-card ${frete.isExemplo ? 'frete-card--exemplo' : ''}">
      ${frete.isExemplo ? '<span class="mini-card__tag-exemplo">EXEMPLO</span>' : ''}
      <div class="frete-card__resumo">
        <div>
          <p class="frete-card__rota">${rota}</p>
          <p class="frete-card__basico">${frete.carga}${frete.especie ? ` (${frete.especie})` : ''}</p>
          <p class="frete-card__valor ${precoTexto ? '' : 'frete-card__valor--consultar'}">💰 ${precoTexto ? escaparHtmlFrete(precoTexto) : 'Valor: consultar'}</p>
          <p class="frete-card__implementos">🚛 ${veiculos}<br>📦 ${carrocerias}</p>
        </div>
        <span class="frete-card__seta">▾</span>
      </div>
      <div class="frete-card__detalhe">
        <p><strong>Carga:</strong> ${frete.carga} (${frete.especie})</p>
        ${armazem ? `<p><strong>Local de carregamento:</strong> ${escaparHtmlFrete(armazem)}</p>` : ''}
        <p><strong>Veículos aceitos:</strong> ${veiculos}</p>
        <p><strong>Carrocerias aceitas:</strong> ${carrocerias}</p>
        <p><strong>Valor:</strong> ${escaparHtmlFrete(preco)}</p>
        ${peso ? `<p><strong>Peso:</strong> ${peso}</p>` : ''}
        ${frete.obs ? `<p><strong>Observação:</strong> ${frete.obs}</p>` : ''}
        <a href="https://wa.me/${NUMERO_COMERCIAL}?text=${mensagem}" target="_blank" rel="noopener" class="frete-card__whatsapp" onclick="event.stopPropagation()">💬 Falar no WhatsApp para fechar esse frete</a>
      </div>
    </div>
  `;
}
