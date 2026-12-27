// 🔎 Título, descrição e dados estruturados (schema.org) da página, pra aparecer certo no Google.
export function definirSeo({ titulo, descricao, dados }) {
  if (titulo) document.title = titulo;
  let m = document.querySelector('meta[name="description"]');
  if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
  if (descricao) m.content = descricao;
  document.querySelectorAll('script[data-seo-pagina]').forEach((s) => s.remove());
  if (dados) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-seo-pagina', '1');
    s.textContent = JSON.stringify(dados);
    document.head.appendChild(s);
  }
}
