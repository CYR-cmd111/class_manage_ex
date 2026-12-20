// 학생 화면 v1.4: '내 업무' 탭 (업무 유형별 화면) · 칭호 제안 상자
// student.js가 그리는 화면 안에 끼워 넣는 조각들입니다.

import { api, esc, formatNum, formatDateTime } from './api.js';
import { showToast } from './components.js';
import { TITLE_PROPOSAL_ICONS } from './localPresets.js';
import { renderPaymaster, bindPaymaster } from './studentTasks.js';

const wState = { doneTasks: null, reportKey: null, note: '', proposalIcon: TITLE_PROPOSAL_ICONS[0] };

function syncDraft(home) {
  // 날짜가 바뀌거나 처음 열면 저장된 보고로 채워요
  const key = `${home.student.id}:${home.today}:${home.work?.report?.updatedAt || ''}`;
  if (wState.reportKey !== key || wState.doneTasks === null) {
    wState.reportKey = key;
    wState.doneTasks = new Set(home.work?.report?.doneTasks || []);
    wState.note = home.work?.report?.note || '';
  }
}

export function workTabBadge(home) {
  const w = home.work;
  if (!w) return '';
  if (w.paymaster?.queue.length) return `<span class="tab-dot">${w.paymaster.queue.length}</span>`;
  if (w.merchant) {
    const n = w.merchant.pending.filter((p) => !p.isMine).length + w.merchant.toDeliver.filter((p) => !p.isMine).length;
    if (n) return `<span class="tab-dot">${n}</span>`;
  }
  if (!w.report && !home.todayCheck) return '<span class="tab-dot">!</span>';
  return '';
}

function tile(icon, label, value, sub = '') {
  return `<div class="status-tile">
    <div class="status-tile-icon">${icon}</div>
    <div class="status-tile-label">${esc(label)}</div>
    <div class="status-tile-value">${value}</div>
    ${sub ? `<div class="status-tile-sub">${esc(sub)}</div>` : ''}
  </div>`;
}

function renderChecklist(home) {
  const w = home.work;
  const check = home.todayCheck;
  const confirmed = check?.status === 'done';
  const absent = check?.status === 'absent';
  const tasks = w.role.tasks;
  const reported = w.report;
  return `
    <div class="card card-mint">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">✅ 오늘 할 일</h3>
        ${
          confirmed
            ? '<span class="pill pill-mint">선생님 확인 완료 ✅</span>'
            : absent
            ? '<span class="pill pill-sky">결석(예외)</span>'
            : reported
            ? '<span class="pill pill-lavender">보고 완료 · 선생님 확인 기다리는 중</span>'
            : '<span class="pill pill-butter">아직 보고 전</span>'
        }
      </div>
      <div class="stack" style="gap:8px;">
        ${tasks
          .map((t) => {
            const on = wState.doneTasks.has(t);
            return `<button type="button" class="quest-row ${on ? 'done' : ''}" data-work-task="${esc(t)}" ${confirmed ? 'disabled' : ''} style="width:100%;text-align:left;cursor:${confirmed ? 'default' : 'pointer'};">
              <span class="quest-check" aria-hidden="true">${on ? '✔' : ''}</span>
              <span class="quest-label">${esc(t)}</span>
            </button>`;
          })
          .join('')}
      </div>
      ${
        confirmed
          ? `<p class="small text-muted mt-2" style="margin-bottom:0;">오늘 업무를 잘 해냈어요! +${w.role.baseXp} XP를 받았어요.</p>`
          : `<div class="field mt-2">
              <label for="work-note">선생님께 한마디 (선택)</label>
              <input id="work-note" class="input" maxlength="100" value="${esc(wState.note)}" placeholder="예: 화분 하나가 시들어 있었어요" />
            </div>
            <button type="button" class="btn btn-primary btn-block" id="work-report-btn">📝 ${reported ? '보고 고쳐서 다시 보내기' : '선생님께 업무 보고하기'}</button>
            <p class="small text-soft text-center mt-1" style="margin-bottom:0;">보고하면 선생님이 확인하고 완료 체크를 해 줘요.</p>`
      }
    </div>
  `;
}

function orderRow(o, actions) {
  return `<div class="list-row">
    <div style="min-width:0;">
      <div class="font-bold">${esc(o.icon)} ${esc(o.itemName)} <span class="small text-muted">${formatNum(o.price)} 위드</span></div>
      <div class="small text-muted">${o.buyerNumber}번 ${esc(o.buyerName)} · ${formatDateTime(o.createdAt)}
        ${o.isMine ? ' · <b>내 주문</b>(다른 상인이나 선생님이 처리)' : ''}
        ${!o.isMine && actions === 'approve' && !o.canAfford ? ' · <span style="color:#c6455d;">위드가 모자라요</span>' : ''}</div>
    </div>
    ${
      o.isMine
        ? ''
        : actions === 'approve'
        ? `<div class="flex" style="gap:6px;flex-shrink:0;">
            <button class="btn btn-mint btn-sm" data-merchant="${esc(o.id)}" data-merchant-act="approve" ${o.canAfford ? '' : 'disabled'}>판매 승인</button>
            <button class="btn btn-ghost btn-sm" data-merchant="${esc(o.id)}" data-merchant-act="reject">거절</button>
          </div>`
        : actions === 'deliver'
        ? `<button class="btn btn-butter btn-sm" data-merchant="${esc(o.id)}" data-merchant-act="deliver" style="flex-shrink:0;">🤲 건네줬어요</button>`
        : ''
    }
  </div>`;
}

function renderMerchant(m) {
  return `
    <div class="card card-economy">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">🏪 가게 계산대</h3>
        <span class="pill pill-butter">오늘 판매 ${m.todaySales.count}건 · ${formatNum(m.todaySales.total)} 위드</span>
      </div>
      <h4 style="margin:6px 0;">🧾 들어온 주문 (${m.pending.length})</h4>
      ${
        m.canApprove
          ? ''
          : '<p class="small text-muted" style="margin:0 0 6px;">지금은 선생님이 주문을 승인해요. 승인된 물건을 건네주는 일을 맡아 주세요.</p>'
      }
      ${m.pending.length ? `<div class="stack">${m.pending.map((o) => orderRow(o, m.canApprove ? 'approve' : 'view')).join('')}</div>` : '<p class="small text-muted">새 주문이 없어요.</p>'}
      <div class="divider"></div>
      <h4 style="margin:6px 0;">🤲 건네줄 물건 (${m.toDeliver.length})</h4>
      ${m.toDeliver.length ? `<div class="stack">${m.toDeliver.map((o) => orderRow(o, 'deliver')).join('')}</div>` : '<p class="small text-muted">건네줄 물건이 없어요.</p>'}
      <div class="divider"></div>
      <h4 style="margin:6px 0;">📦 매점 재고</h4>
      <div class="flex-wrap" style="gap:6px;">
        ${m.stock.map((i) => `<span class="pill ${i.stock <= 0 ? 'pill-rose' : i.low ? 'pill-peach' : ''}">${esc(i.icon)} ${esc(i.name)} ${i.stock}개${i.low ? ' ⚠️' : ''}</span>`).join('') || '<span class="small text-muted">매점 상품이 없어요.</span>'}
      </div>
      ${m.stock.some((i) => i.low) ? '<p class="small text-muted" style="margin:6px 0 0;">⚠️ 표시는 거의 다 떨어진 물건이에요. 선생님께 알려 주세요!</p>' : ''}
      <p class="small text-soft" style="margin:8px 0 0;">칭호·꾸미기 주문은 선생님이 처리해요. 친구가 가진 위드 숫자는 보이지 않아요.</p>
    </div>
  `;
}

function renderBank(b) {
  if (!b.enabled) return `<div class="card card-soft"><h3 style="margin:0 0 6px;">🏦 은행 창구</h3><p class="small text-muted" style="margin:0;">우리 반 은행이 아직 문을 열지 않았어요. 선생님이 은행을 켜면 저축 현황이 보여요.</p></div>`;
  const pct = Math.round((b.saverCount / Math.max(1, b.activeCount)) * 100);
  return `
    <div class="card card-economy">
      <h3 style="margin:0 0 10px;">🏦 은행 창구</h3>
      <div class="status-grid">
        ${tile('💰', '반 전체 저축', `${formatNum(b.totalSavings)} 위드`)}
        ${tile('🐷', '저축하는 친구', `${b.saverCount}명`, `전체의 ${pct}%`)}
        ${tile('📈', '이자율', `${b.rate}%`)}
        ${tile('🔁', '최근 7일', `입금 ${b.weekDeposits} · 출금 ${b.weekWithdraws}`)}
      </div>
      <p class="small text-muted" style="margin:10px 0 0;">${b.lastInterestAt ? `마지막 이자 지급: ${formatDateTime(b.lastInterestAt)}` : '아직 이자를 받은 적이 없어요.'} · 친구 한 명 한 명의 잔액은 비밀이에요.</p>
    </div>
  `;
}

function renderFund(f) {
  return `
    <div class="card card-economy">
      <h3 style="margin:0 0 10px;">📊 공동기금 장부</h3>
      <div class="flex-between small mb-1">
        <span class="font-bold">${esc(f.reward || '공동 목표')}</span>
        <span class="font-bold">${formatNum(f.classFund)} / ${formatNum(f.goal)} 위드 (${f.pct}%)</span>
      </div>
      <div class="progress-track"><div class="progress-fill progress-fill-butter" style="width:${f.pct}%;"></div></div>
      <p class="small text-muted" style="margin:8px 0;">목표까지 <b>${formatNum(Math.max(0, f.goal - f.classFund))} 위드</b> 남았어요. ${f.taxEnabled ? `지금 세율은 ${f.taxRate}%예요.` : '지금은 세금을 걷지 않아요.'}</p>
      ${
        f.recent.length
          ? `<div class="stack">${f.recent
              .map((r) => `<div class="list-row"><span class="small font-bold">${esc(r.periodKey)} 급여 정산</span><span class="small">세금 +${formatNum(r.totalTax)} · 급여 ${formatNum(r.totalPaid)}</span></div>`)
              .join('')}</div>`
          : '<p class="small text-muted" style="margin:0;">아직 정산 기록이 없어요.</p>'
      }
    </div>
  `;
}

export function renderWork(home, terms) {
  const w = home.work;
  if (!w) {
    return `<div class="card text-center"><div style="font-size:2.4rem;">🧹</div><h3>아직 맡은 ${esc(terms.role)}이 없어요</h3><p class="text-muted">선생님이 역할을 정해 주면 여기에 내 업무 화면이 생겨요.</p></div>`;
  }
  syncDraft(home);
  const r = w.role;
  return `
    <div class="card mb-3">
      <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
        <div>
          <div class="small text-muted">${w.kindInfo.icon} ${esc(w.kindInfo.label)}</div>
          <div style="font-size:1.45rem;font-weight:900;">${esc(r.icon)} ${esc(r.title)}</div>
          <p class="small text-muted" style="margin:4px 0 0;">${esc(r.description || '')}</p>
        </div>
        <div class="flex-wrap">
          <span class="pill pill-butter">${esc(terms.salary)} ${formatNum(r.salary)} 위드</span>
          <span class="pill pill-mint">수행 +${r.baseXp} XP</span>
          ${w.teammates.length ? `<span class="pill">함께하는 친구: ${w.teammates.map((t) => esc(t.name)).join(', ')}</span>` : ''}
        </div>
      </div>
    </div>
    <div class="grid grid-2" style="align-items:start;">
      ${renderChecklist(home)}
      ${w.paymaster ? renderPaymaster(w.paymaster) : w.merchant ? renderMerchant(w.merchant) : w.bank ? renderBank(w.bank) : w.fund ? renderFund(w.fund) : `<div class="card card-soft"><h3 style="margin:0 0 6px;">💡 이렇게 해 봐요</h3><p class="small text-muted" style="margin:0;">할 일을 하나씩 끝낼 때마다 체크하고, 다 끝나면 선생님께 보고해요. 꾸준히 하면 급여도 100% 받고 '성실한 직업인' 뱃지도 받을 수 있어요!</p></div>`}
    </div>
  `;
}

/* ---------- 칭호 제안 상자 (칭호샵 아래) ---------- */

export function renderTitleProposalBox(home) {
  const allow = home.classroom.allowTitleProposals !== false;
  const mine = home.titleProposals || [];
  const statusPill = (p) =>
    p.status === 'pending'
      ? '<span class="pill pill-butter">선생님 확인 중</span>'
      : p.status === 'approved'
      ? `<span class="pill pill-mint">칭호샵에 올라갔어요!${p.gifted ? ' 🎁 선물 받음' : ''}</span>`
      : '<span class="pill pill-rose">이번엔 어려워요</span>';
  return `
    <div class="card card-economy mb-3">
      <h3 style="margin:0 0 6px;">💡 새 칭호 제안하기</h3>
      ${
        allow
          ? `<p class="small text-muted" style="margin:0 0 10px;">갖고 싶은 칭호가 없나요? 직접 지어서 제안해 보세요. 선생님이 좋다고 하면 칭호샵에 올라가고, 제안한 사람은 선물로 받을 수도 있어요!</p>
        <form id="title-proposal-form" class="stack" style="gap:8px;">
          <div class="flex-wrap" style="gap:4px;">
            ${TITLE_PROPOSAL_ICONS.map((ic) => `<button type="button" class="btn btn-sm ${wState.proposalIcon === ic ? 'btn-butter' : 'btn-ghost'}" data-tp-icon="${ic}" style="min-width:40px;">${ic}</button>`).join('')}
          </div>
          <div class="grid grid-2">
            <div class="field"><label for="tp-label">칭호 이름 (2~12글자)</label><input id="tp-label" class="input" maxlength="12" placeholder="예: 수학 천재" required /></div>
            <div class="field"><label for="tp-reason">이런 친구에게 어울려요 (선택)</label><input id="tp-reason" class="input" maxlength="80" placeholder="예: 어려운 문제도 끝까지 푸는 친구" /></div>
          </div>
          <button type="submit" class="btn btn-primary">✉️ 선생님께 제안 보내기</button>
        </form>`
          : '<p class="small text-muted" style="margin:0;">지금은 칭호 제안을 받지 않아요.</p>'
      }
      ${
        mine.length
          ? `<div class="divider"></div><div class="small font-bold text-muted mb-1">내가 낸 제안</div>
        <div class="stack">${mine
          .map(
            (p) => `<div class="list-row">
              <div><span class="pill pill-peach">${esc(p.icon)} ${esc(p.label)}</span> ${statusPill(p)}
                ${p.teacherNote ? `<div class="small text-muted mt-1">선생님: ${esc(p.teacherNote)}</div>` : ''}</div>
              ${p.status === 'pending' ? `<button class="btn btn-ghost btn-sm" data-tp-cancel="${esc(p.id)}">취소</button>` : ''}
            </div>`
          )
          .join('')}</div>`
          : ''
      }
    </div>
  `;
}

/* ---------- 이벤트 연결 ---------- */

export function bindStudentWork(container, home, reload, repaint) {
  bindPaymaster(container, reload, repaint);
  container.querySelectorAll('[data-work-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.getAttribute('data-work-task');
      if (wState.doneTasks.has(t)) wState.doneTasks.delete(t);
      else wState.doneTasks.add(t);
      const note = container.querySelector('#work-note');
      if (note) wState.note = note.value;
      repaint();
    });
  });
  container.querySelector('#work-report-btn')?.addEventListener('click', async () => {
    wState.note = container.querySelector('#work-note')?.value || '';
    try {
      await api('/api/student/work/report', { method: 'POST', body: { doneTasks: [...wState.doneTasks], note: wState.note } });
      showToast('선생님께 업무 보고를 보냈어요! 📝', 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  container.querySelectorAll('[data-merchant]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const act = btn.getAttribute('data-merchant-act');
      btn.disabled = true;
      try {
        await api(`/api/student/work/purchases/${btn.getAttribute('data-merchant')}`, { method: 'POST', body: { action: act } });
        showToast(act === 'approve' ? '판매 완료! 친구 통장에서 위드가 빠졌어요.' : act === 'deliver' ? '물건을 건네줬어요! 🤲' : '주문을 거절했어요.', 'mint');
        reload();
      } catch (err) {
        btn.disabled = false;
        showToast(err.message, 'peach');
      }
    });
  });

  // 칭호 제안
  container.querySelectorAll('[data-tp-icon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wState.proposalIcon = btn.getAttribute('data-tp-icon');
      container.querySelectorAll('[data-tp-icon]').forEach((b) => {
        b.classList.toggle('btn-butter', b === btn);
        b.classList.toggle('btn-ghost', b !== btn);
      });
    });
  });
  container.querySelector('#title-proposal-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/student/title-proposals', {
        method: 'POST',
        body: { label: container.querySelector('#tp-label').value, reason: container.querySelector('#tp-reason').value, icon: wState.proposalIcon },
      });
      showToast('선생님께 칭호 제안을 보냈어요! 💡', 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  container.querySelectorAll('[data-tp-cancel]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/student/title-proposals/${btn.getAttribute('data-tp-cancel')}/cancel`, { method: 'POST' });
        showToast('제안을 취소했어요.');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });
}
