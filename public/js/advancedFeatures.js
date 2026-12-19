// Phase 3 (심화 운영) 공통 규칙: 학생 간 송금 · 신용등급 · 월간 회고 카드 · 학부모 리포트 · 시즌 마무리
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
// 화면(DOM)이나 저장 방식에 의존하지 않고, 넘겨받은 db 객체만 읽고 고칩니다.
//
// ctx = { genId(prefix), addTx(classroomId, studentId, type, amount, reason, createdBy, relatedId) }

import {
  GRADE_PRESETS,
  SEL_TAGS,
  BADGES,
  STARTER_SHOP_ITEMS,
  SHOP_CATEGORIES,
  computeLevelFromXp,
  resolveTitleLabel,
  shopTitleId,
  normalizeDiaryEmotions,
  isNegativeEmotion,
  resolveEmotion,
} from './localPresets.js';

// ---------- 공통 도우미 ----------

export function advFail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

export function localDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shiftDate(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDate(d);
}

function isoToLocalDate(iso) {
  return iso ? localDate(new Date(iso)) : '';
}

export function normalizeMonth(month, today = localDate()) {
  return /^\d{4}-\d{2}$/.test(String(month || '')) ? month : today.slice(0, 7);
}

function daysInMonthSoFar(month, today) {
  const [y, m] = month.split('-').map(Number);
  const total = new Date(y, m, 0).getDate();
  if (today.slice(0, 7) === month) return Number(today.slice(8, 10));
  if (month > today.slice(0, 7)) return 0;
  return total;
}

export function ensureAdvancedTables(db) {
  if (!Array.isArray(db.transfers)) db.transfers = [];
  if (!Array.isArray(db.seasons)) db.seasons = [];
  if (!Array.isArray(db.roleReports)) db.roleReports = []; // v1.4 1인1역 업무 보고
  if (!Array.isArray(db.titleProposals)) db.titleProposals = []; // v1.4 학생 칭호 제안
  return db;
}

// 학년군별 기본값: 송금·신용은 고학년만 기본으로 켜짐 (PRD 2장)
const ADV_DEFAULTS = {
  low: { enableTransfer: false, enableCredit: false },
  mid: { enableTransfer: false, enableCredit: false },
  high: { enableTransfer: true, enableCredit: true },
};

export function advancedSettings(cls) {
  const base = ADV_DEFAULTS[cls.gradeBand] || ADV_DEFAULTS.mid;
  return {
    enableTransfer: cls.enableTransfer ?? base.enableTransfer,
    transferNeedsApproval: cls.transferNeedsApproval ?? true,
    transferDailyLimit: Number(cls.transferDailyLimit ?? 100),
    enableCredit: cls.enableCredit ?? base.enableCredit,
    seasonName: cls.seasonName || '1학기',
    seasonStartedAt: cls.seasonStartedAt || cls.createdAt,
  };
}

// 교사 설정 화면에서 넘어온 값 중 Phase 3 항목만 골라 안전하게 반영
export function applyAdvancedSettings(cls, body) {
  if (body.enableTransfer !== undefined) cls.enableTransfer = Boolean(body.enableTransfer);
  if (body.transferNeedsApproval !== undefined) cls.transferNeedsApproval = Boolean(body.transferNeedsApproval);
  if (body.transferDailyLimit !== undefined) {
    cls.transferDailyLimit = Math.max(1, Math.min(10000, Math.round(Number(body.transferDailyLimit) || 100)));
  }
  if (body.enableCredit !== undefined) cls.enableCredit = Boolean(body.enableCredit);
  if (body.seasonName !== undefined && String(body.seasonName).trim()) {
    cls.seasonName = String(body.seasonName).trim().slice(0, 30);
  }
}

function studentBadges(db, student) {
  const lvl = computeLevelFromXp(student.xp);
  const stats = {
    diaryCount: db.diaries.filter((d) => d.studentId === student.id).length,
    roleChecksDone: db.roleChecks.filter((c) => c.studentId === student.id && c.status === 'done').length,
  };
  return BADGES.filter((b) => b.condition({ ...student, level: lvl.level }, stats)).map((b) => ({
    id: b.id,
    name: b.name,
    icon: b.icon,
  }));
}

function titleLabel(student) {
  return resolveTitleLabel(student);
}

// ---------- 가게 4곳 (칭호샵 · 쿠폰샵 · 매점 · 꾸미기 가게) ----------

export function normalizeShopCategory(category) {
  return SHOP_CATEGORIES.includes(category) ? category : 'coupon';
}

// 가게가 나뉘기 전에 만든 학급에도 칭호샵·매점 기본 상품을 한 번만 채워 줍니다
export function seedShopSections(db, genId) {
  let changed = false;
  for (const cls of db.classrooms) {
    if (cls.shopSectionsSeeded) continue;
    for (const cat of ['title', 'snack']) {
      const has = db.shopItems.some((i) => i.classroomId === cls.id && i.category === cat);
      if (has) continue;
      STARTER_SHOP_ITEMS.filter((i) => i.category === cat).forEach((item) => {
        db.shopItems.push({ id: genId('item'), classroomId: cls.id, ...item, isActive: true });
      });
    }
    cls.shopSectionsSeeded = true;
    changed = true;
  }
  return changed;
}

// 구매 신청 전에 확인: 이미 가진 칭호·꾸미기는 다시 못 사고, 같은 것을 두 번 신청하지 않아요
export function checkPurchaseAllowed(db, student, item) {
  if (item.category === 'avatar' && item.avatarItemId && (student.ownedAvatarItems || []).includes(item.avatarItemId)) {
    advFail(409, '이미 가지고 있는 꾸미기 아이템이에요!');
  }
  if (item.category === 'title' && (student.ownedTitles || []).some((t) => t.id === shopTitleId(item.id))) {
    advFail(409, '이미 가지고 있는 칭호예요!');
  }
  if (item.stock <= 0) advFail(400, item.category === 'snack' ? '매점 물건이 다 떨어졌어요.' : '품절된 상품이에요.');
  if ((student.balance || 0) < item.price) advFail(400, `위드가 부족해요! (필요: ${item.price} 위드)`);
  const onePerStudent = item.category === 'avatar' || item.category === 'title';
  if (onePerStudent && db.purchases.some((p) => p.studentId === student.id && p.itemId === item.id && p.status === 'pending')) {
    advFail(409, '이미 선생님 승인을 기다리고 있어요!');
  }
}

// 승인된 구매를 학생에게 반영: 꾸미기는 바로 착용, 칭호는 바로 달아 줘요
export function grantApprovedPurchase(student, purchase) {
  if (purchase.category === 'avatar' && purchase.avatarItemId) {
    if (!student.ownedAvatarItems) student.ownedAvatarItems = [];
    if (!student.ownedAvatarItems.includes(purchase.avatarItemId)) student.ownedAvatarItems.push(purchase.avatarItemId);
    if (purchase.avatarSlot && student.avatar) student.avatar[purchase.avatarSlot] = purchase.avatarItemId;
  }
  if (purchase.category === 'title') {
    const id = shopTitleId(purchase.itemId);
    if (!student.ownedTitles) student.ownedTitles = [];
    if (!student.ownedTitles.some((t) => t.id === id)) {
      student.ownedTitles.push({ id, label: purchase.itemName, icon: purchase.icon || '🏷️' });
    }
    student.selectedTitleId = id;
  }
}

// 칭호샵 칭호는 학생이 가지고 있으면 언제든 고를 수 있어요
export function canSelectTitle(student, titleId, level, TITLES) {
  if ((student.ownedTitles || []).some((t) => t.id === titleId)) return true;
  return TITLES.some((t) => t.id === titleId && level >= t.minLevel);
}

// 저축 입금이 예전 버전에서는 'fine'으로 기록되어 있어, 진짜 벌금만 골라냅니다.
function isRealFine(tx, studentId) {
  return (
    tx.type === 'fine' &&
    tx.amount < 0 &&
    tx.createdBy !== studentId &&
    !tx.reversedById &&
    !String(tx.reason || '').startsWith('학급 은행')
  );
}

// ---------- EC-10 신용등급 ----------

const CREDIT_GRADES = [
  { grade: 'A', min: 85, label: '믿음 최고', interestBonus: 2 },
  { grade: 'B', min: 70, label: '믿음 좋음', interestBonus: 1 },
  { grade: 'C', min: 50, label: '보통', interestBonus: 0 },
  { grade: 'D', min: 0, label: '함께 노력해요', interestBonus: 0 },
];

export function computeCredit(db, cls, student, today = localDate()) {
  const since = shiftDate(today, -30);

  // ① 역할 성실도 (50점): 최근 30일 완료 / (완료 + 미수행). 결석은 빼고 계산
  const checks = db.roleChecks.filter((c) => c.studentId === student.id && c.date >= since && c.date <= today);
  const done = checks.filter((c) => c.status === 'done').length;
  const missed = checks.filter((c) => c.status === 'missed').length;
  const roleRate = done + missed > 0 ? done / (done + missed) : null;
  const rolePts = roleRate === null ? 40 : Math.round(roleRate * 50);

  // ② 저축 습관 (25점): 저축 잔액 + 최근 30일 저축 횟수 (은행을 안 쓰는 반은 계산에서 제외)
  const bankOn = Boolean(cls.enableBank);
  const deposits = db.savingsLogs.filter(
    (l) => l.studentId === student.id && l.type === 'deposit' && isoToLocalDate(l.createdAt) >= since
  ).length;
  const savings = student.savingsBalance || 0;
  const savePts = bankOn ? Math.min(25, (savings >= 50 ? 15 : savings > 0 ? 8 : 0) + Math.min(10, deposits * 5)) : null;

  // ③ 약속 이행 (25점): 최근 30일 벌금(차감) 1건마다 -8점
  const fines = db.transactions.filter(
    (t) => t.studentId === student.id && isRealFine(t, student.id) && isoToLocalDate(t.createdAt) >= since
  ).length;
  const promisePts = Math.max(0, 25 - fines * 8);

  const score = bankOn ? rolePts + savePts + promisePts : Math.round(((rolePts + promisePts) / 75) * 100);
  const g = CREDIT_GRADES.find((x) => score >= x.min);

  const parts = [
    {
      key: 'role',
      label: '역할 성실도',
      points: rolePts,
      max: 50,
      detail: roleRate === null ? '최근 30일 체크 기록 없음' : `최근 30일 ${done}/${done + missed}회 완료`,
      tip: rolePts < 45 ? '1인 1역을 꾸준히 해내면 점수가 올라가요.' : '역할을 아주 성실하게 하고 있어요!',
    },
    {
      key: 'promise',
      label: '약속 지키기',
      points: promisePts,
      max: 25,
      detail: fines ? `최근 30일 차감 ${fines}건` : '최근 30일 차감 없음',
      tip: fines ? '학급 약속을 지키면 다음 달에 점수가 회복돼요.' : '약속을 잘 지키고 있어요!',
    },
  ];
  if (bankOn) {
    parts.splice(1, 0, {
      key: 'savings',
      label: '저축 습관',
      points: savePts,
      max: 25,
      detail: `저축 ${savings} 위드 · 최근 30일 저축 ${deposits}회`,
      tip: savePts < 20 ? '조금씩이라도 저축하면 점수가 올라가요.' : '저축 습관이 훌륭해요!',
    });
  }
  return { grade: g.grade, label: g.label, score, interestBonus: g.interestBonus, parts };
}

export function creditInterestBonus(db, cls, student) {
  if (!advancedSettings(cls).enableCredit) return 0;
  return computeCredit(db, cls, student).interestBonus;
}

// ---------- EC-09 학생 간 송금 ----------

function executeTransfer(db, ctx, transfer, actorId) {
  const sender = db.students.find((s) => s.id === transfer.fromStudentId);
  const receiver = db.students.find((s) => s.id === transfer.toStudentId);
  if (!sender || !receiver) advFail(404, '송금할 학생을 찾을 수 없어요.');
  if ((sender.balance || 0) < transfer.amount) advFail(400, `${sender.name} 학생의 위드가 부족해서 보낼 수 없어요.`);
  const memo = transfer.memo ? ` (${transfer.memo})` : '';
  ctx.addTx(transfer.classroomId, sender.id, 'transfer_out', -transfer.amount, `${receiver.name}에게 보냄${memo}`, actorId, transfer.id);
  ctx.addTx(transfer.classroomId, receiver.id, 'transfer_in', transfer.amount, `${sender.name}에게서 받음${memo}`, actorId, transfer.id);
  transfer.status = 'completed';
  transfer.processedAt = new Date().toISOString();
}

export function requestTransfer(db, ctx, cls, sender, body) {
  ensureAdvancedTables(db);
  const adv = advancedSettings(cls);
  if (!adv.enableTransfer) advFail(400, '우리 반은 아직 송금 기능을 사용하지 않아요.');
  const amount = Math.round(Number(body.amount) || 0);
  if (amount <= 0) advFail(400, '1 위드 이상 입력해 주세요.');
  const receiver = db.students.find(
    (s) => s.id === body.toStudentId && s.classroomId === cls.id && s.status === 'active'
  );
  if (!receiver) advFail(404, '받을 친구를 골라 주세요.');
  if (receiver.id === sender.id) advFail(400, '나에게는 보낼 수 없어요.');
  if ((sender.balance || 0) < amount) advFail(400, '통장에 있는 위드가 부족해요!');

  const today = localDate();
  const sentToday = db.transfers
    .filter((t) => t.fromStudentId === sender.id && t.date === today && ['pending', 'completed'].includes(t.status))
    .reduce((sum, t) => sum + t.amount, 0);
  if (sentToday + amount > adv.transferDailyLimit) {
    const left = Math.max(0, adv.transferDailyLimit - sentToday);
    advFail(400, `하루에 ${adv.transferDailyLimit} 위드까지 보낼 수 있어요. 오늘은 ${left} 위드 남았어요.`);
  }

  const transfer = {
    id: ctx.genId('trf'),
    classroomId: cls.id,
    fromStudentId: sender.id,
    toStudentId: receiver.id,
    amount,
    memo: String(body.memo || '').trim().slice(0, 40),
    date: today,
    status: 'pending',
    createdAt: new Date().toISOString(),
    processedAt: null,
  };
  db.transfers.push(transfer);
  if (!adv.transferNeedsApproval) executeTransfer(db, ctx, transfer, sender.id);
  return transfer;
}

export function processTransfer(db, ctx, transfer, action, actorId) {
  if (transfer.status !== 'pending') advFail(409, '이미 처리된 송금이에요.');
  if (action === 'approve') executeTransfer(db, ctx, transfer, actorId);
  else if (action === 'reject') {
    transfer.status = 'rejected';
    transfer.processedAt = new Date().toISOString();
  } else advFail(400, '승인 또는 반려를 선택해 주세요.');
  return transfer;
}

export function cancelTransfer(transfer) {
  if (transfer.status !== 'pending') advFail(409, '이미 처리된 송금은 취소할 수 없어요.');
  transfer.status = 'canceled';
  transfer.processedAt = new Date().toISOString();
  return transfer;
}

export function describeTransfers(db, list) {
  const nameOf = (id) => {
    const s = db.students.find((x) => x.id === id);
    return s ? { number: s.number, name: s.name } : { number: 0, name: '(알 수 없음)' };
  };
  return list
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((t) => ({ ...t, from: nameOf(t.fromStudentId), to: nameOf(t.toStudentId) }));
}

// ---------- SEL-07 월간 회고 카드 (학생 본인용) ----------

const WARM_WORDS = /(고마|감사|좋았|행복|뿌듯|즐거|즐겁|기뻤|기뻐|신났|신나|칭찬|웃었|재밌|재미있)/;

function splitSentences(text) {
  return String(text || '')
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
}

function longestRun(dates) {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const d of sorted) {
    run = prev && shiftDate(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

function selTagCounts(xpLogs) {
  const counts = {};
  xpLogs
    .filter((x) => x.category === 'praise' && x.selTag)
    .forEach((x) => {
      counts[x.selTag] = (counts[x.selTag] || 0) + 1;
    });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => {
      const tag = SEL_TAGS.find((t) => t.id === id);
      return { id, count, label: tag ? tag.label : id, emoji: tag ? tag.emoji : '⭐' };
    });
}

export function buildMonthlyReview(db, cls, student, monthParam, today = localDate()) {
  const month = normalizeMonth(monthParam, today);
  const preset = GRADE_PRESETS[cls.gradeBand] || GRADE_PRESETS.mid;
  const diaries = db.diaries
    .filter((d) => d.studentId === student.id && d.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const emotionCounts = {};
  diaries.forEach((d) => (d.emotions || []).forEach((e) => (emotionCounts[e] = (emotionCounts[e] || 0) + 1)));
  const topEmotions = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, count]) => {
      const em = resolveEmotion(id, preset);
      return { id, count, emoji: em.emoji, label: em.label, color: em.color };
    });

  const warmSentences = [];
  for (const d of diaries.slice().reverse()) {
    for (const s of splitSentences(d.content)) {
      if (WARM_WORDS.test(s) && warmSentences.length < 3) warmSentences.push({ date: d.date, text: s.slice(0, 80) });
    }
  }

  const xpLogs = db.xpLogs.filter((x) => x.studentId === student.id && isoToLocalDate(x.createdAt).startsWith(month));
  const xpBy = { diary: 0, role: 0, praise: 0, other: 0 };
  xpLogs.forEach((x) => {
    const k = ['diary', 'role', 'praise'].includes(x.category) ? x.category : 'other';
    xpBy[k] += x.amount || 0;
  });
  const xpTotal = xpBy.diary + xpBy.role + xpBy.praise + xpBy.other;

  const roleDone = db.roleChecks.filter(
    (c) => c.studentId === student.id && c.date.startsWith(month) && c.status === 'done'
  ).length;
  const possibleDays = daysInMonthSoFar(month, today);
  const lvl = computeLevelFromXp(student.xp);

  let cheer = '이번 달도 나를 돌보는 시간을 가져볼까요? 짧게 한 줄만 써도 충분해요.';
  if (diaries.length >= 15) cheer = '한 달 내내 마음을 꾸준히 돌봤어요. 정말 멋진 습관이에요! 🌟';
  else if (diaries.length >= 7) cheer = '마음 기록이 차곡차곡 쌓이고 있어요. 계속 이어가 봐요! 🌱';
  else if (diaries.length >= 1) cheer = '마음을 기록하는 첫걸음을 내디뎠어요. 다음 달엔 조금 더 자주 써볼까요? 💜';

  return {
    month,
    studentName: student.name,
    level: lvl.level,
    title: titleLabel(student),
    diaryCount: diaries.length,
    possibleDays,
    longestStreak: longestRun(diaries.map((d) => d.date)),
    topEmotions,
    warmSentences,
    repliesReceived: diaries.filter((d) => d.teacherReply).length,
    xpTotal,
    xpBy,
    strengths: selTagCounts(xpLogs).slice(0, 3),
    roleDone,
    cheer,
  };
}

// ---------- 학부모 리포트 (감정일기 내용·감정 종류는 넣지 않음) ----------

export function buildParentReport(db, cls, student, monthParam, today = localDate()) {
  const month = normalizeMonth(monthParam, today);
  const adv = advancedSettings(cls);
  const lvl = computeLevelFromXp(student.xp);
  const role = db.roles.find((r) => r.id === student.roleId) || null;

  const checks = db.roleChecks.filter((c) => c.studentId === student.id && c.date.startsWith(month));
  const done = checks.filter((c) => c.status === 'done').length;
  const missed = checks.filter((c) => c.status === 'missed').length;
  const absent = checks.filter((c) => c.status === 'absent').length;

  const txs = db.transactions.filter(
    (t) => t.studentId === student.id && isoToLocalDate(t.createdAt).startsWith(month) && t.type !== 'reversal' && !t.reversedById
  );
  const isSavingsMove = (t) => ['savings_in', 'savings_out'].includes(t.type) || String(t.reason || '').startsWith('학급 은행');
  const income = txs.filter((t) => t.amount > 0 && !isSavingsMove(t)).reduce((a, t) => a + t.amount, 0);
  const spending = txs.filter((t) => t.amount < 0 && !isSavingsMove(t)).reduce((a, t) => a - t.amount, 0);

  const xpLogs = db.xpLogs.filter((x) => x.studentId === student.id && isoToLocalDate(x.createdAt).startsWith(month));
  const diaryDays = db.diaries.filter((d) => d.studentId === student.id && d.date.startsWith(month)).length;

  return {
    month,
    className: cls.className,
    student: { number: student.number, name: student.name },
    level: lvl.level,
    totalXp: student.xp || 0,
    monthXp: xpLogs.reduce((a, x) => a + (x.amount || 0), 0),
    title: titleLabel(student),
    badges: studentBadges(db, student),
    role: role ? { title: role.title, icon: role.icon } : null,
    roleStats: { done, missed, absent, rate: done + missed ? Math.round((done / (done + missed)) * 100) : null },
    economy: {
      balance: student.balance || 0,
      savings: student.savingsBalance || 0,
      income,
      spending,
      bankEnabled: Boolean(cls.enableBank),
    },
    credit: adv.enableCredit ? (({ grade, label, score }) => ({ grade, label, score }))(computeCredit(db, cls, student, today)) : null,
    diary: { daysWritten: diaryDays, possibleDays: daysInMonthSoFar(month, today) },
    strengths: selTagCounts(xpLogs).slice(0, 4),
  };
}

// ---------- GM-06 시즌(학기) 마무리 & 명예의 전당 ----------

export function closeSeason(db, ctx, cls, opts, actorId) {
  ensureAdvancedTables(db);
  const adv = advancedSettings(cls);
  const now = new Date().toISOString();
  const startDate = isoToLocalDate(adv.seasonStartedAt);
  const resetMoney = Boolean(opts.resetMoney);
  const resetXp = Boolean(opts.resetXp);
  const students = db.students.filter((s) => s.classroomId === cls.id && s.status === 'active');

  const snapshots = students
    .slice()
    .sort((a, b) => a.number - b.number)
    .map((s) => ({
      studentId: s.id,
      number: s.number,
      name: s.name,
      level: computeLevelFromXp(s.xp).level,
      xp: s.xp || 0,
      balance: s.balance || 0,
      savings: s.savingsBalance || 0,
      title: titleLabel(s),
      badges: studentBadges(db, s),
      diaryCount: db.diaries.filter((d) => d.studentId === s.id && d.date >= startDate).length,
      roleDone: db.roleChecks.filter((c) => c.studentId === s.id && c.date >= startDate && c.status === 'done').length,
    }));

  const season = {
    id: ctx.genId('ssn'),
    classroomId: cls.id,
    name: adv.seasonName,
    startedAt: adv.seasonStartedAt,
    endedAt: now,
    resetMoney,
    resetXp,
    totals: {
      studentCount: snapshots.length,
      totalXp: snapshots.reduce((a, s) => a + s.xp, 0),
      diaryCount: snapshots.reduce((a, s) => a + s.diaryCount, 0),
      roleDone: snapshots.reduce((a, s) => a + s.roleDone, 0),
      classFund: cls.classFund || 0,
      missionTitle: cls.missionTitle || '',
    },
    students: snapshots,
  };
  db.seasons.push(season);

  // 남은 요청 정리: 대기 중인 구매·송금은 반려, 정산 안 된 역할 체크는 이번 시즌으로 마감
  db.purchases.forEach((p) => {
    if (p.classroomId === cls.id && p.status === 'pending') {
      p.status = 'rejected';
      p.processedAt = now;
    }
  });
  db.transfers.forEach((t) => {
    if (t.classroomId === cls.id && t.status === 'pending') {
      t.status = 'rejected';
      t.processedAt = now;
    }
  });
  db.roleChecks.forEach((c) => {
    if (c.classroomId === cls.id && !c.settledPeriodKey) c.settledPeriodKey = `SEASON-${season.id}`;
  });

  if (resetMoney) {
    students.forEach((s) => {
      if (s.balance) ctx.addTx(cls.id, s.id, 'season_reset', -s.balance, `${season.name} 마무리: 위드 새로 시작`, actorId, season.id);
      if (s.savingsBalance) {
        db.savingsLogs.push({ id: ctx.genId('sav'), classroomId: cls.id, studentId: s.id, type: 'reset', amount: s.savingsBalance, balanceAfter: 0, createdAt: now });
        s.savingsBalance = 0;
      }
    });
    cls.classFund = 0;
  }
  if (resetXp) {
    students.forEach((s) => {
      s.xp = 0;
      s.level = 1;
      if (!(s.ownedTitles || []).some((t) => t.id === s.selectedTitleId)) s.selectedTitleId = 'villager';
    });
  }

  cls.seasonName = String(opts.nextSeasonName || '').trim().slice(0, 30) || '새 시즌';
  cls.seasonStartedAt = now;
  return season;
}

export function seasonSummaries(db, classroomId) {
  ensureAdvancedTables(db);
  return db.seasons
    .filter((s) => s.classroomId === classroomId)
    .sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1));
}

export function studentSeasonRecords(db, studentId) {
  ensureAdvancedTables(db);
  return db.seasons
    .map((season) => {
      const me = season.students.find((x) => x.studentId === studentId);
      return me ? { seasonId: season.id, seasonName: season.name, endedAt: season.endedAt, ...me } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1));
}
