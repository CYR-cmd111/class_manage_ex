// 마을 짓기 그림: 건물 8채 · 꾸미기 · 마을 풍경 (모두 직접 그린 SVG)
// 건물은 바닥 가운데가 (0,0), 대략 가로 130 × 세로 130 안에 그려요.

import { renderVillageTree } from './avatars.js';

const L = 'stroke="#8A6F5C" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
const win = (x, y, w = 16, h = 18) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#CFE9FF" ${L}/>`;
const door = (x, w = 20, h = 30, c = '#C98F62') => `<path d="M${x} 0 V${-h + 8} Q${x} ${-h} ${x + w / 2} ${-h} T${x + w} ${-h + 8} V0 Z" fill="${c}" ${L}/><circle cx="${x + w - 5}" cy="${-h / 2}" r="1.8" fill="#FFF3C4"/>`;

const BUILDINGS = {
  fountain: `
    <path d="M-14 -58 Q-34 -84 -46 -34 M14 -58 Q34 -84 46 -34 M0 -62 V-84" fill="none" stroke="#8CCBF5" stroke-width="5" stroke-linecap="round"/>
    <path d="M-60 -24 H60 L52 0 H-52 Z" fill="#E9E1F5" ${L}/><ellipse cx="0" cy="-24" rx="60" ry="11" fill="#A9DBFA" ${L}/>
    <rect x="-7" y="-54" width="14" height="32" fill="#E9E1F5" ${L}/><ellipse cx="0" cy="-56" rx="24" ry="7" fill="#A9DBFA" ${L}/>
    <circle cx="0" cy="-90" r="5" fill="#BFE5FC"/><circle cx="-30" cy="-72" r="3.5" fill="#BFE5FC"/><circle cx="30" cy="-72" r="3.5" fill="#BFE5FC"/>`,
  library: `
    <rect x="-58" y="-70" width="116" height="70" rx="3" fill="#FFF4DF" ${L}/><path d="M-66 -70 L0 -108 L66 -70 Z" fill="#7FB3E3" ${L}/>
    <path d="M-15 -80 Q-7 -87 0 -80 Q7 -87 15 -80 V-92 Q7 -98 0 -92 Q-7 -98 -15 -92 Z" fill="#FFFDF6" ${L}/><path d="M0 -92 V-80" ${L}/>
    <rect x="-50" y="-62" width="9" height="62" fill="#FFFFFF" ${L}/><rect x="41" y="-62" width="9" height="62" fill="#FFFFFF" ${L}/>
    ${win(-33, -52)}${win(17, -52)}${door(-11, 22, 34)}`,
  park: `
    <path d="M-28 0 L0 -66 L28 0" fill="none" stroke="#B9A5E0" stroke-width="7" stroke-linecap="round"/>
    <circle cx="0" cy="-68" r="46" fill="none" stroke="#F2A0B2" stroke-width="6"/><path d="M-46 -68 H46 M0 -114 V-22 M-32 -100 L32 -36 M32 -100 L-32 -36" stroke="#F6C6CF" stroke-width="3"/>
    ${[[0, -114, '#FFD875'], [46, -68, '#8FD6A3'], [0, -22, '#8CCBF5'], [-46, -68, '#FF9E8A'], [32, -100, '#B3A5E8'], [-32, -100, '#8CCBF5'], [32, -36, '#FF9E8A'], [-32, -36, '#FFD875']].map(([x, y, c]) => `<path d="M${x - 9} ${y} h18 v6 q0 8 -9 8 t-9 -8 Z" fill="${c}" ${L}/>`).join('')}
    <circle cx="0" cy="-68" r="8" fill="#FFF3C4" ${L}/><rect x="-46" y="-7" width="92" height="7" rx="3" fill="#D8CBB9" ${L}/>`,
  cinema: `
    <rect x="-58" y="-80" width="116" height="80" rx="5" fill="#FBD9DC" ${L}/><rect x="-50" y="-104" width="100" height="32" rx="6" fill="#E77E86" ${L}/>
    <path d="M-9 -97 L11 -88 L-9 -79 Z" fill="#FFF6DC" ${L}/>
    ${[-42, -30, 30, 42].map((x) => `<circle cx="${x}" cy="-88" r="3.5" fill="#FFE28A"/>`).join('')}
    <path d="M-58 -48 H58 V-40 q-7 8 -14.5 0 q-7 8 -14.5 0 q-7 8 -14.5 0 q-7 8 -14.5 0 q-7 8 -14.5 0 q-7 8 -14.5 0 q-7 8 -14.5 0 q-7 8 -14.5 0 Z" fill="#FFF6DC" ${L}/>
    <rect x="-46" y="-30" width="18" height="22" rx="2" fill="#CFE9FF" ${L}/><rect x="28" y="-30" width="18" height="22" rx="2" fill="#CFE9FF" ${L}/>${door(-15, 30, 31, '#A8606A')}`,
  bakery: `
    <rect x="-54" y="-64" width="108" height="64" rx="4" fill="#FFE9CC" ${L}/><path d="M-60 -64 Q-50 -98 0 -98 T60 -64 Z" fill="#E3A66B" ${L}/>
    <path d="M-22 -92 Q-18 -80 -24 -70 M0 -97 V-70 M22 -92 Q18 -80 24 -70" fill="none" stroke="#C98848" stroke-width="3" stroke-linecap="round"/>
    ${[-54, -36, -18, 0, 18, 36].map((x, i) => `<path d="M${x} -58 h18 v11 q-9 9 -18 0 Z" fill="${i % 2 ? '#FFFFFF' : '#FF9E8A'}" ${L}/>`).join('')}
    <rect x="-46" y="-36" width="44" height="22" rx="3" fill="#CFE9FF" ${L}/><path d="M-41 -15 q6 -11 12 0 Z M-25 -15 q7 -11 14 0 Z" fill="#E3A66B" ${L}/>${door(16, 24, 34)}`,
  greenhouse: `
    <path d="M-58 0 V-46 Q-58 -98 0 -98 T58 -46 V0 Z" fill="#DDF5EC" ${L}/>
    <g fill="#7DC993"><path d="M-44 0 Q-46 -30 -34 -40 Q-26 -24 -30 0 Z"/><path d="M34 0 Q26 -28 40 -44 Q52 -24 46 0 Z"/><circle cx="-20" cy="-14" r="11"/><circle cx="24" cy="-12" r="10"/></g>
    <circle cx="-36" cy="-44" r="6" fill="#FF9E8A"/><circle cx="40" cy="-48" r="6" fill="#FFD875"/><circle cx="-20" cy="-24" r="5" fill="#F7B6D2"/><circle cx="24" cy="-22" r="5" fill="#F7B6D2"/>
    <path d="M-58 -46 H58 M-29 -90 V0 M29 -90 V0 M0 -98 V-46" fill="none" stroke="#FFFFFF" stroke-width="3.5"/><path d="M-58 0 V-46 Q-58 -98 0 -98 T58 -46 V0 Z" fill="none" ${L}/>${door(-12, 24, 36, '#F4FBF8')}`,
  observatory: `
    <rect x="-44" y="-58" width="88" height="58" rx="4" fill="#F2EEFB" ${L}/><path d="M-50 -58 Q-50 -112 0 -112 T50 -58 Z" fill="#8E86CC" ${L}/>
    <path d="M2 -111 Q18 -98 18 -58 H34 Q34 -98 14 -110 Z" fill="#4E4A86" ${L}/><path d="M18 -76 L52 -104 L60 -94 L28 -66 Z" fill="#FFE28A" ${L}/>
    <path d="M-26 -88 l2.6 5.4 6 .8 -4.4 4.2 1 6 -5.2 -2.8 -5.2 2.8 1 -6 -4.4 -4.2 6 -.8 Z" fill="#FFF3C4"/>
    ${win(-36, -42)}${win(20, -42)}${door(-11, 22, 34)}`,
  clocktower: `
    <rect x="-26" y="-94" width="52" height="94" rx="3" fill="#FFF0DC" ${L}/><path d="M-33 -94 L0 -130 L33 -94 Z" fill="#6FBF9F" ${L}/>
    <circle cx="0" cy="-70" r="17" fill="#FFFFFF" ${L}/><path d="M0 -70 V-81 M0 -70 L8 -65" ${L} fill="none"/>
    <rect x="-56" y="-38" width="30" height="38" rx="3" fill="#FBD9C6" ${L}/><path d="M-60 -38 L-41 -54 L-24 -38 Z" fill="#6FBF9F" ${L}/>
    <rect x="26" y="-38" width="30" height="38" rx="3" fill="#FBD9C6" ${L}/><path d="M24 -38 L41 -54 L60 -38 Z" fill="#6FBF9F" ${L}/>
    ${win(-48, -28, 13, 15)}${win(35, -28, 13, 15)}${door(-10, 20, 32)}`,
};

const DECOR = {
  flower: (i) => `<path d="M0 0 V-9" stroke="#5FAE78" stroke-width="2.5" stroke-linecap="round"/><circle cy="-12" r="5" fill="${['#FF9E8A', '#F7A8C6', '#FFD05E', '#B3A5E8'][i % 4]}"/><circle cy="-12" r="1.8" fill="#FFF8DC"/>`,
  bench: () => `<path d="M-13 -9 H13 M-13 -16 H13" stroke="#C98F62" stroke-width="4.5" stroke-linecap="round"/><path d="M-10 -8 V0 M10 -8 V0" stroke="#8A6F5C" stroke-width="2.5" stroke-linecap="round"/>`,
  lamp: () => `<circle cy="-37" r="12" fill="#FFE9A3" opacity=".55"/><path d="M0 0 V-32" stroke="#7A6A86" stroke-width="3" stroke-linecap="round"/><circle cy="-37" r="6.5" fill="#FFE28A" ${L}/>`,
};

export function renderDecorIcon(id, size = 34) {
  const box = id === 'lamp' ? '-22 -52 44 56' : '-18 -24 36 30';
  return `<svg width="${size}" height="${size}" viewBox="${box}" aria-hidden="true">${DECOR[id](0)}</svg>`;
}

// 건물 앞 꾸미기: 수가 많아지면 몇 개로 모아 그려요
function decorArt(decor = {}) {
  const put = (list) => list.map(([x, y, art]) => `<g transform="translate(${x} ${y})">${art}</g>`).join('');
  const n = (id, max) => Math.min(max, decor[id] || 0);
  return put([
    ...[-70, 70, -84, 84].slice(0, n('lamp', 4)).map((x) => [x, 4, DECOR.lamp()]),
    ...[-44, 44].slice(0, n('bench', 2)).map((x) => [x, 13, DECOR.bench()]),
    ...Array.from({ length: n('flower', 14) }, (_, i) => [(i % 2 ? 1 : -1) * (6 + Math.floor(i / 2) * 11), 21 + (i % 3) * 4, DECOR.flower(i)]),
  ]);
}

let uid = 0;
// 짓는 중: 다 지은 모습이 흐리게 보이고, 재료가 모인 만큼 아래부터 차올라요
function siteArt(type, pct) {
  const id = `vb-clip-${++uid}`;
  const h = 134 * (pct / 100);
  const bars = [-62, 62].map((x) => `<path d="M${x} 0 V-104" stroke="#D9A46A" stroke-width="4" stroke-linecap="round"/>`).join('');
  return `<clipPath id="${id}"><rect x="-90" y="${(-h).toFixed(1)}" width="180" height="${h.toFixed(1)}"/></clipPath>
    <g opacity=".2">${BUILDINGS[type]}</g><g clip-path="url(#${id})">${BUILDINGS[type]}</g>
    ${bars}<path d="M-66 -34 H66 M-66 -72 H66" stroke="#D9A46A" stroke-width="3" stroke-linecap="round" opacity=".75"/>`;
}

export function renderBuilding(type, { pct = 100, size = 120 } = {}) {
  return `<svg width="${size}" height="${size}" viewBox="-75 -136 150 150" aria-hidden="true"><ellipse cx="0" cy="1" rx="70" ry="10" fill="#C8EFC8"/>${pct >= 100 ? BUILDINGS[type] : siteArt(type, pct)}</svg>`;
}

// 지은 순서대로 놓이는 자리: [x, y, 크기]
const PLOTS = [[262, 250, 0.84], [538, 250, 0.84], [98, 246, 0.8], [702, 246, 0.8], [262, 455, 0.96], [538, 455, 0.96], [98, 448, 0.94], [702, 448, 0.94]];

// 마을 풍경 전체. village = publicVillage()의 결과
export function renderVillageScene(village, treePct = 0, { labels = false } = {}) {
  const list = village.buildings.map((b) => ({ ...b, pct: 100 }));
  if (village.current) list.push(village.current);
  const items = PLOTS.map(([x, y, s], i) => {
    const b = list[i];
    const inner = !b
      ? '<ellipse rx="52" ry="11" fill="#A5DBB2"/><path d="M-22 2 l3 -8 l3 8 M18 3 l3 -7 l3 7" stroke="#7DC993" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
      : `<ellipse rx="78" ry="14" fill="#A5DBB2"/>${b.pct >= 100 && b.decor ? BUILDINGS[b.type] + decorArt(b.decor) : siteArt(b.type, b.pct)}
         ${labels ? `<g transform="translate(0 ${b.decor ? 44 : 26})"><rect x="-52" y="-13" width="104" height="22" rx="11" fill="#FFFDF8" opacity=".94"/><text text-anchor="middle" y="4" font-size="15" font-weight="800" fill="#3D352E">${escSvg(b.name)}</text></g>` : ''}`;
    return { y, art: `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>` };
  });
  items.push({ y: 380, art: renderVillageTree(treePct, 180).replace('<svg ', '<svg x="310" y="222" ') });
  const names = list.map((b) => (b.decor ? b.name : `${b.name} 짓는 중 ${b.pct}%`)).join(', ');
  return `
    <svg class="vl-scene" viewBox="0 64 800 456" role="img" aria-label="우리 반 마을: ${escSvg(names || '아직 빈 마을')}">
      <rect width="800" height="520" fill="#DFF2FF"/>
      <circle cx="716" cy="112" r="26" fill="#FFE899"/>
      <g fill="#FFFFFF"><ellipse cx="140" cy="112" rx="42" ry="17"/><ellipse cx="168" cy="102" rx="26" ry="16"/><ellipse cx="500" cy="104" rx="34" ry="13"/><ellipse cx="524" cy="96" rx="20" ry="12"/></g>
      <path d="M0 190 Q180 112 400 172 T800 150 V520 H0 Z" fill="#CDEBD3"/>
      <path d="M0 226 Q220 178 420 214 T800 200 V520 H0 Z" fill="#B5E2BF"/>
      <path d="M400 530 Q394 440 400 382 M0 492 Q230 372 400 384 T800 492 M98 262 Q250 300 400 384 M702 262 Q550 300 400 384" fill="none" stroke="#F6E6C8" stroke-width="20" stroke-linecap="round"/>
      ${items.sort((a, b) => a.y - b.y).map((i) => i.art).join('')}
    </svg>`;
}

function escSvg(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
