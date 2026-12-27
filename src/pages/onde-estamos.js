import { definirSeo } from '../components/seo.js';
import { REVISADO_EM, CONTATO } from '../data/institucional.js';

export function renderOndeEstamos(container) {
  definirSeo({
    titulo: 'Onde estamos · TR Alienígena e Loja do Alienígena · BR-222, KM 222, Sobral-CE',
    descricao: 'Estamos na BR-222, KM 222, em frente ao Posto Trevo, em Sobral-CE. WhatsApp da TRA (88) 98136-3953 e da Loja do Alienígena (88) 98862-1481. Atendemos motoristas do Ceará e de todo o Brasil.',
    dados: {
      '@context': 'https://schema.org', '@type': 'Store', name: 'Loja do Alienígena · TR Alienígena', url: CONTATO.loja,
      image: CONTATO.site + '/images/et-tra-marca.png', telephone: '+55-88-98862-1481',
      address: { '@type': 'PostalAddress', streetAddress: 'BR-222, KM 222, em frente ao Posto Trevo', addressLocality: 'Sobral', addressRegion: 'CE', addressCountry: 'BR' },
      hasMap: CONTATO.mapa,
    },
  });
  container.innerHTML = `
    <section class="institucional-pagina">
      <h1>Onde Estamos</h1>
      <p>📍 <strong>${CONTATO.endereco}</strong></p>
      <p>
        É ali, no KM 222 da BR-222, que fica a <strong>Loja do Alienígena</strong> e a base da TRA:
        um ponto de apoio pro motorista, com estacionamento do posto em frente.
        Pela internet, o site e as nossas redes atendem caminhoneiros do Ceará e de todo o Brasil.
      </p>
      <p><a style="display:inline-block;padding:11px 16px;border-radius:12px;background:#1f7a3a;color:#fff;font-weight:700;text-decoration:none" href="${CONTATO.mapa}" target="_blank" rel="noopener">🗺️ Abrir no Google Maps</a></p>
      <h2>Fale com a gente</h2>
      <ul class="institucional-pagina__lista">
        <li>💬 WhatsApp da TRA: <a href="https://wa.me/${CONTATO.whatsTra}" target="_blank" rel="noopener">(88) 98136-3953</a></li>
        <li>🛍️ WhatsApp da Loja do Alienígena: <a href="https://wa.me/${CONTATO.whatsLoja}" target="_blank" rel="noopener">(88) 98862-1481</a></li>
        <li>📸 Instagram: <a href="${CONTATO.instagram}" target="_blank" rel="noopener">@tr.alienigena</a></li>
        <li>🛒 Loja virtual: <a href="${CONTATO.loja}" target="_blank" rel="noopener">lojadoalienigena.com.br</a></li>
      </ul>
      <p>🕑 A loja física fecha aos domingos.</p>
      <p style="color:#666;font-size:.9em">Informações revisadas em ${REVISADO_EM}.</p>
    </section>
  `;
}
