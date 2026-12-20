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
      '오늘 무슨 일 때문에 어떤 기분이 들었나요?',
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
      { title: '가게 도우미', description: '우리 반 가게에서 친구가 산 물건을 건네줘요.', salary: 50, baseXp: 10, capacity: 1, icon: '🧺', kind: 'merchant' },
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
      { title: '매점 상인', description: '우리 반 매점·쿠폰 가게를 열고 친구들의 주문을 처리해요.', salary: 90, baseXp: 10, capacity: 1, icon: '🏪', kind: 'merchant' },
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
      { title: '매점 상인', description: '우리 반 매점·쿠폰 가게를 열고 친구들의 주문을 처리해요.', salary: 120, baseXp: 12, capacity: 1, icon: '🏪', kind: 'merchant' },
    ],
  },
};

/* =====================================================================
   1인1역 업무 유형 & 역할 도감 (v1.4)
   - 업무 유형(kind)이 학생의 '내 업무' 화면 모양을 정해요.
   - 역할 도감에서 고르면 설명·할 일 목록이 자동으로 채워져서, 매번 적을 필요가 없어요.
   - 예전에 만든 역할도 이름이 도감과 같으면 같은 업무 화면을 써요.
   ===================================================================== */

export const WORK_KINDS = {
  basic: { id: 'basic', label: '기본 업무', icon: '📋', desc: '할 일 체크리스트를 보고 "다 했어요"로 선생님께 보고해요.' },
  merchant: { id: 'merchant', label: '상인 · 가게 계산대', icon: '🏪', desc: '친구들의 매점·쿠폰 주문을 받아 승인하고, 산 물건을 건네줘요.' },
  banker: { id: 'banker', label: '은행원 · 은행 창구', icon: '🏦', desc: '반 전체 저축 현황과 이자율을 확인해요. 친구 한 명 한 명의 잔액은 보이지 않아요.' },
  treasurer: { id: 'treasurer', label: '국세청 · 공동기금 장부', icon: '📊', desc: '세금으로 모인 공동기금과 목표, 정산 기록을 확인해요.' },
  paymaster: { id: 'paymaster', label: '위드 지급 담당 · 지급 창구', icon: '💰', desc: '선생님이 정한 한도 안에서 친구에게 위드를 주고, 제출된 과제를 확인해 보상을 줘요. 한 일은 모두 선생님께 기록으로 남아요.' },
};

export const DEFAULT_ROLE_TASK = '오늘 맡은 일을 끝까지 했어요';

// group: 가게·경제 / 교실 돌봄 / 학습·소통
export const ROLE_CATALOG = [
  // 가게·경제
  { key: 'shop_merchant', group: 'economy', title: '매점 상인', icon: '🏪', kind: 'merchant', description: '우리 반 매점·쿠폰 가게를 열고 친구들의 주문을 처리해요.', tasks: ['가게 주문 확인하고 처리하기', '승인한 물건 친구에게 건네주기', '다 떨어져 가는 물건 선생님께 알리기'] },
  { key: 'shop_helper', group: 'economy', title: '가게 도우미', icon: '🧺', kind: 'merchant', description: '우리 반 가게에서 친구가 산 물건을 건네줘요.', tasks: ['가게 주문 확인하기', '산 물건 친구에게 건네주기'] },
  { key: 'coupon_keeper', group: 'economy', title: '쿠폰 가게 주인', icon: '🎟️', kind: 'merchant', description: '쿠폰·특별권 주문을 받아 처리해요.', tasks: ['쿠폰 주문 확인하고 처리하기', '쿠폰 쓰는 날 친구에게 알려 주기'] },
  { key: 'banker', group: 'economy', title: '은행원', icon: '🏦', kind: 'banker', description: '위드 통장과 저축 확인을 돕고 경제 소식을 전해요.', tasks: ['반 저축 현황 확인하기', '이자 받는 날 친구들에게 알리기', '경제 소식 한 가지 전하기'] },
  { key: 'paymaster', group: 'economy', title: '위드 지급 관리자', icon: '💰', kind: 'paymaster', description: '칭찬받을 일을 한 친구에게 위드를 주고, 그 이유를 꼭 적어요.', tasks: ['칭찬할 친구 찾기', '이유를 적고 위드 주기', '오늘 준 위드 선생님께 알리기'] },
  { key: 'task_checker', group: 'economy', title: '과제 확인 관리자', icon: '📝', kind: 'paymaster', description: '친구들이 낸 과제를 확인하고 완료되면 보상 위드를 줘요.', tasks: ['제출된 과제 확인하기', '다 한 과제는 완료 확인하기', '덜 된 과제는 돌려보내며 한마디 하기'] },
  { key: 'treasurer', group: 'economy', title: '국세청장', icon: '📊', kind: 'treasurer', description: '공동기금 현황을 확인하고 예산 사용을 기록해요.', tasks: ['공동기금 금액 확인하기', '목표까지 남은 위드 알리기', '이번 주 세금 기록 살펴보기'] },
  // 교실 돌봄
  { key: 'board', group: 'care', title: '칠판 도우미', icon: '🧽', kind: 'basic', description: '수업이 끝나면 칠판을 깨끗하게 지워요.', tasks: ['쉬는 시간마다 칠판 지우기', '분필·보드마커 정리하기'] },
  { key: 'milk', group: 'care', title: '우유 도우미', icon: '🥛', kind: 'basic', description: '우유와 간식을 친구들에게 나눠 줘요.', tasks: ['우유 받아 오기', '친구들에게 나눠 주기', '빈 상자 정리하기'] },
  { key: 'books_low', group: 'care', title: '책장 지킴이', icon: '📚', kind: 'basic', description: '읽은 책을 제자리에 정리해요.', tasks: ['책장 줄 맞추기', '제자리에 없는 책 꽂기'] },
  { key: 'plants', group: 'care', title: '꽃·물 도우미', icon: '🌷', kind: 'basic', description: '교실 화분에 물을 주고 돌봐 줘요.', tasks: ['화분 흙이 말랐는지 보기', '물 주기', '시든 잎 떼어 주기'] },
  { key: 'clean', group: 'care', title: '환경 미화원', icon: '🧹', kind: 'basic', description: '교실 바닥과 쓰레기통을 깔끔하게 관리해요.', tasks: ['교실 바닥 쓰레기 줍기', '쓰레기통 주변 정리하기', '청소 도구 제자리 두기'] },
  { key: 'recycle', group: 'care', title: '환경 관리자', icon: '♻️', kind: 'basic', description: '분리수거와 교실 위생 상태를 점검해요.', tasks: ['분리수거함 확인하기', '잘못 버린 쓰레기 다시 나누기', '창문 열어 환기하기'] },
  { key: 'energy', group: 'care', title: '에너지 지킴이', icon: '💡', kind: 'basic', description: '쉬는 시간 불·냉난방 절약을 챙겨요.', tasks: ['이동 수업 때 불 끄기', '냉난방기 켜짐 확인하기', '하교 때 전기 끄기'] },
  { key: 'library', group: 'care', title: '도서 사서', icon: '📖', kind: 'basic', description: '학급 문고 대출·반납과 정리를 맡아요.', tasks: ['빌려 간 책 기록하기', '반납된 책 꽂기', '학급 문고 정리하기'] },
  { key: 'lunch', group: 'care', title: '급식·질서 위원', icon: '🍱', kind: 'basic', description: '급식실 이동과 정리 정돈을 도와요.', tasks: ['급식 줄 정리하기', '식판 반납 확인하기'] },
  { key: 'it', group: 'care', title: '미디어·IT 매니저', icon: '💻', kind: 'basic', description: '태블릿 충전함과 전자칠판 준비를 챙겨요.', tasks: ['태블릿 충전함에 꽂기', '전자칠판 켜고 끄기', '충전기 줄 정리하기'] },
  // 학습·소통
  { key: 'line', group: 'talk', title: '줄서기 리더', icon: '🐥', kind: 'basic', description: '이동할 때 친구들과 예쁘게 줄을 서요.', tasks: ['이동 전에 줄 세우기', '맨 앞에서 길 안내하기'] },
  { key: 'notice', group: 'talk', title: '안내·알림장 매니저', icon: '📢', kind: 'basic', description: '중요한 공지와 준비물을 빠짐없이 안내해요.', tasks: ['오늘 알림장 칠판에 쓰기', '내일 준비물 알려 주기'] },
  { key: 'welcome', group: 'talk', title: '우정·환영 도우미', icon: '💌', kind: 'basic', description: '아프거나 도움이 필요한 친구를 챙겨요.', tasks: ['결석한 친구 자리 챙기기', '혼자 있는 친구에게 먼저 말 걸기'] },
  { key: 'reporter', group: 'talk', title: '학급 기자', icon: '📰', kind: 'basic', description: '우리 반 소식과 협동 미션 진행 상황을 정리해요.', tasks: ['오늘 우리 반 소식 한 가지 찾기', '미션 진행 상황 알리기'] },
  { key: 'mediator', group: 'talk', title: '갈등 중재자', icon: '🤝', kind: 'basic', description: '친구 간 작은 다툼을 경청하고 대화로 풀어줘요.', tasks: ['다툰 친구 이야기 끝까지 듣기', '선생님께 알려야 할 일 전하기'] },
  { key: 'homework', group: 'talk', title: '숙제 확인 도우미', icon: '✅', kind: 'basic', description: '숙제·과제 제출을 확인하고 모아 줘요.', tasks: ['숙제 걷기', '안 낸 친구 선생님께 알리기'] },
  { key: 'attendance', group: 'talk', title: '출석 도우미', icon: '🙋', kind: 'basic', description: '아침에 친구들이 다 왔는지 확인해요.', tasks: ['아침 출석 확인하기', '늦은 친구 선생님께 알리기'] },
];

export const ROLE_CATALOG_GROUPS = [
  { id: 'economy', label: '가게·경제', icon: '💰' },
  { id: 'care', label: '교실 돌봄', icon: '🧹' },
  { id: 'talk', label: '학습·소통', icon: '📣' },
];

// 역할의 업무 유형·할 일 목록 (따로 적지 않았으면 도감에서 이름으로 찾아 채워요)
export function resolveRoleWork(role) {
  if (!role) return null;
  const match = ROLE_CATALOG.find((c) => c.title === role.title);
  const kind = WORK_KINDS[role.kind] ? role.kind : match ? match.kind : 'basic';
  const own = Array.isArray(role.tasks) ? role.tasks.map((t) => String(t).trim()).filter(Boolean) : [];
  const tasks = own.length ? own : match ? match.tasks : [DEFAULT_ROLE_TASK];
  return { ...role, kind, tasks };
}

export const TITLE_PROPOSAL_ICONS = ['🌟', '🌈', '🔥', '🍀', '🦄', '🐉', '🎨', '🎵', '⚽', '📚', '🧠', '💎', '🚀', '🌸', '🛡️', '👑'];

// SEL 5대 역량(CASEL)과 이어져요: 자기인식 · 자기관리 · 사회적 인식(공감·배려) · 관계 기술(협력) · 책임 있는 의사결정(책임감) + 도전(성장 마음가짐)
export const SEL_TAGS = [
  { id: 'aware', label: '자기인식', color: '#FBE3C8', emoji: '🔎', casel: '자기인식' },
  { id: 'self', label: '자기관리', color: '#B8E0D2', emoji: '🌱', casel: '자기관리' },
  { id: 'empathy', label: '공감·배려', color: '#FFD6E0', emoji: '💗', casel: '사회적 인식' },
  { id: 'collab', label: '협력', color: '#BFD7EA', emoji: '🤝', casel: '관계 기술' },
  { id: 'responsibility', label: '책임감', color: '#DEC7F2', emoji: '🛡️', casel: '책임 있는 의사결정' },
  { id: 'challenge', label: '도전', color: '#FFE599', emoji: '🚀', casel: '성장 마음가짐' },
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

// ---------- 꾸미기 가게 아이템 목록 (v1.5) ----------
// 그림은 public/js/avatars.js가 id로 그려요. 새 아이템을 넣을 때는 두 곳을 함께 고쳐 주세요.
// slot: hat(머리) · face(얼굴) · pet(펫) · bg(배경)
export const AVATAR_SLOTS = [
  { id: 'hat', label: '머리 장식', icon: '👒' },
  { id: 'face', label: '얼굴 장식', icon: '👓' },
  { id: 'pet', label: '함께하는 펫', icon: '🐾' },
  { id: 'bg', label: '배경', icon: '🖼️' },
];

export const AVATAR_ITEMS = [
  // 머리 장식
  { id: 'sprout', slot: 'hat', name: '머리 새싹', icon: '🌱', price: 40, description: '머리 위에 쏙 돋아난 귀여운 새싹' },
  { id: 'flower', slot: 'hat', name: '꽃핀', icon: '🌼', price: 50, description: '봄날 기분 나는 데이지 꽃핀' },
  { id: 'ribbon', slot: 'hat', name: '리본 핀', icon: '🎀', price: 50, description: '분홍빛 리본으로 한껏 멋 부리기' },
  { id: 'straw_hat', slot: 'hat', name: '밀짚모자', icon: '👒', price: 60, description: '아바타가 쓸 수 있는 귀여운 여름 모자' },
  { id: 'beanie', slot: 'hat', name: '털모자', icon: '🧶', price: 70, description: '방울 달린 포근한 겨울 털모자' },
  { id: 'cap', slot: 'hat', name: '야구모자', icon: '🧢', price: 70, description: '활발한 친구에게 어울리는 빨간 모자' },
  { id: 'party_hat', slot: 'hat', name: '고깔 파티모자', icon: '🥳', price: 80, description: '생일이나 축하하는 날 딱!' },
  { id: 'chef_hat', slot: 'hat', name: '요리사 모자', icon: '🍳', price: 100, description: '폭신폭신 하얀 요리사 모자' },
  { id: 'headphones', slot: 'hat', name: '헤드폰', icon: '🎧', price: 120, description: '음악을 사랑하는 친구의 보라색 헤드폰' },
  { id: 'santa_hat', slot: 'hat', name: '산타 모자', icon: '🎅', price: 120, description: '선물을 나눠 주는 산타 모자' },
  { id: 'grad_cap', slot: 'hat', name: '학사모', icon: '🎓', price: 150, description: '공부 박사에게 어울리는 학사모' },
  { id: 'crown', slot: 'hat', name: '왕관', icon: '👑', price: 180, description: '반짝반짝 빛나는 마을 왕관' },
  { id: 'wizard_hat', slot: 'hat', name: '마법사 모자', icon: '🪄', price: 200, description: '별이 박힌 신비한 마법사 모자' },
  { id: 'halo', slot: 'hat', name: '천사 고리', icon: '😇', price: 220, description: '머리 위에 떠 있는 황금빛 고리' },
  // 얼굴 장식
  { id: 'bandaid', slot: 'face', name: '씩씩 밴드', icon: '🩹', price: 30, description: '넘어져도 씩씩한 친구의 반창고' },
  { id: 'star_sticker', slot: 'face', name: '반짝 별 스티커', icon: '✨', price: 40, description: '눈가에 붙이는 반짝 별 스티커' },
  { id: 'blush_hearts', slot: 'face', name: '하트 볼터치', icon: '💗', price: 50, description: '볼에 하트가 몽글몽글' },
  { id: 'round_glasses', slot: 'face', name: '동그란 안경', icon: '👓', price: 60, description: '똑똑해 보이는 동그란 안경' },
  { id: 'mustache', slot: 'face', name: '멋쟁이 콧수염', icon: '🥸', price: 70, description: '웃음이 터지는 멋쟁이 콧수염' },
  { id: 'sunglasses', slot: 'face', name: '선글라스', icon: '🕶️', price: 90, description: '햇빛도 문제없는 멋진 선글라스' },
  { id: 'heart_glasses', slot: 'face', name: '하트 안경', icon: '💖', price: 110, description: '사랑이 넘치는 하트 모양 안경' },
  { id: 'star_glasses', slot: 'face', name: '별 안경', icon: '⭐', price: 110, description: '무대 위 스타처럼 반짝이는 안경' },
  // 함께하는 펫
  { id: 'chick_pet', slot: 'pet', name: '삐약이 펫', icon: '🐥', price: 100, description: '졸졸 따라오는 노란 병아리' },
  { id: 'butterfly', slot: 'pet', name: '나비 펫', icon: '🦋', price: 100, description: '팔랑팔랑 곁을 맴도는 나비' },
  { id: 'hamster', slot: 'pet', name: '햄스터 펫', icon: '🐹', price: 120, description: '볼이 통통한 햄스터 친구' },
  { id: 'turtle', slot: 'pet', name: '거북이 펫', icon: '🐢', price: 120, description: '느려도 끝까지 가는 거북이' },
  { id: 'bear', slot: 'pet', name: '아기 곰 펫', icon: '🧸', price: 140, description: '옆을 지켜주는 포근한 곰 친구' },
  { id: 'kitty', slot: 'pet', name: '아기 고양이 펫', icon: '🐱', price: 140, description: '야옹! 새침한 아기 고양이' },
  { id: 'puppy', slot: 'pet', name: '강아지 펫', icon: '🐶', price: 140, description: '꼬리를 흔드는 다정한 강아지' },
  { id: 'octopus', slot: 'pet', name: '문어 펫', icon: '🐙', price: 150, description: '다리가 여덟 개라 뭐든 척척' },
  { id: 'bunny', slot: 'pet', name: '별빛 토끼 펫', icon: '🐰', price: 160, description: '통통 튀는 귀여운 토끼 친구' },
  { id: 'penguin', slot: 'pet', name: '펭귄 펫', icon: '🐧', price: 160, description: '뒤뚱뒤뚱 남극에서 온 친구' },
  { id: 'dino', slot: 'pet', name: '아기 공룡 펫', icon: '🦖', price: 220, description: '크앙! 용감한 아기 공룡' },
  { id: 'unicorn', slot: 'pet', name: '유니콘 펫', icon: '🦄', price: 300, description: '무지갯빛 갈기의 전설 속 친구' },
  { id: 'dragon', slot: 'pet', name: '아기 용 펫', icon: '🐉', price: 350, description: '마을을 지키는 아기 용' },
  // 배경 (크림 배경은 처음부터 무료)
  { id: 'sky', slot: 'bg', name: '뭉게구름 하늘', icon: '☁️', price: 110, description: '파란 하늘에 뭉게구름이 둥실' },
  { id: 'mint', slot: 'bg', name: '민트 숲 배경', icon: '🌿', price: 110, description: '상쾌한 연두빛 숲속 마을 배경' },
  { id: 'sunset', slot: 'bg', name: '노을 언덕 배경', icon: '🌅', price: 110, description: '따뜻한 복숭아빛 마을 배경' },
  { id: 'lavender', slot: 'bg', name: '라벤더 꿈 배경', icon: '💜', price: 110, description: '보랏빛 꿈속처럼 포근한 배경' },
  { id: 'ocean', slot: 'bg', name: '푸른 바다 배경', icon: '🌊', price: 140, description: '찰랑이는 파도가 있는 바다' },
  { id: 'sakura', slot: 'bg', name: '벚꽃 배경', icon: '🌸', price: 150, description: '꽃잎이 흩날리는 봄날' },
  { id: 'snow', slot: 'bg', name: '눈 오는 날 배경', icon: '❄️', price: 150, description: '소복소복 눈이 내려요' },
  { id: 'candy', slot: 'bg', name: '사탕 나라 배경', icon: '🍭', price: 160, description: '달콤한 줄무늬 사탕 나라' },
  { id: 'night', slot: 'bg', name: '밤하늘 배경', icon: '🌙', price: 180, description: '달과 별이 반짝이는 밤' },
  { id: 'rainbow', slot: 'bg', name: '무지개 배경', icon: '🌈', price: 200, description: '일곱 빛깔 무지개가 떴어요' },
  { id: 'space', slot: 'bg', name: '우주 배경', icon: '🪐', price: 250, description: '행성이 떠 있는 우주 여행' },
  { id: 'gold', slot: 'bg', name: '황금 배경', icon: '🏆', price: 300, description: '최고의 친구만 가질 수 있는 황금빛' },
];

// 꾸미기 아이템이 늘어나면 이 숫자를 올려 주세요: 예전 학급 가게에도 새 아이템이 한 번 채워져요
export const AVATAR_CATALOG_VERSION = 2;

export function findAvatarItem(id) {
  return AVATAR_ITEMS.find((a) => a.id === id) || null;
}

export function avatarShopItem(a) {
  return {
    name: a.name,
    category: 'avatar',
    price: a.price,
    stock: 99,
    icon: a.icon,
    description: a.description,
    avatarSlot: a.slot,
    avatarItemId: a.id,
  };
}

function avatarShopItems() {
  return AVATAR_ITEMS.map(avatarShopItem);
}

export const STARTER_SHOP_ITEMS = [
  { name: '짝꿍·자리 선택권', category: 'privilege', price: 150, stock: 10, icon: '💺', description: '다음 자리 바꿀 때 원하는 자리를 먼저 골라요!' },
  { name: '자유시간 10분 쿠폰', category: 'coupon', price: 100, stock: 20, icon: '🎮', description: '쉬는/창체 시간에 즐겁게 자유시간을 써요.' },
  { name: '발표 패스권 (1회)', category: 'coupon', price: 120, stock: 10, icon: '🎟️', description: '한 번 쉬어가고 싶을 때 사용할 수 있어요.' },
  { name: '선생님 칭찬 편지', category: 'privilege', price: 80, stock: 15, icon: '💌', description: '선생님이 직접 써 주는 응원 카드!' },
  // 꾸미기 가게 상품은 아래 AVATAR_ITEMS 목록에서 자동으로 만들어져요
  ...avatarShopItems(),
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
  { id: 'avatar', label: '꾸미기 가게', icon: '👒', categories: ['avatar'], desc: '아바타 머리 장식·얼굴 장식·펫·배경' },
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
