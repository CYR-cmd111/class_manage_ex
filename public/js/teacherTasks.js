// 선생님 화면: '📚 과제' 탭(주기적/일시적) · '📜 감사 로그' (경제 탭 안) · 위드 지급 담당 설정
// teacher.js가 그리는 화면 안에 끼워 넣는 조각들입니다.

import { api, esc, formatNum, formatDateTime } from './api.js';
import { showToast, openModal, closeModal, txTypeLabel } from './components.js';

import { renderDailyMath, bindDailyMath, bindRecurring, dayText } from './teacherMath.js';

const kState = { kind: 'recurring', openTaskId: null, picked: new Set(), auditWho: 'all', auditKind: 'all' };

const SUB_STATUS = {
  none: '<span class="pill">안 냄</span>',
  submitted: '<span class="pill pill-butter">제출함 · 확인 전</span>',
  returned: '<span class="pill pill-rose">돌려보냄</span>',
  approved: '<span class="pill pill-mint">완료 ✅</span>',
  closed: '<span class="pill">마감</span>',
};

export function pendingTaskCount(dash) {
  return (dash.assignments || []).filter((a) => a.status === 'open' || a.templateId).reduce((n, a) => n + a.counts.submitted, 0);
}

/* ---------- 📚 과제 탭 ---------- */

export function renderTasksTab(dash) {
  const rw = dash.roleWork || {};
  const all = dash.assignments || [];
  const waiting = (list) => list.reduce((n, a) => n + (a.status === 'open' || a.templateId ? a.counts.submitted : 0), 0);
  const kinds = [
    ['recurring', '🔁 주기적 과제', waiting(all.filter((a) => a.templateId))],
    ['once', '📌 일시적 과제', waiting(all.filter((a) => !a.templateId))],
  ];
  return `
    <div class="mb-3">
      <h2 style="margin:0;">📚 과제</h2>
      <p class="small text-muted" style="margin:4px 0 0;">제출을 확인해 <b>완료</b>를 누르면 보상 위드·XP가 바로 들어가요.
      ${rw.paymasterCanReviewTasks !== false ? "'위드 지급 담당' 역할 학생도 확인할 수 있고, 한 일은 모두 📜 감사 로그에 남아요." : ''}</p>
    </div>
    <div class="flex-wrap mb-3" role="group" aria-label="과제 종류">
      ${kinds.map(([id, label, n]) => `<button type="button" class="btn ${kState.kind === id ? 'btn-butter' : 'btn-ghost'} btn-sm" aria-pressed="${kState.kind === id}" data-task-kind="${id}">${label}${n ? ` <span class="tab-dot">${n}</span>` : ''}</button>`).join('')}
    </div>
    ${kState.kind === 'recurring' ? renderRecurringSection(dash) : renderOnceSection(all.filter((a) => !a.templateId))}
  `;
}

function renderOnceSection(list) {
  return `
    <div class="flex-between mb-2">
      <p class="small text-muted" style="margin:0;">한 번만 내는 과제예요. 마감일을 정할 수 있어요.</p>
      <button class="btn btn-primary btn-sm" id="add-task-btn">+ 과제 내기</button>
    </div>
    ${list.length ? `<div class="stack">${list.map((a) => renderTaskCard(a)).join('')}</div>` : '<div class="card text-center"><p class="text-muted">아직 낸 과제가 없어요. <b>+ 과제 내기</b>를 눌러 보세요.</p></div>'}`;
}

function renderRecurringSection(dash) {
  const tasks = dash.recurringTasks || [];
  const all = (dash.assignments || []).filter((a) => a.templateId);
  // 지운 주기적 과제라도 확인할 제출이 남아 있으면 보여요
  const orphans = all.filter((a) => a.counts.submitted && !tasks.some((t) => t.id === a.templateId));
  return `
    ${renderDailyMath(dash)}
    <div class="flex-between mb-2">
      <div><h3 style="margin:0;">🔁 요일마다 나오는 과제</h3><p class="small text-muted" style="margin:4px 0 0;">요일을 정해 두면 그날 과제가 저절로 나오고, 다음 날 저절로 마감돼요.</p></div>
      <button class="btn btn-primary btn-sm" id="add-rec-btn">+ 주기적 과제 만들기</button>
    </div>
    ${
      tasks.length || orphans.length
        ? `<div class="stack">${tasks
            .map((t) => {
              const mine = all.filter((a) => a.templateId === t.id);
              const show = mine.filter((a) => a.status === 'open' || a.counts.submitted);
              return `<div class="card">
                <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
                  <div>
                    <div class="font-bold" style="font-size:1.1rem;">${esc(t.title)} <span class="pill ${t.active ? 'pill-lavender' : ''}">${t.active ? dayText(t.days) : '쉬는 중'}</span></div>
                    <div class="small text-muted">할 때마다 <b>${formatNum(t.rewardWid)} 위드</b>${t.rewardXp ? ` + ${t.rewardXp} XP` : ''}${t.description ? ` · ${esc(t.description)}` : ''}</div>
                  </div>
                  <div class="flex-wrap" style="gap:6px;">
                    <button class="btn btn-ghost btn-sm" data-rec-edit="${esc(t.id)}">수정</button>
                    <button class="btn btn-ghost btn-sm" data-rec-active="${esc(t.id)}" data-next="${t.active ? 'off' : 'on'}">${t.active ? '잠시 쉬기' : '다시 시작'}</button>
                    <button class="btn btn-danger btn-sm" data-rec-del="${esc(t.id)}">삭제</button>
                  </div>
                </div>
                ${show.length ? `<div class="stack mt-2">${show.map((a) => renderTaskCard(a)).join('')}</div>` : t.active ? '<p class="small text-soft" style="margin:8px 0 0;">오늘은 나온 과제가 없어요.</p>' : ''}
              </div>`;
            })
            .join('')}${orphans.map((a) => renderTaskCard(a)).join('')}</div>`
        : '<div class="card text-center"><p class="text-muted">예: 평일마다 아침 독서, 매주 금요일 일기장 내기</p></div>'
    }`;
}

function renderTaskCard(a) {
  const open = kState.openTaskId === a.id;
  const waiting = a.rows.filter((r) => r.status === 'submitted');
  return `
    <div class="${a.templateId ? 'card-soft' : `card ${a.status === 'closed' ? 'card-soft' : ''}`}">
      <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
        <div>
          <div class="font-bold" style="font-size:1.1rem;">${a.templateId ? `${esc(a.dueDate)} 과제` : esc(a.title)} ${a.status === 'closed' ? '<span class="pill">마감</span>' : '<span class="pill pill-mint">진행 중</span>'}</div>
          <div class="small text-muted">${a.dueDate && !a.templateId ? `마감일 ${esc(a.dueDate)} · ` : ''}${a.needsSubmit === false ? '제출 없이 완료 체크' : '학생 제출 → 확인'} · 보상 <b>${formatNum(a.rewardWid)} 위드</b>${a.rewardXp ? ` + ${a.rewardXp} XP` : ''}</div>
          ${a.description && !a.templateId ? `<div class="small" style="margin-top:4px;">${esc(a.description)}</div>` : ''}
        </div>
        <div class="flex-wrap" style="gap:6px;">
          <span class="pill pill-butter">확인 전 ${a.counts.submitted}</span>
          <span class="pill pill-mint">완료 ${a.counts.approved}/${a.counts.total}</span>
          <button class="btn btn-ghost btn-sm" data-task-toggle="${esc(a.id)}">${open ? '접기' : '학생별 보기'}</button>
          ${a.templateId ? '' : `<button class="btn btn-ghost btn-sm" data-task-edit="${esc(a.id)}">수정</button>
          <button class="btn btn-ghost btn-sm" data-task-status="${esc(a.id)}" data-next="${a.status === 'open' ? 'closed' : 'open'}">${a.status === 'open' ? '마감' : '다시 열기'}</button>
          <button class="btn btn-danger btn-sm" data-task-del="${esc(a.id)}">삭제</button>`}
        </div>
      </div>
      ${
        waiting.length
          ? `<div class="divider"></div>
            <div class="small font-bold text-muted mb-2">🔔 확인을 기다리는 제출 (${waiting.length})</div>
            <div class="stack">${waiting
              .map(
                (r) => `<div class="list-row">
                  <div><div class="font-bold">${r.number}번 ${esc(r.name)}</div><div class="small text-muted">${r.note ? `“${esc(r.note)}” · ` : ''}${formatDateTime(r.submittedAt)}</div></div>
                  <div class="flex" style="gap:6px;">
                    <button class="btn btn-mint btn-sm" data-task-review="${esc(a.id)}" data-sub="${esc(r.submissionId)}" data-act="approve">완료 (+${formatNum(a.rewardWid)})</button>
                    <button class="btn btn-ghost btn-sm" data-task-review="${esc(a.id)}" data-sub="${esc(r.submissionId)}" data-act="return">돌려보내기</button>
                  </div>
                </div>`
              )
              .join('')}</div>`
          : ''
      }
      ${open ? renderTaskRows(a) : ''}
    </div>`;
}

function renderTaskRows(a) {
  return `
    <div class="divider"></div>
    <div class="flex-between mb-2">
      <span class="small text-muted">교실에서 직접 확인했다면 학생을 골라 한꺼번에 완료 처리할 수 있어요.</span>
      <div class="flex" style="gap:6px;">
        <button class="btn btn-ghost btn-sm" data-task-pick-all="${esc(a.id)}">아직 안 된 학생 모두 고르기</button>
        <button class="btn btn-primary btn-sm" data-task-bulk="${esc(a.id)}">고른 학생 완료 처리</button>
      </div>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th></th><th>학생</th><th>상태</th><th>제출 내용</th><th>확인한 사람</th></tr></thead>
        <tbody>${a.rows
          .map(
            (r) => `<tr>
              <td>${r.status === 'approved' ? '' : `<input type="checkbox" data-task-pick="${esc(r.studentId)}" ${kState.picked.has(r.studentId) ? 'checked' : ''} style="width:18px;height:18px;" aria-label="${esc(r.name)} 고르기" />`}</td>
              <td class="font-bold">${r.number}번 ${esc(r.name)}</td>
              <td>${SUB_STATUS[r.status] || ''}</td>
              <td class="small">${r.note ? esc(r.note) : '<span class="text-soft">-</span>'}${r.comment ? `<div class="text-soft">💬 ${esc(r.comment)}</div>` : ''}</td>
              <td class="small">${r.reviewedBy ? (r.reviewedBy.type === 'student' ? `🎒 ${esc(r.reviewedBy.name)} (지급 담당)` : '👩‍🏫 선생님') : '-'}</td>
            </tr>`
          )
          .join('')}</tbody>
      </table>
    </div>`;
}

function openTaskEditor(dash, task, reload) {
  const v = task || { title: '', description: '', dueDate: '', rewardWid: 20, rewardXp: 5, needsSubmit: true };
  const m = openModal(`
    <h3 style="margin:0 0 12px;">${task ? '과제 수정' : '+ 과제 내기'}</h3>
    <form id="task-form" class="stack">
      <div class="field"><label>과제 이름</label><input name="title" class="input" maxlength="40" required value="${esc(v.title)}" placeholder="예: 수학 익힘책 12~13쪽" /></div>
      <div class="field"><label>설명 (선택)</label><textarea name="description" class="input" rows="3" maxlength="300" placeholder="무엇을 어떻게 하면 되는지 적어 주세요">${esc(v.description)}</textarea></div>
      <div class="grid grid-3">
        <div class="field"><label>마감일 (선택)</label><input name="dueDate" type="date" class="input" value="${esc(v.dueDate || '')}" /></div>
        <div class="field"><label>보상 위드</label><input name="rewardWid" type="number" min="0" max="1000" class="input" value="${v.rewardWid}" /></div>
        <div class="field"><label>보상 XP</label><input name="rewardXp" type="number" min="0" max="200" class="input" value="${v.rewardXp}" /></div>
      </div>
      <label class="flex small font-bold" style="cursor:pointer;">
        <input type="checkbox" name="needsSubmit" ${v.needsSubmit !== false ? 'checked' : ''} style="width:18px;height:18px;" /> 학생이 화면에서 '제출'을 눌러야 해요 (끄면 선생님·담당자가 완료 체크만)
      </label>
      <div class="flex-between">
        <button type="button" class="btn btn-ghost" data-close>취소</button>
        <button type="submit" class="btn btn-primary">${task ? '저장' : '과제 내기'}</button>
      </div>
    </form>
  `);
  m.querySelector('[data-close]').addEventListener('click', closeModal);
  m.querySelector('#task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = {
      title: f.title.value.trim(),
      description: f.description.value.trim(),
      dueDate: f.dueDate.value,
      rewardWid: Number(f.rewardWid.value || 0),
      rewardXp: Number(f.rewardXp.value || 0),
      needsSubmit: f.needsSubmit.checked,
    };
    try {
      if (task) await api(`/api/teacher/assignments/${task.id}`, { method: 'PATCH', body });
      else await api(`/api/teacher/classrooms/${dash.classroom.id}/assignments`, { method: 'POST', body });
      closeModal();
      showToast(task ? '과제를 고쳤어요.' : '과제를 냈어요! 학생 화면에 바로 보여요. 📚', 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}

export function bindTasksTab(container, dash, reload) {
  const find = (id) => (dash.assignments || []).find((a) => a.id === id);
  bindDailyMath(container, dash, reload);
  bindRecurring(container, dash, reload);
  container.querySelectorAll('[data-task-kind]').forEach((b) =>
    b.addEventListener('click', () => {
      kState.kind = b.getAttribute('data-task-kind');
      reload();
    })
  );
  container.querySelector('#add-task-btn')?.addEventListener('click', () => openTaskEditor(dash, null, reload));
  container.querySelectorAll('[data-task-edit]').forEach((b) => b.addEventListener('click', () => openTaskEditor(dash, find(b.getAttribute('data-task-edit')), reload)));
  container.querySelectorAll('[data-task-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-task-toggle');
      kState.openTaskId = kState.openTaskId === id ? null : id;
      kState.picked = new Set();
      reload();
    })
  );
  container.querySelectorAll('[data-task-status]').forEach((b) =>
    b.addEventListener('click', async () => {
      try {
        await api(`/api/teacher/assignments/${b.getAttribute('data-task-status')}`, { method: 'PATCH', body: { status: b.getAttribute('data-next') } });
        showToast(b.getAttribute('data-next') === 'closed' ? '과제를 마감했어요.' : '과제를 다시 열었어요.', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    })
  );
  container.querySelectorAll('[data-task-del]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (!confirm('이 과제를 지울까요? 이미 받은 보상 위드는 그대로 남아요.')) return;
      await api(`/api/teacher/assignments/${b.getAttribute('data-task-del')}`, { method: 'DELETE' });
      showToast('과제를 지웠어요.');
      reload();
    })
  );
  container.querySelectorAll('[data-task-review]').forEach((b) =>
    b.addEventListener('click', async () => {
      const act = b.getAttribute('data-act');
      let comment = '';
      if (act === 'return') {
        comment = prompt('돌려보내며 남길 한마디 (선택)', '조금만 더 해 볼까요?');
        if (comment === null) return;
      }
      b.disabled = true;
      try {
        await api(`/api/teacher/assignments/${b.getAttribute('data-task-review')}/review`, { method: 'POST', body: { submissionId: b.getAttribute('data-sub'), action: act, comment } });
        showToast(act === 'approve' ? '완료 확인! 보상이 들어갔어요. 🎉' : '과제를 돌려보냈어요.', 'mint');
        reload();
      } catch (err) {
        b.disabled = false;
        showToast(err.message, 'peach');
      }
    })
  );
  container.querySelectorAll('[data-task-pick]').forEach((cb) =>
    cb.addEventListener('change', () => {
      const id = cb.getAttribute('data-task-pick');
      if (cb.checked) kState.picked.add(id);
      else kState.picked.delete(id);
    })
  );
  container.querySelectorAll('[data-task-pick-all]').forEach((b) =>
    b.addEventListener('click', () => {
      const a = find(b.getAttribute('data-task-pick-all'));
      kState.picked = new Set(a.rows.filter((r) => r.status !== 'approved').map((r) => r.studentId));
      reload();
    })
  );
  container.querySelectorAll('[data-task-bulk]').forEach((b) =>
    b.addEventListener('click', async () => {
      const a = find(b.getAttribute('data-task-bulk'));
      if (!kState.picked.size) return showToast('완료 처리할 학생을 골라 주세요.', 'peach');
      if (!confirm(`${kState.picked.size}명을 완료 처리하고 각각 ${a.rewardWid} 위드를 줄까요?`)) return;
      try {
        const res = await api(`/api/teacher/assignments/${a.id}/review`, { method: 'POST', body: { studentIds: [...kState.picked], action: 'approve' } });
        kState.picked = new Set();
        showToast(`${res.done}명 완료 처리했어요!${res.skipped ? ` (${res.skipped}명은 이미 완료)` : ''}`, 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    })
  );
}

/* ---------- 📜 감사 로그 (경제 탭 안) ---------- */

export function renderAuditPanelShell() {
  const whoBtns = [
    ['all', '전체'],
    ['role', '🎒 1인1역 학생 담당자'],
    ['teacher', '👩‍🏫 선생님'],
  ];
  const kindBtns = [
    ['all', '모두'],
    ['money', '💸 위드 이동'],
    ['action', '🛠️ 변경 기록'],
  ];
  return `
    <div class="card">
      <div class="flex-between mb-2" style="flex-wrap:wrap;gap:8px;">
        <h3 style="margin:0;">📜 감사 로그 — 누가 언제 무엇을 했나요?</h3>
        <button class="btn btn-ghost btn-sm" id="audit-refresh">새로고침</button>
      </div>
      <p class="small text-muted" style="margin:0 0 10px;">위드를 주거나 뺀 기록, 설정·역할·가게·과제를 바꾼 기록이 모두 남아요. 1인1역 학생 담당자(지급 담당·상인)가 친구에게 한 일은 <b>🎒</b> 표시로 따로 볼 수 있고, 잘못된 위드 이동은 <b>취소</b>할 수 있어요. 감정일기 내용과 비밀번호 숫자는 남기지 않아요.</p>
      <div class="flex-wrap mb-2" style="gap:6px;">
        ${whoBtns.map(([id, l]) => `<button class="btn btn-sm ${kState.auditWho === id ? 'btn-butter' : 'btn-ghost'}" data-audit-who="${id}">${l}</button>`).join('')}
        <span style="width:10px;"></span>
        ${kindBtns.map(([id, l]) => `<button class="btn btn-sm ${kState.auditKind === id ? 'btn-lavender' : 'btn-ghost'}" data-audit-kind="${id}">${l}</button>`).join('')}
      </div>
      <div id="audit-panel"><p class="small text-muted">기록을 불러오는 중…</p></div>
    </div>`;
}

function actorLabel(a) {
  if (!a) return '-';
  if (a.type === 'teacher') return '👩‍🏫 선생님';
  if (a.type === 'student') return `🎒 ${a.number ? `${a.number}번 ` : ''}${esc(a.name)}${a.roleTitle ? ` <span class="text-soft">(${esc(a.roleTitle)})</span>` : ''}`;
  return '⚙️ 자동';
}

function renderAuditRows(data) {
  const s = data.roleSummaryToday;
  const head = `<div class="flex-wrap mb-2" style="gap:6px;">
      <span class="pill pill-lavender">오늘 학생 담당자: ${s.count}건 · 준 위드 ${formatNum(s.given)} · 받은(차감) 위드 ${formatNum(s.taken)}</span>
      <span class="pill">찾은 기록 ${formatNum(data.total)}건${data.total > data.rows.length ? ` (최근 ${data.rows.length}건 표시)` : ''}</span>
    </div>`;
  if (!data.rows.length) return head + '<p class="small text-muted">해당하는 기록이 없어요.</p>';
  return (
    head +
    `<div class="table-wrap" style="max-height:560px;overflow-y:auto;">
      <table class="data-table">
        <thead><tr><th>언제</th><th>누가</th><th>무엇을</th><th>대상</th><th>위드</th><th></th></tr></thead>
        <tbody>${data.rows
          .map(
            (r) => `<tr style="${r.byRoleStudent ? 'background:rgba(179,165,232,0.12);' : ''}${r.reversed ? 'opacity:0.55;' : ''}">
              <td class="small" style="white-space:nowrap;">${formatDateTime(r.at)}</td>
              <td class="small">${actorLabel(r.actor)}${r.actor?.self ? ' <span class="text-soft">(본인)</span>' : ''}</td>
              <td class="small">${r.kind === 'money' ? `<span class="pill" style="font-size:0.7rem;">${esc(txTypeLabel(r.type).label)}</span> ` : ''}${esc(r.summary)}${r.reversed ? ' <span class="pill">취소됨</span>' : ''}</td>
              <td class="small">${r.target ? `${r.target.number}번 ${esc(r.target.name)}` : ''}</td>
              <td class="font-bold" style="white-space:nowrap;color:${r.amount > 0 ? 'var(--mint-dark)' : r.amount < 0 ? 'var(--peach-dark, #d65a50)' : 'inherit'};">${r.amount === null ? '' : `${r.amount > 0 ? '+' : ''}${formatNum(r.amount)}`}</td>
              <td>${r.kind === 'money' && !r.reversed && r.type !== 'reversal' ? `<button class="btn btn-ghost btn-sm" data-audit-reverse="${esc(r.id)}">취소</button>` : ''}</td>
            </tr>`
          )
          .join('')}</tbody>
      </table>
    </div>`
  );
}

export function bindAuditPanel(container, dash, reload) {
  const panel = container.querySelector('#audit-panel');
  if (!panel) return;
  const load = async () => {
    try {
      const data = await api(`/api/teacher/classrooms/${dash.classroom.id}/audit?who=${kState.auditWho}&kind=${kState.auditKind}`);
      panel.innerHTML = renderAuditRows(data);
      panel.querySelectorAll('[data-audit-reverse]').forEach((b) =>
        b.addEventListener('click', async () => {
          if (!confirm('이 위드 이동을 취소할까요? 반대로 같은 금액이 움직이고, 취소 기록도 남아요.')) return;
          try {
            await api(`/api/teacher/transactions/${b.getAttribute('data-audit-reverse')}/reverse`, { method: 'POST' });
            showToast('거래를 취소했어요.', 'mint');
            reload();
          } catch (err) {
            showToast(err.message, 'peach');
          }
        })
      );
    } catch (err) {
      panel.innerHTML = `<p class="small text-muted">기록을 불러오지 못했어요: ${esc(err.message)}</p>`;
    }
  };
  container.querySelectorAll('[data-audit-who]').forEach((b) =>
    b.addEventListener('click', () => {
      kState.auditWho = b.getAttribute('data-audit-who');
      reload();
    })
  );
  container.querySelectorAll('[data-audit-kind]').forEach((b) =>
    b.addEventListener('click', () => {
      kState.auditKind = b.getAttribute('data-audit-kind');
      reload();
    })
  );
  container.querySelector('#audit-refresh')?.addEventListener('click', load);
  load();
}

/* ---------- 학급 설정: 위드 지급 담당 ---------- */

export function renderPaymasterSettings(dash) {
  const s = dash.roleWork || {};
  return `
    <div class="divider"></div>
    <h4 style="margin:0;">💰 위드 지급 담당 (1인1역)</h4>
    <p class="small text-soft" style="margin:0;">위드를 줄 수 있는 사람은 <b>선생님</b>과, 업무 유형을 <b>'💰 위드 지급 담당'</b>으로 정한 역할을 맡은 학생뿐이에요. 학생 담당자가 한 일은 모두 💰 경제 → 📜 감사 로그에 남아요.</p>
    <div class="grid grid-3">
      <div class="field"><label>한 번에 한 명에게 (위드)</label><input name="paymasterMaxPerGrant" type="number" min="1" class="input" value="${s.paymasterMaxPerGrant ?? 30}" /></div>
      <div class="field"><label>담당자 1명 하루 한도 (위드)</label><input name="paymasterDailyLimit" type="number" min="1" class="input" value="${s.paymasterDailyLimit ?? 200}" /></div>
      <label class="flex small font-bold" style="cursor:pointer;align-self:end;min-height:44px;">
        <input type="checkbox" name="paymasterCanReviewTasks" ${s.paymasterCanReviewTasks !== false ? 'checked' : ''} style="width:18px;height:18px;" /> 담당자가 과제 완료 확인
      </label>
    </div>`;
}

export function readPaymasterSettings(form) {
  if (!form.paymasterMaxPerGrant) return {};
  return {
    paymasterMaxPerGrant: Number(form.paymasterMaxPerGrant.value || 30),
    paymasterDailyLimit: Number(form.paymasterDailyLimit.value || 200),
    paymasterCanReviewTasks: form.paymasterCanReviewTasks.checked,
  };
}
