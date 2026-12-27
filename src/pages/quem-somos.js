import { definirSeo } from '../components/seo.js';
import { REVISADO_EM, CONTATO, textoInpi } from '../data/institucional.js';

export function renderQuemSomos(container) {
  definirSeo({
    titulo: 'Quem somos · TR Alienígena (TRA) · Caminhoneiros do Brasil · Sobral-CE',
    descricao: 'A TR Alienígena (TRA) é a marca do caminhoneiro, nascida no KM 222 da BR-222, em Sobral-CE: site com serviços, vagas e fretes grátis, rádio A Voz do Motorista e a Loja do Alienígena.',
    dados: {
      '@context': 'https://schema.org', '@type': 'Organization', name: 'TR Alienígena', alternateName: ['TRA', 'TRA da Estrada'],
      url: CONTATO.site, logo: CONTATO.site + '/images/et-tra-marca.png', sameAs: [CONTATO.instagram, CONTATO.loja],
      address: { '@type': 'PostalAddress', streetAddress: 'BR-222, KM 222, em frente ao Posto Trevo', addressLocality: 'Sobral', addressRegion: 'CE', addressCountry: 'BR' },
      contactPoint: { '@type': 'ContactPoint', telephone: '+55-88-98136-3953', contactType: 'customer service', availableLanguage: 'Portuguese' },
    },
  });
  container.innerHTML = `
    <section class="institucional-pagina">
      <h1>Quem Somos</h1>
      <p>
        A <strong>TR Alienígena (TRA)</strong> é a marca do caminhoneiro. O nome junta
        <strong>T</strong>ransporte <strong>R</strong>odoviário com o <strong>A</strong> do nosso alienígena:
        quem vive na estrada leva uma vida diferente da maioria, e se reconhece nele.
        Viu TRA no vidro, ali tem motorista.
      </p>
      <p>
        Nascemos no <strong>KM 222 da BR-222, em Sobral, no Ceará</strong>, ao lado de quem roda todo dia.
        Nosso fundador, Júlio Filho, é administrador, com pós-graduação em Gestão de Suprimentos,
        e trabalha com transporte e logística na prática. Daqui saem o site da TRA, o programa de rádio
        <strong>A Voz do Motorista</strong>, a <strong>Loja do Alienígena</strong> e os eventos da nossa comunidade.
      </p>
      <p>
        Nosso compromisso é simples: facilitar a vida do motorista. Ajudar a achar um serviço de confiança,
        uma vaga que pague melhor, um frete, uma informação que faz diferença na estrada,
        e valorizar a profissão de quem move o Brasil.
      </p>
      <h2>Números da comunidade</h2>
      <ul class="institucional-pagina__lista">
        <li>👥 Mais de 200 mil seguidores no Instagram da TR Alienígena (@tr.alienigena)</li>
        <li>🔧 Mais de 160 empresas de serviço pro caminhoneiro cadastradas no site, e o número cresce toda semana</li>
        <li>📻 Programa de rádio A Voz do Motorista, todo sábado à tarde</li>
      </ul>
      <h2>Nossa marca</h2>
      <p>${textoInpi()}</p>
      <p style="color:#666;font-size:.9em">Informações revisadas em ${REVISADO_EM}.</p>
    </section>
  `;
}
