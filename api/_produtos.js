// 🛒 Catálogo dos produtos digitais (preço e conteúdo) · pra criar um produto novo: põe aqui + a página no site
export const PRODUTOS = {
  'simulado-transito': {
    id: 'simulado-transito', preco: 4.99, nome: 'Simulado de Trânsito do Caminhoneiro',
    descricao: 'Simulado de transito do caminhoneiro - TRA',
    conteudo: async () => (await import('./_simulado-transito.js')).SIMULADO,
  },
  'aet': {
    id: 'aet', preco: 49.9, nome: 'AET Detran-CE (serviço TRA)',
    descricao: 'AET Detran-CE - servico TRA',
    conteudo: async () => ({ ok: true }),
  },
  'simulado-placas': { id: 'simulado-placas', preco: 4.99, nome: 'Simulado de Placas de Trânsito', descricao: 'Simulado de placas - TRA', conteudo: async () => (await import('./_simulado-placas.js')).SIMULADO },
  'simulado-caminhoes': { id: 'simulado-caminhoes', preco: 4.99, nome: 'Simulado de Marcas e Modelos de Caminhão', descricao: 'Simulado de caminhoes - TRA', conteudo: async () => (await import('./_simulado-caminhoes.js')).SIMULADO },
  'simulado-problemas': { id: 'simulado-problemas', preco: 4.99, nome: 'Simulado de Problemas do Caminhão', descricao: 'Simulado de problemas do caminhao - TRA', conteudo: async () => (await import('./_simulado-problemas.js')).SIMULADO },
  'psico-30dias': { id: 'psico-30dias', preco: 2.99, nome: 'Treino Psicotécnico · 30 dias', descricao: 'Treino psicotecnico 30 dias - TRA', conteudo: async () => ({ ok: true }) },
  'clube-mensal': { id: 'clube-mensal', preco: 14.9, nome: 'Clube TRA · mensal', descricao: 'Clube TRA - mensal', conteudo: async () => ({ ok: true }) },
  'clube-trimestral': { id: 'clube-trimestral', preco: 39.9, nome: 'Clube TRA · trimestral', descricao: 'Clube TRA - trimestral', conteudo: async () => ({ ok: true }) },
};
