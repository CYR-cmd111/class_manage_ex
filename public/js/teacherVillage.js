// 선생님 화면 v1.9: '🏘️ 마을 짓기' 탭 (규칙은 village.js)

import { api, esc, formatNum } from './api.js';
import { showToast, openModal, closeModal, launchConfetti } from './components.js';
import { renderVillageScene, renderBuilding } from './villageArt.js';
import { renderProgress } from './studentVillage.js';

export function villagePending(dash) {
  const v = dash.village;
  return v?.enabled ? v.pendingPraises.length + (v.current?.ready ? 1 : 0) : 0;
}

export function renderEffortBadge(d) {
  if (!d.effort || d.effort === 'ok') return '';
  return `<span class="pill pill-butter" title="마을 짓기 유리를 받지 못한 일기예요. 학생에게는 '조금만 더 들려줄래?'라고 물었어요.">🪟 이유가 짧거나 단순해요</span>`;
}

function renderNow(v) {
  const c = v.current;
  if (c) {
    return `
      <div class="card">
        <div class="flex-between" style="gap:12px;">
          <div style="min-width:0;"><h3 style="margin:0;">🏗️ ${esc(c.name)} 짓는 중 (${c.pct}%)</h3><p class="small text-muted" style="margin:4px 0 0;">완성하면: <b>${esc(c.perk)}</b></p></div>
          ${renderBuilding(c.type, { pct: c.pct, size: 84 })}
        </div>
        ${renderProgress(c)}
        <button type="button" class="btn btn-primary btn-block mt-3" id="vl-complete" ${c.ready ? '' : 'disabled'}>${c.ready ? '🎉 준공식 열기' : '재료가 다 모이면 준공식을 열 수 있어요'}</button>
        <form id="vl-need-form" class="flex-wrap mt-3" style="align-items:flex-end;gap:8px;">
          <div class="field" style="width:190px;"><label for="vl-need">필요한 벽돌·유리 (각각)</label><input id="vl-need" type="number" min="1" max="2000" class="input" value="${c.need}" /></div>
          <button type="submit" class="btn btn-ghost btn-sm">양 바꾸기</button>
        </form>
      </div>`;
  }
  if (v.vote) {
    const count = Object.fromEntries(v.tally.map((t) => [t.type, t.count]));
    return `
      <div class="card">
        <h3 style="margin:0;">🗳️ 다음 건물 투표 중</h3>
        <p class="small text-muted" style="margin:4px 0 12px;">${v.vote.voted} / ${v.vote.total}명 참여. 누가 무엇을 골랐는지는 선생님에게도 보이지 않아요.</p>
        <div class="vl-options">${v.vote.options.map((o) => `<div class="vl-option" style="cursor:default;">${renderBuilding(o.type, { size: 84 })}<b>${esc(o.name)}</b><span class="font-bold">${count[o.type]}표</span></div>`).join('')}</div>
        <div class="flex-wrap mt-3" style="gap:8px;"><button type="button" class="btn btn-primary" id="vl-vote-close">투표 마감하고 짓기 시작</button><button type="button" class="btn btn-ghost" id="vl-vote-edit">후보 바꾸기</button></div>
      </div>`;
  }
  return '<div class="card"><h3 style="margin:0;">🎉 준비된 건물을 모두 지었어요!</h3><p class="text-muted" style="margin:6px 0 0;">학생들은 완성된 건물을 계속 꾸밀 수 있어요.</p></div>';
}

function renderPraises(v) {
  return `
    <div class="card">
      <h3 style="margin:0;">💌 확인할 친구 칭찬 ${v.pendingPraises.length ? `<span class="tab-dot">${v.pendingPraises.length}</span>` : ''}</h3>
      <p class="small text-muted" style="margin:4px 0 12px;">전달하면 친구가 읽을 수 있고, 쓴 학생은 ✨ 만능 재료를 받아요.</p>
      ${
        v.pendingPraises.length
          ? `<ul class="vl-list">${v.pendingPraises.map((p) => `
            <li class="card-soft"><div class="small font-bold">${p.from.number}번 ${esc(p.from.name)} → ${p.to.number}번 ${esc(p.to.name)} <span class="text-muted">${esc(p.date)}</span></div>
              <p style="margin:6px 0 10px;overflow-wrap:anywhere;">${esc(p.text)}</p>
              <div class="flex" style="gap:8px;"><button type="button" class="btn btn-mint btn-sm" data-vl-praise="${esc(p.id)}" data-act="approve">전달하기</button><button type="button" class="btn btn-ghost btn-sm" data-vl-praise="${esc(p.id)}" data-act="reject">돌려보내기</button></div></li>`).join('')}</ul>`
          : '<p class="text-muted" style="margin:0;">기다리는 칭찬이 없어요.</p>'
      }
    </div>`;
}

function renderBuilt(v) {
  if (!v.buildings.length) return '';
  return `
    <div class="card"><h3 style="margin:0 0 10px;">🎁 완성한 건물의 혜택</h3>
      <ul class="vl-list">${v.buildings.map((b) => `
        <li class="list-row"><div class="flex" style="gap:10px;min-width:0;">${renderBuilding(b.type, { size: 52 })}<div style="min-width:0;"><b>${esc(b.name)}</b><div class="small text-muted">${esc(b.perk)}${b.perkUsedAt ? ` · ${esc(b.perkUsedAt)} 사용` : ''}</div></div></div>
        <button type="button" class="btn ${b.perkUsedAt ? 'btn-ghost' : 'btn-butter'} btn-sm" data-vl-perk="${esc(b.id)}" data-used="${b.perkUsedAt ? '' : '1'}">${b.perkUsedAt ? '사용 취소' : '사용했어요'}</button></li>`).join('')}</ul>
    </div>`;
}

function renderStudents(v) {
  return `
    <div class="card">
      <h3 style="margin:0;">🔒 학생별 참여 (선생님만)</h3>
      <p class="small text-muted" style="margin:4px 0 12px;">최근 2주 기록이에요. '유리 보류'를 켜면 그 학생의 유리를 모아 두었다가, 끌 때 한꺼번에 줘요.</p>
      <div class="table-wrap" style="overflow-x:auto;"><table class="data-table">
        <thead><tr><th>학생</th><th>얻은 재료</th><th>안 넣은 재료</th><th>단순한 일기</th><th>친구 칭찬</th><th>유리 보류</th></tr></thead>
        <tbody>${v.rows.map((r) => `
          <tr><td class="font-bold" style="white-space:nowrap;">${r.number}번 ${esc(r.name)}</td><td>${r.earned}개</td><td>${r.bag}개</td>
          <td>${r.vague ? `<b>${r.vague}</b> / ${r.diaries}편` : r.diaries ? `0 / ${r.diaries}편` : '-'}</td>
          <td>${r.praised ? '받음' : '<span class="pill pill-butter">한 달 동안 없음</span>'}</td>
          <td><button type="button" class="btn ${r.hold ? 'btn-butter' : 'btn-ghost'} btn-sm" aria-pressed="${r.hold}" data-vl-hold="${esc(r.studentId)}" data-hold="${r.hold ? '' : '1'}">${r.hold ? `보류 중${r.held ? ` (${r.held}개)` : ''} · 풀기` : '보류'}</button></td></tr>`).join('')}</tbody>
      </table></div>
    </div>`;
}

export function renderVillageAdmin(dash) {
  const v = dash.village;
  const treePct = Math.min(100, Math.round((dash.summary.totalClassXp / (dash.classroom.missionGoalXp || 1000)) * 100));
  return `
    <div class="flex-between mb-3" style="flex-wrap:wrap;gap:10px;">
      <div><h2 style="margin:0;">🏘️ 마을 짓기</h2><p class="small text-muted" style="margin:4px 0 0;">역할·일기·과제·칭찬으로 재료를 모아 우리 반 마을을 함께 지어요. 짓는 데는 위드가 들지 않아요.</p></div>
      <div class="flex" style="gap:8px;"><button type="button" class="btn btn-ghost btn-sm" id="vl-catalog">건물 이름·혜택 고치기</button><button type="button" class="btn btn-ghost btn-sm" id="vl-toggle">${v.enabled ? '마을 짓기 쉬기' : '다시 열기'}</button></div>
    </div>
    ${v.enabled ? '' : '<div class="notice-banner mb-3"><span>⏸️</span><span>지금은 쉬는 중이에요. 학생 화면에 보이지 않고 재료도 쌓이지 않아요.</span></div>'}
    <div class="grid grid-2 mb-3" style="align-items:start;">
      <div class="stack"><div class="card vl-stage">${renderVillageScene(v, treePct, { labels: true })}</div>${renderBuilt(v)}</div>
      <div class="stack">${renderNow(v)}${renderPraises(v)}</div>
    </div>
    ${renderStudents(v)}`;
}

export function bindVillageAdmin(container, dash, refresh) {
  const v = dash.village;
  const on = (sel, fn) => container.querySelectorAll(sel).forEach((el) => el.addEventListener('click', () => fn(el)));
  const send = async (el, action, body, msg) => {
    if (el) el.disabled = true;
    try {
      await api(`/api/teacher/classrooms/${dash.classroom.id}/village/${action}`, { method: 'POST', body });
      if (msg) showToast(msg, 'mint', 3000);
      await refresh();
      return true;
    } catch (err) {
      if (el) el.disabled = false;
      showToast(err.message, 'peach', 3600);
      return false;
    }
  };
  on('#vl-toggle', (el) => send(el, 'settings', { enabled: !v.enabled }, v.enabled ? '마을 짓기를 쉬어요. 모은 재료는 그대로예요.' : '마을 짓기를 다시 열었어요!'));
  on('#vl-complete', async (el) => {
    if (await send(el, 'complete', {}, `${v.current.name} 완성! 🎉`)) launchConfetti();
  });
  on('[data-vl-praise]', (el) => send(el, 'praise', { praiseId: el.dataset.vlPraise, action: el.dataset.act }, el.dataset.act === 'approve' ? '칭찬을 전달했어요.' : '칭찬을 돌려보냈어요.'));
  on('[data-vl-perk]', (el) => send(el, 'perk', { buildingId: el.dataset.vlPerk, used: Boolean(el.dataset.used) }));
  on('[data-vl-hold]', (el) => send(el, 'hold', { studentId: el.dataset.vlHold, hold: Boolean(el.dataset.hold) }, el.dataset.hold ? '새로 얻는 유리를 보류해요.' : '모아 둔 유리를 돌려줬어요.'));
  on('#vl-catalog', () => openCatalog(v, send));
  on('#vl-vote-edit', () => openCandidates(v, send));
  on('#vl-vote-close', (el) => {
    const top = Math.max(...v.tally.map((t) => t.count));
    const tied = v.tally.filter((t) => t.count === top).map((t) => t.type);
    if (tied.length === 1) return send(el, 'vote-close', {}, '다음 건물을 짓기 시작해요!');
    const modal = openModal(`
      <h2 style="margin:0;">${top ? '동점이에요' : '아직 투표한 학생이 없어요'}</h2><p class="text-muted" style="margin:6px 0 14px;">지을 건물을 골라 주세요.</p>
      <div class="vl-options">${v.vote.options.filter((o) => tied.includes(o.type)).map((o) => `<button type="button" class="vl-option" data-pick="${o.type}">${renderBuilding(o.type, { size: 84 })}<b>${esc(o.name)}</b></button>`).join('')}</div>`);
    modal.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
      closeModal();
      send(null, 'vote-close', { type: b.dataset.pick }, '다음 건물을 짓기 시작해요!');
    }));
  });
  container.querySelector('#vl-need-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    send(e.target.querySelector('button'), 'settings', { need: Number(e.target.querySelector('#vl-need').value) }, '필요한 양을 바꿨어요.');
  });
}

function openCandidates(v, send) {
  const list = v.catalog.filter((c) => c.state === 'none');
  const modal = openModal(`
    <h2 style="margin:0;">투표 후보 고르기</h2><p class="text-muted" style="margin:6px 0 14px;">2~4개를 골라요. 후보를 바꾸면 지금까지의 표는 지워지고 처음부터 다시 투표해요.</p>
    <form class="stack" style="gap:8px;">${list.map((c) => `<label class="help-check-box"><input type="checkbox" name="opt" value="${c.type}" ${v.vote.options.some((o) => o.type === c.type) ? 'checked' : ''} /><span>${c.icon} ${esc(c.name)} · ${esc(c.perk)}</span></label>`).join('')}
    <button type="submit" class="btn btn-primary mt-2">이 후보로 다시 투표</button></form>`);
  modal.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const options = [...e.target.querySelectorAll('[name=opt]:checked')].map((x) => x.value);
    if (await send(null, 'vote-open', { options }, '새 후보로 투표를 시작했어요.')) closeModal();
  });
}

function openCatalog(v, send) {
  const modal = openModal(`
    <h2 style="margin:0;">건물 이름·혜택 고치기</h2><p class="text-muted" style="margin:6px 0 14px;">우리 반에 맞는 혜택으로 바꿔 보세요.</p>
    <div class="field"><label for="vl-cat-type">건물</label><select id="vl-cat-type" class="select">${v.catalog.map((c) => `<option value="${c.type}">${c.icon} ${esc(c.name)}${c.state === 'done' ? ' (완성)' : c.state === 'building' ? ' (짓는 중)' : ''}</option>`).join('')}</select></div>
    <form class="stack mt-2"><div class="field"><label for="vl-cat-name">이름</label><input id="vl-cat-name" class="input" maxlength="12" /></div>
    <div class="field"><label for="vl-cat-perk">완성 혜택</label><input id="vl-cat-perk" class="input" maxlength="40" /></div><button type="submit" class="btn btn-primary">저장</button></form>`);
  const type = modal.querySelector('#vl-cat-type');
  const name = modal.querySelector('#vl-cat-name');
  const perk = modal.querySelector('#vl-cat-perk');
  const fill = () => {
    const c = v.catalog.find((x) => x.type === type.value);
    name.value = c.name;
    perk.value = c.perk;
  };
  type.addEventListener('change', fill);
  fill();
  modal.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await send(null, 'settings', { type: type.value, name: name.value, perk: perk.value }, '건물 정보를 저장했어요.')) closeModal();
  });
}
