// 🏢 Textos do Quem somos / O que fazemos / Onde estamos — REVISAR A CADA TRIMESTRE (o painel TRA Empresas avisa no 🔔).
// Última revisão: dezembro de 2026. Tudo aqui é informação real do negócio; número que muda (seguidores, empresas) é aproximado.
export const REVISADO_EM = 'dezembro de 2026';
export const INPI = {
  processo: '945013370',
  // ⚠️ enquanto o INPI não conceder, o certo é "pedido de registro". Quando sair a concessão, troque status pra 'registrada'.
  status: 'pedido',
};
export const CONTATO = {
  endereco: 'BR-222, KM 222, em frente ao Posto Trevo, Sobral - CE',
  whatsTra: '5588981363953',
  whatsLoja: '5588988621481',
  instagram: 'https://www.instagram.com/tr.alienigena',
  site: 'https://www.tralienigena.com.br',
  loja: 'https://www.lojadoalienigena.com.br',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Loja+do+Alien%C3%ADgena+BR-222+KM+222+Sobral+CE',
};
export function textoInpi() {
  return INPI.status === 'registrada'
    ? `TR Alienígena é marca registrada no INPI (Instituto Nacional da Propriedade Industrial), processo nº ${INPI.processo}.`
    : `A marca TR Alienígena tem pedido de registro no INPI (Instituto Nacional da Propriedade Industrial), processo nº ${INPI.processo}.`;
}
