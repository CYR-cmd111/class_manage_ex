// 학급 운영 공통 규칙 (v1.3)
//  - 엑셀 명단 올리기: 학생 명단 · 1인1역 명단
//  - 나의 STATUS: 내 성장 기록 요약
//  - 우리반 친구들: 친구 캐릭터 · 레벨 · 역할 · 칭호 (위드 잔액·일기는 절대 보이지 않음)
//  - 명예의 전당: 선생님이 고르는 이번 주 명예 + 자동 TOP 3
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
//
// ctx = { genId(prefix), createStudent(classroomId, number, name, pin, idx), setPin(student, pin) }

import { advFail, localDate } from './advancedFeatures.js';

/* =====================================================================
   1. 엑셀 명단 올리기
   ===================================================================== */

const STUDENT_HEADERS = {
  number: ['번호', '출석번호', '학번', 'no', 'number'],
  name: ['이름', '학생이름', '학생', '성명', 'name'],
  pin: ['비밀번호', '비번', 'pin', '핀', '암호'],
  role: ['1인1역', '역할', '직업', '1인1역이름', 'role'],
};
const ROLE_HEADERS = {
  title: ['역할', '역할이름', '1인1역', '1인1역이름', '직업', '직업이름', 'role'],
  icon: ['아이콘', '이모지', '이모티콘', 'icon'],
  description: ['하는일', '설명', '역할설명', '내용'],
  salary: ['급여', '월급', '주급', '위드', '급여(위드)'],
  baseXp: ['xp', '경험치', '보상xp'],
  capacity: ['인원', '정원', '모집인원', '최대인원'],
  members: ['담당학생', '맡은학생', '학생', '학생명단', '담당', '담당자'],
};

const norm = (s) => String(s ?? '').replace(/\s+/g, '').replace(/[()（）]/g, (m) => m).toLowerCase();

function mapHeaders(headerRow, dict) {
  const map = {};
  headerRow.forEach((h, i) => {
    const key = norm(h);
    for (const [field, names] of Object.entries(dict)) {
      if (map[field] === undefined && names.some((n) => norm(n) === key)) map[field] = i;
    }
  });
  return map;
}

function findHeader(rows, dict, required) {
  for (let r = 0; r < Math.min(rows.length, 8); r++) {
    const map = mapHeaders(rows[r], dict);
    if (required.every((f) => map[f] !== undefined)) return { headerIndex: r, map };
  }
  return null;
}

/** 엑셀 표 → 학생 명단 행. 머리글이 없으면 [번호, 이름, 비밀번호, 1인1역] 순서로 읽습니다. */
export function parseStudentSheet(rows) {
  let found = findHeader(rows, STUDENT_HEADERS, ['name']);
  if (!found) found = { headerIndex: -1, map: { number: 0, name: 1, pin: 2, role: 3 } };
  const { headerIndex, map } = found;
  const get = (row, f) => (map[f] === undefined ? '' : String(row[map[f]] ?? '').trim());
  return rows
    .slice(headerIndex + 1)
    .map((row, i) => ({
      line: headerIndex + 2 + i,
      number: get(row, 'number'),
      name: get(row, 'name'),
      pin: get(row, 'pin'),
      role: get(row, 'role'),
    }))
    .filter((r) => r.name || r.number);
}

/** 엑셀 표 → 1인1역 명단 행. 머리글에 '역할'(또는 1인1역·직업) 칸이 꼭 있어야 합니다. */
export function parseRoleSheet(rows) {
  // '학생'이라는 칸 이름이 역할 이름보다 먼저 잡히지 않도록 역할 칸을 먼저 찾습니다.
  const found = findHeader(rows, ROLE_HEADERS, ['title']);
  if (!found) return null;
  const { headerIndex, map } = found;
  const get = (row, f) => (map[f] === undefined ? '' : String(row[map[f]] ?? '').trim());
  return rows
    .slice(headerIndex + 1)
    .map((row, i) => ({
      line: headerIndex + 2 + i,
      title: get(row, 'title'),
      icon: get(row, 'icon'),
      description: get(row, 'description'),
      salary: get(row, 'salary'),
      baseXp: get(row, 'baseXp'),
      capacity: get(row, 'capacity'),
      members: get(row, 'members'),
    }))
    .filter((r) => r.title || r.members);
}

/** 표가 학생 명단인지 1인1역 명단인지 시트 이름과 머리글로 짐작합니다. */
export function guessSheetKind(rows, sheetName = '') {
  const s = findHeader(rows, STUDENT_HEADERS, ['name']);
  const r = findHeader(rows, ROLE_HEADERS, ['title']);
  const looksStudents = s && (s.map.number !== undefined || s.map.pin !== undefined);
  const roleExtras = r && ['salary', 'description', 'icon', 'capacity', 'baseXp', 'members'].some((f) => r.map[f] !== undefined);
  const n = norm(sheetName);
  if (/역할|1인1역|직업/.test(n) && r) return 'roles';
  if (/학생|명단|명부/.test(n) && s) return 'students';
  if (roleExtras && !looksStudents) return 'roles';
  if (s) return 'students';
  if (r) return 'roles';
  return null;
}

const toInt = (v) => {
  // '80위드', '80 위드', '1,000' 같은 글은 숫자만 읽고, 숫자가 없으면 null 입니다.
  const digits = String(v ?? '').replace(/[,\s]/g, '').replace(/(위드|원|명|xp|점|번)$/i, '');
  if (!/^-?\d+(\.\d+)?$/.test(digits)) return null;
  return Math.round(Number(digits));
};
const cleanText = (v, max) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);
function cleanPin(v) {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^\d{1,4}$/.test(s)) return s.padStart(4, '0'); // 엑셀이 0123을 123으로 바꾼 경우
  return null;
}

function splitMembers(text) {
  return String(text || '')
    .split(/[,，、;/\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function matchStudent(token, students) {
  const t = token.replace(/\s+/g, '');
  const num = t.match(/^(\d{1,2})(번)?$/);
  if (num) return students.find((s) => s.number === Number(num[1])) || null;
  const numName = t.match(/^(\d{1,2})번?(.+)$/);
  if (numName) return students.find((s) => s.number === Number(numName[1]) && s.name.replace(/\s+/g, '') === numName[2]) || null;
  const same = students.filter((s) => s.name.replace(/\s+/g, '') === t);
  return same.length === 1 ? same[0] : null;
}

/**
 * 올릴 내용을 미리 계산합니다. 아무것도 바꾸지 않습니다.
 * body = { students?: [...parseStudentSheet 결과], roles?: [...parseRoleSheet 결과], hideMissingRoles?: bool }
 */
export function planRosterImport(db, cls, body) {
  const classStudents = db.students.filter((s) => s.classroomId === cls.id);
  const activeRoles = db.roles.filter((r) => r.classroomId === cls.id && r.isActive);
  const plan = { students: [], roles: [], hiddenRoles: [], warnings: [], counts: {} };

  // --- 역할 ---
  const roleRows = Array.isArray(body.roles) ? body.roles.slice(0, 80) : [];
  const seenTitles = new Set();
  for (const r of roleRows) {
    const title = cleanText(r.title, 30);
    const row = { line: r.line, title, action: 'add', changes: [], errors: [], members: [] };
    if (!title) {
      row.action = 'error';
      row.errors.push('역할 이름이 비어 있어요');
    } else if (seenTitles.has(title)) {
      row.action = 'error';
      row.errors.push('같은 역할 이름이 두 번 있어요');
    }
    seenTitles.add(title);
    const existing = activeRoles.find((x) => x.title === title);
    const salary = r.salary === '' || r.salary == null ? null : toInt(r.salary);
    const baseXp = r.baseXp === '' || r.baseXp == null ? null : toInt(r.baseXp);
    const capacity = r.capacity === '' || r.capacity == null ? null : toInt(r.capacity);
    if (salary !== null && (salary < 0 || salary > 10000)) row.errors.push('급여는 0~10000 사이 숫자로 적어 주세요');
    if (baseXp !== null && (baseXp < 0 || baseXp > 1000)) row.errors.push('XP는 0~1000 사이 숫자로 적어 주세요');
    if (capacity !== null && (capacity < 1 || capacity > 40)) row.errors.push('인원은 1~40 사이 숫자로 적어 주세요');
    if ((r.salary && salary === null) || (r.baseXp && baseXp === null) || (r.capacity && capacity === null)) row.errors.push('급여·XP·인원 칸에는 숫자만 적어 주세요');
    if (row.errors.length) row.action = 'error';
    row.fields = {
      icon: cleanText(r.icon, 4) || existing?.icon || '⭐',
      description: r.description ? cleanText(r.description, 80) : existing?.description || '',
      salary: salary ?? existing?.salary ?? 50,
      baseXp: baseXp ?? existing?.baseXp ?? 10,
      capacity: capacity ?? existing?.capacity ?? 2,
    };
    if (existing && row.action !== 'error') {
      row.roleId = existing.id;
      for (const k of ['icon', 'description', 'salary', 'baseXp', 'capacity']) {
        if (String(existing[k] ?? '') !== String(row.fields[k])) row.changes.push(k);
      }
      row.action = row.changes.length ? 'update' : 'same';
    }
    plan.roles.push(row);
  }
  if (body.hideMissingRoles && roleRows.length) {
    plan.hiddenRoles = activeRoles.filter((r) => !seenTitles.has(r.title)).map((r) => ({ id: r.id, title: r.title }));
  }
  const roleTitles = new Set([...activeRoles.filter((r) => !plan.hiddenRoles.some((h) => h.id === r.id)).map((r) => r.title), ...plan.roles.filter((r) => r.action !== 'error').map((r) => r.title)]);

  // --- 학생 ---
  const studentRows = Array.isArray(body.students) ? body.students.slice(0, 60) : [];
  const seenNumbers = new Set();
  let nextNumber = classStudents.reduce((m, s) => Math.max(m, s.number), 0);
  for (const s of studentRows) {
    const name = cleanText(s.name, 20);
    let number = toInt(s.number);
    const pin = cleanPin(s.pin);
    const roleTitle = cleanText(s.role, 30);
    const row = { line: s.line, name, number, action: 'add', changes: [], errors: [], roleTitle, pinGiven: Boolean(pin) };
    if (!name) row.errors.push('이름이 비어 있어요');
    if (number === null) {
      if (String(s.number || '').trim()) row.errors.push('번호는 숫자로 적어 주세요');
      else number = ++nextNumber;
    }
    if (number !== null && (number < 1 || number > 99)) row.errors.push('번호는 1~99 사이로 적어 주세요');
    if (number !== null && seenNumbers.has(number)) row.errors.push('같은 번호가 두 번 있어요');
    if (pin === null) row.errors.push('비밀번호는 숫자 4자리로 적어 주세요');
    if (roleTitle && !roleTitles.has(roleTitle)) row.warnings = [`'${roleTitle}' 역할이 없어서 역할은 비워 둘게요`];
    seenNumbers.add(number);
    row.number = number;
    if (row.errors.length) row.action = 'error';
    const existing = classStudents.find((x) => x.number === number);
    if (existing && row.action !== 'error') {
      row.studentId = existing.id;
      if (existing.name !== name) row.changes.push('이름');
      if (pin) row.changes.push('비밀번호');
      if (existing.status !== 'active') row.changes.push('다시 활동');
      if (roleTitle && roleTitles.has(roleTitle)) {
        const cur = db.roles.find((r) => r.id === existing.roleId);
        if (!cur || cur.title !== roleTitle) row.changes.push('1인1역');
      }
      row.action = row.changes.length ? 'update' : 'same';
    }
    plan.students.push(row);
  }

  // --- 역할표의 '담당 학생' 칸 ---
  const afterStudents = [
    ...classStudents.filter((x) => !plan.students.some((p) => p.studentId === x.id && p.action === 'update')),
    ...plan.students.filter((p) => p.action !== 'error').map((p) => ({ id: p.studentId || `new:${p.number}`, number: p.number, name: p.name })),
  ].filter((x, i, arr) => arr.findIndex((y) => y.number === x.number) === i);
  for (const row of plan.roles) {
    const src = roleRows.find((r) => r.line === row.line);
    for (const token of splitMembers(src?.members)) {
      const stu = matchStudent(token, afterStudents);
      if (stu) row.members.push({ token, number: stu.number, name: stu.name, id: stu.id });
      else row.memberErrors = [...(row.memberErrors || []), token];
    }
    if (row.memberErrors?.length) plan.warnings.push(`${row.title}: '${row.memberErrors.join(', ')}' 학생을 찾지 못했어요`);
    if (row.members.length > row.fields.capacity) {
      row.fields.capacity = row.members.length;
      if (row.action === 'same') row.action = 'update';
      if (!row.changes.includes('capacity')) row.changes.push('capacity');
    }
    if (row.members.length && row.action === 'same') row.action = 'update';
  }
  const assignedTwice = {};
  plan.roles.forEach((r) => r.members.forEach((m) => (assignedTwice[m.number] = [...(assignedTwice[m.number] || []), r.title])));
  for (const [num, titles] of Object.entries(assignedTwice)) {
    if (titles.length > 1) plan.warnings.push(`${num}번 학생이 여러 역할(${titles.join(', ')})에 적혀 있어요. 마지막 역할(${titles.at(-1)})로 정할게요`);
  }

  const missing = plan.students.length
    ? classStudents.filter((x) => x.status === 'active' && !plan.students.some((p) => p.number === x.number)).length
    : 0;
  if (missing) plan.warnings.push(`명단에 없는 기존 학생 ${missing}명은 그대로 둡니다 (지우지 않아요)`);

  const count = (list, a) => list.filter((x) => x.action === a).length;
  plan.counts = {
    studentsAdd: count(plan.students, 'add'),
    studentsUpdate: count(plan.students, 'update'),
    studentsSame: count(plan.students, 'same'),
    studentsError: count(plan.students, 'error'),
    rolesAdd: count(plan.roles, 'add'),
    rolesUpdate: count(plan.roles, 'update'),
    rolesSame: count(plan.roles, 'same'),
    rolesError: count(plan.roles, 'error'),
    rolesHide: plan.hiddenRoles.length,
  };
  return plan;
}

/** 계산한 내용을 실제로 반영합니다. 오류가 있는 줄은 건너뜁니다. */
export function applyRosterImport(db, ctx, cls, body) {
  const plan = planRosterImport(db, cls, body);
  const roleByTitle = {};
  db.roles.filter((r) => r.classroomId === cls.id && r.isActive).forEach((r) => (roleByTitle[r.title] = r));

  for (const h of plan.hiddenRoles) {
    const role = db.roles.find((r) => r.id === h.id);
    if (!role) continue;
    role.isActive = false;
    delete roleByTitle[role.title];
    db.students.forEach((s) => {
      if (s.roleId === role.id) s.roleId = null;
    });
  }
  for (const row of plan.roles) {
    if (row.action === 'error') continue;
    let role = row.roleId ? db.roles.find((r) => r.id === row.roleId) : null;
    if (!role) {
      role = { id: ctx.genId('role'), classroomId: cls.id, title: row.title, isActive: true };
      db.roles.push(role);
    }
    Object.assign(role, row.fields);
    roleByTitle[role.title] = role;
  }

  const classStudents = () => db.students.filter((s) => s.classroomId === cls.id);
  let idx = classStudents().length;
  for (const row of plan.students) {
    if (row.action === 'error') continue;
    let stu = row.studentId ? db.students.find((s) => s.id === row.studentId) : null;
    if (!stu) {
      stu = ctx.createStudent(cls.id, row.number, row.name, row.pinGiven ? cleanPin(body.students.find((s) => s.line === row.line)?.pin) : '1234', idx++);
      db.students.push(stu);
    } else {
      stu.name = row.name;
      stu.status = 'active';
      if (row.pinGiven) ctx.setPin(stu, cleanPin(body.students.find((s) => s.line === row.line)?.pin));
    }
    if (row.roleTitle && roleByTitle[row.roleTitle]) stu.roleId = roleByTitle[row.roleTitle].id;
  }

  let assigned = 0;
  for (const row of plan.roles) {
    if (row.action === 'error') continue;
    const role = roleByTitle[row.title];
    for (const m of row.members) {
      const stu = classStudents().find((s) => s.number === m.number);
      if (stu && role) {
        stu.roleId = role.id;
        assigned++;
      }
    }
  }
  return { ...plan.counts, assigned, warnings: plan.warnings };
}

/** 양식(또는 지금 명단) 엑셀에 넣을 표를 만듭니다. */
export function rosterTemplateRows(db, cls) {
  const students = db.students.filter((s) => s.classroomId === cls.id && s.status === 'active').sort((a, b) => a.number - b.number);
  const roles = db.roles.filter((r) => r.classroomId === cls.id && r.isActive);
  const roleOf = (s) => roles.find((r) => r.id === s.roleId)?.title || '';
  const studentRows = [['번호', '이름', '비밀번호', '1인1역']];
  if (students.length) students.forEach((s) => studentRows.push([s.number, s.name, '', roleOf(s)]));
  else studentRows.push([1, '김하늘', '1234', roles[0]?.title || ''], [2, '이바다', '', '']);
  const roleRows = [['역할', '아이콘', '하는 일', '급여', 'XP', '인원', '담당 학생']];
  roles.forEach((r) =>
    roleRows.push([
      r.title,
      r.icon || '',
      r.description || '',
      Number(r.salary) || 0,
      Number(r.baseXp) || 0,
      Number(r.capacity) || 1,
      students.filter((s) => s.roleId === r.id).map((s) => `${s.number}번 ${s.name}`).join(', '),
    ])
  );
  if (!roles.length) roleRows.push(['칠판 지킴이', '🧽', '쉬는 시간마다 칠판을 깨끗하게 지워요.', 60, 10, 2, '1번, 2번']);
  return { studentRows, roleRows };
}

/* =====================================================================
   2. 나의 STATUS
   ===================================================================== */

export function studentStatus(db, cls, student, today = localDate()) {
  const month = today.slice(0, 7);
  const roleChecks = db.roleChecks.filter((c) => c.studentId === student.id && c.status === 'done');
  const diaries = db.diaries.filter((d) => d.studentId === student.id);
  const coupons = db.purchases.filter(
    (p) => p.studentId === student.id && p.status === 'approved' && ['coupon', 'privilege'].includes(p.category || p.itemCategory)
  );
  const xpLogs = db.xpLogs.filter((x) => x.studentId === student.id);
  const monthXp = xpLogs.filter((x) => String(x.createdAt || '').slice(0, 7) === month).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const recent = [
    ...xpLogs.map((x) => ({ at: x.createdAt, kind: 'xp', amount: Number(x.amount) || 0, reason: x.reason || '' })),
    ...db.transactions
      .filter((t) => t.studentId === student.id && Number(t.amount) > 0 && !['savings_out', 'transfer_in'].includes(t.type) && !t.reversedById)
      .map((t) => ({ at: t.createdAt, kind: 'money', amount: Number(t.amount) || 0, reason: t.reason || '' })),
  ]
    .filter((x) => x.amount > 0)
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 12);
  return {
    month,
    roleDoneThisMonth: roleChecks.filter((c) => String(c.date || '').startsWith(month)).length,
    roleDoneTotal: roleChecks.length,
    diaryThisMonth: diaries.filter((d) => d.date.startsWith(month)).length,
    diaryTotal: diaries.length,
    monthXp,
    couponCount: coupons.length,
    recent,
  };
}

/* =====================================================================
   3. 우리반 친구들 (공개 정보만)
   ===================================================================== */

export function classPeers(db, cls, sanitize) {
  const roles = db.roles.filter((r) => r.classroomId === cls.id);
  return db.students
    .filter((s) => s.classroomId === cls.id && s.status === 'active')
    .sort((a, b) => a.number - b.number)
    .map((s) => {
      const pub = sanitize(s);
      const role = roles.find((r) => r.id === s.roleId && r.isActive);
      return {
        id: pub.id,
        number: pub.number,
        name: pub.name,
        level: pub.level,
        avatar: pub.avatar,
        titleLabel: pub.selectedTitleLabel,
        titles: (pub.unlockedTitles || []).map((t) => t.label),
        badges: (pub.badges || []).map((b) => ({ icon: b.icon, name: b.name })),
        role: role ? { title: role.title, icon: role.icon } : null,
      };
    });
}

/* =====================================================================
   4. 명예의 전당
   ===================================================================== */

export const AUTO_BOARDS = [
  { id: 'level', icon: '⭐', label: '레벨 TOP 3', unit: 'XP', desc: '경험치를 가장 많이 모은 친구', defaultOn: true },
  { id: 'role', icon: '🧹', label: '이번 달 1인1역 성실왕', unit: '회', desc: '이번 달 맡은 역할을 가장 많이 해낸 친구', defaultOn: true },
  { id: 'streak', icon: '🔥', label: '꾸준한 기록왕', unit: '일', desc: '감정일기를 가장 오래 이어 쓴 친구 (내용은 보이지 않아요)', defaultOn: false },
  { id: 'saver', icon: '🐷', label: '알뜰 저축왕', unit: '위드', desc: '은행에 가장 많이 저축한 친구', defaultOn: false },
];

const DEFAULT_PICKS = [
  { id: 'praise', icon: '🌟', label: '이번 주 칭찬왕' },
  { id: 'speaker', icon: '🎤', label: '이번 주 발표왕' },
  { id: 'kind', icon: '🤝', label: '이번 주 배려왕' },
];

export function ensureHallOfFame(cls) {
  if (!cls.hallOfFame || typeof cls.hallOfFame !== 'object') cls.hallOfFame = {};
  const h = cls.hallOfFame;
  if (!Array.isArray(h.picks)) h.picks = DEFAULT_PICKS.map((p) => ({ ...p, studentIds: [], note: '' }));
  if (!h.autoBoards || typeof h.autoBoards !== 'object') {
    h.autoBoards = Object.fromEntries(AUTO_BOARDS.map((b) => [b.id, cls.gradeBand === 'low' ? b.id === 'role' : b.defaultOn]));
  }
  if (!Array.isArray(h.excludedStudentIds)) h.excludedStudentIds = [];
  if (!Array.isArray(h.history)) h.history = [];
  if (typeof h.weekLabel !== 'string') h.weekLabel = '';
  return h;
}

/** 선생님이 저장한 명예의 전당 설정을 검사해 반영합니다. archive: true면 지금 내용을 '지난 기록'으로 옮기고 새로 시작합니다. */
export function applyHallOfFame(db, cls, body, genId) {
  const h = ensureHallOfFame(cls);
  const ids = new Set(db.students.filter((s) => s.classroomId === cls.id).map((s) => s.id));
  if (body.archive) {
    const filled = h.picks.filter((p) => p.studentIds.length || p.note);
    if (!filled.length) advFail(400, '보관할 명예의 전당 내용이 없어요.');
    h.history.unshift({ id: genId('hof'), weekLabel: h.weekLabel || localDate(), savedAt: new Date().toISOString(), picks: filled.map((p) => ({ icon: p.icon, label: p.label, studentIds: [...p.studentIds], note: p.note })) });
    h.history = h.history.slice(0, 12);
    h.picks = h.picks.map((p) => ({ ...p, studentIds: [], note: '' }));
    h.weekLabel = '';
    return h;
  }
  if (body.weekLabel !== undefined) h.weekLabel = cleanText(body.weekLabel, 30);
  if (Array.isArray(body.picks)) {
    h.picks = body.picks.slice(0, 6).map((p, i) => ({
      id: cleanText(p.id, 30) || genId('pick'),
      icon: cleanText(p.icon, 4) || DEFAULT_PICKS[i]?.icon || '🏅',
      label: cleanText(p.label, 20) || `명예 ${i + 1}`,
      studentIds: (Array.isArray(p.studentIds) ? p.studentIds : []).filter((id) => ids.has(id)).slice(0, 5),
      note: cleanText(p.note, 40),
    }));
  }
  if (body.autoBoards && typeof body.autoBoards === 'object') {
    for (const b of AUTO_BOARDS) if (body.autoBoards[b.id] !== undefined) h.autoBoards[b.id] = Boolean(body.autoBoards[b.id]);
  }
  if (Array.isArray(body.excludedStudentIds)) h.excludedStudentIds = body.excludedStudentIds.filter((id) => ids.has(id));
  return h;
}

function podium(entries) {
  // 같은 값이면 같은 등수입니다. 값이 0인 친구는 올리지 않아요.
  const sorted = entries.filter((e) => e.value > 0).sort((a, b) => b.value - a.value || a.number - b.number);
  const out = [];
  let rank = 0;
  let prev = null;
  sorted.forEach((e, i) => {
    if (e.value !== prev) rank = i + 1;
    prev = e.value;
    if (rank <= 3) out.push({ ...e, rank });
  });
  return out;
}

export function buildHallOfFame(db, cls, sanitize, today = localDate()) {
  const h = ensureHallOfFame(cls);
  const month = today.slice(0, 7);
  const students = db.students.filter((s) => s.classroomId === cls.id && s.status === 'active');
  const pub = (s) => {
    const p = sanitize(s);
    return { id: p.id, number: p.number, name: p.name, avatar: p.avatar, level: p.level, titleLabel: p.selectedTitleLabel };
  };
  const ranked = students.filter((s) => !h.excludedStudentIds.includes(s.id));
  const valueOf = {
    level: (s) => s.xp || 0,
    role: (s) => db.roleChecks.filter((c) => c.studentId === s.id && c.status === 'done' && String(c.date || '').startsWith(month)).length,
    streak: (s) => s.streakCount || 0,
    saver: (s) => s.savingsBalance || 0,
  };
  const boards = AUTO_BOARDS.filter((b) => h.autoBoards[b.id] && !(b.id === 'saver' && !cls.enableBank)).map((b) => ({
    ...b,
    winners: podium(ranked.map((s) => ({ ...pub(s), value: valueOf[b.id](s) }))),
  }));
  const byId = Object.fromEntries(students.map((s) => [s.id, s]));
  const picks = h.picks.map((p) => ({ ...p, students: p.studentIds.map((id) => byId[id]).filter(Boolean).map(pub) }));
  const history = h.history.map((w) => ({
    ...w,
    picks: w.picks.map((p) => ({ ...p, students: p.studentIds.map((id) => byId[id]).filter(Boolean).map((s) => ({ id: s.id, number: s.number, name: s.name })) })),
  }));
  return { weekLabel: h.weekLabel, picks, boards, history, settings: { autoBoards: h.autoBoards, excludedStudentIds: h.excludedStudentIds } };
}
