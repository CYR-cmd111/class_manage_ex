import { villageImage } from './villageImages.js';
import { normalizeAvatar, findAvatarItem } from './localPresets.js';
import { ART } from './avatarArt.js';
// 위드 빌리지 — 귀여운 파스텔 인라인 SVG 마을/캐릭터/나무/화폐 에셋

export function renderWithCoin(size = 24) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true" style="flex-shrink:0;">
      <circle cx="20" cy="20" r="18" fill="#FFE28A" stroke="#E0A128" stroke-width="3"/>
      <circle cx="20" cy="20" r="13.5" fill="#FFF0B8" stroke="#EBB646" stroke-width="1.5" stroke-dasharray="3 2"/>
      <text x="20" y="26" text-anchor="middle" font-size="16" font-weight="900" fill="#8C5900" font-family="sans-serif">W</text>
    </svg>
  `;
}

export function renderVillageBannerSvg() {
  // 뒤에 작게 놓을 건물 → 앞에 크게 놓을 건물 순서
  const items = [
    ['cinema', 390, 306, 0.5], ['bakery', 1146, 306, 0.5],
    ['library', 204, 326, 0.62], ['fountain', 575, 326, 0.6], ['park', 962, 326, 0.62], ['clocktower', 1330, 326, 0.58],
    ['tree5', 768, 326, 0.5],
  ];
  return `
    <svg width="100%" viewBox="0 0 1536 340" preserveAspectRatio="xMidYMax slice" role="img" aria-label="위드 빌리지 마을 풍경" style="display:block;">
      ${villageImage('background', { x: 768, y: 900 })}
      ${items.map(([name, x, y, scale]) => villageImage(name, { x, y, scale })).join('')}
    </svg>
  `;
}

// 학급 협동 목표 나무: 새싹 → 어린 나무 → 큰 나무 → 꽃 → 목표를 이루면 사과와 별
export function villageTreeStage(percent = 0) {
  const p = Math.max(0, Math.min(100, percent));
  return `tree${p < 15 ? 1 : p < 40 ? 2 : p < 70 ? 3 : p < 100 ? 4 : 5}`;
}

export function renderVillageTree(percent = 0, size = 180) {
  return `<svg width="${size}" height="${size}" viewBox="-232 -456 464 464" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${villageImage(villageTreeStage(percent))}</svg>`;
}

const BG_MAP = {
  cream: 'linear-gradient(145deg, #fff8ee 0%, #ffefd9 100%)',
  mint: 'linear-gradient(145deg, #e5f9ef 0%, #c6eed9 100%)',
  sunset: 'linear-gradient(145deg, #ffe2cc 0%, #ffd4e3 100%)',
  sky: 'linear-gradient(180deg, #d6efff 0%, #bfe4ff 100%)',
  lavender: 'linear-gradient(145deg, #f3ecff 0%, #dccffb 100%)',
  ocean: 'linear-gradient(180deg, #dff6ff 0%, #a8def3 100%)',
  sakura: 'linear-gradient(145deg, #fff0f5 0%, #ffd3e3 100%)',
  snow: 'linear-gradient(180deg, #eef6ff 0%, #d5e6f8 100%)',
  candy: 'repeating-linear-gradient(135deg, #ffe3ee 0 10px, #fff7fb 10px 20px)',
  night: 'linear-gradient(180deg, #2f3470 0%, #1c2050 100%)',
  rainbow: 'linear-gradient(160deg, #ffd6d6 0%, #ffeccc 20%, #fff8c4 40%, #d9f5d6 60%, #d4ecff 80%, #e8dcff 100%)',
  space: 'radial-gradient(circle at 30% 30%, #5a3d94 0%, #2a1c52 70%)',
  gold: 'linear-gradient(145deg, #fff3c4 0%, #ffd66e 100%)',
};

// 배경 위에 그려지는 작은 무늬 (캐릭터 뒤)
const BG_DECO = {
  sky: `<g fill="#FFFFFF" opacity="0.95"><ellipse cx="16" cy="18" rx="11" ry="5"/><ellipse cx="22" cy="14" rx="7" ry="5"/><ellipse cx="84" cy="28" rx="10" ry="4.5"/><ellipse cx="89" cy="24" rx="6" ry="4"/></g>`,
  lavender: `<g fill="#FFFFFF" opacity="0.9"><path d="M14 16 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z"/><path d="M86 20 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z"/><circle cx="80" cy="84" r="1.8"/></g>`,
  ocean: `<path d="M0 86 Q12 80 25 86 T50 86 T75 86 T100 86 V100 H0Z" fill="#7CCBEA" opacity="0.8"/><path d="M0 93 Q12 88 25 93 T50 93 T75 93 T100 93 V100 H0Z" fill="#5BB8DE" opacity="0.8"/>`,
  sakura: `<g fill="#FF9EBB" opacity="0.85"><ellipse cx="14" cy="16" rx="3.5" ry="2" transform="rotate(30 14 16)"/><ellipse cx="86" cy="22" rx="3.5" ry="2" transform="rotate(-20 86 22)"/><ellipse cx="10" cy="80" rx="3" ry="1.8" transform="rotate(50 10 80)"/><ellipse cx="90" cy="76" rx="3" ry="1.8" transform="rotate(-40 90 76)"/><ellipse cx="78" cy="10" rx="2.6" ry="1.5"/></g>`,
  snow: `<g fill="#FFFFFF"><circle cx="12" cy="14" r="2"/><circle cx="26" cy="8" r="1.4"/><circle cx="84" cy="12" r="2.2"/><circle cx="92" cy="30" r="1.5"/><circle cx="8" cy="40" r="1.5"/><circle cx="90" cy="60" r="1.8"/><circle cx="10" cy="70" r="2"/></g><path d="M0 92 Q25 86 50 91 T100 90 V100 H0Z" fill="#FFFFFF"/>`,
  night: `<circle cx="82" cy="18" r="8" fill="#FFF3B0"/><circle cx="86" cy="15" r="7" fill="#2f3470"/><g fill="#FFFFFF"><circle cx="14" cy="14" r="1.4"/><circle cx="28" cy="8" r="1"/><circle cx="10" cy="36" r="1"/><circle cx="92" cy="44" r="1.2"/><circle cx="70" cy="8" r="1"/><circle cx="12" cy="84" r="1.2"/></g>`,
  rainbow: `<g fill="none" stroke-width="3" opacity="0.7"><path d="M8 100 A42 42 0 0 1 92 100" stroke="#FF9E9E"/><path d="M13 100 A37 37 0 0 1 87 100" stroke="#FFD27A"/><path d="M18 100 A32 32 0 0 1 82 100" stroke="#9EDB9E"/><path d="M23 100 A27 27 0 0 1 77 100" stroke="#8EC5FF"/></g>`,
  space: `<g fill="#FFFFFF"><circle cx="12" cy="12" r="1.2"/><circle cx="30" cy="6" r="0.9"/><circle cx="90" cy="40" r="1.1"/><circle cx="8" cy="60" r="1"/><circle cx="92" cy="86" r="1.2"/></g><circle cx="84" cy="16" r="8" fill="#FFB38A"/><ellipse cx="84" cy="16" rx="13" ry="3" fill="none" stroke="#FFE0A8" stroke-width="1.8" transform="rotate(-20 84 16)"/>`,
  gold: `<g fill="#FFFFFF" opacity="0.95"><path d="M14 14 l1.8 4.5 4.5 1.8 -4.5 1.8 -1.8 4.5 -1.8 -4.5 -4.5 -1.8 4.5 -1.8z"/><path d="M86 18 l1.3 3.2 3.2 1.3 -3.2 1.3 -1.3 3.2 -1.3 -3.2 -3.2 -1.3 3.2 -1.3z"/><path d="M12 80 l1 2.5 2.5 1 -2.5 1 -1 2.5 -1 -2.5 -2.5 -1 2.5 -1z"/></g>`,
  candy: `<circle cx="12" cy="14" r="5" fill="#FF8FB1"/><path d="M12 19 V28" stroke="#C9BFB2" stroke-width="1.5"/><circle cx="88" cy="16" r="4.5" fill="#8EC5FF"/><path d="M88 20.5 V29" stroke="#C9BFB2" stroke-width="1.5"/>`,
};

const HAT_SVG = {
  crown: `
      <path d="M32 30 L34 12 L43 22 L50 8 L57 22 L66 12 L68 30 Z" fill="#FFD966" stroke="#C98F14" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="50" cy="14" r="2.5" fill="#FF6B81"/>
      <circle cx="38" cy="24" r="2" fill="#6EC1E4"/>
      <circle cx="62" cy="24" r="2" fill="#6EC1E4"/>`,
  flower: `
      <g transform="translate(66, 26)">
        <circle cx="0" cy="-6" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="6" cy="-2" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="4" cy="5" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="-4" cy="5" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="-6" cy="-2" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="0" cy="0" r="4.5" fill="#FFD875"/>
      </g>`,
  sprout: `
      <path d="M50 31 Q50 24 50 19" stroke="#5DAE76" stroke-width="3" stroke-linecap="round" fill="none"/>
      <ellipse cx="43" cy="17" rx="7.5" ry="4.2" transform="rotate(-25 43 17)" fill="#8FD6A3" stroke="#5DAE76" stroke-width="1.6"/>
      <ellipse cx="57" cy="15" rx="7.5" ry="4.2" transform="rotate(25 57 15)" fill="#9EE0B0" stroke="#5DAE76" stroke-width="1.6"/>`,
  ribbon: `
      <g transform="translate(64, 28)">
        <path d="M0 0 L-12 -8 L-12 8 Z" fill="#FF8FB1" stroke="#D9577F" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M0 0 L12 -8 L12 8 Z" fill="#FF8FB1" stroke="#D9577F" stroke-width="1.6" stroke-linejoin="round"/>
        <circle r="3.8" fill="#FFB3C9" stroke="#D9577F" stroke-width="1.6"/>
      </g>`,
  party_hat: `
      <path d="M36 32 L50 3 L64 32 Z" fill="#B3A5E8" stroke="#7E6CC4" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="46" cy="24" r="2.2" fill="#FFE28A"/><circle cx="54" cy="17" r="2" fill="#FF9EBB"/><circle cx="52" cy="28" r="2" fill="#8EC5FF"/>
      <circle cx="50" cy="4" r="4.2" fill="#FFE28A" stroke="#E0A128" stroke-width="1.4"/>`,
  chef_hat: `
      <circle cx="39" cy="18" r="8.5" fill="#FFFFFF" stroke="#C9BFB2" stroke-width="2"/>
      <circle cx="61" cy="18" r="8.5" fill="#FFFFFF" stroke="#C9BFB2" stroke-width="2"/>
      <circle cx="50" cy="12" r="10" fill="#FFFFFF" stroke="#C9BFB2" stroke-width="2"/>
      <rect x="34" y="20" width="32" height="13" rx="3" fill="#FFFFFF" stroke="#C9BFB2" stroke-width="2"/>`,
  headphones: `
      <path d="M21 52 Q21 17 50 17 Q79 17 79 52" stroke="#7E6CC4" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="14" y="45" width="13" height="19" rx="6" fill="#B3A5E8" stroke="#7E6CC4" stroke-width="2"/>
      <rect x="73" y="45" width="13" height="19" rx="6" fill="#B3A5E8" stroke="#7E6CC4" stroke-width="2"/>`,
  santa_hat: `
      <path d="M29 31 Q36 5 62 9 L76 25 Q67 22 65 31 Z" fill="#FF6B6B" stroke="#D64545" stroke-width="2" stroke-linejoin="round"/>
      <rect x="25" y="27" width="50" height="9" rx="4.5" fill="#FFFFFF" stroke="#E5DDD5" stroke-width="1.5"/>
      <circle cx="77" cy="26" r="5.5" fill="#FFFFFF" stroke="#E5DDD5" stroke-width="1.5"/>`,
  grad_cap: `
      <path d="M34 26 L34 34 Q50 39 66 34 L66 26" fill="#5A5A70" stroke="#2E2E3A" stroke-width="2"/>
      <path d="M50 9 L85 20 L50 31 L15 20 Z" fill="#4A4A5E" stroke="#2E2E3A" stroke-width="2" stroke-linejoin="round"/>
      <path d="M50 20 L78 24 L78 36" stroke="#FFD966" stroke-width="2" fill="none"/>
      <circle cx="78" cy="37" r="2.8" fill="#FFD966"/>`,
  wizard_hat: `
      <path d="M34 30 Q44 18 54 1 Q58 18 66 30 Z" fill="#7E6CD8" stroke="#4A3C99" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="50" cy="31" rx="28" ry="5" fill="#6C5BC4" stroke="#4A3C99" stroke-width="2"/>
      <path d="M47 18 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z" fill="#FFE28A"/>
      <circle cx="57" cy="25" r="1.6" fill="#FFE28A"/><circle cx="52" cy="10" r="1.3" fill="#FFE28A"/>`,
  halo: `
      <ellipse cx="50" cy="13" rx="19" ry="5.5" fill="none" stroke="#F2B92E" stroke-width="4.5"/>
      <ellipse cx="50" cy="13" rx="19" ry="5.5" fill="none" stroke="#FFF3B0" stroke-width="1.6"/>`,
};

function heartPath(cx, cy, k = 1) {
  return `<path transform="translate(${cx} ${cy}) scale(${k})" d="M0 6 C-9 0 -9 -7 -4.5 -7 C-2 -7 0 -5 0 -3 C0 -5 2 -7 4.5 -7 C9 -7 9 0 0 6 Z"`;
}

function starPoints(cx, cy, R, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = (Math.PI / 5) * i - Math.PI / 2;
    const len = i % 2 === 0 ? R : r;
    pts.push(`${(cx + Math.cos(rad) * len).toFixed(1)},${(cy + Math.sin(rad) * len).toFixed(1)}`);
  }
  return pts.join(' ');
}

// 얼굴 장식 (눈·볼 위에 그려져요)
const FACE_SVG = {
  round_glasses: `
      <circle cx="38" cy="54" r="8.5" fill="rgba(255,255,255,0.25)" stroke="#6E5A4F" stroke-width="2.2"/>
      <circle cx="62" cy="54" r="8.5" fill="rgba(255,255,255,0.25)" stroke="#6E5A4F" stroke-width="2.2"/>
      <path d="M46.5 53 Q50 50 53.5 53" stroke="#6E5A4F" stroke-width="2.2" fill="none"/>`,
  sunglasses: `
      <path d="M27 48 H47 V54 Q47 61 40 61 H35 Q27 61 27 54 Z" fill="#2E2E3A"/>
      <path d="M53 48 H73 V54 Q73 61 66 61 H61 Q53 61 53 54 Z" fill="#2E2E3A"/>
      <path d="M47 50 H53" stroke="#2E2E3A" stroke-width="2.4"/>
      <path d="M31 51 L35 51" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
      <path d="M57 51 L61 51" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`,
  heart_glasses: `
      ${heartPath(38, 54, 1.35)} fill="#FF6B81" stroke="#D64560" stroke-width="1.2"/>
      ${heartPath(62, 54, 1.35)} fill="#FF6B81" stroke="#D64560" stroke-width="1.2"/>
      <path d="M46 51 Q50 49 54 51" stroke="#D64560" stroke-width="2" fill="none"/>`,
  star_glasses: `
      <polygon points="${starPoints(38, 54, 11, 5.5)}" fill="#FFD966" stroke="#C98F14" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="${starPoints(62, 54, 11, 5.5)}" fill="#FFD966" stroke="#C98F14" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="38" cy="54" r="3.4" fill="#4A3C35"/><circle cx="62" cy="54" r="3.4" fill="#4A3C35"/>`,
  mustache: `
      <path d="M50 62 Q44 57 36 61 Q40 67 50 63.5 Q60 67 64 61 Q56 57 50 62 Z" fill="#5A4A42"/>`,
  bandaid: `
      <g transform="rotate(-25 71 64)">
        <rect x="62" y="61" width="18" height="6.5" rx="3.2" fill="#F5C99B" stroke="#C99A6B" stroke-width="1"/>
        <rect x="68.5" y="61" width="5" height="6.5" fill="#E8B583"/>
      </g>`,
  blush_hearts: `
      ${heartPath(30, 62, 0.65)} fill="#FF7A9A" opacity="0.85"/>
      ${heartPath(70, 62, 0.65)} fill="#FF7A9A" opacity="0.85"/>`,
  star_sticker: `
      <polygon points="${starPoints(72, 46, 5.5, 2.4)}" fill="#FFE28A" stroke="#E0A128" stroke-width="1.2" stroke-linejoin="round"/>`,
};

// 배경 무늬가 화면 아래(물결·눈밭·무지개)에 붙는지
const BG_GROUND = new Set(['ocean', 'snow', 'rainbow']);
// 몸 전체가 보여야 알아볼 수 있는 칸
const FULL_BODY_SLOTS = new Set(['top', 'bottom', 'shoes']);

const frame = (w, h, bg, inner) =>
  `<div class="wv-avatar" style="width:${w}px;height:${h}px;background:${BG_MAP[bg] || BG_MAP.cream};border-radius:${Math.round(Math.min(w, h) * 0.2)}px;overflow:hidden;position:relative;flex-shrink:0;">${inner}</div>`;

// ── 그림 조각 겹치기 ───────────────────────────────────────
// 좌표 기준은 선생님이 그려 주신 기본 캐릭터 원본(1024×1536): 얼굴 가운데 x=523, 눈 y=700, 발바닥 y=1407
const CX = 523;
const ART_BASE = new URL('../img/avatar/', import.meta.url).href;

// from: 이 높이보다 위쪽은 숨겨요 (모자에 눌린 머리, 긴바지에 덮인 신발)
function piece(name, from = 0) {
  const box = ART[name];
  if (!box) return '';
  const [x, y, w, h] = box;
  const pic = `<image href="${ART_BASE}${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  return from > y ? `<svg x="-200" y="${from}" width="1424" height="1200" viewBox="-200 ${from} 1424 1200">${pic}</svg>` : pic;
}

// 그림 모자: 어떤 조각을 쓰고, 머리카락을 어느 높이부터 보여 줄지
const HAT_ART = {
  beanie: ['hat_beanie', 470],
  cap: ['hat_cap', 440],
  hat_bucket: ['hat_bucket', 490],
  hat_beret: ['hat_beret', 430],
  straw_hat: ['hat_straw', 480],
  hat_green: ['hat_green', 440],
  hat_cat: ['hat_cat', 470],
  hat_cord: ['hat_cord', 490],
};
// 긴팔은 소매 끝에 맞춰 손 위치를 옮겨요: [옆으로 벌리는 배율, 아래로 내리는 양]
const LONG_SLEEVES = { top_varsity: [1.05, 5], top_ziphood: [1.05, 5], top_fleece: [1.05, 5], top_hoodie: [1.05, 5] };
const LONG_PANTS = new Set(['bottom_jeans', 'bottom_cargo', 'bottom_track', 'bottom_rollup', 'bottom_l_jogger', 'bottom_l_navy', 'bottom_l_chino', 'bottom_l_corduroy', 'bottom_l_overall']);
// 멜빵은 윗옷 위로 올라와요. 앞을 여미는 점퍼를 입으면 점퍼 안으로 들어가요
const JACKETS = new Set(['top_varsity', 'top_ziphood', 'top_fleece']);
// 직접 그린 머리 장식을 새 얼굴에 맞추는 값: [가로 배율, 세로 배율, 그림 속 높이, 캐릭터에서의 높이]
const HAT_FIT = {
  crown: [10, 10, 30, 300],
  flower: [11, 11, 26, 330],
  sprout: [10, 10, 31, 215],
  ribbon: [11, 11, 28, 330],
  party_hat: [9, 9, 32, 260],
  chef_hat: [10, 10, 33, 270],
  headphones: [10.8, 14, 17, 190],
  santa_hat: [12, 12, 36, 400],
  grad_cap: [10.5, 10.5, 31, 330],
  wizard_hat: [10.5, 10.5, 31, 330],
  halo: [11, 11, 13, 105],
};
const fit = (svg, [sx, sy, from, to]) => `<g transform="translate(${CX - 50 * sx} ${to - from * sy}) scale(${sx} ${sy})">${svg}</g>`;

function drawPerson(a) {
  const skin = (name) => `${name}_${a.skin}`;
  const [hatPic, hairFrom] = HAT_ART[a.hat] || [];
  // 묶은 머리는 모자를 쓰면 모자 아래에서 나오는 그림으로 바꿔요
  const hairFront = hatPic && ART[`${a.hair}_h`] ? `${a.hair}_h` : a.hair;
  const hairClip = hairFront === 'hair_pony_h' ? 0 : hairFrom;
  const legFrom = LONG_PANTS.has(a.bottom) ? 1345 : 0;
  const sleeve = LONG_SLEEVES[a.top];
  return [
    piece(`${a.hair}_b`, hairFrom),
    a.shoes ? piece(`${a.shoes}_b`, legFrom) + piece(skin('legs_shod'), legFrom) + piece(a.shoes, legFrom) : piece(skin('legs')),
    piece(a.bottom),
    sleeve ? `<g transform="translate(${(CX * (1 - sleeve[0])).toFixed(1)} ${sleeve[1]}) scale(${sleeve[0]} 1)">${piece(skin('hands'))}</g>${piece(skin('torso'))}` : piece(skin('body')),
    piece(a.top),
    JACKETS.has(a.top) ? '' : piece(`${a.bottom}_f`),
    piece(skin('head')),
    piece(a.eyes),
    piece(hairFront, hairClip),
    hatPic ? piece(`${a.hair}_t`) : '',
    FACE_SVG[a.face] ? fit(FACE_SVG[a.face], [10.1, 10.1, 55, 700]) : '',
    hatPic ? piece(hatPic) : HAT_SVG[a.hat] ? fit(HAT_SVG[a.hat], HAT_FIT[a.hat]) : '',
  ].join('');
}

// 얼굴 중심 네모 그림: 명부·로그인처럼 작게 보이는 곳
export function renderAvatarSvg(avatar, size = 80) {
  const a = normalizeAvatar(avatar);
  return frame(size, size, a.bg, `
    <svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="display:block;">
      ${BG_DECO[a.bg] || ''}
      <svg width="100" height="100" viewBox="${CX - 475} 40 950 950">${drawPerson(a)}</svg>
    </svg>`);
}

// 머리부터 발끝까지 (가로:세로 = 3:4)
export function renderAvatarFull(avatar, height = 240) {
  const a = normalizeAvatar(avatar);
  const deco = BG_DECO[a.bg]
    ? `<svg x="-25" y="-10" width="150" height="200" viewBox="0 0 100 100" preserveAspectRatio="${BG_GROUND.has(a.bg) ? 'none' : 'xMidYMin meet'}">${BG_DECO[a.bg]}</svg>`
    : '';
  return frame(Math.round(height * 0.75), height, a.bg, `
    <svg viewBox="-25 -10 150 200" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="display:block;">
      ${deco}
      <ellipse cx="50" cy="177" rx="32" ry="4.5" fill="#5B463C" opacity="0.16"/>
      <svg x="-25" y="-10" width="150" height="200" viewBox="${CX - 577.5} -50 1155 1540">${drawPerson(a)}</svg>
    </svg>`);
}

// 아이템 미리보기: 옷·신발처럼 몸에 걸치는 것은 전신으로, 나머지는 얼굴로
export function renderAvatarPreview(avatar, slot, size = 72) {
  return FULL_BODY_SLOTS.has(slot) ? renderAvatarFull(avatar, Math.round(size * 1.33)) : renderAvatarSvg(avatar, size);
}

// ── 아이템만 보이는 그림 (가게 목록) ───────────────────────
// 직접 그린 모자·얼굴 장식이 차지하는 자리 [x, y, 너비, 높이] (100×100 그림 기준)
const ITEM_BOX = {
  crown: [31, 7, 38, 24],
  flower: [54, 14, 24, 23],
  sprout: [33.4, 7, 33.1, 25],
  ribbon: [51, 19, 26, 18],
  party_hat: [35, -1.2, 30, 34.2],
  chef_hat: [29.5, 1, 41, 33],
  headphones: [13, 16, 74, 49],
  santa_hat: [24, 7.5, 59.5, 29.5],
  grad_cap: [14, 8, 72, 32.8],
  wizard_hat: [21, 0, 58, 37],
  halo: [30, 6.5, 40, 13],
  round_glasses: [28.5, 44.5, 43, 19],
  sunglasses: [26, 47, 48, 15],
  heart_glasses: [26.9, 43.5, 46.1, 19.5],
  star_glasses: [26.5, 42, 47, 21.9],
  mustache: [35, 58.2, 30, 7.6],
  bandaid: [60.6, 56.5, 21.1, 15.5],
  blush_hearts: [24.2, 56.5, 51.7, 10.5],
  star_sticker: [65.8, 39.5, 12.4, 11.9],
};

export function renderAvatarItem(itemId, size = 84) {
  const item = findAvatarItem(itemId);
  if (!item) return '';
  if (item.slot === 'bg') return frame(size, size, itemId, `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style="display:block;">${BG_DECO[itemId] || ''}</svg>`);
  let box;
  let inner;
  if (item.slot === 'bottom' || (item.slot === 'hair' && ART[`${itemId}_b`])) {
    // 하의는 허리까지 온전한 그림을, 뒷머리가 있는 머리는 얼굴 자리가 빈 그림을 따로 써요
    box = [0, 0, 100, 100];
    inner = `<image href="${ART_BASE}i_${itemId}.webp" width="100" height="100"/>`;
  } else if (ITEM_BOX[itemId]) {
    box = ITEM_BOX[itemId];
    inner = HAT_SVG[itemId] || FACE_SVG[itemId];
  } else {
    const names = [`${itemId}_b`, HAT_ART[itemId]?.[0] || itemId].filter((n) => ART[n]);
    const [x0, y0] = [0, 1].map((k) => Math.min(...names.map((n) => ART[n][k])));
    const [x1, y1] = [0, 1].map((k) => Math.max(...names.map((n) => ART[n][k] + ART[n][k + 2])));
    box = [x0, y0, x1 - x0, y1 - y0];
    inner = names.map((n) => piece(n)).join('');
  }
  const side = Math.max(box[2], box[3]) * 1.16;
  const view = [box[0] - (side - box[2]) / 2, box[1] - (side - box[3]) / 2, side, side].map((v) => v.toFixed(1)).join(' ');
  return `<div class="wv-item" style="width:${size}px;height:${size}px;"><svg viewBox="${view}" width="100%" height="100%" aria-hidden="true" style="display:block;">${inner}</svg></div>`;
}
