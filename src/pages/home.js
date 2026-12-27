import { renderCarrosselBanners } from '../components/carrossel-banners.js';
import { buscarBannersPorCategoria, registrarClique } from '../services/banners.service.js';
import { buscarVagas, buscarOutrasVagas } from '../services/vagas.service.js';
import { buscarTodosFretes, NOME_ESTADO } from '../services/fretes.service.js';
import { buscarAniversariantesDaSemana, buscarAniversariantesDoMes } from '../services/aniversariantes.service.js';
import { buscarManchetesHome } from '../services/noticias.service.js';
import { buscarPlaylist } from '../services/playlist.service.js';
import { buscarEventosAtivos } from '../services/eventos.service.js';
import { VIDEOS_VOZ_MOTORISTA } from '../data/videos-voz-motorista.js';
import { buscarVideosVozMotorista } from '../services/voz-motorista.service.js';
import { gerarLinkWhatsapp } from '../services/whatsapp.service.js';
import { buscarUltimasAvaliacoes } from '../services/avaliacoes.service.js';
import { renderCardAvaliacao } from '../components/card-empresa.js';
import { buscarTodasEmpresas } from '../services/empresas.service.js';

const MENSAGEM_PADRAO_WHATSAPP = 'Olá! Vi seu anúncio no site da TRA da Estrada e queria mais informações.';

// Exportada: o menu "Serviços" (navbar.js) usa esta mesma lista, então
// categoria nova aqui aparece automaticamente nos botões E no menu.
export const CATEGORIAS = [
  { id: 'mecanico', label: 'Mecânicos', icone: '🔧' },
  { id: 'posto', label: 'Posto/Conveniência', icone: '⛽' },
  { id: 'borracharia', label: 'Borracharia', icone: '🛞' },
  { id: 'eletrica', label: 'Elétrica', icone: '⚡' },
  { id: 'guincho', label: 'Guincho/Socorro', icone: '🚨' },
  { id: 'lavajato', label: 'Lava-Jato', icone: '🚿' },
  { id: 'pontoapoio', label: 'PPDs ANTT', icone: '📍' },
  { id: 'truckfest', label: 'Truck Fest', icone: '🔊', rotaInterna: '/eventos' },
  { id: 'autopecas', label: 'Auto Peças', icone: '⚙️' },
  { id: 'tacografo', label: 'Tacógrafo', icone: '📟' },
  { id: 'molas', label: 'Molas e Suspensão', icone: '🔩' },
  { id: 'funilaria', label: 'Funilaria e Retífica', icone: '🔨' },
  { id: 'vidros', label: 'Vidros e Para-brisa', icone: '🪟' },
  { id: 'restaurante', label: 'Restaurante e Hospedagem', icone: '🍽️' },
  { id: 'financiamento', label: 'Outros Serviços', icone: '🧩' },
];

const LABEL_POR_CATEGORIA = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.label]));

// Rede de segurança: em redes móveis ruins (rodovia, sinal fraco), a consulta
// ao Firestore pode ficar pendurada pra sempre, sem erro nem resposta. Sem
// isso, a seção ficava travada em "Carregando..." pra sempre nesses casos.
// Depois de 12s sem resposta, cai no bloco de erro (com botão de tentar de
// novo) em vez de travar. Usado em todas as seções da home.
function comTimeout(promessa, ms = 12000) {
  return Promise.race([
    promessa,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout ao carregar')), ms)),
  ]);
}

function renderErroComRetry(alvo, aoTentarDeNovo) {
  alvo.innerHTML = `
    <div class="home-secao__erro">
      <p class="home-secao__vazio">Não foi possível carregar agora.</p>
      <button class="btn-secundario home-secao__retry-btn">🔄 Tentar de novo</button>
    </div>
  `;
  const botao = alvo.querySelector('.home-secao__retry-btn');
  if (botao) botao.addEventListener('click', aoTentarDeNovo);
}

function capitalizarNome(txt) {
  return (txt || '')
    .toLowerCase()
    .replace(/(^|\s|\()\S/g, (letra) => letra.toUpperCase());
}

// Reduz o nome completo para "Primeiro Nome + Último Sobrenome"
// (ex: "Victor Vinicius Lins Da Silva" -> "Victor Silva")
function nomeCurto(nomeCompleto) {
  const partes = capitalizarNome(nomeCompleto).split(' ').filter(Boolean);
  if (partes.length <= 2) return partes.join(' ');
  return `${partes[0]} ${partes[partes.length - 1]}`;
}

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function diaSemanaAbrev(dia, mes) {
  const hoje = new Date();
  let ano = hoje.getFullYear();
  let data = new Date(ano, mes - 1, dia);
  // Corrige virada de ano (ex: hoje é 30/12 e o aniversário é 02/01)
  if (data < hoje && hoje.getMonth() === 11 && mes === 1) {
    data = new Date(ano + 1, mes - 1, dia);
  }
  return DIAS_SEMANA[data.getDay()];
}

// Agrupa a lista (já ordenada por data) em blocos por dia/mês
function agruparPorData(pessoas) {
  const grupos = [];
  pessoas.forEach((p) => {
    const grupoAtual = grupos[grupos.length - 1];
    if (grupoAtual && grupoAtual.dia === p.dia && grupoAtual.mes === p.mes) {
      grupoAtual.pessoas.push(p);
    } else {
      grupos.push({ dia: p.dia, mes: p.mes, pessoas: [p] });
    }
  });
  return grupos;
}

/**
 * Botão "Cadastre-se" (novos prestadores):
 *  - toque rápido  → abre a página de cadastro
 *  - toque e segure (0,6s) → o botão avisa "Solte para copiar" e, ao soltar,
 *    copia o link do cadastro, pra mandar no WhatsApp.
 *
 * Por que copia ao SOLTAR e não durante o "segurar": o celular só libera a
 * área de transferência logo depois de um gesto do usuário (soltar o dedo
 * conta, mas um timer rodando enquanto o dedo está parado não conta). Antes
 * a cópia rodava dentro do timer, e por isso falhava no celular.
 * Se mesmo assim não der pra copiar, abre o "Compartilhar" do celular.
 */
async function copiarTexto(texto) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // cai no plano B
  }

  // Plano B para navegadores antigos / app Android (TWA)
  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.setAttribute('readonly', '');
  campo.style.position = 'fixed';
  campo.style.top = '0';
  campo.style.opacity = '0';
  document.body.appendChild(campo);
  campo.select();
  campo.setSelectionRange(0, texto.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  campo.remove();
  return ok;
}

function configurarBotaoCadastreSe(container) {
  const botao = container.querySelector('#btn-cadastre-se');
  const aviso = container.querySelector('#aviso-link-copiado');
  if (!botao) return;

  const LINK_CADASTRO = `${window.location.origin}/cadastro-empresa`;
  const TEMPO_SEGURAR = 600; // ms
  const TEXTO_ORIGINAL = botao.textContent.trim();
  let timer = null;
  let prontoParaCopiar = false; // já segurou o tempo suficiente
  let bloquearClique = false; // evita abrir a página depois de copiar
  let timerAviso = null;

  function mostrarAviso(texto) {
    if (!aviso) return;
    aviso.textContent = texto;
    aviso.classList.add('aviso-copiado--visivel');
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => aviso.classList.remove('aviso-copiado--visivel'), 2500);
  }

  function voltarAoNormal() {
    clearTimeout(timer);
    timer = null;
    prontoParaCopiar = false;
    botao.classList.remove('botao-cadastre-se--segurando', 'botao-cadastre-se--pronto');
    botao.textContent = TEXTO_ORIGINAL;
  }

  async function copiarLink() {
    voltarAoNormal();
    const ok = await copiarTexto(LINK_CADASTRO);
    if (ok) {
      mostrarAviso('🔗 Link do cadastro copiado! É só colar no WhatsApp.');
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Cadastre sua empresa na TRA', url: LINK_CADASTRO });
        return;
      } catch {
        // pessoa fechou o compartilhar ou não suportou — mostra o link
      }
    }
    mostrarAviso(`Copie o link: ${LINK_CADASTRO}`);
  }

  botao.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    voltarAoNormal();
    bloquearClique = false;
    botao.classList.add('botao-cadastre-se--segurando');
    timer = setTimeout(() => {
      timer = null;
      prontoParaCopiar = true;
      bloquearClique = true;
      botao.classList.add('botao-cadastre-se--pronto');
      botao.textContent = '🔗 Solte para copiar';
      if (navigator.vibrate) navigator.vibrate(40);
    }, TEMPO_SEGURAR);
  });

  // Soltar o dedo é o gesto que libera a área de transferência no celular.
  botao.addEventListener('pointerup', () => {
    if (prontoParaCopiar) {
      copiarLink();
    } else {
      voltarAoNormal();
    }
  });

  // Alguns Android cancelam o toque quando o dedo fica parado muito tempo.
  // Se já tinha passado do tempo de segurar, tenta copiar mesmo assim.
  botao.addEventListener('pointercancel', () => {
    if (prontoParaCopiar) {
      copiarLink();
    } else {
      voltarAoNormal();
    }
  });

  botao.addEventListener('pointerleave', () => {
    if (!prontoParaCopiar) voltarAoNormal();
  });

  // Se foi um "segurar", não abre a página
  botao.addEventListener('click', (e) => {
    if (bloquearClique) {
      e.preventDefault();
      bloquearClique = false;
    }
  });

  // Impede o menu padrão do celular ("abrir em nova aba", etc.) e o arrastar do link
  botao.addEventListener('contextmenu', (e) => e.preventDefault());
  botao.addEventListener('dragstart', (e) => e.preventDefault());
}

export function renderHome(container) {
  container.innerHTML = `
    <section class="home">
      <div id="carrossel-banners"></div>
      <h1 id="home-titulo-principal">Motorista, encontre ajuda perto de você</h1>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 16px">
        <a href="/aet" style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;text-decoration:none;color:#14381f;background:#eef7ef;border:1.5px solid #1f7a3a;font-weight:700;line-height:1.2"><span style="font-size:1.6em">🚛</span><span>Peça sua AET<small style="display:block;font-weight:400;font-size:.82em;color:#3d5a45;margin-top:2px">Detran-CE · rápido e sem fila</small></span></a>
        <a href="/clube" style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;text-decoration:none;color:#14381f;background:#eef7ef;border:1.5px solid #1f7a3a;font-weight:700;line-height:1.2"><span style="font-size:1.6em">💳</span><span>Clube TRA<small style="display:block;font-weight:400;font-size:.82em;color:#3d5a45;margin-top:2px">descontos e benefícios pra você</small></span></a>
      </div>

      <a href="/reclame-aqui-motorista" style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:16px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#b3261e,#e8590c);font-weight:800;line-height:1.2;margin:0 0 16px;box-shadow:0 4px 14px rgba(179,38,30,.3)"><span style="font-size:2em">📢</span><span style="flex:1">Reclame Aqui Motorista<small style="display:block;font-weight:500;font-size:.85em;opacity:.95;margin-top:3px">Avalie onde você carrega e descarrega: espera, banheiro, água, respeito</small></span><span style="font-size:1.4em">›</span></a>

      <form id="busca-home-form" class="busca-home">
        <input
          type="text"
          id="busca-home-input"
          class="busca-home__input"
          placeholder="O que você precisa hoje? (ex: borracharia, vaga motorista, mola)"
        />
        <button type="submit" class="busca-home__botao" aria-label="Buscar">🔍</button>
      </form>

      <div class="categorias-carrossel">
        <button class="categorias-carrossel__seta categorias-carrossel__seta--esquerda" aria-label="Categorias anteriores">‹</button>
        <div class="categorias-carrossel__trilho" id="categorias-trilho">
          ${[...CATEGORIAS, ...CATEGORIAS].map((cat) => {
            const href = cat.externo ?? cat.rotaInterna ?? `/${cat.id}`;
            const targetBlank = cat.externo ? 'target="_blank" rel="noopener"' : '';
            return `
            <a href="${href}" ${targetBlank} class="categoria-card" data-categoria-id="${cat.id}">
              <span class="categoria-card__icone">${cat.icone}</span>
              <span class="categoria-card__label">${cat.label}</span>
              ${cat.rotaInterna || cat.externo ? '' : `<span class="categoria-card__contagem" data-contagem-categoria="${cat.id}" title="Cadastrados"></span>`}
            </a>
          `;
          }).join('')}
        </div>
        <button class="categorias-carrossel__seta categorias-carrossel__seta--direita" aria-label="Próximas categorias">›</button>
      </div>

      <div class="home-atalhos">
        <a href="/mapa" class="banner-mapa-pill">
          <span class="banner-mapa-pill__icone">🗺️</span>
          <span class="banner-mapa-pill__texto">Ver mapa de prestadores</span>
          <span class="banner-mapa-pill__seta">›</span>
        </a>

        <a href="/cadastro-empresa" class="botao-cadastre-se" id="btn-cadastre-se" draggable="false"
           title="Toque para se cadastrar • Segure para copiar o link">
          ➕ Cadastre-se
        </a>
      </div>
      <div class="aviso-copiado" id="aviso-link-copiado" role="status" aria-live="polite"></div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo" id="titulo-vagas-destaque">Vagas em destaque</h2>
          <a href="/vagas" class="home-secao__ver-todas">Ver todas</a>
        </div>
        <div class="botoes-curriculo" style="display:flex;gap:8px;margin:4px 0 12px;flex-wrap:wrap;align-items:center">
          <a href="/curriculo?modo=novo" style="display:inline-block;text-decoration:none;background:#1c6e3a;color:#fff;font-size:.95rem;font-weight:500;border-radius:8px;padding:7px 14px">Montar currículo</a>
          <a href="/curriculo?modo=enviar" style="display:inline-block;text-decoration:none;background:#fff;color:#1c6e3a;border:1.5px solid #1c6e3a;font-size:.95rem;font-weight:500;border-radius:8px;padding:5.5px 14px">Enviar currículo</a>
        </div>
        <div class="home-secao__lista" id="lista-vagas">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
        <div id="vagas-motorista-empresas" hidden>
          <div class="home-secao__header home-secao__header--sub">
            <h3 class="home-secao__subtitulo">🚛 Vagas para motorista nas empresas</h3>
            <a href="/vagas/outras" class="home-secao__ver-todas">Ver todas</a>
          </div>
          <div class="home-secao__lista" id="lista-vagas-motorista"></div>
        </div>
      </div>

      <div id="carrossel-banners-perto"></div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo" id="titulo-fretes-resumo">Fretes disponíveis</h2>
          <a href="/fretes" class="home-secao__ver-todas">Ver todas</a>
        </div>
        <div class="home-secao__lista" id="lista-fretes">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
        <a href="/calculadora-frete" style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;text-decoration:none;color:#14381f;background:#eef7ef;border:1.5px solid #1f7a3a;font-weight:700;line-height:1.2;margin-top:12px"><span style="font-size:1.6em">🧮</span><span>Calcule o frete mínimo da ANTT<small style="display:block;font-weight:400;font-size:.82em;color:#3d5a45;margin-top:2px">grátis · veja se o frete paga a viagem</small></span></a>
      </div>

      <div id="carrossel-banners-marcas"></div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo">Programa A Voz do Motorista</h2>
        </div>
        <div id="voz-motorista"></div>
      </div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo">Fique por dentro</h2>
          <a href="/noticias" class="home-secao__ver-todas">Ver todas</a>
        </div>
        <div id="manchetes-home" class="manchetes-home">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
      </div>

      <a href="/grupos-whatsapp" class="banner-grupos-imagem">
        <img src="/images/whatsapp-grupos.png" alt="Participe dos grupos de WhatsApp de caminhoneiro" />
      </a>

      <a href="#" class="banner-parceiros-gif">
        <img src="/images/gif-agrup.gif" alt="Grupos parceiros TRA da Estrada" />
      </a>

      <div id="aniversario-banner-publicidade"></div>

      <div class="home-secao" id="secao-aniversariantes">
        <div id="aniversariantes-resumo">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
      </div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo" id="titulo-eventos-resumo">Eventos para caminhoneiro</h2>
        </div>
        <div id="eventos-resumo">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
      </div>

      <a id="banner-fixo-1" href="https://wa.me/5588988621481?text=${encodeURIComponent('Olá! Vi no site da TRA e quero fazer minha AET.')}" target="_blank" rel="noopener" class="banner-lions-mutual">
        <img src="/images/banner-aet.jpg" alt="Faça tua AET por apenas R$ 49,90 - chama no WhatsApp da TRA" />
      </a>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo">Playlist do Motorista</h2>
        </div>
        <div id="playlist-motorista">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
      </div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo">Últimas avaliações</h2>
          <a href="/reclame-aqui-motorista" style="color:#1f7a3a;font-weight:700;text-decoration:none">Ver todas ›</a>
        </div>
        <div class="home-secao__lista" id="lista-ultimas-avaliacoes">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
      </div>

      <div class="home-secao">
        <div class="home-secao__header">
          <h2 class="home-secao__titulo">🆕 Novas empresas cadastradas</h2>
        </div>
        <p id="resumo-novas-empresas" style="margin:-4px 0 10px;color:#3d5a45;font-size:.95em;line-height:1.4"></p>
        <div class="home-secao__lista" id="lista-novas-empresas">
          <p class="home-secao__vazio">Carregando...</p>
        </div>
      </div>
    </section>
  `;

  renderCarrosselBanners();
  renderCarrosselBanners('carrossel-banners-perto', 'pertodevoce');
  configurarCarrosselCategorias(container);
  configurarBuscaHome(container);
  carregarVagasDestaque(container);
  carregarFretesResumo(container);
  renderCarrosselBanners('carrossel-banners-marcas', 'home-vertical');
  aplicarBannerFixo(container.querySelector('#banner-fixo-1'), 'home-fixo-1');
  renderVozMotorista(container);
  carregarManchetes(container);
  carregarAniversariantes(container);
  carregarEventosResumo(container);
  carregarPlaylist(container);
  carregarUltimasAvaliacoesHome(container);
  carregarNovasEmpresasEContagem(container);
}

function configurarBuscaHome(container) {
  configurarBotaoCadastreSe(container);

  const form = container.querySelector('#busca-home-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const termo = container.querySelector('#busca-home-input').value.trim();
    if (!termo) return;
    const url = `/busca?q=${encodeURIComponent(termo)}`;
    window.history.pushState({}, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

function configurarCarrosselCategorias(container) {
  const trilho = container.querySelector('#categorias-trilho');
  const setaEsquerda = container.querySelector('.categorias-carrossel__seta--esquerda');
  const setaDireita = container.querySelector('.categorias-carrossel__seta--direita');
  const distanciaScroll = () => trilho.clientWidth * 0.7;

  setaEsquerda.addEventListener('click', () => {
    pausarAutoScroll();
    trilho.scrollBy({ left: -distanciaScroll(), behavior: 'smooth' });
    agendarRetomada();
  });
  setaDireita.addEventListener('click', () => {
    pausarAutoScroll();
    trilho.scrollBy({ left: distanciaScroll(), behavior: 'smooth' });
    agendarRetomada();
  });

  // ----- Rolagem automática (efeito "esteira") -----
  // A lista de categorias está duplicada no HTML (ver home.js), então quando
  // o scroll passa da metade, voltamos pro início sem dar salto visual —
  // a segunda metade é idêntica à primeira, então o "reset" é imperceptível.
  const VELOCIDADE_PX = 0.9; // pixels por frame (~54px/s)
  let pausado = false;
  let animando = true;
  let timeoutRetomada = null;

  function passoAutoScroll() {
    if (!animando) return;
    if (!pausado) {
      trilho.scrollLeft += VELOCIDADE_PX;
      const metade = trilho.scrollWidth / 2;
      if (trilho.scrollLeft >= metade) {
        trilho.scrollLeft -= metade;
      }
    }
    requestAnimationFrame(passoAutoScroll);
  }

  function pausarAutoScroll() {
    pausado = true;
    if (timeoutRetomada) clearTimeout(timeoutRetomada);
  }

  function agendarRetomada(delayMs = 1500) {
    if (timeoutRetomada) clearTimeout(timeoutRetomada);
    timeoutRetomada = setTimeout(() => {
      pausado = false;
    }, delayMs);
  }

  // Toca/segura: pausa. Solta: retoma depois de um tempinho.
  trilho.addEventListener('pointerdown', pausarAutoScroll);
  trilho.addEventListener('pointerup', () => agendarRetomada());
  trilho.addEventListener('pointercancel', () => agendarRetomada());
  trilho.addEventListener('mouseenter', pausarAutoScroll);
  trilho.addEventListener('mouseleave', () => agendarRetomada(300));

  // Para de animar se a aba não estiver visível (economiza bateria/CPU).
  document.addEventListener('visibilitychange', () => {
    animando = !document.hidden;
    if (animando) requestAnimationFrame(passoAutoScroll);
  });

  requestAnimationFrame(passoAutoScroll);
}

async function carregarManchetes(container) {
  const alvo = container.querySelector('#manchetes-home');
  try {
    const manchetes = await comTimeout(buscarManchetesHome(3));
    if (manchetes.length === 0) {
      alvo.innerHTML = `<p class="home-secao__vazio">Nenhuma notícia no momento.</p>`;
      return;
    }
    
    const TAG_CATEGORIA = {
  mobilizacao: 'Mobilização',
  rodovia: 'Rodovia',
  seguranca: 'Segurança',
  direitos: 'Direitos',
  geral: 'Geral',
  legislacao: 'Legislação',
  autonomo: 'Autônomo',
  clt: 'CLT',
  agregado: 'Agregado',
};
    
    alvo.innerHTML = manchetes
      .map((n) => {
        // Todas as notícias (próprias ou externas) abrem na nossa rota /noticia/:id,
        // sem sair do site — a página noticia.js decide como mostrar cada tipo
        // (texto próprio, ou moldura com a barra TRA pra notícias externas).
        const href = `/noticia/${n.id}`;
        return `
      <a href="${href}" class="manchete-card">
        ${
          n.imagemUrl
            ? `<img src="${n.imagemUrl}" alt="" class="manchete-card__imagem" loading="lazy" />`
            : `<span class="manchete-card__imagem manchete-card__imagem--vazia">📰</span>`
        }
        <div class="manchete-card__conteudo">
          <span class="manchete-card__tag">#${TAG_CATEGORIA[n.categoria] || 'Geral'}</span>
          <p class="manchete-card__titulo">${n.titulo}</p>
          <p class="manchete-card__data">${formatarDataBR(n.data)}${n.autor ? ` · Por ${n.autor}` : ''}</p>
        </div>
      </a>
    `;
      })
      .join('');
  } catch (erro) {
    renderErroComRetry(alvo, () => carregarManchetes(container));
    console.error(erro);
  }
}

/** Converte "AAAA-MM-DD" para "DD/MM/AAAA". */
function formatarDataBR(dataStr) {
  if (!dataStr) return '';
  const [ano, mes, dia] = dataStr.split('-');
  return `${dia}/${mes}/${ano}`;
}

function renderMiniCardEmpresa(empresa) {
  const categoria = (empresa.categorias || [])[0];
  const label = LABEL_POR_CATEGORIA[categoria] || 'Serviço';
  const linkWhats = empresa.whatsapp
    ? gerarLinkWhatsapp(empresa.whatsapp, MENSAGEM_PADRAO_WHATSAPP)
    : null;
  return `
    <div class="mini-card">
      <p class="mini-card__titulo">${empresa.nome}</p>
      <p class="mini-card__sub">${label}${empresa.endereco ? ' • ' + empresa.endereco : ''}</p>
      ${linkWhats ? `<a href="${linkWhats}" target="_blank" rel="noopener" class="mini-card__acao">💬 WhatsApp</a>` : ''}
    </div>
  `;
}

// 📌 Banners FIXOS da home, trocados pelo painel (Firestore "banners", posição home-fixo-1 / home-fixo-2).
// Sem banner cadastrado na posição, fica a imagem padrão do código (AET e currículo).
// Mais de um banner na mesma posição: sorteia um a cada visita.
async function aplicarBannerFixo(link, posicao) {
  if (!link) return;
  try {
    const lista = await buscarBannersPorCategoria(posicao);
    const b = lista.find((x) => x.imagemUrl);
    if (!b) return;
    const img = link.querySelector('img');
    if (img) { img.src = b.imagemUrl; img.alt = b.empresaNome || 'TRA da Estrada'; }
    const href = b.whatsapp
      ? gerarLinkWhatsapp(b.whatsapp, `Olá! Vi o anúncio${b.empresaNome ? ' da ' + b.empresaNome : ''} no TRA da Estrada e quero saber mais.`)
      : b.link || '#';
    link.href = href;
    if (href.startsWith('/')) { link.removeAttribute('target'); link.rel = ''; } else { link.target = '_blank'; link.rel = 'noopener sponsored'; }
    link.addEventListener('click', () => registrarClique(b.id, b.empresaNome));
  } catch (erro) {
    console.error('Banner fixo:', posicao, erro);
  }
}

async function carregarAniversariantes(container) {
  const secao = container.querySelector('#secao-aniversariantes');
  const alvo = container.querySelector('#aniversariantes-resumo');
  const bannerAlvo = container.querySelector('#aniversario-banner-publicidade');

  // O banner de publicidade é fixo e continua aparecendo mesmo sem aniversariante na semana.
  bannerAlvo.innerHTML = `
    <a href="/curriculo?modo=novo" class="aniversario-publicidade">
      <img src="/images/banner-curriculo.jpg" alt="Monte teu currículo por apenas R$ 9,90" />
    </a>
  `;
  aplicarBannerFixo(bannerAlvo.querySelector('a'), 'home-fixo-2');

  try {
    const [semana, mes] = await comTimeout(
      Promise.all([buscarAniversariantesDaSemana(), buscarAniversariantesDoMes()])
    );

    if (semana.length === 0) {
      secao.style.display = 'none';
      return;
    }

    const hoje = new Date();
    const diaHoje = hoje.getDate();
    const mesHoje = hoje.getMonth() + 1;

    const gruposOrdenados = agruparPorData(semana);
    // Traz o grupo de hoje pra frente de todos os outros — o motorista vê
    // primeiro quem faz aniversário HOJE, mesmo que cronologicamente não
    // seja o primeiro dia da semana exibida.
    const indiceHoje = gruposOrdenados.findIndex((g) => g.dia === diaHoje && g.mes === mesHoje);
    const grupos =
      indiceHoje > 0
        ? [gruposOrdenados[indiceHoje], ...gruposOrdenados.slice(0, indiceHoje), ...gruposOrdenados.slice(indiceHoje + 1)]
        : gruposOrdenados;

    alvo.innerHTML = `
      <div class="aniversario-card">
        <div class="aniversario-card__header-linha">
          <h3 class="aniversario-card__titulo">Motoristas da TRA aniversariantes</h3>
          <span class="aniversario-card__contador">${semana.length}</span>
        </div>
        <div class="aniversario-card__lista">
          ${grupos
            .map((grupo) => {
              const dataLabel = `${diaSemanaAbrev(grupo.dia, grupo.mes)}, ${String(grupo.dia).padStart(2, '0')}/${String(grupo.mes).padStart(2, '0')}`;
              return `
                <div class="aniversario-card__grupo">
                  <p class="aniversario-card__grupo-data">${dataLabel}</p>
                  <ul class="aniversario-card__grupo-lista">
                    ${grupo.pessoas
                      .map((p) => {
                        const ehHoje = p.dia === diaHoje && p.mes === mesHoje;
                        return `<li class="${ehHoje ? 'aniversario-card__item--hoje' : ''}">${ehHoje ? '<span class="aniversario-card__emoji" aria-hidden="true">🎂</span>' : ''}${nomeCurto(p.nome)}</li>`;
                      })
                      .join('')}
                  </ul>
                </div>
              `;
            })
            .join('')}
        </div>
        <a href="/aniversariantes-mes" class="aniversario-card__botao-mes">Ver ${mes.length} aniversariante${mes.length !== 1 ? 's' : ''} do mês</a>
      </div>
    `;
  } catch (erro) {
    secao.style.display = 'none';
    console.error(erro);
  }
}

async function carregarEventosResumo(container) {
  const alvo = container.querySelector('#eventos-resumo');
  const titulo = container.querySelector('#titulo-eventos-resumo');
  try {
    const eventos = await comTimeout(buscarEventosAtivos());

    // Sem evento cadastrado: mantém o espaço publicitário (fallback de sempre).
    if (eventos.length === 0) {
      titulo.innerHTML = 'Eventos para caminhoneiro';
      renderCarrosselBanners('eventos-resumo', 'eventos');
      return;
    }

    titulo.innerHTML = `<span class="resultados__contador">${eventos.length} evento${eventos.length !== 1 ? 's' : ''} próximo${eventos.length !== 1 ? 's' : ''}</span>`;

    // Uma cidade só aparece uma vez, mesmo com mais de um evento nela.
    const cidades = [...new Set(eventos.map((e) => e.local).filter(Boolean))];

    alvo.innerHTML = `
      <div class="home-secao__lista">
        ${cidades
          .map(
            (cidade) => `
          <a href="/eventos" class="frete-estado-card">
            <p class="frete-estado-card__titulo">${cidade}</p>
          </a>
        `
          )
          .join('')}
      </div>
    `;
  } catch (erro) {
    renderErroComRetry(alvo, () => carregarEventosResumo(container));
    console.error(erro);
  }
}

/**
 * Programa A Voz do Motorista:
 * mostra na hora a lista fixa (src/data/videos-voz-motorista.js) e, em
 * seguida, troca pelo vídeo mais recente que o robô achou no YouTube
 * (atualizado sábado 22h e domingo 12h). Se o robô ainda não rodou ou der
 * erro, fica a lista fixa — a seção nunca some.
 */
async function renderVozMotorista(container) {
  const alvo = container.querySelector('#voz-motorista');
  if (!alvo) return;
  desenharVozMotorista(alvo, VIDEOS_VOZ_MOTORISTA);

  try {
    const automaticos = await buscarVideosVozMotorista();
    if (automaticos.length && automaticos[0].videoId !== VIDEOS_VOZ_MOTORISTA[0]?.videoId) {
      desenharVozMotorista(alvo, automaticos);
    } else if (automaticos.length > 1) {
      desenharVozMotorista(alvo, automaticos); // mesmo destaque, mas com miniaturas
    }
  } catch (erro) {
    console.error('Vídeo automático do programa indisponível, usando a lista fixa.', erro);
  }
}

function desenharVozMotorista(alvo, videos) {
  if (!videos || videos.length === 0) {
    alvo.innerHTML = `<p class="home-secao__vazio">Nenhum programa disponível no momento.</p>`;
    return;
  }

  const [destaque, ...outros] = videos.map((v) => ({
    videoId: encodeURIComponent(v.videoId),
    titulo: escaparHtml(v.titulo || 'Programa A Voz do Motorista'),
  }));

  alvo.innerHTML = `
    <div class="playlist-embed">
      <iframe
        src="https://www.youtube.com/embed/${destaque.videoId}"
        title="${destaque.titulo}"
        frameborder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
        loading="lazy"
      ></iframe>
    </div>
    <p class="curso-card__titulo" style="margin: 10px 0 0;">${destaque.titulo}</p>
    ${
      outros.length > 0
        ? `
      <div class="playlist-lista">
        ${outros
          .map(
            (video) => `
          <a
            href="https://www.youtube.com/watch?v=${video.videoId}"
            target="_blank"
            rel="noopener"
            class="playlist-item"
          >
            <div class="playlist-item__miniatura-wrap">
              <img src="https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg" alt="" class="playlist-item__miniatura" loading="lazy" />
            </div>
            <span class="playlist-item__titulo">${video.titulo}</span>
          </a>
        `
          )
          .join('')}
      </div>
    `
        : ''
    }
  `;
}

// ---------------------------------------------------------------------------
// Novas empresas cadastradas + total por categoria
// Uma consulta só alimenta as duas seções.
// ---------------------------------------------------------------------------
const QTD_NOVAS_EMPRESAS = 10; // sempre as 10 mais recentes; a 11ª empurra a mais antiga pra fora
const ORIGEM_PPD = 'ppd-gov-br';

function escaparHtml(txt) {
  return String(txt ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// criadoEm pode vir como texto ISO ou como Timestamp do Firestore
function dataDeCadastro(empresa) {
  const valor = empresa.criadoEm;
  if (!valor) return null;
  if (typeof valor.toDate === 'function') return valor.toDate();
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

function textoQuandoCadastrou(data) {
  const dias = Math.floor((Date.now() - data.getTime()) / 86400000);
  if (dias <= 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  if (dias < 7) return `Há ${dias} dias`;
  return `Em ${data.toLocaleDateString('pt-BR')}`;
}

function renderCardNovaEmpresa(empresa, data) {
  const categoriasConhecidas = (empresa.categorias || []).filter((id) => LABEL_POR_CATEGORIA[id]);
  const principal = CATEGORIAS.find((c) => c.id === categoriasConhecidas[0]);
  const rotulos = categoriasConhecidas.map((id) => LABEL_POR_CATEGORIA[id]).join(' • ');
  const local = [empresa.cidade, (empresa.estado || '').toUpperCase()].filter(Boolean).join(' - ');
  const link = principal ? `/busca?q=${encodeURIComponent(empresa.nome || '')}` : '/';
  return `
    <a href="${link}" class="nova-empresa-card">
      <span class="nova-empresa-card__selo">NOVO</span>
      <span class="nova-empresa-card__icone">${principal ? principal.icone : '🏪'}</span>
      <strong class="nova-empresa-card__nome">${escaparHtml(empresa.nome)}</strong>
      ${rotulos ? `<span class="nova-empresa-card__categoria">${escaparHtml(rotulos)}</span>` : ''}
      ${local ? `<span class="nova-empresa-card__local">${escaparHtml(local)}</span>` : ''}
      <span class="nova-empresa-card__data">${textoQuandoCadastrou(data)}</span>
    </a>
  `;
}

// Esteira: rola sozinho devagar; tocou, pausa; soltou, volta a rodar. A lista vem duplicada,
// então ao passar da metade volta pro começo sem salto.
function esteiraAutomatica(trilho) {
  const VELOCIDADE_PX = 0.6;
  let pausado = false;
  let timeout = null;
  let acumulado = 0;
  trilho.style.scrollSnapType = 'none'; // o encaixe dos cards brigaria com a rolagem automática
  const pausar = () => { pausado = true; if (timeout) clearTimeout(timeout); };
  const retomar = (ms = 1500) => { if (timeout) clearTimeout(timeout); timeout = setTimeout(() => { pausado = false; }, ms); };
  function passo() {
    if (!trilho.isConnected) return; // saiu da home: para
    if (!pausado && !document.hidden) {
      acumulado += VELOCIDADE_PX; // soma até dar 1 px inteiro (alguns celulares arredondam o scroll)
      if (acumulado >= 1) { const px = Math.floor(acumulado); acumulado -= px; trilho.scrollLeft += px; }
      const metade = trilho.scrollWidth / 2;
      if (trilho.scrollLeft >= metade) trilho.scrollLeft -= metade;
    }
    requestAnimationFrame(passo);
  }
  trilho.addEventListener('pointerdown', pausar);
  trilho.addEventListener('pointerup', () => retomar());
  trilho.addEventListener('pointercancel', () => retomar());
  trilho.addEventListener('mouseenter', pausar);
  trilho.addEventListener('mouseleave', () => retomar(300));
  trilho.addEventListener('touchstart', pausar, { passive: true });
  trilho.addEventListener('touchend', () => retomar(), { passive: true });
  requestAnimationFrame(passo);
}

async function carregarNovasEmpresasEContagem(container) {
  const alvoNovas = container.querySelector('#lista-novas-empresas');
  try {
    const empresas = await comTimeout(buscarTodasEmpresas());

    // --- Novas empresas (PPDs da ANTT ficam de fora: não são cadastros) ---
    const novas = empresas
      .filter((e) => e.origem !== ORIGEM_PPD)
      .map((e) => ({ empresa: e, data: dataDeCadastro(e) }))
      .filter((item) => item.data)
      .sort((a, b) => b.data - a.data)
      .slice(0, QTD_NOVAS_EMPRESAS);

    // --- Resumo: total no site, última atualização e quantas entraram nas últimas 24 h ---
    const resumo = container.querySelector('#resumo-novas-empresas');
    if (resumo) {
      const cadastros = empresas.filter((e) => e.origem !== ORIGEM_PPD);
      const datas = cadastros.map(dataDeCadastro).filter(Boolean);
      const ultima = datas.length ? new Date(Math.max(...datas.map((d) => d.getTime()))) : null;
      const ultimas24h = datas.filter((d) => Date.now() - d.getTime() <= 86400000).length;
      const quando = ultima
        ? `${textoQuandoCadastrou(ultima).toLowerCase().replace(/^em /, 'em ')} às ${ultima.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
        : '';
      resumo.innerHTML =
        `<strong>${cadastros.length} empresas cadastradas</strong>${quando ? ` · atualizado ${quando}` : ''}` +
        (ultimas24h ? `<br><span style="color:#1f7a3a;font-weight:700">+${ultimas24h} empresa${ultimas24h !== 1 ? 's' : ''} nas últimas 24 horas</span>` : '');
    }

    if (novas.length) {
      const cards = novas.map(({ empresa, data }) => renderCardNovaEmpresa(empresa, data)).join('');
      // com 3 ou mais, os cards ficam duplicados pra esteira girar sem fim (igual às categorias)
      alvoNovas.innerHTML = novas.length >= 3 ? cards + cards : cards;
      if (novas.length >= 3) esteiraAutomatica(alvoNovas);
    } else {
      alvoNovas.innerHTML = `<p class="home-secao__vazio">Em breve, as novas empresas cadastradas aparecem aqui.</p>`;
    }

    // --- Número de cadastrados no cantinho de cada botão de categoria ---
    // (o carrossel repete os botões pra rolar sem fim, por isso querySelectorAll)
    container.querySelectorAll('[data-contagem-categoria]').forEach((selo) => {
      const id = selo.dataset.contagemCategoria;
      const total = empresas.filter((e) => (e.categorias || []).includes(id)).length;
      selo.textContent = total > 0 ? String(total) : ''; // vazio = selo some (CSS :empty)
    });
  } catch (erro) {
    renderErroComRetry(alvoNovas, () => carregarNovasEmpresasEContagem(container));
    console.error(erro);
  }
}

async function carregarUltimasAvaliacoesHome(container) {
  const alvo = container.querySelector('#lista-ultimas-avaliacoes');
  try {
    const avaliacoes = await comTimeout(buscarUltimasAvaliacoes(6));
    if (avaliacoes.length === 0) {
      alvo.innerHTML = `<p class="home-secao__vazio">Ainda não temos avaliações — seja o primeiro a avaliar um prestador!</p>`;
      return;
    }
    alvo.innerHTML = avaliacoes.map(renderCardAvaliacao).join('');
  } catch (erro) {
    renderErroComRetry(alvo, () => carregarUltimasAvaliacoesHome(container));
    console.error(erro);
  }
}

async function carregarVagasDestaque(container) {
  const alvo = container.querySelector('#lista-vagas');
  const titulo = container.querySelector('#titulo-vagas-destaque');
  try {
    const dados = await comTimeout(buscarVagas());
    const todosItens = dados.itens || [];
    const total = todosItens.reduce((s, v) => s + (v.quantidade || 1), 0);

    titulo.innerHTML = todosItens.length
      ? `<span class="resultados__contador">${total} vaga${total !== 1 ? 's' : ''} para a área do transporte</span>`
      : 'Vagas em destaque';

    const itens = [...todosItens]
      .sort((a, b) => (b.quantidade || 1) - (a.quantidade || 1))
      .slice(0, 6);

    if (itens.length === 0) {
      alvo.innerHTML = `<p class="home-secao__vazio">Nenhuma vaga disponível no momento.</p>`;
      return;
    }
    alvo.innerHTML = itens.map(renderMiniCardVaga).join('');
  } catch (erro) {
    renderErroComRetry(alvo, () => carregarVagasDestaque(container));
    console.error(erro);
  }
  carregarVagasMotoristaEmpresas(container);
}

/** Só vaga de MOTORISTA de verdade (ajudante de motorista não entra no destaque). */
function ehVagaDeMotorista(cargo) {
  const c = String(cargo || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/ajudante|auxiliar|assistente|instrutor|despachante|moto ?boy|motofret|mototaxi/.test(c)) return false;
  return /motorista|caminhoneiro|carreteiro|cacambeiro/.test(c);
}

/**
 * Destaque da Home: "Vaga para Motorista — Empresa X", vindo da aba Outras vagas
 * (Jooble + Indicadas). Só entra vaga de motorista com o nome da empresa.
 */
async function carregarVagasMotoristaEmpresas(container) {
  const bloco = container.querySelector('#vagas-motorista-empresas');
  const alvo = container.querySelector('#lista-vagas-motorista');
  if (!bloco || !alvo) return;
  try {
    const dados = await comTimeout(buscarOutrasVagas());
    const itens = (dados.itens || [])
      .filter((v) => v.empresa && ehVagaDeMotorista(v.cargo))
      .sort(
        (a, b) =>
          (a.fonte === 'indicada' ? -1 : 0) - (b.fonte === 'indicada' ? -1 : 0) ||
          String(b.publicado || '').localeCompare(String(a.publicado || ''))
      )
      .slice(0, 8);
    if (!itens.length) return; // sem vaga de motorista com empresa: a faixa nem aparece
    alvo.innerHTML = itens.map(renderMiniCardVagaEmpresa).join('');
    bloco.hidden = false;
  } catch (erro) {
    console.error(erro); // destaque extra: se falhar, só não aparece
  }
}

function renderMiniCardVagaEmpresa(vaga) {
  const link = /^https?:\/\//i.test(vaga.link || '') ? vaga.link : '';
  return `
    <div class="mini-card mini-card--empresa">
      <p class="mini-card__titulo">${escaparHtml(vaga.cargo)}</p>
      <p class="mini-card__empresa">🏢 ${escaparHtml(vaga.empresa)}</p>
      <p class="mini-card__sub">📍 ${escaparHtml(vaga.cidade)}</p>
      ${
        link
          ? `<a href="${escaparHtml(link)}" target="_blank" rel="noopener nofollow" class="mini-card__acao">Ver vaga</a>`
          : `<a href="/vagas/outras" class="mini-card__acao">Ver detalhes</a>`
      }
    </div>
  `;
}

function renderMiniCardVaga(vaga) {
  const empresas = (Array.isArray(vaga.empresas) ? vaga.empresas : []).filter(Boolean);
  const textoEmpresa = empresas.length > 1 ? `${empresas[0]} e mais ${empresas.length - 1}` : empresas[0] || '';
  return `
    <div class="mini-card">
      <p class="mini-card__titulo">${vaga.cargo}</p>
      ${textoEmpresa ? `<p class="mini-card__empresa">🏢 ${escaparHtml(textoEmpresa)}</p>` : ''}
      <p class="mini-card__sub">${vaga.cidade} • ${vaga.quantidade} vaga${vaga.quantidade !== 1 ? 's' : ''}</p>
      <a href="/vagas" class="mini-card__acao">Ver detalhes</a>
    </div>
  `;
}

const CHAVE_ULTIMO_INDICE_PLAYLIST = 'tra-playlist-ultimo-indice';

/**
 * Faz o rodízio da música em destaque: cada visita mostra a próxima da lista.
 * Guardado no navegador do próprio motorista (localStorage), então é por
 * pessoa/aparelho — não afeta os outros visitantes.
 */
function obterProximoIndicePlaylist(totalMusicas) {
  try {
    const ultimo = parseInt(localStorage.getItem(CHAVE_ULTIMO_INDICE_PLAYLIST), 10);
    const proximo = Number.isNaN(ultimo) ? 0 : (ultimo + 1) % totalMusicas;
    localStorage.setItem(CHAVE_ULTIMO_INDICE_PLAYLIST, String(proximo));
    return proximo;
  } catch {
    return 0; // localStorage bloqueado (modo privado, etc.) — sempre mostra a primeira.
  }
}

/** Rolagem automática suave (vai e volta) no carrossel de músicas, mesmo estilo do de categorias. */
function configurarAutoScrollPlaylist(lista) {
  if (!lista || lista.scrollWidth <= lista.clientWidth) return; // nada pra rolar

  const VELOCIDADE_PX = 0.6;
  let direcao = 1;
  let pausado = false;
  let animando = true;
  let timeoutRetomada = null;

  function passo() {
    if (!animando) return;
    if (!pausado) {
      lista.scrollLeft += VELOCIDADE_PX * direcao;
      const maximo = lista.scrollWidth - lista.clientWidth;
      if (lista.scrollLeft >= maximo) direcao = -1;
      if (lista.scrollLeft <= 0) direcao = 1;
    }
    requestAnimationFrame(passo);
  }

  function pausar() {
    pausado = true;
    if (timeoutRetomada) clearTimeout(timeoutRetomada);
  }

  function agendarRetomada(delayMs = 1500) {
    if (timeoutRetomada) clearTimeout(timeoutRetomada);
    timeoutRetomada = setTimeout(() => {
      pausado = false;
    }, delayMs);
  }

  lista.addEventListener('pointerdown', pausar);
  lista.addEventListener('pointerup', () => agendarRetomada());
  lista.addEventListener('pointercancel', () => agendarRetomada());
  lista.addEventListener('mouseenter', pausar);
  lista.addEventListener('mouseleave', () => agendarRetomada(300));

  document.addEventListener('visibilitychange', () => {
    animando = !document.hidden;
    if (animando) requestAnimationFrame(passo);
  });

  requestAnimationFrame(passo);
}

async function carregarPlaylist(container) {
  const alvo = container.querySelector('#playlist-motorista');
  try {
    const musicas = await comTimeout(buscarPlaylist());
    if (musicas.length === 0) {
      alvo.innerHTML = `<p class="home-secao__vazio">Playlist indisponível no momento.</p>`;
      return;
    }

    const indiceDestaque = obterProximoIndicePlaylist(musicas.length);
    const primeira = musicas[indiceDestaque];

    alvo.innerHTML = `
      <div class="playlist-embed">
        <iframe
          id="playlist-player"
          src="https://www.youtube.com/embed/${primeira.id}"
          title="Playlist do Motorista"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          loading="lazy"
        ></iframe>
      </div>
      <div class="playlist-lista" id="playlist-lista">
        ${musicas
          .map(
            (m, i) => `
          <button class="playlist-item ${i === indiceDestaque ? 'playlist-item--ativo' : ''}" data-video-id="${m.id}">
            <div class="playlist-item__miniatura-wrap">
              <img src="${m.miniatura}" alt="" class="playlist-item__miniatura" loading="lazy" />
              <span class="playlist-item__equalizador">
                <span></span><span></span><span></span><span></span>
              </span>
            </div>
            <span class="playlist-item__titulo">${m.titulo}</span>
          </button>
        `
          )
          .join('')}
      </div>
      <a href="https://lojadoalienigena.com.br/produtos/pen-drive-caminhoneiro-atualizado-5mil-musicas/" target="_blank" rel="noopener" class="playlist-cta-pendrive">
        <span class="playlist-cta-pendrive__equalizador">
          <span></span><span></span><span></span><span></span>
        </span>
        <span class="playlist-cta-pendrive__texto">
          <strong>Pendrive Atualizado</strong>
          Leve 5 mil músicas com você na estrada
        </span>
        <span class="playlist-cta-pendrive__seta">›</span>
      </a>
    `;

    const player = alvo.querySelector('#playlist-player');
    alvo.querySelectorAll('.playlist-item').forEach((botao) => {
      botao.addEventListener('click', () => {
        const videoId = botao.dataset.videoId;
        player.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
        alvo.querySelectorAll('.playlist-item').forEach((b) => b.classList.remove('playlist-item--ativo'));
        botao.classList.add('playlist-item--ativo');
      });
    });

    const listaEl = alvo.querySelector('#playlist-lista');
    const itemAtivo = listaEl.querySelector('.playlist-item--ativo');
    // Rola só o carrossel horizontal até o item ativo — NÃO usar scrollIntoView
    // aqui, porque ele pode arrastar a página inteira pra baixo (o navegador
    // rola o document verticalmente também pra garantir visibilidade do
    // elemento, mesmo pedindo block: 'nearest').
    if (itemAtivo) {
      listaEl.scrollLeft = itemAtivo.offsetLeft;
    }
    configurarAutoScrollPlaylist(listaEl);
  } catch (erro) {
    renderErroComRetry(alvo, () => carregarPlaylist(container));
    console.error(erro);
  }
}

async function carregarFretesResumo(container) {
  const alvo = container.querySelector('#lista-fretes');
  const titulo = container.querySelector('#titulo-fretes-resumo');
  try {
    const fretes = await comTimeout(buscarTodosFretes());

    titulo.innerHTML = fretes.length
      ? `<span class="resultados__contador">${fretes.length} frete${fretes.length !== 1 ? 's' : ''} disponíve${fretes.length !== 1 ? 'is' : 'l'}</span>`
      : 'Fretes disponíveis';

    if (fretes.length === 0) {
      alvo.innerHTML = `<p class="home-secao__vazio">Nenhum frete disponível no momento.</p>`;
      return;
    }

    const porEstado = new Map();
    fretes.forEach((f) => {
      const uf = f.estadoOrigem || '??';
      porEstado.set(uf, (porEstado.get(uf) || 0) + 1);
    });

    const ufsOrdenadas = [...porEstado.keys()].sort((a, b) => {
      if (a === 'CE') return -1;
      if (b === 'CE') return 1;
      return a.localeCompare(b);
    });

    alvo.innerHTML = ufsOrdenadas
      .map((uf) => {
        const qtd = porEstado.get(uf);
        const nomeEstado = NOME_ESTADO[uf] || uf;
        return `
          <a href="/fretes?estado=${uf}" class="frete-estado-card">
            <p class="frete-estado-card__titulo">Saindo de ${nomeEstado}</p>
            <p class="frete-estado-card__sub">${qtd} frete${qtd !== 1 ? 's' : ''}</p>
          </a>
        `;
      })
      .join('');
  } catch (erro) {
    renderErroComRetry(alvo, () => carregarFretesResumo(container));
    console.error(erro);
  }
}
