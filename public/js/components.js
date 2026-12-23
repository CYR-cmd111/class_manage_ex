// 공통 UI 컴포넌트: 토스트, 모달, 레벨업 축하 콘페티, 4자리 숫자 키패드

import { esc } from './api.js';

export function showToast(message, variant = 'default', duration = 2600) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${variant !== 'default' ? `toast-${variant}` : ''}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, duration);
}

export function openModal(html, { wide = false, onClose = null } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" id="wv-modal-backdrop">
      <div class="modal-card ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
        ${html}
      </div>
    </div>
  `;
  const backdrop = document.getElementById('wv-modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeModal();
      if (onClose) onClose();
    }
  });
  return root.querySelector('.modal-card');
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

export function launchConfetti() {
  const root = document.getElementById('confetti-root');
  if (!root) return;
  const colors = ['#FF9482', '#FFD875', '#63BF9C', '#998CD9', '#6DB3F2', '#F2849E'];
  for (let i = 0; i < 42; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.45}s`;
    piece.style.animationDuration = `${2 + Math.random() * 1.2}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    root.appendChild(piece);
    setTimeout(() => piece.remove(), 3600);
  }
}

export function showLevelUpModal(newLevel, titleText = '레벨 업!') {
  launchConfetti();
  openModal(`
    <div class="levelup-box" style="padding:12px;border-radius:20px;">
      <div style="font-size:1.8rem;">🎉✨🎊</div>
      <div class="levelup-badge">Lv.${esc(newLevel)}</div>
      <h2 style="margin:0 0 8px;font-size:1.55rem;">${esc(titleText)}</h2>
      <p class="text-muted" style="margin:0 0 20px;font-weight:700;">
        꾸준한 성장 덕분에 한 단계 더 멋져졌어요!
      </p>
      <button class="btn btn-primary btn-lg" id="lvl-ok-btn">신난다! 확인</button>
    </div>
  `);
  document.getElementById('lvl-ok-btn')?.addEventListener('click', closeModal);
}

export function copyText(text, successMsg = '복사되었어요!') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(successMsg, 'mint'),
      () => showToast('복사하지 못했어요. 직접 드래그해 복사해 주세요.', 'peach')
    );
  } else {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg, 'mint');
    } catch {
      showToast('복사하지 못했어요.', 'peach');
    }
    ta.remove();
  }
}

// data-grade: 학년군에 맞춘 글자·버튼 크기
// data-theme: 화면 분위기 (low 파스텔 마을 / mid 보드게임 모험 / high 야간 RPG)
//   선생님 관리 화면은 themed:false로 불러서 학년과 상관없이 차분한 기본 분위기를 유지해요.
export function setGradeBandTheme(gradeBand, { themed = true } = {}) {
  const valid = ['low', 'mid', 'high'].includes(gradeBand) ? gradeBand : 'mid';
  document.documentElement.setAttribute('data-grade', valid);
  document.documentElement.setAttribute('data-theme', themed ? valid : 'low');
}

export function renderPinKeypadHtml(pinLength = 0) {
  const dots = [0, 1, 2, 3].map((i) => `<div class="pin-dot ${i < pinLength ? 'filled' : ''}"></div>`).join('');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'];
  return `
    <div class="pin-dots">${dots}</div>
    <div class="keypad">
      ${keys
        .map((k) => {
          const isAlt = k === 'C' || k === '←';
          return `<button type="button" class="key-btn ${isAlt ? 'key-alt' : ''}" data-pin-key="${k}">${k === 'C' ? '지움' : k}</button>`;
        })
        .join('')}
    </div>
  `;
}

export function txTypeLabel(type, terms) {
  const map = {
    salary: { label: terms?.salary || '급여', cls: 'pill-mint' },
    bonus: { label: terms?.bonus || '보너스', cls: 'pill-butter' },
    fine: { label: terms?.fine || '차감', cls: 'pill-rose' },
    shop: { label: terms?.shop || '상점 구매', cls: 'pill-peach' },
    tax: { label: terms?.tax || '세금', cls: 'pill-lavender' },
    interest: { label: '이자', cls: 'pill-sky' },
    reversal: { label: '거래 취소', cls: '' },
    savings_in: { label: '저축 입금', cls: 'pill-sky' },
    savings_out: { label: '저축 출금', cls: 'pill-sky' },
    // 예전(v1.4까지) 송금 기록을 보여 주기 위해 남겨 둠
    transfer_in: { label: '받은 송금', cls: 'pill-mint' },
    transfer_out: { label: '보낸 송금', cls: 'pill-peach' },
    season_reset: { label: '시즌 마무리', cls: 'pill-lavender' },
    task: { label: '과제 보상', cls: 'pill-mint' },
    role_grant: { label: '담당자 지급', cls: 'pill-lavender' },
    village: { label: '마을 꾸미기', cls: 'pill-mint' },
  };
  return map[type] || { label: type, cls: '' };
}
