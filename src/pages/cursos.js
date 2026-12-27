import { renderCarrosselBanners } from '../components/carrossel-banners.js';

const CURSOS_EAD = [
  {
    titulo: 'Cálculo do Frete',
    descricao: 'Aprenda a administrar os gastos do caminhão e calcular os custos de uma viagem, garantindo um bom preço e uma boa gestão do negócio.',
  },
  {
    titulo: 'Manutenção Preventiva de Veículos',
    descricao: 'Ensina a manutenção correta do veículo, aumentando durabilidade do motor, segurança na viagem e economia no fim do mês.',
  },
  {
    titulo: 'Gestão de Combustível',
    descricao: 'Melhores práticas de direção para mais eficiência, reduzindo consumo de combustível e emissões.',
  },
  {
    titulo: 'Gestão de Pneus',
    descricao: 'Conceitos de gestão de pneus, desde a escolha até o destino final dos pneus usados.',
  },
  {
    titulo: 'Tecnologias para o Transporte',
    descricao: 'Como as tecnologias embarcadas contribuem para economia, redução de poluentes e mais segurança e conforto na direção.',
  },
  {
    titulo: 'Excelência Profissional para Motoristas',
    descricao: 'Cuidados com o veículo, economia, segurança na operação e relacionamento com o cliente e o meio ambiente.',
  },
];

// 🎓 27/12 (Júlio): a página separa o que é da TRA EDUCAÇÃO (nossos simulados, treinos e PDFs) e o que é do SEST SENAT (parceiro, gratuito).
const TRA_EDU = [
  ['/simulado', '📝', 'Prova Simulado Detran', '30 questões comentadas da prova teórica + PDF', 'R$ 4,99 · 5 grátis'],
  ['/simulado-placas', '🚧', 'Simulado de Placas de Trânsito', '30 placas com o desenho, nota e PDF do treinamento', 'R$ 4,99 · 5 grátis'],
  ['/simulado-caminhoes', '🚛', 'Simulado de Marcas e Modelos', 'montadoras, modelos, Euro 6, Arla, bitrem e rodotrem', 'R$ 4,99 · 5 grátis'],
  ['/simulado-problemas', '🔧', 'Simulado de Problemas do Caminhão', 'fumaça, painel, freio a ar, pneu, embreagem, Arla', 'R$ 4,99 · 5 grátis'],
  ['/psicotecnico', '🧠', 'Treino Psicotécnico', 'joguinho de atenção, reflexo e memória com ranking', 'grátis'],
  ['/curriculo', '📄', 'Currículo Profissional', 'monte o currículo de motorista e mande pras empresas', 'R$ 9,90'],
  ['/calculadora-frete', '🧮', 'Calculadora de Frete', 'confira o piso mínimo da ANTT', 'grátis'],
];

export function renderCursos(container) {
  document.title = 'TRA Educação · simulados, treinos e cursos pro caminhoneiro · TRA';
  container.innerHTML = `
    <section class="cursos-pagina">
      <div style="background:linear-gradient(135deg,#0f2d1a,#1c6e3a);color:#fff;border-radius:18px;padding:20px 18px;margin-bottom:14px">
        <h1 style="margin:0;font-size:1.6rem;color:#fff">🎓 TRA Educação</h1>
        <p style="margin:6px 0 0;opacity:.95">Simulados, treinos e materiais da TR Alienígena pra você passar na prova, conhecer o caminhão e rodar mais preparado. Tudo no celular, com nota e PDF.</p>
      </div>
      <div id="carrossel-educacao" class="carrossel-categoria"></div>
      <div style="display:grid;gap:10px;margin:6px 0 22px">
        ${TRA_EDU.map(([h, ic, t, sub, preco]) => `<a href="${h}" style="display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;text-decoration:none;color:#14381f;background:#fff;border:1.5px solid #cfe3d3;box-shadow:0 1px 3px rgba(0,0,0,.06)">
          <span style="font-size:1.8em">${ic}</span><span style="flex:1;font-weight:800;line-height:1.2">${t}<small style="display:block;font-weight:400;font-size:.85em;color:#3d5a45;margin-top:3px">${sub}</small></span>
          <span style="font-size:.75rem;font-weight:800;background:#eef7ef;color:#1c6e3a;border-radius:999px;padding:4px 8px;white-space:nowrap">${preco}</span></a>`).join('')}
      </div>

      <div style="border-top:2px solid #e5e7eb;padding-top:16px">
        <p style="margin:0 0 4px;font-size:.8rem;font-weight:800;color:#6b7280;letter-spacing:.5px">PARCEIRO · CONTEÚDO GRATUITO DO SEST SENAT</p>
        <h2 class="cursos-pagina__secao-titulo" style="margin-top:0">🤝 Cursos do SEST SENAT</h2>
        <p class="cursos-pagina__secao-sub">Capacitação gratuita do SEST SENAT, direto do celular, no seu tempo. A inscrição é feita no site deles.</p>
      </div>

      <div class="cursos-pagina__destaque">
        <h2 class="cursos-pagina__destaque-titulo">🪪 Programa Mais Motoristas 2026</h2>
        <p class="cursos-pagina__destaque-texto">
          O SEST SENAT está custeando exames, curso prático e mudança de categoria da CNH
          (para C, D ou E) gratuitamente para quem quer se qualificar como motorista profissional.
        </p>
        <a href="https://www.sestsenat.org.br/cursos/mais-motoristas" target="_blank" rel="noopener" class="cursos-pagina__destaque-link">
          Ver como se inscrever →
        </a>
      </div>

      <h2 class="cursos-pagina__secao-titulo">📚 Cursos EAD gratuitos do SEST SENAT</h2>
      <p class="cursos-pagina__secao-sub">
        Feitos pela internet, no celular, computador ou tablet, sem precisar frequentar aula, no
        seu próprio ritmo. Todos com certificado do SEST SENAT.
      </p>

      <div class="cursos-lista">
        ${CURSOS_EAD.map(
          (curso) => `
          <div class="curso-card">
            <p class="curso-card__titulo">${curso.titulo}</p>
            <p class="curso-card__descricao">${curso.descricao}</p>
          </div>
        `
        ).join('')}
      </div>

      <a href="https://ead.sestsenat.org.br" target="_blank" rel="noopener" class="cursos-pagina__botao-todos">
        Ver todos os cursos na plataforma EaD SEST SENAT
      </a>
    </section>
  `;
  renderCarrosselBanners('carrossel-educacao', 'educacao');
}
