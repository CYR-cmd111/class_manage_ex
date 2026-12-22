// 선생님 화면 v1.7: 과제 탭의 '🔁 주기적 과제' — 📐 일일수학 출제 설정 · 요일마다 저절로 나오는 과제

import { api, esc, formatNum, formatDateTime } from './api.js';
import { showToast, openModal, closeModal } from './components.js';

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const mState = { mode: 'auto', classId: null, draft: null, open: true };

export function dayText(days) {
  const s = DAY_ORDER.filter((d) => days.includes(d));
  if (s.join() === '1,2,3,4,5') return '평일마다';
  if (s.length === 7) return '날마다';
  return `매주 ${s.map((d) => DAY_LABELS[d]).join('·')}`;
}

/* ---------- 📐 일일수학 ---------- */

// 저장하기 전에 화면이 새로 그려져도 고르던 값이 남도록 draft에 담아 둬요
function draftOf(dash) {
  if (mState.classId !== dash.classroom.id) {
    mState.classId = dash.classroom.id;
    mState.draft = null;
  }
  const s = dash.dailyMath.settings;
  return { ...s, enabled: s.configured ? s.enabled : true, ...mState.draft };
}

export function renderDailyMath(dash) {
  const dm = dash.dailyMath;
  const d = draftOf(dash);
  const s = dm.settings;
  const done = dm.rows.filter((r) => r.completedAt).length;
  const qs = dm.set?.questions || [];
  const units = dm.units[d.grade] || [];
  const isToday = dm.set?.date === dash.today;
  return `
    <section class="card mb-3">
      <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h3 style="margin:0;">📐 일일수학 ${s.enabled ? '<span class="pill pill-mint">학생에게 보여요</span>' : '<span class="pill">꺼져 있어요</span>'}</h3>
          <p class="small text-muted" style="margin:4px 0 0;">학생이 답을 쓰면 바로 채점돼요. 모두 맞히면 보상이 자동으로 들어가요 (하루 한 번).</p>
        </div>
        <div class="flex-wrap" style="gap:6px;">
          ${qs.length ? `<span class="pill pill-lavender">${qs.length}문제</span><span class="pill pill-mint">완료 ${done}/${dm.rows.length}명</span>` : ''}
          <button type="button" class="btn btn-ghost btn-sm" id="dm-toggle" aria-expanded="${mState.open}">${mState.open ? '접기' : '펼치기'}</button>
        </div>
      </div>
      ${
        mState.open
          ? `<div class="split-2 mt-3">
        <div class="card-soft">
          <h4 style="margin:0 0 10px;">출제 설정</h4>
          <div class="dm-seg" role="group" aria-label="출제 방법">
            <button type="button" class="${mState.mode === 'auto' ? 'is-on' : ''}" aria-pressed="${mState.mode === 'auto'}" data-dm-mode="auto">🎲 자동 출제</button>
            <button type="button" class="${mState.mode === 'manual' ? 'is-on' : ''}" aria-pressed="${mState.mode === 'manual'}" data-dm-mode="manual">✍️ 직접 출제</button>
          </div>
          ${mState.mode === 'auto' ? renderAutoForm(d, dm, units) : renderManualForm(qs, dm)}
        </div>
        <div class="card-soft">
          <h4 style="margin:0 0 10px;">${dm.set ? `${isToday ? '오늘의 문제' : '지난 문제'} (${esc(dm.set.date)})` : '오늘의 문제'}</h4>
          ${
            qs.length
              ? `<ol class="dm-list">${qs
                  .map(
                    (q, i) => `<li>
                <div style="min-width:0;">
                  <div class="font-bold">${i + 1}. ${esc(q.q)}</div>
                  <div class="small text-muted">정답 <b>${esc(q.a)}</b>${q.h ? ` · 힌트: ${esc(q.h)}` : ''}</div>
                  <div class="small text-soft">${esc(q.unit || '')}${q.missed ? ` · <b style="color:#c6455d;">첫 답을 틀린 학생 ${q.missed}명</b>` : ''}</div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-dm-del="${esc(q.id)}" aria-label="${i + 1}번 문제 삭제">삭제</button>
              </li>`
                  )
                  .join('')}</ol>`
              : `<p class="small text-muted" style="margin:0;">아직 문제가 없어요. ${mState.mode === 'auto' ? "'지금 새 문제 뽑기'를 누르면 바로 만들어져요." : '왼쪽에서 문제를 적어 추가해 보세요.'}</p>`
          }
        </div>
      </div>
      ${qs.length ? renderProgress(dm, qs.length) : ''}`
          : ''
      }
    </section>`;
}

function renderAutoForm(d, dm, units) {
  const s = dm.settings;
  const check = (name, label) => `<label class="flex small font-bold" style="cursor:pointer;"><input type="checkbox" name="${name}" ${d[name] ? 'checked' : ''} style="width:18px;height:18px;" /> ${label}</label>`;
  return `
    <form id="dm-form" class="stack mt-3">
      <div class="dm-row">
        <div class="field"><label for="dm-grade">학년</label><select id="dm-grade" name="grade" class="select">${[1, 2, 3, 4, 5, 6].map((g) => `<option value="${g}" ${g === Number(d.grade) ? 'selected' : ''}>초등 ${g}학년</option>`).join('')}</select></div>
        <div class="field"><label for="dm-unit">단원</label><select id="dm-unit" name="unit" class="select"><option value="all">모든 단원 섞기</option>${units.map((u) => `<option value="${esc(u.id)}" ${u.id === d.unit ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="dm-count">문제 수 (최대 ${dm.maxCount})</label><input id="dm-count" name="count" type="number" min="1" max="${dm.maxCount}" class="input" value="${esc(d.count)}" required /></div>
        <div class="field"><label for="dm-time">새 문제가 나오는 시각</label><input id="dm-time" name="time" type="time" class="input" value="${esc(d.time)}" required /></div>
        <div class="field"><label for="dm-wid">다 맞히면 (위드)</label><input id="dm-wid" name="rewardWid" type="number" min="0" max="1000" class="input" value="${esc(d.rewardWid)}" required /></div>
        <div class="field"><label for="dm-xp">다 맞히면 (XP)</label><input id="dm-xp" name="rewardXp" type="number" min="0" max="200" class="input" value="${esc(d.rewardXp)}" required /></div>
      </div>
      ${check('enabled', '학생에게 일일수학 보이기')}
      ${check('auto', '매일 자동으로 새 문제 내기')}
      ${check('weekdaysOnly', '주말에는 새 문제를 내지 않기')}
      <div class="flex-wrap" style="gap:8px;">
        <button type="submit" class="btn btn-primary btn-sm">설정 저장</button>
        <button type="button" class="btn btn-mint btn-sm" id="dm-generate">🔄 지금 새 문제 뽑기</button>
      </div>
      <p class="small text-muted" style="margin:0;">${s.enabled && s.auto ? `${s.weekdaysOnly ? '평일' : '매일'} ${esc(s.time)}이 지나 누군가 화면을 열면 새 문제로 바뀌어요.` : '자동 출제가 꺼져 있어요. 문제는 직접 뽑거나 적어 주세요.'}</p>
    </form>`;
}

function renderManualForm(qs, dm) {
  return `
    <form id="dm-manual" class="stack mt-3">
      <div class="field"><label for="dm-q">문제</label><textarea id="dm-q" name="q" class="input" rows="3" maxlength="200" required placeholder="예: 우리 반 24명이 4명씩 모둠을 만들면 모둠은 몇 개인가요?"></textarea></div>
      <div class="field"><label for="dm-a">정답</label><input id="dm-a" name="a" class="input" maxlength="40" required placeholder="예: 6개" /></div>
      <div class="field"><label for="dm-h">힌트 (선택 · 틀린 학생에게만 보여요)</label><input id="dm-h" name="h" class="input" maxlength="200" placeholder="예: 전체를 모둠 사람 수로 나눠요" /></div>
      <button type="submit" class="btn btn-primary btn-sm" ${qs.length >= dm.maxCount && dm.set ? 'title="하루 최대 문제 수를 채웠어요"' : ''}>+ 오늘의 문제에 추가</button>
      <p class="small text-muted" style="margin:0;">'6'처럼 단위를 빼고 써도 정답으로 채점돼요. 분수는 3/4처럼 써요. 직접 쓴 문제만 내려면 자동 출제 설정에서 '매일 자동으로 새 문제 내기'를 꺼 주세요.</p>
    </form>`;
}

function renderProgress(dm, total) {
  return `
    <h4 style="margin:18px 0 8px;">학생별 풀이 현황</h4>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>학생</th><th>맞힌 문제</th><th>한 번에 맞힘</th><th>받은 보상</th><th>완료 시각</th></tr></thead>
        <tbody>${dm.rows
          .map(
            (r) => `<tr><td class="font-bold">${r.number}번 ${esc(r.name)}</td><td>${r.solved} / ${total}</td><td>${r.firstTry}</td><td>${r.rewardWid ? `+${formatNum(r.rewardWid)} 위드` : '-'}</td><td class="small">${r.completedAt ? formatDateTime(r.completedAt) : '<span class="text-soft">푸는 중이거나 시작 전</span>'}</td></tr>`
          )
          .join('')}</tbody>
      </table>
    </div>`;
}

export function bindDailyMath(container, dash, reload) {
  const url = `/api/teacher/classrooms/${dash.classroom.id}/daily-math`;
  const run = async (fn, msg) => {
    try {
      await fn();
      if (msg) showToast(msg, 'mint');
      document.activeElement?.blur?.();
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  };
  container.querySelector('#dm-toggle')?.addEventListener('click', () => {
    mState.open = !mState.open;
    reload();
  });
  container.querySelectorAll('[data-dm-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      mState.mode = b.getAttribute('data-dm-mode');
      reload();
    })
  );

  const form = container.querySelector('#dm-form');
  if (form) {
    const read = () => ({
      grade: Number(form.grade.value),
      unit: form.unit.value,
      count: form.count.value,
      time: form.time.value,
      rewardWid: form.rewardWid.value,
      rewardXp: form.rewardXp.value,
      enabled: form.enabled.checked,
      auto: form.auto.checked,
      weekdaysOnly: form.weekdaysOnly.checked,
    });
    form.addEventListener('input', () => (mState.draft = read()));
    form.grade.addEventListener('change', () => {
      // 학년을 바꾸면 단원 목록만 바꿔 끼워요
      form.unit.innerHTML = `<option value="all">모든 단원 섞기</option>${(dash.dailyMath.units[form.grade.value] || []).map((u) => `<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('')}`;
      mState.draft = read();
    });
    const save = async () => {
      await api(url, { method: 'PATCH', body: read() });
      mState.draft = null;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      run(save, '일일수학 설정을 저장했어요.');
    });
    container.querySelector('#dm-generate').addEventListener('click', () => {
      if (!form.reportValidity()) return;
      const set = dash.dailyMath.set;
      if (set?.date === dash.today && set.questions.length && !confirm('오늘의 문제를 모두 새 문제로 바꿀까요?\n학생들이 풀던 내용은 사라지고, 이미 받은 보상은 그대로 남아요.')) return;
      run(async () => {
        await save();
        await api(`${url}/generate`, { method: 'POST', body: {} });
      }, '새 문제를 뽑았어요!');
    });
  }

  container.querySelector('#dm-manual')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    run(async () => {
      // 처음 쓰는 반이면 학생에게 보이도록 켜 줘요 (이미 끈 반은 그대로)
      if (!dash.dailyMath.settings.configured) await api(url, { method: 'PATCH', body: { enabled: true, auto: false } });
      await api(`${url}/questions`, { method: 'POST', body: { q: f.q.value, a: f.a.value, h: f.h.value } });
    }, '문제를 추가했어요.');
  });
  container.querySelectorAll('[data-dm-del]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!confirm('이 문제를 지울까요?')) return;
      run(() => api(`${url}/questions/${b.getAttribute('data-dm-del')}`, { method: 'DELETE' }), '문제를 지웠어요.');
    })
  );
}

/* ---------- 🔁 요일마다 나오는 과제 ---------- */

export function openRecurringEditor(dash, task, reload) {
  const v = task || { title: '', description: '', days: [1, 2, 3, 4, 5], rewardWid: 10, rewardXp: 5, needsSubmit: true };
  const m = openModal(`
    <h3 style="margin:0 0 12px;">${task ? '주기적 과제 수정' : '+ 주기적 과제 만들기'}</h3>
    <form id="rec-form" class="stack">
      <div class="field"><label for="rec-title">과제 이름</label><input id="rec-title" name="title" class="input" maxlength="40" required value="${esc(v.title)}" placeholder="예: 아침 독서 10분" /></div>
      <div class="field"><label for="rec-desc">설명 (선택)</label><textarea id="rec-desc" name="description" class="input" rows="2" maxlength="300">${esc(v.description)}</textarea></div>
      <fieldset class="dm-days"><legend>과제가 나오는 요일</legend>
        ${DAY_ORDER.map((d) => `<label><input type="checkbox" name="day" value="${d}" ${v.days.includes(d) ? 'checked' : ''} /><span>${DAY_LABELS[d]}</span></label>`).join('')}
      </fieldset>
      <div class="grid grid-2">
        <div class="field"><label for="rec-wid">할 때마다 보상 (위드)</label><input id="rec-wid" name="rewardWid" type="number" min="0" max="1000" class="input" value="${v.rewardWid}" /></div>
        <div class="field"><label for="rec-xp">할 때마다 보상 (XP)</label><input id="rec-xp" name="rewardXp" type="number" min="0" max="200" class="input" value="${v.rewardXp}" /></div>
      </div>
      <label class="flex small font-bold" style="cursor:pointer;"><input type="checkbox" name="needsSubmit" ${v.needsSubmit !== false ? 'checked' : ''} style="width:18px;height:18px;" /> 학생이 화면에서 '제출'을 눌러야 해요 (끄면 선생님·담당자가 완료 체크만)</label>
      <div class="flex-between">
        <button type="button" class="btn btn-ghost" data-close>취소</button>
        <button type="submit" class="btn btn-primary">${task ? '저장' : '만들기'}</button>
      </div>
    </form>
  `);
  m.querySelector('[data-close]').addEventListener('click', closeModal);
  m.querySelector('#rec-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = {
      title: f.title.value.trim(),
      description: f.description.value.trim(),
      days: [...f.querySelectorAll('[name="day"]:checked')].map((c) => Number(c.value)),
      rewardWid: Number(f.rewardWid.value || 0),
      rewardXp: Number(f.rewardXp.value || 0),
      needsSubmit: f.needsSubmit.checked,
    };
    try {
      if (task) await api(`/api/teacher/recurring-tasks/${task.id}`, { method: 'PATCH', body });
      else await api(`/api/teacher/classrooms/${dash.classroom.id}/recurring-tasks`, { method: 'POST', body });
      closeModal();
      showToast(task ? '주기적 과제를 고쳤어요.' : `${dayText(body.days)} 과제가 저절로 나와요!`, 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}

export function bindRecurring(container, dash, reload) {
  const find = (id) => dash.recurringTasks.find((t) => t.id === id);
  container.querySelector('#add-rec-btn')?.addEventListener('click', () => openRecurringEditor(dash, null, reload));
  container.querySelectorAll('[data-rec-edit]').forEach((b) => b.addEventListener('click', () => openRecurringEditor(dash, find(b.getAttribute('data-rec-edit')), reload)));
  const send = async (id, opts, msg) => {
    try {
      await api(`/api/teacher/recurring-tasks/${id}`, opts);
      showToast(msg, 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  };
  container.querySelectorAll('[data-rec-active]').forEach((b) =>
    b.addEventListener('click', () => {
      const on = b.getAttribute('data-next') === 'on';
      send(b.getAttribute('data-rec-active'), { method: 'PATCH', body: { active: on } }, on ? '다시 시작했어요.' : '잠시 쉬어요. 다시 시작할 때까지 새 과제가 나오지 않아요.');
    })
  );
  container.querySelectorAll('[data-rec-del]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!confirm('이 주기적 과제를 지울까요? 앞으로 나오지 않아요. 이미 받은 보상은 그대로 남아요.')) return;
      send(b.getAttribute('data-rec-del'), { method: 'DELETE' }, '주기적 과제를 지웠어요.');
    })
  );
}
