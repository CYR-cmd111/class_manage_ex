// 학생 포털: 나의 위드 빌리지 (홈+감정일기, 내 통장/은행, 상점, 감정 캘린더, 내 성장/아바타)

import { api, esc, formatNum, formatDateTime, connectEvents, disconnectEvents } from './api.js';
import { renderAvatarSvg, renderVillageTree, renderWithCoin, SPECIES_OPTIONS, COLOR_OPTIONS } from './avatars.js';
import { showToast, openModal, closeModal, showLevelUpModal, setGradeBandTheme, txTypeLabel } from './components.js';

let sState = {
  presets: null,
  home: null,
  tab: 'home', // home | wallet | shop | calendar | growth
  shopFilter: 'all',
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

function paint(container, preset, onLogout, reload) {
  const { classroom, student, role, todayCheck, todayDiary, board } = sState.home;
  const terms = preset.terms;
  const xpPct = Math.min(100, Math.round((student.currentXp / Math.max(1, student.neededXp)) * 100));
  const unreadReply = todayDiary?.teacherReply ? 1 : 0;

  let bodyHtml = '';
  if (sState.tab === 'home') bodyHtml = renderHome(preset, terms);
  else if (sState.tab === 'wallet') bodyHtml = renderWallet(preset, terms);
  else if (sState.tab === 'shop') bodyHtml = renderShop(preset, terms);
  else if (sState.tab === 'calendar') bodyHtml = renderCalendar(preset, terms);
  else if (sState.tab === 'growth') bodyHtml = renderGrowth(preset, terms);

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
          <span class="pill pill-mint">🔥 ${student.streakCount}일 연속 일기</span>
          <button class="btn btn-ghost btn-sm" id="s-logout-btn">로그아웃</button>
        </div>
      </div>

      <div class="profile-banner">
        <div class="profile-avatar-box" id="s-avatar-click" title="아바타 꾸미기">
          ${renderAvatarSvg(student.avatar, document.documentElement.getAttribute('data-grade') === 'low' ? 106 : 90)}
        </div>
        <div style="min-width:0;">
          <div class="flex-wrap" style="gap:8px;margin-bottom:4px;">
            <span class="pill pill-peach">${esc(student.selectedTitleLabel)}</span>
            <span class="pill pill-mint">${esc(terms.level)} ${student.level}</span>
          </div>
          <div style="font-size:1.35rem;font-weight:900;">${student.number}번 ${esc(student.name)}</div>
          <div class="small text-muted mt-1" style="margin-bottom:5px;">
            ${esc(terms.xp)} ${formatNum(student.currentXp)} / ${formatNum(student.neededXp)} <span class="text-soft">(누적 ${formatNum(student.xp)})</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${xpPct}%;"></div></div>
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
        <button class="tab-btn ${sState.tab === 'home' ? 'active' : ''}" data-s-tab="home">🏠 오늘의 마을</button>
        <button class="tab-btn ${sState.tab === 'wallet' ? 'active' : ''}" data-s-tab="wallet">📒 ${esc(terms.wallet)}</button>
        <button class="tab-btn ${sState.tab === 'shop' ? 'active' : ''}" data-s-tab="shop">🛍️ ${esc(terms.shop)}</button>
        <button class="tab-btn ${sState.tab === 'calendar' ? 'active' : ''}" data-s-tab="calendar">
          📅 마음 달력 ${unreadReply ? `<span class="tab-dot">♥</span>` : ''}
        </button>
        <button class="tab-btn ${sState.tab === 'growth' ? 'active' : ''}" data-s-tab="growth">✨ 내 성장</button>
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
            ? `<div class="card-soft mb-2" style="background:#fffdf4;border-color:#f3dea0;">
                <div class="flex" style="gap:8px;">
                  <span style="font-size:1.5rem;">${esc(todayDiary.teacherSticker || '💛')}</span>
                  <div>
                    <div class="small font-bold" style="color:#8c5900;">선생님의 따뜻한 답글</div>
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

      <!-- 오른쪽 컬럼: 1인 1역 & 우리 반 나무 -->
      <div class="stack">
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
                    <div class="font-bold" style="color:${tx.amount >= 0 ? 'var(--mint-dark)' : '#c6455d'};">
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
                            <span>${l.type === 'deposit' ? '저축 입금' : l.type === 'interest' ? '✨ 이자 지급' : '저축 출금'} (${formatDateTime(l.createdAt)})</span>
                            <span class="font-bold">${l.type === 'withdraw' ? '-' : '+'}${formatNum(l.amount)} 위드</span>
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
  `;
}

function renderShop(preset, terms) {
  const { student, shopItems, purchases } = sState.home;
  const owned = new Set(student.ownedAvatarItems || []);
  let items = shopItems;
  if (sState.shopFilter === 'coupon') items = items.filter((i) => i.category !== 'avatar');
  if (sState.shopFilter === 'avatar') items = items.filter((i) => i.category === 'avatar');

  return `
    <div class="flex-between mb-3">
      <div class="flex-wrap">
        <button class="btn btn-sm ${sState.shopFilter === 'all' ? 'btn-butter' : 'btn-ghost'}" data-shop-filter="all">전체</button>
        <button class="btn btn-sm ${sState.shopFilter === 'coupon' ? 'btn-butter' : 'btn-ghost'}" data-shop-filter="coupon">🎟️ 쿠폰·특별권</button>
        <button class="btn btn-sm ${sState.shopFilter === 'avatar' ? 'btn-butter' : 'btn-ghost'}" data-shop-filter="avatar">👒 아바타 꾸미기</button>
      </div>
      <span class="pill pill-butter">${renderWithCoin(18)} 쓸 수 있는 위드: ${formatNum(student.balance)}</span>
    </div>

    <div class="shop-grid mb-3">
      ${items
        .map((i) => {
          const isOwned = i.category === 'avatar' && i.avatarItemId && owned.has(i.avatarItemId);
          const cantAfford = student.balance < i.price;
          return `
          <div class="shop-card">
            <div class="flex-between">
              <div class="shop-icon">${esc(i.icon)}</div>
              <span class="pill ${i.category === 'avatar' ? 'pill-lavender' : 'pill-peach'}">${i.category === 'avatar' ? '꾸미기' : '보상'}</span>
            </div>
            <div class="font-bold">${esc(i.name)}</div>
            <div class="small text-muted" style="flex:1;">${esc(i.description)}</div>
            <div class="flex-between mt-1">
              <span class="font-bold" style="color:var(--butter-dark);">${formatNum(i.price)} 위드</span>
              ${
                isOwned
                  ? `<span class="pill pill-mint">가지고 있어요</span>`
                  : `<button class="btn btn-primary btn-sm" data-buy-item="${esc(i.id)}" ${cantAfford || i.stock <= 0 ? 'disabled' : ''}>${i.stock <= 0 ? '품절' : '구매 신청'}</button>`
              }
            </div>
          </div>
        `;
        })
        .join('')}
    </div>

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
                    ? '<span class="pill pill-mint">승인됨</span>'
                    : p.status === 'used'
                    ? '<span class="pill">사용 완료</span>'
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
                  ${p.status === 'approved' && p.category !== 'avatar' ? `<button class="btn btn-mint btn-sm" data-use-coupon="${esc(p.id)}">쿠폰 사용하기</button>` : ''}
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
  const emMap = Object.fromEntries(preset.emotions.map((e) => [e.id, e]));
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
    const firstEm = entry ? emMap[entry.emotions?.[0]] : null;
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
            ${COLOR_OPTIONS.map((c) => `<button type="button" style="width:32px;height:32px;border-radius:50%;background:${c};border:3px solid ${student.avatar.bodyColor === c ? '#ff826d' : '#fff'};box-shadow:0 2px 6px rgba(0,0,0,0.12);cursor:pointer;" data-av-color="${c}"></button>`).join('')}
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
          <div class="flex-wrap">
            ${student.unlockedTitles
              .map(
                (t) => `<button type="button" class="btn btn-sm ${student.selectedTitleId === t.id ? 'btn-mint' : 'btn-ghost'}" data-av-title="${esc(t.id)}">${esc(t.label)}</button>`
              )
              .join('')}
          </div>
          <p class="small text-muted mt-2" style="margin-bottom:0;">레벨이 오르면 새 칭호가 열려요! (돈을 써도 레벨은 떨어지지 않아요.)</p>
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
  // Quick tab buttons
  container.querySelectorAll('[data-quick-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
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
      const emMap = Object.fromEntries(preset.emotions.map((e) => [e.id, e]));
      openModal(`
        <h3 style="margin:0 0 8px;">📅 ${esc(dateStr)} 내 마음 기록</h3>
        <div class="flex-wrap mb-2">
          ${(entry.emotions || [])
            .map((eid) => {
              const em = emMap[eid];
              return em ? `<span class="pill" style="background:${em.color};border-color:transparent;color:#3d352e;">${em.emoji} ${esc(em.label)}</span>` : '';
            })
            .join('')}
          <span class="pill pill-lavender">강도 ${entry.intensity}/${preset.intensityMax}</span>
        </div>
        <div class="card-soft mb-2" style="white-space:pre-wrap;">${esc(entry.content || '(표정으로 남긴 기록이에요)')}</div>
        ${
          entry.teacherReply
            ? `<div class="card-soft" style="background:#fffdf4;border-color:#f3dea0;">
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
