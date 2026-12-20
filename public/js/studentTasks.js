// 학생 화면 v1.5: '📚 과제' 탭 · 위드 지급 담당의 '지급 창구' (내 업무 탭 안)
// student.js / studentWork.js가 그리는 화면 안에 끼워 넣는 조각들입니다.

import { api, esc, formatNum, formatDateTime } from './api.js';
import { showToast } from './components.js';

const pState = { picked: new Set() };

export function tasksTabBadge(home) {
  const n = (home.assignments || []).filter((a) => a.status === 'open' && a.needsSubmit && (!a.my || a.my.status === 'returned')).length;
  return n ? `<span class="tab-dot">${n}</span>` : '';
}

const MY_STATUS = {
  submitted: '<span class="pill pill-butter">제출함 · 확인 기다리는 중</span>',
  returned: '<span class="pill pill-rose">다시 해 볼까요?</span>',
  approved: '<span class="pill pill-mint">완료 ✅</span>',
  closed: '<span class="pill">마감</span>',
};

export function renderStudentTasks(home) {
  const list = home.assignments || [];
  if (!list.length) {
    return `<div class="card text-center"><div style="font-size:2.4rem;">📚</div><h3>지금은 과제가 없어요</h3><p class="text-muted">선생님이 과제를 내면 여기에 나타나요.</p></div>`;
  }
  return `
    <p class="small text-muted" style="margin:0 0 12px;">과제를 하고 <b>제출</b>을 누르면 선생님(또는 과제 확인 담당 친구)이 확인해요. 완료되면 보상 위드가 통장에 들어와요!</p>
    <div class="stack">
      ${list
        .map((a) => {
          const my = a.my;
          const done = my?.status === 'approved';
          const canSubmit = a.status === 'open' && a.needsSubmit && !done;
          return `
          <div class="card ${done ? 'card-mint' : ''}">
            <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
              <div>
                <div class="font-bold" style="font-size:1.1rem;">📘 ${esc(a.title)}</div>
                <div class="small text-muted">${a.dueDate ? `마감일 ${esc(a.dueDate)} · ` : ''}보상 <b>${formatNum(a.rewardWid)} 위드</b>${a.rewardXp ? ` + ${a.rewardXp} XP` : ''}</div>
              </div>
              <div>${my ? MY_STATUS[my.status] || '' : a.status === 'closed' ? MY_STATUS.closed : a.needsSubmit ? '<span class="pill">아직 안 냈어요</span>' : '<span class="pill pill-sky">선생님이 확인해 줘요</span>'}</div>
            </div>
            ${a.description ? `<p class="small" style="margin:8px 0 0;">${esc(a.description)}</p>` : ''}
            ${my?.comment ? `<div class="card-soft small mt-2">💬 ${esc(my.reviewerName)}: ${esc(my.comment)}</div>` : ''}
            ${done ? `<p class="small text-muted" style="margin:8px 0 0;">🎉 ${esc(my.reviewerName)}이(가) ${formatDateTime(my.reviewedAt)}에 완료를 확인했어요.</p>` : ''}
            ${
              canSubmit
                ? `<form class="flex mt-2" style="gap:6px;" data-task-submit="${esc(a.id)}">
                    <input class="input" name="note" maxlength="200" placeholder="한 줄로 알려 주세요 (선택) 예: 12쪽까지 다 풀었어요" value="${esc(my?.note || '')}" style="flex:1;" />
                    <button type="submit" class="btn btn-primary btn-sm">${my?.status === 'submitted' ? '다시 제출' : '제출'}</button>
                  </form>`
                : ''
            }
          </div>`;
        })
        .join('')}
    </div>`;
}

export function bindStudentTasks(container, reload) {
  container.querySelectorAll('[data-task-submit]').forEach((form) =>
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/student/assignments/${form.getAttribute('data-task-submit')}/submit`, { method: 'POST', body: { note: form.note.value.trim() } });
        showToast('과제를 제출했어요! 확인을 기다려요. 📮', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    })
  );
}

/* ---------- 위드 지급 담당: 지급 창구 (내 업무 탭) ---------- */

export function renderPaymaster(p) {
  return `
    <div class="card card-economy">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">💰 위드 지급 창구</h3>
        <span class="pill pill-butter">오늘 남은 한도 ${formatNum(p.leftToday)} / ${formatNum(p.dailyLimit)} 위드</span>
      </div>
      <p class="small text-muted" style="margin:0 0 10px;">한 번에 한 명에게 <b>${formatNum(p.maxPerGrant)} 위드</b>까지 줄 수 있어요. 내가 한 일은 모두 선생님께 기록으로 남아요. 나에게는 줄 수 없어요.</p>
      <form id="pm-grant-form" class="stack">
        <div class="flex-wrap" style="gap:6px;">
          ${p.classmates
            .map((c) => `<button type="button" class="btn btn-sm ${pState.picked.has(c.id) ? 'btn-mint' : 'btn-ghost'}" data-pm-pick="${esc(c.id)}">${c.number}. ${esc(c.name)}</button>`)
            .join('')}
        </div>
        <div class="grid grid-2">
          <div class="field"><label for="pm-amount">한 명에게 (위드)</label><input id="pm-amount" type="number" min="1" max="${p.maxPerGrant}" class="input" value="${Math.min(10, p.maxPerGrant)}" required /></div>
          <div class="field"><label for="pm-reason">이유 (꼭 적어요)</label><input id="pm-reason" class="input" maxlength="40" placeholder="예: 친구 청소를 도와줬어요" required /></div>
        </div>
        <button type="submit" class="btn btn-primary" ${p.leftToday <= 0 ? 'disabled' : ''}>고른 친구에게 위드 주기</button>
      </form>
      ${
        p.canReviewTasks
          ? `<div class="divider"></div>
            <h4 style="margin:6px 0;">📮 확인할 과제 (${p.queue.length})</h4>
            ${
              p.queue.length
                ? `<div class="stack">${p.queue
                    .map(
                      (q) => `<div class="list-row">
                        <div><div class="font-bold">${q.number}번 ${esc(q.name)} · ${esc(q.assignmentTitle)}</div><div class="small text-muted">${q.note ? `“${esc(q.note)}” · ` : ''}${formatDateTime(q.submittedAt)}</div></div>
                        <div class="flex" style="gap:6px;flex-shrink:0;">
                          <button class="btn btn-mint btn-sm" data-pm-review="${esc(q.id)}" data-act="approve">완료 (+${formatNum(q.rewardWid)})</button>
                          <button class="btn btn-ghost btn-sm" data-pm-review="${esc(q.id)}" data-act="return">돌려보내기</button>
                        </div>
                      </div>`
                    )
                    .join('')}</div>`
                : '<p class="small text-muted">확인할 과제가 없어요.</p>'
            }`
          : ''
      }
      ${
        p.myGrants.length
          ? `<div class="divider"></div>
            <div class="small font-bold text-muted mb-2">📒 내가 최근에 준 위드</div>
            <div class="stack" style="gap:6px;">${p.myGrants
              .map((g) => `<div class="list-row small"><span>${g.to.number}번 ${esc(g.to.name)} · ${esc(g.reason)} ${g.reversed ? '<span class="pill">선생님이 취소</span>' : ''}</span><span class="font-bold">+${formatNum(g.amount)}</span></div>`)
              .join('')}</div>`
          : ''
      }
    </div>`;
}

export function bindPaymaster(container, reload, repaint) {
  container.querySelectorAll('[data-pm-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-pm-pick');
      if (pState.picked.has(id)) pState.picked.delete(id);
      else pState.picked.add(id);
      repaint();
    })
  );
  container.querySelector('#pm-grant-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pState.picked.size) return showToast('위드를 줄 친구를 골라 주세요.', 'peach');
    const amount = Number(container.querySelector('#pm-amount').value);
    const reason = container.querySelector('#pm-reason').value.trim();
    try {
      const res = await api('/api/student/work/grant', { method: 'POST', body: { studentIds: [...pState.picked], amount, reason } });
      pState.picked = new Set();
      showToast(`${res.count}명에게 ${formatNum(res.amount)} 위드씩 줬어요! 💰`, 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  container.querySelectorAll('[data-pm-review]').forEach((b) =>
    b.addEventListener('click', async () => {
      const act = b.getAttribute('data-act');
      let comment = '';
      if (act === 'return') {
        comment = prompt('친구에게 남길 한마디 (선택)', '조금만 더 해 볼까?');
        if (comment === null) return;
      }
      b.disabled = true;
      try {
        await api('/api/student/work/assignments/review', { method: 'POST', body: { submissionId: b.getAttribute('data-pm-review'), action: act, comment } });
        showToast(act === 'approve' ? '완료 확인! 친구에게 보상 위드가 들어갔어요.' : '과제를 돌려보냈어요.', 'mint');
        reload();
      } catch (err) {
        b.disabled = false;
        showToast(err.message, 'peach');
      }
    })
  );
}
