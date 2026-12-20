// 1인1역 업무 화면 · 상인 계산대 · 학생 칭호 제안 공통 규칙 (v1.4)
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
//
// ctx = { genId(prefix), addTx(classroomId, studentId, type, amount, reason, createdBy, relatedId) }

import { advFail, localDate, grantApprovedPurchase } from './advancedFeatures.js';
import { WORK_KINDS, TITLES, resolveRoleWork, shopTitleId } from './localPresets.js';
import { paymasterView } from './assignments.js';

// 상인이 처리할 수 있는 가게 (칭호샵·꾸미기 가게는 선생님만)
export const MERCHANT_CATEGORIES = ['snack', 'coupon', 'privilege'];

export function ensureRoleWorkTables(db) {
  if (!Array.isArray(db.roleReports)) db.roleReports = [];
  if (!Array.isArray(db.titleProposals)) db.titleProposals = [];
  return db;
}

export function roleWorkSettings(cls) {
  return {
    merchantCanApprove: cls.merchantCanApprove ?? true,
    allowTitleProposals: cls.allowTitleProposals ?? true,
  };
}

export function applyRoleWorkSettings(cls, body) {
  if (body.merchantCanApprove !== undefined) cls.merchantCanApprove = Boolean(body.merchantCanApprove);
  if (body.allowTitleProposals !== undefined) cls.allowTitleProposals = Boolean(body.allowTitleProposals);
}

/* ---------- 역할 만들기·고치기 (도감에서 고른 값 그대로 받아요) ---------- */

function cleanTasks(input) {
  const list = Array.isArray(input) ? input : String(input || '').split('\n');
  return list
    .map((t) => String(t).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 8);
}

export function buildRole(classroomId, body, genId) {
  const title = String(body.title || '').trim().slice(0, 20);
  if (!title) advFail(400, '역할 이름을 입력해 주세요.');
  const role = {
    id: genId('role'),
    classroomId,
    title,
    description: String(body.description || '').trim().slice(0, 120),
    salary: Math.max(0, Number(body.salary) || 50),
    baseXp: Math.max(0, Number(body.baseXp) || 10),
    capacity: Math.max(1, Number(body.capacity) || 2),
    icon: String(body.icon || '⭐').slice(0, 4),
    isActive: true,
  };
  if (WORK_KINDS[body.kind]) role.kind = body.kind;
  const tasks = cleanTasks(body.tasks);
  if (tasks.length) role.tasks = tasks;
  return role;
}

export function patchRole(role, body) {
  if (body.title !== undefined) role.title = String(body.title).trim().slice(0, 20) || role.title;
  if (body.description !== undefined) role.description = String(body.description).trim().slice(0, 120);
  if (body.salary !== undefined) role.salary = Math.max(0, Number(body.salary) || 0);
  if (body.baseXp !== undefined) role.baseXp = Math.max(0, Number(body.baseXp) || 0);
  if (body.capacity !== undefined) role.capacity = Math.max(1, Number(body.capacity) || 1);
  if (body.icon !== undefined) role.icon = String(body.icon).slice(0, 4) || role.icon;
  if (body.kind !== undefined && WORK_KINDS[body.kind]) role.kind = body.kind;
  if (body.tasks !== undefined) role.tasks = cleanTasks(body.tasks);
  return role;
}

// 화면에 내보낼 때: 업무 유형·할 일 목록을 채워서
export function describeRoles(roles) {
  return roles.map((r) => resolveRoleWork(r));
}

/* ---------- 학생: 오늘 업무 보고 ---------- */

function activeRoleOf(db, student) {
  const role = db.roles.find((r) => r.id === student.roleId && r.isActive);
  return role ? resolveRoleWork(role) : null;
}

export function submitRoleReport(db, genId, cls, student, body, today = localDate()) {
  const role = activeRoleOf(db, student);
  if (!role) advFail(400, '아직 맡은 역할이 없어요. 선생님께 여쭤봐요!');
  const check = db.roleChecks.find((c) => c.studentId === student.id && c.date === today);
  if (check && check.status === 'done') advFail(409, '선생님이 오늘 업무를 벌써 확인했어요!');
  const doneTasks = cleanTasks(body.doneTasks).filter((t) => role.tasks.includes(t));
  if (!doneTasks.length) advFail(400, '한 일을 1개 이상 체크해 주세요.');
  const note = String(body.note || '').trim().slice(0, 100);
  let rep = db.roleReports.find((r) => r.studentId === student.id && r.date === today);
  const now = new Date().toISOString();
  if (rep) Object.assign(rep, { roleId: role.id, doneTasks, totalTasks: role.tasks.length, note, updatedAt: now });
  else {
    rep = { id: genId('rpt'), classroomId: cls.id, studentId: student.id, roleId: role.id, date: today, doneTasks, totalTasks: role.tasks.length, note, createdAt: now, updatedAt: now };
    db.roleReports.push(rep);
  }
  return rep;
}

export function recentRoleReports(db, classroomId, days = 7, today = localDate()) {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - days);
  const from = localDate(d);
  return db.roleReports.filter((r) => r.classroomId === classroomId && r.date >= from);
}

/* ---------- 구매 처리 (선생님·상인이 같은 규칙을 써요) ---------- */

// actor = { id, merchantName? } — merchantName이 있으면 학생 상인이 처리한 것
export function processPurchase(db, ctx, purchase, action, actor) {
  const student = db.students.find((s) => s.id === purchase.studentId);
  const item = db.shopItems.find((i) => i.id === purchase.itemId);
  const by = actor.merchantName ? ` (상인 ${actor.merchantName})` : '';
  if (action === 'approve') {
    if (purchase.status !== 'pending') advFail(409, '이미 처리된 요청입니다.');
    if (!student || student.balance < purchase.priceSnapshot) advFail(400, '학생의 보유 위드가 부족해서 승인할 수 없어요.');
    if (item && item.stock <= 0) advFail(400, '상품 재고가 부족해요.');
    ctx.addTx(purchase.classroomId, purchase.studentId, 'shop', -purchase.priceSnapshot, `상점 구매: ${purchase.itemName}${by}`, actor.id, purchase.id);
    if (item && item.stock < 99) item.stock = Math.max(0, item.stock - 1);
    grantApprovedPurchase(student, purchase); // 꾸미기는 바로 착용, 칭호는 바로 달기
    purchase.status = 'approved';
  } else if (action === 'reject') {
    if (purchase.status !== 'pending') advFail(409, '이미 처리된 요청입니다.');
    purchase.status = 'rejected';
  } else if (action === 'mark_used') {
    if (purchase.status !== 'approved') advFail(409, '승인된 쿠폰·매점 물건만 완료 처리할 수 있어요.');
    purchase.status = 'used';
  } else advFail(400, '올바르지 않은 처리 명령입니다.');
  purchase.processedAt = new Date().toISOString();
  purchase.processedBy = actor.merchantName ? { studentId: actor.id, name: actor.merchantName } : null;
  return purchase;
}

// 학생 상인: 승인(approve) · 반려(reject) · 건네줌(deliver)
export function merchantProcess(db, ctx, cls, merchant, purchaseId, action) {
  const role = activeRoleOf(db, merchant);
  if (!role || role.kind !== 'merchant') advFail(403, '상인 역할을 맡은 친구만 가게 계산대를 쓸 수 있어요.');
  const p = db.purchases.find((x) => x.id === purchaseId && x.classroomId === cls.id);
  if (!p) advFail(404, '주문을 찾을 수 없어요.');
  if (!MERCHANT_CATEGORIES.includes(p.category)) advFail(403, '칭호·꾸미기 주문은 선생님이 처리해요.');
  if (p.studentId === merchant.id) advFail(403, '내 주문은 선생님이나 다른 상인이 처리해요.');
  if (action === 'deliver') {
    if (p.category !== 'snack') advFail(400, '쿠폰은 산 친구가 직접 사용해요.');
    return processPurchase(db, ctx, p, 'mark_used', { id: merchant.id, merchantName: merchant.name });
  }
  if (!['approve', 'reject'].includes(action)) advFail(400, '올바르지 않은 처리 명령입니다.');
  if (!roleWorkSettings(cls).merchantCanApprove) advFail(403, '선생님이 주문 승인은 직접 하기로 했어요. 물건 건네주기만 할 수 있어요.');
  return processPurchase(db, ctx, p, action, { id: merchant.id, merchantName: merchant.name });
}

/* ---------- 학생 '내 업무' 화면에 필요한 것 ---------- */

function studentLabel(db, id) {
  const s = db.students.find((x) => x.id === id);
  return s ? { number: s.number, name: s.name } : { number: 0, name: '친구' };
}

function merchantView(db, cls, merchant, today) {
  const orders = db.purchases.filter((p) => p.classroomId === cls.id && MERCHANT_CATEGORIES.includes(p.category));
  const describe = (p) => {
    const buyer = db.students.find((s) => s.id === p.studentId);
    return {
      id: p.id,
      itemName: p.itemName,
      icon: p.icon,
      category: p.category,
      price: p.priceSnapshot,
      buyerNumber: buyer?.number || 0,
      buyerName: buyer?.name || '친구',
      canAfford: Boolean(buyer && buyer.balance >= p.priceSnapshot), // 잔액 숫자는 보여 주지 않아요
      isMine: p.studentId === merchant.id,
      createdAt: p.createdAt,
    };
  };
  const todaySold = orders.filter((p) => ['approved', 'used'].includes(p.status) && p.processedAt && localDate(new Date(p.processedAt)) === today);
  const myHandled = orders.filter((p) => p.processedBy?.studentId === merchant.id && p.processedAt && localDate(new Date(p.processedAt)) === today).length;
  return {
    canApprove: roleWorkSettings(cls).merchantCanApprove,
    pending: orders.filter((p) => p.status === 'pending').sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1)).map(describe),
    toDeliver: orders.filter((p) => p.status === 'approved' && p.category === 'snack').sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1)).map(describe),
    todaySales: { count: todaySold.length, total: todaySold.reduce((a, p) => a + (p.priceSnapshot || 0), 0), myHandled },
    stock: db.shopItems
      .filter((i) => i.classroomId === cls.id && i.isActive && i.category === 'snack')
      .map((i) => ({ name: i.name, icon: i.icon, stock: i.stock, low: i.stock <= 3 })),
  };
}

function bankView(db, cls, today) {
  const active = db.students.filter((s) => s.classroomId === cls.id && s.status === 'active');
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - 7);
  const from = d.toISOString();
  const week = db.savingsLogs.filter((l) => l.classroomId === cls.id && l.createdAt >= from);
  return {
    enabled: Boolean(cls.enableBank),
    rate: Number(cls.bankInterestRate || 0),
    totalSavings: active.reduce((a, s) => a + (s.savingsBalance || 0), 0),
    saverCount: active.filter((s) => (s.savingsBalance || 0) > 0).length,
    activeCount: active.length,
    weekDeposits: week.filter((l) => l.type === 'deposit').length,
    weekWithdraws: week.filter((l) => l.type === 'withdraw').length,
    lastInterestAt: db.savingsLogs.filter((l) => l.classroomId === cls.id && l.type === 'interest').map((l) => l.createdAt).sort().pop() || null,
  };
}

function fundView(db, cls) {
  const fund = Number(cls.classFund || 0);
  const goal = Math.max(1, Number(cls.classFundGoal || 500));
  return {
    taxEnabled: Boolean(cls.enableTax),
    taxRate: Number(cls.taxRate || 0),
    classFund: fund,
    goal,
    reward: cls.classFundReward || '',
    pct: Math.min(100, Math.round((fund / goal) * 100)),
    recent: db.settlements
      .filter((st) => st.classroomId === cls.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 6)
      .map((st) => ({ periodKey: st.periodKey, totalTax: st.totalTax, totalPaid: st.totalPaid, createdAt: st.createdAt })),
  };
}

export function buildWorkView(db, cls, student, today = localDate()) {
  const role = activeRoleOf(db, student);
  if (!role) return null;
  const view = {
    role,
    kind: role.kind,
    kindInfo: WORK_KINDS[role.kind],
    report: db.roleReports.find((r) => r.studentId === student.id && r.date === today) || null,
    teammates: db.students
      .filter((s) => s.classroomId === cls.id && s.status === 'active' && s.roleId === role.id && s.id !== student.id)
      .map((s) => studentLabel(db, s.id)),
  };
  if (role.kind === 'merchant') view.merchant = merchantView(db, cls, student, today);
  if (role.kind === 'banker') view.bank = bankView(db, cls, today);
  if (role.kind === 'treasurer') view.fund = fundView(db, cls);
  if (role.kind === 'paymaster') view.paymaster = paymasterView(db, cls, student, today);
  return view;
}

/* ---------- 학생 칭호 제안 ---------- */

const MAX_PENDING_PROPOSALS = 3;

function titleTaken(db, cls, label) {
  const key = label.replace(/\s+/g, '');
  const same = (x) => String(x || '').replace(/\s+/g, '') === key;
  return (
    TITLES.some((t) => same(t.label)) ||
    db.shopItems.some((i) => i.classroomId === cls.id && i.isActive && i.category === 'title' && same(i.name)) ||
    db.titleProposals.some((p) => p.classroomId === cls.id && p.status === 'pending' && same(p.label))
  );
}

export function proposeTitle(db, genId, cls, student, body) {
  if (!roleWorkSettings(cls).allowTitleProposals) advFail(403, '지금은 칭호 제안을 받지 않아요.');
  const label = String(body.label || '').trim().replace(/\s+/g, ' ');
  if (label.length < 2 || label.length > 12) advFail(400, '칭호 이름은 2~12글자로 지어 주세요.');
  const icon = String(body.icon || '🌟').trim().slice(0, 4) || '🌟';
  const reason = String(body.reason || '').trim().slice(0, 80);
  const mine = db.titleProposals.filter((p) => p.studentId === student.id && p.status === 'pending');
  if (mine.length >= MAX_PENDING_PROPOSALS) advFail(400, `기다리는 제안이 ${MAX_PENDING_PROPOSALS}개 있어요. 선생님 답을 기다려 주세요!`);
  if (titleTaken(db, cls, label)) advFail(409, '이미 있거나 누가 먼저 제안한 칭호예요. 다른 이름을 지어 볼까요?');
  const p = {
    id: genId('ttp'),
    classroomId: cls.id,
    studentId: student.id,
    label,
    icon,
    reason,
    status: 'pending',
    price: null,
    itemId: null,
    gifted: false,
    teacherNote: '',
    createdAt: new Date().toISOString(),
    processedAt: null,
  };
  db.titleProposals.push(p);
  return p;
}

export function cancelTitleProposal(db, student, proposalId) {
  const p = db.titleProposals.find((x) => x.id === proposalId && x.studentId === student.id);
  if (!p) advFail(404, '제안을 찾을 수 없어요.');
  if (p.status !== 'pending') advFail(409, '선생님이 이미 확인한 제안이에요.');
  p.status = 'cancelled';
  p.processedAt = new Date().toISOString();
  return p;
}

// 선생님: approve → 칭호샵 상품이 돼요 (원하면 제안한 학생에게 선물), reject → 반려
export function processTitleProposal(db, genId, proposal, body) {
  if (proposal.status !== 'pending') advFail(409, '이미 처리된 제안이에요.');
  const note = String(body.teacherNote || '').trim().slice(0, 80);
  if (body.action === 'reject') {
    proposal.status = 'rejected';
    proposal.teacherNote = note;
    proposal.processedAt = new Date().toISOString();
    return { proposal, item: null };
  }
  if (body.action !== 'approve') advFail(400, '올바르지 않은 처리 명령입니다.');
  const label = String(body.label || proposal.label).trim().slice(0, 12) || proposal.label;
  const price = Math.max(0, Math.min(9999, Math.round(Number(body.price ?? 100))));
  const item = {
    id: genId('item'),
    classroomId: proposal.classroomId,
    name: label,
    category: 'title',
    price,
    stock: 99,
    icon: proposal.icon,
    description: `💡 우리 반 친구가 제안한 칭호${proposal.reason ? ` · ${proposal.reason}` : ''}`,
    proposalId: proposal.id,
    isActive: true,
  };
  db.shopItems.push(item);
  const gift = body.giftToProposer !== false;
  const student = db.students.find((s) => s.id === proposal.studentId);
  if (gift && student) {
    if (!student.ownedTitles) student.ownedTitles = [];
    const tid = shopTitleId(item.id);
    if (!student.ownedTitles.some((t) => t.id === tid)) student.ownedTitles.push({ id: tid, label, icon: item.icon });
  }
  Object.assign(proposal, { status: 'approved', label, price, itemId: item.id, gifted: Boolean(gift && student), teacherNote: note, processedAt: new Date().toISOString() });
  return { proposal, item };
}

export function describeTitleProposals(db, list) {
  return list
    .slice()
    .sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || (a.createdAt < b.createdAt ? 1 : -1))
    .map((p) => ({ ...p, student: studentLabel(db, p.studentId) }));
}
