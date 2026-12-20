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
  return `
    <svg viewBox="0 0 1000 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#D4F0DC"/>
          <stop offset="100%" stop-color="#B6E3C6"/>
        </linearGradient>
        <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#C8EFC8"/>
          <stop offset="100%" stop-color="#9BD9B0"/>
        </linearGradient>
      </defs>
      <!-- Sun -->
      <circle cx="885" cy="48" r="28" fill="#FFE899"/>
      <circle cx="885" cy="48" r="38" fill="#FFE899" opacity="0.35"/>
      <!-- Soft Clouds -->
      <g fill="#FFFFFF" opacity="0.92">
        <ellipse cx="145" cy="42" rx="34" ry="16"/>
        <ellipse cx="170" cy="36" rx="22" ry="14"/>
        <ellipse cx="122" cy="44" rx="18" ry="11"/>
        <ellipse cx="520" cy="30" rx="28" ry="12"/>
        <ellipse cx="542" cy="24" rx="18" ry="10"/>
        <ellipse cx="730" cy="52" rx="26" ry="11"/>
      </g>
      <!-- Back Hill -->
      <path d="M0 120 Q240 45 520 110 T1000 95 L1000 180 L0 180 Z" fill="url(#hillBack)"/>
      <!-- House 1 (Peach) -->
      <g transform="translate(110, 62)">
        <rect x="0" y="28" width="66" height="46" rx="8" fill="#FFF7EE" stroke="#E4CFC0" stroke-width="2.5"/>
        <path d="M-8 31 L33 -2 L74 31 Z" fill="#FF9E8A" stroke="#E67A66" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="24" y="47" width="18" height="27" rx="6" fill="#D9A87E"/>
        <circle cx="38" cy="61" r="2" fill="#FFF0B8"/>
        <rect x="8" y="40" width="12" height="12" rx="3" fill="#BFE2FF" stroke="#8EBCE6" stroke-width="1.5"/>
        <rect x="46" y="40" width="12" height="12" rx="3" fill="#BFE2FF" stroke="#8EBCE6" stroke-width="1.5"/>
        <rect x="49" y="5" width="9" height="16" rx="2" fill="#F2CFC2"/>
      </g>
      <!-- House 2 (Lavender Schoolhouse) -->
      <g transform="translate(462, 54)">
        <rect x="0" y="34" width="84" height="54" rx="10" fill="#FFFFFF" stroke="#DDD3F2" stroke-width="2.5"/>
        <path d="M-10 38 L42 -2 L94 38 Z" fill="#B3A5E8" stroke="#8E7EC9" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="31" y="56" width="22" height="32" rx="7" fill="#FFD9A0"/>
        <circle cx="42" cy="24" r="9" fill="#FFF5C2" stroke="#E0B14A" stroke-width="2"/>
        <path d="M42 20 L42 24 L45 26" stroke="#8C5900" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="10" y="48" width="14" height="14" rx="4" fill="#CBE8FF"/>
        <rect x="60" y="48" width="14" height="14" rx="4" fill="#CBE8FF"/>
      </g>
      <!-- House 3 (Butter Shop) -->
      <g transform="translate(760, 68)">
        <rect x="0" y="26" width="64" height="44" rx="8" fill="#FFFDF4" stroke="#E8DAB5" stroke-width="2.5"/>
        <path d="M-7 28 L32 0 L71 28 Z" fill="#FFD97D" stroke="#E0AE38" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="18" y="42" width="28" height="28" rx="6" fill="#FFCEBC"/>
        <path d="M12 40 Q20 48 28 40 Q36 48 44 40 Q52 48 56 40" stroke="#FF8A80" stroke-width="4" fill="none" stroke-linecap="round"/>
      </g>
      <!-- Trees -->
      <g>
        <rect x="255" y="102" width="8" height="24" rx="3" fill="#B88E68"/>
        <circle cx="259" cy="92" r="19" fill="#9EDBB4"/>
        <circle cx="249" cy="97" r="13" fill="#8CD0A6"/>
        <circle cx="268" cy="95" r="12" fill="#B0E4C3"/>
        <circle cx="252" cy="87" r="3" fill="#FFADAD"/>
        <circle cx="267" cy="91" r="3" fill="#FFE28A"/>
      </g>
      <g>
        <rect x="655" y="106" width="8" height="22" rx="3" fill="#B88E68"/>
        <circle cx="659" cy="96" r="18" fill="#A5E0BC"/>
        <circle cx="670" cy="100" r="12" fill="#8FD4AA"/>
        <circle cx="652" cy="92" r="3" fill="#FFD6E0"/>
      </g>
      <g>
        <rect x="44" y="108" width="7" height="22" rx="3" fill="#B88E68"/>
        <circle cx="47" cy="98" r="16" fill="#9BDAB3"/>
      </g>
      <!-- Front Hill -->
      <path d="M0 135 Q290 105 560 138 T1000 122 L1000 180 L0 180 Z" fill="url(#hillFront)"/>
      <!-- Winding Path -->
      <path d="M495 142 Q475 162 520 180 L558 180 Q512 162 518 142 Z" fill="#FFF0D1" opacity="0.88"/>
      <!-- Little Flowers -->
      <g>
        <circle cx="195" cy="150" r="4.5" fill="#FFF"/><circle cx="195" cy="150" r="2" fill="#FFD97D"/>
        <circle cx="330" cy="144" r="4.5" fill="#FFD6E0"/><circle cx="330" cy="144" r="2" fill="#FFF"/>
        <circle cx="690" cy="148" r="4.5" fill="#FFF"/><circle cx="690" cy="148" r="2" fill="#FF9E8A"/>
        <circle cx="840" cy="154" r="5" fill="#E8DEF8"/><circle cx="840" cy="154" r="2" fill="#FFE599"/>
      </g>
    </svg>
  `;
}

// 학급 협동 목표 나무 SVG (진행률에 따라 4단계 성장!)
export function renderVillageTree(percent = 0, size = 180) {
  const p = Math.max(0, Math.min(100, percent));
  const stage = p < 25 ? 1 : p < 55 ? 2 : p < 85 ? 3 : 4;
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <!-- Ground -->
      <ellipse cx="100" cy="172" rx="68" ry="18" fill="#C8EFC8"/>
      <ellipse cx="100" cy="170" rx="44" ry="10" fill="#B2E4B5"/>
      ${stage === 1 ? `
        <path d="M100 168 Q99 140 100 124" stroke="#78B881" stroke-width="7" stroke-linecap="round" fill="none"/>
        <ellipse cx="83" cy="120" rx="18" ry="11" transform="rotate(-24 83 120)" fill="#8FD6A3"/>
        <ellipse cx="117" cy="120" rx="18" ry="11" transform="rotate(24 117 120)" fill="#7DC993"/>
      ` : ''}
      ${stage === 2 ? `
        <rect x="92" y="106" width="16" height="64" rx="7" fill="#C49A72"/>
        <circle cx="100" cy="96" r="34" fill="#8FD6A3"/>
        <circle cx="76" cy="108" r="22" fill="#7EC995"/>
        <circle cx="124" cy="108" r="22" fill="#9EE0B0"/>
        <circle cx="92" cy="86" r="5" fill="#FFF"/>
        <circle cx="115" cy="98" r="5" fill="#FFD6E0"/>
      ` : ''}
      ${stage === 3 ? `
        <rect x="89" y="96" width="22" height="76" rx="9" fill="#BA8E66"/>
        <circle cx="100" cy="82" r="46" fill="#82CE9A"/>
        <circle cx="64" cy="98" r="30" fill="#73C28C"/>
        <circle cx="136" cy="98" r="30" fill="#96DCAA"/>
        <circle cx="80" cy="68" r="6" fill="#FFD6E0"/>
        <circle cx="120" cy="64" r="6" fill="#FFE599"/>
        <circle cx="104" cy="96" r="6" fill="#FFF"/>
        <circle cx="62" cy="92" r="5" fill="#FFE599"/>
        <circle cx="138" cy="102" r="5" fill="#FFD6E0"/>
      ` : ''}
      ${stage === 4 ? `
        <rect x="87" y="92" width="26" height="80" rx="10" fill="#B5855C"/>
        <circle cx="100" cy="76" r="54" fill="#7AC994"/>
        <circle cx="56" cy="94" r="34" fill="#6BBF86"/>
        <circle cx="144" cy="94" r="34" fill="#8DD6A3"/>
        <circle cx="100" cy="48" r="30" fill="#9AE0AF"/>
        <circle cx="72" cy="56" r="8" fill="#FFE28A" stroke="#E0A128" stroke-width="2"/>
        <circle cx="126" cy="58" r="8" fill="#FFE28A" stroke="#E0A128" stroke-width="2"/>
        <circle cx="98" cy="86" r="8" fill="#FF9E8A"/>
        <circle cx="58" cy="96" r="7" fill="#FFD6E0"/>
        <circle cx="142" cy="92" r="7" fill="#FFE28A" stroke="#E0A128" stroke-width="2"/>
        <circle cx="116" cy="106" r="6" fill="#FFF"/>
        <text x="100" y="28" text-anchor="middle" font-size="22">✨</text>
      ` : ''}
    </svg>
  `;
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
  straw_hat: `
      <ellipse cx="50" cy="31" rx="28" ry="6" fill="#FFE082" stroke="#C79224" stroke-width="2"/>
      <path d="M33 30 Q35 12 50 12 Q65 12 67 30 Z" fill="#FFE599" stroke="#C79224" stroke-width="2"/>
      <rect x="33" y="24" width="34" height="5" rx="2" fill="#FF8A80"/>`,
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
  beanie: `
      <path d="M27 34 Q28 10 50 10 Q72 10 73 34 Z" fill="#8EC5FF" stroke="#4F8FD1" stroke-width="2"/>
      <path d="M38 13 L36 30 M50 10 L50 30 M62 13 L64 30" stroke="#B8DBFF" stroke-width="2"/>
      <rect x="25" y="28" width="50" height="9" rx="4.5" fill="#5FA8F5" stroke="#4F8FD1" stroke-width="2"/>
      <circle cx="50" cy="8" r="5.5" fill="#FFFFFF" stroke="#C9D8EA" stroke-width="1.5"/>`,
  cap: `
      <path d="M28 33 Q30 11 50 11 Q70 11 72 33 Z" fill="#FF8A80" stroke="#D65A50" stroke-width="2"/>
      <path d="M50 33 L84 32 Q87 37 80 38 L50 37 Z" fill="#FF6F61" stroke="#D65A50" stroke-width="2" stroke-linejoin="round"/>
      <path d="M50 11 L50 33" stroke="#D65A50" stroke-width="1.4" opacity="0.6"/>
      <circle cx="50" cy="12" r="2.6" fill="#D65A50"/>`,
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

// 펫은 오른쪽 아래에 이모지로 그려요
const PET_EMOJI = {
  bear: '🧸',
  bunny: '🐰',
  kitty: '🐱',
  puppy: '🐶',
  chick_pet: '🐥',
  hamster: '🐹',
  turtle: '🐢',
  butterfly: '🦋',
  octopus: '🐙',
  penguin: '🐧',
  dino: '🦖',
  unicorn: '🦄',
  dragon: '🐉',
};

export function renderAvatarSvg(avatar = {}, size = 80) {
  const species = avatar.species || 'fox';
  const body = avatar.bodyColor || '#FFD1B3';
  const hat = avatar.hat || null;
  const pet = avatar.pet || null;
  const bgStyle = BG_MAP[avatar.bg] || BG_MAP.cream;

  let ears = '';
  let faceExtra = '';

  if (species === 'fox') {
    ears = `
      <polygon points="24,42 18,16 44,30" fill="${body}" stroke="#6E5A4F" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="76,42 82,16 56,30" fill="${body}" stroke="#6E5A4F" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="25,36 22,22 37,30" fill="#FFF5EA"/>
      <polygon points="75,36 78,22 63,30" fill="#FFF5EA"/>
    `;
    faceExtra = `<ellipse cx="50" cy="68" rx="16" ry="12" fill="#FFF8F0" opacity="0.9"/>`;
  } else if (species === 'bunny') {
    ears = `
      <ellipse cx="36" cy="24" rx="9" ry="20" transform="rotate(-10 36 24)" fill="${body}" stroke="#6E5A4F" stroke-width="2.5"/>
      <ellipse cx="64" cy="24" rx="9" ry="20" transform="rotate(10 64 24)" fill="${body}" stroke="#6E5A4F" stroke-width="2.5"/>
      <ellipse cx="36" cy="24" rx="4.5" ry="12" transform="rotate(-10 36 24)" fill="#FFC4D4"/>
      <ellipse cx="64" cy="24" rx="4.5" ry="12" transform="rotate(10 64 24)" fill="#FFC4D4"/>
    `;
  } else if (species === 'bear' || species === 'panda') {
    const earFill = species === 'panda' ? '#5E5550' : body;
    ears = `
      <circle cx="28" cy="30" r="11" fill="${earFill}" stroke="#6E5A4F" stroke-width="2.5"/>
      <circle cx="72" cy="30" r="11" fill="${earFill}" stroke="#6E5A4F" stroke-width="2.5"/>
      ${species === 'bear' ? `<circle cx="28" cy="30" r="5.5" fill="#FFF0E0"/><circle cx="72" cy="30" r="5.5" fill="#FFF0E0"/>` : ''}
    `;
    if (species === 'panda') {
      faceExtra = `
        <ellipse cx="38" cy="54" rx="8" ry="6.5" transform="rotate(-12 38 54)" fill="#5E5550"/>
        <ellipse cx="62" cy="54" rx="8" ry="6.5" transform="rotate(12 62 54)" fill="#5E5550"/>
      `;
    } else {
      faceExtra = `<ellipse cx="50" cy="65" rx="12" ry="9" fill="#FFF5EA"/>`;
    }
  } else if (species === 'cat' || species === 'shiba') {
    ears = `
      <polygon points="24,44 26,18 44,32" fill="${body}" stroke="#6E5A4F" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="76,44 74,18 56,32" fill="${body}" stroke="#6E5A4F" stroke-width="2.5" stroke-linejoin="round"/>
    `;
    if (species === 'cat') {
      faceExtra = `
        <path d="M22 58 L32 60 M22 64 L32 63 M78 58 L68 60 M78 64 L68 63" stroke="#8C7B70" stroke-width="1.8" stroke-linecap="round"/>
      `;
    } else {
      faceExtra = `
        <ellipse cx="50" cy="66" rx="15" ry="11" fill="#FFF9EE"/>
        <circle cx="40" cy="46" r="3" fill="#FFF9EE"/>
        <circle cx="60" cy="46" r="3" fill="#FFF9EE"/>
      `;
    }
  } else if (species === 'chick') {
    ears = `<path d="M47 28 Q50 16 54 27 Q58 20 59 29" stroke="#E6B84C" stroke-width="4" stroke-linecap="round" fill="none"/>`;
    faceExtra = `<polygon points="45,62 55,62 50,69" fill="#FF9F4A"/>`;
  } else if (species === 'frog') {
    ears = `
      <circle cx="34" cy="31" r="10" fill="${body}" stroke="#6E5A4F" stroke-width="2.5"/>
      <circle cx="66" cy="31" r="10" fill="${body}" stroke="#6E5A4F" stroke-width="2.5"/>
    `;
  }

  const hatSvg = HAT_SVG[hat] || '';
  const faceSvg = FACE_SVG[avatar.face] || '';
  const petSvg = PET_EMOJI[pet] ? `<text x="72" y="92" font-size="22">${PET_EMOJI[pet]}</text>` : '';
  const bgDeco = BG_DECO[avatar.bg] || '';

  const eyesColor = species === 'panda' ? '#FFFFFF' : '#4A3C35';
  const mouth = species === 'chick' ? '' : `<path d="M45 63 Q50 68 55 63" stroke="#5A4A42" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;

  return `
    <div style="width:${size}px;height:${size}px;background:${bgStyle};border-radius:26%;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;flex-shrink:0;">
      <svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        ${bgDeco}
        ${ears}
        <ellipse cx="50" cy="57" rx="30" ry="27" fill="${body}" stroke="#6E5A4F" stroke-width="2.5"/>
        ${faceExtra}
        <circle cx="38" cy="54" r="3.8" fill="${eyesColor}"/>
        <circle cx="62" cy="54" r="3.8" fill="${eyesColor}"/>
        <circle cx="39.3" cy="52.7" r="1.2" fill="#FFF"/>
        <circle cx="63.3" cy="52.7" r="1.2" fill="#FFF"/>
        <ellipse cx="30" cy="61" rx="5" ry="3" fill="#FF9AA2" opacity="0.55"/>
        <ellipse cx="70" cy="61" rx="5" ry="3" fill="#FF9AA2" opacity="0.55"/>
        ${species !== 'chick' ? `<ellipse cx="50" cy="59" rx="3.4" ry="2.4" fill="#6E5A4F"/>` : ''}
        ${mouth}
        ${faceSvg}
        ${hatSvg}
        ${petSvg}
      </svg>
    </div>
  `;
}

export const SPECIES_OPTIONS = [
  { id: 'fox', label: '여우' },
  { id: 'bunny', label: '토끼' },
  { id: 'bear', label: '곰돌이' },
  { id: 'cat', label: '고양이' },
  { id: 'shiba', label: '시바견' },
  { id: 'chick', label: '병아리' },
  { id: 'panda', label: '판다' },
  { id: 'frog', label: '개구리' },
];

export const COLOR_OPTIONS = ['#FFD1B3', '#FFE0EB', '#EBD4BE', '#E8DEF8', '#FFE8B6', '#FFF3B0', '#EEF2F5', '#D6F0D8'];
