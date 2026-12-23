// v1.7 📐 일일수학 규칙 (서버와 브라우저 단독 모드가 함께 써요). 문제 만들기·채점은 mathBank.js
//
// - 하루에 문제 묶음 하나. 정해 둔 시각이 지나고 누군가 화면을 열면 그날 묶음이 저절로 만들어져요.
// - 다 맞히면 보상을 한 번만 줘요. 같은 날 문제를 다시 뽑아도 보상은 하루 한 번이에요.
// - 정답은 학생 화면으로 보내지 않아요. 힌트는 틀린 문제에만 보여 줘요.

import { advFail, localDate } from './advancedFeatures.js';
import { awardWild } from './village.js';
import { ALL_UNITS, unitCatalog, unitList, makeQuestions, isCorrect } from './mathBank.js';

export const MAX_MATH_QUESTIONS = 20;
const KEEP_SETS = 40; // 학급마다 최근 묶음만 보관

export function ensureDailyMathTables(db) {
  if (!Array.isArray(db.dailyMathSets)) db.dailyMathSets = [];
  if (!Array.isArray(db.dailyMathAttempts)) db.dailyMathAttempts = [];
  return db;
}

const int = (v, lo, hi, def) => {
  const n = Math.round(Number(v));
  return v === '' || v === null || !Number.isFinite(n) ? def : Math.max(lo, Math.min(hi, n));
};

function guessGrade(cls) {
  const m = String(cls.className || '').match(/([1-6])\s*(학년|-)/);
  return m ? Number(m[1]) : { low: 2, mid: 4, high: 5 }[cls.gradeBand] || 4;
}

export function dailyMathSettings(cls) {
  const s = cls.dailyMath || {};
  const grade = s.grade || guessGrade(cls);
  return {
    configured: Boolean(cls.dailyMath),
    enabled: Boolean(s.enabled), // 학생에게 보이기
    auto: s.auto ?? true, // 매일 자동으로 새 문제
    weekdaysOnly: s.weekdaysOnly ?? true,
    time: s.time || '08:30',
    grade,
    unit: s.unit || ALL_UNITS,
    count: s.count || 10,
    rewardWid: s.rewardWid ?? 30,
    rewardXp: s.rewardXp ?? 5,
  };
}

export function applyDailyMathSettings(db, cls, body) {
  const cur = dailyMathSettings(cls);
  const grade = body.grade !== undefined ? int(body.grade, 1, 6, cur.grade) : cur.grade;
  let unit = body.unit !== undefined ? String(body.unit) : cur.unit;
  if (unit !== ALL_UNITS && !unitList(grade).some((u) => u.id === unit)) unit = ALL_UNITS;
  cls.dailyMath = {
    enabled: body.enabled !== undefined ? Boolean(body.enabled) : cur.enabled,
    auto: body.auto !== undefined ? Boolean(body.auto) : cur.auto,
    weekdaysOnly: body.weekdaysOnly !== undefined ? Boolean(body.weekdaysOnly) : cur.weekdaysOnly,
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(body.time || '') ? body.time : cur.time,
    grade,
    unit,
    count: body.count !== undefined ? int(body.count, 1, MAX_MATH_QUESTIONS, cur.count) : cur.count,
    rewardWid: body.rewardWid !== undefined ? int(body.rewardWid, 0, 1000, cur.rewardWid) : cur.rewardWid,
    rewardXp: body.rewardXp !== undefined ? int(body.rewardXp, 0, 200, cur.rewardXp) : cur.rewardXp,
  };
  return dailyMathSettings(cls);
}

/* ---------- 문제 묶음 ---------- */

const setsOf = (db, cls) => db.dailyMathSets.filter((s) => s.classroomId === cls.id);
const todaySet = (db, cls, today) => setsOf(db, cls).find((s) => s.date === today && !s.replaced) || null;

export function currentSet(db, cls) {
  return setsOf(db, cls).filter((s) => !s.replaced).sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
}

function newSet(db, genId, cls, today, questions, by) {
  setsOf(db, cls).forEach((s) => {
    if (s.date === today) s.replaced = true;
  });
  const set = { id: genId('dm'), classroomId: cls.id, date: today, questions, by, createdAt: new Date().toISOString() };
  db.dailyMathSets.push(set);
  // 오래된 묶음과 풀이 정리 (통장·XP 기록은 그대로 남아요)
  const old = new Set(setsOf(db, cls).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(KEEP_SETS).filter((s) => s.date < today).map((s) => s.id));
  if (old.size) {
    db.dailyMathSets = db.dailyMathSets.filter((s) => !old.has(s.id));
    db.dailyMathAttempts = db.dailyMathAttempts.filter((a) => !old.has(a.setId));
  }
  return set;
}

export function generateSet(db, genId, cls, by = 'teacher', today = localDate()) {
  const st = dailyMathSettings(cls);
  const recent = new Set(setsOf(db, cls).slice(-5).flatMap((s) => s.questions.map((q) => q.q)));
  const questions = makeQuestions(st.grade, st.unit, st.count, recent).map((q) => ({ id: genId('mq'), ...q, by: 'auto' }));
  if (!questions.length) advFail(400, '이 단원으로는 문제를 만들 수 없어요.');
  return newSet(db, genId, cls, today, questions, by);
}

// 화면을 열 때마다 불러요. 새 묶음을 만들었으면 true
export function refreshDailyMath(db, genId, cls, now = new Date()) {
  const st = dailyMathSettings(cls);
  if (!st.enabled || !st.auto) return false;
  if (st.weekdaysOnly && [0, 6].includes(now.getDay())) return false;
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (hm < st.time || todaySet(db, cls, localDate(now))) return false;
  generateSet(db, genId, cls, 'auto', localDate(now));
  return true;
}

export function addQuestion(db, genId, cls, body, today = localDate()) {
  const q = String(body.q || '').trim().slice(0, 200);
  const a = String(body.a || '').trim().slice(0, 40);
  if (!q) advFail(400, '문제를 적어 주세요.');
  if (!a) advFail(400, '정답을 적어 주세요.');
  const set = todaySet(db, cls, today) || newSet(db, genId, cls, today, [], 'teacher');
  if (set.questions.length >= MAX_MATH_QUESTIONS) advFail(400, `하루 문제는 ${MAX_MATH_QUESTIONS}개까지 낼 수 있어요.`);
  const item = { id: genId('mq'), q, a, h: String(body.h || '').trim().slice(0, 200), unit: '선생님 문제', by: 'teacher' };
  set.questions.push(item);
  return item;
}

export function deleteQuestion(db, ctx, cls, questionId) {
  const set = currentSet(db, cls);
  const i = set ? set.questions.findIndex((q) => q.id === questionId) : -1;
  if (i < 0) advFail(404, '문제를 찾을 수 없어요.');
  const [gone] = set.questions.splice(i, 1);
  // 이 문제만 남겨 두었던 학생은 이제 다 푼 것이 돼요
  db.dailyMathAttempts.filter((t) => t.setId === set.id).forEach((t) => {
    delete t.answers[questionId];
    const student = db.students.find((s) => s.id === t.studentId && s.status === 'active');
    if (student) finishIfDone(db, ctx, cls, student, set, t);
  });
  return gone;
}

/* ---------- 학생 풀이 ---------- */

function finishIfDone(db, ctx, cls, student, set, attempt) {
  if (attempt.completedAt || !set.questions.length || !set.questions.every((q) => attempt.answers[q.id]?.ok)) return false;
  attempt.completedAt = new Date().toISOString();
  awardWild(db, ctx.genId, cls, student.id, `math:${student.id}:${set.date}`); // 마을 짓기 ✨
  // 같은 날 이미 보상을 받았으면(문제를 다시 뽑은 경우) 또 주지 않아요
  if (db.dailyMathAttempts.some((t) => t !== attempt && t.studentId === student.id && t.date === set.date && t.rewarded)) return true;
  const st = dailyMathSettings(cls);
  attempt.rewarded = true;
  attempt.rewardWid = st.rewardWid;
  attempt.rewardXp = st.rewardXp;
  const reason = `일일수학 완료 (${set.date})`;
  if (st.rewardWid > 0) ctx.addTx(cls.id, student.id, 'task', st.rewardWid, reason, 'system', attempt.id);
  if (st.rewardXp > 0) ctx.addXp(cls.id, student.id, st.rewardXp, 'task', 'challenge', reason);
  return true;
}

// answers = { 문제id: 쓴 답 }. 빈칸은 건너뛰고, 이미 맞힌 문제는 그대로 둬요.
export function submitDailyMath(db, ctx, cls, student, body) {
  ensureDailyMathTables(db);
  if (!dailyMathSettings(cls).enabled) advFail(400, '지금은 일일수학을 쉬고 있어요.');
  const set = currentSet(db, cls);
  if (!set || !set.questions.length) advFail(404, '아직 오늘의 문제가 없어요.');
  if (body.setId && body.setId !== set.id) advFail(409, '선생님이 새 문제를 냈어요. 새 문제로 다시 풀어 주세요.');
  const given = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const todo = set.questions.filter((q) => typeof given[q.id] === 'string' && given[q.id].trim());
  let attempt = db.dailyMathAttempts.find((t) => t.setId === set.id && t.studentId === student.id);
  const fresh = todo.filter((q) => !attempt?.answers[q.id]?.ok);
  if (!fresh.length) advFail(400, '답을 하나 이상 적어 주세요.');
  if (!attempt) {
    attempt = { id: ctx.genId('dma'), setId: set.id, date: set.date, classroomId: cls.id, studentId: student.id, answers: {}, completedAt: null, rewarded: false, rewardWid: 0, rewardXp: 0 };
    db.dailyMathAttempts.push(attempt);
  }
  let right = 0;
  fresh.forEach((q) => {
    const value = given[q.id].trim().slice(0, 40);
    const prev = attempt.answers[q.id];
    const ok = isCorrect(q, value);
    if (ok) right++;
    attempt.answers[q.id] = { value, ok, tries: (prev?.tries || 0) + 1 };
  });
  const finished = finishIfDone(db, ctx, cls, student, set, attempt);
  return { checked: fresh.length, right, finished, rewarded: finished && attempt.rewarded, rewardWid: attempt.rewardWid, rewardXp: attempt.rewardXp };
}

/* ---------- 화면에 보낼 정보 ---------- */

export function teacherDailyMathView(db, cls) {
  ensureDailyMathTables(db);
  const set = currentSet(db, cls);
  const rows = db.students
    .filter((s) => s.classroomId === cls.id && s.status === 'active')
    .sort((a, b) => a.number - b.number)
    .map((s) => {
      const t = set && db.dailyMathAttempts.find((x) => x.setId === set.id && x.studentId === s.id);
      const marks = set && t ? set.questions.map((q) => t.answers[q.id]).filter(Boolean) : [];
      return {
        studentId: s.id,
        number: s.number,
        name: s.name,
        solved: marks.filter((m) => m.ok).length,
        firstTry: marks.filter((m) => m.ok && m.tries === 1).length,
        completedAt: t?.completedAt || null,
        rewardWid: t?.rewarded ? t.rewardWid : 0,
      };
    });
  // 많이 틀린 문제: 첫 시도에 못 맞힌 학생 수
  const questions = (set?.questions || []).map((q) => ({
    ...q,
    missed: db.dailyMathAttempts.filter((t) => t.setId === set.id && t.answers[q.id] && (!t.answers[q.id].ok || t.answers[q.id].tries > 1)).length,
  }));
  return { settings: dailyMathSettings(cls), units: unitCatalog(), maxCount: MAX_MATH_QUESTIONS, set: set ? { id: set.id, date: set.date, createdAt: set.createdAt, questions } : null, rows };
}

export function studentDailyMathView(db, cls, student) {
  ensureDailyMathTables(db);
  const st = dailyMathSettings(cls);
  if (!st.enabled) return null;
  const set = currentSet(db, cls);
  const t = set && db.dailyMathAttempts.find((x) => x.setId === set.id && x.studentId === student.id);
  return {
    time: st.time,
    auto: st.auto,
    rewardWid: st.rewardWid,
    rewardXp: st.rewardXp,
    setId: set?.id || null,
    date: set?.date || null,
    completedAt: t?.completedAt || null,
    rewarded: Boolean(set && db.dailyMathAttempts.some((x) => x.studentId === student.id && x.date === set.date && x.rewarded)),
    questions: (set?.questions || []).map((q) => {
      const my = t?.answers[q.id];
      return { id: q.id, q: q.q, unit: q.unit, choices: q.choices || null, my: my ? { value: my.value, ok: my.ok } : null, hint: my && !my.ok ? q.h : '' };
    }),
  };
}
