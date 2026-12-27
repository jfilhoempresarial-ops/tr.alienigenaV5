// 🚧 Desenho simples das placas de trânsito (SVG) pro Simulado de Placas · spec: { t: tipo, x: texto, c: símbolo, barra: true }
// tipos: pare · de (dê a preferência) · reg (regulamentação, círculo) · adv (advertência, losango amarelo) · obra (losango laranja)
//        ind (indicação, verde) · serv (serviço, azul) · edu (educativa, branca) · br (escudo da rodovia) · faixa (pista com a faixa)
const E = (t, x, y, tam) => `<text x="${x}" y="${y}" font-size="${tam}" text-anchor="middle" dominant-baseline="central">${t}</text>`;
const T = (t, x, y, tam, cor = '#111', peso = 800) => `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-weight="${peso}" font-size="${tam}" fill="${cor}" text-anchor="middle" dominant-baseline="central">${t}</text>`;
function simbolo(c, cor = '#111') {
  switch (c) {
    case 'curvaD': return `<path d="M42 78 V52 Q42 34 60 34 H64" fill="none" stroke="${cor}" stroke-width="8"/><path d="M60 22 L76 34 L60 46 Z" fill="${cor}"/>`;
    case 'curvaE': return `<path d="M58 78 V52 Q58 34 40 34 H36" fill="none" stroke="${cor}" stroke-width="8"/><path d="M40 22 L24 34 L40 46 Z" fill="${cor}"/>`;
    case 'lombada': return `<path d="M20 66 H34 Q50 40 66 66 H80" fill="none" stroke="${cor}" stroke-width="7"/>`;
    case 'declive': return `<path d="M22 34 L78 70 H22 Z" fill="${cor}"/>${T('10%', 38, 60, 13, '#fff')}`;
    case 'estreita': return `<path d="M34 22 L42 50 L34 78 M66 22 L58 50 L66 78" fill="none" stroke="${cor}" stroke-width="6"/>`;
    case 'animal': return E('🐄', 50, 52, 42);
    case 'pedestre': return E('🚶', 50, 52, 42);
    case 'semaforo': return `<rect x="40" y="22" width="20" height="56" rx="5" fill="${cor}"/><circle cx="50" cy="33" r="6" fill="#e11"/><circle cx="50" cy="50" r="6" fill="#fc0"/><circle cx="50" cy="67" r="6" fill="#1a1"/>`;
    case 'obras': return E('👷', 50, 52, 42);
    case 'posto': return E('⛽', 50, 52, 40);
    case 'caminhao': return E('🚛', 50, 52, 40);
    case 'E': return T('E', 50, 52, 46);
    case 'virarE': return `<path d="M60 80 V50 Q60 38 48 38 H34" fill="none" stroke="${cor}" stroke-width="8"/><path d="M38 26 L22 38 L38 50 Z" fill="${cor}"/>`;
    case 'retorno': return `<path d="M62 80 V44 Q62 26 46 26 Q30 26 30 44 V60" fill="none" stroke="${cor}" stroke-width="8"/><path d="M18 56 L30 74 L42 56 Z" fill="${cor}"/>`;
    case 'ultrapassar': return `<rect x="24" y="40" width="22" height="34" rx="5" fill="#e11"/><rect x="54" y="30" width="22" height="34" rx="5" fill="${cor}"/>`;
    case 'altura': return `${T('4,5m', 50, 50, 22)}<path d="M50 18 V30 M44 24 L50 18 L56 24 M50 82 V70 M44 76 L50 82 L56 76" stroke="${cor}" stroke-width="3" fill="none"/>`;
    default: return '';
  }
}
export function desenharPlaca(s, tam = 150) {
  const v = (corpo) => `<svg viewBox="0 0 100 100" width="${tam}" height="${tam}" role="img" aria-label="placa">${corpo}</svg>`;
  switch (s.t) {
    case 'pare': return v(`<polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill="#c8102e" stroke="#fff" stroke-width="3"/>${T('PARE', 50, 52, 24, '#fff')}`);
    case 'de': return v(`<polygon points="4,8 96,8 50,92" fill="#fff" stroke="#c8102e" stroke-width="9" stroke-linejoin="round"/>`);
    case 'reg': return v(`<circle cx="50" cy="50" r="44" fill="#fff" stroke="#c8102e" stroke-width="9"/>${s.c ? simbolo(s.c) : ''}${s.x ? T(s.x, 50, 52, String(s.x).length > 3 ? 22 : 30) : ''}${s.barra ? '<line x1="20" y1="20" x2="80" y2="80" stroke="#c8102e" stroke-width="8"/>' : ''}${s.xis ? '<line x1="20" y1="20" x2="80" y2="80" stroke="#c8102e" stroke-width="8"/><line x1="80" y1="20" x2="20" y2="80" stroke="#c8102e" stroke-width="8"/>' : ''}`);
    case 'adv': case 'obra': return v(`<polygon points="50,3 97,50 50,97 3,50" fill="${s.t === 'obra' ? '#f08a00' : '#ffd100'}" stroke="#111" stroke-width="3"/><g transform="translate(15 15) scale(.7)">${simbolo(s.c)}</g>${s.x ? T(s.x, 50, 76, 11) : ''}`);
    case 'ind': return `<svg viewBox="0 0 160 70" width="${tam * 1.4}" height="${tam * 0.62}"><rect x="2" y="2" width="156" height="66" rx="6" fill="#0a7a3a" stroke="#fff" stroke-width="3"/>${T(s.x || 'Sobral 12 km', 80, 36, 15, '#fff')}</svg>`;
    case 'serv': return v(`<rect x="6" y="6" width="88" height="88" rx="8" fill="#1d4ed8"/><rect x="20" y="20" width="60" height="60" rx="6" fill="#fff"/>${simbolo(s.c)}`);
    case 'edu': return `<svg viewBox="0 0 160 70" width="${tam * 1.4}" height="${tam * 0.62}"><rect x="2" y="2" width="156" height="66" rx="4" fill="#fff" stroke="#111" stroke-width="3"/>${T(s.x || 'Use o cinto', 80, 36, 15, '#111', 700)}</svg>`;
    case 'br': return v(`<path d="M10 10 H90 V55 Q90 85 50 95 Q10 85 10 55 Z" fill="#fff" stroke="#111" stroke-width="4"/>${T('BR', 50, 34, 22)}${T(s.x || '222', 50, 62, 22)}`);
    case 'faixa': {
      const l = s.x === 'dupla' ? '<line x1="47" y1="0" x2="47" y2="100" stroke="#ffd100" stroke-width="4"/><line x1="53" y1="0" x2="53" y2="100" stroke="#ffd100" stroke-width="4"/>'
        : s.x === 'tracejada' ? '<line x1="50" y1="0" x2="50" y2="100" stroke="#ffd100" stroke-width="4" stroke-dasharray="12 10"/>'
        : '<line x1="47" y1="0" x2="47" y2="100" stroke="#ffd100" stroke-width="4"/><line x1="53" y1="0" x2="53" y2="100" stroke="#ffd100" stroke-width="4" stroke-dasharray="12 10"/>';
      return v(`<rect width="100" height="100" fill="#444"/><line x1="6" y1="0" x2="6" y2="100" stroke="#fff" stroke-width="3"/><line x1="94" y1="0" x2="94" y2="100" stroke="#fff" stroke-width="3"/>${l}${s.c === 'seu' ? '<rect x="64" y="58" width="16" height="30" rx="3" fill="#1d4ed8"/>' : ''}`);
    }
    default: return '';
  }
}
