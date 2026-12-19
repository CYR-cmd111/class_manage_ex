'use strict';

// 학년군별(초등 저/중/고) UI · 용어 · 감정 · 경제 기본 프리셋
const GRADE_PRESETS = {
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

const SEL_TAGS = [
  { id: 'self', label: '자기관리', color: '#B8E0D2', emoji: '🌱' },
  { id: 'empathy', label: '공감·배려', color: '#FFD6E0', emoji: '💗' },
  { id: 'collab', label: '협력', color: '#BFD7EA', emoji: '🤝' },
  { id: 'challenge', label: '도전', color: '#FFE599', emoji: '🚀' },
  { id: 'responsibility', label: '책임감', color: '#DEC7F2', emoji: '🛡️' },
];

const EMPATHY_STICKERS = ['💛', '🤗', '👍', '🌟', '🍀', '👏'];

const BADGES = [
  { id: 'first_diary', name: '첫 마음 기록', icon: '📝', desc: '감정일기를 처음 작성했어요', condition: (s, stats) => stats.diaryCount >= 1 },
  { id: 'streak_3', name: '꾸준한 새싹', icon: '🌿', desc: '감정일기 3일 연속 작성', condition: (s) => s.streakCount >= 3 },
  { id: 'streak_7', name: '감정 탐험가', icon: '🧭', desc: '감정일기 7일 연속 작성', condition: (s) => s.streakCount >= 7 },
  { id: 'role_star', name: '성실한 직업인', icon: '🏅', desc: '1인 1역 수행 체크 5회 이상', condition: (s, stats) => stats.roleChecksDone >= 5 },
  { id: 'saver', name: '알뜰 저축왕', icon: '🐷', desc: '위드 저금/예금 보유', condition: (s) => (s.savingsBalance || 0) >= 50 },
  { id: 'level_3', name: '마을 주민', icon: '🏡', desc: 'Lv.3 달성', condition: (s) => s.level >= 3 },
  { id: 'level_5', name: '반짝이는 리더', icon: '👑', desc: 'Lv.5 달성', condition: (s) => s.level >= 5 },
];

const TITLES = [
  { id: 'villager', label: '새싹 주민', minLevel: 1 },
  { id: 'helper', label: '든든한 도우미', minLevel: 2 },
  { id: 'explorer', label: '감정 탐험가', minLevel: 3 },
  { id: 'citizen', label: '모범 시민', minLevel: 4 },
  { id: 'hero', label: '위드 마을 히어로', minLevel: 6 },
];

const STARTER_SHOP_ITEMS = [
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
];

// Lv.1->2: 50 XP, 이후 레벨마다 +20 XP 증가 (50, 70, 90, 110...)
function xpNeededForLevel(level) {
  return 50 + (Math.max(1, level) - 1) * 20;
}

function computeLevelFromXp(totalXp) {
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

module.exports = {
  GRADE_PRESETS,
  SEL_TAGS,
  EMPATHY_STICKERS,
  BADGES,
  TITLES,
  STARTER_SHOP_ITEMS,
  xpNeededForLevel,
  computeLevelFromXp,
};
