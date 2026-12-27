import { cadastrarNewsletter, avisarNovaInscricao } from '../services/newsletter.service.js';

const NUMERO_WHATSAPP = '5588988621481';
const MENSAGEM_WHATSAPP = encodeURIComponent('Olá, eu vim do site da TRA, você pode me ajudar?');
const LINK_WHATSAPP = `https://wa.me/${NUMERO_WHATSAPP}?text=${MENSAGEM_WHATSAPP}`;

const LINKS_NAVEGACAO = [
  { href: '/', label: 'Home' },
  { href: '/noticias', label: 'Notícias' },
  { href: '/vagas', label: 'Vagas' },
  { href: '/fretes', label: 'Fretes' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/caminhoes', label: 'Caminhões' },
];

const LINKS_INSTITUCIONAL = [
  { href: '/quem-somos', label: 'Quem Somos' },
  { href: '/o-que-fazemos', label: 'O que Fazemos' },
  { href: '/onde-estamos', label: 'Onde Estamos' },
  { href: '/cursos', label: 'Cursos' },
  { href: '/empresas-parceiras', label: 'Empresas Parceiras' },
  { href: '/contato', label: 'Contato' },
];

export function renderFooter() {
  const el = document.getElementById('footer');
  if (!el) return;

  el.innerHTML = `
    <footer class="footer">
      <div class="footer__grid">
        <div class="footer__coluna footer__coluna--logo">
          <img src="/images/logo-tra.png" alt="TRA Soluções pro Motorista" class="footer__logo" />
          <p class="footer__texto">
            Feito por caminhoneiro pra caminhoneiro.
          </p>
          <a
            href="${LINK_WHATSAPP}"
            target="_blank"
            rel="noopener"
            class="footer__whatsapp"
          >
            💬 (88) 98862-1481
          </a>
        </div>

        <div class="footer__colunas-duplas">
          <div class="footer__coluna">
            <h3 class="footer__titulo">Navegação</h3>
            ${LINKS_NAVEGACAO.map((link) => `<a href="${link.href}" class="footer__link">${link.label}</a>`).join('')}
          </div>

          <div class="footer__coluna">
            <h3 class="footer__titulo">Institucional</h3>
            ${LINKS_INSTITUCIONAL.map((link) => `<a href="${link.href}" class="footer__link">${link.label}</a>`).join('')}
          </div>
        </div>

        <div class="footer__coluna footer__coluna--newsletter">
          <h3 class="footer__titulo">Newsletter</h3>
          <p class="footer__texto">
            Cadastre seu e-mail e fique por dentro das novidades da estrada!
          </p>
          <form id="newsletter-form" class="footer__newsletter-form">
            <input
              type="text"
              id="newsletter-nome"
              class="footer__newsletter-input"
              placeholder="Digite seu nome"
              required
            />
            <input
              type="email"
              id="newsletter-email"
              class="footer__newsletter-input"
              placeholder="Digite seu e-mail"
              required
            />
            <button type="submit" class="footer__newsletter-botao">Inscrever-se</button>
          </form>
          <p id="newsletter-mensagem" class="footer__newsletter-mensagem"></p>
        </div>
      </div>

      <div class="footer__base">
        <p>© ${new Date().getFullYear()} TRA Soluções pro Motorista. Todos os direitos reservados.</p>
        <a href="/admin" class="footer__admin-link" title="Área do admin">🔒</a>
      </div>
    </footer>
  `;

  configurarNewsletter(el);
}

function configurarNewsletter(el) {
  const form = el.querySelector('#newsletter-form');
  const mensagem = el.querySelector('#newsletter-mensagem');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = el.querySelector('#newsletter-nome').value;
    const email = el.querySelector('#newsletter-email').value;

    const botao = form.querySelector('.footer__newsletter-botao');
    botao.disabled = true;
    botao.textContent = 'Enviando...';

    try {
      await cadastrarNewsletter(nome, email);
      // Aviso por e-mail pro Júlio. Roda "por fora": se falhar, a inscrição
      // continua valendo e a pessoa vê a mensagem de sucesso normalmente.
      avisarNovaInscricao(nome, email).catch((erro) => console.error(erro));
      form.reset();
      mensagem.textContent = '✅ Inscrição feita com sucesso!';
      mensagem.className = 'footer__newsletter-mensagem footer__newsletter-mensagem--sucesso';
    } catch (erro) {
      mensagem.textContent = 'Não foi possível cadastrar agora. Tente novamente.';
      mensagem.className = 'footer__newsletter-mensagem footer__newsletter-mensagem--erro';
      console.error(erro);
    } finally {
      botao.disabled = false;
      botao.textContent = 'Inscrever-se';
    }
  });
}

// 👽 27/12 (Júlio): o botão flutuante virou o ASSISTENTE TRA (sem IA, sem custo): botões prontos que levam pro lugar certo do site
// e uma busca por palavra-chave. O WhatsApp da TRA continua lá dentro, num botão. O que o motorista toca/digita vai pro Google Analytics (evento "assistente").
const ASS_MENU = [
  ['prestador', '🔧 Prestador'], ['/vagas', '💼 Vaga'], ['/fretes', '📦 Frete'], ['/aet', '🚛 AET'], ['/clube', '💳 Clube TRA'],
  ['/curriculo', '📄 Currículo'], ['/simulado', '📝 Simulado Detran'], ['/psicotecnico', '🧠 Psicotécnico'], ['/calculadora-frete', '🧮 Calculadora de frete'], ['/reclame-aqui-motorista', '📢 Reclame Aqui Motorista'],
];
const ASS_SERV = [['mecanico', 'Mecânico'], ['borracharia', 'Borracharia'], ['eletrica', 'Elétrica'], ['guincho', 'Guincho'], ['posto', 'Posto'], ['lavajato', 'Lava-jato'], ['autopecas', 'Autopeças'], ['vidros', 'Vidros'], ['tacografo', 'Tacógrafo'], ['restaurante', 'Restaurante']];
// palavra digitada → página
const ASS_CHAVES = [
  [/vaga|emprego|trabalh|contrat/, '/vagas'], [/frete|carga\b|carreg/, '/fretes'], [/\baet\b|autoriza/, '/aet'], [/clube|desconto|carteirinha/, '/clube'],
  [/curr[ií]culo|cv\b/, '/curriculo'], [/psico|reflexo|jogo/, '/psicotecnico'], [/placa/, '/simulado-placas'], [/marca|modelo|scania|volvo|mercedes/, '/simulado-caminhoes'], [/problema|defeito|fumaca|pane/, '/simulado-problemas'], [/simulado|prova|cnh|habilita|detran/, '/simulado'], [/calcul|piso|antt/, '/calculadora-frete'],
  [/reclam|descarg|espera|banheiro/, '/reclame-aqui-motorista'], [/mapa/, '/mapa'], [/not[ií]cia/, '/noticias'], [/evento|festa/, '/eventos'],
];
function assEvento(acao) { try { if (window.gtag) window.gtag('event', 'assistente', { acao: String(acao).slice(0, 80) }); } catch (e) {} }
function assIr(href) { assFechar(); if (/^https?:/.test(href)) { window.open(href, '_blank'); return; } window.history.pushState({}, '', href); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0, 0); }
function assFechar() { const p = document.getElementById('ass-pop'); if (p) p.remove(); }
function assTela(conteudo) {
  let p = document.getElementById('ass-pop');
  if (!p) { p = document.createElement('div'); p.id = 'ass-pop'; document.body.appendChild(p); }
  p.style.cssText = 'position:fixed;right:12px;bottom:88px;width:min(360px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.25);z-index:200;font-size:15px';
  p.innerHTML = `<div style="display:flex;align-items:center;gap:8px;background:#14381f;color:#fff;padding:10px 12px;border-radius:16px 16px 0 0"><img src="/images/et-botao.png" alt="" style="width:30px;height:30px;border-radius:50%;background:#fff"><b style="flex:1">Assistente TRA</b><button id="ass-x" style="background:none;border:0;color:#fff;font-size:20px;cursor:pointer" aria-label="Fechar">✕</button></div><div style="padding:12px">${conteudo}</div>`;
  p.querySelector('#ass-x').onclick = assFechar;
  return p;
}
const ASS_BTN = 'display:inline-block;margin:4px 4px 0 0;padding:8px 11px;border-radius:999px;border:1.5px solid #1f7a3a;background:#eef7ef;color:#14381f;font-weight:700;font-size:13.5px;cursor:pointer';
function assInicio(msg) {
  const p = assTela(`<p style="margin:0 0 6px">${msg || 'Fala, motorista! O que você procura hoje?'}</p>
    <div>${ASS_MENU.map((m) => `<button style="${ASS_BTN}" data-ass="${m[0]}">${m[1]}</button>`).join('')}</div>
    <form id="ass-f" style="display:flex;gap:6px;margin-top:12px"><input id="ass-q" placeholder="ou escreva aqui (ex.: borracharia sobral)" style="flex:1;padding:9px;border:1px solid #ccc;border-radius:10px;font:inherit"><button style="border:0;background:#1f7a3a;color:#fff;border-radius:10px;padding:0 14px;font-weight:800;font-size:15px">Ir</button></form>
    <a href="${LINK_WHATSAPP}" target="_blank" rel="noopener" style="display:block;margin-top:12px;text-align:center;color:#1f7a3a;font-weight:700;text-decoration:none">💬 Falar com a TRA no WhatsApp</a>`);
  p.querySelectorAll('[data-ass]').forEach((b) => { b.onclick = () => { const v = b.dataset.ass; assEvento('botao ' + v); if (v === 'prestador') assServicos(); else assIr(v); }; });
  p.querySelector('#ass-f').onsubmit = (e) => { e.preventDefault(); assBuscar(p.querySelector('#ass-q').value); };
  const q = p.querySelector('#ass-q'); if (q && window.innerWidth > 700) q.focus();
}
function assServicos() {
  const p = assTela(`<p style="margin:0 0 6px">Qual serviço você precisa?</p><div>${ASS_SERV.map((m) => `<button style="${ASS_BTN}" data-serv="${m[0]}">${m[1]}</button>`).join('')}</div>
    <button style="${ASS_BTN};background:#fff" data-serv="mapa">🗺️ Ver no mapa</button> <button style="${ASS_BTN};background:#fff" id="ass-volta">⬅ Voltar</button>`);
  p.querySelectorAll('[data-serv]').forEach((b) => { b.onclick = () => { assEvento('servico ' + b.dataset.serv); assIr(b.dataset.serv === 'mapa' ? '/mapa' : '/' + b.dataset.serv); }; });
  p.querySelector('#ass-volta').onclick = () => assInicio();
}
function assBuscar(texto) {
  const t = String(texto || '').trim(); if (!t) return; assEvento('digitou ' + t);
  const n = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pag = ASS_CHAVES.find((k) => k[0].test(n)); if (pag) { assIr(pag[1]); return; }
  const serv = ASS_SERV.find((s) => n.includes(s[0].slice(0, 5)) || n.includes(s[1].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, 5)));
  assIr('/busca?q=' + encodeURIComponent(serv ? t : t)); // a busca do site procura prestador, vaga e notícia pelo texto
}
export function renderWhatsappFloat() {
  const el = document.getElementById('whatsapp-float');
  if (!el) return;
  el.innerHTML = `<button type="button" class="whatsapp-float" id="ass-btn" aria-label="Assistente TRA" data-com-emoji style="border:0;cursor:pointer;padding:0;overflow:hidden;background:#25d366"><img src="/images/et-botao.png" alt="Assistente TRA" style="width:46px;height:46px;border-radius:50%;background:#fff"></button>`;
  el.querySelector('#ass-btn').onclick = () => { if (document.getElementById('ass-pop')) { assFechar(); return; } assEvento('abriu'); assInicio(); };
  window.addEventListener('popstate', assFechar);
}
