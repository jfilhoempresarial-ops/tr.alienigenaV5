import { renderNavbar } from './components/navbar.js';
import { renderHome } from './pages/home.js';
import { renderResultados } from './pages/resultados.js';
import { renderCadastroEmpresa } from './pages/cadastro-empresa.js';
import { renderRelatorioCliques } from './pages/admin-relatorios.js';
import { renderEventos } from './pages/eventos.js';
import { renderAdmin } from './pages/admin.js';
import { renderNoticias } from './pages/noticias.js';
import { renderNoticiaCompleta } from './pages/noticia.js';
import { renderMapa } from './pages/mapa.js';
import { renderCaminhoes } from './pages/caminhoes.js';
import { renderCadastroCaminhao } from './pages/cadastro-caminhao.js';
import { renderVagas } from './pages/vagas.js';
import { renderBusca } from './pages/busca.js';
import { renderGruposWhatsapp } from './pages/grupos-whatsapp.js';
import { renderFretes } from './pages/fretes.js';
import { renderAniversariantesMes } from './pages/aniversariantes-mes.js';
import { renderFooter, renderWhatsappFloat } from './components/footer.js';
import { renderCursos } from './pages/cursos.js';
import { renderEmpresasParceiras } from './pages/empresas-parceiras.js';
import { renderQuemSomos } from './pages/quem-somos.js';
import { renderOQueFazemos } from './pages/o-que-fazemos.js';
import { renderOndeEstamos } from './pages/onde-estamos.js';
import { renderContato } from './pages/contato.js';
import { renderCreditoTRA } from './pages/credito-tra.js';
import { renderRankingEmpresas } from './pages/ranking-empresas.js';
import { renderStatus } from './pages/status.js';
import { renderCurriculo } from './pages/curriculo.js';
import { renderCalculadoraFrete } from './pages/calculadora-frete.js';
import { renderSimulado } from './pages/simulado.js';
import { renderAet } from './pages/aet.js';
import { renderPonto } from './pages/ponto.js';
import { renderClube } from './pages/clube.js';
import { renderReclame } from './pages/reclame.js';
import { renderPsicotecnico } from './pages/psicotecnico.js';
import { renderSimuladoExtra } from './pages/simulados-extra.js';
import { renderTickerCotacoes } from './components/ticker-cotacoes.js';
import { iniciarAnalytics, registrarPagina } from './services/analytics.js';
import { iniciarIcones } from './components/icones.js';
import { iniciarCupomLoja } from './components/cupom-loja.js';

const app = document.getElementById('app');
// 🔎 título e descrição padrão (as páginas institucionais trocam; ao sair delas, volta o padrão)
const SEO_PADRAO = { t: 'TRA Soluções pro Motorista', d: 'TRA da Estrada: serviços, vagas, fretes e informação grátis pro caminhoneiro, em Sobral-CE e em todo o Brasil.' };

const ROTAS_FIXAS = {
  'cadastro-empresa': renderCadastroEmpresa,
  'admin-relatorios': renderRelatorioCliques,
  eventos: renderEventos,
  admin: renderAdmin,
  noticias: renderNoticias,
  caminhoes: renderCaminhoes,
  'cadastro-caminhao': renderCadastroCaminhao,
  vagas: renderVagas,
  'grupos-whatsapp': renderGruposWhatsapp,
  'aniversariantes-mes': renderAniversariantesMes,
  cursos: renderCursos,
  'empresas-parceiras': renderEmpresasParceiras,
  'quem-somos': renderQuemSomos,
  'o-que-fazemos': renderOQueFazemos,
  'onde-estamos': renderOndeEstamos,
  contato: renderContato,
  'credito-tra': renderCreditoTRA,
  ranking: renderRankingEmpresas,
  mapa: renderMapa,
  status: renderStatus, // painel dos robôs e do site (não aparece no menu)
  curriculo: renderCurriculo, // 📄 currículo de motorista pronto (R$ 9,90 no Pix)
  'calculadora-frete': renderCalculadoraFrete, // 🧮 calculadora de frete (grátis)
  simulado: renderSimulado, // 📝 simulado de trânsito do caminhoneiro (R$ 4,99 no Pix)
  ponto: renderPonto, // ⏱️ ponto rápido da equipe (não aparece no menu)
  aet: renderAet, // 🚛 peça sua AET do Detran-CE (R$ 49,90 no Pix)
  clube: renderClube, // 💳 Clube TRA (sócio, carteirinha com QR e parceiro)
  'simulado-placas': (a) => renderSimuladoExtra(a, 'placas'), // 🚧 R$ 4,99
  'simulado-caminhoes': (a) => renderSimuladoExtra(a, 'caminhoes'), // 🚛 R$ 4,99
  'simulado-problemas': (a) => renderSimuladoExtra(a, 'problemas'), // 🔧 R$ 4,99
  psicotecnico: renderPsicotecnico, // 🧠 treino psicotécnico (joguinho, 3 grátis, depois R$ 2,99 por 30 dias)
  educacao: renderCursos, // 🎓 TRA Educação (mesma página de cursos)
  'tra-educacao': renderCursos,
  descarga: renderReclame, // atalho usado nas mensagens (📢 Reclame Aqui Motorista)
};

function router() {
  const caminho = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const [rota, subrota] = caminho.split('/');
  const params = new URLSearchParams(window.location.search);

  window.scrollTo(0, 0);
  document.title = SEO_PADRAO.t;
  { const m = document.querySelector('meta[name="description"]'); if (m) m.content = SEO_PADRAO.d; }
  document.querySelectorAll('script[data-seo-pagina]').forEach((x) => x.remove());
  document.body.classList.remove('rcl-app'); // 📢 o Reclame Aqui Motorista abre com cabeçalho próprio

  if (!rota) {
    renderHome(app);
  } else if (rota === 'busca') {
  renderBusca(app, params.get('q') || '');
} else if (rota === 'reclame-aqui-motorista') {
  renderReclame(app, subrota || '');
} else if (rota === 'fretes') {
  renderFretes(app, params.get('estado'));
} else if (rota === 'noticia' && subrota) {
  renderNoticiaCompleta(app, subrota);
} else if (ROTAS_FIXAS[rota]) {
    ROTAS_FIXAS[rota](app);
  } else {
    renderResultados(app, rota);
  }

  registrarPagina(); // Google Analytics: conta a página aberta
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented) return; // algum botão já tratou o clique (ex: "segurar pra copiar")
  const link = e.target.closest('a');
  if (!link) return;

  const href = link.getAttribute('href');
  if (!href || !href.startsWith('/') || href.startsWith('//')) return;
  if (link.target === '_blank' || link.hasAttribute('download')) return;

  e.preventDefault();
  if (href !== window.location.pathname + window.location.search) {
    window.history.pushState({}, '', href);
    router();
  }
});

window.addEventListener('popstate', router);

iniciarAnalytics();
iniciarIcones(); // ícones profissionais no lugar dos emojis (src/components/icones.js)
renderNavbar();
renderFooter();
renderWhatsappFloat();
iniciarCupomLoja(); // 🎁 31/12: depois de frete/vaga, presente de 15% na Loja do Alienígena (cupom SITETRA)
renderTickerCotacoes();
router();