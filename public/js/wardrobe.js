// 👗 내 옷장 · 👒 꾸미기 가게: 안 산 아이템도 먼저 입어 보고, 가진 것은 저장하고, 마음에 드는 건 그 자리에서 구매 신청해요
import { api, esc, formatNum } from './api.js';
import { showToast } from './components.js';
import { renderAvatarFull, renderAvatarPreview, renderAvatarItem } from './avatars.js';
import { AVATAR_FREE_PARTS, AVATAR_SLOTS, AVATAR_KINDS, AVATAR_ITEMS, normalizeAvatar, findAvatarItem, avatarKindOf } from './localPresets.js';

const w = { draft: null, cat: 'longhair', studentId: null };
// 지금 보는 종류가 바꾸는 칸 (예: 긴머리 → hair)
const slotIdOf = (cat) => AVATAR_KINDS.find((k) => k.id === cat)?.slot || cat;
const FREE_IDS = new Set(AVATAR_FREE_PARTS.map((p) => p.id));

function draftFor(student) {
  // 같은 기기에서 다른 학생이 들어오면 앞 학생이 입어 보던 옷은 지워요
  if (w.studentId !== student.id) {
    w.studentId = student.id;
    w.draft = null;
    w.cat = 'longhair';
  }
  return { ...normalizeAvatar(student.avatar), ...(w.draft || {}) };
}

const isFreeItem = (slot, id) => !id || (slot.free || []).some((f) => f.id === id);

function shopState(home, itemId) {
  const shop = home.shopItems.find((i) => i.category === 'avatar' && i.avatarItemId === itemId);
  if (!shop) return { kind: 'none' };
  if (home.purchases.some((p) => p.status === 'pending' && p.itemId === shop.id)) return { kind: 'waiting', shop };
  if (shop.stock <= 0) return { kind: 'soldout', shop };
  const lack = shop.price - home.student.balance;
  return lack > 0 ? { kind: 'lack', shop, lack } : { kind: 'buy', shop };
}

function renderTile(home, look, owned, cat, opt) {
  const slotId = slotIdOf(cat);
  const slot = AVATAR_SLOTS.find((s) => s.id === slotId);
  const on = (look[slotId] || '') === opt.id;
  let tag = '';
  if (slot && !isFreeItem(slot, opt.id) && !owned.has(opt.id)) {
    const st = shopState(home, opt.id);
    tag = st.shop ? (st.kind === 'waiting' ? '승인 대기' : `🔒 ${formatNum(st.shop.price)} 위드`) : '🔒 지금은 안 팔아요';
  }
  return `
    <button type="button" class="wd-tile ${on ? 'is-on' : ''}" data-wd-pick="${esc(opt.id)}" aria-pressed="${on}">
      ${renderAvatarPreview({ ...look, [slotId]: opt.id || null }, slotId, 72)}
      <span class="wd-name">${esc(opt.name)}</span>
      <span class="wd-tag">${on ? '입고 있어요' : tag || '&nbsp;'}</span>
    </button>`;
}

// 왼쪽: 지금 입어 본 내 모습과 구매 신청 (옷장과 가게가 함께 써요)
function renderStage(home, look) {
  const { student } = home;
  const saved = normalizeAvatar(student.avatar);
  const owned = new Set(student.ownedAvatarItems || []);
  const changed = Object.keys(saved).some((k) => (saved[k] || null) !== (look[k] || null));
  // 이미 저장된 모습은 (예시 학생처럼 산 기록이 없어도) 입어 보는 것이 아니에요
  const trying = AVATAR_SLOTS.filter((s) => look[s.id] !== saved[s.id] && !isFreeItem(s, look[s.id]) && !owned.has(look[s.id])).map((s) => findAvatarItem(look[s.id])).filter(Boolean);
  const canSave = Object.keys(saved).some((k) => (saved[k] || null) !== (look[k] || null) && !trying.some((t) => t.slot === k));
  return `
        <div class="wd-stage">
          ${renderAvatarFull(look, 300)}
          ${
            trying.length
              ? `<div class="wd-trying">
                  <div class="small font-bold">입어 보는 중</div>
                  ${trying
                    .map((t) => {
                      const st = shopState(home, t.id);
                      const action =
                        st.kind === 'buy'
                          ? `<button type="button" class="btn btn-primary btn-sm" data-wd-buy="${esc(st.shop.id)}">${formatNum(st.shop.price)} 위드 구매 신청</button>`
                          : `<span class="small text-muted">${
                              { none: '지금은 가게에 없어요', waiting: '선생님 승인을 기다려요', soldout: '품절이에요', lack: `${formatNum(st.lack)} 위드 더 모으면 살 수 있어요` }[st.kind]
                            }</span>`;
                      return `<div class="wd-try-row"><span class="font-bold small">${esc(t.icon)} ${esc(t.name)}</span>${action}</div>`;
                    })
                    .join('')}
                </div>`
              : ''
          }
          <div class="flex" style="gap:8px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-mint" data-wd-save ${canSave ? '' : 'disabled'}>이 모습으로 저장</button>
            <button type="button" class="btn btn-ghost" data-wd-reset ${changed ? '' : 'disabled'}>되돌리기</button>
          </div>
          <p class="small text-soft text-center" style="margin:0;">${trying.length && canSave ? '아직 안 산 것은 빼고 저장돼요.' : '마음껏 입어 보세요. 저장해야 친구들에게 보여요.'}</p>
        </div>`;
}

const kindTabs = (list, current) => `
          <div class="wd-tabs" role="group" aria-label="꾸미기 종류">
            ${list
              .map((c) => `<button type="button" class="btn btn-sm ${c.id === current ? 'btn-lavender' : 'btn-ghost'}" data-wd-cat="${c.id}" aria-pressed="${c.id === current}">${c.icon} ${esc(c.label)}</button>`)
              .join('')}
          </div>`;

export function renderWardrobe(home) {
  const { student } = home;
  const look = draftFor(student);
  const owned = new Set(student.ownedAvatarItems || []);

  const part = AVATAR_FREE_PARTS.find((p) => p.id === w.cat);
  const slot = AVATAR_SLOTS.find((s) => s.id === slotIdOf(w.cat));
  const options = part
    ? part.options
    : [
        ...(slot.free || [{ id: '', name: '없음' }]),
        ...AVATAR_ITEMS.filter((a) => avatarKindOf(a.id) === w.cat).sort((a, b) => Number(owned.has(b.id)) - Number(owned.has(a.id))),
      ];

  return `
    <div class="card mb-3" id="wardrobe">
      <div class="flex-between mb-2">
        <h3 style="margin:0;">👗 내 옷장</h3>
        <span class="pill pill-butter">쓸 수 있는 위드: ${formatNum(student.balance)}</span>
      </div>
      <div class="wd-grid">
        ${renderStage(home, look)}
        <div style="min-width:0;">
          ${kindTabs([...AVATAR_KINDS, ...AVATAR_FREE_PARTS], w.cat)}
          <p class="small text-muted" style="margin:10px 0;">${
            part
              ? '무료로 언제든지 바꿀 수 있어요.'
              : `${slot.free ? '맨 앞의 기본 모습은 무료예요. ' : ''}🔒 표시는 아직 안 산 아이템이지만 입어 볼 수 있어요.`
          }</p>
          <div class="wd-tiles">${options.map((o) => renderTile(home, look, owned, w.cat, o)).join('')}</div>
        </div>
      </div>
    </div>`;
}

// 가게 목록 한 칸: 아이템 그림만 보여 주고, 누르면 왼쪽 내 캐릭터가 입어 봐요 (한 번 더 누르면 벗어요)
function renderShopTile(home, look, owned, shopItem) {
  const item = findAvatarItem(shopItem.avatarItemId);
  const on = look[item.slot] === item.id;
  const waiting = home.purchases.some((p) => p.status === 'pending' && p.itemId === shopItem.id);
  const tag = owned.has(item.id) ? '가지고 있어요' : waiting ? '승인 대기' : shopItem.stock <= 0 ? '품절' : `${formatNum(shopItem.price)} 위드`;
  return `
    <button type="button" class="wd-tile ${on ? 'is-on' : ''}" data-shop-try="${esc(item.id)}" aria-pressed="${on}" title="${esc(shopItem.description)}">
      ${renderAvatarItem(item.id, 84)}
      <span class="wd-name">${esc(shopItem.name)}</span>
      <span class="wd-tag">${tag}</span>
    </button>`;
}

export function renderAvatarShop(home) {
  const { student } = home;
  const look = draftFor(student);
  const owned = new Set(student.ownedAvatarItems || []);
  const cat = FREE_IDS.has(w.cat) ? AVATAR_KINDS[0].id : w.cat;
  const items = home.shopItems.filter((i) => i.category === 'avatar' && avatarKindOf(i.avatarItemId) === cat);
  return `
    <div class="card mb-3" id="avatar-shop">
      <div class="wd-grid">
        ${renderStage(home, look)}
        <div style="min-width:0;">
          ${kindTabs(AVATAR_KINDS, cat)}
          <p class="small text-muted" style="margin:10px 0;">아이템을 누르면 내 캐릭터가 입어 봐요. 한 번 더 누르면 벗어요.</p>
          <div class="wd-tiles">${items.length ? items.map((i) => renderShopTile(home, look, owned, i)).join('') : '<p class="small text-muted">지금은 이 종류의 상품이 없어요.</p>'}</div>
        </div>
      </div>
    </div>`;
}

// 옷장과 꾸미기 가게 중 지금 화면에 있는 쪽을 연결해요
export function bindWardrobe(container, { home, repaint, reload }) {
  const id = container.querySelector('#avatar-shop') ? '#avatar-shop' : '#wardrobe';
  const root = container.querySelector(id);
  if (!root) return;
  const { student } = home;
  // 다시 그려도 보던 목록 위치를 지켜요
  const keep = () => {
    const top = root.querySelector('.wd-tiles')?.scrollTop || 0;
    const y = window.scrollY;
    repaint();
    // 고를 때마다 카드가 다시 나타나며 깜빡이지 않게 해요
    container.querySelectorAll('.card').forEach((c) => (c.style.animation = 'none'));
    const tiles = container.querySelector(`${id} .wd-tiles`);
    if (tiles) tiles.scrollTop = top;
    window.scrollTo(0, y);
  };
  const tabs = root.querySelector('.wd-tabs');
  const active = tabs?.querySelector('[aria-pressed="true"]');
  if (active && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = active.offsetLeft - tabs.offsetLeft - 60;
  root.querySelectorAll('[data-wd-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      w.cat = b.dataset.wdCat;
      keep();
      const tiles = container.querySelector(`${id} .wd-tiles`);
      if (tiles) tiles.scrollTop = 0;
    })
  );
  root.querySelectorAll('[data-wd-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      w.draft = { ...(w.draft || {}), [slotIdOf(w.cat)]: b.dataset.wdPick || null };
      keep();
    })
  );
  root.querySelectorAll('[data-shop-try]').forEach((b) =>
    b.addEventListener('click', () => {
      const item = findAvatarItem(b.dataset.shopTry);
      const draft = { ...(w.draft || {}) };
      if (draft[item.slot] === item.id) delete draft[item.slot];
      else draft[item.slot] = item.id;
      w.draft = Object.keys(draft).length ? draft : null;
      keep();
    })
  );
  root.querySelector('[data-wd-reset]')?.addEventListener('click', () => {
    w.draft = null;
    keep();
  });
  root.querySelector('[data-wd-save]')?.addEventListener('click', async () => {
    const look = draftFor(student);
    const owned = new Set(student.ownedAvatarItems || []);
    const saved = normalizeAvatar(student.avatar);
    const patch = {};
    const left = {};
    Object.keys(look).forEach((k) => {
      const slot = AVATAR_SLOTS.find((s) => s.id === k);
      if (FREE_IDS.has(k) || isFreeItem(slot, look[k]) || owned.has(look[k]) || look[k] === saved[k]) patch[k] = look[k];
      else left[k] = look[k];
    });
    try {
      await api('/api/student/avatar', { method: 'POST', body: patch });
      w.draft = Object.keys(left).length ? left : null;
      showToast('내 모습을 저장했어요! ✨', 'lavender');
      reload();
    } catch (err) {
      showToast(err.message, 'peach');
    }
  });
  root.querySelectorAll('[data-wd-buy]').forEach((b) =>
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await api('/api/student/purchases', { method: 'POST', body: { itemId: b.dataset.wdBuy } });
        showToast('선생님께 구매 신청을 보냈어요! 승인되면 바로 입어요 🎁', 'mint');
        reload();
      } catch (err) {
        b.disabled = false;
        showToast(err.message, 'peach');
      }
    })
  );
}
