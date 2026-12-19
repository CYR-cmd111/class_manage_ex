// 선생님 화면 v1.4: 역할 도감으로 역할 만들기 · 업무 보고 확인 · 학생 칭호 제안 처리 · 빠른 위드 지급
// teacher.js가 그리는 탭 안에 끼워 넣는 조각들입니다.

import { api, esc, formatNum, formatDateTime } from './api.js';
import { showToast, openModal, closeModal } from './components.js';
import { WORK_KINDS, ROLE_CATALOG, ROLE_CATALOG_GROUPS, DEFAULT_ROLE_TASK } from './localPresets.js';

const DEFAULT_SALARY = { low: 50, mid: 80, high: 110 };
const QUICK_AMOUNTS = [5, 10, 20, 50];
const QUICK_REASONS = ['발표를 잘했어요', '친구를 도왔어요', '정리정돈 최고', '숙제 완료', '규칙을 잘 지켰어요', '모둠 활동 우수'];

const quick = { selected: new Set(), amount: 10, reason: QUICK_REASONS[0] };

/* ---------- 1인1역 목록 ---------- */

function membersOf(dash, roleId) {
  return dash.students.filter((s) => s.status === 'active' && s.roleId === roleId);
}

export function renderRoleListCard(dash, preset) {
  return `
    <div class="card">
      <div class="flex-between mb-2">
        <div>
          <h3 style="margin:0;">${esc(preset.terms.role)} 목록</h3>
          <p class="small text-muted" style="margin:2px 0 0;">업무 유형에 따라 학생 '내 업무' 화면이 달라져요.</p>
        </div>
        <button class="btn btn-primary btn-sm" id="add-role-btn">+ 역할 도감에서 추가</button>
      </div>
      <div class="stack">
        ${dash.roles
          .map((r) => {
            const kind = WORK_KINDS[r.kind] || WORK_KINDS.basic;
            const members = membersOf(dash, r.id);
            return `
            <div class="list-row" style="align-items:flex-start;">
              <div style="min-width:0;">
                <div class="font-bold">${esc(r.icon)} ${esc(r.title)}
                  <span class="pill ${r.kind === 'basic' ? '' : 'pill-butter'}" style="font-size:0.72rem;">${kind.icon} ${esc(kind.label)}</span>
                </div>
                <div class="small text-muted">${esc(r.description || '')}</div>
                <div class="small text-soft">할 일 ${r.tasks.length}개 · 급여 <b>${formatNum(r.salary)} 위드</b> · +${r.baseXp} XP ·
                  담당 ${members.length ? members.map((s) => `${s.number}번 ${esc(s.name)}`).join(', ') : '<span style="color:#c6455d;">없음</span>'}</div>
              </div>
              <div class="flex" style="gap:6px;flex-shrink:0;">
                <button class="btn btn-ghost btn-sm" data-edit-role="${esc(r.id)}">수정</button>
                <button class="btn btn-danger btn-sm" data-del-role="${esc(r.id)}" data-role-title="${esc(r.title)}">삭제</button>
              </div>
            </div>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

// 오늘 역할 체크 줄에 붙는 '업무 보고' 표시
export function reportFor(dash, studentId, date) {
  return (dash.roleReports || []).find((r) => r.studentId === studentId && r.date === date) || null;
}

export function renderReportBadge(dash, studentId, date) {
  const rep = reportFor(dash, studentId, date);
  if (!rep) return '';
  return `<span class="pill pill-lavender" style="font-size:0.72rem;" title="${esc(rep.doneTasks.join(' / '))}${rep.note ? ` — ${esc(rep.note)}` : ''}">📝 보고 ${rep.doneTasks.length}/${rep.totalTasks}</span>`;
}

function openRoleEditor(dash, role, reload) {
  const cls = dash.classroom;
  const band = cls.gradeBand || 'mid';
  const salary = DEFAULT_SALARY[band] || 80;
  const v = role || { title: '', icon: '⭐', kind: 'basic', description: '', tasks: [], salary, baseXp: 10, capacity: 2 };
  const used = new Set(dash.roles.map((r) => r.title));
  const m = openModal(
    `
    <h3 style="margin:0 0 4px;">${role ? `✏️ ${esc(role.title)} 고치기` : '+ 새 1인1역 만들기'}</h3>
    <p class="small text-muted" style="margin:0 0 12px;">${role ? '업무 유형을 바꾸면 학생의 내 업무 화면도 바로 바뀌어요.' : '도감에서 고르면 설명과 할 일이 자동으로 채워져요. 필요한 것만 고치면 돼요.'}</p>
    <div class="grid grid-2" style="align-items:start;">
      ${
        role
          ? ''
          : `<div class="stack" style="max-height:440px;overflow-y:auto;gap:10px;">
        ${ROLE_CATALOG_GROUPS.map(
          (g) => `
          <div>
            <div class="small font-bold text-muted mb-1">${g.icon} ${esc(g.label)}</div>
            <div class="flex-wrap" style="gap:6px;">
              ${ROLE_CATALOG.filter((c) => c.group === g.id)
                .map(
                  (c) => `<button type="button" class="btn btn-sm ${used.has(c.title) ? 'btn-ghost' : 'btn-butter'}" data-pick-catalog="${esc(c.key)}" title="${esc(c.description)}">
                    ${esc(c.icon)} ${esc(c.title)}${c.kind !== 'basic' ? ' ✦' : ''}${used.has(c.title) ? ' (있음)' : ''}</button>`
                )
                .join('')}
            </div>
          </div>`
        ).join('')}
        <p class="small text-soft" style="margin:0;">✦ 표시는 전용 업무 화면(가게 계산대·은행 창구·공동기금 장부)이 있는 역할이에요.<br/>도감에 없는 역할은 이름만 적으면 '기본 업무'로 만들어져요.</p>
      </div>`
      }
      <form id="role-editor-form" class="stack" ${role ? 'style="grid-column:span 2;"' : ''}>
        <div class="grid grid-2">
          <div class="field"><label>역할 이름</label><input name="title" class="input" value="${esc(v.title)}" placeholder="예: 에너지 지킴이" required maxlength="20" /></div>
          <div class="field"><label>아이콘 이모지</label><input name="icon" class="input" value="${esc(v.icon)}" maxlength="4" /></div>
        </div>
        <div class="field">
          <label>업무 유형 (학생 화면)</label>
          <select name="kind" class="select">
            ${Object.values(WORK_KINDS).map((k) => `<option value="${k.id}" ${v.kind === k.id ? 'selected' : ''}>${k.icon} ${esc(k.label)}</option>`).join('')}
          </select>
          <div class="small text-soft" id="role-kind-desc">${esc((WORK_KINDS[v.kind] || WORK_KINDS.basic).desc)}</div>
        </div>
        <div class="field"><label>하는 일 (한 줄 설명)</label><input name="description" class="input" value="${esc(v.description)}" maxlength="120" /></div>
        <div class="field">
          <label>할 일 체크리스트 (한 줄에 하나, 최대 8개)</label>
          <textarea name="tasks" class="textarea" rows="4" placeholder="${esc(DEFAULT_ROLE_TASK)}">${esc((v.tasks || []).join('\n'))}</textarea>
          <div class="small text-soft">비워 두면 "${esc(DEFAULT_ROLE_TASK)}" 하나로 보여요.</div>
        </div>
        <div class="grid grid-3">
          <div class="field"><label>급여 (위드)</label><input name="salary" type="number" min="0" class="input" value="${v.salary}" /></div>
          <div class="field"><label>수행 XP</label><input name="baseXp" type="number" min="0" class="input" value="${v.baseXp}" /></div>
          <div class="field"><label>인원</label><input name="capacity" type="number" min="1" class="input" value="${v.capacity || 2}" /></div>
        </div>
        <div class="flex-between">
          <button type="button" class="btn btn-ghost" id="role-editor-cancel">취소</button>
          <button type="submit" class="btn btn-primary">${role ? '저장하기' : '추가하기'}</button>
        </div>
      </form>
    </div>
  `,
    { wide: true }
  );
  const f = m.querySelector('#role-editor-form');
  const kindDesc = m.querySelector('#role-kind-desc');
  f.kind.addEventListener('change', () => (kindDesc.textContent = (WORK_KINDS[f.kind.value] || WORK_KINDS.basic).desc));
  m.querySelector('#role-editor-cancel').addEventListener('click', closeModal);
  m.querySelectorAll('[data-pick-catalog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = ROLE_CATALOG.find((x) => x.key === btn.getAttribute('data-pick-catalog'));
      if (!c) return;
      f.title.value = c.title;
      f.icon.value = c.icon;
      f.kind.value = c.kind;
      f.description.value = c.description;
      f.tasks.value = c.tasks.join('\n');
      if (c.kind === 'merchant' || c.kind === 'treasurer') f.capacity.value = 1;
      kindDesc.textContent = WORK_KINDS[c.kind].desc;
      m.querySelectorAll('[data-pick-catalog]').forEach((b) => (b.style.outline = b === btn ? '3px solid var(--mint)' : ''));
    });
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      title: f.title.value.trim(),
      icon: f.icon.value.trim() || '⭐',
      kind: f.kind.value,
      description: f.description.value.trim(),
      tasks: f.tasks.value.split('\n').map((t) => t.trim()).filter(Boolean),
      salary: Number(f.salary.value || 0),
      baseXp: Number(f.baseXp.value || 0),
      capacity: Number(f.capacity.value || 1),
    };
    try {
      if (role) await api(`/api/teacher/roles/${role.id}`, { method: 'PATCH', body });
      else await api(`/api/teacher/classrooms/${cls.id}/roles`, { method: 'POST', body });
      closeModal();
      showToast(role ? '역할을 고쳤어요!' : `${body.title} 역할이 생겼어요! 학생 관리 탭에서 담당 학생을 정해 주세요.`, 'mint', 3200);
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}

/* ---------- 학생 칭호 제안 ---------- */

export function renderTitleProposalsCard(dash) {
  const list = dash.titleProposals || [];
  const pending = list.filter((p) => p.status === 'pending');
  const done = list.filter((p) => p.status !== 'pending').slice(0, 6);
  const allow = dash.roleWork?.allowTitleProposals !== false;
  if (!pending.length && !done.length && allow) {
    return `<div class="card card-soft mb-3"><p class="small text-muted" style="margin:0;">💡 학생들이 칭호샵에서 <b>새 칭호를 제안</b>할 수 있어요. 제안이 오면 여기에 보여요.</p></div>`;
  }
  return `
    <div class="card card-economy mb-3">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">💡 학생 칭호 제안 (${pending.length})</h3>
        ${allow ? '' : '<span class="pill pill-rose">제안 받기 꺼짐 (학급 설정)</span>'}
      </div>
      ${
        pending.length
          ? `<div class="stack">
          ${pending
            .map(
              (p) => `
            <div class="list-row" style="flex-wrap:wrap;gap:8px;">
              <div style="min-width:0;flex:1;">
                <div class="font-bold"><span class="pill pill-peach" style="font-size:0.95rem;">${esc(p.icon)} ${esc(p.label)}</span>
                  <span class="small text-muted">${p.student.number}번 ${esc(p.student.name)} · ${formatDateTime(p.createdAt)}</span></div>
                ${p.reason ? `<div class="small text-muted mt-1">"${esc(p.reason)}"</div>` : ''}
              </div>
              <div class="flex" style="gap:6px;flex-wrap:wrap;">
                <label class="small">가격 <input type="number" min="0" class="input" style="width:84px;min-height:34px;padding:2px 8px;" value="100" data-tp-price="${esc(p.id)}" /> 위드</label>
                <label class="small flex" style="gap:4px;cursor:pointer;"><input type="checkbox" checked data-tp-gift="${esc(p.id)}" /> 제안한 학생에게 선물</label>
                <button class="btn btn-mint btn-sm" data-tp-act="approve" data-tp="${esc(p.id)}">칭호샵에 올리기</button>
                <button class="btn btn-danger btn-sm" data-tp-act="reject" data-tp="${esc(p.id)}">반려</button>
              </div>
            </div>`
            )
            .join('')}
        </div>`
          : '<p class="small text-muted" style="margin:0;">기다리는 제안이 없어요.</p>'
      }
      ${
        done.length
          ? `<div class="small text-muted mt-2">최근 처리: ${done
              .map((p) => `${esc(p.icon)} ${esc(p.label)} (${p.status === 'approved' ? `칭호샵 ${formatNum(p.price)}위드${p.gifted ? '·선물' : ''}` : '반려'})`)
              .join(' · ')}</div>`
          : ''
      }
    </div>
  `;
}

/* ---------- 빠른 위드 지급 (1인1역과 상관없이) ---------- */

export function renderQuickGiveCard(dash) {
  const active = dash.students.filter((s) => s.status === 'active');
  for (const id of [...quick.selected]) if (!active.some((s) => s.id === id)) quick.selected.delete(id);
  return `
    <div class="card card-economy mb-3" id="quick-give-card">
      <div class="flex-between mb-2">
        <div>
          <h3 style="margin:0;">⚡ 빠른 위드 지급</h3>
          <p class="small text-muted" style="margin:2px 0 0;">1인1역과 상관없이 칭찬할 때 바로 줘요. 잘못 줬으면 경제 › 통장로그에서 취소할 수 있어요.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="qg-all">${quick.selected.size === active.length && active.length ? '전체 해제' : '반 전체'}</button>
      </div>
      <div class="flex-wrap mb-2" style="gap:6px;">
        ${active
          .map((s) => `<button type="button" class="btn btn-sm ${quick.selected.has(s.id) ? 'btn-butter' : 'btn-ghost'}" data-qg-stu="${esc(s.id)}">${s.number}. ${esc(s.name)}</button>`)
          .join('')}
      </div>
      <div class="flex-wrap mb-2" style="gap:6px;align-items:center;">
        <span class="small font-bold">얼마나?</span>
        ${QUICK_AMOUNTS.map((a) => `<button type="button" class="btn btn-sm ${quick.amount === a ? 'btn-mint' : 'btn-ghost'}" data-qg-amt="${a}">+${a}</button>`).join('')}
        <input type="number" class="input" id="qg-amount" style="width:90px;min-height:36px;padding:2px 8px;" value="${quick.amount}" title="빼야 할 때는 -10처럼 입력" />
        <span class="small text-muted">위드</span>
      </div>
      <div class="flex-wrap mb-2" style="gap:6px;">
        ${QUICK_REASONS.map((r) => `<button type="button" class="prompt-chip" data-qg-reason="${esc(r)}" style="${quick.reason === r ? 'outline:2px solid var(--mint);' : ''}">${esc(r)}</button>`).join('')}
      </div>
      <div class="flex" style="gap:8px;">
        <input class="input" id="qg-reason" value="${esc(quick.reason)}" placeholder="사유" maxlength="60" />
        <button type="button" class="btn btn-primary" id="qg-send" style="white-space:nowrap;">${quick.selected.size}명에게 주기</button>
      </div>
    </div>
  `;
}

/* ---------- 학급 설정에 들어가는 항목 ---------- */

export function renderRoleWorkSettings(dash) {
  const s = dash.roleWork || {};
  return `
    <div class="divider"></div>
    <h4 style="margin:0;">🧹 1인1역 업무 화면 · 칭호 제안</h4>
    <div class="grid grid-2">
      <label class="flex small font-bold" style="cursor:pointer;">
        <input type="checkbox" name="merchantCanApprove" ${s.merchantCanApprove !== false ? 'checked' : ''} style="width:18px;height:18px;" /> 학생 상인이 매점·쿠폰 주문 승인
      </label>
      <label class="flex small font-bold" style="cursor:pointer;">
        <input type="checkbox" name="allowTitleProposals" ${s.allowTitleProposals !== false ? 'checked' : ''} style="width:18px;height:18px;" /> 학생 칭호 제안 받기
      </label>
    </div>
    <p class="small text-soft" style="margin:0;">상인 승인을 끄면 상인은 <b>물건 건네주기</b>만 하고 승인은 선생님이 해요. 칭호샵·꾸미기 가게 주문은 언제나 선생님이 승인해요.</p>
  `;
}

export function readRoleWorkSettings(form) {
  return {
    merchantCanApprove: form.merchantCanApprove?.checked ?? true,
    allowTitleProposals: form.allowTitleProposals?.checked ?? true,
  };
}

/* ---------- 이벤트 연결 ---------- */

export function bindTeacherRoleWork(container, dash, reload) {
  const cls = dash.classroom;

  // 역할 만들기·고치기·삭제
  container.querySelector('#add-role-btn')?.addEventListener('click', () => openRoleEditor(dash, null, reload));
  container.querySelectorAll('[data-edit-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = dash.roles.find((r) => r.id === btn.getAttribute('data-edit-role'));
      if (role) openRoleEditor(dash, role, reload);
    });
  });
  container.querySelectorAll('[data-del-role]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const n = membersOf(dash, btn.getAttribute('data-del-role')).length;
      if (!window.confirm(`'${btn.getAttribute('data-role-title')}' 역할을 삭제할까요?${n ? `\n맡고 있던 학생 ${n}명은 '미배정'이 돼요.` : ''}`)) return;
      await api(`/api/teacher/roles/${btn.getAttribute('data-del-role')}`, { method: 'DELETE' });
      showToast('역할을 삭제했어요.');
      reload();
    });
  });

  // 칭호 제안
  container.querySelectorAll('[data-tp-act]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-tp');
      const action = btn.getAttribute('data-tp-act');
      let teacherNote = '';
      if (action === 'reject') {
        const note = window.prompt('반려 이유를 학생에게 짧게 남길까요? (비워도 돼요)', '');
        if (note === null) return;
        teacherNote = note;
      }
      try {
        await api(`/api/teacher/title-proposals/${id}/process`, {
          method: 'POST',
          body: {
            action,
            teacherNote,
            price: Number(container.querySelector(`[data-tp-price="${id}"]`)?.value || 0),
            giftToProposer: Boolean(container.querySelector(`[data-tp-gift="${id}"]`)?.checked),
          },
        });
        showToast(action === 'approve' ? '칭호샵에 새 칭호가 올라갔어요!' : '제안을 반려했어요.', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });

  // 빠른 위드 지급
  const card = container.querySelector('#quick-give-card');
  if (!card) return;
  const sendBtn = card.querySelector('#qg-send');
  const syncCount = () => (sendBtn.textContent = `${quick.selected.size}명에게 주기`);
  card.querySelectorAll('[data-qg-stu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-qg-stu');
      if (quick.selected.has(id)) quick.selected.delete(id);
      else quick.selected.add(id);
      btn.classList.toggle('btn-butter');
      btn.classList.toggle('btn-ghost');
      syncCount();
    });
  });
  card.querySelector('#qg-all').addEventListener('click', () => {
    const active = dash.students.filter((s) => s.status === 'active');
    if (quick.selected.size === active.length) quick.selected.clear();
    else active.forEach((s) => quick.selected.add(s.id));
    reload();
  });
  const amountInput = card.querySelector('#qg-amount');
  card.querySelectorAll('[data-qg-amt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      quick.amount = Number(btn.getAttribute('data-qg-amt'));
      amountInput.value = quick.amount;
      card.querySelectorAll('[data-qg-amt]').forEach((b) => {
        b.classList.toggle('btn-mint', b === btn);
        b.classList.toggle('btn-ghost', b !== btn);
      });
    });
  });
  const reasonInput = card.querySelector('#qg-reason');
  card.querySelectorAll('[data-qg-reason]').forEach((btn) => {
    btn.addEventListener('click', () => {
      quick.reason = btn.getAttribute('data-qg-reason');
      reasonInput.value = quick.reason;
      card.querySelectorAll('[data-qg-reason]').forEach((b) => (b.style.outline = b === btn ? '2px solid var(--mint)' : ''));
    });
  });
  sendBtn.addEventListener('click', async () => {
    const amount = Math.round(Number(amountInput.value || 0));
    const reason = reasonInput.value.trim() || '선생님 칭찬';
    if (!quick.selected.size) return showToast('위드를 줄 학생을 골라 주세요.', 'peach');
    if (!amount) return showToast('위드 금액을 입력해 주세요.', 'peach');
    try {
      const res = await api(`/api/teacher/classrooms/${cls.id}/manual-reward`, {
        method: 'POST',
        body: { studentIds: [...quick.selected], moneyAmount: amount, xpAmount: 0, reason },
      });
      showToast(`${res.count}명에게 ${amount > 0 ? '+' : ''}${formatNum(amount)} 위드! (${reason})`, 'mint', 3000);
      quick.selected.clear();
      quick.amount = amount;
      quick.reason = reason;
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}
