// 예시(체험용) 학급: 저학년 1학년 1반 · 고학년 5학년 1반
// (중학년 3학년 2반은 처음 실행할 때 따로 만들어져요)
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
//
// ctx = { genId(prefix), secret(pin) → 학생에 붙일 비밀번호 칸 ({ passwordHash } 또는 { pin }) }

import { GRADE_PRESETS, STARTER_SHOP_ITEMS, computeLevelFromXp, resolveRoleWork, demoLook } from './localPresets.js';
import { localDate, ensureAdvancedTables } from './advancedFeatures.js';

export const DEMO_TEACHER_ID = 'tch_demo';

// 첫 화면 '예시 화면 둘러보기'에서 쓰는 학년군별 예시 학급 코드
export const DEMO_CLASS_CODES = { low: 'with-1-1', mid: 'with-3-2', high: 'with-5-1' };

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDate(d);
}

const DEMO_BANDS = {
  low: {
    id: 'cls_demo_1_1',
    className: '1학년 1반 새싹 마을',
    classCode: 'with-1-1',
    payDayLabel: '금요일',
    classFund: 20,
    classFundGoal: 300,
    classFundReward: '다 함께 풍선 놀이 🎈',
    missionGoalXp: 600,
    missionTitle: '새싹 마을 꽃밭 가꾸기',
    todayNotice: '오늘의 미션: 친구에게 "고마워" 말하기!',
    students: [
      { num: 1, name: '김하은', species: 'bunny', bodyColor: '#FFE0EB', xp: 60, balance: 120, savings: 0, roleIdx: 0, hat: 'flower', pet: null, bg: 'cream', owned: ['flower'] },
      { num: 2, name: '서지호', species: 'bear', bodyColor: '#EBD4BE', xp: 45, balance: 90, savings: 0, roleIdx: 1, hat: null, pet: null, bg: 'cream', owned: [] },
      { num: 3, name: '이도현', species: 'chick', bodyColor: '#FFF3B0', xp: 80, balance: 150, savings: 0, roleIdx: 2, hat: 'straw_hat', pet: null, bg: 'cream', owned: ['straw_hat'] },
      { num: 4, name: '박소율', species: 'cat', bodyColor: '#E8DEF8', xp: 35, balance: 70, savings: 0, roleIdx: 3, hat: null, pet: 'bunny', bg: 'cream', owned: ['bunny'] },
      { num: 5, name: '최윤우', species: 'shiba', bodyColor: '#FFE8B6', xp: 55, balance: 110, savings: 0, roleIdx: 4, hat: null, pet: null, bg: 'cream', owned: [] },
      { num: 6, name: '한예린', species: 'frog', bodyColor: '#D6F0D8', xp: 95, balance: 180, savings: 0, roleIdx: 5, hat: 'crown', pet: null, bg: 'mint', owned: ['crown', 'mint'] },
    ],
    diaries: [
      { stu: 1, d: 1, emotions: ['happy'], intensity: 3, content: '친구랑 그네를 탔어요. 신났어요!', sticker: '🌟', reply: '하은이 웃는 얼굴이 보기 좋아요!' },
      { stu: 1, d: 0, emotions: ['calm'], intensity: 2, content: '그림책을 읽었어요.', sticker: null, reply: null },
      { stu: 2, d: 0, emotions: ['excited'], intensity: 3, content: '우유를 친구들한테 나눠 줬어요!', sticker: '👍', reply: '우유 도우미 최고!' },
      { stu: 4, d: 1, emotions: ['sad'], intensity: 3, content: '연필을 잃어버려서 속상했어요.', sticker: '🤗', reply: '같이 찾아보자!' },
      { stu: 4, d: 0, emotions: ['scared'], intensity: 3, content: '받아쓰기가 무서워요.', needHelp: true, sticker: null, reply: null },
      { stu: 6, d: 0, emotions: ['happy', 'excited'], intensity: 3, content: '왕관을 썼어요!', sticker: null, reply: null },
    ],
    pending: { stu: 3, category: 'snack' },
    report: { stu: 5 },
  },
  high: {
    id: 'cls_demo_5_1',
    className: '5학년 1반 별빛 마을',
    classCode: 'with-5-1',
    payDayLabel: '금요일',
    enableBank: true,
    classFund: 180,
    classFundGoal: 800,
    classFundReward: '학급 영화의 날 🎬',
    missionGoalXp: 2000,
    missionTitle: '별빛 원정대 레벨업',
    todayNotice: '이번 주 목표: 저축 참여율 80% 달성!',
    students: [
      { num: 1, name: '정시우', species: 'fox', bodyColor: '#FFD1B3', xp: 260, balance: 340, savings: 150, roleIdx: 0, hat: 'crown', pet: null, bg: 'sunset', owned: ['crown', 'sunset'] },
      { num: 2, name: '오하린', species: 'cat', bodyColor: '#E8DEF8', xp: 310, balance: 280, savings: 220, roleIdx: 1, hat: null, pet: 'bunny', bg: 'mint', owned: ['bunny', 'mint'] },
      { num: 3, name: '장민서', species: 'panda', bodyColor: '#EEF2F5', xp: 190, balance: 210, savings: 60, roleIdx: 2, hat: null, pet: null, bg: 'cream', owned: [] },
      { num: 4, name: '윤서준', species: 'bear', bodyColor: '#EBD4BE', xp: 140, balance: 160, savings: 0, roleIdx: 3, hat: 'straw_hat', pet: null, bg: 'cream', owned: ['straw_hat'] },
      { num: 5, name: '임채아', species: 'bunny', bodyColor: '#FFE0EB', xp: 230, balance: 300, savings: 120, roleIdx: 4, hat: 'flower', pet: 'bear', bg: 'cream', owned: ['flower', 'bear'] },
      { num: 6, name: '강도하', species: 'shiba', bodyColor: '#FFE8B6', xp: 120, balance: 140, savings: 30, roleIdx: 5, hat: null, pet: null, bg: 'cream', owned: [] },
      { num: 7, name: '신유나', species: 'chick', bodyColor: '#FFF3B0', xp: 280, balance: 260, savings: 180, roleIdx: 6, hat: null, pet: 'bear', bg: 'mint', owned: ['bear', 'mint'] },
      { num: 8, name: '배준혁', species: 'frog', bodyColor: '#D6F0D8', xp: 170, balance: 190, savings: 40, roleIdx: 2, hat: null, pet: null, bg: 'cream', owned: [] },
    ],
    diaries: [
      { stu: 1, d: 1, emotions: ['proud'], intensity: 4, content: '은행원으로 저축 현황을 발표했는데 다들 잘 들어 줬다.', sticker: '👏', reply: '설명이 정말 깔끔했어요!' },
      { stu: 2, d: 0, emotions: ['grateful', 'calm'], intensity: 3, content: '모둠 친구들이 내 의견을 존중해 줘서 고마웠다.', sticker: null, reply: null },
      { stu: 4, d: 2, emotions: ['anxious'], intensity: 4, content: '수행평가가 다가와서 불안하다.', sticker: '🤗', reply: '준비한 만큼 잘할 거예요.' },
      { stu: 4, d: 1, emotions: ['exhausted'], intensity: 4, content: '학원 숙제가 너무 많아서 지친다.', sticker: null, reply: null },
      { stu: 4, d: 0, emotions: ['upset', 'anxious'], intensity: 5, content: '친구와 오해가 생겼는데 어떻게 풀어야 할지 모르겠다.', needHelp: true, sticker: null, reply: null },
      { stu: 7, d: 0, emotions: ['flutter'], intensity: 4, content: '매점에 새 물건이 들어와서 설렌다!', sticker: '🌟', reply: '상인 일도 화이팅!' },
    ],
    pending: { stu: 3, category: 'snack' },
    report: { stu: 3 },
    proposal: { stu: 5, label: '갈등 해결사', icon: '🛡️', reason: '친구 사이를 잘 풀어 주는 친구에게' },
  },
};

function seedBand(db, ctx, band) {
  const def = DEMO_BANDS[band];
  const preset = GRADE_PRESETS[band];
  const classroomId = def.id;
  const now = new Date().toISOString();
  db.classrooms.push({
    id: classroomId,
    teacherId: DEMO_TEACHER_ID,
    className: def.className,
    classCode: def.classCode,
    gradeBand: band,
    currencyName: '위드',
    payCycle: 'weekly',
    payDayLabel: def.payDayLabel,
    taxRate: preset.defaultTaxRate,
    enableTax: preset.enableTaxByDefault,
    enableBank: def.enableBank ?? preset.enableBankByDefault,
    bankInterestRate: 5,
    diaryRewardXp: 10,
    diaryStreakBonusXp: 20,
    allowStudentPinChange: true,
    classFund: def.classFund,
    classFundGoal: def.classFundGoal,
    classFundReward: def.classFundReward,
    missionGoalXp: def.missionGoalXp,
    missionTitle: def.missionTitle,
    todayNotice: def.todayNotice,
    shopSectionsSeeded: true,
    createdAt: now,
  });
  const roles = preset.starterRoles.map((r) => ({ id: ctx.genId('role'), classroomId, ...r, isActive: true }));
  db.roles.push(...roles);
  const items = STARTER_SHOP_ITEMS.map((it) => ({ id: ctx.genId('item'), classroomId, ...it, isActive: true }));
  db.shopItems.push(...items);

  const ids = {};
  def.students.forEach((ds) => {
    const id = ctx.genId('stu');
    ids[ds.num] = id;
    const role = roles[ds.roleIdx % roles.length];
    db.students.push({
      id,
      classroomId,
      number: ds.num,
      name: ds.name,
      ...ctx.secret('1234'),
      status: 'active',
      roleId: role.id,
      xp: ds.xp,
      level: computeLevelFromXp(ds.xp).level,
      balance: ds.balance,
      savingsBalance: ds.savings,
      streakCount: ds.num % 3 === 0 ? 1 : ds.num % 2 === 0 ? 4 : 2,
      selectedTitleId: 'villager',
      avatar: { species: ds.species, bodyColor: ds.bodyColor, hat: ds.hat, pet: ds.pet, bg: ds.bg, ...demoLook(ds.num).look },
      ownedAvatarItems: [...ds.owned, ...demoLook(ds.num).owned],
      createdAt: now,
    });
    for (let d = 1; d <= 2; d++) {
      db.roleChecks.push({ id: ctx.genId('chk'), classroomId, date: daysAgo(d), studentId: id, roleId: role.id, status: 'done', settledPeriodKey: null, xpAwarded: true });
    }
    db.transactions.push({
      id: ctx.genId('tx'),
      classroomId,
      studentId: id,
      type: 'salary',
      amount: role.salary,
      balanceAfter: ds.balance,
      reason: '지난주 1인 1역 급여 정산',
      relatedId: null,
      createdBy: DEMO_TEACHER_ID,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      reversedById: null,
    });
    if (ds.savings > 0) {
      db.savingsLogs.push({ id: ctx.genId('sav'), classroomId, studentId: id, type: 'deposit', amount: ds.savings, balanceAfter: ds.savings, createdAt: new Date(Date.now() - 86400000 * 2).toISOString() });
    }
  });

  def.diaries.forEach((sd) => {
    const dt = daysAgo(sd.d);
    db.diaries.push({
      id: ctx.genId('dry'),
      classroomId,
      studentId: ids[sd.stu],
      date: dt,
      emotions: sd.emotions,
      intensity: sd.intensity,
      content: sd.content,
      needHelp: Boolean(sd.needHelp),
      teacherSticker: sd.sticker,
      teacherReply: sd.reply,
      repliedAt: sd.reply ? new Date(Date.now() - 3600000 * 6).toISOString() : null,
      createdAt: `${dt}T09:00:00.000Z`,
      updatedAt: `${dt}T09:00:00.000Z`,
    });
  });

  const item = items.find((i) => i.category === def.pending.category);
  db.purchases.push({
    id: ctx.genId('pur'),
    classroomId,
    studentId: ids[def.pending.stu],
    itemId: item.id,
    itemName: item.name,
    category: item.category,
    icon: item.icon,
    priceSnapshot: item.price,
    status: 'pending',
    avatarSlot: null,
    avatarItemId: null,
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    processedAt: null,
  });

  // 업무 보고 1건 (선생님 화면의 📝 표시 예시)
  const reporter = db.students.find((s) => s.id === ids[def.report.stu]);
  const rRole = resolveRoleWork(roles.find((r) => r.id === reporter.roleId));
  db.roleReports.push({ id: ctx.genId('rpt'), classroomId, studentId: reporter.id, roleId: rRole.id, date: localDate(), doneTasks: rRole.tasks.slice(0, 2), totalTasks: rRole.tasks.length, note: '', createdAt: now, updatedAt: now });
  if (def.proposal) {
    const p = def.proposal;
    db.titleProposals.push({ id: ctx.genId('ttp'), classroomId, studentId: ids[p.stu], label: p.label, icon: p.icon, reason: p.reason, status: 'pending', price: null, itemId: null, gifted: false, teacherNote: '', createdAt: now, processedAt: null });
  }
}

// 예시 선생님이 있으면 저학년·고학년 예시 학급을 한 번만 만들어 줘요 (지워도 다시 생기지 않아요)
export function ensureDemoBandClasses(db, ctx) {
  if (db.demoBandsSeeded) return false;
  if (!db.teachers.some((t) => t.id === DEMO_TEACHER_ID)) return false;
  ensureAdvancedTables(db);
  if (!Array.isArray(db.savingsLogs)) db.savingsLogs = [];
  for (const band of ['low', 'high']) {
    if (!db.classrooms.some((c) => c.classCode === DEMO_BANDS[band].classCode)) seedBand(db, ctx, band);
  }
  db.demoBandsSeeded = true;
  return true;
}
