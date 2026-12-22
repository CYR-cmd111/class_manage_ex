// 주급 정산 규칙: 서버(npm start)와 브라우저 단독 방식이 함께 씁니다.
//
// 기본 기준 (학급 설정에서 바꿀 수 있어요)
//   · 정산 주기: 매주 1번 (급여일 기본 금요일)
//   · 수행률 = 완료 ÷ (완료 + 미수행)  — 결석한 날은 빼고 계산해서 깎이지 않아요
//   · 단계 지급(기본): 수행률 80% 이상 → 전액, 50% 이상 → 절반, 50% 미만 → 이번 주는 미지급
//   · 비례 지급: 수행률만큼 그대로 (예: 60% → 급여의 60%)
//   · 이번 주 체크 기록이 하나도 없으면 지급하지 않고 '체크 필요'로 알려 줘요
//   · 한 주 내내 결석이면 지급하지 않지만 미수행으로 치지 않아요

export const WEEKDAY_LABELS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

export const PAYROLL_DEFAULTS = {
  payDay: 5, // 금요일
  payRule: 'tier', // tier | ratio
  fullPayRate: 80,
  halfPayRate: 50,
};

const clampInt = (v, lo, hi, dflt) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
};

export function payrollSettings(cls) {
  const payDay = clampInt(cls?.payDay ?? PAYROLL_DEFAULTS.payDay, 1, 5, PAYROLL_DEFAULTS.payDay);
  const payRule = cls?.payRule === 'ratio' ? 'ratio' : 'tier';
  const fullPayRate = clampInt(cls?.fullPayRate ?? PAYROLL_DEFAULTS.fullPayRate, 50, 100, PAYROLL_DEFAULTS.fullPayRate);
  const halfPayRate = Math.min(fullPayRate - 1, clampInt(cls?.halfPayRate ?? PAYROLL_DEFAULTS.halfPayRate, 0, 99, PAYROLL_DEFAULTS.halfPayRate));
  return { payCycle: 'weekly', payDay, payDayLabel: WEEKDAY_LABELS[payDay], payRule, fullPayRate, halfPayRate };
}

// 학급 설정 저장 때 부릅니다. 급여는 항상 주급이에요.
export function applyPayrollSettings(cls, body) {
  if (body.payDay !== undefined) cls.payDay = clampInt(body.payDay, 1, 5, PAYROLL_DEFAULTS.payDay);
  if (body.payRule === 'tier' || body.payRule === 'ratio') cls.payRule = body.payRule;
  if (body.fullPayRate !== undefined) cls.fullPayRate = clampInt(body.fullPayRate, 50, 100, PAYROLL_DEFAULTS.fullPayRate);
  if (body.halfPayRate !== undefined) cls.halfPayRate = clampInt(body.halfPayRate, 0, 99, PAYROLL_DEFAULTS.halfPayRate);
  const s = payrollSettings(cls);
  cls.halfPayRate = s.halfPayRate;
  cls.payCycle = 'weekly';
  cls.payDayLabel = s.payDayLabel;
  return s;
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 오늘을 포함해 다음 급여일
export function nextPayday(cls, todayStr) {
  const { payDay, payDayLabel } = payrollSettings(cls);
  const dow = new Date(`${todayStr}T12:00:00`).getDay();
  const diff = (payDay - dow + 7) % 7;
  return { date: addDays(todayStr, diff), label: payDayLabel, isToday: diff === 0, daysLeft: diff };
}

export function rulesText(cls) {
  const s = payrollSettings(cls);
  if (s.payRule === 'ratio') return `수행률만큼 지급 (결석일은 빼고 계산)`;
  return `수행률 ${s.fullPayRate}% 이상 전액 · ${s.halfPayRate}% 이상 절반 · 그 아래는 이번 주 미지급 (결석일은 빼고 계산)`;
}

// 한 학생의 이번 주 급여
export function computePayItem(cls, role, checks) {
  const s = payrollSettings(cls);
  const doneCount = checks.filter((c) => c.status === 'done').length;
  const missedCount = checks.filter((c) => c.status === 'missed').length;
  const absentCount = checks.filter((c) => c.status === 'absent').length;
  const worked = doneCount + missedCount;
  const ratePercent = worked > 0 ? Math.round((doneCount / worked) * 100) : 0;
  let payPercent = 0;
  let status;
  let note;
  if (!role) {
    status = 'norole';
    note = '역할 미배정';
  } else if (!checks.length) {
    status = 'nocheck';
    note = '체크 기록 없음 — 수행 체크를 먼저 해 주세요';
  } else if (worked === 0) {
    status = 'allabsent';
    note = '이번 주 모두 결석 (깎이지 않아요)';
  } else if (s.payRule === 'ratio') {
    payPercent = ratePercent;
    status = payPercent >= 100 ? 'full' : payPercent > 0 ? 'partial' : 'none';
    note = `수행률만큼 ${payPercent}%`;
  } else if (ratePercent >= s.fullPayRate) {
    payPercent = 100;
    status = 'full';
    note = '전액';
  } else if (ratePercent >= s.halfPayRate) {
    payPercent = 50;
    status = 'half';
    note = '절반';
  } else {
    payPercent = 0;
    status = 'none';
    note = '이번 주 미지급 · 다음 주 다시 도전';
  }
  const baseSalary = role ? Number(role.salary) || 0 : 0;
  const gross = Math.round((baseSalary * payPercent) / 100);
  const taxRate = cls.enableTax ? Number(cls.taxRate || 0) : 0;
  const tax = gross > 0 ? Math.round((gross * taxRate) / 100) : 0;
  return {
    roleTitle: role ? role.title : '역할 미배정',
    baseSalary,
    doneCount,
    missedCount,
    absentCount,
    ratePercent,
    payPercent,
    status,
    note,
    gross,
    tax,
    net: Math.max(0, gross - tax),
  };
}

// 아직 정산하지 않은 수행 체크로 이번 주 급여 미리보기
export function computeSettlementPreview(db, cls, periodKey, todayStr) {
  const items = db.students
    .filter((s) => s.classroomId === cls.id && s.status === 'active')
    .sort((a, b) => a.number - b.number)
    .map((s) => {
      const role = db.roles.find((r) => r.id === s.roleId);
      const checks = db.roleChecks.filter((c) => c.classroomId === cls.id && c.studentId === s.id && !c.settledPeriodKey);
      return { studentId: s.id, number: s.number, name: s.name, ...computePayItem(cls, role, checks) };
    });
  const settings = payrollSettings(cls);
  return {
    periodKey,
    alreadySettled: db.settlements.some((st) => st.classroomId === cls.id && st.periodKey === periodKey),
    taxRate: cls.enableTax ? Number(cls.taxRate || 0) : 0,
    settings,
    rules: rulesText(cls),
    payday: todayStr ? nextPayday(cls, todayStr) : null,
    needCheckCount: items.filter((i) => i.status === 'nocheck').length,
    totalGross: items.reduce((a, b) => a + b.gross, 0),
    totalTax: items.reduce((a, b) => a + b.tax, 0),
    totalNet: items.reduce((a, b) => a + b.net, 0),
    items,
  };
}

export function salaryReason(periodKey, item) {
  const taxNote = item.tax > 0 ? ` (세금 ${item.tax} 위드 공제)` : '';
  return `${periodKey} ${item.roleTitle} 주급 (수행률 ${item.ratePercent}% → ${item.payPercent}% 지급)${taxNote}`;
}

// 수행 체크 탭: 최근 60일 체크를 { 날짜: { 학생id: 상태 } } 모양으로
export function recentRoleChecks(db, cls, todayStr) {
  const d = new Date(`${todayStr}T12:00:00`);
  d.setDate(d.getDate() - 60);
  const from = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const map = {};
  db.roleChecks.forEach((c) => {
    if (c.classroomId === cls.id && c.date >= from) (map[c.date] ||= {})[c.studentId] = c.status;
  });
  return { recentRoleChecks: map, roleCheckFrom: from };
}
