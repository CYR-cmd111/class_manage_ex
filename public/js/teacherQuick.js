// 선생님 화면: ⚡ 빠른 상벌금 · 일괄 지급/차감 (SEL 프리셋) + 📒 최근 거래 내역(원장)
// 대시보드와 경제 탭에서 같은 조각을 씁니다. 거래 '취소' 버튼(data-rev-tx)은 teacher.js가 처리해요.

import { api, esc, formatNum, formatDateTime } from './api.js';
import { showToast, openModal, closeModal, txTypeLabel } from './components.js';

const q = {
  selected: new Set(),
  sign: 1, // 1 보상 지급 · -1 차감
  amount: 10,
  xp: 5,
  selTag: 'empathy',
  reason: '',
  presetId: null,
};

function selLabel(selTags, id) {
  const t = selTags.find((x) => x.id === id);
  return t ? `${t.emoji} ${t.label}` : '기타';
}

function presetGroups(presets, selTags) {
  const plus = presets.filter((p) => p.amount > 0 || (p.amount === 0 && p.xp > 0));
  const minus = presets.filter((p) => p.amount < 0);
  const groups = selTags
    .map((t) => ({ key: t.id, title: `${t.emoji} ${t.label}`, sub: t.casel && t.casel !== t.label ? t.casel : '', items: plus.filter((p) => p.selTag === t.id) }))
    .filter((g) => g.items.length);
  const other = plus.filter((p) => !selTags.some((t) => t.id === p.selTag));
  if (other.length) groups.push({ key: 'etc', title: '✨ 기타 칭찬', sub: '', items: other });
  if (minus.length) groups.push({ key: 'promise', title: '🔁 약속 다시 지키기', sub: '차감 · XP는 그대로', items: minus, minus: true });
  return groups;
}

function chip(p) {
  const minus = p.amount < 0;
  const money = p.amount ? `${p.amount > 0 ? '+' : ''}${p.amount}` : '';
  const xp = p.xp ? `${money ? ' · ' : ''}XP+${p.xp}` : '';
  return `<button type="button" class="qp-chip ${minus ? 'qp-chip-minus' : ''} ${q.presetId === p.id ? 'is-on' : ''}" data-qp-id="${esc(p.id)}" title="${esc(p.label)}">
    ${esc(p.label)} <span class="qp-chip-amt">(${money}${xp})</span>
  </button>`;
}

export function renderQuickRewardPanel(dash, selTags) {
  const active = dash.students.filter((s) => s.status === 'active');
  for (const id of [...q.selected]) if (!active.some((s) => s.id === id)) q.selected.delete(id);
  const presets = dash.quickPresets || [];
  const allOn = active.length && q.selected.size === active.length;
  return `
    <div class="card qp-card" id="quick-reward-card">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">⚡ 빠른 상벌금 · 일괄 지급/차감</h3>
        <span class="small text-muted">잘못 주면 옆 원장에서 <b>취소</b></span>
      </div>

      <div class="flex-between mb-1">
        <span class="small font-bold">대상 학생 선택 (<span id="qr-count">${q.selected.size}</span>명)</span>
        <button type="button" class="btn btn-ghost btn-sm" id="qr-all">${allOn ? '전체 해제' : '전체 선택'}</button>
      </div>
      <div class="qs-grid mb-3">
        ${active
          .map(
            (s) => `<label class="qs-item ${q.selected.has(s.id) ? 'is-on' : ''}">
              <input type="checkbox" data-qr-stu="${esc(s.id)}" ${q.selected.has(s.id) ? 'checked' : ''} />
              <span>${s.number}번 ${esc(s.name)}</span>
            </label>`
          )
          .join('')}
      </div>

      <div class="flex-between mb-2">
        <span class="small font-bold">프리셋 고르기 <span class="text-muted" style="font-weight:600;">· 사회정서학습(SEL) 역량별</span></span>
        <button type="button" class="btn btn-ghost btn-sm" id="qr-manage">⚙️ 프리셋 추가/수정/삭제</button>
      </div>
      <div class="qp-groups mb-3">
        ${
          presets.length
            ? presetGroups(presets, selTags)
                .map(
                  (g) => `<div class="qp-group ${g.minus ? 'qp-group-minus' : ''}">
                    <div class="qp-group-title">${g.title}${g.sub ? ` <span>${esc(g.sub)}</span>` : ''}</div>
                    <div class="qp-chips">${g.items.map(chip).join('')}</div>
                  </div>`
                )
                .join('')
            : '<p class="small text-muted">프리셋이 없어요. ⚙️ 버튼으로 만들어 보세요.</p>'
        }
      </div>

      <div class="qp-form">
        <div class="qp-fields">
          <label class="qp-field"><span>구분</span>
            <select class="select" id="qr-sign">
              <option value="1" ${q.sign > 0 ? 'selected' : ''}>보상 지급 (+)</option>
              <option value="-1" ${q.sign < 0 ? 'selected' : ''}>차감 (−)</option>
            </select>
          </label>
          <label class="qp-field"><span>위드</span>
            <input type="number" class="input" id="qr-amount" min="0" max="500" placeholder="금액" value="${q.amount}" />
          </label>
          <label class="qp-field"><span>칭찬 XP</span>
            <input type="number" class="input" id="qr-xp" min="0" max="100" placeholder="XP" value="${q.sign < 0 ? 0 : q.xp}" ${q.sign < 0 ? 'disabled title="차감할 때 XP는 깎지 않아요"' : ''} />
          </label>
          <label class="qp-field qp-field-wide"><span>SEL 역량</span>
            <select class="select" id="qr-sel">
              <option value="">선택 안 함</option>
              ${selTags.map((t) => `<option value="${esc(t.id)}" ${q.selTag === t.id ? 'selected' : ''}>${t.emoji} ${esc(t.label)}${t.casel && t.casel !== t.label ? ` · ${esc(t.casel)}` : ''}</option>`).join('')}
            </select>
          </label>
        </div>
        <input class="input mt-2" id="qr-reason" maxlength="60" placeholder="사유 (프리셋을 누르면 채워져요 · 학생 통장에 보여요)" value="${esc(q.reason)}" />
        <button type="button" class="btn btn-primary qp-apply mt-2" id="qr-apply">선택 학생에게 적용하기</button>
      </div>
    </div>
  `;
}

export function renderLedgerCard(dash, preset, limit = 12) {
  const rows = dash.transactions.slice(0, limit);
  return `
    <div class="card" id="ledger-card">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">📒 최근 거래 내역 (원장)</h3>
        <span class="small text-muted">최근 ${rows.length}건</span>
      </div>
      ${
        rows.length
          ? `<div class="ledger-head small"><span>일시</span><span>받는 학생</span><span>사유</span><span style="text-align:right;">위드</span><span></span></div>
            <div class="ledger-list">
              ${rows
                .map((tx) => {
                  const stu = dash.students.find((s) => s.id === tx.studentId);
                  const badge = txTypeLabel(tx.type, preset.terms);
                  const canReverse = !tx.reversedById && tx.type !== 'reversal';
                  return `<div class="ledger-row" style="${tx.reversedById ? 'opacity:0.5;' : ''}">
                    <span class="small text-muted">${formatDateTime(tx.createdAt)}</span>
                    <span class="font-bold ledger-name">${stu ? `${stu.number}번 ${esc(stu.name)}` : '학생'}</span>
                    <span class="ledger-reason"><span class="pill ${badge.cls}">${esc(badge.label)}</span> ${esc(tx.reason)}</span>
                    <span class="font-bold" style="text-align:right;color:${tx.amount >= 0 ? 'var(--mint-dark)' : '#c6455d'};">${tx.amount >= 0 ? '+' : ''}${formatNum(tx.amount)}</span>
                    <span>${canReverse ? `<button class="btn btn-ghost btn-sm ledger-undo" data-rev-tx="${esc(tx.id)}" title="이 거래를 취소(정정)해요">취소</button>` : `<span class="small text-soft">${tx.reversedById ? '취소됨' : ''}</span>`}</span>
                  </div>`;
                })
                .join('')}
            </div>`
          : '<p class="text-muted">아직 거래가 없어요.</p>'
      }
    </div>
  `;
}

export function bindQuickRewardPanel(container, dash, selTags, reload) {
  const card = container.querySelector('#quick-reward-card');
  if (!card) return;
  const cls = dash.classroom;
  const active = dash.students.filter((s) => s.status === 'active');
  const presets = dash.quickPresets || [];
  const $ = (sel) => card.querySelector(sel);
  const countEl = $('#qr-count');
  const applyBtn = $('#qr-apply');
  const syncApply = () => {
    countEl.textContent = q.selected.size;
    applyBtn.textContent = q.selected.size ? `선택한 ${q.selected.size}명에게 적용하기` : '선택 학생에게 적용하기';
  };
  syncApply();

  card.querySelectorAll('[data-qr-stu]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.getAttribute('data-qr-stu');
      if (cb.checked) q.selected.add(id);
      else q.selected.delete(id);
      cb.closest('.qs-item').classList.toggle('is-on', cb.checked);
      $('#qr-all').textContent = q.selected.size === active.length ? '전체 해제' : '전체 선택';
      syncApply();
    });
  });
  $('#qr-all').addEventListener('click', () => {
    const on = q.selected.size !== active.length;
    q.selected.clear();
    if (on) active.forEach((s) => q.selected.add(s.id));
    card.querySelectorAll('[data-qr-stu]').forEach((cb) => {
      cb.checked = on;
      cb.closest('.qs-item').classList.toggle('is-on', on);
    });
    $('#qr-all').textContent = on ? '전체 해제' : '전체 선택';
    syncApply();
  });

  const signSel = $('#qr-sign');
  const amountIn = $('#qr-amount');
  const xpIn = $('#qr-xp');
  const selSel = $('#qr-sel');
  const reasonIn = $('#qr-reason');
  const syncSign = () => {
    const minus = Number(signSel.value) < 0;
    xpIn.disabled = minus;
    if (minus) xpIn.value = 0;
    applyBtn.classList.toggle('qp-apply-minus', minus);
  };
  signSel.addEventListener('change', syncSign);
  syncSign();

  card.querySelectorAll('[data-qp-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = presets.find((x) => x.id === btn.getAttribute('data-qp-id'));
      if (!p) return;
      q.presetId = p.id;
      signSel.value = p.amount < 0 ? '-1' : '1';
      amountIn.value = Math.abs(p.amount);
      xpIn.value = p.amount < 0 ? 0 : p.xp;
      selSel.value = p.selTag || '';
      reasonIn.value = p.label;
      syncSign();
      card.querySelectorAll('[data-qp-id]').forEach((b) => b.classList.toggle('is-on', b === btn));
      if (!q.selected.size) showToast('이제 학생을 골라 주세요.', 'default', 1600);
      applyBtn.classList.remove('qp-flash');
      void applyBtn.offsetWidth;
      applyBtn.classList.add('qp-flash');
    });
  });

  applyBtn.addEventListener('click', async () => {
    const sign = Number(signSel.value) < 0 ? -1 : 1;
    const amount = Math.max(0, Math.round(Number(amountIn.value) || 0));
    const xp = sign < 0 ? 0 : Math.max(0, Math.round(Number(xpIn.value) || 0));
    const reason = reasonIn.value.trim();
    if (!q.selected.size) return showToast('대상 학생을 골라 주세요.', 'peach');
    if (!amount && !xp) return showToast('위드 금액이나 XP를 입력해 주세요.', 'peach');
    if (!reason) return showToast('사유를 적어 주세요. 학생 통장과 감사 로그에 남아요.', 'peach');
    const n = q.selected.size;
    if (sign < 0 && n >= 5 && !window.confirm(`${n}명에게서 ${amount} 위드씩 차감할까요?`)) return;
    applyBtn.disabled = true;
    try {
      const res = await api(`/api/teacher/classrooms/${cls.id}/manual-reward`, {
        method: 'POST',
        body: { studentIds: [...q.selected], moneyAmount: sign * amount, xpAmount: xp, selTag: selSel.value || null, reason },
      });
      const leveled = (res.results || []).filter((r) => r.leveledUp).length;
      const money = amount ? `${sign > 0 ? '+' : '−'}${formatNum(amount)} 위드` : '';
      showToast(`${res.count}명 ${money}${xp ? ` · XP +${xp}` : ''} (${reason})${leveled ? ` 🎉 ${leveled}명 레벨업!` : ''}`, sign > 0 ? 'mint' : 'peach', 3200);
      q.selected.clear();
      q.sign = sign;
      q.amount = amount;
      q.xp = xp || q.xp;
      q.selTag = selSel.value;
      q.reason = '';
      q.presetId = null;
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
      applyBtn.disabled = false;
    }
  });

  $('#qr-manage').addEventListener('click', () => openPresetManager(dash, selTags, reload));
}

/* ---------- 프리셋 추가 / 수정 / 삭제 ---------- */

function presetRow(p, selTags) {
  return `<div class="qp-edit-row" data-row-id="${esc(p.id || '')}">
    <select class="select" data-f="selTag" title="SEL 역량">
      <option value="">기타</option>
      ${selTags.map((t) => `<option value="${esc(t.id)}" ${p.selTag === t.id ? 'selected' : ''}>${t.emoji} ${esc(t.label)}</option>`).join('')}
    </select>
    <input class="input" data-f="label" maxlength="40" placeholder="칭찬/약속 이름" value="${esc(p.label || '')}" />
    <input class="input" data-f="amount" type="number" min="-100" max="200" title="위드 (빼려면 −5처럼)" value="${p.amount ?? 5}" />
    <input class="input" data-f="xp" type="number" min="0" max="100" title="칭찬 XP" value="${p.xp ?? 0}" />
    <button type="button" class="btn btn-ghost btn-sm" data-del-row title="삭제">🗑</button>
  </div>`;
}

function openPresetManager(dash, selTags, reload) {
  const cls = dash.classroom;
  const presets = dash.quickPresets || [];
  const m = openModal(
    `
    <h3 style="margin:0 0 6px;">⚙️ 빠른 상벌금 프리셋</h3>
    <p class="small text-muted" style="margin:0 0 10px;">
      SEL 역량 · 이름 · 위드(+ 보상 / − 차감) · 칭찬 XP 순서예요. 차감 프리셋은 XP가 0으로 저장되고 '🔁 약속 다시 지키기'에 모여요.
      SEL 역량은 학부모 리포트의 '칭찬받은 강점'에도 쓰여요.
    </p>
    <div class="qp-edit-head small text-muted"><span>SEL 역량</span><span>이름</span><span>위드</span><span>XP</span><span></span></div>
    <div class="qp-edit-list" id="qp-edit-list">${presets.map((p) => presetRow(p, selTags)).join('')}</div>
    <div class="flex-between mt-3">
      <div class="flex" style="gap:6px;">
        <button type="button" class="btn btn-ghost btn-sm" id="qp-add-row">+ 프리셋 추가</button>
        <button type="button" class="btn btn-ghost btn-sm" id="qp-reset">기본 프리셋으로 되돌리기</button>
      </div>
      <div class="flex" style="gap:6px;">
        <button type="button" class="btn btn-ghost" id="qp-cancel">닫기</button>
        <button type="button" class="btn btn-primary" id="qp-save">저장</button>
      </div>
    </div>
  `,
    { wide: true }
  );
  const list = m.querySelector('#qp-edit-list');
  const bindDel = (root) =>
    root.querySelectorAll('[data-del-row]').forEach((b) => b.addEventListener('click', () => b.closest('.qp-edit-row').remove()));
  bindDel(list);
  m.querySelector('#qp-add-row').addEventListener('click', () => {
    list.insertAdjacentHTML('beforeend', presetRow({ id: '', selTag: 'empathy', label: '', amount: 5, xp: 3 }, selTags));
    const row = list.lastElementChild;
    row.querySelector('[data-del-row]').addEventListener('click', () => row.remove());
    row.querySelector('[data-f="label"]').focus();
  });
  m.querySelector('#qp-cancel').addEventListener('click', closeModal);
  m.querySelector('#qp-reset').addEventListener('click', async () => {
    if (!window.confirm('우리 반 프리셋을 지우고 기본 프리셋(SEL 역량별)으로 되돌릴까요?')) return;
    try {
      await api(`/api/teacher/classrooms/${cls.id}/quick-presets`, { method: 'PUT', body: { reset: true } });
      closeModal();
      showToast('기본 프리셋으로 되돌렸어요.', 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  m.querySelector('#qp-save').addEventListener('click', async () => {
    const rows = [...list.querySelectorAll('.qp-edit-row')]
      .map((row) => {
        const f = (k) => row.querySelector(`[data-f="${k}"]`).value;
        return { id: row.getAttribute('data-row-id') || undefined, selTag: f('selTag') || null, label: f('label').trim(), amount: Number(f('amount')), xp: Number(f('xp')) };
      })
      .filter((p) => p.label);
    try {
      const res = await api(`/api/teacher/classrooms/${cls.id}/quick-presets`, { method: 'PUT', body: { presets: rows } });
      closeModal();
      showToast(`프리셋 ${res.presets.length}개를 저장했어요.`, 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}
