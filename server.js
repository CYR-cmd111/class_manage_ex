'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');
const {
  GRADE_PRESETS,
  SEL_TAGS,
  EMPATHY_STICKERS,
  STARTER_SHOP_ITEMS,
  TITLES,
  normalizeDiaryEmotions,
  isNegativeEmotion,
  resolveEmotion,
} = require('./lib/presets');
const {
  Store,
  genId,
  hashSecret,
  verifySecret,
  todayLocal,
  currentWeekKey,
  isValidPin,
  slugifyCode,
} = require('./lib/store');
const adv = require('./public/js/advancedFeatures.js');
const cf = require('./public/js/classFeatures.js');
const rw = require('./public/js/roleWork.js');
const asg = require('./public/js/assignments.js');
const dm = require('./public/js/dailyMath.js');
const rec = require('./public/js/recurringTasks.js');
const audit = require('./public/js/auditLog.js');
const pay = require('./public/js/payroll.js');
const qp = require('./public/js/quickPresets.js');
const vil = require('./public/js/village.js');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const store = new Store();
adv.ensureAdvancedTables(store.db);
asg.ensureAssignmentTables(store.db);
dm.ensureDailyMathTables(store.db);
rec.ensureRecurringTable(store.db);
audit.ensureAuditTable(store.db);
vil.ensureVillageTables(store.db);
if (adv.seedShopSections(store.db, genId)) store.save(); // 예전 학급에 칭호샵·매점 기본 상품 채우기
if (adv.seedAvatarCatalog(store.db, genId)) store.save(); // 예전 학급 꾸미기 가게에 새 아이템 채우기
// 예시 학급: 저학년(with-1-1)·고학년(with-5-1)을 한 번만 추가 (첫 화면 '예시 화면 둘러보기'용)
if (require('./public/js/demoClasses.js').ensureDemoBandClasses(store.db, { genId, secret: (pin) => ({ passwordHash: hashSecret(pin) }) })) store.save();
// Phase 3 공통 규칙(advancedFeatures.js)이 위드 거래를 기록할 때 쓰는 도구
// 화면을 열 때: 오늘의 일일수학·주기적 과제가 아직 없으면 만들어요
function refreshDailyTasks(classroom) {
  const math = dm.refreshDailyMath(store.db, genId, classroom);
  const tasks = rec.refreshRecurring(store.db, genId, classroom);
  if (math || tasks) store.save();
}

const advCtx = {
  genId,
  addTx: (...args) => store.addTransaction(...args),
  addXp: (...args) => store.addXp(...args),
};

// SSE clients grouped by classroomId
const sseClients = new Map(); // clientId -> { res, classroomId, role, studentId }
let sseCounter = 0;

function broadcast(classroomId, eventType, payload = {}) {
  const data = JSON.stringify({ eventType, classroomId, at: Date.now(), ...payload });
  for (const [id, client] of sseClients.entries()) {
    if (client.classroomId === classroomId || client.classroomId === '*') {
      // Never broadcast private diary content over SSE — clients refetch via authorized endpoints
      try {
        client.res.write(`data: ${data}\n\n`);
      } catch {
        sseClients.delete(id);
      }
    }
  }
}

// Simple PIN failure rate limiter
const loginAttempts = new Map(); // key -> { count, lockedUntil }
function checkRateLimit(key) {
  const rec = loginAttempts.get(key);
  if (!rec) return { allowed: true };
  if (rec.lockedUntil && Date.now() < rec.lockedUntil) {
    return { allowed: false, waitSec: Math.ceil((rec.lockedUntil - Date.now()) / 1000) };
  }
  return { allowed: true };
}
function recordLoginFail(key) {
  const rec = loginAttempts.get(key) || { count: 0, lockedUntil: 0 };
  rec.count += 1;
  if (rec.count >= 5) {
    rec.lockedUntil = Date.now() + 15000;
    rec.count = 0;
  }
  loginAttempts.set(key, rec);
}
function clearLoginFail(key) {
  loginAttempts.delete(key);
}

// 선생님이 비밀번호를 초기화하면: 새 번호 저장 + 틀린 횟수 잠금 풀기 + 그 학생이 로그인해 둔 기기는 로그아웃
function randomPin() {
  return String(require('crypto').randomInt(0, 10000)).padStart(4, '0');
}
function resetStudentPin(classroom, student, pin) {
  student.passwordHash = hashSecret(pin);
  clearLoginFail(`stu:${classroom.classCode.toLowerCase()}:${student.id}`);
  store.db.sessions = store.db.sessions.filter((x) => !(x.role === 'student' && x.studentId === student.id));
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function getToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookies = parseCookies(req.headers.cookie);
  return cookies.wv_session || null;
}

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(JSON.stringify(data));
}

function setSessionCookie(token) {
  return `wv_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}`;
}

function clearSessionCookie() {
  return `wv_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('요청 데이터가 너무 큽니다.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve((req._jsonBody = {}));
      try {
        resolve((req._jsonBody = JSON.parse(raw)));
      } catch {
        reject(new Error('올바르지 않은 JSON 형식입니다.'));
      }
    });
    req.on('error', reject);
  });
}

function requireSession(req, res) {
  const session = store.getSession(getToken(req));
  if (!session) {
    sendJson(res, 401, { error: '로그인이 필요해요.' });
    return null;
  }
  return session;
}

function requireTeacher(req, res) {
  const session = requireSession(req, res);
  if (!session) return null;
  if (session.role !== 'teacher') {
    sendJson(res, 403, { error: '선생님 계정으로 로그인해 주세요.' });
    return null;
  }
  const teacher = store.db.teachers.find((t) => t.id === session.teacherId);
  if (!teacher) {
    sendJson(res, 401, { error: '선생님 정보를 찾을 수 없습니다.' });
    return null;
  }
  return { session, teacher };
}

function requireStudent(req, res) {
  const session = requireSession(req, res);
  if (!session) return null;
  if (session.role !== 'student') {
    sendJson(res, 403, { error: '학생 계정으로 로그인해 주세요.' });
    return null;
  }
  const student = store.db.students.find((s) => s.id === session.studentId && s.status === 'active');
  if (!student) {
    sendJson(res, 401, { error: '학생 정보를 찾을 수 없습니다.' });
    return null;
  }
  const classroom = store.db.classrooms.find((c) => c.id === student.classroomId);
  if (!classroom) {
    sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    return null;
  }
  return { session, student, classroom };
}

function getOwnedClassroom(teacher, classroomId) {
  return store.db.classrooms.find((c) => c.id === classroomId && c.teacherId === teacher.id) || null;
}

function createStudentRecord(classroomId, num, name, pin, idxHint = 0) {
  return {
    id: genId('stu'),
    classroomId,
    number: Number(num),
    name: String(name).trim(),
    passwordHash: hashSecret(pin),
    status: 'active',
    roleId: null,
    xp: 0,
    level: 1,
    balance: 0,
    savingsBalance: 0,
    streakCount: 0,
    selectedTitleId: 'villager',
    avatar: adv.starterAvatar(idxHint),
    ownedAvatarItems: [],
    createdAt: new Date().toISOString(),
  };
}

// 엑셀 명단 올리기(classFeatures.js)가 학생을 만들고 비밀번호를 바꿀 때 쓰는 도구
const importCtx = {
  genId,
  createStudent: (...args) => createStudentRecord(...args),
  setPin: (student, pin) => {
    student.passwordHash = hashSecret(pin);
  },
};

function parseBulkRosterText(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[,\t\s]+/).filter(Boolean);
    if (!parts.length) continue;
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
    if (!name) continue;
    parsed.push({ number: num, name, pin });
  }
  return parsed;
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function computeEmotionDistribution(classroomId, days = 14) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = todayLocal(cutoff);
  const diaries = store.db.diaries.filter((d) => d.classroomId === classroomId && d.date >= cutoffStr);
  const counts = {};
  for (const d of diaries) {
    for (const em of d.emotions || []) {
      counts[em] = (counts[em] || 0) + 1;
    }
  }
  return { totalEntries: diaries.length, counts, days };
}

// 주급 규칙은 public/js/payroll.js 한 곳에 있어요 (브라우저 단독 방식과 같이 씀)
function computeSettlementPreview(classroom, periodKey) {
  return pay.computeSettlementPreview(store.db, classroom, periodKey || currentWeekKey(), todayLocal());
}

function getLocalLanIp() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const info of ifaces[name] || []) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return null;
}

async function handleApi(req, res, urlObj) {
  const method = req.method;
  const pathname = urlObj.pathname;

  // --- Health & Presets ---
  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
  }

  if (method === 'GET' && pathname === '/api/presets') {
    return sendJson(res, 200, {
      gradePresets: GRADE_PRESETS,
      selTags: SEL_TAGS,
      empathyStickers: EMPATHY_STICKERS,
      titles: TITLES,
      lanIp: getLocalLanIp(),
      port: PORT,
    });
  }

  // --- SSE Events ---
  if (method === 'GET' && pathname === '/api/events') {
    const session = store.getSession(getToken(req));
    const codeParam = urlObj.searchParams.get('code');
    let classroomId = null;
    if (session?.role === 'student') {
      classroomId = session.classroomId;
    } else if (session?.role === 'teacher') {
      classroomId = urlObj.searchParams.get('classroomId') || '*';
    } else if (codeParam) {
      const cls = store.db.classrooms.find((c) => c.classCode === codeParam);
      classroomId = cls ? cls.id : null;
    }
    if (!classroomId) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');
    const id = ++sseCounter;
    sseClients.set(id, { res, classroomId });
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(id);
      }
    }, 25000);
    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(id);
    });
    return;
  }

  // --- Auth ---
  if (method === 'POST' && pathname === '/api/teacher/register') {
    const body = await readBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    if (!username || username.length < 2) {
      return sendJson(res, 400, { error: '선생님 아이디를 2자 이상 입력해 주세요.' });
    }
    if (!name) {
      return sendJson(res, 400, { error: '선생님 성함(또는 호칭)을 입력해 주세요.' });
    }
    if (password.length < 4) {
      return sendJson(res, 400, { error: '비밀번호는 4자 이상 입력해 주세요.' });
    }
    if (store.db.teachers.some((t) => t.username === username)) {
      return sendJson(res, 409, { error: '이미 사용 중인 아이디입니다.' });
    }
    const teacher = {
      id: genId('tch'),
      username,
      name,
      passwordHash: hashSecret(password),
      createdAt: new Date().toISOString(),
    };
    store.db.teachers.push(teacher);
    const session = store.createSession({ role: 'teacher', teacherId: teacher.id });
    return sendJson(
      res,
      201,
      { token: session.token, teacher: { id: teacher.id, username: teacher.username, name: teacher.name } },
      { 'Set-Cookie': setSessionCookie(session.token) }
    );
  }

  if (method === 'POST' && pathname === '/api/teacher/login') {
    const body = await readBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    const rlKey = `tch:${username}`;
    const rl = checkRateLimit(rlKey);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `잠시 후 다시 시도해 주세요 (${rl.waitSec}초).` });
    }
    const teacher = store.db.teachers.find((t) => t.username === username);
    if (!teacher || !verifySecret(password, teacher.passwordHash)) {
      recordLoginFail(rlKey);
      return sendJson(res, 401, { error: '아이디 또는 비밀번호가 맞지 않아요.' });
    }
    clearLoginFail(rlKey);
    const session = store.createSession({ role: 'teacher', teacherId: teacher.id });
    return sendJson(
      res,
      200,
      { token: session.token, teacher: { id: teacher.id, username: teacher.username, name: teacher.name } },
      { 'Set-Cookie': setSessionCookie(session.token) }
    );
  }

  if (method === 'POST' && pathname === '/api/logout') {
    store.deleteSession(getToken(req));
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
  }

  if (method === 'GET' && pathname === '/api/me') {
    const session = store.getSession(getToken(req));
    if (!session) return sendJson(res, 200, { role: null });
    if (session.role === 'teacher') {
      const teacher = store.db.teachers.find((t) => t.id === session.teacherId);
      if (!teacher) return sendJson(res, 200, { role: null });
      return sendJson(res, 200, {
        role: 'teacher',
        teacher: { id: teacher.id, username: teacher.username, name: teacher.name },
      });
    }
    if (session.role === 'student') {
      const student = store.db.students.find((s) => s.id === session.studentId && s.status === 'active');
      const classroom = student ? store.db.classrooms.find((c) => c.id === student.classroomId) : null;
      if (!student || !classroom) return sendJson(res, 200, { role: null });
      return sendJson(res, 200, {
        role: 'student',
        student: store.sanitizeStudent(student, true),
        classroom: {
          id: classroom.id,
          className: classroom.className,
          classCode: classroom.classCode,
          gradeBand: classroom.gradeBand,
          currencyName: classroom.currencyName,
        },
      });
    }
    return sendJson(res, 200, { role: null });
  }

  // --- Public Classroom Join & Student Login ---
  let match = pathname.match(/^\/api\/classrooms\/code\/([^/]+)$/);
  if (method === 'GET' && match) {
    const code = decodeURIComponent(match[1]).toLowerCase();
    const classroom = store.db.classrooms.find((c) => c.classCode.toLowerCase() === code);
    if (!classroom) return sendJson(res, 404, { error: '학급 코드를 찾을 수 없어요. 코드를 다시 확인해 주세요.' });
    const students = store.db.students
      .filter((s) => s.classroomId === classroom.id && s.status === 'active')
      .sort((a, b) => a.number - b.number)
      .map((s) => ({
        id: s.id,
        number: s.number,
        name: s.name,
        avatar: s.avatar,
      }));
    return sendJson(res, 200, {
      classroom: {
        id: classroom.id,
        className: classroom.className,
        classCode: classroom.classCode,
        gradeBand: classroom.gradeBand,
        currencyName: classroom.currencyName,
      },
      students,
    });
  }

  match = pathname.match(/^\/api\/board\/([^/]+)$/);
  if (method === 'GET' && match) {
    const code = decodeURIComponent(match[1]).toLowerCase();
    const classroom = store.db.classrooms.find((c) => c.classCode.toLowerCase() === code);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없어요.' });
    return sendJson(res, 200, { ...store.computeBoardSummary(classroom), village: vil.publicVillage(store.db, classroom) });
  }

  if (method === 'POST' && pathname === '/api/student/login') {
    const body = await readBody(req);
    const code = String(body.classCode || '').trim().toLowerCase();
    const studentId = String(body.studentId || '').trim();
    const pin = String(body.pin || '').trim();
    if (!isValidPin(pin)) {
      return sendJson(res, 400, { error: '4자리 숫자 비밀번호를 입력해 주세요.' });
    }
    const rlKey = `stu:${code}:${studentId}`;
    const rl = checkRateLimit(rlKey);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: `비밀번호를 여러 번 틀렸어요. ${rl.waitSec}초 뒤에 다시 해볼까요?` });
    }
    const classroom = store.db.classrooms.find((c) => c.classCode.toLowerCase() === code);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없어요.' });
    const student = store.db.students.find(
      (s) => s.id === studentId && s.classroomId === classroom.id && s.status === 'active'
    );
    if (!student || !verifySecret(pin, student.passwordHash)) {
      recordLoginFail(rlKey);
      return sendJson(res, 401, { error: '비밀번호가 맞지 않아요. 다시 눌러볼까요?' });
    }
    clearLoginFail(rlKey);
    const session = store.createSession({ role: 'student', studentId: student.id, classroomId: classroom.id });
    return sendJson(
      res,
      200,
      {
        token: session.token,
        student: store.sanitizeStudent(student, true),
        classroom: {
          id: classroom.id,
          className: classroom.className,
          classCode: classroom.classCode,
          gradeBand: classroom.gradeBand,
          currencyName: classroom.currencyName,
        },
      },
      { 'Set-Cookie': setSessionCookie(session.token) }
    );
  }

  // --- Teacher Classroom Management ---
  if (method === 'GET' && pathname === '/api/teacher/classrooms') {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const list = store.db.classrooms
      .filter((c) => c.teacherId === auth.teacher.id)
      .map((c) => {
        const studentCount = store.db.students.filter((s) => s.classroomId === c.id && s.status === 'active').length;
        const pendingPurchases = store.db.purchases.filter((p) => p.classroomId === c.id && p.status === 'pending').length;
        return {
          ...c,
          studentCount,
          pendingPurchases,
          attentionCount: store.computeAttentionAlerts(c).length,
        };
      });
    return sendJson(res, 200, { classrooms: list, lanIp: getLocalLanIp(), port: PORT });
  }

  if (method === 'POST' && pathname === '/api/teacher/classrooms') {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const body = await readBody(req);
    const className = String(body.className || '').trim();
    const gradeBand = ['low', 'mid', 'high'].includes(body.gradeBand) ? body.gradeBand : 'mid';
    const preset = GRADE_PRESETS[gradeBand];
    if (!className) {
      return sendJson(res, 400, { error: '학급 이름을 입력해 주세요.' });
    }
    let classCode = slugifyCode(body.classCode || `with-${gradeBand}-${Math.floor(100 + Math.random() * 900)}`);
    while (store.db.classrooms.some((c) => c.classCode.toLowerCase() === classCode)) {
      classCode = slugifyCode(`${classCode}-${Math.floor(10 + Math.random() * 90)}`);
    }
    const classroom = {
      id: genId('cls'),
      teacherId: auth.teacher.id,
      className,
      classCode,
      gradeBand,
      currencyName: '위드',
      payCycle: 'weekly',
      payDay: pay.PAYROLL_DEFAULTS.payDay,
      payDayLabel: pay.WEEKDAY_LABELS[pay.PAYROLL_DEFAULTS.payDay],
      taxRate: body.taxRate !== undefined ? Math.max(0, Math.min(50, Number(body.taxRate))) : preset.defaultTaxRate,
      enableTax: body.enableTax !== undefined ? Boolean(body.enableTax) : preset.enableTaxByDefault,
      enableBank: body.enableBank !== undefined ? Boolean(body.enableBank) : preset.enableBankByDefault,
      bankInterestRate: 5,
      diaryRewardXp: Number(body.diaryRewardXp) > 0 ? Number(body.diaryRewardXp) : 10,
      diaryStreakBonusXp: 20,
      allowStudentPinChange: body.allowStudentPinChange !== undefined ? Boolean(body.allowStudentPinChange) : true,
      classFund: 0,
      classFundGoal: 500,
      classFundReward: '반 전체 간식 & 자유놀이 데이 🎉',
      missionGoalXp: 1000,
      missionTitle: '우리 반 마을 나무 키우기',
      todayNotice: `${preset.icon} 오늘도 즐겁게 1인 1역과 감정일기를 실천해요!`,
      createdAt: new Date().toISOString(),
    };
    store.db.classrooms.push(classroom);

    // Seed grade-appropriate starter roles
    const createdRoles = preset.starterRoles.map((r) => {
      const role = { id: genId('role'), classroomId: classroom.id, ...r, isActive: true };
      store.db.roles.push(role);
      return role;
    });

    // Seed starter shop items
    STARTER_SHOP_ITEMS.forEach((item) => {
      store.db.shopItems.push({ id: genId('item'), classroomId: classroom.id, ...item, isActive: true });
    });

    // Optional initial roster bulk text
    const rosterRows = parseBulkRosterText(body.rosterText || '');
    rosterRows.forEach((row, idx) => {
      const stu = createStudentRecord(classroom.id, row.number, row.name, row.pin, idx);
      if (createdRoles.length) stu.roleId = createdRoles[idx % createdRoles.length].id;
      store.db.students.push(stu);
    });

    store.save();
    return sendJson(res, 201, { classroom, addedStudents: rosterRows.length });
  }

  // --- Teacher Classroom Dashboard & Settings ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/dashboard$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });

    refreshDailyTasks(classroom);
    const today = todayLocal();
    const students = store.db.students
      .filter((s) => s.classroomId === classroom.id)
      .sort((a, b) => a.number - b.number)
      .map((s) => store.sanitizeStudent(s, true));
    const roles = store.db.roles.filter((r) => r.classroomId === classroom.id && r.isActive);
    const todayRoleChecks = store.db.roleChecks.filter((c) => c.classroomId === classroom.id && c.date === today);
    const shopItems = store.db.shopItems.filter((i) => i.classroomId === classroom.id && i.isActive);
    const purchases = store.db.purchases
      .filter((p) => p.classroomId === classroom.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 100);
    const transactions = store.db.transactions
      .filter((t) => t.classroomId === classroom.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 120);
    const xpLogs = store.db.xpLogs
      .filter((x) => x.classroomId === classroom.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 60);
    const diaries = store.db.diaries
      .filter((d) => d.classroomId === classroom.id)
      .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
    const activeStudents = students.filter((s) => s.status === 'active');
    const todayDiaryCount = diaries.filter((d) => d.date === today).length;
    const todayDoneCount = todayRoleChecks.filter((c) => c.status === 'done').length;

    return sendJson(res, 200, {
      today,
      classroom,
      students,
      roles: rw.describeRoles(roles),
      todayRoleChecks,
      ...pay.recentRoleChecks(store.db, classroom, today),
      roleReports: rw.recentRoleReports(store.db, classroom.id),
      titleProposals: rw.describeTitleProposals(
        store.db,
        store.db.titleProposals.filter((p) => p.classroomId === classroom.id && p.status !== 'cancelled')
      ).slice(0, 40),
      roleWork: { ...rw.roleWorkSettings(classroom), ...asg.paymasterSettings(classroom) },
      assignments: asg.teacherAssignmentsView(store.db, classroom),
      recurringTasks: rec.recurringView(store.db, classroom),
      dailyMath: dm.teacherDailyMathView(store.db, classroom),
      quickPresets: qp.quickPresetsOf(classroom),
      village: vil.teacherVillageView(store.db, classroom),
      payroll: pay.payrollSettings(classroom),
      shopItems,
      purchases,
      transactions,
      xpLogs,
      diaries,
      attentionAlerts: store.computeAttentionAlerts(classroom),
      emotionDistribution: computeEmotionDistribution(classroom.id, 14),
      settlementPreview: computeSettlementPreview(classroom),
      settlements: store.db.settlements
        .filter((st) => st.classroomId === classroom.id)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, 20),
      summary: {
        activeCount: activeStudents.length,
        todayDiaryCount,
        todayDoneCount,
        pendingPurchases: purchases.filter((p) => p.status === 'pending').length,
        pendingTitleProposals: store.db.titleProposals.filter((p) => p.classroomId === classroom.id && p.status === 'pending').length,
        totalCirculation: activeStudents.reduce((acc, s) => acc + (s.balance || 0), 0),
        totalSavings: activeStudents.reduce((acc, s) => acc + (s.savingsBalance || 0), 0),
        totalClassXp: activeStudents.reduce((acc, s) => acc + (s.xp || 0), 0),
      },
      advanced: adv.advancedSettings(classroom),
      credits: adv.advancedSettings(classroom).enableCredit
        ? Object.fromEntries(
            store.db.students
              .filter((s) => s.classroomId === classroom.id && s.status === 'active')
              .map((s) => [s.id, adv.computeCredit(store.db, classroom, s)])
          )
        : {},
      seasons: adv.seasonSummaries(store.db, classroom.id),
      hallOfFame: cf.buildHallOfFame(store.db, classroom, (s) => store.sanitizeStudent(s)),
      lanIp: getLocalLanIp(),
      port: PORT,
    });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settings$/);
  if (method === 'PATCH' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    if (body.className !== undefined) classroom.className = String(body.className).trim() || classroom.className;
    if (['low', 'mid', 'high'].includes(body.gradeBand)) classroom.gradeBand = body.gradeBand;
    pay.applyPayrollSettings(classroom, body);
    if (body.taxRate !== undefined) classroom.taxRate = Math.max(0, Math.min(50, Number(body.taxRate) || 0));
    if (body.enableTax !== undefined) classroom.enableTax = Boolean(body.enableTax);
    if (body.enableBank !== undefined) classroom.enableBank = Boolean(body.enableBank);
    if (body.bankInterestRate !== undefined) classroom.bankInterestRate = Math.max(0, Math.min(30, Number(body.bankInterestRate) || 0));
    if (body.diaryRewardXp !== undefined) classroom.diaryRewardXp = Math.max(1, Math.min(100, Number(body.diaryRewardXp) || 10));
    if (body.allowStudentPinChange !== undefined) classroom.allowStudentPinChange = Boolean(body.allowStudentPinChange);
    if (body.classFundGoal !== undefined) classroom.classFundGoal = Math.max(10, Number(body.classFundGoal) || 500);
    if (body.classFundReward !== undefined) classroom.classFundReward = String(body.classFundReward).trim();
    if (body.missionTitle !== undefined) classroom.missionTitle = String(body.missionTitle).trim();
    if (body.missionGoalXp !== undefined) classroom.missionGoalXp = Math.max(100, Number(body.missionGoalXp) || 1000);
    if (body.todayNotice !== undefined) classroom.todayNotice = String(body.todayNotice).trim();
    adv.applyAdvancedSettings(classroom, body);
    rw.applyRoleWorkSettings(classroom, body);
    asg.applyPaymasterSettings(classroom, body);
    store.save();
    broadcast(classroom.id, 'settings_updated');
    return sendJson(res, 200, { classroom });
  }

  // --- Teacher Students Management ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/students$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const existing = store.db.students.filter((s) => s.classroomId === classroom.id);
    const num = Number(body.number) || (existing.reduce((m, s) => Math.max(m, s.number), 0) + 1);
    const pin = body.pin ? String(body.pin) : '1234';
    if (!name) return sendJson(res, 400, { error: '학생 이름을 입력해 주세요.' });
    if (!isValidPin(pin)) return sendJson(res, 400, { error: '비밀번호는 4자리 숫자로 입력해 주세요.' });
    const stu = createStudentRecord(classroom.id, num, name, pin, existing.length);
    if (body.roleId) stu.roleId = body.roleId;
    if (Number(body.initialBalance) > 0) {
      store.db.students.push(stu);
      store.addTransaction(classroom.id, stu.id, 'bonus', Number(body.initialBalance), '초기 정착 위드', auth.teacher.id);
    } else {
      store.db.students.push(stu);
    }
    store.save();
    broadcast(classroom.id, 'students_updated');
    return sendJson(res, 201, { student: store.sanitizeStudent(stu, true) });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/students\/bulk$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const rows = parseBulkRosterText(body.rosterText || '');
    if (!rows.length) return sendJson(res, 400, { error: '추가할 학생 명단을 입력해 주세요.' });
    const roles = store.db.roles.filter((r) => r.classroomId === classroom.id && r.isActive);
    const startIdx = store.db.students.filter((s) => s.classroomId === classroom.id).length;
    const added = [];
    rows.forEach((row, idx) => {
      const stu = createStudentRecord(classroom.id, row.number, row.name, row.pin, startIdx + idx);
      if (roles.length) stu.roleId = roles[(startIdx + idx) % roles.length].id;
      store.db.students.push(stu);
      added.push(store.sanitizeStudent(stu, true));
    });
    store.save();
    broadcast(classroom.id, 'students_updated');
    return sendJson(res, 201, { addedCount: added.length, students: added });
  }

  match = pathname.match(/^\/api\/teacher\/students\/([^/]+)$/);
  if (method === 'PATCH' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const student = store.db.students.find((s) => s.id === match[1]);
    if (!student || !getOwnedClassroom(auth.teacher, student.classroomId)) {
      return sendJson(res, 404, { error: '학생을 찾을 수 없습니다.' });
    }
    const body = await readBody(req);
    if (body.name !== undefined) student.name = String(body.name).trim() || student.name;
    if (body.number !== undefined) student.number = Number(body.number) || student.number;
    if (body.roleId !== undefined) student.roleId = body.roleId || null;
    if (body.status === 'active' || body.status === 'inactive') student.status = body.status;
    store.save();
    broadcast(student.classroomId, 'students_updated');
    return sendJson(res, 200, { student: store.sanitizeStudent(student, true) });
  }

  match = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-pin$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const student = store.db.students.find((s) => s.id === match[1]);
    const classroom = student && getOwnedClassroom(auth.teacher, student.classroomId);
    if (!classroom) return sendJson(res, 404, { error: '학생을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const pin = body.random ? randomPin() : body.pin ? String(body.pin) : '1234';
    if (!isValidPin(pin)) return sendJson(res, 400, { error: '4자리 숫자를 입력해 주세요.' });
    resetStudentPin(classroom, student, pin);
    store.save();
    return sendJson(res, 200, {
      ok: true,
      pin,
      message: `${student.name} 학생의 비밀번호가 ${pin}(으)로 초기화되었어요.`,
    });
  }

  // 반 전체(또는 고른 학생들) 비밀번호 한 번에 초기화: 모두 같은 번호 / 학생마다 무작위 번호
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/reset-pins$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const random = body.mode === 'random';
    const samePin = body.pin ? String(body.pin) : '1234';
    if (!random && !isValidPin(samePin)) return sendJson(res, 400, { error: '4자리 숫자를 입력해 주세요.' });
    const pickIds = Array.isArray(body.studentIds) && body.studentIds.length ? new Set(body.studentIds) : null;
    const targets = store.db.students
      .filter((s) => s.classroomId === classroom.id && s.status === 'active' && (!pickIds || pickIds.has(s.id)))
      .sort((a, b) => a.number - b.number);
    if (!targets.length) return sendJson(res, 400, { error: '초기화할 학생이 없어요.' });
    const results = targets.map((s) => {
      const pin = random ? randomPin() : samePin;
      resetStudentPin(classroom, s, pin);
      return { studentId: s.id, number: s.number, name: s.name, pin };
    });
    store.save();
    return sendJson(res, 200, { ok: true, count: results.length, results });
  }

  // --- Teacher Roles & Role Checks ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/roles$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const role = rw.buildRole(classroom.id, body, genId); // 역할 도감에서 고른 업무 유형·할 일 목록까지
    store.db.roles.push(role);
    store.save();
    broadcast(classroom.id, 'roles_updated');
    return sendJson(res, 201, { role });
  }

  match = pathname.match(/^\/api\/teacher\/roles\/([^/]+)$/);
  if (method === 'PATCH' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const role = store.db.roles.find((r) => r.id === match[1]);
    if (!role || !getOwnedClassroom(auth.teacher, role.classroomId)) {
      return sendJson(res, 404, { error: '역할을 찾을 수 없습니다.' });
    }
    const body = await readBody(req);
    rw.patchRole(role, body);
    store.save();
    broadcast(role.classroomId, 'roles_updated');
    return sendJson(res, 200, { role });
  }

  if (method === 'DELETE' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const role = store.db.roles.find((r) => r.id === match[1]);
    if (!role || !getOwnedClassroom(auth.teacher, role.classroomId)) {
      return sendJson(res, 404, { error: '역할을 찾을 수 없습니다.' });
    }
    role.isActive = false;
    store.db.students.forEach((s) => {
      if (s.roleId === role.id) s.roleId = null;
    });
    store.save();
    broadcast(role.classroomId, 'roles_updated');
    return sendJson(res, 200, { ok: true });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/role-checks$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '') ? body.date : todayLocal();
    const checks = Array.isArray(body.checks) ? body.checks : [];
    let xpAwardedCount = 0;

    for (const item of checks) {
      const student = store.db.students.find((s) => s.id === item.studentId && s.classroomId === classroom.id);
      if (!student) continue;
      const status = ['done', 'missed', 'absent'].includes(item.status) ? item.status : 'done';
      let existing = store.db.roleChecks.find(
        (c) => c.classroomId === classroom.id && c.date === date && c.studentId === student.id
      );
      const wasDone = existing && existing.status === 'done';
      if (existing) {
        existing.status = status;
        existing.roleId = student.roleId;
      } else {
        existing = {
          id: genId('chk'),
          classroomId: classroom.id,
          date,
          studentId: student.id,
          roleId: student.roleId,
          status,
          settledPeriodKey: null,
          xpAwarded: false,
        };
        store.db.roleChecks.push(existing);
      }
      // Prevent duplicate XP for same student & date
      if (status === 'done' && !existing.xpAwarded && !wasDone) {
        const role = store.db.roles.find((r) => r.id === student.roleId);
        const xpAmt = role ? role.baseXp : 10;
        store.addXp(classroom.id, student.id, xpAmt, 'role', 'responsibility', `${date} ${role ? role.title : '1인 1역'} 수행`);
        existing.xpAwarded = true;
        xpAwardedCount += 1;
      }
      vil.syncBrick(store.db, genId, classroom, student.id, date, status);
    }
    store.save();
    broadcast(classroom.id, 'roles_updated');
    return sendJson(res, 200, { ok: true, date, xpAwardedCount });
  }

  // --- Salary Settlement ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settlement-preview$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const periodKey = urlObj.searchParams.get('periodKey') || currentWeekKey();
    return sendJson(res, 200, computeSettlementPreview(classroom, periodKey));
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/settle-salaries$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const periodKey = String(body.periodKey || currentWeekKey()).trim();
    const preview = computeSettlementPreview(classroom, periodKey);
    if (preview.alreadySettled) {
      return sendJson(res, 409, { error: `${periodKey} 기간은 이미 급여 정산을 완료했어요! 중복 지급을 막았습니다.` });
    }
    let totalPaid = 0;
    let totalTax = 0;
    for (const item of preview.items) {
      if (item.net > 0) {
        store.addTransaction(
          classroom.id,
          item.studentId,
          'salary',
          item.net,
          pay.salaryReason(periodKey, item),
          auth.teacher.id,
          periodKey
        );
        totalPaid += item.net;
      }
      totalTax += item.tax;
    }
    if (totalTax > 0) {
      classroom.classFund = (classroom.classFund || 0) + totalTax;
    }
    store.db.roleChecks.forEach((c) => {
      if (c.classroomId === classroom.id && !c.settledPeriodKey) {
        c.settledPeriodKey = periodKey;
      }
    });
    const settlement = {
      id: genId('stl'),
      classroomId: classroom.id,
      periodKey,
      totalPaid,
      totalTax,
      count: preview.items.length,
      createdAt: new Date().toISOString(),
    };
    store.db.settlements.push(settlement);
    store.save();
    broadcast(classroom.id, 'economy_updated');
    return sendJson(res, 200, { settlement, totalPaid, totalTax });
  }

  // --- Manual Reward / Fine / XP + SEL Tag & Reversal ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/quick-presets$/);
  if (method === 'PUT' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    try {
      const presets = qp.applyQuickPresets(classroom, body, genId);
      store.save();
      return sendJson(res, 200, { ok: true, presets });
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/manual-reward$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    const studentIds = Array.isArray(body.studentIds) ? body.studentIds : [];
    const moneyAmount = Math.round(Number(body.moneyAmount) || 0);
    const xpAmount = Math.max(0, Math.round(Number(body.xpAmount) || 0));
    const reason = String(body.reason || '학급 활동 보상').trim();
    const selTag = body.selTag || null;
    if (!studentIds.length) return sendJson(res, 400, { error: '학생을 1명 이상 선택해 주세요.' });
    if (moneyAmount === 0 && xpAmount === 0) return sendJson(res, 400, { error: '위드 또는 XP 값을 입력해 주세요.' });

    const results = [];
    for (const sid of studentIds) {
      const stu = store.db.students.find((s) => s.id === sid && s.classroomId === classroom.id);
      if (!stu) continue;
      if (moneyAmount !== 0) {
        const type = moneyAmount > 0 ? 'bonus' : 'fine';
        store.addTransaction(classroom.id, sid, type, moneyAmount, reason, auth.teacher.id);
      }
      if (xpAmount > 0) {
        const xpRes = store.addXp(classroom.id, sid, xpAmount, 'praise', selTag, reason);
        results.push({ studentId: sid, leveledUp: xpRes?.leveledUp, newLevel: xpRes?.newLevel });
      }
      if (moneyAmount >= 0) vil.awardWild(store.db, genId, classroom, sid, genId('prz')); // 선생님 칭찬 → 마을 짓기 ✨
    }
    store.save();
    broadcast(classroom.id, 'economy_updated');
    return sendJson(res, 200, { ok: true, count: studentIds.length, results });
  }

  match = pathname.match(/^\/api\/teacher\/transactions\/([^/]+)\/reverse$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const orig = store.db.transactions.find((t) => t.id === match[1]);
    if (!orig || !getOwnedClassroom(auth.teacher, orig.classroomId)) {
      return sendJson(res, 404, { error: '거래 내역을 찾을 수 없습니다.' });
    }
    if (orig.reversedById || orig.type === 'reversal') {
      return sendJson(res, 409, { error: '이미 취소되었거나 취소 기록입니다.' });
    }
    const rev = store.addTransaction(
      orig.classroomId,
      orig.studentId,
      'reversal',
      -orig.amount,
      `[거래 취소] ${orig.reason}`,
      auth.teacher.id,
      orig.id
    );
    orig.reversedById = rev.id;
    vil.undoDecor(store.db, getOwnedClassroom(auth.teacher, orig.classroomId), orig);
    store.save();
    broadcast(orig.classroomId, 'economy_updated');
    return sendJson(res, 200, { ok: true, reversal: rev });
  }

  // --- Teacher Shop Items & Purchases ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/shop-items$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    let item;
    if (body.category === 'avatar') {
      const already = store.db.shopItems.find(
        (i) => i.classroomId === classroom.id && i.isActive !== false && i.category === 'avatar' && i.avatarItemId === body.avatarItemId
      );
      if (already) return sendJson(res, 409, { error: '이미 가게에 있는 꾸미기 아이템이에요.' });
      item = { id: genId('item'), classroomId: classroom.id, ...adv.buildAvatarShopItemFromBody(body), isActive: true };
    } else {
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: '상품 이름을 입력해 주세요.' });
      item = {
        id: genId('item'),
        classroomId: classroom.id,
        name,
        category: adv.normalizeShopCategory(body.category),
        price: Math.max(0, Number(body.price) || 50),
        stock: Math.max(0, Number(body.stock) || 10),
        icon: String(body.icon || '🎁'),
        description: String(body.description || '').trim(),
        avatarSlot: null,
        avatarItemId: null,
        isActive: true,
      };
    }
    store.db.shopItems.push(item);
    store.save();
    broadcast(classroom.id, 'shop_updated');
    return sendJson(res, 201, { item });
  }

  match = pathname.match(/^\/api\/teacher\/shop-items\/([^/]+)$/);
  if (method === 'PATCH' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const item = store.db.shopItems.find((i) => i.id === match[1]);
    if (!item || !getOwnedClassroom(auth.teacher, item.classroomId)) {
      return sendJson(res, 404, { error: '상품을 찾을 수 없습니다.' });
    }
    const body = await readBody(req);
    if (body.name !== undefined) item.name = String(body.name).trim() || item.name;
    if (body.price !== undefined) item.price = Math.max(0, Number(body.price) || 0);
    if (body.stock !== undefined) item.stock = Math.max(0, Number(body.stock) || 0);
    if (body.description !== undefined) item.description = String(body.description).trim();
    if (body.icon !== undefined) item.icon = String(body.icon);
    store.save();
    broadcast(item.classroomId, 'shop_updated');
    return sendJson(res, 200, { item });
  }

  if (method === 'DELETE' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const item = store.db.shopItems.find((i) => i.id === match[1]);
    if (!item || !getOwnedClassroom(auth.teacher, item.classroomId)) {
      return sendJson(res, 404, { error: '상품을 찾을 수 없습니다.' });
    }
    item.isActive = false;
    store.save();
    broadcast(item.classroomId, 'shop_updated');
    return sendJson(res, 200, { ok: true });
  }

  match = pathname.match(/^\/api\/teacher\/purchases\/([^/]+)\/process$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const purchase = store.db.purchases.find((p) => p.id === match[1]);
    if (!purchase || !getOwnedClassroom(auth.teacher, purchase.classroomId)) {
      return sendJson(res, 404, { error: '구매 요청을 찾을 수 없습니다.' });
    }
    const body = await readBody(req);
    // 'approve' | 'reject' | 'mark_used' — 학생 상인과 같은 규칙 (roleWork.js)
    rw.processPurchase(store.db, advCtx, purchase, body.action, { id: auth.teacher.id });
    store.save();
    broadcast(purchase.classroomId, 'shop_updated');
    return sendJson(res, 200, { purchase });
  }

  // --- v1.4 학생 칭호 제안 처리 (규칙은 roleWork.js) ---
  match = pathname.match(/^\/api\/teacher\/title-proposals\/([^/]+)\/process$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const proposal = store.db.titleProposals.find((p) => p.id === match[1]);
    if (!proposal || !getOwnedClassroom(auth.teacher, proposal.classroomId)) {
      return sendJson(res, 404, { error: '칭호 제안을 찾을 수 없습니다.' });
    }
    const body = await readBody(req);
    const result = rw.processTitleProposal(store.db, genId, proposal, body);
    store.save();
    broadcast(proposal.classroomId, 'shop_updated');
    return sendJson(res, 200, result);
  }

  // --- Teacher Bank Interest ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/pay-interest$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const rate = Number(classroom.bankInterestRate || 5);
    let totalInterest = 0;
    let count = 0;
    store.db.students
      .filter((s) => s.classroomId === classroom.id && s.status === 'active' && (s.savingsBalance || 0) > 0)
      .forEach((s) => {
        const bonus = adv.creditInterestBonus(store.db, classroom, s);
        const interest = Math.max(1, Math.round(((s.savingsBalance || 0) * (rate + bonus)) / 100));
        s.savingsBalance = (s.savingsBalance || 0) + interest;
        store.db.savingsLogs.push({
          id: genId('sav'),
          classroomId: classroom.id,
          studentId: s.id,
          type: 'interest',
          amount: interest,
          balanceAfter: s.savingsBalance,
          createdAt: new Date().toISOString(),
        });
        totalInterest += interest;
        count += 1;
      });
    store.save();
    broadcast(classroom.id, 'economy_updated');
    return sendJson(res, 200, { ok: true, count, totalInterest, rate });
  }

  // --- v1.5: 과제 (규칙은 assignments.js) · 감사 로그 (auditLog.js) ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/assignments$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const assignment = asg.createAssignment(store.db, genId, classroom, await readBody(req));
    store.save();
    broadcast(classroom.id, 'tasks_updated');
    return sendJson(res, 201, { assignment });
  }

  match = pathname.match(/^\/api\/teacher\/assignments\/([^/]+)$/);
  if ((method === 'PATCH' || method === 'DELETE') && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const a = store.db.assignments.find((x) => x.id === match[1] && x.status !== 'deleted');
    if (!a || !getOwnedClassroom(auth.teacher, a.classroomId)) return sendJson(res, 404, { error: '과제를 찾을 수 없습니다.' });
    if (method === 'PATCH') asg.patchAssignment(a, await readBody(req));
    else asg.deleteAssignment(store.db, a);
    store.save();
    broadcast(a.classroomId, 'tasks_updated');
    return sendJson(res, 200, { assignment: a });
  }

  match = pathname.match(/^\/api\/teacher\/assignments\/([^/]+)\/review$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const a = store.db.assignments.find((x) => x.id === match[1] && x.status !== 'deleted');
    const classroom = a && getOwnedClassroom(auth.teacher, a.classroomId);
    if (!classroom) return sendJson(res, 404, { error: '과제를 찾을 수 없습니다.' });
    const body = await readBody(req);
    const reviewer = { type: 'teacher', id: auth.teacher.id, name: auth.teacher.name || '선생님' };
    const results = asg.reviewMany(store.db, advCtx, classroom, reviewer, a, body);
    store.save();
    broadcast(classroom.id, 'tasks_updated');
    broadcast(classroom.id, 'economy_updated');
    return sendJson(res, 200, results);
  }

  // --- v1.9: 마을 짓기 (village.js) ---
  match = method === 'POST' && pathname.match(vil.TEACHER_VILLAGE_RE);
  if (match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const result = vil.teacherVillageAction(store.db, advCtx, classroom, match[2], await readBody(req));
    store.save();
    broadcast(classroom.id, 'village_updated');
    return sendJson(res, 200, result);
  }

  // --- v1.7: 주기적 과제 (recurringTasks.js) · 일일수학 (dailyMath.js) ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/recurring-tasks$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const task = rec.createRecurring(store.db, genId, classroom, await readBody(req));
    rec.refreshRecurring(store.db, genId, classroom);
    store.save();
    broadcast(classroom.id, 'tasks_updated');
    return sendJson(res, 201, { task });
  }

  match = pathname.match(/^\/api\/teacher\/recurring-tasks\/([^/]+)$/);
  if ((method === 'PATCH' || method === 'DELETE') && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const task = store.db.recurringTasks.find((x) => x.id === match[1] && !x.deleted);
    const classroom = task && getOwnedClassroom(auth.teacher, task.classroomId);
    if (!classroom) return sendJson(res, 404, { error: '과제를 찾을 수 없습니다.' });
    if (method === 'PATCH') rec.patchRecurring(store.db, task, await readBody(req));
    else rec.deleteRecurring(store.db, task);
    rec.refreshRecurring(store.db, genId, classroom);
    store.save();
    broadcast(classroom.id, 'tasks_updated');
    return sendJson(res, 200, { task });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/daily-math(?:\/(generate|questions)(?:\/([^/]+))?)?$/);
  if (match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = method === 'DELETE' ? {} : await readBody(req);
    if (method === 'PATCH' && !match[2]) {
      dm.applyDailyMathSettings(store.db, classroom, body);
      dm.refreshDailyMath(store.db, genId, classroom);
    } else if (method === 'POST' && match[2] === 'generate') dm.generateSet(store.db, genId, classroom);
    else if (method === 'POST' && match[2] === 'questions' && !match[3]) dm.addQuestion(store.db, genId, classroom, body);
    else if (method === 'DELETE' && match[2] === 'questions' && match[3]) dm.deleteQuestion(store.db, advCtx, classroom, match[3]);
    else return sendJson(res, 404, { error: '요청을 찾을 수 없습니다.' });
    store.save();
    broadcast(classroom.id, 'tasks_updated');
    return sendJson(res, 200, { dailyMath: dm.teacherDailyMathView(store.db, classroom) });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/audit$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const q = urlObj.searchParams;
    return sendJson(res, 200, audit.buildAuditView(store.db, classroom, { who: q.get('who'), kind: q.get('kind'), studentId: q.get('studentId'), limit: q.get('limit') }));
  }

  // --- Phase 3: 학부모 리포트 · 시즌 마무리 ---
  // --- v1.3: 엑셀 명단 올리기 · 명예의 전당 (규칙은 classFeatures.js) ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/roster-template$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    return sendJson(res, 200, cf.rosterTemplateRows(store.db, classroom));
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/import$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    if (body.dryRun) return sendJson(res, 200, { plan: cf.planRosterImport(store.db, classroom, body) });
    const result = cf.applyRosterImport(store.db, importCtx, classroom, body);
    store.save();
    broadcast(classroom.id, 'students_updated');
    broadcast(classroom.id, 'roles_updated');
    return sendJson(res, 200, { result });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/hall-of-fame$/);
  if (method === 'PATCH' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    cf.applyHallOfFame(store.db, classroom, body, genId);
    store.save();
    broadcast(classroom.id, 'settings_updated');
    return sendJson(res, 200, { hallOfFame: cf.buildHallOfFame(store.db, classroom, (s) => store.sanitizeStudent(s)) });
  }

  match = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/report$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const student = store.db.students.find((s) => s.id === match[1]);
    const classroom = student ? getOwnedClassroom(auth.teacher, student.classroomId) : null;
    if (!classroom) return sendJson(res, 404, { error: '학생을 찾을 수 없습니다.' });
    return sendJson(res, 200, { reports: [adv.buildParentReport(store.db, classroom, student, urlObj.searchParams.get('month'))] });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/reports$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const month = urlObj.searchParams.get('month');
    const reports = store.db.students
      .filter((s) => s.classroomId === classroom.id && s.status === 'active')
      .sort((a, b) => a.number - b.number)
      .map((s) => adv.buildParentReport(store.db, classroom, s, month));
    return sendJson(res, 200, { reports });
  }

  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/season\/close$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const body = await readBody(req);
    if (String(body.confirmText || '').trim() !== classroom.className) {
      return sendJson(res, 400, { error: '확인을 위해 학급 이름을 정확히 입력해 주세요.' });
    }
    const season = adv.closeSeason(store.db, advCtx, classroom, body, auth.teacher.id);
    store.save();
    broadcast(classroom.id, 'economy_updated');
    return sendJson(res, 200, { season });
  }

  // --- Teacher Emotion Diaries ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/diaries$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const dateFilter = urlObj.searchParams.get('date');
    const studentFilter = urlObj.searchParams.get('studentId');
    let list = store.db.diaries.filter((d) => d.classroomId === classroom.id);
    if (dateFilter) list = list.filter((d) => d.date === dateFilter);
    if (studentFilter) list = list.filter((d) => d.studentId === studentFilter);
    list.sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
    return sendJson(res, 200, { diaries: list });
  }

  match = pathname.match(/^\/api\/teacher\/diaries\/([^/]+)\/reply$/);
  if (method === 'POST' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const diary = store.db.diaries.find((d) => d.id === match[1]);
    if (!diary || !getOwnedClassroom(auth.teacher, diary.classroomId)) {
      return sendJson(res, 404, { error: '감정일기를 찾을 수 없습니다.' });
    }
    const body = await readBody(req);
    diary.teacherSticker = body.sticker !== undefined ? body.sticker : diary.teacherSticker;
    diary.teacherReply = String(body.reply || '').trim();
    diary.repliedAt = new Date().toISOString();
    store.save();
    broadcast(diary.classroomId, 'diary_replied', { studentId: diary.studentId });
    return sendJson(res, 200, { diary });
  }

  // --- Teacher Exports (CSV & JSON) ---
  match = pathname.match(/^\/api\/teacher\/classrooms\/([^/]+)\/export\/(json|csv)$/);
  if (method === 'GET' && match) {
    const auth = requireTeacher(req, res);
    if (!auth) return;
    const classroom = getOwnedClassroom(auth.teacher, match[1]);
    if (!classroom) return sendJson(res, 404, { error: '학급을 찾을 수 없습니다.' });
    const fmt = match[2];
    if (fmt === 'json') {
      const bundle = {
        exportedAt: new Date().toISOString(),
        classroom,
        students: store.db.students
          .filter((s) => s.classroomId === classroom.id)
          .map(({ passwordHash, ...safe }) => safe),
        roles: store.db.roles.filter((r) => r.classroomId === classroom.id),
        transactions: store.db.transactions.filter((t) => t.classroomId === classroom.id),
        xpLogs: store.db.xpLogs.filter((x) => x.classroomId === classroom.id),
        shopItems: store.db.shopItems.filter((i) => i.classroomId === classroom.id),
        purchases: store.db.purchases.filter((p) => p.classroomId === classroom.id),
        diaries: store.db.diaries.filter((d) => d.classroomId === classroom.id),
        savingsLogs: store.db.savingsLogs.filter((l) => l.classroomId === classroom.id),
        seasons: store.db.seasons.filter((x) => x.classroomId === classroom.id),
      };
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="with-village-${classroom.classCode}.json"`,
      });
      return res.end(JSON.stringify(bundle, null, 2));
    }
    const students = store.db.students
      .filter((s) => s.classroomId === classroom.id)
      .sort((a, b) => a.number - b.number);
    const lines = ['번호,이름,상태,레벨,XP,보유위드,저축위드,감정일기연속일수,1인1역'];
    students.forEach((s) => {
      const role = store.db.roles.find((r) => r.id === s.roleId);
      lines.push(
        [s.number, s.name, s.status, s.level, s.xp, s.balance, s.savingsBalance || 0, s.streakCount || 0, role ? role.title : '']
          .map(csvEscape)
          .join(',')
      );
    });
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="with-village-${classroom.classCode}.csv"`,
    });
    return res.end('\uFEFF' + lines.join('\n'));
  }

  // --- Student Routes (Strictly scoped to own studentId) ---
  if (method === 'GET' && pathname === '/api/student/home') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const { student, classroom } = auth;
    refreshDailyTasks(classroom);
    const today = todayLocal();
    const rawRole = store.db.roles.find((r) => r.id === student.roleId && r.isActive) || null;
    const role = rawRole ? rw.describeRoles([rawRole])[0] : null;
    const todayCheck = store.db.roleChecks.find((c) => c.studentId === student.id && c.date === today) || null;
    const myDiaries = store.db.diaries
      .filter((d) => d.studentId === student.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    const todayDiary = myDiaries.find((d) => d.date === today) || null;
    const transactions = store.db.transactions
      .filter((t) => t.studentId === student.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 60);
    const xpLogs = store.db.xpLogs
      .filter((x) => x.studentId === student.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 30);
    const shopItems = store.db.shopItems.filter((i) => i.classroomId === classroom.id && i.isActive);
    const purchases = store.db.purchases
      .filter((p) => p.studentId === student.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 40);
    const savingsLogs = store.db.savingsLogs
      .filter((l) => l.studentId === student.id)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .slice(0, 30);

    return sendJson(res, 200, {
      today,
      classroom: {
        id: classroom.id,
        className: classroom.className,
        classCode: classroom.classCode,
        gradeBand: classroom.gradeBand,
        currencyName: classroom.currencyName,
        payCycle: 'weekly',
        payDayLabel: pay.payrollSettings(classroom).payDayLabel,
        enableTax: classroom.enableTax,
        taxRate: classroom.taxRate,
        enableBank: classroom.enableBank,
        bankInterestRate: classroom.bankInterestRate,
        diaryRewardXp: classroom.diaryRewardXp,
        diaryStreakBonusXp: classroom.diaryStreakBonusXp,
        allowStudentPinChange: classroom.allowStudentPinChange,
        todayNotice: classroom.todayNotice,
        ...adv.advancedSettings(classroom),
        ...rw.roleWorkSettings(classroom),
      },
      student: store.sanitizeStudent(student, true),
      role,
      todayCheck,
      work: rw.buildWorkView(store.db, classroom, student, today),
      assignments: asg.studentAssignmentsView(store.db, classroom, student),
      dailyMath: dm.studentDailyMathView(store.db, classroom, student),
      village: vil.studentVillageView(store.db, classroom, student),
      titleProposals: store.db.titleProposals
        .filter((p) => p.studentId === student.id && p.status !== 'cancelled')
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, 10),
      todayDiary,
      diaries: myDiaries,
      transactions,
      xpLogs,
      shopItems,
      purchases,
      savingsLogs,
      board: store.computeBoardSummary(classroom),
      credit: adv.advancedSettings(classroom).enableCredit ? adv.computeCredit(store.db, classroom, student) : null,
      seasonRecords: adv.studentSeasonRecords(store.db, student.id),
      status: cf.studentStatus(store.db, classroom, student),
      peers: cf.classPeers(store.db, classroom, (s) => store.sanitizeStudent(s)),
      hallOfFame: (({ settings, ...pub }) => pub)(cf.buildHallOfFame(store.db, classroom, (s) => store.sanitizeStudent(s))),
    });
  }

  // --- v1.4 내 업무: 업무 보고 · 상인 계산대 · 칭호 제안 (규칙은 roleWork.js) ---
  if (method === 'POST' && pathname === '/api/student/work/report') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const body = await readBody(req);
    const report = rw.submitRoleReport(store.db, genId, auth.classroom, auth.student, body, todayLocal());
    store.save();
    broadcast(auth.classroom.id, 'roles_updated');
    return sendJson(res, 200, { report });
  }

  match = pathname.match(/^\/api\/student\/work\/purchases\/([^/]+)$/);
  if (method === 'POST' && match) {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const body = await readBody(req);
    const purchase = rw.merchantProcess(store.db, advCtx, auth.classroom, auth.student, match[1], body.action);
    store.save();
    broadcast(auth.classroom.id, 'shop_updated');
    return sendJson(res, 200, { purchase });
  }

  // v1.5: 위드 지급 담당 · 과제 제출/확인
  if (method === 'POST' && pathname === '/api/student/work/grant') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const result = asg.paymasterGrant(store.db, advCtx, auth.classroom, auth.student, await readBody(req));
    store.save();
    broadcast(auth.classroom.id, 'economy_updated');
    return sendJson(res, 200, { count: result.count, amount: result.amount, total: result.total });
  }

  if (method === 'POST' && pathname === '/api/student/work/assignments/review') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const body = await readBody(req);
    const r = asg.paymasterReview(store.db, advCtx, auth.classroom, auth.student, { submissionId: body.submissionId }, body.action, body);
    store.save();
    broadcast(auth.classroom.id, 'tasks_updated');
    broadcast(auth.classroom.id, 'economy_updated');
    return sendJson(res, 200, { submission: r.submission });
  }

  match = method === 'POST' && pathname.match(vil.STUDENT_VILLAGE_RE);
  if (match) {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const result = vil.studentVillageAction(store.db, advCtx, auth.classroom, auth.student, match[1], await readBody(req));
    store.save();
    broadcast(auth.classroom.id, 'village_updated');
    return sendJson(res, 200, result);
  }

  if (method === 'POST' && pathname === '/api/student/daily-math/submit') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const result = dm.submitDailyMath(store.db, advCtx, auth.classroom, auth.student, await readBody(req));
    store.save();
    broadcast(auth.classroom.id, 'tasks_updated');
    if (result.rewarded) broadcast(auth.classroom.id, 'economy_updated');
    return sendJson(res, 200, { ...result, dailyMath: dm.studentDailyMathView(store.db, auth.classroom, auth.student) });
  }

  match = pathname.match(/^\/api\/student\/assignments\/([^/]+)\/submit$/);
  if (method === 'POST' && match) {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const submission = asg.submitAssignment(store.db, genId, auth.classroom, auth.student, match[1], await readBody(req));
    store.save();
    broadcast(auth.classroom.id, 'tasks_updated');
    return sendJson(res, 200, { submission });
  }

  if (method === 'POST' && pathname === '/api/student/title-proposals') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const body = await readBody(req);
    const proposal = rw.proposeTitle(store.db, genId, auth.classroom, auth.student, body);
    store.save();
    broadcast(auth.classroom.id, 'shop_updated');
    return sendJson(res, 201, { proposal });
  }

  match = pathname.match(/^\/api\/student\/title-proposals\/([^/]+)\/cancel$/);
  if (method === 'POST' && match) {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const proposal = rw.cancelTitleProposal(store.db, auth.student, match[1]);
    store.save();
    broadcast(auth.classroom.id, 'shop_updated');
    return sendJson(res, 200, { proposal });
  }

  if (method === 'GET' && pathname === '/api/student/review') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    return sendJson(res, 200, adv.buildMonthlyReview(store.db, auth.classroom, auth.student, urlObj.searchParams.get('month')));
  }

  if (method === 'GET' && pathname === '/api/student/diaries') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const diaries = store.db.diaries
      .filter((d) => d.studentId === auth.student.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    return sendJson(res, 200, { diaries });
  }

  if (method === 'POST' && pathname === '/api/student/diaries') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const { student, classroom } = auth;
    const body = await readBody(req);
    const date = todayLocal(); // Students write today's diary
    const preset = GRADE_PRESETS[classroom.gradeBand] || GRADE_PRESETS.mid;
    const emotions = normalizeDiaryEmotions(body.emotions, preset);
    const intensity = Math.max(1, Math.min(preset.intensityMax, Number(body.intensity) || 2));
    const content = String(body.content || '').trim().slice(0, 1000);
    const needHelp = Boolean(body.needHelp);

    if (!emotions.length) {
      return sendJson(res, 400, { error: '오늘의 감정을 1개 이상 골라 주세요!' });
    }

    let existing = store.db.diaries.find((d) => d.studentId === student.id && d.date === date);
    let xpResult = null;
    let bonusXp = 0;
    let isNew = false;

    if (existing) {
      existing.emotions = emotions;
      existing.intensity = intensity;
      existing.content = content;
      existing.needHelp = needHelp;
      existing.updatedAt = new Date().toISOString();
    } else {
      isNew = true;
      existing = {
        id: genId('dry'),
        classroomId: classroom.id,
        studentId: student.id,
        date,
        emotions,
        intensity,
        content,
        needHelp,
        teacherSticker: null,
        teacherReply: null,
        repliedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.db.diaries.push(existing);
      student.streakCount = store.recomputeStreak(student.id);

      // PRD 확정: 감정일기 보상은 XP만 지급 (위드 보상 없음!)
      const rewardXp = Number(classroom.diaryRewardXp || 10);
      xpResult = store.addXp(classroom.id, student.id, rewardXp, 'diary', 'self', `${date} 오늘의 감정일기 작성`);
      if (student.streakCount > 0 && student.streakCount % 7 === 0) {
        bonusXp = Number(classroom.diaryStreakBonusXp || 20);
        const bonusRes = store.addXp(
          classroom.id,
          student.id,
          bonusXp,
          'diary',
          'self',
          `감정일기 ${student.streakCount}일 연속 보너스!`
        );
        if (bonusRes?.leveledUp) {
          xpResult.leveledUp = true;
          xpResult.newLevel = bonusRes.newLevel;
        }
      }
    }

    const glass = vil.diaryGlass(store.db, genId, classroom, student, existing, preset.prompts);
    store.save();
    broadcast(classroom.id, 'diary_updated');
    return sendJson(res, isNew ? 201 : 200, {
      diary: existing,
      glass,
      isNew,
      xpAwarded: isNew ? Number(classroom.diaryRewardXp || 10) + bonusXp : 0,
      streakBonusXp: bonusXp,
      leveledUp: Boolean(xpResult?.leveledUp),
      newLevel: xpResult?.newLevel || student.level,
      student: store.sanitizeStudent(student, true),
    });
  }

  if (method === 'POST' && pathname === '/api/student/purchases') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const { student, classroom } = auth;
    const body = await readBody(req);
    const item = store.db.shopItems.find((i) => i.id === body.itemId && i.classroomId === classroom.id && i.isActive);
    if (!item) return sendJson(res, 404, { error: '상품을 찾을 수 없어요.' });
    adv.checkPurchaseAllowed(store.db, student, item);
    const purchase = {
      id: genId('pur'),
      classroomId: classroom.id,
      studentId: student.id,
      itemId: item.id,
      itemName: item.name,
      category: item.category,
      icon: item.icon,
      priceSnapshot: item.price,
      status: 'pending',
      avatarSlot: item.avatarSlot || null,
      avatarItemId: item.avatarItemId || null,
      createdAt: new Date().toISOString(),
      processedAt: null,
    };
    store.db.purchases.push(purchase);
    store.save();
    broadcast(classroom.id, 'shop_updated');
    return sendJson(res, 201, { purchase });
  }

  match = pathname.match(/^\/api\/student\/purchases\/([^/]+)\/use$/);
  if (method === 'POST' && match) {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const purchase = store.db.purchases.find((p) => p.id === match[1] && p.studentId === auth.student.id);
    if (!purchase) return sendJson(res, 404, { error: '구매 내역을 찾을 수 없어요.' });
    if (purchase.status !== 'approved') return sendJson(res, 400, { error: '사용할 수 있는 상태가 아니에요.' });
    if (!['coupon', 'privilege'].includes(purchase.category)) {
      return sendJson(res, 400, { error: purchase.category === 'snack' ? '매점 물건은 선생님이 건네주면 끝나요.' : '쿠폰만 사용할 수 있어요.' });
    }
    purchase.status = 'used';
    purchase.processedAt = new Date().toISOString();
    store.save();
    broadcast(auth.classroom.id, 'shop_updated');
    return sendJson(res, 200, { purchase });
  }

  if (method === 'POST' && pathname === '/api/student/avatar') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const { student } = auth;
    const body = await readBody(req);
    adv.applyAvatarPatch(student, body);
    if (body.selectedTitleId !== undefined) {
      const level = store.sanitizeStudent(student).level;
      if (adv.canSelectTitle(student, body.selectedTitleId, level, TITLES)) student.selectedTitleId = body.selectedTitleId;
    }
    store.save();
    broadcast(auth.classroom.id, 'students_updated');
    return sendJson(res, 200, { student: store.sanitizeStudent(student, true) });
  }

  if (method === 'POST' && pathname === '/api/student/savings') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    const { student, classroom } = auth;
    if (!classroom.enableBank) {
      return sendJson(res, 400, { error: '우리 반은 아직 은행 기능을 사용하지 않아요.' });
    }
    const body = await readBody(req);
    const type = body.type; // 'deposit' | 'withdraw'
    const amount = Math.round(Number(body.amount) || 0);
    if (amount <= 0) return sendJson(res, 400, { error: '1 위드 이상 입력해 주세요.' });
    if (type === 'deposit') {
      if (student.balance < amount) return sendJson(res, 400, { error: '통장에 있는 위드가 부족해요!' });
      store.addTransaction(classroom.id, student.id, 'savings_in', -amount, '학급 은행 저축 입금', student.id);
      student.savingsBalance = (student.savingsBalance || 0) + amount;
    } else if (type === 'withdraw') {
      if ((student.savingsBalance || 0) < amount) return sendJson(res, 400, { error: '저축한 위드가 부족해요!' });
      student.savingsBalance = (student.savingsBalance || 0) - amount;
      store.addTransaction(classroom.id, student.id, 'savings_out', amount, '학급 은행 저축 출금', student.id);
    } else {
      return sendJson(res, 400, { error: '입금 또는 출금을 선택해 주세요.' });
    }
    store.db.savingsLogs.push({
      id: genId('sav'),
      classroomId: classroom.id,
      studentId: student.id,
      type,
      amount,
      balanceAfter: student.savingsBalance,
      createdAt: new Date().toISOString(),
    });
    store.save();
    broadcast(classroom.id, 'economy_updated');
    return sendJson(res, 200, { student: store.sanitizeStudent(student, true) });
  }

  if (method === 'POST' && pathname === '/api/student/pin') {
    const auth = requireStudent(req, res);
    if (!auth) return;
    if (!auth.classroom.allowStudentPinChange) {
      return sendJson(res, 403, { error: '선생님이 비밀번호 변경을 잠가 두었어요.' });
    }
    const body = await readBody(req);
    const oldPin = String(body.oldPin || '');
    const newPin = String(body.newPin || '');
    if (!isValidPin(newPin)) return sendJson(res, 400, { error: '새 비밀번호는 4자리 숫자로 입력해 주세요.' });
    if (!verifySecret(oldPin, auth.student.passwordHash)) {
      return sendJson(res, 401, { error: '지금 비밀번호가 맞지 않아요.' });
    }
    auth.student.passwordHash = hashSecret(newPin);
    store.save();
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: '요청하신 API를 찾을 수 없습니다.' });
}

function serveStatic(req, res, pathname) {
  let target = pathname === '/' ? '/index.html' : pathname;
  if (target.startsWith('/c/') || target.startsWith('/board/') || target === '/teacher' || target === '/student') {
    target = '/index.html';
  }
  const safePath = path.normalize(target).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  if (ext === '.html') {
    // /c/학급코드, /board/학급코드처럼 깊은 주소로 바로 들어와도 ./js, ./css를 사이트 맨 위에서 찾도록 기준 위치를 알려 줍니다.
    // (index.html 자체는 상대 경로를 그대로 둬서 Live Server로 열어도 동작합니다.)
    const html = fs.readFileSync(filePath, 'utf8').replace('<head>', '<head>\n  <base href="/" />');
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
    return res.end(html);
  }
  // 화면 코드(js·css)는 업데이트 직후 옛 파일과 섞이지 않게 매번 새 버전인지 확인하고, 글꼴·그림만 잠시 저장해 둬요.
  const cache = ext === '.js' || ext === '.mjs' || ext === '.css' ? 'no-cache' : 'public, max-age=300';
  res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': cache });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      // 감사 로그: 기록할 요청이면 처리 전에 누가·무엇을 챙겨 두고, 성공하면 한 줄 남겨요
      const prepared = req.method === 'GET' ? null : audit.prepareAudit(store.db, req.method, urlObj.pathname, store.getSession(getToken(req)));
      await handleApi(req, res, urlObj);
      if (prepared && res.statusCode < 400 && audit.commitAudit(store.db, genId, prepared, req._jsonBody)) store.save();
      return;
    }
    serveStatic(req, res, urlObj.pathname);
  } catch (err) {
    if (!res.headersSent) {
      const status = Number(err.status) || 500;
      if (status === 500) console.error('Server error:', err);
      sendJson(res, status, { error: err.message || '서버 오류가 발생했습니다.' });
    }
  }
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    const ip = getLocalLanIp();
    console.log('');
    console.log('🏡 위드 빌리지 (With Village) 서버가 시작되었습니다!');
    console.log(`   👉 내 컴퓨터에서 열기:   http://localhost:${PORT}`);
    if (ip) {
      console.log(`   👉 같은 와이파이 학생 접속: http://${ip}:${PORT}/c/with-3-2`);
    }
    console.log('   👉 체험용 선생님 계정:  teacher / 1234');
    console.log('   👉 체험용 학생 코드:    with-3-2 (모든 학생 비밀번호: 1234)');
    console.log('');
  });
}

module.exports = { server, store };
