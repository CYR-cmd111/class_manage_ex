// 학생 포털: 나의 위드 빌리지 (홈+감정일기, 내 통장/은행, 상점, 감정 캘린더, 내 성장/아바타)

import { api, esc, formatNum, formatDateTime, connectEvents, disconnectEvents } from './api.js';
import { renderAvatarSvg, renderVillageTree, renderWithCoin, SPECIES_OPTIONS, COLOR_OPTIONS } from './avatars.js';
import { showToast, openModal, closeModal, showLevelUpModal, setGradeBandTheme, txTypeLabel } from './components.js';
import { renderWork, workTabBadge, renderTitleProposalBox, bindStudentWork } from './studentWork.js';
import { SHOP_SECTIONS, shopTitleId, resolveEmotion, makeCustomEmotion, CUSTOM_EMOTION_EMOJIS, CUSTOM_EMOTION_MAX_LABEL } from './localPresets.js';

let sState = {
  presets: null,
  home: null,
  tab: 'home', // home | wallet | shop | calendar | growth
  shopFilter: 'title', // 칭호샵 | 쿠폰샵 | 매점 | 꾸미기 가게 (SHOP_SECTIONS의 id)
  selectedEmotions: [],
  intensity: 2,
  diaryContent: '',
  needHelp: false,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(), // 0-based
};

export async function renderStudentPortal(container, { presets, onLogout }) {
  sState.presets = presets;

  const loadAndPaint = async (soft = false) => {
    const home = await api('/api/student/home');
    sState.home = home;
    setGradeBandTheme(home.classroom.gradeBand);
    const preset = presets.gradePresets[home.classroom.gradeBand] || presets.gradePresets.mid;

    if (!soft) {
      if (home.todayDiary) {
        sState.selectedEmotions = [...(home.todayDiary.emotions || [])];
        sState.intensity = home.todayDiary.intensity || Math.ceil(preset.intensityMax / 2);
        sState.diaryContent = home.todayDiary.content || '';
        sState.needHelp = Boolean(home.todayDiary.needHelp);
      } else {
        sState.selectedEmotions = [];
        sState.intensity = Math.ceil(preset.intensityMax / 2);
        sState.diaryContent = '';
        sState.needHelp = false;
      }
    }

    connectEvents({ code: home.classroom.classCode }, (msg) => {
      if (['economy_updated', 'shop_updated', 'roles_updated', 'settings_updated', 'diary_replied'].includes(msg.eventType)) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        loadAndPaint(true);
      }
    });

    paint(container, preset, onLogout, () => loadAndPaint(true));
  };

  await loadAndPaint(false);
}

// 학년군별 탭 이름: 고학년은 게임 메뉴처럼
function tabLabels(band, terms) {
  if (band === 'high') {
    return { home: '🗺️ 오늘의 퀘스트', work: `⚒️ 나의 임무`, wallet: `💰 ${terms.wallet}`, shop: `🛒 ${terms.shop}`, calendar: '📅 마음 기록', growth: '⚔️ 나의 STATUS', friends: '🛡️ 우리반 친구들', fame: '🏆 명예의 전당' };
  }
  if (band === 'mid') {
    return { home: '🏠 오늘의 마을', work: '💼 내 업무', wallet: `📒 ${terms.wallet}`, shop: `🛍️ ${terms.shop}`, calendar: '📅 마음 달력', growth: '📊 나의 STATUS', friends: '👫 우리반 친구들', fame: '🏆 명예의 전당' };
  }
  return { home: '🏠 오늘의 마을', work: '🧹 내 역할', wallet: `📒 ${terms.wallet}`, shop: `🛍️ ${terms.shop}`, calendar: '📅 마음 달력', growth: '✨ 나의 성장', friends: '👫 우리반 친구들', fame: '🏆 명예의 전당' };
}

function paint(container, preset, onLogout, reload) {
  const { classroom, student, role, todayCheck, todayDiary, board } = sState.home;
  const terms = preset.terms;
  const band = classroom.gradeBand;
  const tabs = tabLabels(band, terms);
  const xpLeft = Math.max(0, student.neededXp - student.currentXp);
  const xpPct = Math.min(100, Math.round((student.currentXp / Math.max(1, student.neededXp)) * 100));
  const unreadReply = todayDiary?.teacherReply ? 1 : 0;

  let bodyHtml = '';
  if (sState.tab === 'home') bodyHtml = renderHome(preset, terms);
  else if (sState.tab === 'work') bodyHtml = renderWork(sState.home, terms);
  else if (sState.tab === 'wallet') bodyHtml = renderWallet(preset, terms);
  else if (sState.tab === 'shop') bodyHtml = renderShop(preset, terms);
  else if (sState.tab === 'calendar') bodyHtml = renderCalendar(preset, terms);
  else if (sState.tab === 'growth') bodyHtml = renderStatusBoard(preset, terms) + renderGrowth(preset, terms);
  else if (sState.tab === 'friends') bodyHtml = renderFriends();
  else if (sState.tab === 'fame') bodyHtml = renderFame();

  container.innerHTML = `
    <div class="container">
      <div class="topbar">
        <div class="brand-mark" id="s-logo-home">
          <div class="brand-mark-badge">🏡</div>
          <div>
            <div style="line-height:1.1;">${esc(classroom.className)}</div>
            <div class="small text-muted" style="font-size:0.75rem;font-weight:700;">${preset.icon} ${esc(preset.shortLabel)} 마을 · 화폐: 위드</div>
          </div>
        </div>
        <div class="flex">
          <span class="pill pill-mint streak-pill">🔥 ${student.streakCount}일 연속 일기</span>
          <button class="btn btn-ghost btn-sm" id="s-logout-btn">로그아웃</button>
        </div>
      </div>

      <div class="profile-banner">
        <div class="profile-avatar-wrap">
          <div class="profile-avatar-box" id="s-avatar-click" title="아바타 꾸미기">
            ${renderAvatarSvg(student.avatar, band === 'low' ? 106 : 90)}
          </div>
          ${band === 'low' ? '' : `<div class="lv-emblem" aria-label="레벨 ${student.level}"><small>Lv.</small><b>${student.level}</b></div>`}
        </div>
        <div class="profile-main" style="min-width:0;">
          <div class="flex-wrap" style="gap:8px;margin-bottom:4px;">
            <span class="pill pill-peach title-pill">${esc(student.selectedTitleLabel)}</span>
            ${band === 'low' ? `<span class="pill pill-mint">${esc(terms.level)} ${student.level}</span>` : ''}
          </div>
          <div class="profile-name">${student.number}번 ${esc(student.name)}</div>
          <div class="small text-muted mt-1 xp-caption" style="margin-bottom:5px;">
            ${esc(terms.xp)} ${formatNum(student.currentXp)} / ${formatNum(student.neededXp)}
            ${band === 'low' ? `<span class="text-soft">(누적 ${formatNum(student.xp)})</span>` : `<span class="xp-next">다음 레벨까지 ${formatNum(xpLeft)} XP</span>`}
          </div>
          <div class="progress-track xp-track"><div class="progress-fill" style="width:${xpPct}%;"></div></div>
        </div>
        <div class="profile-stats">
          <div class="stat-chip">
            ${renderWithCoin(32)}
            <div>
              <div class="stat-chip-value">${formatNum(student.balance)} <span style="font-size:0.9rem;">위드</span></div>
              <div class="stat-chip-label">${esc(terms.balance)}</div>
            </div>
          </div>
          ${
            classroom.enableBank
              ? `<div class="stat-chip">
                  <span style="font-size:26px;">🏦</span>
                  <div>
                    <div class="stat-chip-value">${formatNum(student.savingsBalance)} <span style="font-size:0.9rem;">위드</span></div>
                    <div class="stat-chip-label">저축 잔액</div>
                  </div>
                </div>`
              : ''
          }
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${sState.tab === 'home' ? 'active' : ''}" data-s-tab="home">${esc(tabs.home)}</button>
        <button class="tab-btn ${sState.tab === 'work' ? 'active' : ''}" data-s-tab="work">${esc(tabs.work)} ${workTabBadge(sState.home)}</button>
        <button class="tab-btn ${sState.tab === 'wallet' ? 'active' : ''}" data-s-tab="wallet">${esc(tabs.wallet)}</button>
        <button class="tab-btn ${sState.tab === 'shop' ? 'active' : ''}" data-s-tab="shop">${esc(tabs.shop)}</button>
        <button class="tab-btn ${sState.tab === 'calendar' ? 'active' : ''}" data-s-tab="calendar">
          ${esc(tabs.calendar)} ${unreadReply ? `<span class="tab-dot">♥</span>` : ''}
        </button>
        <button class="tab-btn ${sState.tab === 'growth' ? 'active' : ''}" data-s-tab="growth">${esc(tabs.growth)}</button>
        <button class="tab-btn ${sState.tab === 'friends' ? 'active' : ''}" data-s-tab="friends">${esc(tabs.friends)}</button>
        <button class="tab-btn ${sState.tab === 'fame' ? 'active' : ''}" data-s-tab="fame">${esc(tabs.fame)}</button>
      </div>

      <div>${bodyHtml}</div>
    </div>
  `;

  container.querySelector('#s-logout-btn')?.addEventListener('click', () => {
    disconnectEvents();
    onLogout();
  });
  container.querySelector('#s-logo-home')?.addEventListener('click', () => {
    sState.tab = 'home';
    paint(container, preset, onLogout, reload);
  });
  container.querySelector('#s-avatar-click')?.addEventListener('click', () => {
    sState.tab = 'growth';
    paint(container, preset, onLogout, reload);
  });
  container.querySelectorAll('[data-peer]').forEach((btn) => {
    btn.addEventListener('click', () => openPeerModal(btn.getAttribute('data-peer')));
  });
  container.querySelectorAll('[data-s-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sState.tab = btn.getAttribute('data-s-tab');
      paint(container, preset, onLogout, reload);
    });
  });

  bindStudentListeners(container, preset, terms, reload, () => paint(container, preset, onLogout, reload));
}

function renderHome(preset, terms) {
  const { classroom, role, todayCheck, todayDiary, board } = sState.home;
  const treePct = Math.min(100, Math.round((board.totalClassXp / Math.max(1, board.missionGoalXp)) * 100));
  const checkBadge =
    todayCheck?.status === 'done'
      ? `<span class="pill pill-mint">오늘 완료! ✅</span>`
      : todayCheck?.status === 'missed'
      ? `<span class="pill pill-rose">다음에 힘내요!</span>`
      : todayCheck?.status === 'absent'
      ? `<span class="pill pill-sky">결석(예외)</span>`
      : sState.home.work?.report
      ? `<span class="pill pill-lavender">보고 완료 📝</span>`
      : `<span class="pill pill-butter">오늘 역할 대기 중</span>`;

  return `
    ${classroom.todayNotice ? `<div class="notice-banner"><span>📢</span><span>${esc(classroom.todayNotice)}</span></div>` : ''}

    <div class="grid grid-2" style="align-items:start;">
      <!-- 핵심: 오늘의 감정일기 칸 (항상 보임!) -->
      <div class="card card-diary" style="grid-column: span 1;">
        <div class="flex-between mb-2">
          <div>
            <h2 style="margin:0;">💜 ${esc(terms.diaryTitle)}</h2>
            <p class="small text-muted" style="margin:4px 0 0;">${esc(terms.diarySubtitle)}</p>
          </div>
          <span class="pill pill-lavender">작성 보상: +${classroom.diaryRewardXp} XP만</span>
        </div>

        ${
          todayDiary?.teacherReply
            ? `<div class="card-soft reply-note mb-2">
                <div class="flex" style="gap:8px;">
                  <span style="font-size:1.5rem;">${esc(todayDiary.teacherSticker || '💛')}</span>
                  <div>
                    <div class="small font-bold reply-note-title">선생님의 따뜻한 답글</div>
                    <div>${esc(todayDiary.teacherReply)}</div>
                  </div>
                </div>
              </div>`
            : ''
        }

        <div class="field mb-2">
          <label>1. 오늘 내 기분은? (최대 3개)</label>
          <div class="emotion-grid">
            ${preset.emotions
              .map((em) => {
                const selected = sState.selectedEmotions.includes(em.id);
                return `
                <button type="button" class="emotion-btn ${selected ? 'selected' : ''}" style="${selected ? `background:${em.color};` : ''}" data-em-pick="${esc(em.id)}">
                  <span class="emotion-emoji">${em.emoji}</span>
                  <span class="emotion-label">${esc(em.label)}</span>
                </button>
              `;
              })
              .join('')}
          </div>
          ${renderCustomEmotionRow(preset)}
        </div>

        <div class="field mb-2">
          <label>2. 그 감정이 얼마나 컸나요?</label>
          <div class="intensity-row">
            ${Array.from({ length: preset.intensityMax }, (_, i) => i + 1)
              .map((lvl) => {
                const label = preset.intensityLabels[lvl - 1] || `${lvl}`;
                return `<button type="button" class="intensity-btn ${sState.intensity === lvl ? 'selected' : ''}" data-int-pick="${lvl}">${esc(label)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <div class="field mb-2">
          <label for="diary-text-area">3. 마음 한 줄 적어보기</label>
          <div class="flex-wrap" style="gap:6px;margin-bottom:4px;">
            ${preset.prompts
              .map((p) => `<button type="button" class="prompt-chip" data-prompt-fill="${esc(p)}">💡 ${esc(p)}</button>`)
              .join('')}
          </div>
          <textarea id="diary-text-area" class="textarea" placeholder="${esc(terms.diaryPlaceholder)}">${esc(sState.diaryContent)}</textarea>
        </div>

        <label class="help-check-box mb-3">
          <input type="checkbox" id="diary-help-check" ${sState.needHelp ? 'checked' : ''} />
          <span>${esc(terms.helpLabel)}</span>
        </label>

        <button type="button" class="btn btn-lavender btn-lg btn-block" id="save-diary-btn">
          ${todayDiary ? `✏️ 오늘 일기 고쳐 저장하기` : `💜 ${esc(terms.saveDiary)} (+${classroom.diaryRewardXp} XP)`}
        </button>
        <p class="small text-soft text-center mt-1" style="margin-bottom:0;">🔒 일기는 나와 선생님만 볼 수 있어요. 친구에게는 보이지 않아요!</p>
      </div>

      <!-- 오른쪽 컬럼: 오늘의 미션(중·고) · 1인 1역 · 우리 반 나무 -->
      <div class="stack">
        ${classroom.gradeBand === 'low' ? '' : renderDailyQuests(classroom, role, todayCheck, todayDiary)}
        <div class="card card-economy">
          <div class="flex-between mb-2">
            <h3 style="margin:0;">${role ? esc(role.icon) : '⭐'} 나의 ${esc(terms.role)}</h3>
            ${checkBadge}
          </div>
          ${
            role
              ? `<div>
                  <div style="font-size:1.35rem;font-weight:900;">${esc(role.title)}</div>
                  <p class="text-muted small" style="margin:6px 0 12px;">${esc(role.description)}</p>
                  <div class="flex-wrap">
                    <span class="pill pill-butter">${esc(terms.salary)} ${formatNum(role.salary)} 위드</span>
                    <span class="pill pill-mint">수행 시 +${role.baseXp} XP</span>
                    <span class="pill">급여일: ${esc(classroom.payDayLabel)}</span>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm btn-block mt-2" data-quick-tab="work">${esc(role.icon)} 내 업무 화면 열기 →</button>
                </div>`
              : `<p class="text-muted">아직 역할이 정해지지 않았어요. 선생님께 말씀드려 볼까요?</p>`
          }
        </div>

        <div class="card card-mint">
          <div class="flex-between">
            <div>
              <h3 style="margin:0;">🌳 ${esc(board.missionTitle)}</h3>
              <p class="small text-muted" style="margin:4px 0 8px;">우리 반이 함께 모은 힘: <b>${treePct}%</b></p>
              <span class="pill pill-mint">함께 자라는 마을 나무</span>
            </div>
            ${renderVillageTree(treePct, 118)}
          </div>
          <div class="progress-track mt-2"><div class="progress-fill" style="width:${treePct}%;"></div></div>
        </div>

        <div class="grid grid-2">
          <button type="button" class="card text-center" style="cursor:pointer;" data-quick-tab="shop">
            <div style="font-size:2rem;">🛍️</div>
            <div class="font-bold mt-1">${esc(terms.shop)} 가기</div>
            <div class="small text-muted">위드로 보상·아이템 구매</div>
          </button>
          <button type="button" class="card text-center" style="cursor:pointer;" data-quick-tab="growth">
            <div style="font-size:2rem;">🧸</div>
            <div class="font-bold mt-1">아바타 꾸미기</div>
            <div class="small text-muted">모자·펫·칭호 장착하기</div>
          </button>
        </div>
      </div>
    </div>
  `;
}

// 중·고학년용 오늘의 미션 (고학년은 '일일 퀘스트'): 이미 있는 기록으로 완료 여부만 보여 줘요
function renderDailyQuests(classroom, role, todayCheck, todayDiary) {
  const high = classroom.gradeBand === 'high';
  const quests = [
    { icon: '💜', label: '오늘 감정일기 쓰기', reward: `+${classroom.diaryRewardXp} XP`, done: Boolean(todayDiary) },
  ];
  if (role && todayCheck?.status !== 'absent') {
    quests.push({ icon: role.icon || '⭐', label: `${role.title} 역할 해내기`, reward: `+${role.baseXp} XP`, done: todayCheck?.status === 'done' });
  }
  const doneCount = quests.filter((q) => q.done).length;
  const allDone = doneCount === quests.length;
  return `
    <div class="card quest-card ${allDone ? 'quest-clear' : ''}">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">${high ? '📜 일일 퀘스트' : '⭐ 오늘의 미션'}</h3>
        <span class="quest-count">${doneCount} / ${quests.length}</span>
      </div>
      <div class="stack" style="gap:8px;">
        ${quests
          .map(
            (q) => `<div class="quest-row ${q.done ? 'done' : ''}">
              <span class="quest-check" aria-hidden="true">${q.done ? '✔' : ''}</span>
              <span class="quest-label">${esc(q.icon)} ${esc(q.label)}</span>
              <span class="quest-reward">${q.done ? '완료' : esc(q.reward)}</span>
            </div>`
          )
          .join('')}
      </div>
      ${allDone ? `<p class="small quest-clear-msg">${high ? '오늘의 퀘스트를 모두 클리어했어요!' : '오늘 미션을 모두 해냈어요!'}</p>` : ''}
    </div>
  `;
}

function renderWallet(preset, terms) {
  const { classroom, student, transactions, savingsLogs } = sState.home;
  return `
    <div class="grid ${classroom.enableBank ? 'grid-2' : ''}">
      <div class="card card-economy">
        <div class="flex-between mb-2">
          <h3 style="margin:0;">📒 ${esc(terms.wallet)} 내역</h3>
          <span class="pill pill-butter">${renderWithCoin(18)} ${formatNum(student.balance)} 위드</span>
        </div>
        ${
          transactions.length
            ? `<div class="stack" style="max-height:460px;overflow-y:auto;">
              ${transactions
                .map((tx) => {
                  const badge = txTypeLabel(tx.type, terms);
                  return `
                  <div class="list-row">
                    <div>
                      <div class="flex" style="gap:6px;">
                        <span class="pill ${badge.cls}">${esc(badge.label)}</span>
                        <span class="font-bold small">${esc(tx.reason)}</span>
                      </div>
                      <div class="small text-soft">${formatDateTime(tx.createdAt)} · 잔액 ${formatNum(tx.balanceAfter)} 위드</div>
                    </div>
                    <div class="font-bold ${tx.amount >= 0 ? 'amt-plus' : 'amt-minus'}">
                      ${tx.amount >= 0 ? '+' : ''}${formatNum(tx.amount)} 위드
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>`
            : `<p class="text-muted">아직 거래 내역이 없어요.</p>`
        }
      </div>

      ${
        classroom.enableBank
          ? `<div class="card card-mint">
              <h3 style="margin:0 0 6px;">🏦 ${esc(terms.bank)} (저축)</h3>
              <p class="small text-muted" style="margin:0 0 12px;">모아둔 위드를 저축하면 선생님이 이자(<b>${classroom.bankInterestRate}%</b>)를 지급해요!</p>
              <div class="card-soft mb-3 flex-between">
                <span class="font-bold">내 저축액</span>
                <span style="font-size:1.3rem;font-weight:900;color:var(--mint-dark);">${formatNum(student.savingsBalance)} 위드</span>
              </div>
              <form id="savings-form" class="stack">
                <div class="field">
                  <label for="sav-amount">금액 (위드)</label>
                  <input id="sav-amount" type="number" min="1" class="input" placeholder="예: 50" required />
                </div>
                <div class="grid grid-2">
                  <button type="submit" class="btn btn-mint" data-sav-type="deposit">입금(저축)</button>
                  <button type="submit" class="btn btn-ghost" data-sav-type="withdraw">출금(찾기)</button>
                </div>
              </form>
              ${
                savingsLogs.length
                  ? `<div class="mt-3"><div class="small font-bold text-muted mb-2">최근 저축 기록</div>
                    <div class="stack" style="gap:6px;">
                      ${savingsLogs
                        .slice(0, 6)
                        .map(
                          (l) => `<div class="flex-between small">
                            <span>${l.type === 'deposit' ? '저축 입금' : l.type === 'interest' ? '✨ 이자 지급' : l.type === 'reset' ? '🎬 시즌 마무리' : '저축 출금'} (${formatDateTime(l.createdAt)})</span>
                            <span class="font-bold">${l.type === 'withdraw' || l.type === 'reset' ? '-' : '+'}${formatNum(l.amount)} 위드</span>
                          </div>`
                        )
                        .join('')}
                    </div></div>`
                  : ''
              }
            </div>`
          : ''
      }
    </div>
    ${renderTransferAndCredit()}
  `;
}

function renderTransferAndCredit() {
  const { classroom, student, classmates = [], transfers = [], credit } = sState.home;
  const showTransfer = classroom.enableTransfer || transfers.length;
  if (!showTransfer && !credit) return '';
  const statusPill = {
    pending: '<span class="pill pill-butter">선생님 확인 중</span>',
    completed: '<span class="pill pill-mint">완료</span>',
    rejected: '<span class="pill pill-rose">반려됨</span>',
    canceled: '<span class="pill">취소함</span>',
  };
  const transferCard = showTransfer
    ? `<div class="card card-economy">
        <h3 style="margin:0 0 6px;">🤝 친구에게 위드 보내기</h3>
        ${
          classroom.enableTransfer
            ? `<p class="small text-muted" style="margin:0 0 12px;">하루에 <b>${formatNum(classroom.transferDailyLimit)} 위드</b>까지 보낼 수 있어요.${classroom.transferNeedsApproval ? ' 선생님이 확인하면 친구 통장으로 옮겨져요.' : ''}</p>
              <form id="transfer-form" class="stack">
                <div class="field">
                  <label for="trf-to">받는 친구</label>
                  <select id="trf-to" class="select" required>
                    <option value="">친구를 골라 주세요</option>
                    ${classmates.map((c) => `<option value="${esc(c.id)}">${c.number}번 ${esc(c.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="grid grid-2">
                  <div class="field"><label for="trf-amount">금액 (위드)</label><input id="trf-amount" type="number" min="1" class="input" placeholder="예: 20" required /></div>
                  <div class="field"><label for="trf-memo">한마디 (선택)</label><input id="trf-memo" class="input" maxlength="40" placeholder="예: 연필 고마워!" /></div>
                </div>
                <button type="submit" class="btn btn-primary">보내기</button>
              </form>`
            : `<p class="small text-muted">지금은 송금 기능이 꺼져 있어요.</p>`
        }
        ${
          transfers.length
            ? `<div class="mt-3"><div class="small font-bold text-muted mb-2">최근 송금</div><div class="stack" style="gap:6px;">
              ${transfers
                .slice(0, 8)
                .map((t) => {
                  const sent = t.fromStudentId === student.id;
                  return `<div class="list-row">
                    <div class="small">
                      <div class="font-bold">${sent ? `➡️ ${esc(t.to.name)}에게` : `⬅️ ${esc(t.from.name)}에게서`} ${formatNum(t.amount)} 위드 ${statusPill[t.status] || ''}</div>
                      <div class="text-soft">${t.memo ? `“${esc(t.memo)}” · ` : ''}${formatDateTime(t.createdAt)}</div>
                    </div>
                    ${sent && t.status === 'pending' ? `<button class="btn btn-ghost btn-sm" data-cancel-trf="${esc(t.id)}">취소</button>` : ''}
                  </div>`;
                })
                .join('')}
            </div></div>`
            : ''
        }
      </div>`
    : '';
  const creditCard = credit
    ? `<div class="card card-mint">
        <h3 style="margin:0 0 6px;">🌟 나의 신용등급</h3>
        <p class="small text-muted" style="margin:0 0 12px;">최근 30일 동안의 생활 습관으로 정해져요. 나와 선생님만 볼 수 있어요.</p>
        <div class="flex mb-3" style="gap:14px;">
          <div style="font-size:3rem;font-weight:900;color:var(--mint-dark);line-height:1;">${esc(credit.grade)}</div>
          <div>
            <div class="font-bold">${esc(credit.label)} · ${credit.score}점</div>
            <div class="small text-muted">${credit.interestBonus ? `저축 이자를 <b>+${credit.interestBonus}%p</b> 더 받아요!` : 'A·B등급이 되면 저축 이자를 더 받아요.'}</div>
          </div>
        </div>
        <div class="stack" style="gap:10px;">
          ${credit.parts
            .map(
              (pt) => `<div>
                <div class="flex-between small"><span class="font-bold">${esc(pt.label)}</span><span>${pt.points} / ${pt.max}</span></div>
                <div class="progress-track" style="margin:4px 0;"><div class="progress-fill" style="width:${Math.round((pt.points / pt.max) * 100)}%;"></div></div>
                <div class="small text-soft">${esc(pt.detail)} · ${esc(pt.tip)}</div>
              </div>`
            )
            .join('')}
        </div>
      </div>`
    : '';
  return `<div class="grid ${transferCard && creditCard ? 'grid-2' : ''} mt-3">${transferCard}${creditCard}</div>`;
}

function renderShop(preset, terms) {
  const { student, shopItems, purchases } = sState.home;
  const owned = new Set(student.ownedAvatarItems || []);
  const ownedTitles = new Set((student.ownedTitles || []).map((t) => t.id));
  const section = SHOP_SECTIONS.find((x) => x.id === sState.shopFilter) || SHOP_SECTIONS[0];
  const items = shopItems.filter((i) => section.categories.includes(i.category));
  const pendingIds = new Set(purchases.filter((p) => p.status === 'pending').map((p) => p.itemId));

  return `
    <div class="flex-between mb-2">
      <div class="flex-wrap">
        ${SHOP_SECTIONS.map(
          (sec) => `<button class="btn btn-sm ${sec.id === section.id ? 'btn-butter' : 'btn-ghost'}" data-shop-filter="${sec.id}">${sec.icon} ${esc(sec.label)}</button>`
        ).join('')}
      </div>
      <span class="pill pill-butter">${renderWithCoin(18)} 쓸 수 있는 위드: ${formatNum(student.balance)}</span>
    </div>
    <p class="small text-muted" style="margin:0 0 14px;">${section.icon} ${esc(section.desc)}</p>

    <div class="shop-grid mb-3">
      ${items.length ? '' : '<p class="text-muted small">아직 이 가게에 상품이 없어요.</p>'}
      ${items
        .map((i) => {
          const isOwned =
            (i.category === 'avatar' && i.avatarItemId && owned.has(i.avatarItemId)) ||
            (i.category === 'title' && ownedTitles.has(shopTitleId(i.id)));
          const isWaiting = (i.category === 'avatar' || i.category === 'title') && pendingIds.has(i.id);
          const cantAfford = student.balance < i.price;
          const soldOut = i.stock <= 0;
          return `
          <div class="shop-card">
            <div class="flex-between">
              <div class="shop-icon">${esc(i.icon)}</div>
              ${i.category === 'snack' ? `<span class="pill ${soldOut ? 'pill-rose' : 'pill-peach'}">${soldOut ? '다 떨어짐' : `남은 개수 ${i.stock}`}</span>` : ''}
              ${i.category === 'privilege' ? '<span class="pill pill-butter">특별권</span>' : ''}
            </div>
            ${
              i.category === 'title'
                ? `<div><span class="pill pill-peach" style="font-size:0.95rem;">${esc(i.name)}</span></div>`
                : `<div class="font-bold">${esc(i.name)}</div>`
            }
            <div class="small text-muted" style="flex:1;">${esc(i.description)}</div>
            <div class="flex-between mt-1">
              <span class="font-bold" style="color:var(--butter-dark);">${formatNum(i.price)} 위드</span>
              ${
                isOwned
                  ? `<span class="pill pill-mint">가지고 있어요</span>`
                  : isWaiting
                  ? `<span class="pill pill-butter">승인 대기</span>`
                  : `<button class="btn btn-primary btn-sm" data-buy-item="${esc(i.id)}" ${cantAfford || soldOut ? 'disabled' : ''}>${soldOut ? '품절' : '구매 신청'}</button>`
              }
            </div>
          </div>
        `;
        })
        .join('')}
    </div>

    ${section.id === 'title' ? renderTitleProposalBox(sState.home) : ''}

    <div class="card">
      <h3 style="margin:0 0 10px;">📦 내 구매 요청 · 쿠폰함</h3>
      ${
        purchases.length
          ? `<div class="stack">
            ${purchases
              .map((p) => {
                const stBadge =
                  p.status === 'pending'
                    ? '<span class="pill pill-butter">승인 대기</span>'
                    : p.status === 'approved'
                    ? `<span class="pill pill-mint">${p.category === 'snack' ? '승인됨 · 선생님께 받기' : '승인됨'}</span>`
                    : p.status === 'used'
                    ? `<span class="pill">${p.category === 'snack' ? '받았어요' : '사용 완료'}</span>`
                    : '<span class="pill pill-rose">반려됨</span>';
                return `
                <div class="list-row">
                  <div class="flex">
                    <span style="font-size:1.35rem;">${esc(p.icon)}</span>
                    <div>
                      <div class="font-bold">${esc(p.itemName)} ${stBadge}</div>
                      <div class="small text-muted">${formatNum(p.priceSnapshot)} 위드 · ${formatDateTime(p.createdAt)}</div>
                    </div>
                  </div>
                  ${p.status === 'approved' && ['coupon', 'privilege'].includes(p.category) ? `<button class="btn btn-mint btn-sm" data-use-coupon="${esc(p.id)}">쿠폰 사용하기</button>` : ''}
                </div>
              `;
              })
              .join('')}
          </div>`
          : `<p class="text-muted small">아직 구매 신청한 상품이 없어요.</p>`
      }
    </div>
  `;
}

function renderCalendar(preset) {
  const { diaries, today } = sState.home;
  const year = sState.calYear;
  const month = sState.calMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const diaryMap = Object.fromEntries(diaries.map((d) => [d.date, d]));

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push('<div class="cal-cell empty"></div>');
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const entry = diaryMap[dateStr];
    const firstEm = entry && entry.emotions?.length ? resolveEmotion(entry.emotions[0], preset) : null;
    cells.push(`
      <button type="button" class="cal-cell ${entry ? 'has-entry' : ''} ${dateStr === today ? 'is-today' : ''}" style="${firstEm ? `background:${firstEm.color};` : ''}" data-cal-date="${dateStr}">
        <span>${day}</span>
        ${firstEm ? `<span style="font-size:1.25rem;line-height:1;">${firstEm.emoji}</span>` : ''}
        ${entry?.teacherReply ? `<span style="font-size:0.65rem;">💌</span>` : ''}
      </button>
    `);
  }

  return `
    <div class="card card-diary">
      <div class="flex-between mb-3">
        <button class="btn btn-ghost btn-sm" id="cal-prev-btn">← 이전 달</button>
        <h3 style="margin:0;">📅 ${year}년 ${month + 1}월 나의 마음 달력</h3>
        <button class="btn btn-ghost btn-sm" id="cal-next-btn">다음 달 →</button>
      </div>
      <div class="calendar-grid">
        ${['일', '월', '화', '수', '목', '금', '토'].map((w) => `<div class="cal-day-head">${w}</div>`).join('')}
        ${cells.join('')}
      </div>
      <p class="small text-soft text-center mt-2" style="margin-bottom:0;">색칠된 날짜를 누르면 그날 쓴 내 일기와 선생님 답글을 볼 수 있어요!</p>
      <div class="text-center mt-3">
        <button type="button" class="btn btn-lavender" id="open-review-btn">🌈 ${month + 1}월 마음 회고 카드 보기</button>
      </div>
    </div>
  `;
}

function renderGrowth(preset) {
  const { student, classroom } = sState.home;
  const owned = new Set(student.ownedAvatarItems || []);
  const hats = [
    { id: null, label: '없음', icon: '—' },
    { id: 'straw_hat', label: '밀짚모자', icon: '👒' },
    { id: 'flower', label: '꽃핀', icon: '🌼' },
    { id: 'crown', label: '왕관', icon: '👑' },
  ];
  const pets = [
    { id: null, label: '없음', icon: '—' },
    { id: 'bear', label: '아기 곰', icon: '🧸' },
    { id: 'bunny', label: '토끼', icon: '🐰' },
  ];
  const bgs = [
    { id: 'cream', label: '크림', icon: '🥛' },
    { id: 'mint', label: '민트 숲', icon: '🌿' },
    { id: 'sunset', label: '노을 언덕', icon: '🌅' },
  ];

  return `
    <div class="grid grid-2">
      <div class="card">
        <h3 style="margin:0 0 12px;">🧸 내 아바타 꾸미기</h3>
        <div class="flex" style="justify-content:center;margin-bottom:16px;">
          ${renderAvatarSvg(student.avatar, 132)}
        </div>
        <div class="field mb-2">
          <label>캐릭터 친구 (무료 변경)</label>
          <div class="flex-wrap" style="gap:6px;">
            ${SPECIES_OPTIONS.map((sp) => `<button type="button" class="btn btn-sm ${student.avatar.species === sp.id ? 'btn-butter' : 'btn-ghost'}" data-av-species="${sp.id}">${sp.label}</button>`).join('')}
          </div>
        </div>
        <div class="field mb-2">
          <label>색깔</label>
          <div class="flex-wrap" style="gap:8px;">
            ${COLOR_OPTIONS.map((c) => `<button type="button" style="width:32px;height:32px;border-radius:50%;background:${c};border:3px solid ${student.avatar.bodyColor === c ? 'var(--peach)' : 'var(--surface)'};box-shadow:0 2px 6px rgba(0,0,0,0.12);cursor:pointer;" data-av-color="${c}"></button>`).join('')}
          </div>
        </div>
        <div class="field mb-2">
          <label>모자 (상점에서 위드로 구매)</label>
          <div class="flex-wrap" style="gap:6px;">
            ${hats
              .map((h) => {
                const ok = h.id === null || owned.has(h.id);
                return `<button type="button" class="btn btn-sm ${student.avatar.hat === h.id ? 'btn-lavender' : 'btn-ghost'}" data-av-hat="${h.id || ''}" ${ok ? '' : 'disabled'}>${h.icon} ${h.label}</button>`;
              })
              .join('')}
          </div>
        </div>
        <div class="field mb-2">
          <label>함께하는 펫</label>
          <div class="flex-wrap" style="gap:6px;">
            ${pets
              .map((p) => {
                const ok = p.id === null || owned.has(p.id);
                return `<button type="button" class="btn btn-sm ${student.avatar.pet === p.id ? 'btn-lavender' : 'btn-ghost'}" data-av-pet="${p.id || ''}" ${ok ? '' : 'disabled'}>${p.icon} ${p.label}</button>`;
              })
              .join('')}
          </div>
        </div>
        <div class="field">
          <label>배경</label>
          <div class="flex-wrap" style="gap:6px;">
            ${bgs
              .map((b) => {
                const ok = b.id === 'cream' || owned.has(b.id);
                return `<button type="button" class="btn btn-sm ${student.avatar.bg === b.id ? 'btn-lavender' : 'btn-ghost'}" data-av-bg="${b.id}" ${ok ? '' : 'disabled'}>${b.icon} ${b.label}</button>`;
              })
              .join('')}
          </div>
        </div>
      </div>

      <div class="stack">
        <div class="card card-mint">
          <h3 style="margin:0 0 10px;">🏷️ 내 칭호 선택</h3>
          <div class="small font-bold text-muted mb-2">⬆️ 레벨로 연 칭호</div>
          <div class="flex-wrap">
            ${student.unlockedTitles
              .filter((t) => t.source !== 'shop')
              .map(
                (t) => `<button type="button" class="btn btn-sm ${student.selectedTitleId === t.id ? 'btn-mint' : 'btn-ghost'}" data-av-title="${esc(t.id)}">${esc(t.label)}</button>`
              )
              .join('')}
          </div>
          <div class="small font-bold text-muted mb-2 mt-3">🏷️ 칭호샵에서 산 칭호</div>
          <div class="flex-wrap">
            ${
              student.unlockedTitles.some((t) => t.source === 'shop')
                ? student.unlockedTitles
                    .filter((t) => t.source === 'shop')
                    .map(
                      (t) => `<button type="button" class="btn btn-sm ${student.selectedTitleId === t.id ? 'btn-mint' : 'btn-ghost'}" data-av-title="${esc(t.id)}">${esc(t.icon || '🏷️')} ${esc(t.label)}</button>`
                    )
                    .join('')
                : `<button type="button" class="btn btn-sm btn-ghost" data-quick-tab="shop" data-go-title-shop="1">칭호샵 구경하기 →</button>`
            }
          </div>
          <p class="small text-muted mt-2" style="margin-bottom:0;">레벨이 오르면 새 칭호가 열리고, 칭호샵에서 위드로 특별한 칭호를 살 수도 있어요. (위드를 써도 레벨은 떨어지지 않아요.)</p>
        </div>

        <div class="card">
          <h3 style="margin:0 0 10px;">🏅 획득한 뱃지 (${student.badges.length})</h3>
          ${
            student.badges.length
              ? `<div class="grid grid-2" style="gap:10px;">
                ${student.badges
                  .map(
                    (b) => `<div class="card-soft flex" style="padding:12px;">
                      <span style="font-size:1.7rem;">${esc(b.icon)}</span>
                      <div>
                        <div class="font-bold small">${esc(b.name)}</div>
                        <div class="text-muted" style="font-size:0.75rem;">${esc(b.desc)}</div>
                      </div>
                    </div>`
                  )
                  .join('')}
              </div>`
              : `<p class="text-muted small">감정일기와 1인 1역을 이어가면 멋진 뱃지가 모여요!</p>`
          }
        </div>

        ${
          (sState.home.seasonRecords || []).length
            ? `<div class="card card-economy">
                <h3 style="margin:0 0 10px;">🏆 지난 시즌 나의 기록</h3>
                <div class="stack">
                  ${sState.home.seasonRecords
                    .map(
                      (r) => `<div class="card-soft">
                        <div class="font-bold">${esc(r.seasonName)} <span class="pill pill-mint">Lv.${r.level}</span> <span class="pill">${esc(r.title)}</span></div>
                        <div class="small text-muted mt-1">XP ${formatNum(r.xp)} · 감정일기 ${r.diaryCount}편 · 역할 완료 ${r.roleDone}회 · 위드 ${formatNum(r.balance)}${r.savings ? ` (저축 ${formatNum(r.savings)})` : ''}</div>
                        ${r.badges.length ? `<div class="mt-1">${r.badges.map((b) => `<span title="${esc(b.name)}" style="font-size:1.2rem;">${b.icon}</span>`).join(' ')}</div>` : ''}
                      </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          classroom.allowStudentPinChange
            ? `<div class="card">
                <h3 style="margin:0 0 8px;">🔑 내 비밀번호 바꾸기 (4자리 숫자)</h3>
                <form id="change-pin-form" class="grid grid-2">
                  <input name="oldPin" type="password" inputmode="numeric" maxlength="4" class="input" placeholder="지금 4자리" required />
                  <input name="newPin" type="password" inputmode="numeric" maxlength="4" class="input" placeholder="새 4자리" required />
                  <button type="submit" class="btn btn-ghost btn-sm" style="grid-column:1 / -1;">비밀번호 변경</button>
                </form>
              </div>`
            : ''
        }
      </div>
    </div>
  `;
}

function bindStudentListeners(container, preset, terms, reload, repaint) {
  bindStudentWork(container, sState.home, reload, repaint); // v1.4 내 업무 · 칭호 제안
  // Quick tab buttons
  container.querySelectorAll('[data-quick-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.hasAttribute('data-go-title-shop')) sState.shopFilter = 'title';
      sState.tab = btn.getAttribute('data-quick-tab');
      repaint();
    });
  });

  // Emotion diary
  container.querySelectorAll('[data-em-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-em-pick');
      if (sState.selectedEmotions.includes(id)) {
        sState.selectedEmotions = sState.selectedEmotions.filter((x) => x !== id);
      } else if (sState.selectedEmotions.length < 3) {
        sState.selectedEmotions = [...sState.selectedEmotions, id];
      } else {
        showToast('감정은 최대 3개까지 고를 수 있어요!', 'lavender');
        return;
      }
      const ta = container.querySelector('#diary-text-area');
      if (ta) sState.diaryContent = ta.value;
      repaint();
    });
  });
  container.querySelector('#custom-emotion-btn')?.addEventListener('click', () => {
    const ta = container.querySelector('#diary-text-area');
    if (ta) sState.diaryContent = ta.value;
    openCustomEmotionModal(repaint);
  });
  container.querySelectorAll('[data-int-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sState.intensity = Number(btn.getAttribute('data-int-pick'));
      const ta = container.querySelector('#diary-text-area');
      if (ta) sState.diaryContent = ta.value;
      repaint();
    });
  });
  container.querySelectorAll('[data-prompt-fill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ta = container.querySelector('#diary-text-area');
      if (!ta) return;
      const text = btn.getAttribute('data-prompt-fill');
      ta.value = ta.value ? `${ta.value}\n${text} ` : `${text} `;
      sState.diaryContent = ta.value;
      ta.focus();
    });
  });
  container.querySelector('#diary-text-area')?.addEventListener('input', (e) => {
    sState.diaryContent = e.target.value;
  });
  container.querySelector('#diary-help-check')?.addEventListener('change', (e) => {
    sState.needHelp = e.target.checked;
  });
  container.querySelector('#save-diary-btn')?.addEventListener('click', async () => {
    const content = container.querySelector('#diary-text-area')?.value || sState.diaryContent;
    const needHelp = container.querySelector('#diary-help-check')?.checked ?? sState.needHelp;
    try {
      const res = await api('/api/student/diaries', {
        method: 'POST',
        body: {
          emotions: sState.selectedEmotions,
          intensity: sState.intensity,
          content,
          needHelp,
        },
      });
      if (res.leveledUp) {
        showLevelUpModal(res.newLevel, `Lv.${res.newLevel} 레벨 업!`);
      } else if (res.isNew) {
        const bonusTxt = res.streakBonusXp ? ` (연속 보너스 +${res.streakBonusXp} XP 포함!)` : '';
        showToast(`오늘 마음을 기록했어요! +${res.xpAwarded} XP${bonusTxt}`, 'lavender', 3400);
      } else {
        showToast('오늘 감정일기를 예쁘게 고쳤어요! 💜', 'lavender');
      }
      await reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });

  // Savings
  let savType = 'deposit';
  container.querySelectorAll('[data-sav-type]').forEach((b) => {
    b.addEventListener('click', () => {
      savType = b.getAttribute('data-sav-type');
    });
  });
  container.querySelector('#savings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/student/savings', {
        method: 'POST',
        body: { type: savType, amount: Number(container.querySelector('#sav-amount').value) },
      });
      showToast(savType === 'deposit' ? '저축했어요! 🐷' : '통장으로 찾았어요!', 'mint');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });

  // Phase 3: 송금 · 회고 카드
  container.querySelector('#transfer-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/student/transfers', {
        method: 'POST',
        body: {
          toStudentId: container.querySelector('#trf-to').value,
          amount: Number(container.querySelector('#trf-amount').value),
          memo: container.querySelector('#trf-memo').value.trim(),
        },
      });
      showToast(res.transfer.status === 'completed' ? '친구에게 위드를 보냈어요! 🤝' : '송금 신청을 보냈어요! 선생님이 확인하면 옮겨져요.', 'mint', 3200);
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  container.querySelectorAll('[data-cancel-trf]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/student/transfers/${btn.getAttribute('data-cancel-trf')}/cancel`, { method: 'POST' });
        showToast('송금 신청을 취소했어요.', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });
  container.querySelector('#open-review-btn')?.addEventListener('click', async () => {
    const month = `${sState.calYear}-${String(sState.calMonth + 1).padStart(2, '0')}`;
    try {
      openReviewModal(await api(`/api/student/review?month=${month}`));
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });

  // Shop
  container.querySelectorAll('[data-shop-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sState.shopFilter = btn.getAttribute('data-shop-filter');
      repaint();
    });
  });
  container.querySelectorAll('[data-buy-item]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api('/api/student/purchases', {
          method: 'POST',
          body: { itemId: btn.getAttribute('data-buy-item') },
        });
        showToast('선생님께 구매 신청을 보냈어요! 🎁', 'mint');
        reload();
      } catch (err) {
        showToast(err.message, 'peach');
      }
    });
  });
  container.querySelectorAll('[data-use-coupon]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/student/purchases/${btn.getAttribute('data-use-coupon')}/use`, { method: 'POST' });
      showToast('쿠폰을 사용 완료했어요! 🎉', 'mint');
      reload();
    });
  });

  // Calendar
  container.querySelector('#cal-prev-btn')?.addEventListener('click', () => {
    if (sState.calMonth === 0) {
      sState.calYear -= 1;
      sState.calMonth = 11;
    } else sState.calMonth -= 1;
    repaint();
  });
  container.querySelector('#cal-next-btn')?.addEventListener('click', () => {
    if (sState.calMonth === 11) {
      sState.calYear += 1;
      sState.calMonth = 0;
    } else sState.calMonth += 1;
    repaint();
  });
  container.querySelectorAll('[data-cal-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dateStr = btn.getAttribute('data-cal-date');
      const entry = sState.home.diaries.find((d) => d.date === dateStr);
      if (!entry) return;
      openModal(`
        <h3 style="margin:0 0 8px;">📅 ${esc(dateStr)} 내 마음 기록</h3>
        <div class="flex-wrap mb-2">
          ${(entry.emotions || [])
            .map((eid) => {
              const em = resolveEmotion(eid, preset);
              return `<span class="pill" style="background:${em.color};border-color:transparent;color:#3d352e;">${em.emoji} ${esc(em.label)}</span>`;
            })
            .join('')}
          <span class="pill pill-lavender">강도 ${entry.intensity}/${preset.intensityMax}</span>
        </div>
        <div class="card-soft mb-2" style="white-space:pre-wrap;">${esc(entry.content || '(표정으로 남긴 기록이에요)')}</div>
        ${
          entry.teacherReply
            ? `<div class="card-soft reply-note">
                <div class="font-bold small">선생님 답글 ${esc(entry.teacherSticker || '💛')}</div>
                <div>${esc(entry.teacherReply)}</div>
              </div>`
            : ''
        }
        <div class="mt-3 text-center"><button class="btn btn-lavender btn-sm" onclick="document.getElementById('wv-modal-backdrop').click()">닫기</button></div>
      `);
    });
  });

  // Avatar & Title
  const saveAvatar = async (patch) => {
    await api('/api/student/avatar', { method: 'POST', body: patch });
    showToast('꾸미기가 저장되었어요! ✨', 'lavender');
    reload();
  };
  container.querySelectorAll('[data-av-species]').forEach((b) =>
    b.addEventListener('click', () => saveAvatar({ species: b.getAttribute('data-av-species') }))
  );
  container.querySelectorAll('[data-av-color]').forEach((b) =>
    b.addEventListener('click', () => saveAvatar({ bodyColor: b.getAttribute('data-av-color') }))
  );
  container.querySelectorAll('[data-av-hat]').forEach((b) =>
    b.addEventListener('click', () => saveAvatar({ hat: b.getAttribute('data-av-hat') || null }))
  );
  container.querySelectorAll('[data-av-pet]').forEach((b) =>
    b.addEventListener('click', () => saveAvatar({ pet: b.getAttribute('data-av-pet') || null }))
  );
  container.querySelectorAll('[data-av-bg]').forEach((b) =>
    b.addEventListener('click', () => saveAvatar({ bg: b.getAttribute('data-av-bg') }))
  );
  container.querySelectorAll('[data-av-title]').forEach((b) =>
    b.addEventListener('click', () => saveAvatar({ selectedTitleId: b.getAttribute('data-av-title') }))
  );

  // PIN change
  container.querySelector('#change-pin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/student/pin', {
        method: 'POST',
        body: { oldPin: e.target.oldPin.value, newPin: e.target.newPin.value },
      });
      e.target.reset();
      showToast('비밀번호가 바뀌었어요! 🔑', 'mint');
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
}

function openReviewModal(r) {
  const [y, m] = r.month.split('-');
  openModal(
    `
    <div class="text-center mb-3">
      <div style="font-size:2rem;">🌈</div>
      <h2 style="margin:4px 0;">${y}년 ${Number(m)}월 나의 마음 회고 카드</h2>
      <div class="small text-muted">${esc(r.studentName)} · Lv.${r.level} ${esc(r.title)}</div>
    </div>
    <div class="grid grid-4 mb-3" style="gap:10px;">
      <div class="kpi-card"><div class="kpi-value">${r.diaryCount}<span class="small">/${r.possibleDays}일</span></div><div class="kpi-label">감정일기</div></div>
      <div class="kpi-card"><div class="kpi-value">${r.longestStreak}일</div><div class="kpi-label">가장 긴 연속 기록</div></div>
      <div class="kpi-card"><div class="kpi-value">+${formatNum(r.xpTotal)}</div><div class="kpi-label">이번 달 XP</div></div>
      <div class="kpi-card"><div class="kpi-value">${r.repliesReceived}개</div><div class="kpi-label">선생님 답글</div></div>
    </div>
    <div class="card-soft mb-2">
      <div class="small font-bold text-muted mb-2">이번 달 가장 많이 느낀 감정</div>
      ${
        r.topEmotions.length
          ? `<div class="flex-wrap">${r.topEmotions.map((e) => `<span class="pill" style="background:${e.color};border-color:transparent;color:#3d352e;">${e.emoji} ${esc(e.label)} ${e.count}번</span>`).join('')}</div>`
          : '<div class="small text-muted">이번 달에는 아직 기록이 없어요.</div>'
      }
    </div>
    ${
      r.warmSentences.length
        ? `<div class="card-soft reply-note mb-2">
            <div class="small font-bold text-muted mb-2">💛 내가 쓴 따뜻한 문장</div>
            ${r.warmSentences.map((w) => `<div class="mb-2">“${esc(w.text)}” <span class="small text-soft">${esc(w.date.slice(5))}</span></div>`).join('')}
          </div>`
        : ''
    }
    <div class="card-soft mb-2">
      <div class="small font-bold text-muted mb-2">✨ 이렇게 성장했어요</div>
      <div class="small">감정일기 +${formatNum(r.xpBy.diary)} XP · 1인 1역 +${formatNum(r.xpBy.role)} XP (완료 ${r.roleDone}회) · 칭찬 +${formatNum(r.xpBy.praise)} XP</div>
      ${r.strengths.length ? `<div class="small mt-1">칭찬받은 강점: ${r.strengths.map((x) => `${x.emoji} ${esc(x.label)}`).join(' · ')}</div>` : ''}
    </div>
    <p class="text-center font-bold" style="margin:14px 0;">${esc(r.cheer)}</p>
    <div class="text-center"><button class="btn btn-lavender btn-sm" onclick="document.getElementById('wv-modal-backdrop').click()">닫기</button></div>
  `,
    { wide: true }
  );
}


/* ---------- 내 감정 직접 쓰기 ---------- */
function renderCustomEmotionRow(preset) {
  const presetIds = new Set(preset.emotions.map((e) => e.id));
  const past = [];
  for (const d of sState.home.diaries || []) {
    for (const t of d.emotions || []) if (!presetIds.has(t) && !past.includes(t)) past.push(t);
  }
  const chips = [...new Set([...sState.selectedEmotions.filter((t) => !presetIds.has(t)), ...past])].slice(0, 6);
  return `
    <div class="custom-emotion-row">
      ${chips
        .map((t) => {
          const em = resolveEmotion(t, preset);
          const selected = sState.selectedEmotions.includes(t);
          return `<button type="button" class="emotion-btn emotion-btn-custom ${selected ? 'selected' : ''}" style="${selected ? `background:${em.color};` : ''}" data-em-pick="${esc(t)}" title="내가 쓴 감정">
            <span class="emotion-emoji">${em.emoji}</span><span class="emotion-label">${esc(em.label)}</span></button>`;
        })
        .join('')}
      <button type="button" class="emotion-btn emotion-btn-add" id="custom-emotion-btn">
        <span class="emotion-emoji">✏️</span><span class="emotion-label">내 감정 직접 쓰기</span>
      </button>
    </div>`;
}

function openCustomEmotionModal(repaint) {
  const groups = [
    ['positive', '좋은 기분'],
    ['neutral', '그저 그래요'],
    ['negative', '힘든 기분'],
  ];
  let picked = '';
  openModal(`
    <h3 style="margin:0 0 6px;">✏️ 내 감정 직접 쓰기</h3>
    <p class="small text-muted" style="margin:0 0 12px;">보기에 없는 감정이 있다면 이름을 붙이고 어울리는 표정을 골라 보세요.</p>
    <div class="field mb-2">
      <label for="ce-label">감정 이름 (${CUSTOM_EMOTION_MAX_LABEL}글자까지)</label>
      <input id="ce-label" class="input" maxlength="${CUSTOM_EMOTION_MAX_LABEL}" placeholder="예: 억울해, 설레, 뿌듯해" autocomplete="off" />
    </div>
    ${groups
      .map(
        ([key, label]) => `
      <div class="field mb-2">
        <label>${label}</label>
        <div class="ce-emoji-grid">
          ${CUSTOM_EMOTION_EMOJIS[key].map((e) => `<button type="button" class="ce-emoji" data-ce-emoji="${e}" aria-label="${label} ${e}">${e}</button>`).join('')}
        </div>
      </div>`
      )
      .join('')}
    <div class="flex-between mt-2" style="gap:8px;">
      <span id="ce-preview" class="pill">표정과 이름을 골라 주세요</span>
      <button type="button" class="btn btn-lavender" id="ce-add">감정 넣기</button>
    </div>
  `);
  const root = document.querySelector('.modal-card') || document;
  const input = root.querySelector('#ce-label');
  const preview = root.querySelector('#ce-preview');
  const update = () => {
    const label = input.value.trim();
    preview.textContent = picked || label ? `${picked || '❔'} ${label || '감정 이름'}` : '표정과 이름을 골라 주세요';
  };
  input.addEventListener('input', update);
  root.querySelectorAll('[data-ce-emoji]').forEach((b) =>
    b.addEventListener('click', () => {
      picked = b.getAttribute('data-ce-emoji');
      root.querySelectorAll('[data-ce-emoji]').forEach((x) => x.classList.toggle('selected', x === b));
      update();
    })
  );
  root.querySelector('#ce-add').addEventListener('click', () => {
    if (!input.value.trim()) return showToast('감정 이름을 적어 주세요.', 'lavender');
    if (!picked) return showToast('어울리는 표정을 하나 골라 주세요.', 'lavender');
    const token = makeCustomEmotion(picked, input.value);
    if (!token) return showToast('감정 이름에 쓸 수 없는 글자가 있어요.', 'lavender');
    if (!sState.selectedEmotions.includes(token)) {
      if (sState.selectedEmotions.length >= 3) return showToast('감정은 최대 3개까지 고를 수 있어요! 하나를 빼고 다시 넣어 주세요.', 'lavender');
      sState.selectedEmotions = [...sState.selectedEmotions, token];
    }
    closeModal();
    repaint();
  });
  setTimeout(() => input.focus(), 50);
}


/* =====================================================================
   v1.3 나의 STATUS · 우리반 친구들 · 명예의 전당
   ===================================================================== */
function statTile(icon, label, value, sub = '') {
  return `<div class="status-tile">
    <div class="status-tile-icon">${icon}</div>
    <div class="status-tile-label">${esc(label)}</div>
    <div class="status-tile-value">${value}</div>
    ${sub ? `<div class="status-tile-sub">${esc(sub)}</div>` : ''}
  </div>`;
}

function renderStatusBoard(preset, terms) {
  const { student, classroom, role, todayCheck, status, credit } = sState.home;
  if (!status) return '';
  const band = classroom.gradeBand;
  const xpLeft = Math.max(0, student.neededXp - student.currentXp);
  const titleCount = (student.unlockedTitles || []).length;
  const monthNum = Number(status.month.slice(5));
  const tiles = [
    statTile('⭐', '레벨', `Lv.${student.level}`, `다음 레벨까지 ${xpLeft} XP`),
    statTile('✨', `${monthNum}월에 모은 XP`, `${formatNum(status.monthXp)}`, `전체 ${formatNum(student.xp)} XP`),
    statTile('💰', `보유 ${classroom.currencyName || '위드'}`, formatNum(student.balance), classroom.enableBank ? `저축 ${formatNum(student.savingsBalance || 0)}` : ''),
    credit ? statTile('🌟', '신용등급', esc(credit.grade), `${credit.score}점`) : '',
    statTile('🧹', `${monthNum}월 ${terms.role || '1인 1역'}`, `${status.roleDoneThisMonth}회`, `지금까지 ${status.roleDoneTotal}회`),
    statTile('🔥', '연속 마음 기록', `${student.streakCount || 0}일`, `${monthNum}월 ${status.diaryThisMonth}편`),
    statTile('🎟️', '가진 쿠폰', `${status.couponCount}장`),
    statTile('🏷️', '칭호 · 뱃지', `${titleCount} · ${(student.badges || []).length}`, '칭호 · 뱃지'),
  ].join('');
  const checkLabel = !todayCheck ? '오늘 확인 전' : todayCheck.status === 'done' ? '오늘 완료 ✅' : todayCheck.status === 'missed' ? '오늘은 못 했어요' : '오늘은 쉬어요';
  return `
    <div class="card status-board mb-3">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">${band === 'high' ? '⚔️' : band === 'mid' ? '📊' : '✨'} 나의 ${band === 'low' ? '성장 기록' : 'STATUS'}</h3>
        <span class="pill">${esc(student.selectedTitleLabel || '')}</span>
      </div>
      <div class="status-grid">${tiles}</div>
      <div class="grid grid-2 mt-3">
        <div class="card-soft">
          <div class="small font-bold text-muted mb-1">나의 ${esc(terms.role || '1인 1역')}</div>
          ${
            role
              ? `<div class="flex" style="gap:10px;align-items:center;">
                  <span style="font-size:2rem;">${esc(role.icon || '⭐')}</span>
                  <div><div class="font-bold">${esc(role.title)}</div>
                  <div class="small text-muted">급여 ${formatNum(role.salary)} ${esc(classroom.currencyName || '위드')} · +${role.baseXp} XP · ${checkLabel}</div></div>
                </div>`
              : '<div class="small text-soft">아직 맡은 역할이 없어요. 선생님께 여쭤보세요!</div>'
          }
        </div>
        <div class="card-soft">
          <div class="small font-bold text-muted mb-1">최근 성장 기록</div>
          ${
            status.recent.length
              ? `<div class="stack" style="gap:4px;">${status.recent
                  .slice(0, 6)
                  .map(
                    (r) => `<div class="flex-between small"><span>${esc(r.reason || (r.kind === 'xp' ? '경험치' : '받은 위드'))}</span>
                    <b class="${r.kind === 'xp' ? 'xp-gain' : 'amt-plus'}">+${formatNum(r.amount)} ${r.kind === 'xp' ? 'XP' : esc(classroom.currencyName || '위드')}</b></div>`
                  )
                  .join('')}</div>`
              : '<div class="small text-soft">감정일기와 1인 1역으로 첫 기록을 만들어 보세요!</div>'
          }
        </div>
      </div>
    </div>`;
}

function renderFriends() {
  const { peers = [], student } = sState.home;
  return `
    <div class="card">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">👫 우리반 친구들 <span class="small text-muted">${peers.length}명</span></h3>
        <span class="small text-soft">친구를 누르면 칭호와 뱃지를 볼 수 있어요</span>
      </div>
      <p class="small text-soft" style="margin:0 0 12px;">🔒 친구의 위드와 감정일기는 보이지 않아요.</p>
      <div class="peer-grid">
        ${peers
          .map(
            (p) => `
          <button type="button" class="peer-card ${p.id === student.id ? 'is-me' : ''}" data-peer="${esc(p.id)}">
            ${p.id === student.id ? '<span class="peer-me">나</span>' : ''}
            <div class="peer-avatar">${renderAvatarSvg(p.avatar, 72)}</div>
            <div class="peer-name">${p.number}번 ${esc(p.name)}</div>
            <div class="flex-wrap" style="justify-content:center;gap:4px;">
              <span class="pill pill-butter">Lv.${p.level}</span>
              ${p.role ? `<span class="pill">${esc(p.role.icon || '')} ${esc(p.role.title)}</span>` : ''}
            </div>
            <div class="peer-title">${esc(p.titleLabel || '')}</div>
          </button>`
          )
          .join('')}
      </div>
    </div>`;
}

function openPeerModal(peerId) {
  const p = (sState.home.peers || []).find((x) => x.id === peerId);
  if (!p) return;
  openModal(`
    <div class="text-center">
      <div class="flex" style="justify-content:center;">${renderAvatarSvg(p.avatar, 120)}</div>
      <h3 style="margin:10px 0 4px;">${p.number}번 ${esc(p.name)}</h3>
      <div class="flex-wrap" style="justify-content:center;gap:6px;">
        <span class="pill pill-butter">Lv.${p.level}</span>
        <span class="pill pill-lavender">🏷️ ${esc(p.titleLabel || '')}</span>
        ${p.role ? `<span class="pill">${esc(p.role.icon || '')} ${esc(p.role.title)}</span>` : ''}
      </div>
    </div>
    <div class="divider"></div>
    <div class="small font-bold text-muted mb-1">가진 칭호 ${p.titles.length}개</div>
    <div class="flex-wrap mb-2" style="gap:6px;">${p.titles.map((t) => `<span class="pill">${esc(t)}</span>`).join('') || '<span class="small text-soft">아직 없어요</span>'}</div>
    <div class="small font-bold text-muted mb-1">받은 뱃지 ${p.badges.length}개</div>
    <div class="flex-wrap" style="gap:6px;">${p.badges.map((b) => `<span class="pill pill-mint">${b.icon} ${esc(b.name)}</span>`).join('') || '<span class="small text-soft">아직 없어요</span>'}</div>
    <button type="button" class="btn btn-ghost btn-block mt-3" id="peer-close">닫기</button>
  `);
  document.querySelector('#peer-close')?.addEventListener('click', closeModal);
}

function fameStudent(s, size = 56) {
  return `<div class="fame-student">
    <div>${renderAvatarSvg(s.avatar, size)}</div>
    <div class="fame-student-name">${esc(s.name)}</div>
  </div>`;
}

function renderPodium(board) {
  const valueText = (w) => (board.id === 'level' ? `Lv.${w.level} · ${formatNum(w.value)}XP` : `${formatNum(w.value)}${board.unit}`);
  const byRank = (r) => board.winners.filter((w) => w.rank === r);
  const col = (rank) => {
    const list = byRank(rank);
    return `<div class="podium-col podium-${rank}">
      <div class="podium-people">${list.slice(0, 3).map((w) => fameStudent(w, list.length > 1 ? 44 : rank === 1 ? 64 : 52)).join('')}</div>
      ${list.length > 3 ? `<div class="podium-more">${esc(list.slice(3).map((w) => w.name).join(', '))}</div>` : ''}
      ${list.length > 1 ? `<div class="podium-tie">공동 ${rank}위 ${list.length}명</div>` : ''}
      <div class="podium-step"><span class="podium-rank">${rank}</span>${list[0] ? `<span class="podium-value">${valueText(list[0])}</span>` : ''}</div>
    </div>`;
  };
  return `
    <div class="card fame-board">
      <h4 style="margin:0 0 2px;">${board.icon} ${esc(board.label)}</h4>
      <p class="small text-soft" style="margin:0 0 10px;">${esc(board.desc)}</p>
      ${board.winners.length ? `<div class="podium">${col(2)}${col(1)}${col(3)}</div>` : '<p class="small text-soft" style="margin:0;">아직 기록이 없어요. 첫 주인공이 되어 보세요!</p>'}
    </div>`;
}

function renderFame() {
  const h = sState.home.hallOfFame;
  if (!h) return '';
  const picks = h.picks.filter((p) => p.students.length || p.note);
  return `
    <div class="card fame-hero mb-3">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">🏆 명예의 전당 ${h.weekLabel ? `<span class="small text-muted">· ${esc(h.weekLabel)}</span>` : ''}</h3>
        <span class="small text-soft">선생님이 고른 이번 주의 멋진 친구들</span>
      </div>
      ${
        picks.length
          ? `<div class="fame-picks">${picks
              .map(
                (p) => `<div class="fame-pick-card">
              <div class="fame-pick-title">${esc(p.icon)} ${esc(p.label)}</div>
              <div class="flex-wrap" style="justify-content:center;gap:10px;">${p.students.map((s) => fameStudent(s)).join('')}</div>
              ${p.note ? `<div class="fame-note">“${esc(p.note)}”</div>` : ''}
            </div>`
              )
              .join('')}</div>`
          : '<p class="small text-soft" style="margin:0;">선생님이 곧 이번 주 명예의 전당을 발표할 거예요! ✨</p>'
      }
    </div>
    ${h.boards.length ? `<div class="grid grid-2 mb-3">${h.boards.map(renderPodium).join('')}</div>` : ''}
    ${
      h.history.length
        ? `<div class="card card-soft">
          <h4 style="margin:0 0 8px;">📚 지난 명예의 전당</h4>
          ${h.history
            .map(
              (w) => `<div class="mb-2"><b>${esc(w.weekLabel)}</b><div class="small text-muted">${w.picks
                .map((p) => `${esc(p.icon)} ${esc(p.label)}: ${esc(p.students.map((s) => s.name).join(', ') || p.note || '-')}`)
                .join(' · ')}</div></div>`
            )
            .join('')}
        </div>`
        : ''
    }`;
}
