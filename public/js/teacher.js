// 교사 관리 센터: 학급 생성(학년군 저/중/고 선택), 명부, 경제/1인1역/상점/은행, 감정일기, 설정, 백업

import { api, esc, formatNum, formatDateTime, connectEvents, disconnectEvents } from './api.js';
import { renderAvatarSvg, renderVillageTree, renderWithCoin } from './avatars.js';
import { showToast, openModal, closeModal, copyText, setGradeBandTheme, txTypeLabel } from './components.js';

let tState = {
  teacher: null,
  presets: null,
  classrooms: [],
  activeClassroomId: null,
  dashboard: null,
  tab: 'home', // home | students | economy | diaries | settings
  econSub: 'roles', // roles | settle | reward | shop
  diaryFilterDate: '',
  diaryFilterStudent: '',
  checkDraft: {}, // studentId -> 'done'|'missed'|'absent'
  checkDate: '',
  selectedRewardStudents: new Set(),
  lanIp: null,
  port: 3000,
};

export async function renderTeacherPortal(container, { teacher, presets, onLogout, onOpenBoard }) {
  tState.teacher = teacher;
  tState.presets = presets;
  const listRes = await api('/api/teacher/classrooms');
  tState.classrooms = listRes.classrooms || [];
  tState.lanIp = listRes.lanIp;
  tState.port = listRes.port || 3000;

  if (!tState.activeClassroomId && tState.classrooms.length) {
    tState.activeClassroomId = tState.classrooms[0].id;
  }

  const paint = async () => {
    if (!tState.activeClassroomId || !tState.classrooms.some((c) => c.id === tState.activeClassroomId)) {
      setGradeBandTheme('mid');
      paintClassPicker(container, onLogout, paint);
      return;
    }
    const dash = await api(`/api/teacher/classrooms/${tState.activeClassroomId}/dashboard`);
    tState.dashboard = dash;
    tState.lanIp = dash.lanIp;
    tState.port = dash.port || 3000;
    if (!tState.checkDate) tState.checkDate = dash.today;
    setGradeBandTheme(dash.classroom.gradeBand);

    // Sync checkDraft for active date
    tState.checkDraft = {};
    dash.students
      .filter((s) => s.status === 'active')
      .forEach((s) => {
        const found = dash.todayRoleChecks.find((c) => c.studentId === s.id);
        tState.checkDraft[s.id] = found ? found.status : 'done';
      });

    connectEvents({ classroomId: dash.classroom.id }, (msg) => {
      if (['shop_updated', 'diary_updated', 'economy_updated', 'roles_updated', 'students_updated'].includes(msg.eventType)) {
        // Silent refresh when not typing inside an input/textarea
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (document.getElementById('wv-modal-backdrop')) return;
        paintDashboard(container, onLogout, onOpenBoard, paint, true);
      }
    });

    paintDashboard(container, onLogout, onOpenBoard, paint);
  };

  await paint();
}

function getStudentJoinUrl(classCode) {
  const host = tState.lanIp && location.hostname === 'localhost' ? `${tState.lanIp}:${tState.port}` : location.host;
  return `${location.protocol}//${host}/c/${classCode}`;
}

function paintClassPicker(container, onLogout, refreshAll) {
  const gradePresets = tState.presets.gradePresets;
  container.innerHTML = `
    <div class="container">
      <div class="topbar">
        <div class="brand-mark">
          <div class="brand-mark-badge">🏡</div>
          <span>위드 빌리지 · 선생님 센터</span>
        </div>
        <div class="flex">
          <span class="pill pill-peach">👩‍🏫 ${esc(tState.teacher.name)}</span>
          <button class="btn btn-ghost btn-sm" id="t-logout-btn">로그아웃</button>
        </div>
      </div>

      <div class="flex-between mb-3">
        <div>
          <h1 style="margin:0;font-size:1.7rem;">내 학급 마을</h1>
          <p class="text-muted small" style="margin:4px 0 0;">학급을 선택하거나 대상 학년군(초등 저·중·고)을 골라 새 마을을 열어보세요.</p>
        </div>
        <button class="btn btn-primary" id="open-create-class-btn">✨ 새 학급 만들기</button>
      </div>

      <div class="grid grid-2">
        ${tState.classrooms
          .map((c) => {
            const p = gradePresets[c.gradeBand] || gradePresets.mid;
            return `
            <div class="card" style="cursor:pointer;" data-open-class="${esc(c.id)}">
              <div class="flex-between">
                <span class="pill pill-mint">${p.icon} ${esc(p.label)}</span>
                <span class="pill pill-butter">코드: ${esc(c.classCode)}</span>
              </div>
              <h2 style="margin:14px 0 6px;">${esc(c.className)}</h2>
              <div class="flex-wrap text-muted small">
                <span>👧 학생 ${c.studentCount}명</span>
                <span>· 대기 요청 ${c.pendingPurchases}건</span>
                ${c.attentionCount > 0 ? `<span class="pill pill-rose">💛 관심 필요 ${c.attentionCount}</span>` : ''}
              </div>
              <div class="mt-3 flex-between">
                <span class="small font-bold" style="color:var(--mint-dark);">화폐: ${esc(c.currencyName)}</span>
                <button class="btn btn-primary btn-sm">들어가기 →</button>
              </div>
            </div>
          `;
          })
          .join('')}
        ${!tState.classrooms.length ? `<div class="card text-center"><p class="text-muted">아직 만든 학급이 없어요. <b>새 학급 만들기</b>로 첫 마을을 만들어 보세요!</p></div>` : ''}
      </div>
    </div>
  `;

  container.querySelector('#t-logout-btn')?.addEventListener('click', () => {
    disconnectEvents();
    onLogout();
  });
  container.querySelector('#open-create-class-btn')?.addEventListener('click', () => openCreateClassModal(refreshAll));
  container.querySelectorAll('[data-open-class]').forEach((el) => {
    el.addEventListener('click', () => {
      tState.activeClassroomId = el.getAttribute('data-open-class');
      tState.tab = 'home';
      refreshAll();
    });
  });
}

function openCreateClassModal(onCreated) {
  const gradePresets = tState.presets.gradePresets;
  let selectedBand = 'mid';

  const modal = openModal(
    `
    <h2 style="margin:0 0 6px;">✨ 새 학급 마을 만들기</h2>
    <p class="text-muted small" style="margin:0 0 18px;">대상 학년을 고르면 UI 크기·경제 용어·감정일기 구성이 수준에 맞게 자동 설정돼요!</p>
    <form id="create-class-form" class="stack">
      <div class="field">
        <label>1. 대상 학년군 선택</label>
        <div class="grade-grid" id="grade-band-picker">
          ${['low', 'mid', 'high']
            .map((band) => {
              const p = gradePresets[band];
              return `
              <button type="button" class="grade-card ${band === selectedBand ? 'selected' : ''}" data-band="${band}">
                <div style="font-size:1.5rem;">${p.icon}</div>
                <div style="font-weight:900;margin-top:4px;">${esc(p.badge)}</div>
                <div class="text-muted" style="font-size:0.78rem;margin-top:4px;">${esc(p.description)}</div>
              </button>
            `;
            })
            .join('')}
        </div>
      </div>

      <div class="grid grid-2">
        <div class="field">
          <label for="cls-name-input">2. 학급 이름</label>
          <input id="cls-name-input" class="input" placeholder="예: 2학년 1반 새싹 마을" required />
        </div>
        <div class="field">
          <label for="cls-code-input">학급 코드 (선택, 영문/숫자)</label>
          <input id="cls-code-input" class="input" placeholder="예: with-2-1" />
        </div>
      </div>

      <div class="field">
        <label for="cls-roster-input">3. 학생 명단 한 번에 등록 (선택)</label>
        <textarea id="cls-roster-input" class="textarea" placeholder="한 줄에 한 명씩: 번호 이름 [4자리비밀번호]&#10;예)&#10;1 김하율 1234&#10;2 박서준 1234&#10;3 이지안"></textarea>
        <span class="small text-soft">비밀번호를 비워두면 기본 <b>1234</b>(4자리 숫자)로 등록돼요. 나중에도 추가/수정할 수 있어요.</span>
      </div>

      <div class="flex-between mt-1">
        <button type="button" class="btn btn-ghost" id="cancel-create-cls">닫기</button>
        <button type="submit" class="btn btn-primary">🏡 학급 마을 만들기</button>
      </div>
    </form>
  `,
    { wide: true }
  );

  modal.querySelectorAll('[data-band]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedBand = btn.getAttribute('data-band');
      modal.querySelectorAll('[data-band]').forEach((b) => b.classList.toggle('selected', b === btn));
    });
  });
  modal.querySelector('#cancel-create-cls')?.addEventListener('click', closeModal);
  modal.querySelector('#create-class-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/teacher/classrooms', {
        method: 'POST',
        body: {
          className: modal.querySelector('#cls-name-input').value.trim(),
          classCode: modal.querySelector('#cls-code-input').value.trim(),
          gradeBand: selectedBand,
          rosterText: modal.querySelector('#cls-roster-input').value,
        },
      });
      closeModal();
      tState.classrooms.push(res.classroom);
      tState.activeClassroomId = res.classroom.id;
      tState.tab = 'home';
      showToast(`'${res.classroom.className}' 마을이 열렸어요! (학생 ${res.addedStudents}명 등록)`, 'mint', 3400);
      await onCreated();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}

async function paintDashboard(container, onLogout, onOpenBoard, refreshAll, soft = false) {
  if (soft) {
    try {
      tState.dashboard = await api(`/api/teacher/classrooms/${tState.activeClassroomId}/dashboard`);
    } catch {
      return;
    }
  }
  const dash = tState.dashboard;
  const cls = dash.classroom;
  const preset = tState.presets.gradePresets[cls.gradeBand] || tState.presets.gradePresets.mid;
  const pendingCount = dash.summary.pendingPurchases;
  const alertCount = dash.attentionAlerts.length;
  const joinUrl = getStudentJoinUrl(cls.classCode);

  let bodyHtml = '';
  if (tState.tab === 'home') bodyHtml = renderHomeTab(dash, preset, joinUrl);
  else if (tState.tab === 'students') bodyHtml = renderStudentsTab(dash, preset);
  else if (tState.tab === 'economy') bodyHtml = renderEconomyTab(dash, preset);
  else if (tState.tab === 'diaries') bodyHtml = renderDiariesTab(dash, preset);
  else if (tState.tab === 'settings') bodyHtml = renderSettingsTab(dash, preset);

  container.innerHTML = `
    <div class="container">
      <div class="topbar">
        <div class="brand-mark" id="t-back-classes" title="학급 목록으로">
          <div class="brand-mark-badge">🏡</div>
          <div>
            <div style="line-height:1.1;">${esc(cls.className)}</div>
            <div class="small text-muted" style="font-size:0.76rem;font-weight:700;">${preset.icon} ${esc(preset.label)} · 화폐: 위드</div>
          </div>
        </div>
        <div class="flex-wrap">
          <button type="button" class="code-pill" id="copy-code-btn" title="학생 접속 주소 복사">
            🔗 코드: ${esc(cls.classCode)}
          </button>
          <button type="button" class="btn btn-mint btn-sm" id="open-board-btn">📺 전자칠판 모드</button>
          <button type="button" class="btn btn-ghost btn-sm" id="switch-class-btn">학급 전환</button>
          <button type="button" class="btn btn-ghost btn-sm" id="t-logout-btn">로그아웃</button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${tState.tab === 'home' ? 'active' : ''}" data-tab="home">
          🏠 대시보드 ${alertCount ? `<span class="tab-dot">${alertCount}</span>` : ''}
        </button>
        <button class="tab-btn ${tState.tab === 'students' ? 'active' : ''}" data-tab="students">
          👧 학생 관리 (${dash.summary.activeCount})
        </button>
        <button class="tab-btn ${tState.tab === 'economy' ? 'active' : ''}" data-tab="economy">
          💰 경제·1인1역 ${pendingCount ? `<span class="tab-dot">${pendingCount}</span>` : ''}
        </button>
        <button class="tab-btn ${tState.tab === 'diaries' ? 'active' : ''}" data-tab="diaries">
          💜 감정일기 (${dash.summary.todayDiaryCount}/${dash.summary.activeCount})
        </button>
        <button class="tab-btn ${tState.tab === 'settings' ? 'active' : ''}" data-tab="settings">
          ⚙️ 학급 설정
        </button>
      </div>

      <div id="t-tab-body">${bodyHtml}</div>
    </div>
  `;

  // Top bar listeners
  container.querySelector('#copy-code-btn')?.addEventListener('click', () => {
    copyText(joinUrl, `학생 접속 링크 복사 완료! (${cls.classCode})`);
  });
  container.querySelector('#open-board-btn')?.addEventListener('click', () => onOpenBoard(cls.classCode));
  container.querySelector('#switch-class-btn')?.addEventListener('click', async () => {
    const lr = await api('/api/teacher/classrooms');
    tState.classrooms = lr.classrooms;
    tState.activeClassroomId = null;
    disconnectEvents();
    paintClassPicker(container, onLogout, refreshAll);
  });
  container.querySelector('#t-back-classes')?.addEventListener('click', async () => {
    const lr = await api('/api/teacher/classrooms');
    tState.classrooms = lr.classrooms;
    tState.activeClassroomId = null;
    disconnectEvents();
    paintClassPicker(container, onLogout, refreshAll);
  });
  container.querySelector('#t-logout-btn')?.addEventListener('click', () => {
    disconnectEvents();
    onLogout();
  });
  container.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tState.tab = btn.getAttribute('data-tab');
      paintDashboard(container, onLogout, onOpenBoard, refreshAll);
    });
  });

  bindTabListeners(container, dash, preset, () => paintDashboard(container, onLogout, onOpenBoard, refreshAll, true));
}

function renderHomeTab(dash, preset, joinUrl) {
  const cls = dash.classroom;
  const active = Math.max(1, dash.summary.activeCount);
  const rolePct = Math.round((dash.summary.todayDoneCount / active) * 100);
  const diaryPct = Math.round((dash.summary.todayDiaryCount / active) * 100);
  const treePct = Math.min(100, Math.round((dash.summary.totalClassXp / (cls.missionGoalXp || 1000)) * 100));
  const fundPct = Math.min(100, Math.round(((cls.classFund || 0) / (cls.classFundGoal || 500)) * 100));

  return `
    <div class="grid grid-4 mb-3">
      <div class="kpi-card">
        <div class="kpi-icon" style="background:var(--mint-soft);">✅</div>
        <div class="kpi-value">${dash.summary.todayDoneCount} / ${dash.summary.activeCount}</div>
        <div class="kpi-label">오늘 1인 1역 수행 (${rolePct}%)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:var(--lavender-soft);">💜</div>
        <div class="kpi-value">${dash.summary.todayDiaryCount} / ${dash.summary.activeCount}</div>
        <div class="kpi-label">오늘 감정일기 제출 (${diaryPct}%)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:var(--peach-soft);">🛍️</div>
        <div class="kpi-value">${dash.summary.pendingPurchases}건</div>
        <div class="kpi-label">상점 구매 승인 대기</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:var(--butter-soft);">${renderWithCoin(26)}</div>
        <div class="kpi-value">${formatNum(dash.summary.totalCirculation)}</div>
        <div class="kpi-label">시중 유통 위드 총량</div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card card-alert">
        <div class="flex-between mb-2">
          <h3 style="margin:0;">🚦 [비공개] 마음 신호등</h3>
          <span class="pill pill-rose">${dash.attentionAlerts.length}명</span>
        </div>
        ${
          dash.attentionAlerts.length
            ? `<div class="stack">
              ${dash.attentionAlerts
                .map(
                  (a) => `
                <div class="list-row">
                  <div>
                    <div class="font-bold">${a.number}번 ${esc(a.name)} ${a.needHelp ? '<span class="pill pill-rose">도움 요청</span>' : ''}</div>
                    <div class="small text-muted">${a.reasons.map(esc).join(' · ')} (${esc(a.latestDate)})</div>
                  </div>
                  <button class="btn btn-lavender btn-sm" data-goto-diary-stu="${esc(a.studentId)}">일기 보기</button>
                </div>
              `
                )
                .join('')}
            </div>`
            : `<p class="text-muted" style="margin:10px 0 0;">오늘은 도움 요청이나 연속 힘든 감정이 없어요. 평온한 하루예요! 🌈</p>`
        }
      </div>

      <div class="card card-mint">
        <div class="flex-between">
          <div>
            <h3 style="margin:0;">🌳 ${esc(cls.missionTitle)}</h3>
            <p class="small text-muted" style="margin:4px 0 10px;">우리 반 누적 XP ${formatNum(dash.summary.totalClassXp)} / ${formatNum(cls.missionGoalXp)} (${treePct}%)</p>
          </div>
          ${renderVillageTree(treePct, 110)}
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${treePct}%;"></div></div>
        <div class="divider"></div>
        <div class="flex-between small mb-2">
          <span class="font-bold">🏦 학급 공동 기금 (${esc(cls.classFundReward || '공동 목표')})</span>
          <span class="font-bold">${formatNum(cls.classFund)} / ${formatNum(cls.classFundGoal)} 위드</span>
        </div>
        <div class="progress-track"><div class="progress-fill progress-fill-butter" style="width:${fundPct}%;"></div></div>
      </div>
    </div>

    <div class="card mt-3">
      <div class="flex-between">
        <div>
          <h3 style="margin:0 0 6px;">📲 학생 각자 기기에서 접속 안내</h3>
          <p class="small text-muted" style="margin:0;">학생들이 태블릿·크롬북 브라우저에서 아래 주소로 접속한 뒤 <b>번호/이름 선택 → 4자리 숫자 비밀번호</b>로 로그인해요.</p>
        </div>
        <button class="btn btn-butter btn-sm" id="home-copy-url-btn">주소 복사하기</button>
      </div>
      <div class="card-soft mt-2 flex-between">
        <code style="font-weight:800;font-size:0.98rem;word-break:break-all;">${esc(joinUrl)}</code>
        <span class="pill pill-peach">학급 코드: ${esc(cls.classCode)}</span>
      </div>
    </div>
  `;
}

function renderStudentsTab(dash, preset) {
  return `
    <div class="flex-between mb-3">
      <div>
        <h2 style="margin:0;">학생 명부 관리</h2>
        <p class="small text-muted" style="margin:4px 0 0;">비밀번호는 전 학년 <b>4자리 숫자</b>로 통일되어 있으며, 분실 시 언제든 초기화할 수 있어요.</p>
      </div>
      <div class="flex-wrap">
        <button class="btn btn-ghost btn-sm" id="add-bulk-stu-btn">📋 명단 일괄 추가</button>
        <button class="btn btn-primary btn-sm" id="add-one-stu-btn">+ 학생 1명 추가</button>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>학생</th>
              <th>${esc(preset.terms.role)}</th>
              <th>Lv / XP</th>
              <th>보유 위드</th>
              <th>저축</th>
              <th>일기 연속</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody>
            ${dash.students
              .map(
                (s) => `
              <tr style="${s.status === 'inactive' ? 'opacity:0.55;' : ''}">
                <td>
                  <div class="flex">
                    ${renderAvatarSvg(s.avatar, 42)}
                    <div>
                      <div class="font-bold">${s.number}번 ${esc(s.name)} ${s.status === 'inactive' ? '<span class="pill">비활성</span>' : ''}</div>
                      <div class="small text-soft">${esc(s.selectedTitleLabel)}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <select class="select" style="min-height:36px;padding:4px 8px;min-width:140px;" data-assign-role="${esc(s.id)}">
                    <option value="">미배정</option>
                    ${dash.roles.map((r) => `<option value="${esc(r.id)}" ${s.roleId === r.id ? 'selected' : ''}>${esc(r.icon)} ${esc(r.title)}</option>`).join('')}
                  </select>
                </td>
                <td><span class="pill pill-mint">Lv.${s.level}</span> <span class="small text-muted">${formatNum(s.xp)} XP</span></td>
                <td class="font-bold">${formatNum(s.balance)} 위드</td>
                <td class="text-muted">${formatNum(s.savingsBalance)} 위드</td>
                <td>🔥 ${s.streakCount}일</td>
                <td>
                  <div class="flex-wrap" style="gap:6px;">
                    <button class="btn btn-ghost btn-sm" data-reset-pin="${esc(s.id)}" data-stu-name="${esc(s.name)}">🔑 비번</button>
                    <button class="btn btn-ghost btn-sm" data-toggle-status="${esc(s.id)}" data-cur-status="${s.status}">
                      ${s.status === 'active' ? '전출/숨김' : '복구'}
                    </button>
                  </div>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderEconomyTab(dash, preset) {
  const subs = [
    { id: 'roles', label: '🧹 1인 1역 & 체크' },
    { id: 'settle', label: '💸 급여 정산' },
    { id: 'reward', label: '🎁 수시 위드·XP / 통장로그' },
    { id: 'shop', label: `🛍️ 상점 & 은행 ${dash.summary.pendingPurchases ? `(${dash.summary.pendingPurchases})` : ''}` },
  ];
  let subHtml = '';
  if (tState.econSub === 'roles') subHtml = renderEconRoles(dash, preset);
  else if (tState.econSub === 'settle') subHtml = renderEconSettle(dash);
  else if (tState.econSub === 'reward') subHtml = renderEconReward(dash, preset);
  else if (tState.econSub === 'shop') subHtml = renderEconShop(dash, preset);

  return `
    <div class="flex-wrap mb-3">
      ${subs
        .map(
          (sb) => `<button class="btn ${tState.econSub === sb.id ? 'btn-butter' : 'btn-ghost'} btn-sm" data-econ-sub="${sb.id}">${sb.label}</button>`
        )
        .join('')}
    </div>
    ${subHtml}
  `;
}

function renderEconRoles(dash, preset) {
  const activeStudents = dash.students.filter((s) => s.status === 'active');
  return `
    <div class="grid grid-2">
      <div class="card">
        <div class="flex-between mb-2">
          <h3 style="margin:0;">${esc(preset.terms.role)} 목록</h3>
          <button class="btn btn-primary btn-sm" id="add-role-btn">+ 역할 추가</button>
        </div>
        <div class="stack">
          ${dash.roles
            .map(
              (r) => `
            <div class="list-row">
              <div>
                <div class="font-bold">${esc(r.icon)} ${esc(r.title)}</div>
                <div class="small text-muted">${esc(r.description)} · 급여 <b>${formatNum(r.salary)} 위드</b> · +${r.baseXp} XP</div>
              </div>
              <button class="btn btn-danger btn-sm" data-del-role="${esc(r.id)}">삭제</button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="card card-mint">
        <div class="flex-between mb-2">
          <div>
            <h3 style="margin:0;">오늘 역할 수행 체크</h3>
            <p class="small text-muted" style="margin:2px 0 0;">완료 체크 시 XP 자동 지급 (중복 방지 · 결석은 예외 처리)</p>
          </div>
          <input type="date" class="input" style="width:auto;min-height:38px;padding:4px 10px;" id="check-date-input" value="${esc(tState.checkDate || dash.today)}" />
        </div>
        <div class="stack">
          ${activeStudents
            .map((s) => {
              const role = dash.roles.find((r) => r.id === s.roleId);
              const cur = tState.checkDraft[s.id] || 'done';
              return `
              <div class="list-row">
                <div>
                  <div class="font-bold">${s.number}번 ${esc(s.name)}</div>
                  <div class="small text-muted">${role ? `${esc(role.icon)} ${esc(role.title)}` : '미배정'}</div>
                </div>
                <div class="check-group">
                  <button type="button" class="check-pill ${cur === 'done' ? 'active-done' : ''}" data-chk-stu="${esc(s.id)}" data-chk-val="done">완료</button>
                  <button type="button" class="check-pill ${cur === 'missed' ? 'active-missed' : ''}" data-chk-stu="${esc(s.id)}" data-chk-val="missed">미수행</button>
                  <button type="button" class="check-pill ${cur === 'absent' ? 'active-absent' : ''}" data-chk-stu="${esc(s.id)}" data-chk-val="absent">결석</button>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
        <div class="flex-between mt-3">
          <button class="btn btn-ghost btn-sm" id="chk-all-done-btn">전체 완료 선택</button>
          <button class="btn btn-mint" id="save-role-checks-btn">✅ 일일 체크 저장 & XP 지급</button>
        </div>
      </div>
    </div>
  `;
}

function renderEconSettle(dash) {
  const pv = dash.settlementPreview;
  return `
    <div class="card card-economy">
      <div class="flex-between mb-2">
        <div>
          <h3 style="margin:0;">💸 급여(위드) 일괄 정산 — ${esc(pv.periodKey)}</h3>
          <p class="small text-muted" style="margin:4px 0 0;">
            세율: <b>${pv.taxRate}%</b> · 총 지급 실수령: <b>${formatNum(pv.totalNet)} 위드</b> · 공동기금 적립(세금): <b>${formatNum(pv.totalTax)} 위드</b>
          </p>
        </div>
        ${
          pv.alreadySettled
            ? `<span class="pill pill-mint">이번 기간 정산 완료 ✅</span>`
            : `<button class="btn btn-primary" id="run-settle-btn">✨ 일괄 급여 입금하기</button>`
        }
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>학생</th>
              <th>역할</th>
              <th>수행률 (완료/미수행)</th>
              <th>기본 급여</th>
              <th>세금</th>
              <th>실수령 위드</th>
            </tr>
          </thead>
          <tbody>
            ${pv.items
              .map(
                (i) => `
              <tr>
                <td class="font-bold">${i.number}번 ${esc(i.name)}</td>
                <td>${esc(i.roleTitle)}</td>
                <td>${i.ratePercent}% <span class="small text-muted">(${i.doneCount}/${i.doneCount + i.missedCount})</span></td>
                <td>${formatNum(i.gross)}</td>
                <td class="text-muted">-${formatNum(i.tax)}</td>
                <td class="font-bold" style="color:var(--mint-dark);">+${formatNum(i.net)} 위드</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
      ${
        dash.settlements.length
          ? `<div class="mt-3"><div class="small font-bold text-muted mb-2">최근 정산 이력</div>
            <div class="flex-wrap">
              ${dash.settlements.map((st) => `<span class="pill pill-butter">${esc(st.periodKey)} · 지급 ${formatNum(st.totalPaid)} 위드 · 세금 ${formatNum(st.totalTax)}</span>`).join('')}
            </div></div>`
          : ''
      }
    </div>
  `;
}

function renderEconReward(dash, preset) {
  const activeStudents = dash.students.filter((s) => s.status === 'active');
  const selTags = tState.presets.selTags || [];
  return `
    <div class="grid grid-2">
      <div class="card">
        <h3 style="margin:0 0 10px;">🎁 수시 위드 입출금 & 칭찬 XP</h3>
        <form id="manual-reward-form" class="stack">
          <div class="field">
            <div class="flex-between">
              <label>학생 선택 (${tState.selectedRewardStudents.size}명)</label>
              <button type="button" class="btn btn-ghost btn-sm" id="select-all-reward-btn">전체 선택/해제</button>
            </div>
            <div class="flex-wrap" style="gap:6px;">
              ${activeStudents
                .map(
                  (s) => `
                <button type="button" class="btn btn-sm ${tState.selectedRewardStudents.has(s.id) ? 'btn-butter' : 'btn-ghost'}" data-toggle-reward-stu="${esc(s.id)}">
                  ${s.number}. ${esc(s.name)}
                </button>
              `
                )
                .join('')}
            </div>
          </div>
          <div class="grid grid-2">
            <div class="field">
              <label for="rw-money">위드 (+/- 입력, 예: 30, -10)</label>
              <input id="rw-money" type="number" class="input" value="20" />
            </div>
            <div class="field">
              <label for="rw-xp">칭찬 XP (+만 입력, 차감 불가)</label>
              <input id="rw-xp" type="number" min="0" class="input" value="10" />
            </div>
          </div>
          <div class="field">
            <label for="rw-sel">사회정서학습(SEL) 역량 태그</label>
            <select id="rw-sel" class="select">
              ${selTags.map((t) => `<option value="${t.id}">${t.emoji} ${esc(t.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="rw-reason">사유</label>
            <input id="rw-reason" class="input" placeholder="예: 친구를 먼저 배려해 주었어요!" required />
          </div>
          <button type="submit" class="btn btn-primary">적용하기</button>
        </form>
      </div>

      <div class="card">
        <h3 style="margin:0 0 10px;">📒 최근 위드 거래 내역</h3>
        <div class="stack" style="max-height:430px;overflow-y:auto;">
          ${dash.transactions
            .slice(0, 30)
            .map((tx) => {
              const stu = dash.students.find((s) => s.id === tx.studentId);
              const badge = txTypeLabel(tx.type, preset.terms);
              const canReverse = !tx.reversedById && tx.type !== 'reversal';
              return `
              <div class="list-row">
                <div>
                  <div class="flex" style="gap:6px;">
                    <span class="pill ${badge.cls}">${esc(badge.label)}</span>
                    <span class="font-bold">${stu ? `${stu.number}번 ${esc(stu.name)}` : '학생'}</span>
                  </div>
                  <div class="small text-muted">${esc(tx.reason)} · ${formatDateTime(tx.createdAt)}</div>
                </div>
                <div class="flex" style="gap:8px;">
                  <span class="font-bold" style="color:${tx.amount >= 0 ? 'var(--mint-dark)' : '#c6455d'};">
                    ${tx.amount >= 0 ? '+' : ''}${formatNum(tx.amount)} 위드
                  </span>
                  ${canReverse ? `<button class="btn btn-ghost btn-sm" data-rev-tx="${esc(tx.id)}">취소</button>` : `<span class="small text-soft">${tx.reversedById ? '취소됨' : ''}</span>`}
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderEconShop(dash, preset) {
  const cls = dash.classroom;
  const pending = dash.purchases.filter((p) => p.status === 'pending');
  const approved = dash.purchases.filter((p) => p.status === 'approved' && p.category !== 'avatar');

  return `
    <div class="grid grid-2 mb-3">
      <div class="card card-economy">
        <h3 style="margin:0 0 10px;">⏳ 승인 대기 중인 구매 요청 (${pending.length})</h3>
        ${
          pending.length
            ? `<div class="stack">
              ${pending
                .map((p) => {
                  const stu = dash.students.find((s) => s.id === p.studentId);
                  return `
                  <div class="list-row">
                    <div>
                      <div class="font-bold">${esc(p.icon)} ${esc(p.itemName)}</div>
                      <div class="small text-muted">${stu ? `${stu.number}번 ${esc(stu.name)} (잔액 ${formatNum(stu.balance)} 위드)` : ''} · 가격 ${formatNum(p.priceSnapshot)} 위드</div>
                    </div>
                    <div class="flex" style="gap:6px;">
                      <button class="btn btn-mint btn-sm" data-proc-pur="${esc(p.id)}" data-proc-act="approve">승인</button>
                      <button class="btn btn-danger btn-sm" data-proc-pur="${esc(p.id)}" data-proc-act="reject">반려</button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>`
            : `<p class="text-muted small">대기 중인 구매 요청이 없어요.</p>`
        }
      </div>

      <div class="card card-mint">
        <div class="flex-between mb-2">
          <h3 style="margin:0;">🎟️ 사용 대기 쿠폰 & 은행 이자</h3>
        </div>
        ${
          cls.enableBank
            ? `<div class="card-soft flex-between mb-2">
                <div>
                  <div class="font-bold">🏦 학급 은행 총 저축: ${formatNum(dash.summary.totalSavings)} 위드</div>
                  <div class="small text-muted">현재 이자율: ${cls.bankInterestRate}%</div>
                </div>
                <button class="btn btn-sky btn-sm" id="pay-interest-btn">이자 지급</button>
              </div>`
            : `<p class="small text-muted">은행 기능은 <b>학급 설정</b>에서 켜거나 끌 수 있어요.</p>`
        }
        ${
          approved.length
            ? `<div class="stack">
              ${approved
                .slice(0, 8)
                .map((p) => {
                  const stu = dash.students.find((s) => s.id === p.studentId);
                  return `
                  <div class="list-row">
                    <span class="small font-bold">${esc(p.icon)} ${stu ? esc(stu.name) : ''} — ${esc(p.itemName)}</span>
                    <button class="btn btn-ghost btn-sm" data-proc-pur="${esc(p.id)}" data-proc-act="mark_used">사용 완료</button>
                  </div>
                `;
                })
                .join('')}
            </div>`
            : `<p class="text-muted small">사용 대기 중인 쿠폰이 없어요.</p>`
        }
      </div>
    </div>

    <div class="card">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">${esc(preset.terms.shop)} 상품 관리</h3>
        <button class="btn btn-primary btn-sm" id="add-shop-item-btn">+ 상품 추가</button>
      </div>
      <div class="shop-grid">
        ${dash.shopItems
          .map(
            (i) => `
          <div class="shop-card">
            <div class="flex-between">
              <div class="shop-icon">${esc(i.icon)}</div>
              <span class="pill ${i.category === 'avatar' ? 'pill-lavender' : 'pill-butter'}">${i.category === 'avatar' ? '아바타 꾸미기' : i.category === 'privilege' ? '특별권' : '쿠폰'}</span>
            </div>
            <div class="font-bold">${esc(i.name)}</div>
            <div class="small text-muted">${esc(i.description)}</div>
            <div class="flex-between mt-1">
              <span class="font-bold" style="color:var(--butter-dark);">${formatNum(i.price)} 위드 · 재고 ${i.stock}</span>
              <button class="btn btn-danger btn-sm" data-del-item="${esc(i.id)}">삭제</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderDiariesTab(dash, preset) {
  const emotionsMap = Object.fromEntries(preset.emotions.map((e) => [e.id, e]));
  const dist = dash.emotionDistribution;
  const maxCount = Math.max(1, ...Object.values(dist.counts || {}));
  let filtered = dash.diaries;
  if (tState.diaryFilterDate) filtered = filtered.filter((d) => d.date === tState.diaryFilterDate);
  if (tState.diaryFilterStudent) filtered = filtered.filter((d) => d.studentId === tState.diaryFilterStudent);

  return `
    <div class="grid grid-2 mb-3">
      <div class="card card-diary">
        <h3 style="margin:0 0 8px;">📊 최근 14일 학급 감정 분포 (익명)</h3>
        <p class="small text-muted" style="margin:0 0 12px;">총 ${dist.totalEntries}편 기록됨 · 어떤 감정이든 솔직하게 쓸 수 있도록 <b>XP만</b> 보상돼요.</p>
        <div class="stack" style="gap:8px;">
          ${preset.emotions
            .map((em) => {
              const cnt = dist.counts[em.id] || 0;
              const pct = Math.round((cnt / maxCount) * 100);
              return `
              <div class="bar-row">
                <div class="small font-bold">${em.emoji} ${esc(em.label)}</div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${em.color};"></div></div>
                <div class="small font-bold text-muted" style="text-align:right;">${cnt}회</div>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>

      <div class="card">
        <h3 style="margin:0 0 10px;">🔍 일기 필터</h3>
        <div class="stack">
          <div class="field">
            <label>날짜로 보기</label>
            <div class="flex">
              <input type="date" class="input" id="diary-filter-date" value="${esc(tState.diaryFilterDate)}" />
              <button class="btn btn-ghost btn-sm" id="diary-today-btn">오늘</button>
              <button class="btn btn-ghost btn-sm" id="diary-all-btn">전체</button>
            </div>
          </div>
          <div class="field">
            <label>학생별로 보기</label>
            <select class="select" id="diary-filter-student">
              <option value="">전체 학생</option>
              ${dash.students.map((s) => `<option value="${esc(s.id)}" ${tState.diaryFilterStudent === s.id ? 'selected' : ''}>${s.number}번 ${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <p class="small text-soft" style="margin:0;">🔒 감정일기는 작성한 학생 본인과 선생님만 열람할 수 있어요.</p>
        </div>
      </div>
    </div>

    <div class="stack">
      ${
        filtered.length
          ? filtered
              .map((d) => {
                const stu = dash.students.find((s) => s.id === d.studentId);
                return `
                <div class="card ${d.needHelp ? 'card-alert' : ''}">
                  <div class="flex-between mb-2">
                    <div class="flex-wrap">
                      <span class="font-bold">${stu ? `${stu.number}번 ${esc(stu.name)}` : '학생'}</span>
                      <span class="pill">${esc(d.date)}</span>
                      ${(d.emotions || [])
                        .map((eid) => {
                          const em = emotionsMap[eid];
                          return em ? `<span class="pill" style="background:${em.color};border-color:transparent;color:#3d352e;">${em.emoji} ${esc(em.label)}</span>` : '';
                        })
                        .join('')}
                      <span class="pill pill-lavender">강도 ${d.intensity}/${preset.intensityMax}</span>
                      ${d.needHelp ? `<span class="pill pill-rose">🆘 선생님과 대화 필요</span>` : ''}
                    </div>
                  </div>
                  <p style="margin:8px 0 12px;white-space:pre-wrap;">${esc(d.content || '(글 없이 감정 표정으로 기록했어요)')}</p>
                  <div class="card-soft">
                    <div class="flex-wrap mb-2">
                      <span class="small font-bold text-muted">공감 스티커:</span>
                      ${tState.presets.empathyStickers
                        .map(
                          (st) => `<button type="button" class="sticker-btn ${d.teacherSticker === st ? 'selected' : ''}" data-reply-sticker="${esc(d.id)}" data-sticker="${st}">${st}</button>`
                        )
                        .join('')}
                    </div>
                    <form class="flex" data-reply-form="${esc(d.id)}">
                      <input class="input" name="reply" placeholder="따뜻한 한 줄 답글을 남겨 보세요..." value="${esc(d.teacherReply || '')}" />
                      <button type="submit" class="btn btn-lavender btn-sm">답글 저장</button>
                    </form>
                  </div>
                </div>
              `;
              })
              .join('')
          : `<div class="card text-center text-muted">조건에 맞는 감정일기가 없어요.</div>`
      }
    </div>
  `;
}

function renderSettingsTab(dash, preset) {
  const cls = dash.classroom;
  return `
    <div class="grid grid-2">
      <div class="card">
        <h3 style="margin:0 0 14px;">⚙️ 학급 · 학년군 · 경제 설정</h3>
        <form id="settings-form" class="stack">
          <div class="field">
            <label>학급 이름</label>
            <input name="className" class="input" value="${esc(cls.className)}" />
          </div>
          <div class="field">
            <label>대상 학년군 (변경 시 학생·교사 UI/감정일기 즉시 반영!)</label>
            <select name="gradeBand" class="select">
              <option value="low" ${cls.gradeBand === 'low' ? 'selected' : ''}>🌱 초등 저학년 (1~2학년) — 큰 버튼, 쉬운 용어, 감정 6종</option>
              <option value="mid" ${cls.gradeBand === 'mid' ? 'selected' : ''}>🌻 초등 중학년 (3~4학년) — 균형 카드, 질문형 일기, 감정 8종</option>
              <option value="high" ${cls.gradeBand === 'high' ? 'selected' : ''}>🌳 초등 고학년 (5~6학년) — 대시보드형, 세금·은행, 감정 10종</option>
            </select>
          </div>
          <div class="grid grid-2">
            <div class="field">
              <label>급여 주기 / 요일</label>
              <select name="payCycle" class="select">
                <option value="weekly" ${cls.payCycle === 'weekly' ? 'selected' : ''}>주급</option>
                <option value="monthly" ${cls.payCycle === 'monthly' ? 'selected' : ''}>월급</option>
              </select>
            </div>
            <div class="field">
              <label>급여일 안내</label>
              <input name="payDayLabel" class="input" value="${esc(cls.payDayLabel)}" />
            </div>
          </div>
          <div class="grid grid-2">
            <div class="field">
              <label>감정일기 XP 보상 (위드 보상 없음)</label>
              <input name="diaryRewardXp" type="number" min="1" class="input" value="${cls.diaryRewardXp}" />
            </div>
            <div class="field">
              <label>세율 (%)</label>
              <input name="taxRate" type="number" min="0" max="50" class="input" value="${cls.taxRate}" />
            </div>
          </div>
          <div class="grid grid-2">
            <label class="flex small font-bold" style="cursor:pointer;">
              <input type="checkbox" name="enableTax" ${cls.enableTax ? 'checked' : ''} style="width:18px;height:18px;" /> 학급 세금(공동 기금) 사용
            </label>
            <label class="flex small font-bold" style="cursor:pointer;">
              <input type="checkbox" name="enableBank" ${cls.enableBank ? 'checked' : ''} style="width:18px;height:18px;" /> 학급 은행(저축·이자) 사용
            </label>
          </div>
          <div class="field">
            <label>은행 이자율 (%)</label>
            <input name="bankInterestRate" type="number" min="0" max="30" class="input" value="${cls.bankInterestRate}" />
          </div>
          <label class="flex small font-bold" style="cursor:pointer;">
            <input type="checkbox" name="allowStudentPinChange" ${cls.allowStudentPinChange ? 'checked' : ''} style="width:18px;height:18px;" /> 학생이 스스로 4자리 비밀번호 변경 허용
          </label>
          <div class="field">
            <label>오늘의 한 줄 공지 (전자칠판/학생 홈 표시)</label>
            <input name="todayNotice" class="input" value="${esc(cls.todayNotice || '')}" />
          </div>
          <div class="grid grid-2">
            <div class="field">
              <label>협동 미션 나무 이름</label>
              <input name="missionTitle" class="input" value="${esc(cls.missionTitle || '')}" />
            </div>
            <div class="field">
              <label>협동 목표 XP</label>
              <input name="missionGoalXp" type="number" class="input" value="${cls.missionGoalXp || 1000}" />
            </div>
          </div>
          <div class="grid grid-2">
            <div class="field">
              <label>공동 기금 목표 (위드)</label>
              <input name="classFundGoal" type="number" class="input" value="${cls.classFundGoal || 500}" />
            </div>
            <div class="field">
              <label>기금 달성 보상</label>
              <input name="classFundReward" class="input" value="${esc(cls.classFundReward || '')}" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary">설정 저장하기</button>
        </form>
      </div>

      <div class="stack">
        <div class="card card-mint">
          <h3 style="margin:0 0 8px;">💾 데이터 백업 & 내보내기</h3>
          <p class="small text-muted" style="margin:0 0 14px;">학생 현황표(CSV/엑셀)나 전체 학급 데이터(JSON)를 언제든 내려받을 수 있어요.</p>
          <div class="flex-wrap">
            <a class="btn btn-mint btn-sm" href="/api/teacher/classrooms/${esc(cls.id)}/export/csv" target="_blank">📊 CSV 다운로드</a>
            <a class="btn btn-sky btn-sm" href="/api/teacher/classrooms/${esc(cls.id)}/export/json" target="_blank">📦 JSON 전체 백업</a>
          </div>
        </div>
        <div class="card card-soft">
          <h3 style="margin:0 0 8px;">현재 프리셋 정보</h3>
          <p class="small text-muted" style="margin:0;">
            <b>${preset.icon} ${esc(preset.label)}</b><br/>
            화폐 단위: <b>${esc(cls.currencyName)}</b><br/>
            감정일기 종류: <b>${preset.emotions.length}종</b> (강도 ${preset.intensityMax}단계)<br/>
            보상 정책: <b>감정일기 작성 = XP만 지급</b>
          </p>
        </div>
      </div>
    </div>
  `;
}

function bindTabListeners(container, dash, preset, reload) {
  const cls = dash.classroom;

  // Home
  container.querySelector('#home-copy-url-btn')?.addEventListener('click', () => {
    copyText(getStudentJoinUrl(cls.classCode), '학생 접속 주소가 복사되었어요!');
  });
  container.querySelectorAll('[data-goto-diary-stu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tState.diaryFilterStudent = btn.getAttribute('data-goto-diary-stu');
      tState.diaryFilterDate = '';
      tState.tab = 'diaries';
      reload();
    });
  });

  // Students
  container.querySelector('#add-one-stu-btn')?.addEventListener('click', () => {
    const m = openModal(`
      <h3 style="margin:0 0 14px;">+ 학생 1명 추가</h3>
      <form id="add-one-stu-form" class="stack">
        <div class="grid grid-2">
          <div class="field"><label>번호</label><input name="number" type="number" class="input" value="${dash.students.length + 1}" required /></div>
          <div class="field"><label>이름</label><input name="name" class="input" placeholder="예: 김하은" required /></div>
        </div>
        <div class="grid grid-2">
          <div class="field"><label>초기 비밀번호 (4자리 숫자)</label><input name="pin" class="input" maxlength="4" pattern="\\d{4}" value="1234" required /></div>
          <div class="field"><label>초기 위드 (선택)</label><input name="initialBalance" type="number" class="input" value="0" /></div>
        </div>
        <div class="flex-between">
          <button type="button" class="btn btn-ghost" onclick="document.getElementById('wv-modal-backdrop').click()">취소</button>
          <button type="submit" class="btn btn-primary">등록하기</button>
        </div>
      </form>
    `);
    m.querySelector('#add-one-stu-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await api(`/api/teacher/classrooms/${cls.id}/students`, {
          method: 'POST',
          body: Object.fromEntries(fd.entries()),
        });
        closeModal();
        showToast('학생이 등록되었어요!', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });

  container.querySelector('#add-bulk-stu-btn')?.addEventListener('click', () => {
    const m = openModal(`
      <h3 style="margin:0 0 8px;">📋 학생 명단 일괄 추가</h3>
      <p class="small text-muted" style="margin:0 0 12px;">한 줄에 한 명씩 <code>번호 이름 [4자리PIN]</code> 형식으로 붙여넣어 주세요.</p>
      <form id="bulk-stu-form" class="stack">
        <textarea name="rosterText" class="textarea" rows="6" placeholder="9 한지민 1234&#10;10 오민재 1234&#10;11 신채린"></textarea>
        <div class="flex-between">
          <button type="button" class="btn btn-ghost" onclick="document.getElementById('wv-modal-backdrop').click()">취소</button>
          <button type="submit" class="btn btn-primary">일괄 등록</button>
        </div>
      </form>
    `);
    m.querySelector('#bulk-stu-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api(`/api/teacher/classrooms/${cls.id}/students/bulk`, {
          method: 'POST',
          body: { rosterText: e.target.rosterText.value },
        });
        closeModal();
        showToast(`${res.addedCount}명이 추가되었어요!`, 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });

  container.querySelectorAll('[data-assign-role]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      await api(`/api/teacher/students/${sel.getAttribute('data-assign-role')}`, {
        method: 'PATCH',
        body: { roleId: sel.value || null },
      });
      showToast('역할이 변경되었어요!', 'mint');
      reload();
    });
  });

  container.querySelectorAll('[data-reset-pin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.getAttribute('data-reset-pin');
      const sname = btn.getAttribute('data-stu-name');
      const m = openModal(`
        <h3 style="margin:0 0 8px;">🔑 비밀번호 초기화 — ${esc(sname)}</h3>
        <form id="reset-pin-form" class="stack">
          <div class="field">
            <label>새 4자리 숫자 비밀번호</label>
            <input name="pin" class="input" maxlength="4" pattern="\\d{4}" value="1234" required />
          </div>
          <div class="flex-between">
            <button type="button" class="btn btn-ghost" onclick="document.getElementById('wv-modal-backdrop').click()">취소</button>
            <button type="submit" class="btn btn-primary">초기화</button>
          </div>
        </form>
      `);
      m.querySelector('#reset-pin-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api(`/api/teacher/students/${sid}/reset-pin`, {
            method: 'POST',
            body: { pin: e.target.pin.value },
          });
          closeModal();
          showToast(res.message, 'mint');
        } catch (err) {
          showToast(err.message, 'peach');
        }
      });
    });
  });

  container.querySelectorAll('[data-toggle-status]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = btn.getAttribute('data-cur-status') === 'active' ? 'inactive' : 'active';
      await api(`/api/teacher/students/${btn.getAttribute('data-toggle-status')}`, {
        method: 'PATCH',
        body: { status: next },
      });
      showToast(next === 'active' ? '학생 상태를 복구했어요.' : '비활성(전출/숨김) 처리했어요.', 'mint');
      reload();
    });
  });

  // Economy sub tabs
  container.querySelectorAll('[data-econ-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tState.econSub = btn.getAttribute('data-econ-sub');
      reload();
    });
  });

  // Roles CRUD
  container.querySelector('#add-role-btn')?.addEventListener('click', () => {
    const m = openModal(`
      <h3 style="margin:0 0 12px;">+ 새 ${esc(preset.terms.role)} 추가</h3>
      <form id="add-role-form" class="stack">
        <div class="grid grid-2">
          <div class="field"><label>직업명</label><input name="title" class="input" placeholder="예: 에너지 지킴이" required /></div>
          <div class="field"><label>아이콘 이모지</label><input name="icon" class="input" value="⭐" /></div>
        </div>
        <div class="field"><label>하는 일 설명</label><input name="description" class="input" placeholder="예: 쉬는 시간 불을 꺼요" /></div>
        <div class="grid grid-2">
          <div class="field"><label>기본 급여 (위드)</label><input name="salary" type="number" class="input" value="80" /></div>
          <div class="field"><label>일일 수행 XP</label><input name="baseXp" type="number" class="input" value="10" /></div>
        </div>
        <button type="submit" class="btn btn-primary">추가하기</button>
      </form>
    `);
    m.querySelector('#add-role-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api(`/api/teacher/classrooms/${cls.id}/roles`, {
        method: 'POST',
        body: Object.fromEntries(new FormData(e.target).entries()),
      });
      closeModal();
      showToast('역할이 추가되었어요!', 'mint');
      reload();
    });
  });

  container.querySelectorAll('[data-del-role]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/teacher/roles/${btn.getAttribute('data-del-role')}`, { method: 'DELETE' });
      showToast('역할을 삭제했어요.');
      reload();
    });
  });

  container.querySelector('#check-date-input')?.addEventListener('change', (e) => {
    tState.checkDate = e.target.value;
  });
  container.querySelectorAll('[data-chk-stu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.getAttribute('data-chk-stu');
      const val = btn.getAttribute('data-chk-val');
      tState.checkDraft[sid] = val;
      btn.parentElement.querySelectorAll('.check-pill').forEach((p) => {
        const pv = p.getAttribute('data-chk-val');
        p.className = `check-pill ${pv === val ? `active-${val}` : ''}`;
      });
    });
  });
  container.querySelector('#chk-all-done-btn')?.addEventListener('click', () => {
    Object.keys(tState.checkDraft).forEach((sid) => {
      tState.checkDraft[sid] = 'done';
    });
    container.querySelectorAll('.check-group').forEach((grp) => {
      grp.querySelectorAll('.check-pill').forEach((p) => {
        p.className = `check-pill ${p.getAttribute('data-chk-val') === 'done' ? 'active-done' : ''}`;
      });
    });
  });
  container.querySelector('#save-role-checks-btn')?.addEventListener('click', async () => {
    const checks = Object.entries(tState.checkDraft).map(([studentId, status]) => ({ studentId, status }));
    const date = container.querySelector('#check-date-input')?.value || dash.today;
    const res = await api(`/api/teacher/classrooms/${cls.id}/role-checks`, {
      method: 'POST',
      body: { date, checks },
    });
    showToast(`저장 완료! (신규 XP 지급: ${res.xpAwardedCount}명)`, 'mint');
    reload();
  });

  // Settlement
  container.querySelector('#run-settle-btn')?.addEventListener('click', async () => {
    try {
      const res = await api(`/api/teacher/classrooms/${cls.id}/settle-salaries`, {
        method: 'POST',
        body: { periodKey: dash.settlementPreview.periodKey },
      });
      showToast(`급여 정산 완료! 총 ${formatNum(res.totalPaid)} 위드 지급 · 기금 +${formatNum(res.totalTax)}`, 'mint', 3400);
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });

  // Manual Reward
  container.querySelector('#select-all-reward-btn')?.addEventListener('click', () => {
    const active = dash.students.filter((s) => s.status === 'active');
    if (tState.selectedRewardStudents.size === active.length) {
      tState.selectedRewardStudents.clear();
    } else {
      active.forEach((s) => tState.selectedRewardStudents.add(s.id));
    }
    reload();
  });
  container.querySelectorAll('[data-toggle-reward-stu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.getAttribute('data-toggle-reward-stu');
      if (tState.selectedRewardStudents.has(sid)) tState.selectedRewardStudents.delete(sid);
      else tState.selectedRewardStudents.add(sid);
      btn.classList.toggle('btn-butter');
      btn.classList.toggle('btn-ghost');
    });
  });
  container.querySelector('#manual-reward-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api(`/api/teacher/classrooms/${cls.id}/manual-reward`, {
        method: 'POST',
        body: {
          studentIds: [...tState.selectedRewardStudents],
          moneyAmount: Number(container.querySelector('#rw-money').value || 0),
          xpAmount: Number(container.querySelector('#rw-xp').value || 0),
          selTag: container.querySelector('#rw-sel').value,
          reason: container.querySelector('#rw-reason').value.trim(),
        },
      });
      const leveled = (res.results || []).filter((r) => r.leveledUp).length;
      showToast(`${res.count}명에게 적용 완료!${leveled ? ` 🎉 ${leveled}명 레벨업!` : ''}`, 'mint', 3200);
      tState.selectedRewardStudents.clear();
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  container.querySelectorAll('[data-rev-tx]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/teacher/transactions/${btn.getAttribute('data-rev-tx')}/reverse`, { method: 'POST' });
        showToast('거래가 취소(역분개) 기록으로 되돌려졌어요.', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });

  // Shop & Bank
  container.querySelectorAll('[data-proc-pur]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/teacher/purchases/${btn.getAttribute('data-proc-pur')}/process`, {
          method: 'POST',
          body: { action: btn.getAttribute('data-proc-act') },
        });
        showToast('처리가 완료되었어요!', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });
  container.querySelector('#pay-interest-btn')?.addEventListener('click', async () => {
    const res = await api(`/api/teacher/classrooms/${cls.id}/pay-interest`, { method: 'POST' });
    showToast(`${res.count}명에게 총 ${formatNum(res.totalInterest)} 위드 이자 지급 완료!`, 'sky', 3200);
    reload();
  });
  container.querySelector('#add-shop-item-btn')?.addEventListener('click', () => {
    const m = openModal(`
      <h3 style="margin:0 0 12px;">+ 상점 상품 등록</h3>
      <form id="add-item-form" class="stack">
        <div class="grid grid-2">
          <div class="field"><label>상품명</label><input name="name" class="input" placeholder="예: 보드게임 리더권" required /></div>
          <div class="field"><label>아이콘</label><input name="icon" class="input" value="🎁" /></div>
        </div>
        <div class="field"><label>설명</label><input name="description" class="input" placeholder="상품 안내를 적어주세요" /></div>
        <div class="grid grid-3">
          <div class="field"><label>종류</label><select name="category" class="select"><option value="coupon">쿠폰</option><option value="privilege">특별권</option></select></div>
          <div class="field"><label>가격 (위드)</label><input name="price" type="number" class="input" value="100" /></div>
          <div class="field"><label>재고</label><input name="stock" type="number" class="input" value="10" /></div>
        </div>
        <button type="submit" class="btn btn-primary">등록하기</button>
      </form>
    `);
    m.querySelector('#add-item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api(`/api/teacher/classrooms/${cls.id}/shop-items`, {
        method: 'POST',
        body: Object.fromEntries(new FormData(e.target).entries()),
      });
      closeModal();
      showToast('상품이 등록되었어요!', 'mint');
      reload();
    });
  });
  container.querySelectorAll('[data-del-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/teacher/shop-items/${btn.getAttribute('data-del-item')}`, { method: 'DELETE' });
      showToast('상품을 삭제했어요.');
      reload();
    });
  });

  // Diaries
  container.querySelector('#diary-filter-date')?.addEventListener('change', (e) => {
    tState.diaryFilterDate = e.target.value;
    reload();
  });
  container.querySelector('#diary-today-btn')?.addEventListener('click', () => {
    tState.diaryFilterDate = dash.today;
    reload();
  });
  container.querySelector('#diary-all-btn')?.addEventListener('click', () => {
    tState.diaryFilterDate = '';
    tState.diaryFilterStudent = '';
    reload();
  });
  container.querySelector('#diary-filter-student')?.addEventListener('change', (e) => {
    tState.diaryFilterStudent = e.target.value;
    reload();
  });
  container.querySelectorAll('[data-reply-sticker]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const did = btn.getAttribute('data-reply-sticker');
      const sticker = btn.getAttribute('data-sticker');
      const existing = dash.diaries.find((d) => d.id === did);
      await api(`/api/teacher/diaries/${did}/reply`, {
        method: 'POST',
        body: { sticker, reply: existing?.teacherReply || '' },
      });
      showToast(`공감 스티커(${sticker})를 보냈어요!`, 'lavender');
      reload();
    });
  });
  container.querySelectorAll('[data-reply-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const did = form.getAttribute('data-reply-form');
      const existing = dash.diaries.find((d) => d.id === did);
      await api(`/api/teacher/diaries/${did}/reply`, {
        method: 'POST',
        body: { sticker: existing?.teacherSticker || '💛', reply: form.reply.value.trim() },
      });
      showToast('학생에게 답글이 전달되었어요! 💜', 'lavender');
      reload();
    });
  });

  // Settings
  container.querySelector('#settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    await api(`/api/teacher/classrooms/${cls.id}/settings`, {
      method: 'PATCH',
      body: {
        className: f.className.value.trim(),
        gradeBand: f.gradeBand.value,
        payCycle: f.payCycle.value,
        payDayLabel: f.payDayLabel.value.trim(),
        diaryRewardXp: Number(f.diaryRewardXp.value || 10),
        taxRate: Number(f.taxRate.value || 0),
        enableTax: f.enableTax.checked,
        enableBank: f.enableBank.checked,
        bankInterestRate: Number(f.bankInterestRate.value || 5),
        allowStudentPinChange: f.allowStudentPinChange.checked,
        todayNotice: f.todayNotice.value.trim(),
        missionTitle: f.missionTitle.value.trim(),
        missionGoalXp: Number(f.missionGoalXp.value || 1000),
        classFundGoal: Number(f.classFundGoal.value || 500),
        classFundReward: f.classFundReward.value.trim(),
      },
    });
    showToast('학급 설정이 저장되었어요! 학년군 프리셋도 바로 반영됐어요.', 'mint', 3000);
    reload();
  });
}
