// 학생 화면 v1.9: '🏘️ 마을 짓기' 탭 · 홈의 마을 카드 · 감정일기 유리 안내
// student.js가 그리는 화면 안에 끼워 넣는 조각들입니다. (규칙은 village.js)

import { api, esc, formatNum } from './api.js';
import { showToast, openModal, closeModal, launchConfetti } from './components.js';
import { MATERIALS, DECOR_ITEMS, DECOR_LIMIT, WILD_PER_DAY } from './village.js';
import { checkReason, reasonLength } from './diaryCheck.js';
import { renderVillageScene, renderBuilding, renderDecorIcon } from './villageArt.js';

const vState = { praiseTo: '', praiseText: '' };
const bagCount = (v) => Object.values(v.bag).reduce((a, b) => a + b, 0);
const treePctOf = (board) => Math.min(100, Math.round((board.totalClassXp / Math.max(1, board.missionGoalXp)) * 100));

export function villageTabBadge(home) {
  const v = home.village;
  if (!v) return '';
  const n = (v.current && !v.current.ready ? bagCount(v) : 0) + (v.vote && !v.myVote ? 1 : 0);
  return n ? `<span class="tab-dot">${n}</span>` : '';
}

export function renderProgress(c) {
  const row = (k, p) => `
    <div class="vl-need">
      <span class="font-bold">${MATERIALS[k].icon} ${MATERIALS[k].name}</span>
      <div class="progress-track" role="progressbar" aria-label="${MATERIALS[k].name}" aria-valuemin="0" aria-valuemax="${c.need}" aria-valuenow="${p.have}"><div class="progress-fill" style="width:${Math.round((p.have / c.need) * 100)}%;"></div></div>
      <span class="small font-bold">${formatNum(p.have)} / ${formatNum(c.need)}</span>
    </div>`;
  const extra = c.brick.extra + c.glass.extra;
  return `${row('brick', c.brick)}${row('glass', c.glass)}${extra ? `<p class="small text-muted" style="margin:6px 0 0;">남는 재료 ${formatNum(extra)}개는 다음 건물에 쓰여요.</p>` : ''}`;
}

function depositBox(v) {
  const n = bagCount(v);
  const bag = `<div class="vl-bag">${Object.entries(MATERIALS).map(([k, m]) => `<span class="${v.bag[k] ? '' : 'is-zero'}"><b aria-hidden="true">${m.icon}</b> ${m.name} <strong>${v.bag[k]}</strong></span>`).join('')}</div>`;
  if (v.current?.ready) return `${bag}<p class="font-bold" style="margin:12px 0 0;">🎉 재료가 다 모였어요! 선생님이 준공식을 열면 건물이 공개돼요.</p>`;
  if (!v.current) return `${bag}<p class="small text-muted" style="margin:12px 0 0;">재료는 사라지지 않아요. 다음 건물이 정해지면 넣을 수 있어요.</p>`;
  return `${bag}<button type="button" class="btn btn-primary btn-block mt-2" data-vl-deposit ${n ? '' : 'disabled'}>${n ? `마을에 넣기 (${n}개)` : '아직 넣을 재료가 없어요'}</button>`;
}

// 홈 화면: 작은 마을 카드
export function renderVillageHomeCard(home) {
  const v = home.village;
  if (!v) return '';
  const c = v.current;
  return `
    <div class="card">
      <div class="flex-between" style="gap:12px;">
        <div style="min-width:0;">
          <h3 style="margin:0;">🏘️ ${c ? `${esc(c.name)} 짓는 중` : v.vote ? '다음 건물을 골라요' : '우리 반 마을'}</h3>
          <p class="small text-muted" style="margin:4px 0 0;">${c ? `우리 반이 함께 <b>${c.pct}%</b> 지었어요.` : v.vote ? (v.myVote ? '투표했어요! 결과를 기다려요.' : '마을 짓기에서 투표할 수 있어요.') : '건물을 모두 완성했어요!'}</p>
        </div>
        ${c ? renderBuilding(c.type, { pct: c.pct, size: 92 }) : ''}
      </div>
      <div class="mt-2">${depositBox(v)}</div>
      <button type="button" class="btn btn-ghost btn-sm btn-block mt-2" data-quick-tab="village">마을 둘러보기</button>
    </div>`;
}

function renderVote(v) {
  return `
    <div class="card">
      <h3 style="margin:0;">🗳️ 다음에는 무엇을 지을까요?</h3>
      <p class="small text-muted" style="margin:4px 0 12px;">누가 무엇을 골랐는지는 아무에게도 보이지 않아요. 마감 전에는 바꿀 수 있어요. (${v.vote.voted} / ${v.vote.total}명 참여)</p>
      <div class="vl-options vl-wide">
        ${v.vote.options.map((o) => `<button type="button" class="vl-option ${v.myVote === o.type ? 'is-on' : ''}" aria-pressed="${v.myVote === o.type}" data-vl-vote="${o.type}">${renderBuilding(o.type, { size: 96 })}<b>${esc(o.name)}</b><span class="small text-muted">${esc(o.perk)}</span>${v.myVote === o.type ? '<span class="pill pill-mint">내가 고름</span>' : ''}</button>`).join('')}
      </div>
    </div>`;
}

function renderEarn(home) {
  const v = home.village;
  const low = !v.minReason;
  const row = (k, how, max) => `
    <li class="vl-earn"><span class="vl-earn-icon" aria-hidden="true">${MATERIALS[k].icon}</span>
      <span><b>${MATERIALS[k].name}</b><br><span class="small text-muted">${how}</span></span>
      <span class="pill ${v.today[k] >= max ? 'pill-mint' : ''}">오늘 ${v.today[k]} / ${max}</span></li>`;
  return `
    <div class="card">
      <h3 style="margin:0 0 10px;">재료 모으는 방법</h3>
      <ul class="vl-list">
        ${row('brick', '내 역할을 해내고 선생님 확인을 받으면', 1)}
        ${row('glass', low ? '오늘의 감정일기를 쓰면' : `감정일기에 이유를 ${v.minReason}자 이상 쓰면`, 1)}
        ${row('wild', '과제, 일일수학, 선생님 칭찬, 친구 칭찬. 벽돌이나 유리 중 부족한 쪽에 쓰여요', WILD_PER_DAY)}
      </ul>
      ${v.glassHeld ? '<p class="small text-muted" style="margin:10px 0 0;">🪟 선생님이 확인하면 받는 유리가 있어요.</p>' : ''}
    </div>`;
}

function renderPraise(home) {
  const p = home.village.praise;
  const recent = new Set(p.recentTo);
  const friends = (home.peers || []).filter((x) => x.id !== home.student.id);
  return `
    <div class="card">
      <h3 style="margin:0;">💌 친구 칭찬하기</h3>
      <p class="small text-muted" style="margin:4px 0 12px;">하루에 한 번, 친구가 한 일을 써 주세요. 선생님이 확인하면 친구에게 전달되고 ✨ 만능 재료를 받아요.</p>
      ${p.returned ? '<p class="small font-bold" style="margin:0 0 10px;">선생님이 칭찬을 돌려보냈어요. 친구가 한 일을 다시 써 볼까요?</p>' : ''}
      ${
        p.today
          ? '<div class="card-soft">오늘 칭찬을 보냈어요. 고마워요! 💛</div>'
          : `<form id="vl-praise-form" class="stack" style="gap:10px;">
              <div class="field"><label for="vl-praise-to">누구를 칭찬할까요?</label>
                <select id="vl-praise-to" class="select" required><option value="">친구 고르기</option>
                ${friends.map((f) => `<option value="${esc(f.id)}" ${recent.has(f.id) ? 'disabled' : ''} ${vState.praiseTo === f.id ? 'selected' : ''}>${f.number}번 ${esc(f.name)}${recent.has(f.id) ? ' (이번 주에 칭찬했어요)' : ''}</option>`).join('')}</select></div>
              <div class="field"><label for="vl-praise-text">어떤 일을 했나요?</label>
                <textarea id="vl-praise-text" class="textarea" maxlength="200" placeholder="예: 넘어진 나를 보건실에 데려다줬어요">${esc(vState.praiseText)}</textarea></div>
              <button type="submit" class="btn btn-lavender">칭찬 보내기</button>
            </form>`
      }
      ${p.received.length ? `<h4 style="margin:18px 0 8px;">내가 받은 칭찬</h4><ul class="vl-list">${p.received.map((x) => `<li class="card-soft"><div style="overflow-wrap:anywhere;">${esc(x.text)}</div><div class="small text-muted mt-1">${esc(x.from)} · ${esc(x.date)}</div></li>`).join('')}</ul>` : ''}
    </div>`;
}

export function renderVillageTab(home) {
  const v = home.village;
  if (!v) return '<div class="card text-center"><h3>지금은 마을 짓기를 쉬고 있어요</h3><p class="text-muted">선생님이 다시 열면 여기에 나타나요.</p></div>';
  const c = v.current;
  return `
    <div class="card mb-3 vl-stage">${renderVillageScene(v, treePctOf(home.board))}</div>
    ${v.vote ? `<div class="mb-3">${renderVote(v)}</div>` : ''}
    <div class="grid grid-2" style="align-items:start;">
      <div class="stack">
        <div class="card">
          ${
            c
              ? `<h3 style="margin:0;">🏗️ ${esc(c.name)} 짓는 중 (${c.pct}%)</h3><p class="small text-muted" style="margin:4px 0 12px;">완성하면: <b>${esc(c.perk)}</b></p>${renderProgress(c)}<hr class="vl-line">`
              : v.finished ? '<h3 style="margin:0 0 12px;">🎉 우리 반 마을을 모두 완성했어요!</h3>' : ''
          }
          <h4 style="margin:0 0 8px;">내 재료 주머니</h4>
          ${depositBox(v)}
        </div>
        ${renderEarn(home)}
      </div>
      <div class="stack">
        ${v.buildings.length ? `<div class="card"><h3 style="margin:0 0 10px;">우리가 지은 건물</h3><ul class="vl-list">${[...v.buildings].reverse().map((b) => `
          <li><button type="button" class="vl-built" data-vl-open="${esc(b.id)}">${renderBuilding(b.type, { size: 64 })}<span><b>${esc(b.name)}</b><br><span class="small text-muted">${esc(b.perk)}${b.perkUsedAt ? ' · 누렸어요' : ''}</span></span><span class="small font-bold">꾸미기 ${v.myDecor[b.id].length} / ${DECOR_LIMIT}</span></button></li>`).join('')}</ul></div>` : ''}
        ${renderPraise(home)}
      </div>
    </div>`;
}

function openBuilding(home, id, reload) {
  const v = home.village;
  const b = v.buildings.find((x) => x.id === id);
  if (!b) return;
  const mine = v.myDecor[b.id];
  const left = DECOR_LIMIT - mine.length;
  const modal = openModal(`
    <div class="text-center">${renderBuilding(b.type, { size: 150 })}<h2 style="margin:0;">${esc(b.name)}</h2>
      <p class="text-muted" style="margin:4px 0 0;">${esc(b.completedAt)} 완성 · ${esc(b.perk)}</p></div>
    <h3 style="margin:18px 0 6px;">함께 지은 친구들</h3>
    <p style="margin:0;line-height:1.8;">${b.builders.map(esc).join(', ')}</p>
    <h3 style="margin:18px 0 6px;">건물 앞 꾸미기</h3>
    <p class="small text-muted" style="margin:0 0 10px;">${left ? `${left}개 더 놓을 수 있어요. 지금 ${formatNum(home.student.balance)} 위드가 있어요.` : '이 건물에는 다 놓았어요. 다음 건물도 기대해 주세요!'} 쓴 위드는 우리 반 공동 기금에 모여요.</p>
    <div class="vl-options">${DECOR_ITEMS.map((d) => {
      const short = Math.max(0, d.price - home.student.balance);
      return `<button type="button" class="vl-option" data-vl-decor="${d.id}" ${left && !short ? '' : 'disabled'}>${renderDecorIcon(d.id, 44)}<b>${d.name}</b><span class="small">${short && left ? `${formatNum(short)} 위드 부족` : `${d.price} 위드`}</span></button>`;
    }).join('')}</div>
    <button type="button" class="btn btn-ghost btn-block mt-3" data-vl-close>닫기</button>`);
  modal.querySelector('[data-vl-close]').addEventListener('click', closeModal);
  modal.querySelectorAll('[data-vl-decor]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const item = DECOR_ITEMS.find((d) => d.id === btn.dataset.vlDecor);
      modal.querySelectorAll('[data-vl-decor]').forEach((x) => (x.disabled = true));
      try {
        await api('/api/student/village/decorate', { method: 'POST', body: { buildingId: b.id, itemId: item.id } });
        closeModal();
        showToast(`${item.icon} ${b.name} 꾸미기: ${item.name} 1개를 놓았어요!`, 'mint');
        await reload();
      } catch (err) {
        closeModal();
        showToast(err.message, 'peach');
      }
    })
  );
}

export function bindVillage(container, home, reload) {
  const send = async (btn, path, body, done) => {
    if (btn) btn.disabled = true;
    try {
      done(await api(`/api/student/village/${path}`, { method: 'POST', body }));
      await reload();
    } catch (err) {
      if (btn) btn.disabled = false;
      showToast(err.message, 'peach', 3600);
    }
  };
  container.querySelectorAll('[data-vl-deposit]').forEach((btn) =>
    btn.addEventListener('click', () =>
      send(btn, 'deposit', {}, (r) => {
        const parts = [r.put.brick && `🧱 ${r.put.brick}개`, r.put.glass && `🪟 ${r.put.glass}개`].filter(Boolean).join(', ');
        showToast(r.ready ? '재료가 다 모였어요! 준공식을 기다려요 🎉' : `마을에 ${parts}를 넣었어요!`, 'mint', 3000);
        if (r.ready) launchConfetti();
      })
    )
  );
  container.querySelectorAll('[data-vl-vote]').forEach((btn) => btn.addEventListener('click', () => send(btn, 'vote', { type: btn.dataset.vlVote }, () => showToast('투표했어요!', 'mint'))));
  container.querySelectorAll('[data-vl-open]').forEach((btn) => btn.addEventListener('click', () => openBuilding(home, btn.dataset.vlOpen, reload)));
  const form = container.querySelector('#vl-praise-form');
  if (!form) return;
  const to = form.querySelector('#vl-praise-to');
  const text = form.querySelector('#vl-praise-text');
  to.addEventListener('change', () => (vState.praiseTo = to.value));
  text.addEventListener('input', () => (vState.praiseText = text.value));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    send(form.querySelector('button'), 'praise', { toId: to.value, text: text.value }, () => {
      vState.praiseTo = '';
      vState.praiseText = '';
      showToast('칭찬을 보냈어요. 선생님이 확인하면 친구에게 전달돼요! 💌', 'lavender', 3400);
    });
  });
}

/* ---------- 감정일기 안의 유리 안내 ---------- */

export function renderGlassHint(home) {
  return home.village?.minReason ? `<p class="small" id="glass-hint" aria-live="polite" style="margin:6px 0 0;"></p>` : '';
}

// 쓰는 동안 알려 줘요. 못 받는다고 다그치지 않고, 무엇을 더 쓰면 되는지만 보여 줘요.
export function updateGlassHint(container, home, text, prompts) {
  const el = container.querySelector('#glass-hint');
  if (!el) return;
  if (home.village.today.glass || home.village.glassHeld) {
    el.textContent = '🪟 오늘의 유리를 이미 받았어요.';
    return;
  }
  const min = home.village.minReason;
  const previous = home.diaries.filter((d) => d.date !== home.today).slice(0, 3).map((d) => d.content);
  const r = checkReason(text, { prompts, previous });
  const n = reasonLength(prompts.reduce((t, p) => t.split(p).join(' '), text || ''));
  el.textContent = r.ok ? '🪟 좋아요! 저장하면 유리를 받아요.' : n < min ? `🪟 이유를 ${min}자 이상 쓰면 유리를 받아요. (${n} / ${min})` : `🪟 ${r.message}`;
}

const HELP_QUESTIONS = ['오늘 가장 기억나는 순간은 언제였나요?', '그때 누구와 함께 있었나요?', '무엇을 하고 있을 때 그런 기분이 들었나요?'];

// 저장한 뒤: 단순한 답이면 질문을 보여 주고 이어 쓰게 도와요 (일기는 이미 저장됐어요)
export function askForMore(glass, onWrite) {
  const modal = openModal(`
    <div class="text-center" style="font-size:2.4rem;" aria-hidden="true">🪟</div>
    <h2 class="text-center" style="margin:0;">조금만 더 들려줄래?</h2>
    <p class="text-center text-muted" style="margin:6px 0 14px;">일기는 잘 저장했어요. ${esc(glass.message)} 이어서 쓰면 유리를 받아요.</p>
    <div class="stack" style="gap:8px;">${HELP_QUESTIONS.map((q) => `<div class="card-soft">${esc(q)}</div>`).join('')}</div>
    <div class="flex mt-3" style="gap:8px;"><button type="button" class="btn btn-ghost" style="flex:1;" data-more-later>나중에 쓸게요</button><button type="button" class="btn btn-lavender" style="flex:1;" data-more-write>이어서 쓰기</button></div>`);
  modal.querySelector('[data-more-later]').addEventListener('click', closeModal);
  modal.querySelector('[data-more-write]').addEventListener('click', () => {
    closeModal();
    onWrite();
  });
}
