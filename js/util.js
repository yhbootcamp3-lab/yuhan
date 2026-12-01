/* 공통 유틸리티 */
(function () {
  'use strict';
  const DHC = (window.DHC = window.DHC || {});
  const pad = (n) => String(n).padStart(2, '0');
  const debouncers = new Set();

  const U = {
    uid(prefix = 'id') {
      return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    },
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    clone(o) {
      return JSON.parse(JSON.stringify(o));
    },
    nowIso() {
      return new Date().toISOString();
    },
    fmtDate(iso) {
      if (!iso) return '-';
      const d = new Date(iso);
      if (isNaN(d)) return '-';
      return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
    },
    fmtDateTime(iso) {
      if (!iso) return '-';
      const d = new Date(iso);
      if (isNaN(d)) return '-';
      return `${U.fmtDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },
    fmtTime(d) {
      d = d instanceof Date ? d : new Date(d);
      return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },
    fileStamp() {
      const d = new Date();
      return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
    },
    pct(rate) {
      return `${Math.round((rate || 0) * 100)}%`;
    },
    safeUrl(u) {
      const s = String(u || '').trim();
      return /^https?:\/\/\S+$/i.test(s) ? s : '';
    },
    /** 키별 디바운스. flush()로 대기 중인 호출을 즉시 실행할 수 있다. */
    keyedDebounce(fn, ms) {
      const timers = new Map();
      const d = (key, ...args) => {
        if (timers.has(key)) clearTimeout(timers.get(key).t);
        const t = setTimeout(() => {
          timers.delete(key);
          fn(...args);
        }, ms);
        timers.set(key, { t, args });
      };
      d.flush = () => {
        const pending = [...timers.values()];
        timers.clear();
        pending.forEach(({ t, args }) => {
          clearTimeout(t);
          fn(...args);
        });
      };
      debouncers.add(d);
      return d;
    },
    /** 모든 대기 중인 입력 저장을 즉시 반영 (화면 전환/재렌더 전에 호출) */
    flushAll() {
      debouncers.forEach((d) => d.flush());
    },
  };

  DHC.U = U;
})();
