// 🛒 Catálogo dos produtos digitais (preço e conteúdo) · pra criar um produto novo: põe aqui + a página no site
export const PRODUTOS = {
  'simulado-transito': {
    id: 'simulado-transito', preco: 4.99, nome: 'Simulado de Trânsito do Caminhoneiro',
    descricao: 'Simulado de transito do caminhoneiro - TRA',
    conteudo: async () => (await import('./_simulado-transito.js')).SIMULADO,
  },
};
