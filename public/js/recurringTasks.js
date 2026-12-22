// v1.7 🔁 주기적 과제 규칙 (서버와 브라우저 단독 모드가 함께 써요)
//
// 선생님이 '매주 월·수·금 독서록'처럼 한 번 정해 두면, 그 요일에 누군가 화면을 열 때 그날 과제가 저절로 나와요.
// 저절로 나온 과제도 보통 과제(assignments.js)와 똑같이 제출·확인·보상해요. templateId로 구분해요.

import { advFail, localDate } from './advancedFeatures.js';
import { createAssignment } from './assignments.js';

export function ensureRecurringTable(db) {
  if (!Array.isArray(db.recurringTasks)) db.recurringTasks = [];
  return db;
}

function cleanDays(v) {
  const days = [...new Set((Array.isArray(v) ? v : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  if (!days.length) advFail(400, '과제를 낼 요일을 하나 이상 골라 주세요.');
  return days;
}

function fill(t, body) {
  if (body.title !== undefined) t.title = String(body.title).trim().slice(0, 40);
  if (!t.title) advFail(400, '과제 이름을 입력해 주세요.');
  if (body.description !== undefined) t.description = String(body.description).trim().slice(0, 300);
  if (body.days !== undefined) t.days = cleanDays(body.days);
  if (body.rewardWid !== undefined) t.rewardWid = Math.max(0, Math.min(1000, Math.round(Number(body.rewardWid) || 0)));
  if (body.rewardXp !== undefined) t.rewardXp = Math.max(0, Math.min(200, Math.round(Number(body.rewardXp) || 0)));
  if (body.needsSubmit !== undefined) t.needsSubmit = Boolean(body.needsSubmit);
  if (body.active !== undefined) t.active = Boolean(body.active);
  return t;
}

export function createRecurring(db, genId, cls, body) {
  ensureRecurringTable(db);
  const t = fill(
    { id: genId('rec'), classroomId: cls.id, title: '', description: '', days: [], rewardWid: 0, rewardXp: 0, needsSubmit: true, active: true, lastDate: '', createdAt: new Date().toISOString() },
    { ...body, title: body.title || '', days: body.days || [], active: true }
  );
  db.recurringTasks.push(t);
  return t;
}

const openOnes = (db, t) => db.assignments.filter((a) => a.templateId === t.id && a.status === 'open');

// 고친 내용은 아직 열려 있는 오늘 과제에도 반영해요
export function patchRecurring(db, t, body) {
  fill(t, body);
  openOnes(db, t).forEach((a) => {
    if (!t.active) a.status = 'closed';
    else Object.assign(a, { title: t.title, description: t.description, rewardWid: t.rewardWid, rewardXp: t.rewardXp, needsSubmit: t.needsSubmit });
  });
  return t;
}

export function deleteRecurring(db, t) {
  t.active = false;
  t.deleted = true;
  openOnes(db, t).forEach((a) => (a.status = 'closed'));
  return t;
}

// 화면을 열 때마다 불러요. 지난 과제는 마감하고 오늘 과제를 내요. 바뀐 것이 있으면 true
export function refreshRecurring(db, genId, cls, now = new Date()) {
  ensureRecurringTable(db);
  const today = localDate(now);
  let changed = false;
  db.recurringTasks
    .filter((t) => t.classroomId === cls.id && t.active && !t.deleted)
    .forEach((t) => {
      openOnes(db, t).forEach((a) => {
        if (a.dueDate < today) {
          a.status = 'closed';
          changed = true;
        }
      });
      if (!t.days.includes(now.getDay()) || t.lastDate >= today) return;
      const a = createAssignment(db, genId, cls, { ...t, dueDate: today });
      a.templateId = t.id;
      t.lastDate = today; // 오늘 과제를 지워도 다시 나오지 않아요
      changed = true;
    });
  return changed;
}

export function recurringView(db, cls) {
  ensureRecurringTable(db);
  return db.recurringTasks.filter((t) => t.classroomId === cls.id && !t.deleted);
}
