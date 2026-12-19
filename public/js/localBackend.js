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
} from './localPresets.js';

const STORAGE_KEY = 'with_village_local_db_v1';
const AVATAR_SPECIES = ['fox', 'bunny', 'bear', 'cat', 'shiba', 'chick', 'panda', 'frog'];
const AVATAR_COLORS = ['#FFD1B3', '#FFE0EB', '#EBD4BE', '#E8DEF8', '#FFE8B6', '#FFF3B0', '#EEF2F5', '#D6F0D8'];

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
    { num: 8, name: '윤채원', species: 'frog', bodyColor: '#D6F0D8', xp: 205, balance: 295, savings: 120, roleIdx: 4, title: 'citizen', ownedAvatar: ['crown', 'bunny', 'mint'], equipped: { hat: 'crown', pet: 'bunny', bg: 'mint' } },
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
      avatar: { species: ds.species, bodyColor: ds.bodyColor, hat: ds.equipped.hat, pet: ds.equipped.pet, bg: ds.equipped.bg },
      ownedAvatarItems: [...ds.ownedAvatar],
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

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const db = seedLocalDb();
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
    selectedTitleLabel: (TITLES.find((t) => t.id === student.selectedTitleId) || TITLES[0]).label,
    avatar: student.avatar,
    ownedAvatarItems: student.ownedAvatarItems || [],
    badges: BADGES.filter((b) => b.condition({ ...student, level: lvl.level }, stats)).map((b) => ({ id: b.id, name: b.name, icon: b.icon, desc: b.desc })),
    unlockedTitles: TITLES.filter((t) => lvl.level >= t.minLevel),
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
  const negIds = new Set(preset.emotions.filter((e) => e.polarity === 'negative').map((e) => e.id));
  const alerts = [];
  for (const s of db.students.filter((x) => x.classroomId === cls.id && x.status === 'active')) {
    const list = db.diaries.filter((d) => d.studentId === s.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    if (!list.length) continue;
    const latest = list[0];
    const reasons = [];
    if (latest.needHelp && latest.date >= daysAgo(3)) reasons.push('선생님께 대화/도움을 요청했어요');
    if (list.length >= 3 && list.slice(0, 3).every((d) => (d.emotions || []).some((e) => negIds.has(e)))) {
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

function computeSettlementPreview(db, cls, periodKey = currentWeekKey()) {
  const items = db.students
    .filter((s) => s.classroomId === cls.id && s.status === 'active')
    .sort((a, b) => a.number - b.number)
    .map((s) => {
      const role = db.roles.find((r) => r.id === s.roleId);
      const checks = db.roleChecks.filter((c) => c.classroomId === cls.id && c.studentId === s.id && !c.settledPeriodKey);
      const done = checks.filter((c) => c.status === 'done').length;
      const missed = checks.filter((c) => c.status === 'missed').length;
      const rate = done + missed > 0 ? done / (done + missed) : 1;
      const gross = role ? Math.round(role.salary * rate) : 0;
      const taxRate = cls.enableTax ? Number(cls.taxRate || 0) : 0;
      const tax = gross > 0 ? Math.round((gross * taxRate) / 100) : 0;
      return {
        studentId: s.id,
        number: s.number,
        name: s.name,
        roleTitle: role ? role.title : '역할 미배정',
        baseSalary: role ? role.salary : 0,
        doneCount: done,
        missedCount: missed,
        ratePercent: Math.round(rate * 100),
        gross,
        tax,
        net: Math.max(0, gross - tax),
      };
    });
  return {
    periodKey,
    alreadySettled: db.settlements.some((st) => st.classroomId === cls.id && st.periodKey === periodKey),
    taxRate: cls.enableTax ? Number(cls.taxRate || 0) : 0,
    totalGross: items.reduce((a, b) => a + b.gross, 0),
    totalTax: items.reduce((a, b) => a + b.tax, 0),
    totalNet: items.reduce((a, b) => a + b.net, 0),
    items,
  };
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
    avatar: { species: AVATAR_SPECIES[idx % AVATAR_SPECIES.length], bodyColor: AVATAR_COLORS[idx % AVATAR_COLORS.length], hat: null, pet: null, bg: 'cream' },
    ownedAvatarItems: [],
    createdAt: new Date().toISOString(),
  };
}

export async function handleLocalApi(path, options = {}, token = '') {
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
    return computeBoard(db, c);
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
    const cls = {
      id: genId('cls'),
      teacherId: t.id,
      className: String(body.className || '').trim(),
      classCode: slugifyCode(body.classCode || `with-${band}-${Math.floor(100 + Math.random() * 900)}`),
      gradeBand: band,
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
    const cls = db.classrooms.find((c) => c.id === m[1] && c.teacherId === t.id);
    if (!cls) fail(404, '학급을 찾을 수 없습니다.');
    const today = todayLocal();
    const students = db.students.filter((s) => s.classroomId === cls.id).sort((a, b) => a.number - b.number).map((s) => sanitizeStudent(db, s, true));
    const active = students.filter((s) => s.status === 'active');
    const diaries = db.diaries.filter((d) => d.classroomId === cls.id).sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
    const todayRoleChecks = db.roleChecks.filter((c) => c.classroomId === cls.id && c.date === today);
    const purchases = db.purchases.filter((p) => p.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const counts = {};
    diaries.forEach((d) => (d.emotions || []).forEach((em) => (counts[em] = (counts[em] || 0) + 1)));
    return {
      today,
      classroom: cls,
      students,
      roles: db.roles.filter((r) => r.classroomId === cls.id && r.isActive),
      todayRoleChecks,
      shopItems: db.shopItems.filter((i) => i.classroomId === cls.id && i.isActive),
      purchases,
      transactions: db.transactions.filter((x) => x.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      xpLogs: db.xpLogs.filter((x) => x.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      diaries,
      attentionAlerts: computeAlerts(db, cls),
      emotionDistribution: { totalEntries: diaries.length, counts, days: 14 },
      settlementPreview: computeSettlementPreview(db, cls),
      settlements: db.settlements.filter((st) => st.classroomId === cls.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      summary: {
        activeCount: active.length,
        todayDiaryCount: diaries.filter((d) => d.date === today).length,
        todayDoneCount: todayRoleChecks.filter((c) => c.status === 'done').length,
        pendingPurchases: purchases.filter((p) => p.status === 'pending').length,
        totalCirculation: active.reduce((a, s) => a + (s.balance || 0), 0),
        totalSavings: active.reduce((a, s) => a + (s.savingsBalance || 0), 0),
        totalClassXp: active.reduce((a, s) => a + (s.xp || 0), 0),
      },
      lanIp: null,
      port: location.port,
    };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settings$/);
  if (method === 'PATCH' && m) {
    const t = needTeacher();
    const cls = db.classrooms.find((c) => c.id === m[1] && c.teacherId === t.id);
    if (!cls) fail(404, '학급을 찾을 수 없습니다.');
    Object.assign(cls, body);
    saveDb(db);
    emitLocal('settings_updated', cls.id);
    return { classroom: cls };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/students$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const cls = db.classrooms.find((c) => c.id === m[1] && c.teacherId === t.id);
    const pin = body.pin || '1234';
    if (!isValidPin(pin)) fail(400, '4자리 숫자를 입력해 주세요.');
    const stu = makeStudent(cls.id, body.number || db.students.length + 1, body.name, pin, db.students.length);
    db.students.push(stu);
    if (Number(body.initialBalance) > 0) addTx(db, cls.id, stu.id, 'bonus', Number(body.initialBalance), '초기 정착 위드', t.id);
    saveDb(db);
    emitLocal('students_updated', cls.id);
    return { student: sanitizeStudent(db, stu, true) };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/students\/bulk$/);
  if (method === 'POST' && m) {
    needTeacher();
    const cls = db.classrooms.find((c) => c.id === m[1]);
    const rows = parseRoster(body.rosterText);
    const roles = db.roles.filter((r) => r.classroomId === cls.id && r.isActive);
    rows.forEach((row, i) => {
      const stu = makeStudent(cls.id, row.number, row.name, row.pin, db.students.length + i);
      if (roles.length) stu.roleId = roles[i % roles.length].id;
      db.students.push(stu);
    });
    saveDb(db);
    emitLocal('students_updated', cls.id);
    return { addedCount: rows.length };
  }

  m = pathname.match(/^\/api\/teacher\/students\/([^/]+)$/);
  if (method === 'PATCH' && m) {
    needTeacher();
    const stu = db.students.find((s) => s.id === m[1]);
    if (!stu) fail(404, '학생을 찾을 수 없습니다.');
    Object.assign(stu, body);
    saveDb(db);
    emitLocal('students_updated', stu.classroomId);
    return { student: sanitizeStudent(db, stu, true) };
  }

  m = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-pin$/);
  if (method === 'POST' && m) {
    needTeacher();
    const stu = db.students.find((s) => s.id === m[1]);
    if (!isValidPin(body.pin)) fail(400, '4자리 숫자를 입력해 주세요.');
    stu.pin = String(body.pin);
    saveDb(db);
    return { ok: true, message: `${stu.name} 학생의 비밀번호가 ${stu.pin}(으)로 초기화되었어요.` };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/roles$/);
  if (method === 'POST' && m) {
    needTeacher();
    const role = { id: genId('role'), classroomId: m[1], title: body.title, description: body.description || '', salary: Number(body.salary) || 50, baseXp: Number(body.baseXp) || 10, capacity: 2, icon: body.icon || '⭐', isActive: true };
    db.roles.push(role);
    saveDb(db);
    emitLocal('roles_updated', m[1]);
    return { role };
  }

  m = pathname.match(/^\/api\/teacher\/roles\/([^/]+)$/);
  if (method === 'DELETE' && m) {
    needTeacher();
    const r = db.roles.find((x) => x.id === m[1]);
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
    needTeacher();
    const date = body.date || todayLocal();
    let xpAwardedCount = 0;
    for (const item of body.checks || []) {
      const stu = db.students.find((s) => s.id === item.studentId && s.classroomId === m[1]);
      if (!stu) continue;
      let ex = db.roleChecks.find((c) => c.classroomId === m[1] && c.date === date && c.studentId === stu.id);
      const wasDone = ex && ex.status === 'done';
      if (ex) ex.status = item.status;
      else {
        ex = { id: genId('chk'), classroomId: m[1], date, studentId: stu.id, roleId: stu.roleId, status: item.status, settledPeriodKey: null, xpAwarded: false };
        db.roleChecks.push(ex);
      }
      if (item.status === 'done' && !ex.xpAwarded && !wasDone) {
        const role = db.roles.find((r) => r.id === stu.roleId);
        addXp(db, m[1], stu.id, role ? role.baseXp : 10, 'role', 'responsibility', `${date} 1인 1역 수행`);
        ex.xpAwarded = true;
        xpAwardedCount += 1;
      }
    }
    saveDb(db);
    emitLocal('roles_updated', m[1]);
    return { ok: true, date, xpAwardedCount };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settle-salaries$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const cls = db.classrooms.find((c) => c.id === m[1]);
    const periodKey = body.periodKey || currentWeekKey();
    const pv = computeSettlementPreview(db, cls, periodKey);
    if (pv.alreadySettled) fail(409, `${periodKey} 기간은 이미 정산을 완료했어요!`);
    let totalPaid = 0;
    let totalTax = 0;
    for (const it of pv.items) {
      if (it.net > 0) {
        addTx(db, cls.id, it.studentId, 'salary', it.net, `${periodKey} ${it.roleTitle} 급여 (${it.ratePercent}%)`, t.id, periodKey);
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

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/manual-reward$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const results = [];
    for (const sid of body.studentIds || []) {
      if (Number(body.moneyAmount)) addTx(db, m[1], sid, body.moneyAmount > 0 ? 'bonus' : 'fine', Number(body.moneyAmount), body.reason, t.id);
      if (Number(body.xpAmount) > 0) results.push({ studentId: sid, ...addXp(db, m[1], sid, Number(body.xpAmount), 'praise', body.selTag, body.reason) });
    }
    saveDb(db);
    emitLocal('economy_updated', m[1]);
    return { ok: true, count: (body.studentIds || []).length, results };
  }

  m = pathname.match(/^\/api\/teacher\/transactions\/([^/]+)\/reverse$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const orig = db.transactions.find((x) => x.id === m[1]);
    if (!orig || orig.reversedById) fail(409, '이미 취소된 거래입니다.');
    const rev = addTx(db, orig.classroomId, orig.studentId, 'reversal', -orig.amount, `[거래 취소] ${orig.reason}`, t.id, orig.id);
    orig.reversedById = rev.id;
    saveDb(db);
    emitLocal('economy_updated', orig.classroomId);
    return { ok: true };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/shop-items$/);
  if (method === 'POST' && m) {
    needTeacher();
    const item = { id: genId('item'), classroomId: m[1], name: body.name, category: body.category || 'coupon', price: Number(body.price) || 50, stock: Number(body.stock) || 10, icon: body.icon || '🎁', description: body.description || '', isActive: true };
    db.shopItems.push(item);
    saveDb(db);
    emitLocal('shop_updated', m[1]);
    return { item };
  }

  m = pathname.match(/^\/api\/teacher\/shop-items\/([^/]+)$/);
  if (method === 'DELETE' && m) {
    needTeacher();
    const i = db.shopItems.find((x) => x.id === m[1]);
    if (i) i.isActive = false;
    saveDb(db);
    emitLocal('shop_updated', i?.classroomId);
    return { ok: true };
  }

  m = pathname.match(/^\/api\/teacher\/purchases\/([^/]+)\/process$/);
  if (method === 'POST' && m) {
    const t = needTeacher();
    const p = db.purchases.find((x) => x.id === m[1]);
    const stu = db.students.find((s) => s.id === p.studentId);
    const item = db.shopItems.find((i) => i.id === p.itemId);
    if (body.action === 'approve') {
      if (stu.balance < p.priceSnapshot) fail(400, '학생의 보유 위드가 부족해요.');
      addTx(db, p.classroomId, p.studentId, 'shop', -p.priceSnapshot, `상점 구매: ${p.itemName}`, t.id, p.id);
      if (item && item.stock < 99) item.stock = Math.max(0, item.stock - 1);
      if (p.category === 'avatar' && p.avatarItemId) {
        if (!stu.ownedAvatarItems.includes(p.avatarItemId)) stu.ownedAvatarItems.push(p.avatarItemId);
        if (p.avatarSlot) stu.avatar[p.avatarSlot] = p.avatarItemId;
      }
      p.status = 'approved';
    } else if (body.action === 'reject') p.status = 'rejected';
    else if (body.action === 'mark_used') p.status = 'used';
    p.processedAt = new Date().toISOString();
    saveDb(db);
    emitLocal('shop_updated', p.classroomId);
    return { purchase: p };
  }

  m = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/pay-interest$/);
  if (method === 'POST' && m) {
    needTeacher();
    const cls = db.classrooms.find((c) => c.id === m[1]);
    const rate = Number(cls.bankInterestRate || 5);
    let totalInterest = 0;
    let count = 0;
    db.students.filter((s) => s.classroomId === cls.id && s.status === 'active' && (s.savingsBalance || 0) > 0).forEach((s) => {
      const interest = Math.max(1, Math.round(((s.savingsBalance || 0) * rate) / 100));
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
    needTeacher();
    const d = db.diaries.find((x) => x.id === m[1]);
    d.teacherSticker = body.sticker !== undefined ? body.sticker : d.teacherSticker;
    d.teacherReply = String(body.reply || '').trim();
    d.repliedAt = new Date().toISOString();
    saveDb(db);
    emitLocal('diary_replied', d.classroomId);
    return { diary: d };
  }

  // Student APIs
  if (method === 'GET' && pathname === '/api/student/home') {
    const { student, classroom } = needStudent();
    const today = todayLocal();
    const diaries = db.diaries.filter((d) => d.studentId === student.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    return {
      today,
      classroom: { ...classroom },
      student: sanitizeStudent(db, student, true),
      role: db.roles.find((r) => r.id === student.roleId && r.isActive) || null,
      todayCheck: db.roleChecks.find((c) => c.studentId === student.id && c.date === today) || null,
      todayDiary: diaries.find((d) => d.date === today) || null,
      diaries,
      transactions: db.transactions.filter((t) => t.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      xpLogs: db.xpLogs.filter((x) => x.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      shopItems: db.shopItems.filter((i) => i.classroomId === classroom.id && i.isActive),
      purchases: db.purchases.filter((p) => p.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      savingsLogs: db.savingsLogs.filter((l) => l.studentId === student.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      board: computeBoard(db, classroom),
    };
  }

  if (method === 'POST' && pathname === '/api/student/diaries') {
    const { student, classroom } = needStudent();
    const date = todayLocal();
    if (!body.emotions?.length) fail(400, '오늘의 감정을 1개 이상 골라 주세요!');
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
    saveDb(db);
    emitLocal('diary_updated', classroom.id);
    return { diary: d, isNew, xpAwarded: isNew ? Number(classroom.diaryRewardXp || 10) + bonusXp : 0, streakBonusXp: bonusXp, leveledUp: Boolean(xpRes?.leveledUp), newLevel: xpRes?.newLevel || student.level, student: sanitizeStudent(db, student, true) };
  }

  if (method === 'POST' && pathname === '/api/student/purchases') {
    const { student, classroom } = needStudent();
    const item = db.shopItems.find((i) => i.id === body.itemId && i.classroomId === classroom.id && i.isActive);
    if (!item) fail(404, '상품을 찾을 수 없어요.');
    if (student.balance < item.price) fail(400, `위드가 부족해요! (필요: ${item.price} 위드)`);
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
    if (p && p.status === 'approved') p.status = 'used';
    saveDb(db);
    emitLocal('shop_updated', classroom.id);
    return { purchase: p };
  }

  if (method === 'POST' && pathname === '/api/student/avatar') {
    const { student, classroom } = needStudent();
    const owned = new Set(student.ownedAvatarItems || []);
    if (body.species) student.avatar.species = body.species;
    if (body.bodyColor) student.avatar.bodyColor = body.bodyColor;
    if (body.hat !== undefined && (body.hat === null || owned.has(body.hat))) student.avatar.hat = body.hat;
    if (body.pet !== undefined && (body.pet === null || owned.has(body.pet))) student.avatar.pet = body.pet;
    if (body.bg !== undefined && (body.bg === 'cream' || owned.has(body.bg))) student.avatar.bg = body.bg;
    if (body.selectedTitleId) student.selectedTitleId = body.selectedTitleId;
    saveDb(db);
    emitLocal('students_updated', classroom.id);
    return { student: sanitizeStudent(db, student, true) };
  }

  if (method === 'POST' && pathname === '/api/student/savings') {
    const { student, classroom } = needStudent();
    const amt = Math.round(Number(body.amount) || 0);
    if (amt <= 0) fail(400, '1 위드 이상 입력해 주세요.');
    if (body.type === 'deposit') {
      if (student.balance < amt) fail(400, '통장에 있는 위드가 부족해요!');
      addTx(db, classroom.id, student.id, 'fine', -amt, '학급 은행 저축 입금', student.id);
      student.savingsBalance = (student.savingsBalance || 0) + amt;
    } else {
      if ((student.savingsBalance || 0) < amt) fail(400, '저축한 위드가 부족해요!');
      student.savingsBalance -= amt;
      addTx(db, classroom.id, student.id, 'bonus', amt, '학급 은행 저축 출금', student.id);
    }
    db.savingsLogs.push({ id: genId('sav'), classroomId: classroom.id, studentId: student.id, type: body.type, amount: amt, balanceAfter: student.savingsBalance, createdAt: new Date().toISOString() });
    saveDb(db);
    emitLocal('economy_updated', classroom.id);
    return { student: sanitizeStudent(db, student, true) };
  }

  if (method === 'POST' && pathname === '/api/student/pin') {
    const { student } = needStudent();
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
      diaries: db.diaries.filter((d) => d.classroomId === cls.id),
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
