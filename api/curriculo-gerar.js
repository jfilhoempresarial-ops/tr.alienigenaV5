// 📄 Currículo de motorista: a IA organiza e corrige o que o motorista mandou (formulário e/ou foto/PDF do currículo antigo).
// Chave: ANTHROPIC_API_KEY (Vercel > Settings > Environment Variables). Nada é guardado no servidor.
import { lerCorpo, responder } from './_curriculo-util.js';

const MODELO = process.env.CURRICULO_MODELO || 'claude-haiku-5-5';

const INSTRUCOES = `Você monta currículos no Brasil, principalmente de MOTORISTAS (caminhoneiro, carreteiro, truck), AJUDANTES (de motorista, de carga e descarga), OPERADORES DE MÁQUINA (retroescavadeira, pá carregadeira, empilhadeira…), mas também de qualquer outra função (ex.: auxiliar de logística).
Recebe os dados que a pessoa preencheu (o campo "area" diz pra qual trabalho é) e, às vezes, a imagem ou o PDF de um currículo antigo dela.
REGRAS:
- Use SOMENTE as informações recebidas. NUNCA invente empresa, cargo, data, curso, habilitação, telefone ou experiência.
- Corrija ortografia e gramática e escreva de um jeito profissional, simples e direto, em português do Brasil.
- Nomes de empresas e cidades com a primeira letra maiúscula. Telefone no formato (88) 9 9999-9999.
- Atividades da experiência: frases curtas, começando com verbo (ex.: "Transporte de cargas secas entre CE e SP").
- O "objetivo" é uma frase curta a partir do cargo que a pessoa quer (se não disser, use a função dela nas experiências).
- "titulo" é a função principal em poucas palavras (ex.: "Motorista Carreteiro · CNH E", "Operador de Retroescavadeira", "Ajudante de Motorista", "Auxiliar de Logística").
- O tempo de experiência informado pode entrar no título ou no objetivo (ex.: "com 8 anos de experiência").
- "veiculos" = veículos que dirige (só motorista). "maquinas" = máquinas que opera. "habilidades" = o que sabe fazer (ajudante: o que já fez, ex.: carga e descarga; outra função: as habilidades). Tipo de obra do operador vai em "extras".
- "estadoCivil", "endereco" (rua, número e bairro) e "telRecado" (telefone pra recado, com o nome de quem atende se tiver) como a pessoa informou.
- "escolaridade" como a pessoa informou, escrito direito (ex.: "Ensino médio completo").
- "resumo" e "competencias" ficam vazios aqui.
- Se faltar alguma informação, deixe o campo vazio ("" ou []).
Responda APENAS com um JSON válido, sem texto antes ou depois, neste formato:
{"nome":"","titulo":"","estadoCivil":"","endereco":"","cidade":"","telefone":"","telRecado":"","email":"","idade":"","escolaridade":"","resumo":"","objetivo":"","cnh":"","cursos":[""],"veiculos":[""],"maquinas":[""],"habilidades":[""],"experiencias":[{"empresa":"","cargo":"","periodo":"","atividades":[""]}],"competencias":[""],"rotas":"","disponibilidade":"","extras":[""]}`;

const TURBO = `Você recebe um currículo em JSON e devolve ele TURBINADO: mais completo e profissional, NO MESMO FORMATO JSON.
O que fazer:
- "resumo": 3 a 4 linhas de resumo profissional, em terceira pessoa implícita (sem "eu"), usando a função, o tempo de experiência, a CNH, os veículos/máquinas e as empresas que já estão no currículo.
- "objetivo": deixe mais claro e profissional.
- Em cada experiência: mantenha empresa, cargo e período EXATAMENTE como estão; reescreva as atividades em 3 a 5 itens, começando com verbo, descrevendo as tarefas normais daquele cargo (ex.: motorista: inspeção do veículo antes da viagem, cumprimento de prazos de entrega, cuidado com a carga e documentação; operador: operação e manutenção básica da máquina, serviços de terraplanagem; ajudante: carga e descarga, conferência e organização da mercadoria).
- "competencias": 6 a 8 qualidades e saberes compatíveis com a função e com o que está no currículo (ex.: pontualidade, direção defensiva e econômica, zelo pelo veículo, trabalho em equipe, conhecimento de rotas).
- Corrija tudo que estiver mal escrito.
NUNCA invente: empresa, data, período, cargo, curso, certificado, categoria de CNH, veículo ou máquina que não estejam no currículo. Mantenha nome, contatos, idade, cidade e foto iguais.
Responda APENAS com o JSON válido, sem texto antes ou depois.`;

// 📥 25/12 (Júlio): LER o currículo (foto ou PDF) e devolver os dados no formato do FORMULÁRIO do site, pra pessoa editar campo a campo
// + onde está a FOTO da pessoa na página (em % da largura/altura), pro site recortar e usar.
const LER = `Você lê o currículo (imagem ou PDF) de uma pessoa no Brasil e copia as informações para um formulário. NÃO invente nada: o que não estiver no currículo fica vazio.
Escolha "area": "motorista" (dirige caminhão/carro/ônibus como trabalho principal), "operador" (opera máquina pesada), "ajudante" (ajudante de motorista, carga e descarga) ou "outra".
Nas listas de opções (cnh, veiculos, maquinas, tarefas, viajar) use SOMENTE textos EXATOS das opções que vierem no pedido.
Experiências: até 6, da mais recente pra mais antiga; "atividades" num texto só, uma por linha.
Estado civil: uma das opções exatas: Solteiro(a), Casado(a), União estável, Divorciado(a), Viúvo(a).
FOTO: se o currículo tem uma foto do ROSTO da pessoa, devolva "foto" com a caixa em PORCENTAGEM da página 1 (x e y do canto de cima à esquerda, w e h = largura e altura), ex.: {"x":70,"y":4,"w":22,"h":18}. Sem foto: "foto": null.
Responda APENAS com JSON válido neste formato:
{"area":"","nome":"","estadoCivil":"","endereco":"","cidade":"","telefone":"","telRecado":"","email":"","idade":"","escolaridade":"","cnh":[],"tempo":"","veiculos":[],"maquinas":[],"tarefas":[],"cursos":"","rotas":"","obras":"","habilidades":"","viajar":[],"cargo":"","extras":"","experiencias":[{"empresa":"","cargo":"","periodo":"","atividades":""}],"foto":null}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return responder(res, 405, { erro: 'Use POST.' });
  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) return responder(res, 503, { erro: 'O currículo ainda não está liberado. Tente mais tarde.' });
  let b;
  try { b = await lerCorpo(req); } catch (e) { return responder(res, 400, { erro: e.message }); }
  const dados = b.dados || {};
  const conserto = b.modo === 'consertar';
  if (b.modo === 'ler') {
    const a = b.arquivo; if (!a || !a.base64 || String(a.base64).length > 7e6) return responder(res, 400, { erro: 'Manda a foto ou o PDF do currículo.' });
    const doc = a.tipo === 'application/pdf' ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: a.base64 } } : { type: 'image', source: { type: 'base64', media_type: /^image\/(png|webp)$/.test(a.tipo) ? a.tipo : 'image/jpeg', data: a.base64 } };
    const op = b.opcoes && typeof b.opcoes === 'object' ? JSON.stringify(b.opcoes).slice(0, 3000) : '';
    return chamarIA(res, chave, LER, [doc, { type: 'text', text: 'OPÇÕES DAS LISTAS: ' + op + '\nCopie este currículo pro formulário e devolva o JSON.' }], 'ler');
  }
  if (b.modo === 'melhorar') {
    if (!b.cv || typeof b.cv !== 'object') return responder(res, 400, { erro: 'Monte o currículo primeiro.' });
    return chamarIA(res, chave, TURBO, [{ type: 'text', text: JSON.stringify(b.cv).slice(0, 12000) }]);
  }
  const pedido = String(b.pedido || '').slice(0, 3000);
  const pessoais = b.pessoais && typeof b.pessoais === 'object' ? JSON.stringify(b.pessoais).slice(0, 2000) : '';
  const texto = JSON.stringify(dados).slice(0, 8000);
  const conteudo = conserto ? [] : [{ type: 'text', text: 'DADOS PREENCHIDOS PELO MOTORISTA:\n' + texto }];
  const arq = b.arquivo; // { tipo: 'image/jpeg' | 'application/pdf', base64 }
  if (arq && arq.base64 && String(arq.base64).length < 7e6) {
    if (/^image\/(jpeg|png|webp)$/.test(arq.tipo)) conteudo.unshift({ type: 'image', source: { type: 'base64', media_type: arq.tipo, data: arq.base64 } });
    else if (arq.tipo === 'application/pdf') conteudo.unshift({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: arq.base64 } });
    conteudo.push({ type: 'text', text: conserto
      ? 'Acima está o currículo atual da pessoa. CONSERTE este currículo: mantenha TODAS as informações dele, fazendo SÓ as mudanças pedidas abaixo. Informação nova que ele escreveu no pedido pode entrar (ele mesmo deu). Se ele pedir pra tirar algo, tire. Se uma parte do pedido não der pra entender, deixe aquela parte como estava. Pedidos sobre a foto você ignora (a foto é tratada à parte).\n\nO QUE ELE PEDIU PRA MUDAR:\n' + (pedido || '(nada escrito: só trocar a foto; mantenha tudo como está, só corrigindo a ortografia)') + (pessoais ? '\n\nDADOS PESSOAIS ATUALIZADOS (valem mais que os do currículo antigo): ' + pessoais : '')
      : 'Acima está o currículo antigo dele. Junte as informações do currículo antigo com as do formulário (o formulário vale mais se houver conflito).' });
  }
  if (conserto && !(arq && arq.base64)) return responder(res, 400, { erro: 'Manda a foto ou o PDF do teu currículo.' });
  if (!Object.values(dados).some((v) => String(v || '').trim()) && !arq) return responder(res, 400, { erro: 'Preencha seus dados ou mande o currículo antigo.' });
  return chamarIA(res, chave, INSTRUCOES, conteudo);
}

async function chamarIA(res, chave, sistema, conteudo, chaveResp) {
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': chave, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODELO, max_tokens: 3000, system: sistema, messages: [{ role: 'user', content: conteudo }] }),
    });
    const j = await r.json();
    if (!r.ok) return responder(res, 502, { erro: 'Não consegui montar agora. Tente de novo em 1 minuto.', detalhe: (j.error && j.error.message) || '' });
    const txt = ((j.content || []).find((c) => c.type === 'text') || {}).text || '';
    const ini = txt.indexOf('{'), fim = txt.lastIndexOf('}');
    const cv = JSON.parse(txt.slice(ini, fim + 1));
    return responder(res, 200, chaveResp === 'ler' ? { ler: cv } : { cv });
  } catch (e) {
    return responder(res, 502, { erro: 'Não consegui montar agora. Tente de novo em 1 minuto.' });
  }
}
