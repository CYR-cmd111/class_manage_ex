// Live Server / 정적 실행 환경용 인브라우저 백엔드 (localStorage 저장)
// Node 서버 없이 index.html을 Open with Live Server로 열어도 모든 기능이 동일하게 동작합니다!

import {
  GRADE_PRESETS,
  SEL_TAGS,
  EMPATHY_STICKERS,
  BADGES,
  TITLES,
  STARTER_SHOP_ITEMS,
  computeLevelFromXp,
  availableTitles,
  resolveTitleLabel,
  normalizeDiaryEmotions,
  isNegativeEmotion,
  resolveEmotion,
  demoLook,
} from './localPresets.js';
import * as adv from './advancedFeatures.js';
import * as cf from './classFeatures.js';
import * as rw from './roleWork.js';
import * as asg from './assignments.js';
import * as dm from './dailyMath.js';
import * as rec from './recurringTasks.js';
import * as vil from './village.js';
import * as audit from './auditLog.js';
import * as pay from './payroll.js';
import * as qp from './quickPresets.js';
import { ensureDemoBandClasses } from './demoClasses.js';

const STORAGE_KEY = 'with_village_local_db_v1';

const listeners = new Set();

function genId(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function todayLocal(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return todayLocal(d);
}

function currentWeekKey(dateStr = todayLocal()) {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return `W-${todayLocal(new Date(d.setDate(diff)))}`;
}

function isValidPin(pin) {
  return /^\d{4}$/.test(String(pin || ''));
}

function randomPin() {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return String(buf[0] % 10000).padStart(4, '0');
}

// 선생님이 비밀번호를 초기화하면 새 번호를 저장하고, 그 학생이 로그인해 둔 화면은 로그아웃돼요
function resetStudentPin(db, stu, pin) {
  stu.pin = String(pin);
  db.sessions = db.sessions.filter((x) => !(x.role === 'student' && x.studentId === stu.id));
}

function slugifyCode(input) {
  const base = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 20);
  return base || `with-${Math.random().toString(36).slice(2, 6)}`;
}

function csvEscape(val) {
  const s = String(val ?? '');
  return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
}

function seedLocalDb() {
  const teacherId = 'tch_demo';
  const classroomId = 'cls_demo_3_2';
  const preset = GRADE_PRESETS.mid;

  const db = {
    teachers: [{ id: teacherId, username: 'teacher', name: '김하늘 선생님', pinOrPass: '1234', createdAt: new Date().toISOString() }],
    sessions: [],
    classrooms: [
      {
        id: classroomId,
        teacherId,
        className: '3학년 2반 해바라기 마을',
        classCode: 'with-3-2',
        gradeBand: 'mid',
        currencyName: '위드',
        payCycle: 'weekly',
        payDayLabel: '금요일',
        taxRate: preset.defaultTaxRate,
        enableTax: preset.enableTaxByDefault,
        enableBank: preset.enableBankByDefault,
        bankInterestRate: 5,
        diaryRewardXp: 10,
        diaryStreakBonusXp: 20,
        allowStudentPinChange: true,
        classFund: 45,
        classFundGoal: 500,
        classFundReward: '반 전체 보드게임 & 간식 데이 🎉',
        missionGoalXp: 1000,
        missionTitle: '햇살 마을 나무 키우기',
        todayNotice: '오늘의 미션: 친구에게 고운 말 한마디 건네고, 감정일기 쓰기!',
        createdAt: new Date().toISOString(),
      },
    ],
    students: [],
    roles: preset.starterRoles.map((r, idx) => ({ id: `role_demo_${idx + 1}`, classroomId, ...r, isActive: true })),
    roleChecks: [],
    settlements: [],
    transactions: [],
    xpLogs: [],
    shopItems: STARTER_SHOP_ITEMS.map((item, idx) => ({ id: `item_demo_${idx + 1}`, classroomId, ...item, isActive: true })),
    purchases: [],
    diaries: [],
    savingsLogs: [],
  };

  const demoStudents = [
    { num: 1, name: '김민준', species: 'fox', bodyColor: '#FFD1B3', xp: 145, balance: 210, savings: 60, roleIdx: 0, title: 'explorer', ownedAvatar: ['straw_hat'], equipped: { hat: 'straw_hat', pet: null, bg: 'cream' } },
    { num: 2, name: '이서연', species: 'bunny', bodyColor: '#FFE0EB', xp: 185, balance: 260, savings: 100, roleIdx: 1, title: 'explorer', ownedAvatar: ['flower', 'bunny'], equipped: { hat: 'flower', pet: 'bunny', bg: 'mint' } },
    { num: 3, name: '박도윤', species: 'bear', bodyColor: '#EBD4BE', xp: 95, balance: 130, savings: 0, roleIdx: 2, title: 'helper', ownedAvatar: [], equipped: { hat: null, pet: null, bg: 'cream' } },
    { num: 4, name: '최지우', species: 'cat', bodyColor: '#E8DEF8', xp: 165, balance: 190, savings: 80, roleIdx: 3, title: 'explorer', ownedAvatar: ['bear'], equipped: { hat: null, pet: 'bear', bg: 'sunset' } },
    { num: 5, name: '정하준', species: 'shiba', bodyColor: '#FFE8B6', xp: 75, balance: 160, savings: 0, roleIdx: 4, title: 'helper', ownedAvatar: [], equipped: { hat: null, pet: null, bg: 'cream' } },
    { num: 6, name: '강수아', species: 'chick', bodyColor: '#FFF3B0', xp: 120, balance: 175, savings: 50, roleIdx: 5, title: 'explorer', ownedAvatar: ['flower'], equipped: { hat: 'flower', pet: null, bg: 'cream' } },
    { num: 7, name: '조예준', species: 'panda', bodyColor: '#EEF2F5', xp: 60, balance: 115, savings: 0, roleIdx: 0, title: 'helper', ownedAvatar: [], equipped: { hat: null, pet: null, bg: 'cream' } },
    { num: 8, name: '윤채원', species: 'frog', bodyColor: '#D6F0D8', xp: 205, balance: 295, savings: 120, roleIdx: 6, title: 'citizen', ownedAvatar: ['crown', 'bunny', 'mint'], equipped: { hat: 'crown', pet: 'bunny', bg: 'mint' } },
  ];

  demoStudents.forEach((ds) => {
    const id = `stu_demo_${ds.num}`;
    db.students.push({
      id,
      classroomId,
      number: ds.num,
      name: ds.name,
      pin: '1234',
      status: 'active',
      roleId: db.roles[ds.roleIdx].id,
      xp: ds.xp,
      level: computeLevelFromXp(ds.xp).level,
      balance: ds.balance,
      savingsBalance: ds.savings,
      streakCount: ds.num % 2 === 0 ? 3 : 2,
      selectedTitleId: ds.title,
      avatar: { species: ds.species, bodyColor: ds.bodyColor, hat: ds.equipped.hat, pet: ds.equipped.pet, bg: ds.equipped.bg, ...demoLook(ds.num).look },
      ownedAvatarItems: [...ds.ownedAvatar, ...demoLook(ds.num).owned],
      createdAt: new Date().toISOString(),
    });
    for (let d = 1; d <= 2; d++) {
      db.roleChecks.push({ id: genId('chk'), classroomId, date: daysAgo(d), studentId: id, roleId: db.roles[ds.roleIdx].id, status: 'done', settledPeriodKey: null, xpAwarded: true });
    }
    db.transactions.push({
      id: genId('tx'),
      classroomId,
      studentId: id,
      type: 'salary',
      amount: 80,
      balanceAfter: ds.balance,
      reason: '지난주 1인 1역 급여 정산',
      relatedId: null,
      createdBy: teacherId,
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      reversedById: null,
    });
  });

  const sampleDiaries = [
    { stu: 1, d: 2, emotions: ['happy'], intensity: 4, content: '체육 시간에 친구랑 피구를 해서 즐거웠어요!', needHelp: false, sticker: '🌟', reply: '활기찬 하루였네요! 멋져요 😊' },
    { stu: 1, d: 1, emotions: ['calm'], intensity: 3, content: '조용히 독서하니까 마음이 편했어요.', needHelp: false, sticker: '💛', reply: '마음 돌보기를 잘했네요.' },
    { stu: 2, d: 2, emotions: ['excited', 'happy'], intensity: 5, content: '도서 정리할 때 새 책이 와서 신났어요.', needHelp: false, sticker: '👍', reply: '사서 역할 너무 고마워요!' },
    { stu: 2, d: 0, emotions: ['calm'], intensity: 3, content: '오늘 아침 공기가 상쾌해서 기분이 좋았어요.', needHelp: false, sticker: null, reply: null },
    { stu: 3, d: 2, emotions: ['worried'], intensity: 4, content: '숙제가 조금 어려워서 걱정됐어요.', needHelp: false, sticker: '🤗', reply: '어려운 부분은 언제든 물어봐요.' },
    { stu: 3, d: 1, emotions: ['sad'], intensity: 4, content: '쉬는 시간에 같이 놀 친구가 없어서 속상했어요.', needHelp: false, sticker: '💛', reply: '선생님이 도윤이 마음 꼭 기억할게요.' },
    { stu: 3, d: 0, emotions: ['worried', 'sad'], intensity: 5, content: '오늘도 조금 기운이 없어요. 선생님이랑 이야기하고 싶어요.', needHelp: true, sticker: null, reply: null },
    { stu: 6, d: 0, emotions: ['happy'], intensity: 4, content: '급식 메뉴가 좋아하는 거여서 행복해요!', needHelp: false, sticker: null, reply: null },
    { stu: 8, d: 0, emotions: ['excited'], intensity: 5, content: '아바타 왕관 사서 너무 기뻐요!', needHelp: false, sticker: '🌟', reply: '반짝반짝 잘 어울려요!' },
  ];
  sampleDiaries.forEach((sd) => {
    const dt = daysAgo(sd.d);
    db.diaries.push({
      id: genId('dry'),
      classroomId,
      studentId: `stu_demo_${sd.stu}`,
      date: dt,
      emotions: sd.emotions,
      intensity: sd.intensity,
      content: sd.content,
      needHelp: sd.needHelp,
      teacherSticker: sd.sticker,
      teacherReply: sd.reply,
      repliedAt: sd.reply ? new Date(Date.now() - 3600000 * 6).toISOString() : null,
      createdAt: `${dt}T09:00:00.000Z`,
      updatedAt: `${dt}T09:00:00.000Z`,
    });
  });

  db.purchases.push({
    id: genId('pur'),
    classroomId,
    studentId: 'stu_demo_4',
    itemId: db.shopItems[1].id,
    itemName: db.shopItems[1].name,
    category: db.shopItems[1].category,
    icon: db.shopItems[1].icon,
    priceSnapshot: db.shopItems[1].price,
    status: 'pending',
    avatarSlot: null,
    avatarItemId: null,
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    processedAt: null,
  });

  return db;
}

const demoCtx = { genId, secret: (pin) => ({ pin }) };

const ensureNewTables = (db) => vil.ensureVillageTables(rec.ensureRecurringTable(dm.ensureDailyMathTables(db)));

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const db = ensureNewTables(audit.ensureAuditTable(asg.ensureAssignmentTables(adv.ensureAdvancedTables(JSON.parse(raw)))));
      if (adv.seedShopSections(db, genId)) saveDb(db); // 예전 학급에 칭호샵·매점 기본 상품 채우기
      if (adv.seedAvatarCatalog(db, genId)) saveDb(db); // 예전 학급 꾸미기 가게에 새 아이템 채우기
      if (ensureDemoBandClasses(db, demoCtx)) saveDb(db); // 저학년·고학년 예시 학급
      return db;
    }
  } catch {
    // ignore
  }
  const db = ensureNewTables(audit.ensureAuditTable(asg.ensureAssignmentTables(adv.ensureAdvancedTables(seedLocalDb()))));
  db.classrooms.forEach((c) => (c.shopSectionsSeeded = true));
  ensureDemoBandClasses(db, demoCtx); // 저학년·고학년 예시 학급
  saveDb(db);
  return db;
}

function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore
  }
}

function emitLocal(eventType, classroomId) {
  listeners.forEach((fn) => fn({ eventType, classroomId, at: Date.now() }));
}

export function subscribeLocalEvents(onMessage) {
  listeners.add(onMessage);
  const storageHandler = (e) => {
    if (e.key === STORAGE_KEY) onMessage({ eventType: 'economy_updated', at: Date.now() });
  };
  window.addEventListener('storage', storageHandler);
  return () => {
    listeners.delete(onMessage);
    window.removeEventListener('storage', storageHandler);
  };
}

function sanitizeStudent(db, student, includePrivate = false) {
  const lvl = computeLevelFromXp(student.xp);
  const diaryCount = db.diaries.filter((d) => d.studentId === student.id).length;
  const roleChecksDone = db.roleChecks.filter((c) => c.studentId === student.id && c.status === 'done').length;
  const stats = { diaryCount, roleChecksDone };
  const base = {
    id: student.id,
    classroomId: student.classroomId,
    number: student.number,
    name: student.name,
    status: student.status,
    roleId: student.roleId,
    xp: student.xp,
    level: lvl.level,
    currentXp: lvl.currentXp,
    neededXp: lvl.neededXp,
    streakCount: student.streakCount || 0,
    selectedTitleId: student.selectedTitleId || 'villager',
    selectedTitleLabel: resolveTitleLabel(student),
    avatar: student.avatar,
    ownedAvatarItems: student.ownedAvatarItems || [],
    ownedTitles: student.ownedTitles || [],
    badges: BADGES.filter((b) => b.condition({ ...student, level: lvl.level }, stats)).map((b) => ({ id: b.id, name: b.name, icon: b.icon, desc: b.desc })),
    unlockedTitles: availableTitles(student, lvl.level),
  };
  if (includePrivate) {
    base.balance = student.balance;
    base.savingsBalance = student.savingsBalance || 0;
  }
  return base;
}

function addXp(db, classroomId, studentId, amount, category, selTag, reason) {
  const stu = db.students.find((s) => s.id === studentId && s.classroomId === classroomId);
  if (!stu) return null;
  const amt = Math.max(0, Math.round(Number(amount) || 0));
  if (amt <= 0) return { leveledUp: false, newLevel: stu.level };
  const oldLevel = computeLevelFromXp(stu.xp).level;
  stu.xp = (stu.xp || 0) + amt;
  const newLevel = computeLevelFromXp(stu.xp).level;
  stu.level = newLevel;
  db.xpLogs.push({ id: genId('xp'), classroomId, studentId, amount: amt, category, selTag: selTag || null, reason: reason || '', createdAt: new Date().toISOString() });
  return { leveledUp: newLevel > oldLevel, oldLevel, newLevel };
}

function addTx(db, classroomId, studentId, type, amount, reason, createdBy, relatedId = null) {
  const stu = db.students.find((s) => s.id === studentId && s.classroomId === classroomId);
  if (!stu) return null;
  const delta = Math.round(Number(amount) || 0);
  stu.balance = (stu.balance || 0) + delta;
  const tx = { id: genId('tx'), classroomId, studentId, type, amount: delta, balanceAfter: stu.balance, reason: reason || '', relatedId, createdBy: createdBy || 'system', createdAt: new Date().toISOString(), reversedById: null };
  db.transactions.push(tx);
  return tx;
}

function recomputeStreak(db, studentId) {
  const dates = [...new Set(db.diaries.filter((d) => d.studentId === studentId).map((d) => d.date))].sort().reverse();
  if (!dates.length) return 0;
  if (dates[0] !== todayLocal() && dates[0] !== daysAgo(1)) return 0;
  let streak = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = Math.round((new Date(`${dates[i - 1]}T12:00:00`) - new Date(`${dates[i]}T12:00:00`)) / 86400000);
    if (diff === 1) streak += 1;
    else break;
  }
  return streak;
}

function computeAlerts(db, cls) {
  const preset = GRADE_PRESETS[cls.gradeBand] || GRADE_PRESETS.mid;
  const alerts = [];
  for (const s of db.students.filter((x) => x.classroomId === cls.id && x.status === 'active')) {
    const list = db.diaries.filter((d) => d.studentId === s.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    if (!list.length) continue;
    const latest = list[0];
    const reasons = [];
    if (latest.needHelp && latest.date >= daysAgo(3)) reasons.push('선생님께 대화/도움을 요청했어요');
    if (list.length >= 3 && list.slice(0, 3).every((d) => (d.emotions || []).some((e) => isNegativeEmotion(e, preset)))) {
      reasons.push('최근 3회 연속 힘든 감정을 기록했어요');
    }
    if (reasons.length) {
      alerts.push({ studentId: s.id, number: s.number, name: s.name, latestDate: latest.date, latestEmotions: latest.emotions, latestIntensity: latest.intensity, needHelp: latest.needHelp, reasons, replied: Boolean(latest.teacherReply) });
    }
  }
  return alerts;
}

function computeBoard(db, cls) {
  const active = db.students.filter((s) => s.classroomId === cls.id && s.status === 'active');
  const today = todayLocal();
  return {
    className: cls.className,
    classCode: cls.classCode,
    gradeBand: cls.gradeBand,
    currencyName: cls.currencyName,
    todayNotice: cls.todayNotice,
    studentCount: active.length,
    todayDiaryCount: db.diaries.filter((d) => d.classroomId === cls.id && d.date === today).length,
    todayRoleDoneCount: db.roleChecks.filter((c) => c.classroomId === cls.id && c.date === today && c.status === 'done').length,
    totalClassXp: active.reduce((a, s) => a + (s.xp || 0), 0),
    missionTitle: cls.missionTitle || '햇살 마을 나무 키우기',
    missionGoalXp: cls.missionGoalXp || 1000,
    classFund: cls.classFund || 0,
    classFundGoal: cls.classFundGoal || 500,
    classFundReward: cls.classFundReward || '',
  };
}

// 주급 규칙은 payroll.js 한 곳에 있어요 (서버와 같이 씀)
function computeSettlementPreview(db, cls, periodKey = currentWeekKey()) {
  return pay.computeSettlementPreview(db, cls, periodKey, todayLocal());
}

function fail(status, msg) {
  const err = new Error(msg);
  err.status = status;
  throw err;
}

function parseRoster(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => {
      const parts = line.split(/[,\t\s]+/).filter(Boolean);
      if (!parts.length) return null;
      let num = i + 1;
      let name = '';
      let pin = '1234';
      if (/^\d+$/.test(parts[0])) {
        num = Number(parts[0]);
        name = parts[1] || '';
        if (parts[2] && isValidPin(parts[2])) pin = parts[2];
      } else {
        name = parts[0];
        if (parts[1] && isValidPin(parts[1])) pin = parts[1];
      }
      return name ? { number: num, name, pin } : null;
    })
    .filter(Boolean);
}

function makeStudent(classroomId, num, name, pin, idx) {
  return {
    id: genId('stu'),
    classroomId,
    number: Number(num),
    name: String(name).trim(),
    pin,
    status: 'active',
    roleId: null,
    xp: 0,
    level: 1,
    balance: 0,
    savingsBalance: 0,
    streakCount: 0,
    selectedTitleId: 'villager',
    avatar: adv.starterAvatar(idx),
    ownedAvatarItems: [],
    createdAt: new Date().toISOString(),
  };
}

// 감사 로그: 기록할 요청이면 처리 전에 누가·무엇을 챙겨 두고, 성공하면 한 줄 남겨요 (서버 방식과 같은 규칙)
export async function handleLocalApi(path, options = {}, token = '') {
  const method = (options.method || 'GET').toUpperCase();
  const pathname = path.split('?')[0];
  let prepared = null;
  if (method !== 'GET') {
    const pre = loadDb();
    prepared = audit.prepareAudit(pre, method, pathname, token ? pre.sessions.find((s) => s.token === token) : null);
  }
  const result = await handleLocalApiInner(path, options, token);
  if (prepared) {
    const body = options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : {};
    const db = loadDb();
    if (audit.commitAudit(db, genId, prepared, body)) saveDb(db);
  }
  return result;
}

async function handleLocalApiInner(path, options = {}, token = '') {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : {};
  const pathname = path.split('?')[0];
  const db = loadDb();
  const session = token ? db.sessions.find((s) => s.token === token) : null;

  const needTeacher = () => {
    if (!session || session.role !== 'teacher') fail(401, '선생님 로그인이 필요해요.');
    const t = db.teachers.find((x) => x.id === session.teacherId);
    if (!t) fail(401, '선생님 정보를 찾을 수 없습니다.');
    return t;
  };
  const needStudent = () => {
    if (!session || session.role !== 'student') fail(401, '학생 로그인이 필요해요.');
    const s = db.students.find((x) => x.id === session.studentId && x.status === 'active');
    const c = s ? db.classrooms.find((x) => x.id === s.classroomId) : null;
    if (!s || !c) fail(401, '학생 정보를 찾을 수 없습니다.');
    return { student: s, classroom: c };
  };
  // 선생님 본인의 학급/학생/기록만 다룰 수 있게 확인
  const ownedCls = (t, classroomId) => {
    const c = db.classrooms.find((x) => x.id === classroomId && x.teacherId === t.id);
    if (!c) fail(404, '학급을 찾을 수 없습니다.');
    return c;
  };
  const ownedRecord = (t, list, id, label) => {
    const rec = list.find((x) => x.id === id);
    if (!rec || !db.classrooms.some((c) => c.id === rec.classroomId && c.teacherId === t.id)) fail(404, `${label}을(를) 찾을 수 없습니다.`);
    return rec;
  };
  const advCtx = { genId, addTx: (...args) => addTx(db, ...args), addXp: (...args) => addXp(db, ...args) };
  const query = new URLSearchParams(path.split('?')[1] || '');
  // 화면을 열 때: 오늘의 일일수학·주기적 과제가 아직 없으면 만들어요
  const refreshDailyTasks = (cls) => {
    const math = dm.refreshDailyMath(db, genId, cls);
    const tasks = rec.refreshRecurring(db, genId, cls);
    if (math || tasks) saveDb(db);
  };

  if (method === 'GET' && pathname === '/api/presets') {
    return { gradePresets: GRADE_PRESETS, selTags: SEL_TAGS, empathyStickers: EMPATHY_STICKERS, titles: TITLES, lanIp: null, port: location.port };
  }
  if (method === 'POST' && pathname === '/api/teacher/register') {
    const username = String(body.username || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    if (username.length < 2) fail(400, '아이디를 2자 이상 입력해 주세요.');
    if (!name) fail(400, '성함을 입력해 주세요.');
    if (password.length < 4) fail(400, '비밀번호는 4자 이상 입력해 주세요.');
    if (db.teachers.some((t) => t.username === username)) fail(409, '이미 사용 중인 아이디입니다.');
    const t = { id: genId('tch'), username, name, pinOrPass: password, createdAt: new Date().toISOString() };
    const tok = genId('tok');
    db.teachers.push(t);
    db.sessions.push({ token: tok, role: 'teacher', teacherId: t.id });
    saveDb(db);
    return { token: tok, teacher: { id: t.id, username: t.username, name: t.name } };
  }
  if (method === 'POST' && pathname === '/api/teacher/login') {
    const t = db.teachers.find((x) => x.username === String(body.username || '').trim().toLowerCase() && x.pinOrPass === String(body.password || ''));
    if (!t) fail(401, '아이디 또는 비밀번호가 맞지 않아요.');
    const tok = genId('tok');
    db.sessions.push({ token: tok, role: 'teacher', teacherId: t.id });
    saveDb(db);
    return { token: tok, teacher: { id: t.id, username: t.username, name: t.name } };
  }
  if (method === 'POST' && pathname === '/api/logout') {
    db.sessions = db.sessions.filter((s) => s.token !== token);
    saveDb(db);
    return { ok: true };
  }
  if (method === 'GET' && pathname === '/api/me') {
    if (!session) return { role: null };
    if (session.role === 'teacher') {
      const t = db.teachers.find((x) => x.id === session.teacherId);
      return t ? { role: 'teacher', teacher: { id: t.id, username: t.username, name: t.name } } : { role: null };
    }
    const s = db.students.find((x) => x.id === session.studentId && x.status === 'active');
    const c = s ? db.classrooms.find((x) => x.id === s.classroomId) : null;
    return s && c ? { role: 'student', student: sanitizeStudent(db, s, true), classroom: { id: c.id, className: c.className, classCode: c.classCode, gradeBand: c.gradeBand, currencyName: c.currencyName } } : { role: null };
  }

  let m = pathname.match(/^\/api\/classrooms\/code\/([^/]+)$/);
  if (method === 'GET' && m) {
    const code = decodeURIComponent(m[1]).toLowerCase();
    const c = db.classrooms.find((x) => x.classCode.toLowerCase() === code);
    if (!c) fail(404, '학급 코드를 찾을 수 없어요.');
    return {
      classroom: { id: c.id, className: c.className, classCode: c.classCode, gradeBand: c.gradeBand, currencyName: c.currencyName },
      students: db.students.filter((s) => s.classroomId === c.id && s.status === 'active').sort((a, b) => a.number - b.number).map((s) => ({ id: s.id, number: s.number, name: s.name, avatar: s.avatar })),
    };
  }
  m = pathname.match(/^\/api\/board\/([^/]+)$/);
  if (method === 'GET' && m) {
    const c = db.classrooms.find((x) => x.classCode.toLowerCase() === decodeURIComponent(m[1]).toLowerCase());
    if (!c) fail(404, '학급을 찾을 수 없어요.');
    return { ...computeBoard(db, c), village: vil.publicVillage(db, c) };
  }
  if (method === 'POST' && pathname === '/api/student/login') {
    if (!isValidPin(body.pin)) fail(400, '4자리 숫자 비밀번호를 입력해 주세요.');
    const c = db.classrooms.find((x) => x.classCode.toLowerCase() === String(body.classCode || '').toLowerCase());
    const s = c ? db.students.find((x) => x.id === body.studentId && x.classroomId === c.id && x.status === 'active') : null;
    if (!s || s.pin !== String(body.pin)) fail(401, '비밀번호가 맞지 않아요. 다시 눌러볼까요?');
    const tok = genId('tok');
    db.sessions.push({ token: tok, role: 'student', studentId: s.id, classroomId: c.id });
    saveDb(db);
    return { token: tok, student: sanitizeStudent(db, s, true), classroom: { id: c.id, className: c.className, classCode: c.classCode, gradeBand: c.gradeBand, currencyName: c.currencyName } };
  }

  // Teacher APIs
  if (method === 'GET' && pathname === '/api/teacher/classrooms') {
    const t = needTeacher();
    return {
      classrooms: db.classrooms.filter((c) => c.teacherId === t.id).map((c) => ({
        ...c,
        studentCount: db.students.filter((s) => s.classroomId === c.id && s.status === 'active').length,
        pendingPurchases: db.purchases.filter((p) => p.classroomId === c.id && p.status === 'pending').length,
        attentionCount: computeAlerts(db, c).length,
      })),
      lanIp: null,
      port: location.port,
    };
  }
  if (method === 'POST' && pathname === '/api/teacher/classrooms') {
    const t = needTeacher();
    const band = ['low', 'mid', 'high'].includes(body.gradeBand) ? body.gradeBand : 'mid';
    const preset = GRADE_PRESETS[band];
    if (!String(body.className || '').trim()) fail(400, '학급 이름을 입력해 주세요.');
    let classCode = slugifyCode(body.classCode || `with-${band}-${Math.floor(100 + Math.random() * 900)}`);
    while (db.classrooms.some((c) => c.classCode.toLowerCase() === classCode)) {
      classCode = slugifyCode(`${classCode}-${Math.floor(10 + Math.random() * 90)}`);
    }
    const cls = {
      id: genId('cls'),
      teacherId: t.id,
      className: String(body.className || '').trim(),
      classCode,
      gradeBand: band,
      currencyName: '위드',
      payCycle: 'weekly',
      payDay: pay.PAYROLL_DEFAULTS.payDay,
      payDayLabel: pay.WEEKDAY_LABELS[pay.PAYROLL_DEFAULTS.payDay],
      taxRate: preset.defaultTaxRate,
      enableTax: preset.enableTaxByDefault,
      enableBank: preset.enableBankByDefault,
      bankInterestRate: 5,
      diaryRewardXp: 10,
      diaryStreakBonusXp: 20,
      allowStudentPinChange: true,
      classFund: 0,
      classFundGoal: 500,
      classFundReward: '반 전체 간식 & 자유놀이 데이 🎉',
      missionGoalXp: 1000,
      missionTitle: '우리 반 마을 나무 키우기',
      todayNotice: `${preset.icon} 오늘도 즐겁게 1인 1역과 감정일기를 실천해요!`,
      createdAt: new Date().toISOString(),
    };
    db.classrooms.push(cls);
    const roles = preset.starterRoles.map((r) => {
      const rr = { id: genId('role'), classroomId: cls.id, ...r, isActive: true };
      db.roles.push(rr);
      return rr;
    });
    STARTER_SHOP_ITEMS.forEach((it) => db.shopItems.push({ id: genId('item'), classroomId: cls.id, ...it, isActive: true }));
    const roster = parseRoster(body.rosterText);
    roster.forEach((row, i) => {
      const stu = makeStudent(cls.id, row.number, row.name, row.pin, i);
      if (roles.length) stu.roleId = roles[i % roles.length].id;
      db.students.push(stu);
    });
    saveDb(db);
    return { classroom: cls, addedStudents: roster.length };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/dashboard$/);
  if (method === 'GET' && m) {
    const t = needTeacher();
    const cls = ownedCls(t, m[1]);
    refreshDailyTasks(cls);
    const today = todayLocal();
    const students = db.students.filter((s) => s.classroomId === cls.id).sort((a, b) => a.number - b.number).map((s) => sanitizeStudent(db, s, true));
    const active = students.filter((s) => s.status === 'active');
    const diaries = db.diaries.filter((d) => d.classroomId === cls.id).sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
    const todayRoleChecks = db.roleChecks.filter((c) => c.classroomId === cls.id && c.date === today);
    const purchases = db.purchases.filter((p) => p.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const counts = {};
    const recentDiaries = diaries.filter((d) => d.date >= daysAgo(14));
    recentDiaries.forEach((d) => (d.emotions || []).forEach((em) => (counts[em] = (counts[em] || 0) + 1)));
    return {
      today,
      classroom: cls,
      students,
      roles: rw.describeRoles(db.roles.filter((r) => r.classroomId === cls.id && r.isActive)),
      todayRoleChecks,
      ...pay.recentRoleChecks(db, cls, today),
      roleReports: rw.recentRoleReports(db, cls.id),
      titleProposals: rw.describeTitleProposals(db, db.titleProposals.filter((p) => p.classroomId === cls.id && p.status !== 'cancelled')).slice(0, 40),
      roleWork: { ...rw.roleWorkSettings(cls), ...asg.paymasterSettings(cls) },
      assignments: asg.teacherAssignmentsView(db, cls),
      recurringTasks: rec.recurringView(db, cls),
      dailyMath: dm.teacherDailyMathView(db, cls),
      quickPresets: qp.quickPresetsOf(cls),
      village: vil.teacherVillageView(db, cls),
      payroll: pay.payrollSettings(cls),
      shopItems: db.shopItems.filter((i) => i.classroomId === cls.id && i.isActive),
      purchases,
      transactions: db.transactions.filter((x) => x.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      xpLogs: db.xpLogs.filter((x) => x.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      diaries,
      attentionAlerts: computeAlerts(db, cls),
      emotionDistribution: { totalEntries: recentDiaries.length, counts, days: 14 },
      settlementPreview: computeSettlementPreview(db, cls),
      settlements: db.settlements.filter((st) => st.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      summary: {
        activeCount: active.length,
        todayDiaryCount: diaries.filter((d) => d.date === today).length,
        todayDoneCount: todayRoleChecks.filter((c) => c.status === 'done').length,
        pendingPurchases: purchases.filter((p) => p.status === 'pending').length,
        pendingTitleProposals: db.titleProposals.filter((p) => p.classroomId === cls.id && p.status === 'pending').length,
        totalCirculation: active.reduce((a, s) => a + (s.balance || 0), 0),
        totalSavings: active.reduce((a, s) => a + (s.savingsBalance || 0), 0),
        totalClassXp: active.reduce((a, s) => a + (s.xp || 0), 0),
      },
      advanced: adv.advancedSettings(cls),
      credits: adv.advancedSettings(cls).enableCredit
        ? Object.fromEntries(db.students.filter((s) => s.classroomId === cls.id && s.status === 'active').map((s) => [s.id, adv.computeCredit(db, cls, s)]))
        : {},
      seasons: adv.seasonSummaries(db, cls.id),
      hallOfFame: cf.buildHallOfFame(db, cls, (s) => sanitizeStudent(db, s)),
      lanIp: null,
      port: location.port,
    };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settings$/);
  if (method === 'PATCH' && m) {
    const t = needTeacher();
    const cls = ownedCls(t, m[1]);
    // 서버(server.js)의 설정 저장과 같은 규칙: 정해진 항목만, 정해진 범위 안에서 바꿉니다
    if (body.className !== undefined) cls.className = String(body.className).trim() || cls.className;
    if (['low', 'mid', 'high'].includes(body.gradeBand)) cls.gradeBand = body.gradeBand;
    pay.applyPayrollSettings(cls, body);
    if (body.taxRate !== undefined) cls.taxRate = Math.max(0, Math.min(50, Number(body.taxRate) || 0));
    if (body.enableTax !== undefined) cls.enableTax = Boolean(body.enableTax);
    if (body.enableBank !== undefined) cls.enableBank = Boolean(body.enableBank);
    if (body.bankInterestRate !== undefined) cls.bankInterestRate = Math.max(0, Math.min(30, Number(body.bankInterestRate) || 0));
    if (body.diaryRewardXp !== undefined) cls.diaryRewardXp = Math.max(1, Math.min(100, Number(body.diaryRewardXp) || 10));
    if (body.allowStudentPinChange !== undefined) cls.allowStudentPinChange = Boolean(body.allowStudentPinChange);
    if (body.classFundGoal !== undefined) cls.classFundGoal = Math.max(10, Number(body.classFundGoal) || 500);
    if (body.classFundReward !== undefined) cls.classFundReward = String(body.classFundReward).trim();
    if (body.missionTitle !== undefined) cls.missionTitle = String(body.missionTitle).trim();
    if (body.missionGoalXp !== undefined) cls.missionGoalXp = Math.max(100, Number(body.missionGoalXp) || 1000);
    if (body.todayNotice !== undefined) cls.todayNotice = String(body.todayNotice).trim();
    adv.applyAdvancedSettings(cls, body);
    rw.applyRoleWorkSettings(cls, body);
    asg.applyPaymasterSettings(cls, body);
    saveDb(db);
    emitLocal('settings_updated', cls.id);
    return { classroom: cls };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/students$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const cls = ownedCls(t, m[1]);
    const pin = body.pin ? String(body.pin) : '1234';
    if (!String(body.name || '').trim()) fail(400, '학생 이름을 입력해 주세요.');
    if (!isValidPin(pin)) fail(400, '4자리 숫자를 입력해 주세요.');
    const existing = db.students.filter((s) => s.classroomId === cls.id);
    const num = Number(body.number) || existing.reduce((mx, s) => Math.max(mx, s.number), 0) + 1;
    const stu = makeStudent(cls.id, num, body.name, pin, existing.length);
    if (body.roleId) stu.roleId = body.roleId;
    db.students.push(stu);
    if (Number(body.initialBalance) > 0) addTx(db, cls.id, stu.id, 'bonus', Number(body.initialBalance), '초기 정착 위드', t.id);
    saveDb(db);
    emitLocal('students_updated', cls.id);
    return { student: sanitizeStudent(db, stu, true) };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/students\/bulk$/);
  if (method === 'POST' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    const rows = parseRoster(body.rosterText);
    if (!rows.length) fail(400, '추가할 학생 명단을 입력해 주세요.');
    const roles = db.roles.filter((r) => r.classroomId === cls.id && r.isActive);
    const startIdx = db.students.filter((s) => s.classroomId === cls.id).length;
    rows.forEach((row, i) => {
      const stu = makeStudent(cls.id, row.number, row.name, row.pin, startIdx + i);
      if (roles.length) stu.roleId = roles[(startIdx + i) % roles.length].id;
      db.students.push(stu);
    });
    saveDb(db);
    emitLocal('students_updated', cls.id);
    return { addedCount: rows.length };
  }

  m = pathname.match(/^\/api\/teacher\/students\/([^/]+)$/);
  if (method === 'PATCH' && m) {
    const stu = ownedRecord(needTeacher(), db.students, m[1], '학생');
    // 이름·번호·역할·상태만 바꿀 수 있어요 (잔액·XP는 거래 기록으로만 바뀜)
    if (body.name !== undefined) stu.name = String(body.name).trim() || stu.name;
    if (body.number !== undefined) stu.number = Number(body.number) || stu.number;
    if (body.roleId !== undefined) stu.roleId = body.roleId || null;
    if (body.status === 'active' || body.status === 'inactive') stu.status = body.status;
    saveDb(db);
    emitLocal('students_updated', stu.classroomId);
    return { student: sanitizeStudent(db, stu, true) };
  }

  m = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-pin$/);
  if (method === 'POST' && m) {
    const stu = ownedRecord(needTeacher(), db.students, m[1], '학생');
    const pin = body.random ? randomPin() : body.pin ? String(body.pin) : '1234';
    if (!isValidPin(pin)) fail(400, '4자리 숫자를 입력해 주세요.');
    resetStudentPin(db, stu, pin);
    saveDb(db);
    return { ok: true, pin, message: `${stu.name} 학생의 비밀번호가 ${pin}(으)로 초기화되었어요.` };
  }
  // 반 전체(또는 고른 학생들) 비밀번호 한 번에 초기화
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/reset-pins$/);
  if (method === 'POST' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    const random = body.mode === 'random';
    const samePin = body.pin ? String(body.pin) : '1234';
    if (!random && !isValidPin(samePin)) fail(400, '4자리 숫자를 입력해 주세요.');
    const pickIds = Array.isArray(body.studentIds) && body.studentIds.length ? new Set(body.studentIds) : null;
    const targets = db.students
      .filter((s) => s.classroomId === cls.id && s.status === 'active' && (!pickIds || pickIds.has(s.id)))
      .sort((a, b) => a.number - b.number);
    if (!targets.length) fail(400, '초기화할 학생이 없어요.');
    const results = targets.map((s) => {
      const pin = random ? randomPin() : samePin;
      resetStudentPin(db, s, pin);
      return { studentId: s.id, number: s.number, name: s.name, pin };
    });
    saveDb(db);
    return { ok: true, count: results.length, results };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/roles$/);
  if (method === 'POST' && m) {
    ownedCls(needTeacher(), m[1]);
    const role = rw.buildRole(m[1], body, genId); // 역할 도감에서 고른 업무 유형·할 일 목록까지
    db.roles.push(role);
    saveDb(db);
    emitLocal('roles_updated', m[1]);
    return { role };
  }

  m = pathname.match(/^\/api\/teacher\/roles\/([^/]+)$/);
  if (method === 'PATCH' && m) {
    const r = ownedRecord(needTeacher(), db.roles, m[1], '역할');
    rw.patchRole(r, body);
    saveDb(db);
    emitLocal('roles_updated', r.classroomId);
    return { role: r };
  }
  if (method === 'DELETE' && m) {
    const r = ownedRecord(needTeacher(), db.roles, m[1], '역할');
    if (r) {
      r.isActive = false;
      db.students.forEach((s) => { if (s.roleId === r.id) s.roleId = null; });
    }
    saveDb(db);
    emitLocal('roles_updated', r?.classroomId);
    return { ok: true };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/role-checks$/);
  if (method === 'POST' && m) {
    ownedCls(needTeacher(), m[1]);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : todayLocal();
    let xpAwardedCount = 0;
    for (const item of body.checks || []) {
      const stu = db.students.find((s) => s.id === item.studentId && s.classroomId === m[1]);
      if (!stu) continue;
      let ex = db.roleChecks.find((c) => c.classroomId === m[1] && c.date === date && c.studentId === stu.id);
      const wasDone = ex && ex.status === 'done';
      const status = ['done', 'missed', 'absent'].includes(item.status) ? item.status : 'done';
      if (ex) ex.status = status;
      else {
        ex = { id: genId('chk'), classroomId: m[1], date, studentId: stu.id, roleId: stu.roleId, status, settledPeriodKey: null, xpAwarded: false };
        db.roleChecks.push(ex);
      }
      if (status === 'done' && !ex.xpAwarded && !wasDone) {
        const role = db.roles.find((r) => r.id === stu.roleId);
        addXp(db, m[1], stu.id, role ? role.baseXp : 10, 'role', 'responsibility', `${date} 1인 1역 수행`);
        ex.xpAwarded = true;
        xpAwardedCount += 1;
      }
      vil.syncBrick(db, genId, db.classrooms.find((c) => c.id === m[1]), stu.id, date, status);
    }
    saveDb(db);
    emitLocal('roles_updated', m[1]);
    return { ok: true, date, xpAwardedCount };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settle-salaries$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const cls = ownedCls(t, m[1]);
    const periodKey = body.periodKey || currentWeekKey();
    const pv = computeSettlementPreview(db, cls, periodKey);
    if (pv.alreadySettled) fail(409, `${periodKey} 기간은 이미 정산을 완료했어요!`);
    let totalPaid = 0;
    let totalTax = 0;
    for (const it of pv.items) {
      if (it.net > 0) {
        addTx(db, cls.id, it.studentId, 'salary', it.net, pay.salaryReason(periodKey, it), t.id, periodKey);
        totalPaid += it.net;
      }
      totalTax += it.tax;
    }
    cls.classFund = (cls.classFund || 0) + totalTax;
    db.roleChecks.forEach((c) => { if (c.classroomId === cls.id && !c.settledPeriodKey) c.settledPeriodKey = periodKey; });
    db.settlements.push({ id: genId('stl'), classroomId: cls.id, periodKey, totalPaid, totalTax, count: pv.items.length, createdAt: new Date().toISOString() });
    saveDb(db);
    emitLocal('economy_updated', cls.id);
    return { totalPaid, totalTax };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/quick-presets$/);
  if (method === 'PUT' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    let presets;
    try {
      presets = qp.applyQuickPresets(cls, body, genId);
    } catch (err) {
      fail(err.status || 400, err.message);
    }
    saveDb(db);
    return { ok: true, presets };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/manual-reward$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    ownedCls(t, m[1]);
    const ids = Array.isArray(body.studentIds) ? body.studentIds : [];
    const money = Math.round(Number(body.moneyAmount) || 0);
    const xpAmt = Math.max(0, Math.round(Number(body.xpAmount) || 0));
    const reason = String(body.reason || '학급 활동 보상').trim();
    if (!ids.length) fail(400, '학생을 1명 이상 선택해 주세요.');
    if (money === 0 && xpAmt === 0) fail(400, '위드 또는 XP 값을 입력해 주세요.');
    const results = [];
    for (const sid of ids) {
      if (!db.students.some((s) => s.id === sid && s.classroomId === m[1])) continue;
      if (money) addTx(db, m[1], sid, money > 0 ? 'bonus' : 'fine', money, reason, t.id);
      if (xpAmt > 0) results.push({ studentId: sid, ...addXp(db, m[1], sid, xpAmt, 'praise', body.selTag, reason) });
      if (money >= 0) vil.awardWild(db, genId, db.classrooms.find((c) => c.id === m[1]), sid, genId('prz')); // 선생님 칭찬 → 마을 짓기 ✨
    }
    saveDb(db);
    emitLocal('economy_updated', m[1]);
    return { ok: true, count: ids.length, results };
  }

  m = pathname.match(/^\/api\/teacher\/transactions\/([^/]+)\/reverse$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const orig = ownedRecord(t, db.transactions, m[1], '거래 내역');
    if (orig.reversedById || orig.type === 'reversal') fail(409, '이미 취소되었거나 취소 기록입니다.');
    const rev = addTx(db, orig.classroomId, orig.studentId, 'reversal', -orig.amount, `[거래 취소] ${orig.reason}`, t.id, orig.id);
    orig.reversedById = rev.id;
    vil.undoDecor(db, db.classrooms.find((c) => c.id === orig.classroomId), orig);
    saveDb(db);
    emitLocal('economy_updated', orig.classroomId);
    return { ok: true };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/shop-items$/);
  if (method === 'POST' && m) {
    ownedCls(needTeacher(), m[1]);
    let item;
    if (body.category === 'avatar') {
      if (db.shopItems.some((i) => i.classroomId === m[1] && i.isActive !== false && i.category === 'avatar' && i.avatarItemId === body.avatarItemId)) {
        fail(409, '이미 가게에 있는 꾸미기 아이템이에요.');
      }
      item = { id: genId('item'), classroomId: m[1], ...adv.buildAvatarShopItemFromBody(body), isActive: true };
    } else {
      if (!String(body.name || '').trim()) fail(400, '상품 이름을 입력해 주세요.');
      item = { id: genId('item'), classroomId: m[1], name: String(body.name).trim(), category: adv.normalizeShopCategory(body.category), price: Math.max(0, Number(body.price) || 50), stock: Math.max(0, Number(body.stock) || 10), icon: body.icon || '🎁', description: body.description || '', isActive: true };
    }
    db.shopItems.push(item);
    saveDb(db);
    emitLocal('shop_updated', m[1]);
    return { item };
  }

  m = pathname.match(/^\/api\/teacher\/shop-items\/([^/]+)$/);
  if (method === 'DELETE' && m) {
    const i = ownedRecord(needTeacher(), db.shopItems, m[1], '상품');
    i.isActive = false;
    saveDb(db);
    emitLocal('shop_updated', i?.classroomId);
    return { ok: true };
  }

  m = pathname.match(/^\/api\/teacher\/purchases\/([^/]+)\/process$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const p = ownedRecord(t, db.purchases, m[1], '구매 요청');
    rw.processPurchase(db, advCtx, p, body.action, { id: t.id }); // 학생 상인과 같은 규칙
    saveDb(db);
    emitLocal('shop_updated', p.classroomId);
    return { purchase: p };
  }

  // v1.4 학생 칭호 제안 처리 (규칙은 roleWork.js)
  m = pathname.match(/^\/api\/teacher\/title-proposals\/([^/]+)\/process$/);
  if (method === 'POST' && m) {
    const tp = ownedRecord(needTeacher(), db.titleProposals, m[1], '칭호 제안');
    const result = rw.processTitleProposal(db, genId, tp, body);
    saveDb(db);
    emitLocal('shop_updated', tp.classroomId);
    return result;
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/pay-interest$/);
  if (method === 'POST' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    const rate = Number(cls.bankInterestRate || 5);
    let totalInterest = 0;
    let count = 0;
    db.students.filter((s) => s.classroomId === cls.id && s.status === 'active' && (s.savingsBalance || 0) > 0).forEach((s) => {
      const bonus = adv.creditInterestBonus(db, cls, s);
      const interest = Math.max(1, Math.round(((s.savingsBalance || 0) * (rate + bonus)) / 100));
      s.savingsBalance += interest;
      db.savingsLogs.push({ id: genId('sav'), classroomId: cls.id, studentId: s.id, type: 'interest', amount: interest, balanceAfter: s.savingsBalance, createdAt: new Date().toISOString() });
      totalInterest += interest;
      count += 1;
    });
    saveDb(db);
    emitLocal('economy_updated', cls.id);
    return { count, totalInterest };
  }

  m = pathname.match(/^\/api\/teacher\/diaries\/([^/]+)\/reply$/);
  if (method === 'POST' && m) {
    const d = ownedRecord(needTeacher(), db.diaries, m[1], '감정일기');
    d.teacherSticker = body.sticker !== undefined ? body.sticker : d.teacherSticker;
    d.teacherReply = String(body.reply || '').trim();
    d.repliedAt = new Date().toISOString();
    saveDb(db);
    emitLocal('diary_replied', d.classroomId);
    return { diary: d };
  }

  // v1.3: 엑셀 명단 올리기 · 명예의 전당 (규칙은 classFeatures.js)
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/roster-template$/);
  if (method === 'GET' && m) {
    return cf.rosterTemplateRows(db, ownedCls(needTeacher(), m[1]));
  }
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/import$/);
  if (method === 'POST' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    if (body.dryRun) return { plan: cf.planRosterImport(db, cls, body) };
    const ctx = { genId, createStudent: (...a) => makeStudent(...a), setPin: (s, pin) => (s.pin = pin) };
    const result = cf.applyRosterImport(db, ctx, cls, body);
    saveDb(db);
    emitLocal('students_updated', cls.id);
    return { result };
  }
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/hall-of-fame$/);
  if (method === 'PATCH' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    cf.applyHallOfFame(db, cls, body, genId);
    saveDb(db);
    emitLocal('settings_updated', cls.id);
    return { hallOfFame: cf.buildHallOfFame(db, cls, (s) => sanitizeStudent(db, s)) };
  }

  // v1.5: 과제 (assignments.js) · 감사 로그 (auditLog.js)
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/assignments$/);
  if (method === 'POST' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    const assignment = asg.createAssignment(db, genId, cls, body);
    saveDb(db);
    emitLocal('tasks_updated', cls.id);
    return { assignment };
  }
  m = pathname.match(/^\/api\/teacher\/assignments\/([^/]+)$/);
  if ((method === 'PATCH' || method === 'DELETE') && m) {
    const a = ownedRecord(needTeacher(), db.assignments.filter((x) => x.status !== 'deleted'), m[1], '과제');
    if (method === 'PATCH') asg.patchAssignment(a, body);
    else asg.deleteAssignment(db, a);
    saveDb(db);
    emitLocal('tasks_updated', a.classroomId);
    return { assignment: a };
  }
  m = pathname.match(/^\/api\/teacher\/assignments\/([^/]+)\/review$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const a = ownedRecord(t, db.assignments.filter((x) => x.status !== 'deleted'), m[1], '과제');
    const cls = db.classrooms.find((c) => c.id === a.classroomId);
    const results = asg.reviewMany(db, advCtx, cls, { type: 'teacher', id: t.id, name: t.name || '선생님' }, a, body);
    saveDb(db);
    emitLocal('tasks_updated', cls.id);
    emitLocal('economy_updated', cls.id);
    return results;
  }
  // v1.9: 마을 짓기 (규칙은 village.js)
  m = method === 'POST' && pathname.match(vil.TEACHER_VILLAGE_RE);
  if (m) {
    const cls = ownedCls(needTeacher(), m[1]);
    const result = vil.teacherVillageAction(db, advCtx, cls, m[2], body);
    saveDb(db);
    emitLocal('village_updated', cls.id);
    return result;
  }
  // v1.7: 주기적 과제 (recurringTasks.js) · 일일수학 (dailyMath.js)
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/recurring-tasks$/);
  if (method === 'POST' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    const task = rec.createRecurring(db, genId, cls, body);
    rec.refreshRecurring(db, genId, cls);
    saveDb(db);
    emitLocal('tasks_updated', cls.id);
    return { task };
  }
  m = pathname.match(/^\/api\/teacher\/recurring-tasks\/([^/]+)$/);
  if ((method === 'PATCH' || method === 'DELETE') && m) {
    const task = ownedRecord(needTeacher(), db.recurringTasks.filter((x) => !x.deleted), m[1], '과제');
    if (method === 'PATCH') rec.patchRecurring(db, task, body);
    else rec.deleteRecurring(db, task);
    rec.refreshRecurring(db, genId, db.classrooms.find((c) => c.id === task.classroomId));
    saveDb(db);
    emitLocal('tasks_updated', task.classroomId);
    return { task };
  }
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/daily-math(?:\/(generate|questions)(?:\/([^/]+))?)?$/);
  if (m) {
    const cls = ownedCls(needTeacher(), m[1]);
    if (method === 'PATCH' && !m[2]) {
      dm.applyDailyMathSettings(db, cls, body);
      dm.refreshDailyMath(db, genId, cls);
    } else if (method === 'POST' && m[2] === 'generate') dm.generateSet(db, genId, cls);
    else if (method === 'POST' && m[2] === 'questions' && !m[3]) dm.addQuestion(db, genId, cls, body);
    else if (method === 'DELETE' && m[2] === 'questions' && m[3]) dm.deleteQuestion(db, advCtx, cls, m[3]);
    else fail(404, '요청을 찾을 수 없습니다.');
    saveDb(db);
    emitLocal('tasks_updated', cls.id);
    return { dailyMath: dm.teacherDailyMathView(db, cls) };
  }
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/audit$/);
  if (method === 'GET' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    return audit.buildAuditView(db, cls, { who: query.get('who'), kind: query.get('kind'), studentId: query.get('studentId'), limit: query.get('limit') });
  }

  // Phase 3: 학부모 리포트 · 시즌 마무리 (규칙은 advancedFeatures.js)
  m = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/report$/);
  if (method === 'GET' && m) {
    const stu = ownedRecord(needTeacher(), db.students, m[1], '학생');
    const cls = db.classrooms.find((c) => c.id === stu.classroomId);
    return { reports: [adv.buildParentReport(db, cls, stu, query.get('month'))] };
  }
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/reports$/);
  if (method === 'GET' && m) {
    const cls = ownedCls(needTeacher(), m[1]);
    return {
      reports: db.students
        .filter((s) => s.classroomId === cls.id && s.status === 'active')
        .sort((a, b) => a.number - b.number)
        .map((s) => adv.buildParentReport(db, cls, s, query.get('month'))),
    };
  }
  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/season\/close$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const cls = ownedCls(t, m[1]);
    if (String(body.confirmText || '').trim() !== cls.className) fail(400, '확인을 위해 학급 이름을 정확히 입력해 주세요.');
    const season = adv.closeSeason(db, advCtx, cls, body, t.id);
    saveDb(db);
    emitLocal('economy_updated', cls.id);
    return { season };
  }

  // Student APIs
  if (method === 'GET' && pathname === '/api/student/home') {
    const { student, classroom } = needStudent();
    refreshDailyTasks(classroom);
    const today = todayLocal();
    const diaries = db.diaries.filter((d) => d.studentId === student.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    return {
      today,
      classroom: { ...classroom, ...adv.advancedSettings(classroom), ...rw.roleWorkSettings(classroom), payCycle: 'weekly', payDayLabel: pay.payrollSettings(classroom).payDayLabel },
      student: sanitizeStudent(db, student, true),
      role: rw.describeRoles(db.roles.filter((r) => r.id === student.roleId && r.isActive))[0] || null,
      todayCheck: db.roleChecks.find((c) => c.studentId === student.id && c.date === today) || null,
      work: rw.buildWorkView(db, classroom, student, today),
      assignments: asg.studentAssignmentsView(db, classroom, student),
      dailyMath: dm.studentDailyMathView(db, classroom, student),
      village: vil.studentVillageView(db, classroom, student),
      titleProposals: db.titleProposals.filter((p) => p.studentId === student.id && p.status !== 'cancelled').sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 10),
      todayDiary: diaries.find((d) => d.date === today) || null,
      diaries,
      transactions: db.transactions.filter((t) => t.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      xpLogs: db.xpLogs.filter((x) => x.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      shopItems: db.shopItems.filter((i) => i.classroomId === classroom.id && i.isActive),
      purchases: db.purchases.filter((p) => p.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      savingsLogs: db.savingsLogs.filter((l) => l.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      board: computeBoard(db, classroom),
      credit: adv.advancedSettings(classroom).enableCredit ? adv.computeCredit(db, classroom, student) : null,
      seasonRecords: adv.studentSeasonRecords(db, student.id),
      status: cf.studentStatus(db, classroom, student),
      peers: cf.classPeers(db, classroom, (s) => sanitizeStudent(db, s)),
      hallOfFame: (({ settings, ...pub }) => pub)(cf.buildHallOfFame(db, classroom, (s) => sanitizeStudent(db, s))),
    };
  }

  // v1.5: 위드 지급 담당 · 과제 제출/확인
  if (method === 'POST' && pathname === '/api/student/work/grant') {
    const { student, classroom } = needStudent();
    const r = asg.paymasterGrant(db, advCtx, classroom, student, body);
    saveDb(db);
    emitLocal('economy_updated', classroom.id);
    return { count: r.count, amount: r.amount, total: r.total };
  }
  if (method === 'POST' && pathname === '/api/student/work/assignments/review') {
    const { student, classroom } = needStudent();
    const r = asg.paymasterReview(db, advCtx, classroom, student, { submissionId: body.submissionId }, body.action, body);
    saveDb(db);
    emitLocal('tasks_updated', classroom.id);
    emitLocal('economy_updated', classroom.id);
    return { submission: r.submission };
  }
  m = method === 'POST' && pathname.match(vil.STUDENT_VILLAGE_RE);
  if (m) {
    const { student, classroom } = needStudent();
    const result = vil.studentVillageAction(db, advCtx, classroom, student, m[1], body);
    saveDb(db);
    emitLocal('village_updated', classroom.id);
    return result;
  }
  if (method === 'POST' && pathname === '/api/student/daily-math/submit') {
    const { student, classroom } = needStudent();
    const result = dm.submitDailyMath(db, advCtx, classroom, student, body);
    saveDb(db);
    emitLocal('tasks_updated', classroom.id);
    if (result.rewarded) emitLocal('economy_updated', classroom.id);
    return { ...result, dailyMath: dm.studentDailyMathView(db, classroom, student) };
  }
  m = pathname.match(/^\/api\/student\/assignments\/([^/]+)\/submit$/);
  if (method === 'POST' && m) {
    const { student, classroom } = needStudent();
    const submission = asg.submitAssignment(db, genId, classroom, student, m[1], body);
    saveDb(db);
    emitLocal('tasks_updated', classroom.id);
    return { submission };
  }
  // v1.4 내 업무: 업무 보고 · 상인 계산대 · 칭호 제안 (규칙은 roleWork.js)
  if (method === 'POST' && pathname === '/api/student/work/report') {
    const { student, classroom } = needStudent();
    const report = rw.submitRoleReport(db, genId, classroom, student, body, todayLocal());
    saveDb(db);
    emitLocal('roles_updated', classroom.id);
    return { report };
  }
  m = pathname.match(/^\/api\/student\/work\/purchases\/([^/]+)$/);
  if (method === 'POST' && m) {
    const { student, classroom } = needStudent();
    const purchase = rw.merchantProcess(db, advCtx, classroom, student, m[1], body.action);
    saveDb(db);
    emitLocal('shop_updated', classroom.id);
    return { purchase };
  }
  if (method === 'POST' && pathname === '/api/student/title-proposals') {
    const { student, classroom } = needStudent();
    const proposal = rw.proposeTitle(db, genId, classroom, student, body);
    saveDb(db);
    emitLocal('shop_updated', classroom.id);
    return { proposal };
  }
  m = pathname.match(/^\/api\/student\/title-proposals\/([^/]+)\/cancel$/);
  if (method === 'POST' && m) {
    const { student, classroom } = needStudent();
    const proposal = rw.cancelTitleProposal(db, student, m[1]);
    saveDb(db);
    emitLocal('shop_updated', classroom.id);
    return { proposal };
  }

  if (method === 'GET' && pathname === '/api/student/review') {
    const { student, classroom } = needStudent();
    return adv.buildMonthlyReview(db, classroom, student, query.get('month'));
  }

  if (method === 'POST' && pathname === '/api/student/diaries') {
    const { student, classroom } = needStudent();
    const date = todayLocal();
    const preset = GRADE_PRESETS[classroom.gradeBand] || GRADE_PRESETS.mid;
    body.emotions = normalizeDiaryEmotions(body.emotions, preset);
    body.intensity = Math.max(1, Math.min(preset.intensityMax, Number(body.intensity) || 2));
    body.content = String(body.content || '').trim().slice(0, 1000);
    if (!body.emotions.length) fail(400, '오늘의 감정을 1개 이상 골라 주세요!');
    let d = db.diaries.find((x) => x.studentId === student.id && x.date === date);
    let isNew = false;
    let xpRes = null;
    let bonusXp = 0;
    if (d) {
      Object.assign(d, { emotions: body.emotions, intensity: body.intensity, content: String(body.content || '').trim(), needHelp: Boolean(body.needHelp), updatedAt: new Date().toISOString() });
    } else {
      isNew = true;
      d = { id: genId('dry'), classroomId: classroom.id, studentId: student.id, date, emotions: body.emotions, intensity: body.intensity, content: String(body.content || '').trim(), needHelp: Boolean(body.needHelp), teacherSticker: null, teacherReply: null, repliedAt: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      db.diaries.push(d);
      student.streakCount = recomputeStreak(db, student.id);
      xpRes = addXp(db, classroom.id, student.id, Number(classroom.diaryRewardXp || 10), 'diary', 'self', `${date} 감정일기 작성`);
      if (student.streakCount > 0 && student.streakCount % 7 === 0) {
        bonusXp = Number(classroom.diaryStreakBonusXp || 20);
        const br = addXp(db, classroom.id, student.id, bonusXp, 'diary', 'self', `연속 ${student.streakCount}일 보너스`);
        if (br?.leveledUp) { xpRes.leveledUp = true; xpRes.newLevel = br.newLevel; }
      }
    }
    const glass = vil.diaryGlass(db, genId, classroom, student, d, preset.prompts);
    saveDb(db);
    emitLocal('diary_updated', classroom.id);
    return { diary: d, glass, isNew, xpAwarded: isNew ? Number(classroom.diaryRewardXp || 10) + bonusXp : 0, streakBonusXp: bonusXp, leveledUp: Boolean(xpRes?.leveledUp), newLevel: xpRes?.newLevel || student.level, student: sanitizeStudent(db, student, true) };
  }

  if (method === 'POST' && pathname === '/api/student/purchases') {
    const { student, classroom } = needStudent();
    const item = db.shopItems.find((i) => i.id === body.itemId && i.classroomId === classroom.id && i.isActive);
    if (!item) fail(404, '상품을 찾을 수 없어요.');
    adv.checkPurchaseAllowed(db, student, item);
    const p = { id: genId('pur'), classroomId: classroom.id, studentId: student.id, itemId: item.id, itemName: item.name, category: item.category, icon: item.icon, priceSnapshot: item.price, status: 'pending', avatarSlot: item.avatarSlot || null, avatarItemId: item.avatarItemId || null, createdAt: new Date().toISOString(), processedAt: null };
    db.purchases.push(p);
    saveDb(db);
    emitLocal('shop_updated', classroom.id);
    return { purchase: p };
  }

  m = pathname.match(/^\/api\/student\/purchases\/([^/]+)\/use$/);
  if (method === 'POST' && m) {
    const { student, classroom } = needStudent();
    const p = db.purchases.find((x) => x.id === m[1] && x.studentId === student.id);
    if (!p) fail(404, '구매 내역을 찾을 수 없어요.');
    if (p.status !== 'approved') fail(400, '사용할 수 있는 상태가 아니에요.');
    if (!['coupon', 'privilege'].includes(p.category)) fail(400, p.category === 'snack' ? '매점 물건은 선생님이 건네주면 끝나요.' : '쿠폰만 사용할 수 있어요.');
    p.status = 'used';
    p.processedAt = new Date().toISOString();
    saveDb(db);
    emitLocal('shop_updated', classroom.id);
    return { purchase: p };
  }

  if (method === 'POST' && pathname === '/api/student/avatar') {
    const { student, classroom } = needStudent();
    adv.applyAvatarPatch(student, body);
    if (body.selectedTitleId && adv.canSelectTitle(student, body.selectedTitleId, computeLevelFromXp(student.xp).level, TITLES)) {
      student.selectedTitleId = body.selectedTitleId;
    }
    saveDb(db);
    emitLocal('students_updated', classroom.id);
    return { student: sanitizeStudent(db, student, true) };
  }

  if (method === 'POST' && pathname === '/api/student/savings') {
    const { student, classroom } = needStudent();
    if (!classroom.enableBank) fail(400, '우리 반은 아직 은행 기능을 사용하지 않아요.');
    const amt = Math.round(Number(body.amount) || 0);
    if (amt <= 0) fail(400, '1 위드 이상 입력해 주세요.');
    if (body.type === 'deposit') {
      if (student.balance < amt) fail(400, '통장에 있는 위드가 부족해요!');
      addTx(db, classroom.id, student.id, 'savings_in', -amt, '학급 은행 저축 입금', student.id);
      student.savingsBalance = (student.savingsBalance || 0) + amt;
    } else if (body.type === 'withdraw') {
      if ((student.savingsBalance || 0) < amt) fail(400, '저축한 위드가 부족해요!');
      student.savingsBalance -= amt;
      addTx(db, classroom.id, student.id, 'savings_out', amt, '학급 은행 저축 출금', student.id);
    } else fail(400, '입금 또는 출금을 선택해 주세요.');
    db.savingsLogs.push({ id: genId('sav'), classroomId: classroom.id, studentId: student.id, type: body.type, amount: amt, balanceAfter: student.savingsBalance, createdAt: new Date().toISOString() });
    saveDb(db);
    emitLocal('economy_updated', classroom.id);
    return { student: sanitizeStudent(db, student, true) };
  }

  if (method === 'POST' && pathname === '/api/student/pin') {
    const { student, classroom } = needStudent();
    if (!classroom.allowStudentPinChange) fail(403, '선생님이 비밀번호 변경을 잠가 두었어요.');
    if (!isValidPin(body.newPin)) fail(400, '새 비밀번호는 4자리 숫자로 입력해 주세요.');
    if (student.pin !== String(body.oldPin)) fail(401, '지금 비밀번호가 맞지 않아요.');
    student.pin = String(body.newPin);
    saveDb(db);
    return { ok: true };
  }

  fail(404, '요청을 처리할 수 없습니다.');
}

export function downloadLocalExport(classroomId, fmt) {
  const db = loadDb();
  const cls = db.classrooms.find((c) => c.id === classroomId);
  if (!cls) return;
  let blob;
  let filename;
  if (fmt === 'json') {
    const bundle = {
      exportedAt: new Date().toISOString(),
      classroom: cls,
      students: db.students.filter((s) => s.classroomId === cls.id).map(({ pin, ...safe }) => safe),
      roles: db.roles.filter((r) => r.classroomId === cls.id),
      transactions: db.transactions.filter((t) => t.classroomId === cls.id),
      xpLogs: db.xpLogs.filter((x) => x.classroomId === cls.id),
      shopItems: db.shopItems.filter((i) => i.classroomId === cls.id),
      purchases: db.purchases.filter((p) => p.classroomId === cls.id),
      diaries: db.diaries.filter((d) => d.classroomId === cls.id),
      savingsLogs: db.savingsLogs.filter((l) => l.classroomId === cls.id),
      seasons: (db.seasons || []).filter((x) => x.classroomId === cls.id),
    };
    blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
    filename = `with-village-${cls.classCode}.json`;
  } else {
    const lines = ['번호,이름,상태,레벨,XP,보유위드,저축위드,감정일기연속일수,1인1역'];
    db.students.filter((s) => s.classroomId === cls.id).sort((a, b) => a.number - b.number).forEach((s) => {
      const role = db.roles.find((r) => r.id === s.roleId);
      lines.push([s.number, s.name, s.status, s.level, s.xp, s.balance, s.savingsBalance || 0, s.streakCount || 0, role ? role.title : ''].map(csvEscape).join(','));
    });
    blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    filename = `with-village-${cls.classCode}.csv`;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
