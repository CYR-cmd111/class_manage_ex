// API helper + Live Server 자동 감지 폴백 + 실시간 이벤트(SSE / storage)

import { handleLocalApi, subscribeLocalEvents, downloadLocalExport } from './localBackend.js';

let backendMode = null; // 'server' | 'local'
let modeProbePromise = null;

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNum(n) {
  return Number(n || 0).toLocaleString('ko-KR');
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${day} ${h}:${min}`;
}

export function getStoredToken() {
  try {
    return localStorage.getItem('wv_token') || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem('wv_token', token);
    else localStorage.removeItem('wv_token');
  } catch {
    // ignore storage errors
  }
}

export async function detectBackendMode() {
  if (backendMode) return backendMode;
  if (modeProbePromise) return modeProbePromise;
  modeProbePromise = (async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 700);
      const res = await fetch('/api/health', { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok === true) {
          backendMode = 'server';
          return backendMode;
        }
      }
    } catch {
      // Static / Live Server mode
    }
    backendMode = 'local';
    return backendMode;
  })();
  return modeProbePromise;
}

export function isLocalMode() {
  return backendMode === 'local';
}

export async function api(path, options = {}) {
  const mode = await detectBackendMode();
  const token = getStoredToken();

  if (mode === 'local') {
    return handleLocalApi(path, options, token);
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(path, {
    credentials: 'include',
    ...options,
    headers,
    body: options.body !== undefined && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body,
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || '응답을 읽을 수 없습니다.' };
  }
  if (!res.ok) {
    const err = new Error(data.error || `요청 실패 (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function triggerExportDownload(classroomId, fmt) {
  if (isLocalMode()) {
    downloadLocalExport(classroomId, fmt);
    return;
  }
  window.open(`/api/teacher/classrooms/${encodeURIComponent(classroomId)}/export/${fmt}`, '_blank');
}

let activeEventSource = null;
let unsubscribeLocal = null;

export function connectEvents(params, onMessage) {
  disconnectEvents();
  if (isLocalMode()) {
    unsubscribeLocal = subscribeLocalEvents(onMessage);
    return;
  }
  const qs = new URLSearchParams(params || {}).toString();
  const es = new EventSource(`/api/events?${qs}`);
  es.onmessage = (ev) => {
    try {
      const payload = JSON.parse(ev.data);
      onMessage(payload);
    } catch {
      // ignore pings
    }
  };
  activeEventSource = es;
}

export function disconnectEvents() {
  if (activeEventSource) {
    activeEventSource.close();
    activeEventSource = null;
  }
  if (unsubscribeLocal) {
    unsubscribeLocal();
    unsubscribeLocal = null;
  }
}
