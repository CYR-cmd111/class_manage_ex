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

  let hatSvg = '';
  if (hat === 'straw_hat') {
    hatSvg = `
      <ellipse cx="50" cy="31" rx="28" ry="6" fill="#FFE082" stroke="#C79224" stroke-width="2"/>
      <path d="M33 30 Q35 12 50 12 Q65 12 67 30 Z" fill="#FFE599" stroke="#C79224" stroke-width="2"/>
      <rect x="33" y="24" width="34" height="5" rx="2" fill="#FF8A80"/>
    `;
  } else if (hat === 'crown') {
    hatSvg = `
      <path d="M32 30 L34 12 L43 22 L50 8 L57 22 L66 12 L68 30 Z" fill="#FFD966" stroke="#C98F14" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="50" cy="14" r="2.5" fill="#FF6B81"/>
      <circle cx="38" cy="24" r="2" fill="#6EC1E4"/>
      <circle cx="62" cy="24" r="2" fill="#6EC1E4"/>
    `;
  } else if (hat === 'flower') {
    hatSvg = `
      <g transform="translate(66, 26)">
        <circle cx="0" cy="-6" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="6" cy="-2" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="4" cy="5" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="-4" cy="5" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="-6" cy="-2" r="5" fill="#FFFFFF" stroke="#E8DAC5" stroke-width="1"/>
        <circle cx="0" cy="0" r="4.5" fill="#FFD875"/>
      </g>
    `;
  }

  let petSvg = '';
  if (pet === 'bear') {
    petSvg = `<text x="74" y="88" font-size="22">🧸</text>`;
  } else if (pet === 'bunny') {
    petSvg = `<text x="74" y="88" font-size="22">🐰</text>`;
  }

  const eyesColor = species === 'panda' ? '#FFFFFF' : '#4A3C35';
  const mouth = species === 'chick' ? '' : `<path d="M45 63 Q50 68 55 63" stroke="#5A4A42" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;

  return `
    <div style="width:${size}px;height:${size}px;background:${bgStyle};border-radius:26%;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;flex-shrink:0;">
      <svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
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
