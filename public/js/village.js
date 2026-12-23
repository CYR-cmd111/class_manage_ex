// v1.9 마을 짓기: 재료 모으기 → 마을에 넣기 → 준공식 → 꾸미기, 다음 건물 투표, 친구 칭찬
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
//
// 지키는 약속
//  - 재료는 실천으로만 얻어요. 위드로 사거나 팔 수 없어요.
//  - 짓는 것은 무료, 위드는 완성된 건물을 꾸밀 때만 써요 (쓴 위드는 공동 기금으로).
//  - 누가 많이·적게 냈는지, 누가 몇 번 칭찬받았는지, 누가 무엇에 투표했는지 학생에게 보내지 않아요.

import { advFail, localDate } from './advancedFeatures.js';
import { checkReason, MIN_REASON } from './diaryCheck.js';

export const MATERIALS = {
  brick: { icon: '🧱', name: '벽돌' },
  glass: { icon: '🪟', name: '유리' },
  wild: { icon: '✨', name: '만능 재료' },
};
export const WILD_PER_DAY = 2;
export const DECOR_LIMIT = 3; // 건물마다 한 사람이 놓을 수 있는 수
export const DECOR_ITEMS = [
  { id: 'flower', icon: '🌷', name: '꽃', price: 10 },
  { id: 'bench', icon: '🪑', name: '벤치', price: 20 },
  { id: 'lamp', icon: '💡', name: '가로등', price: 30 },
];
// 마을에 지을 수 있는 건물 (그림은 villageArt.js). 이름과 혜택은 선생님이 바꿀 수 있어요.
export const BUILDING_TYPES = [
  { type: 'fountain', icon: '⛲', name: '분수 광장', perk: '자유시간 10분' },
  { type: 'library', icon: '📚', name: '도서관', perk: '좋아하는 책 읽는 시간' },
  { type: 'park', icon: '🎡', name: '놀이공원', perk: '학급 놀이 한 시간' },
  { type: 'cinema', icon: '🎬', name: '영화관', perk: '영화 보는 날' },
  { type: 'bakery', icon: '🥐', name: '빵집', perk: '간식 나눠 먹는 날' },
  { type: 'greenhouse', icon: '🪴', name: '온실', perk: '야외 수업 하는 날' },
  { type: 'observatory', icon: '🔭', name: '천문대', perk: '불 끄고 이야기 듣는 시간' },
  { type: 'clocktower', icon: '🕰️', name: '시계탑', perk: '하루 자리 바꾸기' },
];
const FIRST_DAYS = 4; // 첫 건물: 학생 수 × 4 (약 1주)
const NEXT_DAYS = 10; // 다음 건물: 학생 수 × 10 (약 2~3주)
const PRAISE_GAP_DAYS = 7; // 같은 친구는 일주일에 한 번

export function ensureVillageTables(db) {
  for (const t of ['villages', 'villageMaterials', 'villagePraises']) if (!Array.isArray(db[t])) db[t] = [];
  return db;
}

const typeOf = (type) => BUILDING_TYPES.find((b) => b.type === type);
const activeStudents = (db, cls) => db.students.filter((s) => s.classroomId === cls.id && s.status === 'active');
const clip = (v, n) => String(v ?? '').trim().slice(0, n);

function daysBefore(date, n) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - n);
  return localDate(d);
}

function newBuilding(cls, type, custom = {}) {
  const base = typeOf(type);
  return { id: `vb_${cls.id}_${type}`, type, icon: base.icon, name: custom.name || base.name, perk: custom.perk || base.perk, need: null, startedAt: null, completedAt: null, perkUsedAt: null, builders: [], decor: [] };
}

// 학급의 마을. 없으면 첫 건물(분수 광장)부터 시작해요. id가 늘 같아서 저장 전에 다시 만들어도 괜찮아요.
export function villageOf(db, cls) {
  ensureVillageTables(db);
  let v = db.villages.find((x) => x.classroomId === cls.id);
  if (!v) {
    v = { classroomId: cls.id, enabled: true, stock: { brick: 0, glass: 0 }, buildings: [newBuilding(cls, 'fountain')], custom: {}, vote: null, holds: [] };
    db.villages.push(v);
  }
  return v;
}

const currentOf = (v) => v.buildings.find((b) => !b.completedAt) || null;
const doneOf = (v) => v.buildings.filter((b) => b.completedAt);
const unbuilt = (v) => BUILDING_TYPES.filter((t) => !v.buildings.some((b) => b.type === t.type));

function needOf(db, cls, v, b) {
  if (b.need) return b.need;
  return Math.max(5, activeStudents(db, cls).length * (v.buildings[0] === b ? FIRST_DAYS : NEXT_DAYS));
}

/* ---------- 재료 얻기 ---------- */

function give(db, genId, cls, studentId, kind, key, date, status = 'have') {
  if (db.villageMaterials.some((m) => m.key === key)) return null;
  const m = { id: genId('mat'), classroomId: cls.id, studentId, kind, key, date, status, as: null, buildingId: null };
  db.villageMaterials.push(m);
  return m;
}

// 🧱 역할 수행을 '완료'로 체크했을 때. 완료를 되돌리면 아직 안 넣은 벽돌만 거둬요.
export function syncBrick(db, genId, cls, studentId, date, status) {
  if (!villageOf(db, cls).enabled) return;
  const key = `brick:${studentId}:${date}`;
  if (status === 'done') give(db, genId, cls, studentId, 'brick', key, date);
  else {
    const i = db.villageMaterials.findIndex((m) => m.key === key && m.status === 'have');
    if (i >= 0) db.villageMaterials.splice(i, 1);
  }
}

// ✨ 과제·일일수학 완료, 선생님 칭찬, 친구 칭찬. 모두 합쳐 하루 2개까지
export function awardWild(db, genId, cls, studentId, key, date = localDate()) {
  if (!villageOf(db, cls).enabled) return null;
  if (db.villageMaterials.filter((m) => m.studentId === studentId && m.kind === 'wild' && m.date === date).length >= WILD_PER_DAY) return null;
  return give(db, genId, cls, studentId, 'wild', `wild:${key}`, date);
}

// 🪟 감정일기를 저장했을 때. 일기는 늘 저장되고, 유리만 '성의 있게 썼는지' 보고 줘요.
export function diaryGlass(db, genId, cls, student, diary, prompts = []) {
  const v = villageOf(db, cls);
  const previous = db.diaries
    .filter((d) => d.studentId === student.id && d.id !== diary.id && d.content)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 3)
    .map((d) => d.content);
  const check = cls.gradeBand === 'low' ? { ok: true, code: 'ok', message: '' } : checkReason(diary.content, { prompts, previous });
  diary.effort = check.code;
  if (!v.enabled) return { state: 'off' };
  const key = `glass:${student.id}:${diary.date}`;
  const had = db.villageMaterials.find((m) => m.key === key);
  if (had) return { state: had.status === 'held' ? 'held' : 'already' };
  if (!check.ok) return { state: 'retry', code: check.code, message: check.message };
  const held = v.holds.includes(student.id);
  give(db, genId, cls, student.id, 'glass', key, diary.date, held ? 'held' : 'have');
  return { state: held ? 'held' : 'earned' };
}

/* ---------- 학생: 넣기 · 투표 · 꾸미기 · 칭찬 ---------- */

function needOpen(v) {
  if (!v.enabled) advFail(400, '지금은 마을 짓기를 쉬고 있어요.');
}

export function deposit(db, cls, student) {
  const v = villageOf(db, cls);
  needOpen(v);
  const b = currentOf(v);
  if (!b) advFail(400, '다음 건물을 고르는 중이에요. 재료는 그대로 간직할 수 있어요.');
  const need = needOf(db, cls, v, b);
  if (v.stock.brick >= need && v.stock.glass >= need) advFail(400, '재료가 모두 모였어요! 준공식을 기다려 주세요.');
  const mine = db.villageMaterials.filter((m) => m.studentId === student.id && m.classroomId === cls.id && m.status === 'have');
  if (!mine.length) advFail(400, '아직 넣을 재료가 없어요.');
  b.need = need;
  b.startedAt = b.startedAt || new Date().toISOString();
  const put = { brick: 0, glass: 0 };
  // 만능 재료는 마지막에, 더 부족한 쪽으로
  for (const m of [...mine].sort((x, y) => (x.kind === 'wild') - (y.kind === 'wild'))) {
    m.as = m.kind === 'wild' ? (v.stock.brick <= v.stock.glass ? 'brick' : 'glass') : m.kind;
    m.status = 'used';
    m.buildingId = b.id;
    v.stock[m.as] += 1;
    put[m.as] += 1;
  }
  return { count: mine.length, put, ready: v.stock.brick >= need && v.stock.glass >= need };
}

export function castVote(db, cls, student, type) {
  const v = villageOf(db, cls);
  needOpen(v);
  if (!v.vote) advFail(400, '지금은 투표 중이 아니에요.');
  if (!v.vote.options.includes(type)) advFail(400, '투표에 나온 건물 중에서 골라 주세요.');
  v.vote.ballots[student.id] = type;
  return { type };
}

export function placeDecor(db, ctx, cls, student, body) {
  const v = villageOf(db, cls);
  needOpen(v);
  const b = doneOf(v).find((x) => x.id === body.buildingId);
  if (!b) advFail(400, '완성된 건물만 꾸밀 수 있어요.');
  const item = DECOR_ITEMS.find((x) => x.id === body.itemId);
  if (!item) advFail(400, '놓을 것을 골라 주세요.');
  if (b.decor.filter((d) => d.studentId === student.id).length >= DECOR_LIMIT) advFail(400, `한 건물에는 한 사람이 ${DECOR_LIMIT}개까지 놓을 수 있어요.`);
  if ((student.balance || 0) < item.price) advFail(400, `${item.price - (student.balance || 0)} 위드가 더 필요해요.`);
  const tx = ctx.addTx(cls.id, student.id, 'village', -item.price, `마을 꾸미기: ${b.name}에 ${item.name}`, student.id, b.id);
  b.decor.push({ itemId: item.id, studentId: student.id, txId: tx.id });
  cls.classFund = (cls.classFund || 0) + item.price;
  return { item, buildingId: b.id };
}

// 선생님이 꾸미기 거래를 취소하면 놓은 것도 치우고 공동 기금도 되돌려요
export function undoDecor(db, cls, tx) {
  if (tx.type !== 'village') return;
  for (const b of villageOf(db, cls).buildings) {
    const i = b.decor.findIndex((d) => d.txId === tx.id);
    if (i < 0) continue;
    b.decor.splice(i, 1);
    cls.classFund = Math.max(0, (cls.classFund || 0) + tx.amount);
  }
}

export function writePraise(db, genId, cls, student, body, today = localDate()) {
  const v = villageOf(db, cls);
  needOpen(v);
  const to = activeStudents(db, cls).find((s) => s.id === body.toId);
  if (!to) advFail(404, '칭찬할 친구를 골라 주세요.');
  if (to.id === student.id) advFail(400, '나 말고 친구를 칭찬해 주세요.');
  const mine = db.villagePraises.filter((p) => p.fromId === student.id && p.status !== 'rejected');
  if (mine.some((p) => p.date === today)) advFail(409, '오늘은 이미 친구를 칭찬했어요. 내일 또 써 주세요!');
  if (mine.some((p) => p.toId === to.id && p.date > daysBefore(today, PRAISE_GAP_DAYS))) advFail(409, `${to.name} 친구는 이번 주에 칭찬했어요. 다른 친구도 살펴볼까요?`);
  const text = clip(body.text, 200);
  const check = checkReason(text, { previous: mine.slice(-3).map((p) => p.text) });
  if (!check.ok) advFail(400, check.code === 'same' ? '전에 쓴 칭찬과 똑같아요. 이 친구만의 멋진 점을 써 주세요.' : `친구가 무엇을 했는지 ${MIN_REASON}자 이상 써 주세요. 예: 넘어진 나를 보건실에 데려다줬어요`);
  const p = { id: genId('prs'), classroomId: cls.id, fromId: student.id, toId: to.id, text, date: today, status: 'pending', createdAt: new Date().toISOString() };
  db.villagePraises.push(p);
  return { id: p.id, status: p.status };
}

/* ---------- 선생님 ---------- */

const teacherActions = {
  // 켜고 끄기 · 건물 이름/혜택 · 지금 건물에 필요한 양
  settings(db, ctx, cls, v, body) {
    if (body.enabled !== undefined) v.enabled = Boolean(body.enabled);
    if (body.need !== undefined) {
      const b = currentOf(v);
      const n = Math.round(Number(body.need));
      if (!b) advFail(400, '지금 짓는 건물이 없어요.');
      if (!(n >= 1 && n <= 2000)) advFail(400, '필요한 양은 1~2000 사이로 정해 주세요.');
      b.need = n;
    }
    if (body.type !== undefined) {
      const t = typeOf(body.type);
      if (!t) advFail(404, '건물을 찾을 수 없어요.');
      const c = { name: clip(body.name, 12) || t.name, perk: clip(body.perk, 40) || t.perk };
      v.custom[t.type] = c;
      const b = v.buildings.find((x) => x.type === t.type);
      if (b) Object.assign(b, c);
    }
  },
  // 준공식: 남은 재료는 다음 건물로 넘어가고, 다음 건물 투표가 열려요
  complete(db, ctx, cls, v) {
    const b = currentOf(v);
    if (!b) advFail(400, '지금 짓는 건물이 없어요.');
    const need = needOf(db, cls, v, b);
    if (v.stock.brick < need || v.stock.glass < need) advFail(400, '아직 재료가 다 모이지 않았어요.');
    v.stock.brick -= need;
    v.stock.glass -= need;
    b.need = need;
    b.completedAt = new Date().toISOString();
    const ids = new Set(db.villageMaterials.filter((m) => m.buildingId === b.id).map((m) => m.studentId));
    b.builders = db.students.filter((s) => ids.has(s.id)).sort((x, y) => x.number - y.number).map((s) => s.name);
    const options = unbuilt(v).slice(0, 4).map((t) => t.type);
    v.vote = options.length > 1 ? { options, ballots: {} } : null;
    if (options.length === 1) v.buildings.push(newBuilding(cls, options[0], v.custom[options[0]]));
  },
  // 투표 후보 바꾸기 (다시 처음부터)
  'vote-open'(db, ctx, cls, v, body) {
    if (currentOf(v)) advFail(400, '지금 짓는 건물을 완성한 뒤에 투표할 수 있어요.');
    const options = [...new Set(Array.isArray(body.options) ? body.options : [])].filter((t) => unbuilt(v).some((x) => x.type === t));
    if (options.length < 2 || options.length > 4) advFail(400, '후보를 2~4개 골라 주세요.');
    v.vote = { options, ballots: {} };
  },
  // 투표 마감 → 가장 많은 건물을 짓기 시작. 동점이거나 표가 없으면 선생님이 골라요.
  'vote-close'(db, ctx, cls, v, body) {
    if (!v.vote) advFail(400, '지금은 투표 중이 아니에요.');
    const rows = tally(db, cls, v);
    const top = Math.max(...rows.map((r) => r.count));
    const tied = rows.filter((r) => r.count === top).map((r) => r.type);
    let win = tied[0];
    if (tied.length > 1) {
      if (!tied.includes(body.type)) advFail(409, top ? '동점이에요. 동점인 건물 중에서 골라 주세요.' : '아직 투표한 학생이 없어요. 지을 건물을 직접 골라 주세요.');
      win = body.type;
    }
    v.buildings.push(newBuilding(cls, win, v.custom[win]));
    v.vote = null;
  },
  perk(db, ctx, cls, v, body) {
    const b = doneOf(v).find((x) => x.id === body.buildingId);
    if (!b) advFail(404, '완성된 건물을 찾을 수 없어요.');
    b.perkUsedAt = body.used ? localDate() : null;
  },
  // 유리 보류: 켜면 새로 얻는 유리를 모아 두고, 풀면 모아 둔 유리를 한꺼번에 줘요
  hold(db, ctx, cls, v, body) {
    const s = db.students.find((x) => x.id === body.studentId && x.classroomId === cls.id);
    if (!s) advFail(404, '학생을 찾을 수 없어요.');
    v.holds = v.holds.filter((id) => id !== s.id);
    if (body.hold) v.holds.push(s.id);
    else db.villageMaterials.forEach((m) => m.studentId === s.id && m.status === 'held' && (m.status = 'have'));
  },
  praise(db, ctx, cls, v, body) {
    const p = db.villagePraises.find((x) => x.id === body.praiseId && x.classroomId === cls.id);
    if (!p) advFail(404, '칭찬을 찾을 수 없어요.');
    if (p.status !== 'pending') advFail(409, '이미 확인한 칭찬이에요.');
    if (body.action !== 'approve' && body.action !== 'reject') advFail(400, '전달하기 또는 돌려보내기를 골라 주세요.');
    p.status = body.action === 'approve' ? 'approved' : 'rejected';
    if (p.status === 'approved') awardWild(db, ctx.genId, cls, p.fromId, `praise:${p.id}`, p.date);
  },
};

export const TEACHER_VILLAGE_RE = /^\/api\/teacher\/classrooms\/([^/]+)\/village\/(settings|complete|vote-open|vote-close|perk|hold|praise)$/;
export const STUDENT_VILLAGE_RE = /^\/api\/student\/village\/(deposit|vote|decorate|praise)$/;

export function teacherVillageAction(db, ctx, cls, action, body) {
  teacherActions[action](db, ctx, cls, villageOf(db, cls), body || {});
  return { ok: true };
}

export function studentVillageAction(db, ctx, cls, student, action, body = {}) {
  if (action === 'deposit') return deposit(db, cls, student);
  if (action === 'vote') return castVote(db, cls, student, body.type);
  if (action === 'decorate') return placeDecor(db, ctx, cls, student, body);
  return writePraise(db, ctx.genId, cls, student, body);
}

/* ---------- 화면에 보낼 정보 ---------- */

function tally(db, cls, v) {
  const ok = new Set(activeStudents(db, cls).map((s) => s.id));
  const votes = Object.entries(v.vote.ballots).filter(([id]) => ok.has(id)).map(([, t]) => t);
  return v.vote.options.map((type) => ({ type, count: votes.filter((t) => t === type).length }));
}

const labelOf = (v, type) => ({ type, icon: typeOf(type).icon, name: v.custom[type]?.name || typeOf(type).name, perk: v.custom[type]?.perk || typeOf(type).perk });

// 모두가 봐도 되는 것만 (전자칠판·학생 공통). 꾸민 사람·재료 낸 사람은 넣지 않아요.
export function publicVillage(db, cls) {
  const v = villageOf(db, cls);
  if (!v.enabled) return null;
  const b = currentOf(v);
  const need = b ? needOf(db, cls, v, b) : 0;
  const part = (n) => ({ have: Math.min(n, need), extra: Math.max(0, n - need) });
  return {
    buildings: doneOf(v).map((x) => ({
      id: x.id, type: x.type, icon: x.icon, name: x.name, perk: x.perk, perkUsedAt: x.perkUsedAt, completedAt: localDate(new Date(x.completedAt)), builders: x.builders,
      decor: Object.fromEntries(DECOR_ITEMS.map((d) => [d.id, x.decor.filter((y) => y.itemId === d.id).length])),
    })),
    current: b && {
      id: b.id, type: b.type, icon: b.icon, name: b.name, perk: b.perk, need,
      brick: part(v.stock.brick), glass: part(v.stock.glass),
      pct: Math.floor(((Math.min(v.stock.brick, need) + Math.min(v.stock.glass, need)) / (need * 2)) * 100),
      ready: v.stock.brick >= need && v.stock.glass >= need,
    },
    vote: v.vote && { options: v.vote.options.map((t) => labelOf(v, t)), voted: tally(db, cls, v).reduce((n, r) => n + r.count, 0), total: activeStudents(db, cls).length },
    finished: !b && !v.vote && !unbuilt(v).length,
  };
}

export function studentVillageView(db, cls, student, today = localDate()) {
  const pub = publicVillage(db, cls);
  if (!pub) return null;
  const v = villageOf(db, cls);
  const mats = db.villageMaterials.filter((m) => m.studentId === student.id);
  const count = (kind, f) => mats.filter((m) => m.kind === kind && f(m)).length;
  const name = (id) => db.students.find((s) => s.id === id)?.name || '친구';
  const praises = db.villagePraises.filter((p) => p.classroomId === cls.id);
  const sent = praises.filter((p) => p.fromId === student.id);
  return {
    ...pub,
    minReason: cls.gradeBand === 'low' ? 0 : MIN_REASON,
    bag: Object.fromEntries(Object.keys(MATERIALS).map((k) => [k, count(k, (m) => m.status === 'have')])),
    today: Object.fromEntries(Object.keys(MATERIALS).map((k) => [k, count(k, (m) => m.date === today)])),
    glassHeld: mats.some((m) => m.status === 'held'),
    myVote: v.vote?.ballots[student.id] || null,
    myDecor: Object.fromEntries(doneOf(v).map((b) => [b.id, b.decor.filter((d) => d.studentId === student.id).map((d) => d.itemId)])),
    praise: {
      today: sent.find((p) => p.date === today && p.status !== 'rejected') ? true : false,
      // 돌려받은 칭찬은 오늘 것만 알려 줘요 (다시 쓸 수 있게)
      returned: sent.some((p) => p.date === today && p.status === 'rejected') && !sent.some((p) => p.date === today && p.status !== 'rejected'),
      recentTo: sent.filter((p) => p.status !== 'rejected' && p.date > daysBefore(today, PRAISE_GAP_DAYS)).map((p) => p.toId),
      received: praises.filter((p) => p.toId === student.id && p.status === 'approved').slice(-5).reverse().map((p) => ({ from: name(p.fromId), text: p.text, date: p.date })),
    },
  };
}

export function teacherVillageView(db, cls, today = localDate()) {
  const v = villageOf(db, cls);
  const from = daysBefore(today, 13);
  const praises = db.villagePraises.filter((p) => p.classroomId === cls.id);
  const person = (id) => {
    const s = db.students.find((x) => x.id === id);
    return s ? { number: s.number, name: s.name } : { number: 0, name: '(알 수 없음)' };
  };
  // 꺼 두었을 때도 선생님은 지금 상태를 볼 수 있어요
  const wasOn = v.enabled;
  v.enabled = true;
  const pub = publicVillage(db, cls);
  v.enabled = wasOn;
  return {
    ...pub,
    enabled: v.enabled,
    catalog: BUILDING_TYPES.map((t) => ({ ...labelOf(v, t.type), state: v.buildings.find((b) => b.type === t.type)?.completedAt ? 'done' : v.buildings.some((b) => b.type === t.type) ? 'building' : 'none' })),
    tally: v.vote ? tally(db, cls, v) : [],
    pendingPraises: praises.filter((p) => p.status === 'pending').map((p) => ({ id: p.id, date: p.date, text: p.text, from: person(p.fromId), to: person(p.toId) })),
    rows: activeStudents(db, cls)
      .sort((a, b) => a.number - b.number)
      .map((s) => {
        const mats = db.villageMaterials.filter((m) => m.studentId === s.id);
        const recent = db.diaries.filter((d) => d.studentId === s.id && d.date >= from);
        return {
          studentId: s.id, number: s.number, name: s.name,
          earned: mats.filter((m) => m.date >= from).length,
          bag: mats.filter((m) => m.status === 'have').length,
          held: mats.filter((m) => m.status === 'held').length,
          hold: v.holds.includes(s.id),
          vague: recent.filter((d) => d.effort && d.effort !== 'ok').length,
          diaries: recent.length,
          praised: praises.some((p) => p.toId === s.id && p.status === 'approved' && p.date >= daysBefore(today, 29)),
        };
      }),
  };
}
