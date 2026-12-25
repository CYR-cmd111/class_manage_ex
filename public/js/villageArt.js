// 마을 짓기 그림: 건물 8채 · 꾸미기 · 마을 풍경 (그림 조각은 public/img/village)
// 건물은 바닥 가운데가 (0,0), 대략 가로 380 × 세로 370 안에 그려요.

import { villageImage, VILLAGE_IMG } from './villageImages.js';
import { villageTreeStage } from './avatars.js';

const BUILDING_SCALE = { clocktower: 0.86 }; // 시계탑은 키가 커서 조금 줄여요
const building = (type) => villageImage(type, { scale: BUILDING_SCALE[type] || 1 });

const DECOR = {
  flower: (i) => villageImage(`flower${i % 4}`, { scale: 0.35 }),
  bench: () => villageImage('bench', { scale: 0.58 }),
  lamp: () => villageImage('lamp', { scale: 0.7 }),
};

export function renderDecorIcon(id, size = 34) {
  const name = id === 'flower' ? 'flower0' : id;
  const [w, h] = VILLAGE_IMG[name];
  const s = Math.max(w, h) + 8;
  return `<svg width="${size}" height="${size}" viewBox="${-s / 2} ${-(h + s) / 2} ${s} ${s}" aria-hidden="true">${villageImage(name)}</svg>`;
}

// 건물 앞 꾸미기: 수가 많아지면 몇 개로 모아 그려요
function decorArt(decor = {}) {
  const put = (list) => list.map(([x, y, art]) => `<g transform="translate(${x} ${y})">${art}</g>`).join('');
  const n = (id, max) => Math.min(max, decor[id] || 0);
  return put([
    ...[-168, 168, -205, 205].slice(0, n('lamp', 4)).map((x) => [x, 16, DECOR.lamp()]),
    ...[-105, 105].slice(0, n('bench', 2)).map((x) => [x, 38, DECOR.bench()]),
    ...Array.from({ length: n('flower', 14) }, (_, i) => [(i % 2 ? 1 : -1) * (14 + Math.floor(i / 2) * 27), 58 + (i % 3) * 7, DECOR.flower(i)]),
  ]);
}

let uid = 0;
// 짓는 중: 터를 닦고 나면 비계 앞으로 건물이 재료가 모인 만큼 아래부터 차올라요
function siteArt(type, pct) {
  const ghost = `<g opacity=".28">${building(type)}</g>`;
  if (pct < 15) return `${ghost}${villageImage('site', { y: 6, scale: 0.86 })}`;
  const id = `vb-clip-${++uid}`;
  const h = VILLAGE_IMG[type][1] * (BUILDING_SCALE[type] || 1) * (pct / 100);
  return `<clipPath id="${id}"><rect x="-200" y="${(-h).toFixed(1)}" width="400" height="${(h + 4).toFixed(1)}"/></clipPath>
    ${villageImage('scaffold')}${ghost}<g clip-path="url(#${id})">${building(type)}</g>`;
}

export function renderBuilding(type, { pct = 100, size = 120 } = {}) {
  return `<svg width="${size}" height="${size}" viewBox="-200 -382 400 400" aria-hidden="true">${pct >= 100 ? building(type) : siteArt(type, pct)}</svg>`;
}

// 지은 순서대로 놓이는 자리: [x, y, 크기]. 배경 그림의 잔디 자리와 맞춰요
const PLOTS = [[575, 354, 0.72], [962, 354, 0.72], [204, 357, 0.72], [1330, 357, 0.72], [565, 777, 0.88], [970, 777, 0.88], [191, 752, 0.88], [1345, 752, 0.88]];
const TREE = { x: 768, y: 572, scale: 0.56 };

// 마을 풍경 전체. village = publicVillage()의 결과
export function renderVillageScene(village, treePct = 0, { labels = false } = {}) {
  const list = village.buildings.map((b) => ({ ...b, pct: 100 }));
  if (village.current) list.push(village.current);
  const items = [];
  const tags = [];
  PLOTS.forEach(([x, y, s], i) => {
    const b = list[i];
    if (!b) return;
    const art = b.pct >= 100 && b.decor ? building(b.type) + decorArt(b.decor) : siteArt(b.type, b.pct);
    items.push({ y, art: `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>` });
    if (labels) {
      const w = Math.max(150, [...b.name].length * 29 + 44);
      const ty = y + (b.decor && Object.values(b.decor).some(Boolean) ? 92 * s : 30);
      tags.push(`<g transform="translate(${x} ${ty.toFixed(1)})"><rect x="${-w / 2}" y="-21" width="${w}" height="42" rx="21" fill="#FFFDF8" stroke="#8A5A3C" stroke-width="2.5"/><text text-anchor="middle" y="10" font-size="28" font-weight="800" fill="#4A3426">${escSvg(b.name)}</text></g>`);
    }
  });
  items.push({ y: TREE.y, art: villageImage(villageTreeStage(treePct), TREE) });
  const names = list.map((b) => (b.decor ? b.name : `${b.name} 짓는 중 ${b.pct}%`)).join(', ');
  return `
    <svg class="vl-scene" viewBox="0 0 1536 900" role="img" aria-label="우리 반 마을: ${escSvg(names || '아직 빈 마을')}">
      <rect width="1536" height="900" fill="#DDEE98"/>
      ${villageImage('background', { x: 768, y: 900 })}
      ${items.sort((a, b) => a.y - b.y).map((i) => i.art).join('')}
      ${tags.join('')}
    </svg>`;
}

function escSvg(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
