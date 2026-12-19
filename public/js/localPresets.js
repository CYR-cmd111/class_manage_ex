// 브라우저 단독 모드(Live Server)용 학년군 프리셋 · SEL 태그 · 뱃지 · 칭호 · 상점 기본 아이템

export const GRADE_PRESETS = {
  low: {
    id: 'low',
    label: '초등 저학년 (1~2학년)',
    shortLabel: '저학년',
    badge: '1~2학년',
    icon: '🌱',
    description: '큰 버튼과 쉬운 말, 표정 고르기와 문장 완성 감정일기로 쉽게 시작해요.',
    defaultTaxRate: 0,
    enableBankByDefault: false,
    enableTaxByDefault: false,
    intensityMax: 3,
    intensityLabels: ['조금', '보통', '많이'],
    terms: {
      currency: '위드',
      wallet: '내 저금통',
      balance: '가진 위드',
      salary: '용돈 받기',
      income: '받은 위드',
      expense: '쓴 위드',
      bonus: '칭찬 위드',
      fine: '돌려준 위드',
      tax: '마을 모음',
      shop: '마을 가게',
      role: '우리 반 일',
      bank: '저금통 은행',
      diaryTitle: '오늘의 마음 일기',
      diarySubtitle: '오늘 기분은 어땠나요? 솔직하게 골라줘요!',
      diaryPlaceholder: '오늘 있었던 일을 한 줄로 써 보세요 (안 써도 괜찮아요!)',
      helpLabel: '선생님이랑 이야기하고 싶어요',
      saveDiary: '마음 저장하기',
      level: '성장 레벨',
      xp: '별빛 XP',
    },
    prompts: [
      '오늘 {reason} 때문에 {emotion} 기분이었어요.',
      '오늘 친구에게 고마웠던 일은 무엇인가요?',
      '오늘 내가 잘한 일 한 가지를 적어 볼까요?',
    ],
    emotions: [
      { id: 'happy', label: '기뻐요', emoji: '😊', polarity: 'positive', color: '#FFE599' },
      { id: 'excited', label: '신나요', emoji: '🥳', polarity: 'positive', color: '#FFD6E0' },
      { id: 'calm', label: '괜찮아요', emoji: '😌', polarity: 'neutral', color: '#CDEAC0' },
      { id: 'sad', label: '슬퍼요', emoji: '😔', polarity: 'negative', color: '#BFD7EA' },
      { id: 'angry', label: '화나요', emoji: '😠', polarity: 'negative', color: '#FFC2B4' },
      { id: 'scared', label: '무서워요', emoji: '😨', polarity: 'negative', color: '#DEC7F2' },
    ],
    starterRoles: [
      { title: '칠판 도우미', description: '수업이 끝나면 칠판을 깨끗하게 지워요.', salary: 50, baseXp: 10, capacity: 2, icon: '🧽' },
      { title: '우유 도우미', description: '우유와 간식을 친구들에게 나눠 줘요.', salary: 50, baseXp: 10, capacity: 2, icon: '🥛' },
      { title: '줄서기 리더', description: '이동할 때 친구들과 예쁘게 줄을 서요.', salary: 50, baseXp: 10, capacity: 2, icon: '🐥' },
      { title: '책장 지킴이', description: '읽은 책을 제자리에 정리해요.', salary: 50, baseXp: 10, capacity: 2, icon: '📚' },
      { title: '꽃·물 도우미', description: '교실 화분에 물을 주고 돌봐 줘요.', salary: 50, baseXp: 10, capacity: 2, icon: '🌷' },
    ],
  },
  mid: {
    id: 'mid',
    label: '초등 중학년 (3~4학년)',
    shortLabel: '중학년',
    badge: '3~4학년',
    icon: '🌻',
    description: '1인 1역 급여와 통장·상점, 질문형 감정일기로 균형 있게 운영해요.',
    defaultTaxRate: 5,
    enableBankByDefault: false,
    enableTaxByDefault: true,
    intensityMax: 5,
    intensityLabels: ['아주 조금', '조금', '보통', '꽤 많이', '아주 많이'],
    terms: {
      currency: '위드',
      wallet: '내 통장',
      balance: '보유 위드',
      salary: '급여',
      income: '입금',
      expense: '출금',
      bonus: '보너스',
      fine: '과태료',
      tax: '학급 세금',
      shop: '학급 상점',
      role: '1인 1역',
      bank: '학급 은행',
      diaryTitle: '오늘의 감정일기',
      diarySubtitle: '감정에는 정답이 없어요. 오늘 마음을 기록해 봐요.',
      diaryPlaceholder: '왜 그런 기분이 들었나요? 오늘 감사하거나 잘한 일도 적어 보세요.',
      helpLabel: '선생님께 도움이나 대화가 필요해요',
      saveDiary: '일기 저장하기',
      level: '레벨',
      xp: 'XP',
    },
    prompts: [
      '오늘 이런 기분이 들었던 가장 큰 이유는 무엇인가요?',
      '오늘 고마웠던 친구나 잘한 일을 떠올려 보세요.',
      '내일은 어떤 하루를 보내고 싶나요?',
    ],
    emotions: [
      { id: 'happy', label: '기쁨', emoji: '😊', polarity: 'positive', color: '#FFE599' },
      { id: 'calm', label: '평온', emoji: '😌', polarity: 'positive', color: '#CDEAC0' },
      { id: 'excited', label: '신남', emoji: '🥳', polarity: 'positive', color: '#FFD6E0' },
      { id: 'thinking', label: '고민', emoji: '🤔', polarity: 'neutral', color: '#E2E4F6' },
      { id: 'sad', label: '슬픔', emoji: '😔', polarity: 'negative', color: '#BFD7EA' },
      { id: 'angry', label: '화남', emoji: '😠', polarity: 'negative', color: '#FFC2B4' },
      { id: 'worried', label: '걱정', emoji: '😰', polarity: 'negative', color: '#DEC7F2' },
      { id: 'tired', label: '피곤', emoji: '😴', polarity: 'neutral', color: '#E8DFD5' },
    ],
    starterRoles: [
      { title: '환경 미화원', description: '교실 바닥과 쓰레기통을 깔끔하게 관리해요.', salary: 80, baseXp: 10, capacity: 2, icon: '🧹' },
      { title: '도서 사서', description: '학급 문고 대출·반납과 정리를 맡아요.', salary: 80, baseXp: 10, capacity: 2, icon: '📖' },
      { title: '안내·알림장 매니저', description: '중요한 공지와 준비물을 빠짐없이 안내해요.', salary: 80, baseXp: 10, capacity: 2, icon: '📢' },
      { title: '에너지 지킴이', description: '쉬는 시간 불·냉난방 절약을 챙겨요.', salary: 70, baseXp: 10, capacity: 2, icon: '💡' },
      { title: '우정·환영 도우미', description: '아프거나 도움이 필요한 친구를 챙겨요.', salary: 90, baseXp: 10, capacity: 2, icon: '💌' },
      { title: '급식·질서 위원', description: '급식실 이동과 정리 정돈을 도와요.', salary: 80, baseXp: 10, capacity: 2, icon: '🍱' },
    ],
  },
  high: {
    id: 'high',
    label: '초등 고학년 (5~6학년)',
    shortLabel: '고학년',
    badge: '5~6학년',
    icon: '🌳',
    description: '세금·예적금·이자 등 심화 경제 활동과 성찰형 감정일기를 지원해요.',
    defaultTaxRate: 10,
    enableBankByDefault: true,
    enableTaxByDefault: true,
    intensityMax: 5,
    intensityLabels: ['1 약함', '2 조금', '3 보통', '4 강함', '5 매우 강함'],
    terms: {
      currency: '위드',
      wallet: '내 계좌',
      balance: '계좌 잔액',
      salary: '급여(소득)',
      income: '소득',
      expense: '지출',
      bonus: '성과 보너스',
      fine: '벌금',
      tax: '소득세',
      shop: '마을 마켓',
      role: '직업(1인 1역)',
      bank: '위드 은행',
      diaryTitle: '오늘의 감정일기',
      diarySubtitle: '오늘의 감정을 알아차리고 원인·대처·감사를 성찰해 봐요.',
      diaryPlaceholder: '감정의 원인과, 그 감정을 다루기 위해 해보고 싶은 행동을 적어 보세요.',
      helpLabel: '선생님께 상담·도움을 요청하고 싶어요',
      saveDiary: '기록 저장하기',
      level: 'Lv',
      xp: 'XP',
    },
    prompts: [
      '오늘 가장 강하게 느낀 감정의 원인은 무엇이었나요?',
      '비슷한 상황이 온다면 나 자신을 위해 어떻게 대처하고 싶나요?',
      '오늘 감사했거나 스스로 성장했다고 느낀 순간을 기록해 보세요.',
    ],
    emotions: [
      { id: 'proud', label: '뿌듯함', emoji: '😊', polarity: 'positive', color: '#FFE599' },
      { id: 'calm', label: '평온', emoji: '😌', polarity: 'positive', color: '#CDEAC0' },
      { id: 'flutter', label: '설렘', emoji: '🥳', polarity: 'positive', color: '#FFD6E0' },
      { id: 'grateful', label: '고마움', emoji: '🥹', polarity: 'positive', color: '#FFE0B5' },
      { id: 'thinking', label: '고민', emoji: '🤔', polarity: 'neutral', color: '#E2E4F6' },
      { id: 'exhausted', label: '지침', emoji: '😮‍💨', polarity: 'negative', color: '#E8DFD5' },
      { id: 'upset', label: '서운함', emoji: '😔', polarity: 'negative', color: '#BFD7EA' },
      { id: 'angry', label: '억울·화남', emoji: '😠', polarity: 'negative', color: '#FFC2B4' },
      { id: 'anxious', label: '불안', emoji: '😰', polarity: 'negative', color: '#DEC7F2' },
      { id: 'numb', label: '덤덤함', emoji: '😶', polarity: 'neutral', color: '#E6E6E6' },
    ],
    starterRoles: [
      { title: '은행원', description: '위드 통장과 저축 확인을 돕고 경제 소식을 전해요.', salary: 120, baseXp: 12, capacity: 2, icon: '🏦' },
      { title: '국세청장', description: '공동 기금 현황을 확인하고 예산 사용을 기록해요.', salary: 120, baseXp: 12, capacity: 1, icon: '📊' },
      { title: '환경 관리자', description: '분리수거와 교실 위생 상태를 점검해요.', salary: 100, baseXp: 10, capacity: 2, icon: '♻️' },
      { title: '미디어·IT 매니저', description: '태블릿 충전함과 전자칠판 준비를 챙겨요.', salary: 110, baseXp: 10, capacity: 2, icon: '💻' },
      { title: '학급 기자', description: '우리 반 소식과 협동 미션 진행 상황을 정리해요.', salary: 100, baseXp: 10, capacity: 2, icon: '📰' },
      { title: '갈등 중재자', description: '친구 간 작은 다툼을 경청하고 대화로 풀어줘요.', salary: 120, baseXp: 12, capacity: 2, icon: '🤝' },
    ],
  },
};

export const SEL_TAGS = [
  { id: 'self', label: '자기관리', color: '#B8E0D2', emoji: '🌱' },
  { id: 'empathy', label: '공감·배려', color: '#FFD6E0', emoji: '💗' },
  { id: 'collab', label: '협력', color: '#BFD7EA', emoji: '🤝' },
  { id: 'challenge', label: '도전', color: '#FFE599', emoji: '🚀' },
  { id: 'responsibility', label: '책임감', color: '#DEC7F2', emoji: '🛡️' },
];

export const EMPATHY_STICKERS = ['💛', '🤗', '👍', '🌟', '🍀', '👏'];

export const BADGES = [
  { id: 'first_diary', name: '첫 마음 기록', icon: '📝', desc: '감정일기를 처음 작성했어요', condition: (_s, stats) => stats.diaryCount >= 1 },
  { id: 'streak_3', name: '꾸준한 새싹', icon: '🌿', desc: '감정일기 3일 연속 작성', condition: (s) => s.streakCount >= 3 },
  { id: 'streak_7', name: '감정 탐험가', icon: '🧭', desc: '감정일기 7일 연속 작성', condition: (s) => s.streakCount >= 7 },
  { id: 'role_star', name: '성실한 직업인', icon: '🏅', desc: '1인 1역 수행 체크 5회 이상', condition: (_s, stats) => stats.roleChecksDone >= 5 },
  { id: 'saver', name: '알뜰 저축왕', icon: '🐷', desc: '위드 저금/예금 보유', condition: (s) => (s.savingsBalance || 0) >= 50 },
  { id: 'level_3', name: '마을 주민', icon: '🏡', desc: 'Lv.3 달성', condition: (s) => s.level >= 3 },
  { id: 'level_5', name: '반짝이는 리더', icon: '👑', desc: 'Lv.5 달성', condition: (s) => s.level >= 5 },
];

export const TITLES = [
  { id: 'villager', label: '새싹 주민', minLevel: 1 },
  { id: 'helper', label: '든든한 도우미', minLevel: 2 },
  { id: 'explorer', label: '감정 탐험가', minLevel: 3 },
  { id: 'citizen', label: '모범 시민', minLevel: 4 },
  { id: 'hero', label: '위드 마을 히어로', minLevel: 6 },
];

export const STARTER_SHOP_ITEMS = [
  { name: '짝꿍·자리 선택권', category: 'privilege', price: 150, stock: 10, icon: '💺', description: '다음 자리 바꿀 때 원하는 자리를 먼저 골라요!' },
  { name: '자유시간 10분 쿠폰', category: 'coupon', price: 100, stock: 20, icon: '🎮', description: '쉬는/창체 시간에 즐겁게 자유시간을 써요.' },
  { name: '발표 패스권 (1회)', category: 'coupon', price: 120, stock: 10, icon: '🎟️', description: '한 번 쉬어가고 싶을 때 사용할 수 있어요.' },
  { name: '선생님 칭찬 편지', category: 'privilege', price: 80, stock: 15, icon: '💌', description: '선생님이 직접 써 주는 응원 카드!' },
  { name: '밀짚모자', category: 'avatar', price: 60, stock: 99, icon: '👒', description: '아바타가 쓸 수 있는 귀여운 여름 모자', avatarSlot: 'hat', avatarItemId: 'straw_hat' },
  { name: '왕관', category: 'avatar', price: 180, stock: 99, icon: '👑', description: '반짝반짝 빛나는 마을 왕관', avatarSlot: 'hat', avatarItemId: 'crown' },
  { name: '꽃핀', category: 'avatar', price: 50, stock: 99, icon: '🌼', description: '봄날 기분 나는 데이지 꽃핀', avatarSlot: 'hat', avatarItemId: 'flower' },
  { name: '아기 곰 펫', category: 'avatar', price: 140, stock: 99, icon: '🧸', description: '옆을 지켜주는 포근한 곰 친구', avatarSlot: 'pet', avatarItemId: 'bear' },
  { name: '별빛 토끼 펫', category: 'avatar', price: 160, stock: 99, icon: '🐰', description: '통통 튀는 귀여운 토끼 친구', avatarSlot: 'pet', avatarItemId: 'bunny' },
  { name: '노을 언덕 배경', category: 'avatar', price: 110, stock: 99, icon: '🌅', description: '따뜻한 복숭아빛 마을 배경', avatarSlot: 'bg', avatarItemId: 'sunset' },
  { name: '민트 숲 배경', category: 'avatar', price: 110, stock: 99, icon: '🌿', description: '상쾌한 연두빛 숲속 마을 배경', avatarSlot: 'bg', avatarItemId: 'mint' },
  // 칭호샵: 상품 이름이 곧 칭호가 돼요
  { name: '무지개 친구', category: 'title', price: 80, stock: 99, icon: '🌈', description: '누구와도 사이좋게 지내는 친구에게 어울려요.' },
  { name: '책벌레 박사', category: 'title', price: 120, stock: 99, icon: '📚', description: '책을 사랑하는 마음을 칭호로 뽐내요.' },
  { name: '번개 해결사', category: 'title', price: 150, stock: 99, icon: '⚡', description: '척척 문제를 해결하는 해결사!' },
  { name: '전설의 유니콘', category: 'title', price: 300, stock: 99, icon: '🦄', description: '아무나 가질 수 없는 반짝이는 칭호' },
  // 매점: 선생님이 직접 건네주는 실물 (재고가 줄어요)
  { name: '젤리 1봉지', category: 'snack', price: 30, stock: 20, icon: '🍬', description: '쉬는 시간에 받아 가요.' },
  { name: '막대사탕', category: 'snack', price: 20, stock: 30, icon: '🍭', description: '달콤한 막대사탕 1개' },
  { name: '예쁜 연필', category: 'snack', price: 40, stock: 15, icon: '✏️', description: '그림이 그려진 연필 1자루' },
  { name: '캐릭터 지우개', category: 'snack', price: 30, stock: 15, icon: '🧽', description: '귀여운 캐릭터 지우개 1개' },
  { name: '칭찬 스티커', category: 'snack', price: 15, stock: 40, icon: '⭐', description: '반짝이 스티커 1장' },
];

// 위드를 쓸 수 있는 가게 4곳 (학생·선생님 화면의 가게 구분)
export const SHOP_SECTIONS = [
  { id: 'title', label: '칭호샵', icon: '🏷️', categories: ['title'], desc: '위드로 특별한 칭호를 사서 내 이름 위에 달아요.' },
  { id: 'coupon', label: '쿠폰샵', icon: '🎟️', categories: ['coupon', 'privilege'], desc: '자유시간·자리 선택처럼 우리 반에서 쓰는 쿠폰과 특별권' },
  { id: 'snack', label: '매점', icon: '🍬', categories: ['snack'], desc: '간식·학용품을 사면 선생님이 직접 건네줘요.' },
  { id: 'avatar', label: '꾸미기 가게', icon: '👒', categories: ['avatar'], desc: '아바타 모자·펫·배경' },
];

export const SHOP_CATEGORIES = ['title', 'coupon', 'privilege', 'snack', 'avatar'];

export const SHOP_CATEGORY_LABELS = {
  title: '칭호',
  coupon: '쿠폰',
  privilege: '특별권',
  snack: '매점',
  avatar: '꾸미기',
};

export function shopSectionOf(category) {
  return SHOP_SECTIONS.find((s) => s.categories.includes(category)) || SHOP_SECTIONS[1];
}

// 칭호샵에서 산 칭호의 id (상품 id에서 만들어요)
export function shopTitleId(itemId) {
  return `shop:${itemId}`;
}

// 학생이 고를 수 있는 칭호 = 레벨로 열린 칭호 + 칭호샵에서 산 칭호
export function availableTitles(student, level) {
  const byLevel = TITLES.filter((t) => level >= t.minLevel).map((t) => ({ ...t, source: 'level' }));
  const bought = (student.ownedTitles || []).map((t) => ({ id: t.id, label: t.label, icon: t.icon || '🏷️', source: 'shop' }));
  return [...byLevel, ...bought];
}

export function resolveTitleLabel(student) {
  const bought = (student.ownedTitles || []).find((t) => t.id === student.selectedTitleId);
  if (bought) return bought.label;
  return (TITLES.find((t) => t.id === student.selectedTitleId) || TITLES[0]).label;
}

export function xpNeededForLevel(level) {
  return 50 + (Math.max(1, level) - 1) * 20;
}

export function computeLevelFromXp(totalXp) {
  let xp = Math.max(0, Math.floor(totalXp || 0));
  let level = 1;
  while (true) {
    const need = xpNeededForLevel(level);
    if (xp >= need) {
      xp -= need;
      level += 1;
    } else {
      return { level, currentXp: xp, neededXp: need, totalXp: Math.max(0, Math.floor(totalXp || 0)) };
    }
  }
}

/* ---------- 내가 직접 쓰는 감정 ----------
   일기의 emotions 칸에는 기본 감정 id('happy')나
   직접 쓴 감정 'custom:<이모티콘>:<감정 이름>'이 들어갑니다.
   이모티콘을 고른 묶음(좋은/보통/힘든)이 그 감정의 성격이 되어,
   '힘든 감정 3회 연속' 알림에도 똑같이 쓰입니다. */
export const CUSTOM_EMOTION_EMOJIS = {
  positive: ['😄', '🥰', '😎', '🤩', '😆', '🤗', '😇', '🥹', '💪', '✨'],
  neutral: ['🙂', '😐', '🫤', '😶', '🤨', '😮', '🥱', '🤔', '😵‍💫', '🫠'],
  negative: ['😢', '😭', '😤', '😣', '😖', '😞', '😟', '😳', '🥺', '💔'],
};
export const CUSTOM_EMOTION_COLORS = { positive: '#FFF0B8', neutral: '#E6E8F2', negative: '#D7E3F4' };
export const CUSTOM_EMOTION_MAX_LABEL = 8;

function customEmotionPolarity(emoji) {
  for (const [polarity, list] of Object.entries(CUSTOM_EMOTION_EMOJIS)) if (list.includes(emoji)) return polarity;
  return null;
}

export function makeCustomEmotion(emoji, label) {
  const clean = String(label || '').replace(/[:\n\r\t<>]/g, '').trim().slice(0, CUSTOM_EMOTION_MAX_LABEL);
  if (!clean || !customEmotionPolarity(emoji)) return null;
  return `custom:${emoji}:${clean}`;
}

/** 감정 id 하나를 화면에 쓸 정보로 바꿉니다. 모르는 id도 깨지지 않게 돌려줍니다. */
export function resolveEmotion(token, preset) {
  const found = preset?.emotions?.find((e) => e.id === token);
  if (found) return found;
  const all = Object.values(GRADE_PRESETS).flatMap((p) => p.emotions);
  const other = all.find((e) => e.id === token);
  if (other) return other;
  if (typeof token === 'string' && token.startsWith('custom:')) {
    const [, emoji, ...rest] = token.split(':');
    const polarity = customEmotionPolarity(emoji) || 'neutral';
    return { id: token, label: rest.join(':'), emoji, polarity, color: CUSTOM_EMOTION_COLORS[polarity], custom: true };
  }
  return { id: String(token), label: String(token), emoji: '🙂', polarity: 'neutral', color: '#E6E8F2' };
}

export function isNegativeEmotion(token, preset) {
  return resolveEmotion(token, preset).polarity === 'negative';
}

/** 학생이 보낸 감정 목록을 검사해 저장할 수 있는 것만 남깁니다(최대 3개). */
export function normalizeDiaryEmotions(list, preset) {
  const ids = new Set(Object.values(GRADE_PRESETS).flatMap((p) => p.emotions.map((e) => e.id)));
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    let token = null;
    if (typeof raw === 'string' && ids.has(raw)) token = raw;
    else if (typeof raw === 'string' && raw.startsWith('custom:')) {
      const [, emoji, ...rest] = raw.split(':');
      token = makeCustomEmotion(emoji, rest.join(':'));
    } else if (raw && typeof raw === 'object') token = makeCustomEmotion(raw.emoji, raw.label);
    if (token && !out.includes(token)) out.push(token);
    if (out.length >= 3) break;
  }
  return out;
}
