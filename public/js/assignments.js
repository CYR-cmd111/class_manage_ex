// v1.5 과제 · 위드 지급 담당(1인1역) 공통 규칙
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
//
// ctx = { genId(prefix), addTx(classroomId, studentId, type, amount, reason, createdBy, relatedId), addXp(classroomId, studentId, amount, category, selTag, reason) }
//
// 위드를 줄 수 있는 사람은 두 종류뿐이에요.
//   ① 선생님
//   ② 선생님이 '위드 지급 담당'(kind: paymaster) 역할을 맡긴 학생 — 한 번에·하루에 줄 수 있는 양에 한도가 있어요
// 학생 담당자가 한 일은 모두 감사 로그(auditLog.js)에 남아 선생님이 확인해요.

import { advFail, localDate, shiftDate } from './advancedFeatures.js';
import { awardWild } from './village.js';
import { resolveRoleWork } from './localPresets.js';

export function ensureAssignmentTables(db) {
  if (!Array.isArray(db.assignments)) db.assignments = [];
  if (!Array.isArray(db.assignmentSubmissions)) db.assignmentSubmissions = [];
  return db;
}

/* ---------- 설정 (학급 설정 화면) ---------- */

export function paymasterSettings(cls) {
  return {
    paymasterMaxPerGrant: Number(cls.paymasterMaxPerGrant ?? 30),
    paymasterDailyLimit: Number(cls.paymasterDailyLimit ?? 200),
    paymasterCanReviewTasks: cls.paymasterCanReviewTasks ?? true,
  };
}

export function applyPaymasterSettings(cls, body) {
  if (body.paymasterMaxPerGrant !== undefined) {
    cls.paymasterMaxPerGrant = Math.max(1, Math.min(1000, Math.round(Number(body.paymasterMaxPerGrant) || 30)));
  }
  if (body.paymasterDailyLimit !== undefined) {
    cls.paymasterDailyLimit = Math.max(1, Math.min(10000, Math.round(Number(body.paymasterDailyLimit) || 200)));
  }
  if (body.paymasterCanReviewTasks !== undefined) cls.paymasterCanReviewTasks = Boolean(body.paymasterCanReviewTasks);
}

/* ---------- 누가 할 수 있나 ---------- */

function activeRole(db, student) {
  return db.roles.find((r) => r.id === student.roleId && r.isActive) || null;
}

// 학생이 '위드 지급 담당' 역할을 맡았는지 (역할 kind로 판단)
export function isPaymaster(db, student) {
  const role = activeRole(db, student);
  if (!role) return false;
  return resolveRoleWork(role).kind === 'paymaster';
}

function needPaymaster(db, student) {
  if (!isPaymaster(db, student)) advFail(403, '위드 지급 담당 역할을 맡은 친구만 할 수 있어요.');
}

/* ---------- 선생님: 과제 만들기·고치기 ---------- */

function cleanDate(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '';
}

export function createAssignment(db, genId, cls, body) {
  ensureAssignmentTables(db);
  const title = String(body.title || '').trim().slice(0, 40);
  if (!title) advFail(400, '과제 이름을 입력해 주세요.');
  const a = {
    id: genId('asg'),
    classroomId: cls.id,
    title,
    description: String(body.description || '').trim().slice(0, 300),
    dueDate: cleanDate(body.dueDate),
    rewardWid: Math.max(0, Math.min(1000, Math.round(Number(body.rewardWid) || 0))),
    rewardXp: Math.max(0, Math.min(200, Math.round(Number(body.rewardXp) || 0))),
    needsSubmit: body.needsSubmit !== false, // false면 학생 제출 없이 선생님·담당자가 완료 체크만
    status: 'open', // open | closed | deleted
    createdAt: new Date().toISOString(),
  };
  db.assignments.push(a);
  return a;
}

export function patchAssignment(a, body) {
  if (a.status === 'deleted') advFail(404, '과제를 찾을 수 없어요.');
  if (body.title !== undefined) a.title = String(body.title).trim().slice(0, 40) || a.title;
  if (body.description !== undefined) a.description = String(body.description).trim().slice(0, 300);
  if (body.dueDate !== undefined) a.dueDate = cleanDate(body.dueDate);
  if (body.rewardWid !== undefined) a.rewardWid = Math.max(0, Math.min(1000, Math.round(Number(body.rewardWid) || 0)));
  if (body.rewardXp !== undefined) a.rewardXp = Math.max(0, Math.min(200, Math.round(Number(body.rewardXp) || 0)));
  if (body.needsSubmit !== undefined) a.needsSubmit = Boolean(body.needsSubmit);
  if (body.status === 'open' || body.status === 'closed') a.status = body.status;
  return a;
}

export function deleteAssignment(db, a) {
  a.status = 'deleted';
  // 아직 확인 안 된 제출은 정리 (보상받은 기록은 그대로 남아요)
  db.assignmentSubmissions.forEach((s) => {
    if (s.assignmentId === a.id && s.status === 'submitted') s.status = 'closed';
  });
  return a;
}

/* ---------- 학생: 제출 ---------- */

export function submitAssignment(db, genId, cls, student, assignmentId, body) {
  ensureAssignmentTables(db);
  const a = db.assignments.find((x) => x.id === assignmentId && x.classroomId === cls.id && x.status !== 'deleted');
  if (!a) advFail(404, '과제를 찾을 수 없어요.');
    if (a.needsSubmit === false) advFail(400, '이 과제는 선생님이 완료를 확인해 줘요.');
  const note = String(body.note || '').trim().slice(0, 200);
  let sub = db.assignmentSubmissions.find((s) => s.assignmentId === a.id && s.studentId === student.id);
  // 주기적 과제는 날이 바뀌면 저절로 마감되니, 돌려받은 것은 마감 뒤에도 다시 낼 수 있어요
  if (a.status !== 'open' && !(a.templateId && sub?.status === 'returned')) advFail(400, '마감된 과제예요.');
  if (sub && sub.status === 'approved') advFail(409, '이미 완료 확인을 받은 과제예요.');
  const now = new Date().toISOString();
  if (!sub) {
    sub = { id: genId('sub'), assignmentId: a.id, classroomId: cls.id, studentId: student.id, note, status: 'submitted', submittedAt: now, reviewedAt: null, reviewedBy: null, comment: '', rewardTxId: null };
    db.assignmentSubmissions.push(sub);
  } else {
    sub.note = note;
    sub.status = 'submitted';
    sub.submittedAt = now;
    sub.comment = '';
  }
  return sub;
}

/* ---------- 선생님·지급 담당: 완료 확인(보상) · 돌려보내기 ---------- */

// reviewer = { type: 'teacher'|'student', id, name }
// target = { submissionId } 또는 { assignmentId, studentId } (제출 없이 바로 완료 체크)
export function reviewAssignment(db, ctx, cls, reviewer, target, action, body = {}) {
  ensureAssignmentTables(db);
  let sub = target.submissionId
    ? db.assignmentSubmissions.find((s) => s.id === target.submissionId && s.classroomId === cls.id)
    : db.assignmentSubmissions.find((s) => s.assignmentId === target.assignmentId && s.studentId === target.studentId);
  const a = db.assignments.find((x) => x.id === (sub ? sub.assignmentId : target.assignmentId) && x.classroomId === cls.id && x.status !== 'deleted');
  if (!a) advFail(404, '과제를 찾을 수 없어요.');
  const studentId = sub ? sub.studentId : target.studentId;
  const student = db.students.find((s) => s.id === studentId && s.classroomId === cls.id && s.status === 'active');
  if (!student) advFail(404, '학생을 찾을 수 없어요.');
  if (reviewer.type === 'student' && reviewer.id === student.id) advFail(403, '내 과제는 선생님이나 다른 담당 친구가 확인해요.');
  if (sub?.status === 'approved') advFail(409, '이미 완료 확인한 과제예요.');

  const now = new Date().toISOString();
  if (!sub) {
    if (action !== 'approve') advFail(400, '아직 제출하지 않은 과제예요.');
    sub = { id: ctx.genId('sub'), assignmentId: a.id, classroomId: cls.id, studentId: student.id, note: '', status: 'submitted', submittedAt: null, reviewedAt: null, reviewedBy: null, comment: '', rewardTxId: null };
    db.assignmentSubmissions.push(sub);
  }

  if (action === 'approve') {
    sub.status = 'approved';
    awardWild(db, ctx.genId, cls, student.id, `task:${sub.id}`); // 마을 짓기 ✨
    const by = reviewer.type === 'student' ? ` (지급 담당 ${reviewer.name})` : '';
    if (a.rewardWid > 0) {
      const tx = ctx.addTx(cls.id, student.id, 'task', a.rewardWid, `과제 완료: ${a.title}${by}`, reviewer.id, sub.id);
      sub.rewardTxId = tx?.id || null;
    }
    if (a.rewardXp > 0) ctx.addXp(cls.id, student.id, a.rewardXp, 'task', 'responsibility', `과제 완료: ${a.title}`);
  } else if (action === 'return') {
    if (sub.status !== 'submitted') advFail(409, '제출된 과제만 돌려보낼 수 있어요.');
    sub.status = 'returned';
  } else advFail(400, '완료 확인 또는 돌려보내기를 골라 주세요.');
  sub.comment = String(body.comment || '').trim().slice(0, 100);
  sub.reviewedAt = now;
  sub.reviewedBy = { type: reviewer.type, id: reviewer.id, name: reviewer.name };
  return { submission: sub, assignment: a, student };
}

// 선생님: 한 명 또는 여러 명을 한꺼번에 완료 확인 / 돌려보내기
// body = { submissionId } | { studentId } | { studentIds: [...] }, action, comment
export function reviewMany(db, ctx, cls, reviewer, a, body) {
  if (body.submissionId) {
    const r = reviewAssignment(db, ctx, cls, reviewer, { submissionId: body.submissionId }, body.action, body);
    return { done: 1, skipped: 0, submissions: [r.submission] };
  }
  const ids = [...new Set(Array.isArray(body.studentIds) ? body.studentIds : body.studentId ? [body.studentId] : [])];
  if (!ids.length) advFail(400, '학생을 1명 이상 골라 주세요.');
  const submissions = [];
  let skipped = 0;
  for (const id of ids) {
    try {
      submissions.push(reviewAssignment(db, ctx, cls, reviewer, { assignmentId: a.id, studentId: id }, body.action, body).submission);
    } catch (err) {
      if (ids.length === 1) throw err;
      skipped++; // 이미 완료된 학생 등은 건너뛰어요
    }
  }
  return { done: submissions.length, skipped, submissions };
}

export function paymasterReview(db, ctx, cls, payer, target, action, body) {
  needPaymaster(db, payer);
  if (!paymasterSettings(cls).paymasterCanReviewTasks) advFail(403, '과제 확인은 선생님이 직접 하기로 했어요.');
  return reviewAssignment(db, ctx, cls, { type: 'student', id: payer.id, name: payer.name }, target, action, body);
}

/* ---------- 지급 담당 학생: 위드 주기 ---------- */

function givenToday(db, payer, today) {
  return db.transactions
    .filter((t) => t.type === 'role_grant' && t.createdBy === payer.id && !t.reversedById && localDate(new Date(t.createdAt)) === today)
    .reduce((sum, t) => sum + Math.max(0, t.amount), 0);
}

export function paymasterGrant(db, ctx, cls, payer, body, today = localDate()) {
  needPaymaster(db, payer);
  const st = paymasterSettings(cls);
  const amount = Math.round(Number(body.amount) || 0);
  if (amount <= 0) advFail(400, '1 위드 이상 입력해 주세요.');
  if (amount > st.paymasterMaxPerGrant) advFail(400, `한 번에 한 명에게 ${st.paymasterMaxPerGrant} 위드까지 줄 수 있어요.`);
  const reason = String(body.reason || '').trim().slice(0, 40);
  if (!reason) advFail(400, '왜 주는지 이유를 적어 주세요.');
  const ids = [...new Set(Array.isArray(body.studentIds) ? body.studentIds : [])];
  if (!ids.length) advFail(400, '위드를 줄 친구를 골라 주세요.');
  if (ids.includes(payer.id)) advFail(403, '나에게는 줄 수 없어요.');
  const targets = ids.map((id) => db.students.find((s) => s.id === id && s.classroomId === cls.id && s.status === 'active'));
  if (targets.some((s) => !s)) advFail(404, '우리 반 친구만 고를 수 있어요.');
  const left = st.paymasterDailyLimit - givenToday(db, payer, today);
  if (amount * targets.length > left) {
    advFail(400, `오늘은 ${Math.max(0, left)} 위드까지 더 줄 수 있어요. (하루 한도 ${st.paymasterDailyLimit} 위드)`);
  }
  const txs = targets.map((s) => ctx.addTx(cls.id, s.id, 'role_grant', amount, `${reason} (지급 담당 ${payer.name})`, payer.id, null));
  return { count: targets.length, amount, total: amount * targets.length, txs };
}

/* ---------- 화면에 보낼 정보 ---------- */

function nameOf(db, id) {
  const s = db.students.find((x) => x.id === id);
  return s ? { number: s.number, name: s.name } : { number: 0, name: '(알 수 없음)' };
}

// 선생님 과제 탭: 과제마다 학생별 상태
export function teacherAssignmentsView(db, cls) {
  ensureAssignmentTables(db);
  const students = db.students.filter((s) => s.classroomId === cls.id && s.status === 'active').sort((a, b) => a.number - b.number);
  const recent = shiftDate(localDate(), -14);
  const waiting = new Set(db.assignmentSubmissions.filter((s) => s.classroomId === cls.id && s.status === 'submitted').map((s) => s.assignmentId));
  return db.assignments
    .filter((a) => a.classroomId === cls.id && a.status !== 'deleted')
    // 주기적 과제는 날마다 쌓이니 최근 2주와 확인할 것이 남은 것만 보여요
    .filter((a) => !a.templateId || a.status === 'open' || a.dueDate >= recent || waiting.has(a.id))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((a) => {
      const subs = db.assignmentSubmissions.filter((s) => s.assignmentId === a.id);
      const rows = students.map((stu) => {
        const sub = subs.find((s) => s.studentId === stu.id);
        return {
          studentId: stu.id,
          number: stu.number,
          name: stu.name,
          status: sub ? sub.status : 'none',
          submissionId: sub?.id || null,
          note: sub?.note || '',
          submittedAt: sub?.submittedAt || null,
          reviewedBy: sub?.reviewedBy || null,
          comment: sub?.comment || '',
        };
      });
      return {
        ...a,
        counts: {
          total: rows.length,
          submitted: rows.filter((r) => r.status === 'submitted').length,
          approved: rows.filter((r) => r.status === 'approved').length,
          returned: rows.filter((r) => r.status === 'returned').length,
        },
        rows,
      };
    });
}

// 학생 과제 탭: 열린 과제와 내 제출 상태
export function studentAssignmentsView(db, cls, student) {
  ensureAssignmentTables(db);
  return db.assignments
    .filter((a) => a.classroomId === cls.id && a.status !== 'deleted')
    .map((a) => {
      const sub = db.assignmentSubmissions.find((s) => s.assignmentId === a.id && s.studentId === student.id);
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        dueDate: a.dueDate,
        rewardWid: a.rewardWid,
        rewardXp: a.rewardXp,
        needsSubmit: a.needsSubmit !== false,
        recurring: Boolean(a.templateId),
        status: a.status,
        my: sub ? { status: sub.status, note: sub.note, comment: sub.comment, submittedAt: sub.submittedAt, reviewedAt: sub.reviewedAt, reviewerName: sub.reviewedBy?.type === 'student' ? sub.reviewedBy.name : '선생님' } : null,
      };
    })
    .filter((a) => a.status === 'open' || (a.my && (!a.recurring || a.my.status === 'returned' || a.my.status === 'submitted' || a.dueDate >= shiftDate(localDate(), -3))))
    .sort((a, b) => (a.status === b.status ? ((a.dueDate || '9') > (b.dueDate || '9') ? 1 : -1) : a.status === 'open' ? -1 : 1));
}

// 지급 담당 학생의 '내 업무' 화면
export function paymasterView(db, cls, payer, today = localDate()) {
  ensureAssignmentTables(db);
  const st = paymasterSettings(cls);
  const given = givenToday(db, payer, today);
  const openTasks = db.assignments.filter((a) => a.classroomId === cls.id && (a.status === 'open' || (a.templateId && a.status === 'closed')));
  const queue = st.paymasterCanReviewTasks
    ? db.assignmentSubmissions
        .filter((s) => s.classroomId === cls.id && s.status === 'submitted' && s.studentId !== payer.id && openTasks.some((a) => a.id === s.assignmentId))
        .sort((a, b) => (a.submittedAt > b.submittedAt ? 1 : -1))
        .map((s) => {
          const a = openTasks.find((x) => x.id === s.assignmentId);
          return { id: s.id, assignmentTitle: a.title, rewardWid: a.rewardWid, note: s.note, submittedAt: s.submittedAt, ...nameOf(db, s.studentId) };
        })
    : [];
  const myGrants = db.transactions
    .filter((t) => (t.type === 'role_grant' || t.type === 'task') && t.createdBy === payer.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 12)
    .map((t) => ({ id: t.id, amount: t.amount, reason: t.reason, createdAt: t.createdAt, reversed: Boolean(t.reversedById), to: nameOf(db, t.studentId) }));
  return {
    maxPerGrant: st.paymasterMaxPerGrant,
    dailyLimit: st.paymasterDailyLimit,
    givenToday: given,
    leftToday: Math.max(0, st.paymasterDailyLimit - given),
    canReviewTasks: st.paymasterCanReviewTasks,
    classmates: db.students
      .filter((s) => s.classroomId === cls.id && s.status === 'active' && s.id !== payer.id)
      .sort((a, b) => a.number - b.number)
      .map((s) => ({ id: s.id, number: s.number, name: s.name })),
    queue,
    myGrants,
  };
}
