// 위드 빌리지 SPA 진입점: 랜딩, 학생 학급 입장(이름/번호+4자리 숫자 키패드), 교사 로그인/가입, 전자칠판 공개 모드

import { api, esc, formatNum, setStoredToken, disconnectEvents, connectEvents } from './api.js';
import { renderVillageScene } from './villageArt.js';
import { renderAvatarSvg, renderVillageBannerSvg, renderVillageTree, renderWithCoin } from './avatars.js';
import { showToast, openModal, closeModal, renderPinKeypadHtml, setGradeBandTheme } from './components.js';
import { renderTeacherPortal } from './teacher.js';
import { renderStudentPortal } from './student.js';
import { DEMO_CLASS_CODES } from './demoClasses.js';

const appEl = document.getElementById('app');
let globalPresets = null;

function navigate(path) {
  if (location.pathname !== path) {
    history.pushState({}, '', path);
  }
  route();
}

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
  } catch {
    // ignore
  }
  setStoredToken('');
  disconnectEvents();
  setGradeBandTheme('mid', { themed: false });
  navigate('/');
}

async function renderLanding() {
  setGradeBandTheme('mid', { themed: false });
  appEl.innerHTML = `
    <div class="container">
      <div class="hero-banner">
        <div class="hero-overlay">
          <div class="hero-brand">${renderWithCoin(18)} 위드 빌리지 · WITH VILLAGE</div>
          <h1 class="hero-title">우리 반 금융경제 · 성장 · 감정 마을</h1>
          <p class="hero-sub">1인 1역으로 <b>위드</b>를 모으고, 게임처럼 <b>Lv</b>을 올리며, 매일 <b>감정일기</b>로 마음을 가꾸는 따뜻한 학급관리 프로그램</p>
        </div>
        ${renderVillageBannerSvg()}
      </div>

      ${renderDemoPicker()}

      <div class="grid grid-2" style="margin-bottom:20px;">
        <div class="card card-economy" style="display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:2.4rem;">🎒</div>
          <h2 style="margin:0;">학생으로 입장하기</h2>
          <p class="text-muted small" style="margin:0;">선생님이 알려준 학급 코드를 입력하고, 내 이름/번호와 <b>4자리 숫자 비밀번호</b>로 들어가요.</p>
          <form id="join-class-form" class="flex" style="margin-top:auto;">
            <input id="join-code-input" class="input" placeholder="학급 코드 (예: with-3-2)" value="with-3-2" required />
            <button type="submit" class="btn btn-primary">입장 →</button>
          </form>
          <div class="small text-soft">체험용 코드: <b>with-3-2</b> (모든 학생 비밀번호 <b>1234</b>)</div>
        </div>

        <div class="card card-mint" style="display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:2.4rem;">👩‍🏫</div>
          <h2 style="margin:0;">선생님으로 시작하기</h2>
          <p class="text-muted small" style="margin:0;">대상 학년(<b>초등 저·중·고</b>)을 골라 학급 페이지를 만들고, 학생 명단·경제·감정일기를 한눈에 관리해요.</p>
          <div class="flex-wrap" style="margin-top:auto;">
            <button class="btn btn-mint" id="btn-teacher-login">선생님 로그인</button>
            <button class="btn btn-ghost" id="btn-teacher-register">새 선생님 가입</button>
          </div>
          <div class="small text-soft">체험용 계정: 아이디 <b>teacher</b> / 비밀번호 <b>1234</b></div>
        </div>
      </div>

      <div class="grid grid-3">
        <div class="card-soft">
          <div class="font-bold mb-2">💰 1인 1역 & '위드' 경제</div>
          <div class="small text-muted">역할 수행 체크 → 급여 일괄 정산(세금/공동기금 옵션) → 상점에서 보상 쿠폰·아바타 아이템 구매!</div>
        </div>
        <div class="card-soft">
          <div class="font-bold mb-2">⭐ Lv / XP 성장 분리</div>
          <div class="small text-muted">돈(위드)을 써도 레벨은 떨어지지 않아요! 누적 경험치로 레벨업·칭호·뱃지를 모아요.</div>
        </div>
        <div class="card-soft">
          <div class="font-bold mb-2">💜 매일 감정일기 (SEL)</div>
          <div class="small text-muted">본인과 선생님만 보는 안전한 일기 칸! 작성 자체에 <b>XP만</b> 보상하고, 공감 스티커·답글을 나눠요.</div>
        </div>
      </div>
    </div>
  `;

  appEl.querySelector('#join-class-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = appEl.querySelector('#join-code-input').value.trim().toLowerCase();
    if (!code) return;
    navigate(`/c/${encodeURIComponent(code)}`);
  });
  appEl.querySelector('#btn-teacher-login')?.addEventListener('click', () => openTeacherAuthModal('login'));
  bindDemoPicker();
  appEl.querySelector('#btn-teacher-register')?.addEventListener('click', () => openTeacherAuthModal('register'));
}

// ---------- 예시 화면 둘러보기: 학년군을 먼저 고르고 학생/선생님 화면으로 ----------
const DEMO_BAND_INFO = {
  low: { look: '파스텔 마을 · 큰 버튼 · 쉬운 말', who: '1학년 1반 새싹 마을' },
  mid: { look: '보드게임 모험지도 · 오늘의 미션 카드', who: '3학년 2반 해바라기 마을' },
  high: { look: '밤하늘 RPG 상태창 · 일일 퀘스트 · 은행·신용등급', who: '5학년 1반 별빛 마을' },
};

function demoBand() {
  const b = sessionStorage.getItem('wv_demo_band');
  return DEMO_CLASS_CODES[b] ? b : 'mid';
}

function renderDemoPicker() {
  const band = demoBand();
  const presets = globalPresets.gradePresets;
  return `
    <div class="card mb-3" id="demo-picker">
      <div class="flex-between mb-2" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h2 style="margin:0;">👀 예시 화면 둘러보기</h2>
          <p class="small text-muted" style="margin:4px 0 0;"><b>① 학년군을 고르고</b> → <b>② 보고 싶은 화면</b>을 누르면 예시 학급으로 바로 들어가요. 로그인은 필요 없어요.</p>
        </div>
      </div>
      <div class="grid grid-3 mb-3">
        ${['low', 'mid', 'high']
          .map((b) => {
            const p = presets[b];
            const on = b === band;
            return `<button type="button" class="card-soft text-center" data-demo-band="${b}" aria-pressed="${on}"
              style="cursor:pointer;border:3px solid ${on ? 'var(--mint-dark, #3e9c78)' : 'transparent'};${on ? 'background:var(--mint-soft, #e6f6ef);' : ''}">
              <div style="font-size:2rem;">${p.icon}</div>
              <div class="font-bold">${esc(p.shortLabel)} <span class="small text-muted">(${esc(p.badge)})</span></div>
              <div class="small text-muted">${esc(DEMO_BAND_INFO[b].look)}</div>
              <div class="small text-soft mt-1">${esc(DEMO_BAND_INFO[b].who)}</div>
            </button>`;
          })
          .join('')}
      </div>
      <div class="flex-wrap" style="gap:8px;">
        <button type="button" class="btn btn-primary" data-demo-go="student">🎒 학생 화면 보기</button>
        <button type="button" class="btn btn-mint" data-demo-go="teacher">👩‍🏫 선생님 화면 보기</button>
        <button type="button" class="btn btn-ghost" data-demo-go="join">🙋 학생 입장 화면부터</button>
        <button type="button" class="btn btn-ghost" data-demo-go="board">📺 전자칠판 화면</button>
      </div>
      <p class="small text-soft" style="margin:8px 0 0;">예시 학급은 체험용이라 마음껏 눌러 봐도 돼요. 학생 화면은 1번 학생으로 들어가고, 다른 학생은 '학생 입장 화면부터'에서 골라요(비밀번호 1234).</p>
    </div>
  `;
}

function bindDemoPicker() {
  appEl.querySelectorAll('[data-demo-band]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sessionStorage.setItem('wv_demo_band', btn.getAttribute('data-demo-band'));
      appEl.querySelectorAll('[data-demo-band]').forEach((b) => {
        const on = b === btn;
        b.setAttribute('aria-pressed', String(on));
        b.style.borderColor = on ? 'var(--mint-dark, #3e9c78)' : 'transparent';
        b.style.background = on ? 'var(--mint-soft, #e6f6ef)' : '';
      });
    });
  });
  appEl.querySelectorAll('[data-demo-go]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = DEMO_CLASS_CODES[demoBand()];
      const go = btn.getAttribute('data-demo-go');
      if (go === 'join') return navigate(`/c/${code}`);
      if (go === 'board') return navigate(`/board/${code}`);
      try {
        if (go === 'teacher') {
          const res = await api('/api/teacher/login', { method: 'POST', body: { username: 'teacher', password: '1234' } });
          setStoredToken(res.token);
          sessionStorage.setItem('wv_pref_class', code);
          return navigate('/teacher');
        }
        const { students } = await api(`/api/classrooms/code/${code}`);
        if (!students.length) throw new Error('예시 학급에 학생이 없어요.');
        const res = await api('/api/student/login', { method: 'POST', body: { classCode: code, studentId: students[0].id, pin: '1234' } });
        setStoredToken(res.token);
        navigate('/student');
      } catch (err) {
        showToast(`예시 화면을 열지 못했어요: ${err.message} (예시 계정 비밀번호를 바꿨거나 예시 학급을 지웠을 수 있어요)`, 'peach', 4200);
      }
    });
  });
}

function openTeacherAuthModal(mode = 'login') {
  const isLogin = mode === 'login';
  const m = openModal(`
    <h2 style="margin:0 0 6px;">${isLogin ? '👩‍🏫 선생님 로그인' : '✨ 선생님 회원가입'}</h2>
    <p class="small text-muted" style="margin:0 0 16px;">${isLogin ? '체험용 계정: teacher / 1234' : '가입 후 바로 초등 저·중·고 학급 마을을 만들 수 있어요.'}</p>
    <form id="t-auth-form" class="stack">
      <div class="field">
        <label>선생님 아이디</label>
        <input name="username" class="input" placeholder="예: teacher" value="${isLogin ? 'teacher' : ''}" required />
      </div>
      ${
        isLogin
          ? ''
          : `<div class="field">
              <label>성함 / 호칭</label>
              <input name="name" class="input" placeholder="예: 김하늘 선생님" required />
            </div>`
      }
      <div class="field">
        <label>비밀번호</label>
        <input name="password" type="password" class="input" placeholder="4자 이상" value="${isLogin ? '1234' : ''}" required />
      </div>
      <div class="flex-between mt-1">
        <button type="button" class="btn btn-ghost btn-sm" id="t-auth-switch">${isLogin ? '새 계정 만들기' : '로그인으로 돌아가기'}</button>
        <button type="submit" class="btn btn-mint">${isLogin ? '들어가기' : '가입 & 시작하기'}</button>
      </div>
    </form>
  `);
  m.querySelector('#t-auth-switch')?.addEventListener('click', () => openTeacherAuthModal(isLogin ? 'register' : 'login'));
  m.querySelector('#t-auth-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      const res = await api(isLogin ? '/api/teacher/login' : '/api/teacher/register', { method: 'POST', body });
      setStoredToken(res.token);
      closeModal();
      showToast(`${res.teacher.name}, 환영합니다! 🏡`, 'mint');
      navigate('/teacher');
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}

async function renderStudentJoinPage(classCode) {
  let data;
  try {
    data = await api(`/api/classrooms/code/${encodeURIComponent(classCode)}`);
  } catch (err) {
    setGradeBandTheme('mid', { themed: false });
    appEl.innerHTML = `
      <div class="container-narrow text-center" style="padding-top:80px;">
        <div class="card">
          <div style="font-size:3rem;">🧐</div>
          <h2>학급 마을을 찾지 못했어요</h2>
          <p class="text-muted">${esc(err.message)}</p>
          <button class="btn btn-primary" id="back-home-btn">처음으로 돌아가기</button>
        </div>
      </div>
    `;
    appEl.querySelector('#back-home-btn')?.addEventListener('click', () => navigate('/'));
    return;
  }

  const { classroom, students } = data;
  const preset = globalPresets.gradePresets[classroom.gradeBand] || globalPresets.gradePresets.mid;
  setGradeBandTheme(classroom.gradeBand);

  appEl.innerHTML = `
    <div class="container">
      <div class="hero-banner">
        <div class="hero-overlay">
          <div class="flex-between" style="justify-content:center;gap:10px;margin-bottom:6px;">
            <span class="hero-brand" style="margin:0;">${preset.icon} ${esc(preset.shortLabel)} 마을 · 코드 ${esc(classroom.classCode)}</span>
          </div>
          <h1 class="hero-title">${esc(classroom.className)}</h1>
          <p class="hero-sub">내 번호와 이름을 누르고, <b>4자리 숫자 비밀번호</b>를 입력해요!</p>
        </div>
        ${renderVillageBannerSvg()}
      </div>

      <div class="flex-between mb-3">
        <button class="btn btn-ghost btn-sm" id="join-back-home">← 처음으로</button>
        <button class="btn btn-mint btn-sm" id="join-open-board">📺 전자칠판 화면</button>
      </div>

      ${
        students.length
          ? `<div class="student-tile-grid">
              ${students
                .map(
                  (s) => `
                <button type="button" class="student-tile" data-pick-stu="${esc(s.id)}">
                  <div class="student-tile-avatar">${renderAvatarSvg(s.avatar, 64)}</div>
                  <span class="student-tile-num">${s.number}번</span>
                  <span class="student-tile-name">${esc(s.name)}</span>
                </button>
              `
                )
                .join('')}
            </div>`
          : `<div class="card text-center text-muted">아직 등록된 학생이 없어요. 선생님께 명단 등록을 부탁해 보세요!</div>`
      }
    </div>
  `;

  appEl.querySelector('#join-back-home')?.addEventListener('click', () => navigate('/'));
  appEl.querySelector('#join-open-board')?.addEventListener('click', () => navigate(`/board/${encodeURIComponent(classroom.classCode)}`));
  appEl.querySelectorAll('[data-pick-stu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const stu = students.find((x) => x.id === btn.getAttribute('data-pick-stu'));
      if (stu) openPinModal(classroom, stu);
    });
  });
}

function openPinModal(classroom, student) {
  let pin = '';
  let submitting = false;

  const paintModal = () => {
    const m = openModal(
      `
      <div class="text-center">
        <div class="flex" style="justify-content:center;margin-bottom:8px;">
          ${renderAvatarSvg(student.avatar, 78)}
        </div>
        <h2 style="margin:0;">${student.number}번 ${esc(student.name)}</h2>
        <p class="small text-muted" style="margin:4px 0 0;">4자리 숫자 비밀번호를 눌러 주세요</p>
        <div id="pin-pad-zone">${renderPinKeypadHtml(pin.length)}</div>
        <div class="mt-3">
          <button type="button" class="btn btn-ghost btn-sm" id="pin-cancel-btn">다른 친구 고르기</button>
        </div>
        <p class="small text-soft" style="margin:10px 0 0;">🔑 비밀번호를 잊었다면 선생님께 말해 주세요. 새 번호로 바꿔 주실 거예요.</p>
      </div>
    `,
      { onClose: () => window.removeEventListener('keydown', onKey) }
    );

    const handleDigit = async (k) => {
      if (submitting) return;
      if (k === 'C') pin = '';
      else if (k === '←') pin = pin.slice(0, -1);
      else if (/^\d$/.test(k) && pin.length < 4) pin += k;

      const zone = m.querySelector('#pin-pad-zone');
      if (zone) zone.innerHTML = renderPinKeypadHtml(pin.length);
      bindKeys(m);

      if (pin.length === 4) {
        submitting = true;
        try {
          const res = await api('/api/student/login', {
            method: 'POST',
            body: { classCode: classroom.classCode, studentId: student.id, pin },
          });
          window.removeEventListener('keydown', onKey);
          setStoredToken(res.token);
          closeModal();
          showToast(`안녕, ${student.name}! 오늘도 좋은 하루 🌼`, 'mint');
          navigate('/student');
        } catch (err) {
          submitting = false;
          pin = '';
          const z2 = m.querySelector('#pin-pad-zone');
          if (z2) z2.innerHTML = renderPinKeypadHtml(0);
          bindKeys(m);
          showToast(err.message, 'peach');
        }
      }
    };

    const bindKeys = (root) => {
      root.querySelectorAll('[data-pin-key]').forEach((kb) => {
        kb.addEventListener('click', () => handleDigit(kb.getAttribute('data-pin-key')));
      });
    };

    const onKey = (e) => {
      if (!document.getElementById('wv-modal-backdrop')) {
        window.removeEventListener('keydown', onKey);
        return;
      }
      if (/^\d$/.test(e.key)) handleDigit(e.key);
      else if (e.key === 'Backspace') handleDigit('←');
      else if (e.key === 'Escape') {
        window.removeEventListener('keydown', onKey);
        closeModal();
      }
    };
    window.removeEventListener('keydown', onKey);
    window.addEventListener('keydown', onKey);
    bindKeys(m);
    m.querySelector('#pin-cancel-btn')?.addEventListener('click', () => {
      window.removeEventListener('keydown', onKey);
      closeModal();
    });
  };

  paintModal();
}

// 전자칠판: 반 전체가 함께 지은 마을만 보여 줘요 (누가 얼마나 냈는지는 없음)
function renderBoardVillage(v, treePct) {
  const c = v.current;
  const line = c
    ? c.ready ? `${c.name} 재료가 다 모였어요! 준공식을 기다려요 🎉` : `${c.name} 짓는 중 ${c.pct}% · 🧱 ${formatNum(c.brick.have)}/${formatNum(c.need)} · 🪟 ${formatNum(c.glass.have)}/${formatNum(c.need)}`
    : v.vote ? `다음 건물 투표 중! ${v.vote.voted}/${v.vote.total}명 참여` : '우리 반 마을을 모두 완성했어요! 🎉';
  return `<div style="width:100%;border-radius:18px;overflow:hidden;">${renderVillageScene(v, treePct, { labels: true })}</div><p class="font-bold" style="margin:12px 0 0;font-size:1.25rem;">🏘️ ${esc(line)}</p>`;
}

async function renderBoardMode(classCode) {
  const load = async () => {
    try {
      const b = await api(`/api/board/${encodeURIComponent(classCode)}`);
      setGradeBandTheme(b.gradeBand);
      const treePct = Math.min(100, Math.round((b.totalClassXp / Math.max(1, b.missionGoalXp)) * 100));
      const fundPct = Math.min(100, Math.round((b.classFund / Math.max(1, b.classFundGoal)) * 100));
      const active = Math.max(1, b.studentCount);
      appEl.innerHTML = `
        <div class="board-screen">
          <div class="flex-between">
            <div>
              <span class="pill pill-mint">📺 전자칠판 공개 모드 (개인 정보·감정일기·잔액 자동 숨김)</span>
              <h1 style="margin:8px 0 0;font-size:2.3rem;">🏡 ${esc(b.className)}</h1>
            </div>
            <button class="btn btn-ghost btn-sm" id="board-exit-btn">← 돌아가기</button>
          </div>

          <div class="notice-banner" style="font-size:1.25rem;justify-content:center;padding:18px;">
            <span>📢</span><span>${esc(b.todayNotice || '오늘도 서로 응원하며 멋진 하루를 만들어요!')}</span>
          </div>

          <div class="grid grid-2" style="align-items:center;">
            <div class="card card-mint board-tree-stage">
              ${b.village ? renderBoardVillage(b.village, treePct) : ''}
              <h2 style="margin:${b.village ? '14px' : '0'} 0 4px;">🌳 ${esc(b.missionTitle)}</h2>
              <div class="text-muted font-bold">우리 반 누적 ${formatNum(b.totalClassXp)} / ${formatNum(b.missionGoalXp)} XP (${treePct}%)</div>
              ${b.village ? '' : renderVillageTree(treePct, 250)}
              <div class="progress-track" style="max-width:420px;"><div class="progress-fill" style="width:${treePct}%;"></div></div>
            </div>

            <div class="stack">
              <div class="grid grid-2">
                <div class="card text-center">
                  <div style="font-size:2.4rem;">✅</div>
                  <div style="font-size:2.2rem;font-weight:900;">${Math.round((b.todayRoleDoneCount / active) * 100)}%</div>
                  <div class="text-muted font-bold">오늘 1인 1역 수행</div>
                </div>
                <div class="card text-center card-diary">
                  <div style="font-size:2.4rem;">💜</div>
                  <div style="font-size:2.2rem;font-weight:900;">${Math.round((b.todayDiaryCount / active) * 100)}%</div>
                  <div class="text-muted font-bold">오늘 마음 기록 참여</div>
                </div>
              </div>
              <div class="card card-economy">
                <div class="flex-between mb-2">
                  <span class="font-bold" style="font-size:1.15rem;">🏦 학급 공동 기금</span>
                  <span class="font-bold" style="font-size:1.15rem;">${formatNum(b.classFund)} / ${formatNum(b.classFundGoal)} 위드</span>
                </div>
                <div class="progress-track"><div class="progress-fill progress-fill-butter" style="width:${fundPct}%;"></div></div>
                <div class="small text-muted mt-1">목표 달성 보상: <b>${esc(b.classFundReward || '반 전체 축하 데이!')}</b></div>
              </div>
              <div class="card text-center">
                <div class="small text-muted font-bold">학생 접속 코드</div>
                <div style="font-size:2rem;font-weight:900;letter-spacing:0.04em;color:var(--peach-dark);">${esc(b.classCode)}</div>
              </div>
            </div>
          </div>
          <div></div>
        </div>
      `;
      appEl.querySelector('#board-exit-btn')?.addEventListener('click', () => {
        disconnectEvents();
        history.length > 1 ? history.back() : navigate('/');
      });
    } catch (err) {
      appEl.innerHTML = `<div class="container text-center" style="padding-top:80px;"><div class="card"><p>${esc(err.message)}</p><button class="btn btn-primary" id="b-err-home">처음으로</button></div></div>`;
      appEl.querySelector('#b-err-home')?.addEventListener('click', () => navigate('/'));
    }
  };

  await load();
  connectEvents({ code: classCode }, () => load());
}

async function route() {
  disconnectEvents();
  const path = location.pathname;

  if (!globalPresets) {
    globalPresets = await api('/api/presets');
  }

  // Board Mode
  if (path.startsWith('/board/')) {
    const code = decodeURIComponent(path.slice(7));
    await renderBoardMode(code);
    return;
  }

  // Student Join Page
  if (path.startsWith('/c/')) {
    const code = decodeURIComponent(path.slice(3));
    await renderStudentJoinPage(code);
    return;
  }

  // Session-aware routes
  const me = await api('/api/me');

  if (path === '/teacher') {
    if (me.role === 'teacher') {
      await renderTeacherPortal(appEl, {
        teacher: me.teacher,
        presets: globalPresets,
        onLogout: logout,
        onOpenBoard: (code) => navigate(`/board/${encodeURIComponent(code)}`),
      });
      return;
    }
    await renderLanding();
    openTeacherAuthModal('login');
    return;
  }

  if (path === '/student') {
    if (me.role === 'student') {
      await renderStudentPortal(appEl, {
        presets: globalPresets,
        onLogout: logout,
      });
      return;
    }
    await renderLanding();
    return;
  }

  // Landing auto-routes if signed in
  if (me.role === 'teacher') {
    await renderTeacherPortal(appEl, {
      teacher: me.teacher,
      presets: globalPresets,
      onLogout: logout,
      onOpenBoard: (code) => navigate(`/board/${encodeURIComponent(code)}`),
    });
    return;
  }
  if (me.role === 'student') {
    await renderStudentPortal(appEl, {
      presets: globalPresets,
      onLogout: logout,
    });
    return;
  }

  await renderLanding();
}

window.addEventListener('popstate', route);
route();
