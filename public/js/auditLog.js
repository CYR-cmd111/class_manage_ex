// v1.5 감사 로그 (OP-07): 누가 언제 무엇을 바꿨는지
// 서버(server.js)와 브라우저 단독 모드(localBackend.js)가 이 파일 하나를 함께 씁니다.
//
// 기록은 두 갈래예요.
//   ① 위드 이동: 이미 있는 거래 내역(transactions)의 createdBy로 누가 했는지 찾아 보여 줘요.
//   ② 변경 기록: 요청이 성공하면 아래 AUDIT_ROUTES 표에 있는 것만 auditLogs에 한 줄씩 남겨요.
// 감정일기 내용·비밀번호 숫자는 절대 남기지 않아요.

import { localDate } from './advancedFeatures.js';

export function ensureAuditTable(db) {
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  return db;
}

const MAX_LOGS = 5000;

function stu(db, id) {
  return db.students.find((s) => s.id === id) || null;
}
function who(s) {
  return s ? `${s.number}번 ${s.name}` : '(알 수 없는 학생)';
}
function roleTitleOf(db, s) {
  const r = s && db.roles.find((x) => x.id === s.roleId);
  return r ? r.title : '';
}

// 요청을 보낸 사람 (세션 기준). 요청을 처리하기 전에 구해 둬요 (비밀번호 초기화 등으로 세션이 지워질 수 있어서)
export function actorFromSession(db, session) {
  if (!session) return null;
  if (session.role === 'teacher') {
    const t = db.teachers.find((x) => x.id === session.teacherId);
    return t ? { type: 'teacher', id: t.id, name: t.name || '선생님' } : null;
  }
  if (session.role === 'student') {
    const s = stu(db, session.studentId);
    return s ? { type: 'student', id: s.id, name: s.name, number: s.number, roleTitle: roleTitleOf(db, s) } : null;
  }
  return null;
}

const SETTING_LABELS = {
  className: '학급 이름',
  gradeBand: '학년군',
  payDayLabel: '급여일',
  payRule: '급여 지급 방식',
  fullPayRate: '전액 지급 기준(%)',
  halfPayRate: '절반 지급 기준(%)',
  taxRate: '세율',
  enableTax: '세금 사용',
  enableBank: '은행 사용',
  bankInterestRate: '이자율',
  diaryRewardXp: '일기 XP',
  allowStudentPinChange: '학생 비밀번호 변경 허용',
  classFundGoal: '공동기금 목표',
  classFundReward: '공동기금 보상',
  missionTitle: '협동 미션',
  missionGoalXp: '미션 목표 XP',
  todayNotice: '오늘의 알림',
  enableCredit: '신용등급 사용',
  seasonName: '시즌 이름',
  merchantCanApprove: '상인 주문 승인',
  allowTitleProposals: '칭호 제안 받기',
  paymasterMaxPerGrant: '지급 담당 1회 한도',
  paymasterDailyLimit: '지급 담당 하루 한도',
  paymasterCanReviewTasks: '지급 담당 과제 확인',
};

function fmtVal(v) {
  if (v === true) return '켬';
  if (v === false) return '끔';
  if (v === undefined || v === null || v === '') return '(비어 있음)';
  if (v === 'tier') return '단계 지급';
  if (v === 'ratio') return '비례 지급';
  return String(v).slice(0, 30);
}

const PURCHASE_ACTS = { approve: '승인', reject: '반려', mark_used: '사용·전달 완료', deliver: '건네줌' };

// 각 줄: method, 주소 모양, (선택) before(db, m) 처리 전 모습 저장, describe(ctx) → { classroomId, category, summary } 또는 null
const AUDIT_ROUTES = [
  {
    method: 'PATCH',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/settings$/,
    before: (db, m) => {
      const c = db.classrooms.find((x) => x.id === m[1]);
      return c ? { ...c } : null;
    },
    describe: ({ db, m, before }) => {
      const c = db.classrooms.find((x) => x.id === m[1]);
      if (!c || !before) return null;
      const changed = Object.keys(SETTING_LABELS).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(c[k]));
      if (!changed.length) return null;
      const parts = changed.slice(0, 6).map((k) => `${SETTING_LABELS[k]}: ${fmtVal(before[k])} → ${fmtVal(c[k])}`);
      if (changed.length > 6) parts.push(`외 ${changed.length - 6}개`);
      return { classroomId: c.id, category: 'settings', summary: `학급 설정 변경 — ${parts.join(', ')}` };
    },
  },
  {
    method: 'PUT',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/quick-presets$/,
    describe: ({ m, body }) => ({
      classroomId: m[1],
      category: 'settings',
      summary: body?.reset ? '빠른 상벌금 프리셋을 기본값으로 되돌림' : `빠른 상벌금 프리셋 수정 (${Array.isArray(body?.presets) ? body.presets.length : 0}개)`,
    }),
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/students$/,
    describe: ({ m, body }) => ({ classroomId: m[1], category: 'students', summary: `학생 추가 — ${body.number || ''}번 ${String(body.name || '').slice(0, 20)}` }),
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/students\/bulk$/,
    describe: ({ m }) => ({ classroomId: m[1], category: 'students', summary: '학생 명단 한꺼번에 추가' }),
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/import$/,
    describe: ({ m, body }) => (body.dryRun ? null : { classroomId: m[1], category: 'students', summary: '엑셀 명단·역할 반영' }),
  },
  {
    method: 'PATCH',
    re: /^\/api\/teacher\/students\/([^/]+)$/,
    before: (db, m) => {
      const s = stu(db, m[1]);
      return s ? { ...s } : null;
    },
    describe: ({ db, m, before }) => {
      const s = stu(db, m[1]);
      if (!s || !before) return null;
      const parts = [];
      if (before.roleId !== s.roleId) {
        const r = db.roles.find((x) => x.id === s.roleId);
        parts.push(`역할 배정: ${r ? r.title : '없음'}`);
      }
      if (before.status !== s.status) parts.push(s.status === 'active' ? '복구' : '전출/숨김');
      if (before.name !== s.name) parts.push(`이름 ${before.name} → ${s.name}`);
      if (before.number !== s.number) parts.push(`번호 ${before.number} → ${s.number}`);
      if (!parts.length) return null;
      return { classroomId: s.classroomId, category: 'students', summary: `${who(s)} — ${parts.join(', ')}` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/students\/([^/]+)\/reset-pin$/,
    describe: ({ db, m }) => {
      const s = stu(db, m[1]);
      return s && { classroomId: s.classroomId, category: 'security', summary: `${who(s)} 비밀번호 초기화` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/reset-pins$/,
    describe: ({ m, body }) => ({
      classroomId: m[1],
      category: 'security',
      summary: `비밀번호 한꺼번에 초기화 (${body.mode === 'random' ? '학생마다 무작위 번호' : '모두 같은 번호'})`,
    }),
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/roles$/,
    describe: ({ m, body }) => ({ classroomId: m[1], category: 'roles', summary: `역할 만들기 — ${String(body.title || '').slice(0, 20)}` }),
  },
  {
    method: 'PATCH',
    re: /^\/api\/teacher\/roles\/([^/]+)$/,
    describe: ({ db, m }) => {
      const r = db.roles.find((x) => x.id === m[1]);
      return r && { classroomId: r.classroomId, category: 'roles', summary: `역할 수정 — ${r.title} (급여 ${r.salary} 위드)` };
    },
  },
  {
    method: 'DELETE',
    re: /^\/api\/teacher\/roles\/([^/]+)$/,
    describe: ({ db, m }) => {
      const r = db.roles.find((x) => x.id === m[1]);
      return r && { classroomId: r.classroomId, category: 'roles', summary: `역할 삭제 — ${r.title}` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/shop-items$/,
    describe: ({ m, body }) => ({
      classroomId: m[1],
      category: 'shop',
      summary: `가게 상품 진열 — ${String(body.name || body.avatarItemId || '').slice(0, 20)}${body.price !== undefined && body.price !== '' ? ` (${body.price} 위드)` : ''}`,
    }),
  },
  {
    method: 'DELETE',
    re: /^\/api\/teacher\/shop-items\/([^/]+)$/,
    describe: ({ db, m }) => {
      const i = db.shopItems.find((x) => x.id === m[1]);
      return i && { classroomId: i.classroomId, category: 'shop', summary: `가게 상품 내림 — ${i.name}` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/purchases\/([^/]+)\/process$/,
    describe: ({ db, m, body }) => {
      const p = db.purchases.find((x) => x.id === m[1]);
      return p && { classroomId: p.classroomId, category: 'shop', summary: `구매 ${PURCHASE_ACTS[body.action] || body.action} — ${who(stu(db, p.studentId))}: ${p.itemName}` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/title-proposals\/([^/]+)\/process$/,
    describe: ({ db, m, body }) => {
      const p = (db.titleProposals || []).find((x) => x.id === m[1]);
      return p && { classroomId: p.classroomId, category: 'shop', summary: `칭호 제안 ${body.action === 'approve' ? '승인' : '반려'} — ${who(stu(db, p.studentId))}: ${p.label}` };
    },
  },
  {
    method: 'PATCH',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/hall-of-fame$/,
    describe: ({ m }) => ({ classroomId: m[1], category: 'settings', summary: '명예의 전당 설정 변경' }),
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/season\/close$/,
    describe: ({ m, body }) => ({
      classroomId: m[1],
      category: 'settings',
      summary: `시즌 마무리${body.resetMoney ? ' · 위드 새로 시작' : ''}${body.resetXp ? ' · 레벨 새로 시작' : ''}`,
    }),
  },
  // 과제
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/assignments$/,
    describe: ({ m, body }) => ({
      classroomId: m[1],
      category: 'tasks',
      summary: `과제 만들기 — ${String(body.title || '').slice(0, 40)} (보상 ${Math.max(0, Math.round(Number(body.rewardWid) || 0))} 위드)`,
    }),
  },
  {
    method: 'PATCH',
    re: /^\/api\/teacher\/assignments\/([^/]+)$/,
    describe: ({ db, m }) => {
      const a = (db.assignments || []).find((x) => x.id === m[1]);
      return a && { classroomId: a.classroomId, category: 'tasks', summary: `과제 ${a.status === 'closed' ? '마감·수정' : '수정'} — ${a.title} (보상 ${a.rewardWid} 위드)` };
    },
  },
  {
    method: 'DELETE',
    re: /^\/api\/teacher\/assignments\/([^/]+)$/,
    describe: ({ db, m }) => {
      const a = (db.assignments || []).find((x) => x.id === m[1]);
      return a && { classroomId: a.classroomId, category: 'tasks', summary: `과제 삭제 — ${a.title}` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/assignments\/([^/]+)\/review$/,
    describe: ({ db, m, body }) => {
      const a = (db.assignments || []).find((x) => x.id === m[1]);
      if (!a) return null;
      const ids = Array.isArray(body.studentIds) ? body.studentIds : body.studentId ? [body.studentId] : [];
      const subStu = body.submissionId ? (db.assignmentSubmissions || []).find((s) => s.id === body.submissionId)?.studentId : null;
      const names = (subStu ? [subStu] : ids).map((id) => who(stu(db, id)));
      const act = body.action === 'return' ? '돌려보내기' : '완료 확인';
      return { classroomId: a.classroomId, category: 'tasks', summary: `과제 ${act} — ${a.title}: ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` 외 ${names.length - 5}명` : ''}` };
    },
  },
  // 주기적 과제 · 일일수학
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/recurring-tasks$/,
    describe: ({ m, body }) => ({ classroomId: m[1], category: 'tasks', summary: `주기적 과제 만들기 — ${String(body.title || '').slice(0, 40)}` }),
  },
  ...['PATCH', 'DELETE'].map((method) => ({
    method,
    re: /^\/api\/teacher\/recurring-tasks\/([^/]+)$/,
    describe: ({ db, m, body }) => {
      const t = (db.recurringTasks || []).find((x) => x.id === m[1]);
      const act = method === 'DELETE' ? '삭제' : body.active === false ? '쉬기' : body.active === true ? '다시 시작' : '수정';
      return t && { classroomId: t.classroomId, category: 'tasks', summary: `주기적 과제 ${act} — ${t.title}` };
    },
  })),
  {
    method: 'PATCH',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/daily-math$/,
    describe: ({ db, m }) => {
      const s = db.classrooms.find((c) => c.id === m[1])?.dailyMath;
      return s && { classroomId: m[1], category: 'tasks', summary: `일일수학 설정 — ${s.enabled ? '켜짐' : '꺼짐'}, ${s.grade}학년 ${s.count}문제, 보상 ${s.rewardWid} 위드 + ${s.rewardXp} XP` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/daily-math\/generate$/,
    describe: ({ m }) => ({ classroomId: m[1], category: 'tasks', summary: '일일수학 새 문제 뽑기' }),
  },
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/daily-math\/questions$/,
    describe: ({ m, body }) => ({ classroomId: m[1], category: 'tasks', summary: `일일수학 문제 직접 추가 — ${String(body.q || '').slice(0, 30)}` }),
  },
  {
    method: 'DELETE',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/daily-math\/questions\/([^/]+)$/,
    describe: ({ m }) => ({ classroomId: m[1], category: 'tasks', summary: '일일수학 문제 삭제' }),
  },
  // 마을 짓기 (칭찬 내용·투표한 사람은 남기지 않아요)
  {
    method: 'POST',
    re: /^\/api\/teacher\/classrooms\/([^/]+)\/village\/(settings|complete|vote-open|vote-close|perk|hold|praise)$/,
    describe: ({ db, m, body }) => {
      const list = (db.villages || []).find((v) => v.classroomId === m[1])?.buildings || [];
      const done = list.filter((b) => b.completedAt);
      const text = {
        settings: body.enabled !== undefined ? `마을 짓기 ${body.enabled ? '켬' : '끔'}` : body.need !== undefined ? `필요한 재료 양 변경 — ${Math.round(Number(body.need) || 0)}개씩` : '건물 이름·혜택 수정',
        complete: `준공식 — ${done.at(-1)?.name || ''}`,
        'vote-open': '다음 건물 투표 후보 정함',
        'vote-close': `투표 마감 — 다음 건물: ${list.at(-1)?.name || ''}`,
        perk: `건물 혜택 ${body.used ? '사용' : '사용 취소'} — ${list.find((b) => b.id === body.buildingId)?.name || ''}`,
        hold: `유리 ${body.hold ? '보류' : '보류 해제'} — ${who(stu(db, body.studentId))}`,
        praise: `친구 칭찬 ${body.action === 'approve' ? '전달' : '돌려보냄'}`,
      }[m[2]];
      return { classroomId: m[1], category: 'village', summary: text };
    },
  },
  // 1인1역 학생 담당자가 한 일
  {
    method: 'POST',
    re: /^\/api\/student\/work\/purchases\/([^/]+)$/,
    describe: ({ db, m, body }) => {
      const p = db.purchases.find((x) => x.id === m[1]);
      return p && { classroomId: p.classroomId, category: 'role', summary: `상인 주문 ${PURCHASE_ACTS[body.action] || body.action} — ${who(stu(db, p.studentId))}: ${p.itemName} (${p.priceSnapshot} 위드)` };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/student\/work\/grant$/,
    describe: ({ db, body, actor }) => {
      const s = stu(db, actor.id);
      const ids = [...new Set(Array.isArray(body.studentIds) ? body.studentIds : [])];
      const names = ids.map((id) => who(stu(db, id)));
      return s && {
        classroomId: s.classroomId,
        category: 'role',
        summary: `위드 지급 — ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` 외 ${names.length - 5}명` : ''}에게 각 ${Math.round(Number(body.amount) || 0)} 위드 · "${String(body.reason || '').slice(0, 40)}"`,
      };
    },
  },
  {
    method: 'POST',
    re: /^\/api\/student\/work\/assignments\/review$/,
    describe: ({ db, body, actor }) => {
      const s = stu(db, actor.id);
      const sub = (db.assignmentSubmissions || []).find((x) => x.id === body.submissionId);
      const a = sub && (db.assignments || []).find((x) => x.id === sub.assignmentId);
      return s && a && {
        classroomId: s.classroomId,
        category: 'role',
        summary: `과제 ${body.action === 'return' ? '돌려보내기' : `완료 확인 (보상 ${a.rewardWid} 위드)`} — ${who(stu(db, sub.studentId))}: ${a.title}`,
      };
    },
  },
];

function findRoute(method, pathname) {
  for (const r of AUDIT_ROUTES) {
    if (r.method !== method) continue;
    const m = pathname.match(r.re);
    if (m) return { route: r, m };
  }
  return null;
}

// 요청 처리 전에 부르기: 기록할 요청이면 '처리 전 모습'을 챙겨 둬요
export function prepareAudit(db, method, pathname, session) {
  const hit = findRoute(method, pathname);
  if (!hit) return null;
  const actor = actorFromSession(db, session);
  if (!actor) return null;
  return { ...hit, actor, before: hit.route.before ? hit.route.before(db, hit.m) : null };
}

// 요청이 성공한 뒤에 부르기: 한 줄 남기고 true를 돌려줘요 (저장은 부른 쪽에서)
export function commitAudit(db, genId, prepared, body) {
  if (!prepared) return false;
  ensureAuditTable(db);
  let info = null;
  try {
    info = prepared.route.describe({ db, m: prepared.m, body: body || {}, actor: prepared.actor, before: prepared.before });
  } catch {
    info = null;
  }
  if (!info || !info.classroomId) return false;
  db.auditLogs.push({
    id: genId('aud'),
    classroomId: info.classroomId,
    at: new Date().toISOString(),
    actor: prepared.actor,
    category: info.category,
    summary: info.summary,
  });
  if (db.auditLogs.length > MAX_LOGS) db.auditLogs.splice(0, db.auditLogs.length - MAX_LOGS);
  return true;
}

/* ---------- 선생님 화면: 기록 모아 보기 ---------- */

function moneyActor(db, tx) {
  if (!tx.createdBy || tx.createdBy === 'system') return { type: 'system', name: '자동' };
  const t = db.teachers.find((x) => x.id === tx.createdBy);
  if (t) return { type: 'teacher', id: t.id, name: t.name || '선생님' };
  const s = stu(db, tx.createdBy);
  if (s) return { type: 'student', id: s.id, name: s.name, number: s.number, roleTitle: roleTitleOf(db, s) };
  return { type: 'system', name: '자동' };
}

// opts: { who: 'all'|'teacher'|'role', kind: 'all'|'money'|'action', studentId, limit }
// who === 'role' → 1인1역 학생 담당자가 친구에게 한 일만 (위드 지급·상인 판매·과제 확인 등)
export function buildAuditView(db, cls, opts = {}) {
  ensureAuditTable(db);
  const whoF = opts.who || 'all';
  const kind = opts.kind || 'all';
  const limit = Math.max(10, Math.min(1000, Number(opts.limit) || 300));
  const rows = [];

  if (kind !== 'action') {
    db.transactions
      .filter((t) => t.classroomId === cls.id)
      .forEach((t) => {
        const actor = moneyActor(db, t);
        const byRoleStudent = actor.type === 'student' && actor.id !== t.studentId;
        if (actor.type === 'student' && !byRoleStudent) actor.self = true; // 본인이 한 저축·출금 등
        rows.push({
          id: t.id,
          at: t.createdAt,
          kind: 'money',
          actor,
          byRoleStudent,
          category: byRoleStudent ? 'role' : 'money',
          summary: t.reason || t.type,
          type: t.type,
          target: (() => {
            const s = stu(db, t.studentId);
            return s ? { id: s.id, number: s.number, name: s.name } : null;
          })(),
          amount: t.amount,
          reversed: Boolean(t.reversedById),
        });
      });
  }
  if (kind !== 'money') {
    db.auditLogs
      .filter((l) => l.classroomId === cls.id)
      .forEach((l) => {
        rows.push({ id: l.id, at: l.at, kind: 'action', actor: l.actor, byRoleStudent: l.actor?.type === 'student', category: l.category, summary: l.summary, target: null, amount: null, reversed: false });
      });
  }

  const filtered = rows.filter((r) => {
    if (whoF === 'teacher' && r.actor?.type !== 'teacher') return false;
    if (whoF === 'role' && !r.byRoleStudent) return false;
    if (opts.studentId && r.target?.id !== opts.studentId && r.actor?.id !== opts.studentId) return false;
    return true;
  });
  filtered.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  // 학생 담당자 요약 (오늘)
  const today = localDate();
  const roleToday = rows.filter((r) => r.byRoleStudent && r.kind === 'money' && localDate(new Date(r.at)) === today);
  return {
    total: filtered.length,
    rows: filtered.slice(0, limit),
    roleSummaryToday: {
      count: roleToday.length,
      given: roleToday.filter((r) => r.amount > 0).reduce((a, r) => a + r.amount, 0),
      taken: roleToday.filter((r) => r.amount < 0).reduce((a, r) => a - r.amount, 0),
    },
  };
}
