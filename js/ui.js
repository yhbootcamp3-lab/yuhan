/* UI 공통 컴포넌트
 * 당근 SEED Design System(@seed-design/css)의 클래스 규칙으로 마크업을 생성한다.
 * https://seed-design.io/components
 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, logic } = DHC;
  const esc = U.esc;

  const ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronUp: '<path d="m18 15-6-6-6 6"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    xCircle: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  };

  function icon(name, size = 16, cls = '') {
    return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  /* ======================================================================
     SEED 컴포넌트 마크업 헬퍼
     ====================================================================== */

  /** Action Button 클래스. variant: brandSolid | neutralSolid | neutralWeak | criticalSolid | brandOutline | neutralOutline | ghost
   *  size: xsmall | small | medium | large */
  function btn(variant = 'neutralWeak', size = 'small', iconOnly = false) {
    const layout = iconOnly ? 'iconOnly' : 'withText';
    return `seed-action-button seed-action-button--variant_${variant} seed-action-button--size_${size} seed-action-button--size_${size}-layout_${layout}${iconOnly ? ' dhc-icon-btn' : ''}`;
  }
  /** 버튼 안의 앞쪽 아이콘 */
  const bi = (name) => icon(name, 16, 'seed-prefix-icon');
  /** 아이콘만 있는 고스트 버튼 */
  function iconBtn(name, attrs, { label = '', danger = false, size = 'xsmall' } = {}) {
    return `<button type="button" class="${btn('ghost', size, true)}${danger ? ' dhc-danger' : ''}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(name, 16, 'seed-icon')}</button>`;
  }

  /** Badge. tone: neutral | brand | informative | positive | warning | critical, variant: weak | solid | outline */
  function badge(text, tone = 'neutral', variant = 'weak', size = 'medium', attrs = '') {
    return `<span class="seed-badge__root seed-badge__root--size_${size} seed-badge__root--variant_${variant} seed-badge__root--tone_${tone} seed-badge__root--tone_${tone}-variant_${variant}" ${attrs}><span class="seed-badge__label">${text}</span></span>`;
  }

  /** Checkmark (Checkbox의 시각 요소). state: checked | indeterminate | none */
  function checkmark({ state = 'none', tone = 'brand', size = 'large', disabled = false, extra = '' } = {}) {
    const st = `${state === 'checked' ? 'data-checked' : ''} ${state === 'indeterminate' ? 'data-indeterminate' : ''} ${disabled ? 'data-disabled' : ''} data-mark`;
    const path = state === 'indeterminate' ? '<path d="M5 12h14"/>' : '<path d="M20 6 9 17l-5-5"/>';
    return `<span class="seed-checkmark__root seed-checkmark__root--size_${size} seed-checkmark__root--variant_square seed-checkmark__root--variant_square-tone_${tone} ${extra}" ${st}>
      <svg class="seed-checkmark__icon seed-checkmark__icon--size_${size} seed-checkmark__icon--variant_square seed-checkmark__icon--size_${size}-variant_square seed-checkmark__icon--variant_square-tone_${tone}" ${st} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>
    </span>`;
  }

  /** Checkbox (라벨 포함). attrs는 내부 <input>에 붙는다. */
  function checkbox({ attrs = '', checked = false, disabled = false, label = '', desc = '', tone = 'brand', cls = '' }) {
    return `<label class="seed-checkbox__root seed-checkbox__root--size_medium dhc-checkbox ${cls}" ${disabled ? 'data-disabled' : ''}>
      <input type="checkbox" class="dhc-sr-input" ${attrs} ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
      ${checkmark({ state: checked ? 'checked' : 'none', tone, size: 'medium', disabled })}
      <span class="seed-checkbox__label seed-checkbox__label--size_medium seed-checkbox__label--weight_regular dhc-check-label">${label}${desc ? `<small>${desc}</small>` : ''}</span>
    </label>`;
  }

  /** Radio (라벨 포함) */
  function radio({ attrs = '', checked = false, label = '', desc = '' }) {
    const st = `${checked ? 'data-checked' : ''} data-mark`;
    return `<label class="seed-radio__root seed-radio__root--size_medium dhc-checkbox">
      <input type="radio" class="dhc-sr-input" ${attrs} ${checked ? 'checked' : ''}>
      <span class="seed-radiomark__root seed-radiomark__root--size_medium seed-radiomark__root--tone_brand" ${st}><span class="seed-radiomark__icon seed-radiomark__icon--size_medium seed-radiomark__icon--tone_brand" ${st}></span></span>
      <span class="seed-radio__label seed-radio__label--size_medium seed-radio__label--weight_regular dhc-check-label">${label}${desc ? `<small>${desc}</small>` : ''}</span>
    </label>`;
  }

  /** Switch */
  function switchCtl({ attrs = '', checked = false, disabled = false, label = '', tone = 'brand', cls = '' }) {
    const st = `${checked ? 'data-checked' : ''} ${disabled ? 'data-disabled' : ''} data-mark`;
    return `<label class="seed-switch__root seed-switch__root--size_24 dhc-switch ${cls}" ${disabled ? 'data-disabled' : ''}>
      <input type="checkbox" class="dhc-sr-input" ${attrs} ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
      <span class="seed-switchmark__root seed-switchmark__root--size_24 seed-switchmark__root--tone_${tone}" ${st}><span class="seed-switchmark__thumb seed-switchmark__thumb--size_24 seed-switchmark__thumb--tone_${tone}" ${st}></span></span>
      ${label ? `<span class="seed-switch__label seed-switch__label--size_24 dhc-check-label">${label}</span>` : ''}
    </label>`;
  }

  /** Chip (체크 가능한 칩, 라벨 포함) */
  function chip({ attrs = '', checked = false, label = '', cls = '' }) {
    return `<label class="seed-chip__root seed-chip__root--size_small seed-chip__root--variant_outlineStrong dhc-chip ${cls}" ${checked ? 'data-checked' : ''} data-mark>
      <input type="checkbox" class="dhc-sr-input" ${attrs} ${checked ? 'checked' : ''}>
      <span class="seed-chip__label seed-chip__label--size_small seed-chip__label--variant_outlineStrong">${label}</span>
    </label>`;
  }

  /** Text Input / Textarea / Select (outline). attrs는 실제 입력 요소에 붙는다. */
  function textInput({ attrs = '', value = '', placeholder = '', multiline = false, rows = 3, select = '', size = 'medium', prefix = '', suffix = '', cls = '', invalid = false }) {
    const valueCls = `seed-text-input__value seed-text-input__value--size_${size} seed-text-input__value--variant_outline seed-text-input__value--variant_outline-size_${size}`;
    let control;
    if (select) control = `<select class="${valueCls} dhc-select" ${attrs}>${select}</select>`;
    else if (multiline) control = `<textarea class="${valueCls}" rows="${rows}" placeholder="${esc(placeholder)}" ${attrs}>${esc(value)}</textarea>`;
    else control = `<input class="${valueCls}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${attrs}>`;
    return `<div class="seed-text-input__root seed-text-input__root--variant_outline seed-text-input__root--variant_outline-size_${size} dhc-input ${multiline ? 'is-multiline' : ''} ${cls}" ${invalid ? 'data-invalid' : ''}>
      ${prefix ? `<span class="seed-text-input__prefixIcon dhc-input-prefix">${prefix}</span>` : ''}${control}${suffix ? `<span class="seed-text-input__suffixIcon dhc-input-suffix">${suffix}</span>` : ''}
    </div>`;
  }

  /** Field (라벨 + 입력 + 설명). label 요소로 감싸 클릭 시 입력에 포커스된다. */
  function field({ label, required = false, control, desc = '', cls = '' }) {
    return `<label class="seed-field__root dhc-field ${cls}">
      <span class="seed-field__header"><span class="seed-field-label__root seed-field-label__root--weight_medium dhc-field-label">${label}${required ? '<span class="seed-field-label__indicatorText">(필수)</span>' : ''}</span></span>
      ${control}
      ${desc ? `<span class="seed-field__footer"><span class="seed-field__description">${desc}</span></span>` : ''}
    </label>`;
  }

  /** Chip Tabs (필터) items: [[value, label, count?]] */
  function chipTabs(items, active, act, { label = '필터', variant = 'neutralSolid', cls = '' } = {}) {
    return `<div class="seed-chip-tabs__list seed-chip-tabs__list--size_medium dhc-chip-tabs ${cls}" role="tablist" aria-label="${esc(label)}">${items.map(([k, l, n, hot]) => `
      <button type="button" class="seed-chip-tabs__trigger seed-chip-tabs__trigger--size_medium seed-chip-tabs__trigger--variant_${variant}" role="tab" aria-selected="${k === active}" data-act="${act}" data-value="${esc(k)}">${l}${n != null ? `<span class="dhc-chip-count ${hot && n ? 'is-hot' : ''}">${n}</span>` : ''}</button>`).join('')}
    </div>`;
  }
  /** Chip Tabs 선택 상태만 갱신 */
  function selectChipTab(root, act, value) {
    root.querySelectorAll(`[data-act="${act}"]`).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.value === value)));
  }

  /** Callout. tone: neutral | informative | positive | warning | critical */
  function callout({ tone = 'neutral', title = '', desc = '', iconName = '' }) {
    return `<div class="seed-callout__root seed-callout__root--tone_${tone} dhc-callout">
      ${iconName ? icon(iconName, 16, 'seed-prefix-icon') : ''}
      <div class="seed-callout__content">${title ? `<span class="seed-callout__title seed-callout__title--tone_${tone}">${title}</span>` : ''}<span class="seed-callout__description seed-callout__description--tone_${tone}">${desc}</span></div>
    </div>`;
  }

  /** Segmented Control 형태의 상태 선택 [완료 | 미완료 | N/A] */
  function statusSeg(it, disabled = false) {
    const order = ['done', 'todo', 'na'];
    const idx = order.indexOf(it.status);
    return `<div class="seed-segmented-control__root dhc-status-seg" role="radiogroup" aria-label="상태 변경" style="--segment-count:3">
      <div class="seed-segmented-control__indicator dhc-ind-${it.status}" style="--segment-index:${idx}"></div>
      ${order.map((s) => `<button type="button" role="radio" class="seed-segmented-control__item s-${s}" ${it.status === s ? 'data-checked' : ''} ${disabled ? 'data-disabled disabled' : ''} aria-checked="${it.status === s}" data-act="set-status" data-status="${s}">${logic.STATUS_META[s].label}</button>`).join('')}
    </div>`;
  }

  /* 네이티브 입력 상태 → SEED 시각 요소(data-checked) 동기화 */
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (!input.classList || !input.classList.contains('dhc-sr-input')) return;
    const sync = (inp) => {
      const host = inp.closest('label');
      if (!host) return;
      const targets = [...host.querySelectorAll('[data-mark]')];
      if (host.hasAttribute('data-mark')) targets.push(host);
      targets.forEach((el) => el.toggleAttribute('data-checked', inp.checked));
    };
    if (input.type === 'radio' && input.name) {
      const scope = input.form || document;
      scope.querySelectorAll(`input[type=radio][name="${CSS.escape(input.name)}"]`).forEach(sync);
    } else sync(input);
  }, true);

  /* ---------- Snackbar (토스트) ---------- */
  function toast(message, type = 'success', timeout = 2600) {
    const host = document.getElementById('toasts');
    if (!host) return;
    const el = document.createElement('div');
    el.className = `seed-snackbar__root dhc-snackbar dhc-snackbar-${type}`;
    el.setAttribute('data-open', '');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    const variant = type === 'success' ? 'positive' : type === 'error' ? 'critical' : 'default';
    const ic = { success: 'checkCircle', error: 'xCircle', info: 'info', warning: 'alert' }[type] || 'info';
    el.innerHTML = `<div class="seed-snackbar__content">
        <span class="dhc-snack-main">${icon(ic, 20, `seed-snackbar__prefixIcon seed-snackbar__prefixIcon--variant_${variant} dhc-snack-icon`)}<p class="seed-snackbar__message">${esc(message)}</p></span>
        <button type="button" class="seed-snackbar__actionButton">닫기</button>
      </div>`;
    let gone = false;
    const remove = () => {
      if (gone) return;
      gone = true;
      el.removeAttribute('data-open');
      setTimeout(() => el.remove(), 220);
    };
    el.querySelector('.seed-snackbar__actionButton').onclick = remove;
    host.appendChild(el);
    while (host.children.length > 3) host.firstElementChild.remove();
    setTimeout(remove, type === 'error' ? Math.max(timeout, 5000) : timeout);
  }

  /* ---------- Dialog (모달) ---------- */
  function openModal({ title, body, confirmText = '확인', cancelText = '취소', danger = false, size = '', onConfirm, onClose, hideConfirm = false }) {
    const wrap = document.createElement('div');
    wrap.className = 'dhc-dialog';
    const sizeCls = size === 'modal-lg' ? 'is-lg' : size === 'modal-sm' ? 'is-sm' : '';
    wrap.innerHTML = `
      <div class="seed-dialog__backdrop" data-open></div>
      <div class="seed-dialog__positioner">
        <div class="seed-dialog__content seed-dialog__content--size_medium dhc-dialog-content ${sizeCls}" data-open role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <form class="dhc-dialog-form" novalidate>
            <div class="seed-dialog__header" data-show-close-button>
              <h2 class="seed-dialog__title" id="modal-title">${esc(title)}</h2>
            </div>
            ${iconBtn('x', 'data-close', { label: '닫기', size: 'small' }).replace('class="', 'class="dhc-dialog-close ')}
            <div class="seed-dialog__body dhc-dialog-body">${body}</div>
            <div class="seed-dialog__footer dhc-dialog-footer">
              <div class="dhc-dialog-error" role="alert"></div>
              <div class="dhc-dialog-actions">
                <button type="button" class="${btn('neutralWeak', 'medium')}" data-close>${esc(cancelText)}</button>
                ${hideConfirm ? '' : `<button type="submit" class="${btn(danger ? 'criticalSolid' : 'brandSolid', 'medium')}">${esc(confirmText)}</button>`}
              </div>
            </div>
          </form>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    document.body.classList.add('modal-open');
    const prevFocus = document.activeElement;
    const form = wrap.querySelector('form');
    const errEl = wrap.querySelector('.dhc-dialog-error');
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      wrap.remove();
      document.removeEventListener('keydown', onKey);
      if (!document.querySelector('.dhc-dialog')) document.body.classList.remove('modal-open');
      if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus();
      if (onClose) onClose();
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && wrap === [...document.querySelectorAll('.dhc-dialog')].pop()) close();
    };
    document.addEventListener('keydown', onKey);
    wrap.querySelector('.seed-dialog__positioner').addEventListener('mousedown', (e) => {
      if (e.target === e.currentTarget) close();
    });
    wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    const setError = (msg) => { errEl.textContent = msg || ''; };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('');
      if (!onConfirm) return close();
      try {
        const res = await onConfirm(form, { setError, close });
        if (res !== false) close();
      } catch (err) {
        console.error(err);
        setError(err.message || '처리 중 오류가 발생했습니다.');
      }
    });
    setTimeout(() => {
      const f = form.querySelector('[autofocus]') || form.querySelector('.dhc-dialog-body input:not([type=checkbox]):not([type=radio]), .dhc-dialog-body textarea') || form.querySelector('[type=submit]');
      if (f) f.focus();
    }, 30);
    return { close, root: wrap, setError };
  }

  function confirmDialog({ title, message, confirmText = '확인', danger = false }) {
    return new Promise((resolve) => {
      let ok = false;
      openModal({
        title, confirmText, danger, size: 'modal-sm',
        body: `<p class="seed-dialog__description dhc-dialog-text">${message}</p>`,
        onConfirm: () => { ok = true; },
        onClose: () => resolve(ok),
      });
    });
  }

  /* ---------- 표시 요소 ---------- */
  function progress(rate, { tone, size = '' } = {}) {
    const w = Math.max(0, Math.min(100, Math.round((rate || 0) * 100)));
    const t = tone || (w >= 100 ? 'green' : 'accent');
    return `<div class="progress ${size}" role="progressbar" aria-valuenow="${w}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar tone-${t}" style="width:${w}%"></div></div>`;
  }

  const TONE_TO_SEED = { green: 'positive', orange: 'warning', red: 'critical', gray: 'neutral' };

  function verdictBadge(code, size = '') {
    const m = logic.VERDICT_META[code];
    const tone = TONE_TO_SEED[m.tone];
    return badge(`<span class="dhc-dot"></span><b>${m.label}</b>${size === 'sm' ? '' : `<span class="dhc-badge-ko">${m.ko}</span>`}`, tone, 'weak', 'large', `title="${m.label} · ${m.ko}"`).replace('seed-badge__root ', 'seed-badge__root dhc-verdict-badge ');
  }
  function verdictDot(code) {
    const m = logic.VERDICT_META[code];
    return `<span class="vdot v-${m.tone}" title="${m.label} · ${m.ko}"></span>`;
  }

  function reqTag(required) {
    return required ? badge('필수', 'brand', 'weak') : badge('선택', 'neutral', 'weak');
  }

  /** 숫자 카운트 배지 */
  function count(n, tone = 'neutral') {
    return badge(String(n), n ? tone : 'neutral', n && tone !== 'neutral' ? 'solid' : 'weak', 'medium').replace('seed-badge__root ', 'seed-badge__root dhc-count ');
  }

  function emptyState({ iconName = 'folder', title, desc = '', actions = '', tone = '' }) {
    return `<div class="empty ${tone}"><div class="empty-icon">${icon(iconName, 28)}</div><h3>${esc(title)}</h3>${desc ? `<p>${desc}</p>` : ''}${actions ? `<div class="empty-actions">${actions}</div>` : ''}</div>`;
  }

  function loadingSkeleton() {
    const sk = (style, r = '8') => `<div class="seed-skeleton seed-skeleton--radius_${r} seed-skeleton--tone_neutral" style="${style}"></div>`;
    return `<div class="loading" aria-busy="true" aria-label="불러오는 중">
      ${sk('height:28px;width:260px;margin-bottom:10px')}${sk('height:14px;width:38%;margin-bottom:22px')}
      <div class="sk-grid">${sk('height:96px', '16').repeat(4)}</div>
      ${sk('height:54px;margin-bottom:8px').repeat(5)}
      <p class="loading-text">데이터를 불러오는 중입니다…</p></div>`;
  }

  /** 프로젝트 화면 공통 헤더 + 탭 (SEED Tabs) */
  function projectHeader(p, v, active) {
    const base = `#/project/${encodeURIComponent(p.id)}`;
    const tabs = [
      ['checklist', '', '체크리스트'],
      ['missing', '/missing', `누락 항목 ${v.stats.missing ? count(v.stats.missing, 'critical') : ''}`],
      ['verdict', '/verdict', '최종 판정'],
      ['report', '/report', '개발 전달 리포트'],
    ];
    return `<div class="proj-head">
      <nav class="crumbs" aria-label="경로"><a href="#/">프로젝트 대시보드</a><span>/</span><span>${esc(p.name)}</span></nav>
      <div class="proj-title-row">
        <div class="proj-title"><h1>${esc(p.name)}</h1>${verdictBadge(v.code)}</div>
        <div class="page-actions"><button type="button" class="${btn('neutralWeak', 'small')}" data-act="edit-project">${bi('edit')}정보 수정</button></div>
      </div>
      ${p.description ? `<p class="page-sub">${esc(p.description)}</p>` : ''}
      <div class="proj-meta">
        <span>${icon('user', 14)} ${esc(p.designer || '담당 디자이너 미지정')}</span>
        <span>${icon('clock', 14)} 생성 ${U.fmtDate(p.createdAt)}</span>
        <span>최종 수정 ${U.fmtDateTime(p.updatedAt)}</span>
      </div>
      <nav class="seed-tabs__list seed-tabs__list--size_medium seed-tabs__list--triggerLayout_hug dhc-tabs" aria-label="프로젝트 메뉴">${tabs.map(([k, path, label]) => `
        <a class="seed-tabs__trigger seed-tabs__trigger--size_medium seed-tabs__trigger--triggerLayout_hug" data-ssr aria-selected="${k === active}" href="${base}${path}" ${k === active ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav>
    </div>`;
  }

  /** 요약 지표 스트립 */
  function summaryStrip(p, v) {
    const s = v.stats;
    const m = v.meta;
    return `<div class="summary">
      <div class="sum-card">
        <div class="sum-label">전체 완료율</div>
        <div class="sum-val">${U.pct(s.completionRate)}</div>
        ${progress(s.completionRate)}
        <div class="sum-sub">${s.done + s.na} / ${s.total} 처리${s.excluded ? ` · 미적용 ${s.excluded}` : ''}</div>
      </div>
      <div class="sum-card">
        <div class="sum-label">필수 항목 완료율</div>
        <div class="sum-val">${U.pct(s.requiredRate)}</div>
        ${progress(s.requiredRate)}
        <div class="sum-sub">${s.reqResolved} / ${s.reqTotal} 충족</div>
      </div>
      <a class="sum-card is-link ${s.missing ? 'is-red' : ''}" href="#/project/${encodeURIComponent(p.id)}/missing">
        <div class="sum-label">누락 항목</div>
        <div class="sum-val">${s.missing}</div>
        <div class="sum-sub">필수 ${s.reqMissing} · 선택 ${s.optMissing}</div>
      </a>
      <div class="sum-card ${s.blockers ? 'is-red' : ''}">
        <div class="sum-label">차단 사항</div>
        <div class="sum-val">${s.blockers}</div>
        <div class="sum-sub">미확정 ${s.unresolved} · N/A 승인 대기 ${s.naPending}</div>
      </div>
      <a class="sum-card is-link sum-verdict v-${m.tone}" href="#/project/${encodeURIComponent(p.id)}/verdict">
        <div class="sum-label">개발 전달 판정</div>
        <div class="sum-val">${m.label}</div>
        <div class="sum-sub">${m.ko}</div>
      </a>
    </div>`;
  }

  /* ---------- 프로젝트 정보 폼 ---------- */
  function projectFormBody(p = {}) {
    return `
      ${field({ label: '프로젝트명', required: true, control: textInput({ attrs: 'name="name" maxlength="80" autofocus', value: p.name || '', placeholder: '예: 쇼핑몰 주문/결제 리뉴얼' }) })}
      ${field({ label: '프로젝트 설명', control: textInput({ attrs: 'name="description" maxlength="300"', value: p.description || '', placeholder: '전달 범위, 버전 등 간단한 설명', multiline: true, rows: 3 }) })}
      ${field({ label: '담당 디자이너', control: textInput({ attrs: 'name="designer" maxlength="40"', value: p.designer || '', placeholder: '이름' }) })}`;
  }
  function readProjectForm(form) {
    return {
      name: form.elements.name.value.trim(),
      description: form.elements.description.value.trim(),
      designer: form.elements.designer.value.trim(),
    };
  }

  /* ---------- 파일 / 클립보드 ---------- */
  function download(filename, text, mime = 'application/json') {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  DHC.ui = {
    icon, toast, openModal, confirmDialog, progress, verdictBadge, verdictDot, reqTag, statusSeg, count,
    emptyState, loadingSkeleton, projectHeader, summaryStrip, projectFormBody, readProjectForm, download, copyText,
    // SEED 컴포넌트
    btn, bi, iconBtn, badge, checkmark, checkbox, radio, switchCtl, chip, textInput, field, chipTabs, selectChipTab, callout,
  };
})();
