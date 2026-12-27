import { definirSeo } from '../components/seo.js';
import { REVISADO_EM, textoInpi } from '../data/institucional.js';

const SERVICOS = [
  ['🔧', 'Prestadores de serviço', 'mecânica, elétrica, borracharia, guincho, molas, autopeças, postos e mais, no Ceará e na estrada', '/mapa'],
  ['💼', 'Vagas de emprego', 'motorista, ajudante e operador de máquina, atualizadas todo dia', '/vagas'],
  ['📦', 'Fretes', 'cargas por veículo, carroceria e cidade de saída, com contato direto', '/fretes'],
  ['📄', 'Currículo de motorista', 'monte o seu currículo profissional e mande pro nosso banco de currículos', '/curriculo'],
  ['🧮', 'Calculadora de frete', 'confira de graça o piso mínimo da ANTT', '/calculadora-frete'],
  ['📝', 'Prova Simulado Detran', 'questões comentadas no estilo da prova do Detran, pra quem vai tirar ou mudar a CNH', '/simulado'],
  ['🚧', 'Simulados de placas, caminhões e problemas', 'treinos com nota e PDF pra aprender de verdade', '/simulado-placas'],
  ['🧠', 'Treino Psicotécnico', 'joguinho grátis de atenção, reflexo e memória com caminhão, com ranking da semana', '/psicotecnico'],
  ['🚛', 'AET (Detran-CE)', 'peça a sua Autorização Especial de Trânsito sem fila', '/aet'],
  ['💳', 'Clube TRA', 'descontos e benefícios pro caminhoneiro e a família em empresas parceiras', '/clube'],
  ['📢', 'Reclame Aqui Motorista', 'avaliações dos locais de carga e descarga feitas pelos próprios motoristas', '/reclame-aqui-motorista'],
  ['📰', 'Notícias e eventos', 'o que muda na estrada e os encontros da categoria', '/noticias'],
  ['🎓', 'Cursos', 'capacitação gratuita pro profissional do transporte', '/cursos'],
];

export function renderOQueFazemos(container) {
  definirSeo({
    titulo: 'O que fazemos · TR Alienígena (TRA) · serviços, vagas e fretes pro caminhoneiro',
    descricao: 'Na TRA o caminhoneiro acha de graça prestadores de serviço, vagas, fretes, calculadora de frete, currículo, AET, Clube TRA e avaliações de carga e descarga. Rádio A Voz do Motorista e Loja do Alienígena em Sobral-CE.',
  });
  container.innerHTML = `
    <section class="institucional-pagina">
      <h1>O que Fazemos</h1>
      <p>
        Reunimos num só lugar o que o caminhoneiro precisa no dia a dia. O site é
        <strong>gratuito pro motorista</strong>: ele não paga nada pra achar serviço, vaga ou frete.
      </p>
      <h2>No site da TRA</h2>
      <ul class="institucional-pagina__lista">
        ${SERVICOS.map(([ic, nome, desc, link]) => `<li>${ic} <a href="${link}"><strong>${nome}</strong></a>: ${desc}</li>`).join('')}
      </ul>
      <h2>Além do site</h2>
      <ul class="institucional-pagina__lista">
        <li>📻 <strong>A Voz do Motorista</strong>: nosso programa de rádio aos sábados, com fretes, vagas, informação da estrada e música</li>
        <li>🎥 <strong>BR-222 ao vivo</strong>: a câmera da loja mostra a rodovia em frente ao Posto Trevo, no YouTube da TR Alienígena</li>
        <li>🛍️ <strong>Loja do Alienígena</strong>: blusas de marca própria, blusas de agrupamento personalizadas, adesivos TRA, acessórios pro caminhão e brinquedos pro Caminhoneiro Mirim, na loja física e em <a href="https://www.lojadoalienigena.com.br" target="_blank" rel="noopener">lojadoalienigena.com.br</a></li>
        <li>🧾 <strong>No balcão da loja</strong>: AET, nota fiscal avulsa, impressão e xerox</li>
        <li>🎉 <strong>Eventos</strong>: confraternização dos motoristas, aniversariantes do mês e ações com parceiros</li>
        <li>🤝 <strong>Pra empresas do setor</strong>: cadastro grátis no site, divulgação de vagas e parcerias no Clube TRA e no rádio</li>
      </ul>
      <p>${textoInpi()}</p>
      <p style="color:#666;font-size:.9em">Informações revisadas em ${REVISADO_EM}.</p>
    </section>
  `;
}
