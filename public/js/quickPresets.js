// 빠른 상벌금 프리셋: 사회정서학습(SEL) 역량과 이어 둔 칭찬·약속 목록
// 서버(npm start)와 브라우저 단독 방식이 함께 씁니다. 학급마다 선생님이 고칠 수 있어요.
//
// SEL 5대 역량(CASEL)과 우리 반 태그
//   자기인식 → aware · 자기관리 → self · 사회적 인식 → empathy
//   관계 기술 → collab · 책임 있는 의사결정 → responsibility · (성장 마음가짐) → challenge
// 차감(-)은 '약속 다시 지키기'로 이름 붙이고, XP는 절대 깎지 않아요.

import { SEL_TAGS } from './localPresets.js';

const P = (id, selTag, label, amount, xp = 0) => ({ id, selTag, label, amount, xp });

export const DEFAULT_QUICK_PRESETS = [
  // 🔎 자기인식: 내 마음과 강점을 알아차려요
  P('qp_aware_feel', 'aware', '내 감정을 말로 표현했어요', 5, 5),
  P('qp_aware_help', 'aware', '힘들 때 도움을 요청했어요', 5, 5),
  P('qp_aware_mistake', 'aware', '실수를 인정하고 다시 해 봤어요', 10, 5),
  P('qp_aware_strength', 'aware', '나의 강점을 찾아 나눴어요', 5, 3),
  // 🌱 자기관리: 마음과 행동을 스스로 다스려요
  P('qp_self_calm', 'self', '화가 나도 숨 고르고 차분히 말했어요', 10, 8),
  P('qp_self_focus', 'self', '끝까지 집중해서 활동을 마쳤어요', 10, 5),
  P('qp_self_ready', 'self', '수업 준비를 미리 해 두었어요', 5, 3),
  P('qp_self_tidy', 'self', '내 자리·사물함 정리정돈', 5, 3),
  P('qp_self_month', 'self', '한 달 지각·결석 없음 (성실상)', 20, 10),
  // 💗 사회적 인식: 친구의 마음을 헤아려요
  P('qp_emp_ask', 'empathy', '친구의 마음을 먼저 물어봤어요', 10, 5),
  P('qp_emp_include', 'empathy', '혼자 있는 친구와 함께했어요', 10, 8),
  P('qp_emp_listen', 'empathy', '다른 의견도 끝까지 들어 줬어요', 5, 5),
  P('qp_emp_thanks', 'empathy', '고마운 마음을 표현했어요', 5, 3),
  // 🤝 관계 기술: 함께 잘 지내요
  P('qp_col_team', 'collab', '모둠에서 내 역할을 다했어요', 10, 5),
  P('qp_col_help', 'collab', '친구를 도와 함께 해결했어요', 10, 5),
  P('qp_col_talk', 'collab', '다툼을 대화로 풀었어요', 15, 8),
  P('qp_col_cheer', 'collab', '친구를 칭찬하고 응원했어요', 5, 3),
  // 🛡️ 책임 있는 의사결정: 바른 선택을 해요
  P('qp_res_role', 'responsibility', '1인1역을 스스로 챙겼어요', 5, 3),
  P('qp_res_homework', 'responsibility', '숙제·가정통신문을 제때 냈어요', 10, 5),
  P('qp_res_rule', 'responsibility', '규칙을 생각하고 바른 선택을 했어요', 10, 5),
  P('qp_res_share', 'responsibility', '공용 물건을 아껴 썼어요', 5, 3),
  // 🚀 도전: 어제보다 한 걸음 더
  P('qp_chal_hard', 'challenge', '어려운 문제에 끝까지 도전했어요', 10, 8),
  P('qp_chal_first', 'challenge', '처음으로 발표에 도전했어요', 10, 8),
  P('qp_chal_better', 'challenge', '어제보다 나아졌어요', 5, 5),
  // 🔁 약속 다시 지키기 (차감)
  P('qp_pr_late', 'self', '약속 시간에 늦었어요', -5),
  P('qp_pr_class', 'responsibility', '수업 중 약속을 지키지 않았어요', -5),
  P('qp_pr_words', 'empathy', '친구에게 상처 주는 말을 했어요', -10),
  P('qp_pr_things', 'responsibility', '공용 물건을 함부로 썼어요', -5),
];

export const MAX_QUICK_PRESETS = 60;

const tagIds = () => new Set(SEL_TAGS.map((t) => t.id));

export function quickPresetsOf(cls) {
  return Array.isArray(cls?.quickPresets) ? cls.quickPresets : DEFAULT_QUICK_PRESETS.map((p) => ({ ...p }));
}

function sanitizeOne(raw, genId, ids) {
  const label = String(raw?.label || '').trim().slice(0, 40);
  if (!label) throw Object.assign(new Error('프리셋 이름을 적어 주세요.'), { status: 400 });
  let amount = Math.round(Number(raw.amount) || 0);
  amount = Math.max(-100, Math.min(200, amount));
  let xp = Math.max(0, Math.min(100, Math.round(Number(raw.xp) || 0)));
  if (amount < 0) xp = 0; // 차감할 때 XP는 건드리지 않아요
  if (amount === 0 && xp === 0) throw Object.assign(new Error(`'${label}': 위드나 XP 중 하나는 0이 아니어야 해요.`), { status: 400 });
  const selTag = ids.has(raw.selTag) ? raw.selTag : null;
  const id = typeof raw.id === 'string' && /^[\w-]{3,40}$/.test(raw.id) ? raw.id : genId('qp');
  return { id, selTag, label, amount, xp };
}

// body: { presets: [...] } 또는 { reset: true }
export function applyQuickPresets(cls, body, genId) {
  if (body?.reset) {
    cls.quickPresets = DEFAULT_QUICK_PRESETS.map((p) => ({ ...p }));
    return cls.quickPresets;
  }
  if (!Array.isArray(body?.presets)) throw Object.assign(new Error('프리셋 목록이 필요해요.'), { status: 400 });
  if (body.presets.length > MAX_QUICK_PRESETS) {
    throw Object.assign(new Error(`프리셋은 ${MAX_QUICK_PRESETS}개까지 만들 수 있어요.`), { status: 400 });
  }
  const ids = tagIds();
  const seen = new Set();
  const list = body.presets.map((raw) => {
    const p = sanitizeOne(raw, genId, ids);
    if (seen.has(p.id)) p.id = genId('qp');
    seen.add(p.id);
    return p;
  });
  cls.quickPresets = list;
  return list;
}
