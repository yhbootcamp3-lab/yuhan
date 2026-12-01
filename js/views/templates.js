/* 체크리스트 템플릿 관리 (새 프로젝트에 적용되는 기본 항목 편집) */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  let root;
  let draft = null;
  let dirty = false;
  let showErrors = false;

  window.addEventListener('beforeunload', (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  function render(container) {
    root = container;
    // 저장하지 않은 변경이 없으면 항상 최신 템플릿(복원·초기화 반영)으로 시작
    if (!draft || !dirty) { draft = store.getTemplate(); dirty = false; showErrors = false; }
    draw();
    root.onclick = onClick;
    root.oninput = onInput;
    root.onchange = onChange;
  }

  const findCat = (cid) => draft.categories.find((c) => c.id === cid);

  function draw() {
    const total = draft.categories.reduce((a, c) => a + c.items.length, 0);
    const req = draft.categories.reduce((a, c) => a + c.items.filter((i) => i.required).length, 0);
    const cond = draft.categories.reduce((a, c) => a + c.items.filter((i) => i.conditional).length, 0);
    root.innerHTML = `
      <div class="page-head">
        <div><h1>템플릿 관리</h1><p class="page-sub">새 프로젝트를 만들 때 자동 적용되는 체크리스트입니다. 변경 사항은 <b>이후 생성하는 프로젝트</b>에만 적용되며 기존 프로젝트에는 영향을 주지 않습니다.</p></div>
        <div class="page-actions">
          <button type="button" class="${ui.btn('neutralWeak')}" data-act="reset">${ui.bi('refresh')}기본값으로 초기화</button>
          <button type="button" class="${ui.btn('neutralSolid')}" data-act="add-cat">${ui.bi('plus')}카테고리 추가</button>
        </div>
      </div>
      <div class="tpl-stats">
        <span><b>${draft.categories.length}</b> 카테고리</span><span><b>${total}</b> 항목</span>
        <span class="c-brand"><b>${req}</b> 필수</span><span><b>${total - req}</b> 선택</span><span class="c-info"><b>${cond}</b> 조건부</span>
        ${draft.updatedAt ? `<span class="muted">최종 저장 ${U.fmtDateTime(draft.updatedAt)}</span>` : ''}
      </div>
      <div class="tpl-legend muted small">${icon('info', 14)} <b>필수</b>: 미완료 시 판정 BLOCKED · <b>조건부</b>: 프로젝트마다 적용 여부를 선택할 수 있는 항목</div>
      <div class="tpl-list">
        ${draft.categories.length ? draft.categories.map(catCard).join('') : ui.emptyState({ iconName: 'layers', title: '카테고리가 없습니다', desc: '카테고리를 추가하거나 기본값으로 초기화하세요.' })}
      </div>
      <div class="savebar ${dirty ? 'show' : ''}" id="saveBar" role="region" aria-label="저장">
        <span>${icon('alert', 16)} 저장되지 않은 변경 사항이 있습니다.</span>
        <div class="spacer"></div>
        <button type="button" class="${ui.btn('neutralSolid')}" data-act="discard">변경 취소</button>
        <button type="button" class="${ui.btn('brandSolid')}" data-act="save">템플릿 저장</button>
      </div>`;
  }

  function catCard(c, ci) {
    const invalid = showErrors && !c.name.trim();
    return `<section class="tpl-cat" data-cat="${esc(c.id)}">
      <div class="tpl-cat-head">
        ${ui.textInput({ attrs: 'data-cfield="code" maxlength="3" aria-label="카테고리 코드"', value: c.code, cls: 'tpl-code' })}
        ${ui.textInput({ attrs: 'data-cfield="name" maxlength="60" aria-label="카테고리명"', value: c.name, placeholder: '카테고리명', cls: 'tpl-cat-name', invalid })}
        <span class="muted small">${c.items.length}개 항목</span>
        <div class="spacer"></div>
        ${ui.iconBtn('arrowUp', `data-act="cat-up" ${ci === 0 ? 'disabled' : ''}`, { label: '위로' })}
        ${ui.iconBtn('arrowDown', `data-act="cat-down" ${ci === draft.categories.length - 1 ? 'disabled' : ''}`, { label: '아래로' })}
        ${ui.iconBtn('trash', 'data-act="del-cat"', { label: '카테고리 삭제', danger: true })}
      </div>
      <div class="tpl-items">
        ${c.items.map((it, ii) => `
          <div class="tpl-item" data-tid="${esc(it.id)}">
            <div class="tpl-item-text">
              ${ui.textInput({ attrs: 'data-ifield="title" maxlength="80" aria-label="항목명"', value: it.title, placeholder: '항목명', invalid: showErrors && !it.title.trim() })}
              ${ui.textInput({ attrs: 'data-ifield="description" maxlength="200" aria-label="설명"', value: it.description || '', placeholder: '설명 (선택)', cls: 'tpl-desc' })}
            </div>
            ${ui.chip({ attrs: 'data-ifield="required"', checked: it.required, label: '필수', cls: 'chip-req' })}
            ${ui.chip({ attrs: 'data-ifield="conditional"', checked: it.conditional, label: '조건부', cls: 'chip-cond' })}
            <div class="tpl-item-actions">
              ${ui.iconBtn('arrowUp', `data-act="item-up" ${ii === 0 ? 'disabled' : ''}`, { label: '위로' })}
              ${ui.iconBtn('arrowDown', `data-act="item-down" ${ii === c.items.length - 1 ? 'disabled' : ''}`, { label: '아래로' })}
              ${ui.iconBtn('trash', 'data-act="del-item"', { label: '항목 삭제', danger: true })}
            </div>
          </div>`).join('')}
        <button type="button" class="${ui.btn('ghost', 'small')} add-item" data-act="add-item">${ui.bi('plus')}항목 추가</button>
      </div>
    </section>`;
  }

  function markDirty() {
    dirty = true;
    const bar = root.querySelector('#saveBar');
    if (bar) bar.classList.add('show');
  }

  function swap(arr, i, j) {
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  async function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const catEl = a.closest('[data-cat]');
    const c = catEl ? findCat(catEl.dataset.cat) : null;
    const itemEl = a.closest('[data-tid]');
    const ii = c && itemEl ? c.items.findIndex((i) => i.id === itemEl.dataset.tid) : -1;
    const ci = c ? draft.categories.indexOf(c) : -1;

    switch (a.dataset.act) {
      case 'add-cat': {
        const used = new Set(draft.categories.map((x) => x.code));
        let code = 'J';
        for (let k = 0; k < 26; k++) { const ch = String.fromCharCode(65 + k); if (!used.has(ch)) { code = ch; break; } }
        draft.categories.push({ id: U.uid('cat'), code, name: '', items: [] });
        markDirty(); draw();
        const inputs = root.querySelectorAll('.tpl-cat-name input');
        inputs[inputs.length - 1].focus();
        break;
      }
      case 'del-cat': {
        const ok = await ui.confirmDialog({ title: '카테고리 삭제', message: `<b>${esc(c.name || '(이름 없음)')}</b> 카테고리와 포함된 ${c.items.length}개 항목을 템플릿에서 삭제합니다.<br>저장 전까지는 "변경 취소"로 되돌릴 수 있습니다.`, confirmText: '삭제', danger: true });
        if (!ok) return;
        draft.categories.splice(ci, 1); markDirty(); draw();
        break;
      }
      case 'cat-up': swap(draft.categories, ci, ci - 1); markDirty(); draw(); break;
      case 'cat-down': swap(draft.categories, ci, ci + 1); markDirty(); draw(); break;
      case 'add-item': {
        c.items.push({ id: U.uid('t'), title: '', description: '', required: false, conditional: false });
        markDirty(); draw();
        const sec = root.querySelector(`[data-cat="${CSS.escape(c.id)}"]`);
        const inputs = sec.querySelectorAll('[data-ifield=title]');
        inputs[inputs.length - 1].focus();
        break;
      }
      case 'del-item': c.items.splice(ii, 1); markDirty(); draw(); break;
      case 'item-up': swap(c.items, ii, ii - 1); markDirty(); draw(); break;
      case 'item-down': swap(c.items, ii, ii + 1); markDirty(); draw(); break;
      case 'discard': {
        const ok = await ui.confirmDialog({ title: '변경 취소', message: '저장하지 않은 변경 사항을 모두 취소합니다.', confirmText: '변경 취소', danger: true });
        if (!ok) return;
        draft = store.getTemplate(); dirty = false; showErrors = false; draw();
        ui.toast('변경 사항을 취소했습니다.', 'info');
        break;
      }
      case 'save': save(); break;
      case 'reset': {
        const ok = await ui.confirmDialog({ title: '기본값으로 초기화', message: '템플릿을 기본 9개 카테고리 구성으로 되돌립니다. 기존 프로젝트에는 영향을 주지 않습니다.', confirmText: '초기화', danger: true });
        if (!ok) return;
        if (store.resetTemplate()) { draft = store.getTemplate(); dirty = false; showErrors = false; draw(); ui.toast('템플릿을 기본값으로 초기화했습니다.'); }
        break;
      }
      default: break;
    }
  }

  function save() {
    const errors = [];
    draft.categories.forEach((c) => {
      c.name = c.name.trim(); c.code = (c.code || '').trim().toUpperCase();
      if (!c.name) errors.push('카테고리명');
      c.items.forEach((i) => { i.title = i.title.trim(); i.description = (i.description || '').trim(); if (!i.title) errors.push('항목명'); });
    });
    if (!draft.categories.length) { ui.toast('카테고리를 하나 이상 추가해 주세요.', 'error'); return; }
    if (errors.length) {
      showErrors = true; draw();
      ui.toast(`비어 있는 ${[...new Set(errors)].join('·')}이 있습니다. 빨간색 입력란을 채워 주세요.`, 'error');
      const first = root.querySelector('[data-invalid] input');
      if (first) first.focus();
      return;
    }
    if (store.saveTemplate(draft)) {
      draft = store.getTemplate(); dirty = false; showErrors = false; draw();
      ui.toast('템플릿을 저장했습니다. 새 프로젝트부터 적용됩니다.');
    }
  }

  function onInput(e) {
    const t = e.target;
    const catEl = t.closest('[data-cat]');
    if (!catEl) return;
    const c = findCat(catEl.dataset.cat);
    if (t.dataset.cfield) { c[t.dataset.cfield] = t.value; markDirty(); return; }
    if (t.dataset.ifield && t.type !== 'checkbox') {
      const it = c.items.find((i) => i.id === t.closest('[data-tid]').dataset.tid);
      it[t.dataset.ifield] = t.value;
      const box = t.closest('[data-invalid]');
      if (box && t.value.trim()) box.removeAttribute('data-invalid');
      markDirty();
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.type !== 'checkbox' || !t.dataset.ifield) return;
    const c = findCat(t.closest('[data-cat]').dataset.cat);
    const it = c.items.find((i) => i.id === t.closest('[data-tid]').dataset.tid);
    it[t.dataset.ifield] = t.checked;
    markDirty();
  }

  DHC.views.templates = { render };
})();
