/* 화면 3. 누락 항목 모아보기 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic, actions } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  const uiState = {};
  let root, pid;
  const S = () => (uiState[pid] = uiState[pid] || { type: 'all', assignee: '', category: '' });
  const project = () => store.getProject(pid);

  const saveText = U.keyedDebounce((p, iid, field, value) => {
    if (store.getProject(p)) store.updateItem(p, iid, { [field]: value });
  }, 400);

  const TYPES = [
    ['all', '전체 누락', (it) => true],
    ['required', '필수 항목 누락', (it) => it.required],
    ['optional', '선택 항목 누락', (it) => !it.required],
    ['blocker', '차단 사항', (it) => logic.isBlockerActive(it)],
    ['unresolved', '미확정 사항', (it) => it.unresolved],
    ['naPending', 'N/A 승인 대기', (it) => logic.isNaPending(it)],
  ];

  function render(container, params) {
    root = container;
    pid = params.id;
    draw();
    root.onclick = onClick;
    root.oninput = onInput;
    root.onchange = onChange;
  }

  function draw() {
    U.flushAll();
    const p = project();
    if (!p) return DHC.app.refresh();
    const v = logic.computeVerdict(p);
    const missing = p.items.filter(logic.isMissing);
    const st = S();
    const assignees = [...new Set(missing.map((i) => i.assignee).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
    if (st.assignee && st.assignee !== '__none' && !assignees.includes(st.assignee)) st.assignee = '';

    root.innerHTML = `
      ${ui.projectHeader(p, v, 'missing')}
      <div class="page-intro">
        <p>체크리스트에서 <b>미완료</b>, <b>N/A 승인 대기</b>, <b>차단</b>, <b>미확정</b> 상태인 항목을 자동으로 모았습니다. 여기서 바로 상태를 바꾸면 해결된 항목은 목록에서 사라집니다.</p>
      </div>
      ${missing.length ? `
        ${ui.chipTabs(TYPES.map(([k, l, fn]) => [k, l, missing.filter(fn).length, k === 'blocker']), st.type, 'type', { label: '누락 유형', variant: 'neutralOutline', cls: 'missing-tabs' })}
        <div class="toolbar">
          ${ui.textInput({ attrs: 'data-role="assignee" aria-label="담당자 필터"', prefix: icon('user', 16), cls: 'select-input', select: `
            <option value="">전체 담당자</option>
            <option value="__none" ${st.assignee === '__none' ? 'selected' : ''}>담당자 미지정</option>
            ${assignees.map((a) => `<option value="${esc(a)}" ${st.assignee === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}` })}
          ${ui.textInput({ attrs: 'data-role="category" aria-label="카테고리 필터"', prefix: icon('layers', 16), cls: 'select-input', select: `
            <option value="">전체 카테고리</option>
            ${p.categories.map((c) => `<option value="${esc(c.id)}" ${st.category === c.id ? 'selected' : ''}>${esc(c.code)}. ${esc(c.name)}</option>`).join('')}` })}
          <div class="spacer"></div>
          <span class="muted small" id="resultCount"></span>
        </div>
        <div id="mList"></div>`
      : ui.emptyState({
        iconName: 'checkCircle', tone: 'empty-success',
        title: '누락 항목이 없습니다',
        desc: v.code === 'NOT_REVIEWED' ? '' : '모든 적용 항목이 처리되었고 차단·미확정 사항도 없습니다.',
        actions: `<a class="${ui.btn('brandSolid', 'medium')}" href="#/project/${encodeURIComponent(p.id)}/verdict">${ui.bi('shield')}최종 판정 보기</a>`,
      })}`;
    if (missing.length) drawList();
  }

  function drawList() {
    const p = project();
    const st = S();
    const typeFn = TYPES.find(([k]) => k === st.type)[2];
    const catOrder = Object.fromEntries(p.categories.map((c, i) => [c.id, i]));
    const list = p.items.filter(logic.isMissing)
      .filter(typeFn)
      .filter((it) => !st.assignee || (st.assignee === '__none' ? !it.assignee : it.assignee === st.assignee))
      .filter((it) => !st.category || it.categoryId === st.category)
      .sort((a, b) => (catOrder[a.categoryId] - catOrder[b.categoryId]) || (b.required - a.required));
    root.querySelector('#resultCount').textContent = `${list.length}개 항목`;
    const el = root.querySelector('#mList');
    if (!list.length) {
      el.innerHTML = ui.emptyState({ iconName: 'search', title: '조건에 맞는 누락 항목이 없습니다', desc: '다른 유형이나 필터를 선택해 보세요.', actions: `<button type="button" class="${ui.btn('neutralWeak')}" data-act="clear">필터 초기화</button>` });
      return;
    }
    const catOf = (it) => p.categories.find((c) => c.id === it.categoryId) || { code: '?', name: '' };
    el.innerHTML = `<div class="mtable" role="table" aria-label="누락 항목">
      <div class="mtable-head" role="row"><span>카테고리</span><span>항목</span><span>구분</span><span>담당자</span><span>메모</span><span>차단</span><span>상태</span></div>
      ${list.map((it) => {
        const c = catOf(it);
        return `<div class="mrow ${logic.isBlockerActive(it) ? 'is-blocker' : ''}" role="row" data-item="${esc(it.id)}">
          <div class="m-cat" role="cell"><span class="cat-code sm">${esc(c.code)}</span><span>${esc(c.name)}</span></div>
          <div class="m-title" role="cell">
            <button type="button" class="link-btn" data-act="open-item" title="체크리스트에서 보기">${esc(it.title)}</button>
            <div class="m-reasons">${logic.missingReasons(it).map((r) => ui.badge(r.label, r.tone === 'red' ? 'critical' : 'warning', r.key === 'blocker' ? 'solid' : 'weak')).join('')}</div>
            ${it.status === 'na' && it.naReason ? `<div class="m-sub">N/A 사유: ${esc(it.naReason)}</div>` : ''}
          </div>
          <div role="cell" data-label="구분">${ui.reqTag(it.required)}</div>
          <div role="cell" data-label="담당자">${ui.textInput({ attrs: 'data-field="assignee" list="m-assignees" maxlength="40" aria-label="담당자"', value: it.assignee, placeholder: '미지정', cls: 'inline-input' })}</div>
          <div role="cell" data-label="메모">${ui.textInput({ attrs: `data-field="memo" maxlength="1000" aria-label="메모" title="${esc(it.memo)}"`, value: it.memo, placeholder: '메모 추가', cls: 'inline-input' })}</div>
          <div role="cell" data-label="차단" title="${it.status === 'done' ? '완료된 항목' : '차단 사항 표시'}">${ui.switchCtl({ attrs: 'data-field="blocker" aria-label="차단 사항"', checked: logic.isBlockerActive(it), disabled: it.status === 'done', cls: 'dhc-switch-critical' })}</div>
          <div class="m-actions" role="cell" data-label="상태">
            ${ui.statusSeg(it)}
            ${logic.isNaPending(it) ? `<button type="button" class="${ui.btn('brandSolid', 'xsmall')}" data-act="approve-na">N/A 승인</button>` : ''}
            ${it.unresolved ? `<button type="button" class="${ui.btn('neutralWeak', 'xsmall')}" data-act="resolve-unresolved" title="미확정 표시 해제">확정 처리</button>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
    <datalist id="m-assignees">${[...new Set(store.getProjects().flatMap((x) => x.items.map((i) => i.assignee)).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join('')}</datalist>`;
  }

  function afterChange(it) {
    const fresh = project().items.find((i) => i.id === it.id);
    if (fresh && !logic.isMissing(fresh)) ui.toast(`'${fresh.title}' 항목이 해결되어 누락 목록에서 제거되었습니다.`);
    draw();
  }

  function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (!a || !root.contains(a)) return;
    const st = S();
    const row = a.closest('[data-item]');
    const it = row ? project().items.find((i) => i.id === row.dataset.item) : null;
    switch (a.dataset.act) {
      case 'type': st.type = a.dataset.value; draw(); break;
      case 'clear': st.type = 'all'; st.assignee = ''; st.category = ''; draw(); break;
      case 'set-status': actions.setStatus(pid, it, a.dataset.status, afterChange); break;
      case 'approve-na': actions.approveNa(pid, it, afterChange); break;
      case 'resolve-unresolved':
        if (store.updateItem(pid, it.id, { unresolved: false })) afterChange(it);
        break;
      case 'open-item': DHC.views.checklist.focusItem(pid, it.id); break;
      case 'edit-project': actions.editProject(project(), draw); break;
      default: break;
    }
  }

  function onInput(e) {
    const t = e.target;
    if (!t.dataset.field || t.type === 'checkbox') return;
    const row = t.closest('[data-item]');
    if (row) saveText(`${pid}:${row.dataset.item}:${t.dataset.field}`, pid, row.dataset.item, t.dataset.field, t.value);
  }

  function onChange(e) {
    const t = e.target;
    const st = S();
    if (t.matches('[data-role=assignee]')) { st.assignee = t.value; return drawList(); }
    if (t.matches('[data-role=category]')) { st.category = t.value; return drawList(); }
    const row = t.closest('[data-item]');
    if (!row || !t.dataset.field) return;
    if (t.type === 'checkbox') {
      const it = project().items.find((i) => i.id === row.dataset.item);
      if (store.updateItem(pid, row.dataset.item, { [t.dataset.field]: t.checked })) {
        ui.toast(t.checked ? '차단 사항으로 표시했습니다.' : '차단 사항 표시를 해제했습니다.', t.checked ? 'warning' : 'success', 1800);
        afterChange(it);
      }
    } else {
      U.flushAll();
      store.updateItem(pid, row.dataset.item, { [t.dataset.field]: t.value.trim() });
    }
  }

  DHC.views.missing = { render };
})();
