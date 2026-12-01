/* 화면 2. 프로젝트 체크리스트 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic, actions } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  const uiState = {};
  let root, pid;
  let pendingFocus = null;

  const S = () => (uiState[pid] = uiState[pid] || { expanded: new Set(), collapsed: new Set(), q: '', filter: 'all' });
  const project = () => store.getProject(pid);
  const findItem = (iid) => (project() ? project().items.find((i) => i.id === iid) : null);

  const saveText = U.keyedDebounce((p, iid, field, value) => {
    if (store.getProject(p)) store.updateItem(p, iid, { [field]: value });
  }, 400);

  const FILTERS = [
    ['all', '전체'],
    ['todo', '누락만'],
    ['required', '필수만'],
    ['flagged', '차단·미확정·승인대기'],
    ['conditional', '조건부'],
  ];

  function render(container, params) {
    root = container;
    pid = params.id;
    if (pendingFocus && pendingFocus.pid === pid) {
      const st = S();
      const it = findItem(pendingFocus.iid);
      if (it) {
        st.expanded.add(it.id);
        st.collapsed.delete(it.categoryId);
        st.q = '';
        st.filter = 'all';
      }
    }
    draw();
    root.onclick = onClick;
    root.oninput = onInput;
    root.onchange = onChange;
    if (pendingFocus && pendingFocus.pid === pid) {
      const el = root.querySelector(`[data-item="${CSS.escape(pendingFocus.iid)}"]`);
      pendingFocus = null;
      if (el) {
        requestAnimationFrame(() => {
          el.scrollIntoView({ block: 'center' });
          el.classList.add('highlight');
          setTimeout(() => el.classList.remove('highlight'), 1600);
        });
      }
    }
  }

  /** 다른 화면에서 특정 항목으로 이동할 때 사용 */
  function focusItem(projectId, itemId) {
    pendingFocus = { pid: projectId, iid: itemId };
    DHC.app.navigate(`#/project/${encodeURIComponent(projectId)}`);
  }

  /* ---------- 렌더링 ---------- */
  function draw() {
    U.flushAll();
    const p = project();
    if (!p) return DHC.app.refresh();
    const st = S();
    const v = logic.computeVerdict(p);
    const condCount = p.items.filter((i) => i.conditional).length;
    root.innerHTML = `
      ${ui.projectHeader(p, v, 'checklist')}
      <div id="summary">${ui.summaryStrip(p, v)}</div>
      <div class="toolbar sticky-toolbar">
        ${ui.textInput({ attrs: 'type="search" data-role="q" aria-label="항목 검색"', value: st.q, placeholder: '항목명, 설명, 담당자, 메모 검색', prefix: icon('search', 16), cls: 'search' })}
        ${ui.chipTabs(FILTERS, st.filter, 'filter', { label: '항목 필터' })}
        <div class="spacer"></div>
        ${condCount ? `<button type="button" class="${ui.btn('neutralWeak', 'small')}" data-act="cond-settings">${ui.bi('layers')}조건부 항목 설정 ${ui.count(condCount)}</button>` : ''}
        <button type="button" class="${ui.btn('ghost', 'small')}" data-act="expand-cats">모두 펼치기</button>
        <button type="button" class="${ui.btn('ghost', 'small')}" data-act="collapse-cats">모두 접기</button>
      </div>
      <div id="catNav">${catNav(p)}</div>
      <div id="catList">${catList(p)}</div>
      <datalist id="assignee-list">${[...new Set(store.getProjects().flatMap((x) => x.items.map((i) => i.assignee)).filter(Boolean))].map((a) => `<option value="${esc(a)}">`).join('')}</datalist>`;
  }

  function drawList() {
    U.flushAll();
    const p = project();
    if (!p) return;
    root.querySelector('#catList').innerHTML = catList(p);
  }

  /** 상태 변경 후 요약/헤더/목록만 갱신 (툴바 입력 포커스 유지) */
  function drawAfterChange() {
    const p = project();
    if (!p) return;
    const v = logic.computeVerdict(p);
    const head = root.querySelector('.proj-head');
    if (head) head.outerHTML = ui.projectHeader(p, v, 'checklist');
    root.querySelector('#summary').innerHTML = ui.summaryStrip(p, v);
    root.querySelector('#catNav').innerHTML = catNav(p);
    drawList();
  }

  function catNav(p) {
    const cs = logic.categoryStats(p);
    return `<div class="cat-nav" aria-label="카테고리 바로가기">${p.categories.map((c) => {
      const m = cs[c.id];
      const tone = m.total === 0 ? 'gray' : m.rate >= 1 ? 'green' : m.missing ? 'red' : 'accent';
      return `<a class="cat-chip tone-${tone}" href="#cat-${esc(c.id)}" data-act="jump" data-cat="${esc(c.id)}"><b>${esc(c.code)}</b><span>${esc(c.name)}</span><em>${m.total ? U.pct(m.rate) : '-'}</em></a>`;
    }).join('')}</div>`;
  }

  function matches(it, st) {
    const q = st.q.trim().toLowerCase();
    if (q && ![it.title, it.description, it.assignee, it.memo].some((x) => (x || '').toLowerCase().includes(q))) return false;
    switch (st.filter) {
      case 'todo': return logic.isMissing(it);
      case 'required': return it.required;
      case 'flagged': return logic.isBlockerActive(it) || it.unresolved || logic.isNaPending(it);
      case 'conditional': return it.conditional;
      default: return true;
    }
  }

  function catList(p) {
    const st = S();
    const cs = logic.categoryStats(p);
    const filtering = st.q.trim() || st.filter !== 'all';
    const sections = p.categories.map((c) => {
      const items = p.items.filter((i) => i.categoryId === c.id);
      const shown = items.filter((i) => matches(i, st));
      if (filtering && !shown.length) return '';
      return catSection(c, cs[c.id], shown, filtering && shown.length !== items.length ? items.length : 0);
    }).join('');
    if (sections) return sections;
    return filtering
      ? ui.emptyState({ iconName: 'search', title: '조건에 맞는 항목이 없습니다', desc: st.filter === 'todo' ? '누락된 항목이 없습니다. 잘하셨어요!' : '검색어나 필터를 변경해 보세요.', actions: `<button type="button" class="${ui.btn('neutralWeak')}" data-act="clear-filter">필터 초기화</button>` })
      : ui.emptyState({ iconName: 'list', title: '체크 항목이 없습니다', desc: '템플릿에 항목이 없는 상태로 생성된 프로젝트입니다.' });
  }

  function catSection(c, m, items, hiddenFrom) {
    const st = S();
    const collapsed = st.collapsed.has(c.id);
    return `<section class="cat ${collapsed ? 'collapsed' : ''}" id="cat-${esc(c.id)}">
      <button class="cat-head" data-act="toggle-cat" data-cat="${esc(c.id)}" aria-expanded="${!collapsed}">
        <span class="chev">${icon('chevronDown', 18)}</span>
        <span class="cat-code">${esc(c.code)}</span>
        <span class="cat-name">${esc(c.name)}</span>
        <span class="cat-counts">
          <span>전체 <b>${m.total}</b></span>
          <span class="c-green">완료 <b>${m.done}</b></span>
          <span class="c-red">미완료 <b>${m.todo}</b></span>
          ${m.na ? `<span class="c-gray">N/A <b>${m.na}</b></span>` : ''}
          ${m.excluded ? `<span class="c-gray">미적용 <b>${m.excluded}</b></span>` : ''}
        </span>
        <span class="cat-progress">${ui.progress(m.rate, { size: 'sm' })}<b>${m.total ? U.pct(m.rate) : '-'}</b></span>
      </button>
      <div class="cat-body">
        ${items.map(itemRow).join('')}
        ${hiddenFrom ? `<div class="cat-hidden-note">필터로 ${hiddenFrom - items.length}개 항목이 숨겨져 있습니다.</div>` : ''}
      </div>
    </section>`;
  }

  /** SEED Checkmark: 완료=checked(초록), N/A=indeterminate(회색), 미완료=빈 체크 */
  function checkMark(it, disabled) {
    const state = it.status === 'done' ? 'checked' : it.status === 'na' ? 'indeterminate' : 'none';
    return ui.checkmark({ state, tone: it.status === 'na' ? 'neutral' : 'brand', size: 'large', disabled, extra: `dhc-mark-${it.status}` });
  }

  function itemTags(it) {
    const app = logic.isApplicable(it);
    const t = [ui.reqTag(it.required)];
    if (it.conditional) t.push(ui.badge(app ? '조건부' : '조건부 · 미적용', 'informative', 'weak'));
    if (it.status === 'na') {
      if (it.required) t.push(it.naApproval ? ui.badge('N/A 승인됨', 'neutral', 'outline') : ui.badge('N/A 승인 대기', 'warning', 'weak'));
      else t.push(ui.badge('N/A', 'neutral', 'outline'));
    }
    if (logic.isBlockerActive(it)) t.push(ui.badge('차단', 'critical', 'solid'));
    if (it.unresolved) t.push(ui.badge('미확정', 'warning', 'weak'));
    if (it.memo) t.push(ui.badge(`${icon('message', 11)}메모`, 'neutral', 'outline', 'medium', `title="${esc(it.memo)}"`));
    if (U.safeUrl(it.link)) t.push(ui.badge(`${icon('link', 11)}링크`, 'neutral', 'outline'));
    return t.join('');
  }

  function itemRow(it) {
    const st = S();
    const app = logic.isApplicable(it);
    const open = st.expanded.has(it.id);
    return `<div class="item st-${it.status} ${it.required ? 'is-req' : ''} ${app ? '' : 'is-off'} ${open ? 'open' : ''}" data-item="${esc(it.id)}">
      <div class="item-main">
        <button type="button" class="check" data-act="toggle-done" ${app ? '' : 'disabled'} aria-label="${esc(it.title)} ${it.status === 'done' ? '미완료로 변경' : '완료로 변경'}" aria-pressed="${it.status === 'done'}">${checkMark(it, !app)}</button>
        <div class="item-text" data-act="expand">
          <div class="item-title"><span class="title-text">${esc(it.title)}</span>${itemTags(it)}</div>
          ${it.description ? `<div class="item-desc">${esc(it.description)}</div>` : ''}
        </div>
        <div class="item-side">
          <span class="assignee-chip ${it.assignee ? '' : 'empty'}" data-role="chip">${it.assignee ? `${icon('user', 12)}${esc(it.assignee)}` : ''}</span>
          ${ui.statusSeg(it, !app)}
          ${ui.iconBtn('chevronDown', `data-act="expand" aria-expanded="${open}"`, { label: `상세 ${open ? '닫기' : '열기'}`, size: 'small' }).replace('dhc-icon-btn', 'dhc-icon-btn expand-btn')}
        </div>
      </div>
      ${open ? itemDetail(it) : ''}
    </div>`;
  }

  function itemDetail(it) {
    const app = logic.isApplicable(it);
    const url = U.safeUrl(it.link);
    let na = '';
    if (it.status === 'na') {
      const approval = !it.required
        ? '<span class="muted small">선택 항목은 승인 없이 해결로 처리됩니다.</span>'
        : it.naApproval
          ? `${ui.badge(`${icon('checkCircle', 12)}${esc(it.naApproval.by)} 승인 · ${U.fmtDateTime(it.naApproval.at)}`, 'positive', 'weak', 'large')}<button type="button" class="${ui.btn('ghost', 'xsmall')}" data-act="revoke-na">승인 취소</button>`
          : `${ui.badge(`${icon('clock', 12)}관리자 승인 대기`, 'warning', 'weak', 'large')}<button type="button" class="${ui.btn('brandSolid', 'xsmall')}" data-act="approve-na">승인하기</button>`;
      na = `<div class="na-box"><div class="na-head"><b>N/A 사유</b>${approval}</div>
        ${ui.textInput({ attrs: 'data-field="naReason" maxlength="300" aria-label="N/A 사유"', value: it.naReason, placeholder: 'N/A 사유', multiline: true, rows: 2 })}</div>`;
    }
    const linkBtn = url ? `<a class="${ui.btn('ghost', 'xsmall', true)}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="링크 열기" aria-label="링크 열기">${icon('external', 16, 'seed-icon')}</a>` : '';
    return `<div class="item-detail">
      ${it.conditional ? `<div class="switch-row">${ui.switchCtl({ attrs: 'data-field="applicable"', checked: app, label: '<b>이 프로젝트에 적용</b><small>조건부 항목입니다. 적용하지 않으면 진행률과 판정 계산에서 제외됩니다.</small>' })}</div>` : ''}
      ${na}
      <div class="detail-grid">
        ${ui.field({ label: '담당자', control: ui.textInput({ attrs: 'data-field="assignee" list="assignee-list" maxlength="40"', value: it.assignee, placeholder: '담당자 이름' }) })}
        ${ui.field({ label: '참고 링크', control: ui.textInput({ attrs: 'data-field="link" type="url" maxlength="500"', value: it.link, placeholder: 'https://', suffix: linkBtn }) })}
        ${ui.field({ label: '메모', cls: 'field-wide', control: ui.textInput({ attrs: 'data-field="memo" maxlength="1000"', value: it.memo, placeholder: '개발팀 전달 사항, 확인 필요 내용 등', multiline: true, rows: 2 }) })}
      </div>
      <div class="flag-row">
        ${ui.checkbox({ attrs: 'data-field="blocker"', checked: it.blocker && it.status !== 'done', disabled: it.status === 'done', cls: 'flag flag-red', label: '<b>차단 사항</b>', desc: it.status === 'done' ? '완료된 항목은 차단 사항이 될 수 없습니다' : '개발 진행을 막는 이슈 — 판정이 BLOCKED가 됩니다' })}
        ${ui.checkbox({ attrs: 'data-field="unresolved"', checked: it.unresolved, cls: 'flag flag-orange', label: '<b>미확정 사항</b>', desc: '추후 확정이 필요한 비차단 사항 — 판정이 CONDITIONAL이 됩니다' })}
      </div>
      <div class="detail-meta">${it.updatedAt ? `최종 변경 ${U.fmtDateTime(it.updatedAt)}` : '변경 이력 없음'}</div>
    </div>`;
  }

  /* ---------- 이벤트 ---------- */
  function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (!a || !root.contains(a)) return;
    const act = a.dataset.act;
    const st = S();
    const itemEl = a.closest('[data-item]');
    const it = itemEl ? findItem(itemEl.dataset.item) : null;
    const after = () => drawAfterChange();

    switch (act) {
      case 'toggle-cat': {
        const id = a.dataset.cat;
        if (st.collapsed.has(id)) st.collapsed.delete(id); else st.collapsed.add(id);
        const sec = a.closest('.cat');
        sec.classList.toggle('collapsed', st.collapsed.has(id));
        a.setAttribute('aria-expanded', String(!st.collapsed.has(id)));
        break;
      }
      case 'jump': {
        e.preventDefault();
        st.collapsed.delete(a.dataset.cat);
        let sec = root.querySelector(`#cat-${CSS.escape(a.dataset.cat)}`);
        if (!sec) { st.q = ''; st.filter = 'all'; draw(); sec = root.querySelector(`#cat-${CSS.escape(a.dataset.cat)}`); }
        if (sec) { sec.classList.remove('collapsed'); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        break;
      }
      case 'expand':
        if (!it || e.target.closest('input, textarea, a, select')) return;
        if (st.expanded.has(it.id)) st.expanded.delete(it.id); else st.expanded.add(it.id);
        drawList();
        break;
      case 'toggle-done':
        actions.setStatus(pid, it, it.status === 'done' ? 'todo' : 'done', after);
        break;
      case 'set-status':
        actions.setStatus(pid, it, a.dataset.status, after);
        break;
      case 'approve-na': actions.approveNa(pid, it, after); break;
      case 'revoke-na': actions.revokeNa(pid, it, after); break;
      case 'filter':
        st.filter = a.dataset.value;
        ui.selectChipTab(root, 'filter', st.filter);
        drawList();
        break;
      case 'clear-filter':
        st.q = ''; st.filter = 'all'; draw();
        break;
      case 'expand-cats': st.collapsed.clear(); drawList(); break;
      case 'collapse-cats': project().categories.forEach((c) => st.collapsed.add(c.id)); drawList(); break;
      case 'cond-settings': actions.conditionalSettings(project(), draw); break;
      case 'edit-project': actions.editProject(project(), draw); break;
      default: break;
    }
  }

  function onInput(e) {
    const t = e.target;
    if (t.matches('[data-role=q]')) {
      S().q = t.value;
      drawList();
      return;
    }
    const field = t.dataset.field;
    if (!field || t.type === 'checkbox') return;
    const itemEl = t.closest('[data-item]');
    if (!itemEl) return;
    saveText(`${pid}:${itemEl.dataset.item}:${field}`, pid, itemEl.dataset.item, field, t.value);
    if (field === 'assignee') {
      const chip = itemEl.querySelector('[data-role=chip]');
      chip.classList.toggle('empty', !t.value.trim());
      chip.innerHTML = t.value.trim() ? `${icon('user', 12)}${esc(t.value.trim())}` : '';
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.type !== 'checkbox' || !t.dataset.field) {
      if (t.dataset.field && ['assignee', 'link', 'memo', 'naReason'].includes(t.dataset.field)) {
        const itemEl = t.closest('[data-item]');
        // 입력 완료 시 공백 정리 후 즉시 저장
        if (itemEl) {
          U.flushAll();
          const val = t.value.trim();
          if (t.dataset.field === 'naReason' && !val) {
            ui.toast('N/A 사유는 비워 둘 수 없습니다.', 'warning');
            const it = findItem(itemEl.dataset.item);
            t.value = it ? it.naReason : '';
            return;
          }
          if (val !== t.value) t.value = val;
          store.updateItem(pid, itemEl.dataset.item, { [t.dataset.field]: val });
        }
      }
      return;
    }
    const itemEl = t.closest('[data-item]');
    if (!itemEl) return;
    const iid = itemEl.dataset.item;
    if (store.updateItem(pid, iid, { [t.dataset.field]: t.checked })) {
      const labels = { applicable: t.checked ? '이 프로젝트에 적용합니다.' : '미적용으로 변경되어 계산에서 제외됩니다.', blocker: t.checked ? '차단 사항으로 표시했습니다.' : '차단 사항 표시를 해제했습니다.', unresolved: t.checked ? '미확정 사항으로 표시했습니다.' : '미확정 사항 표시를 해제했습니다.' };
      ui.toast(labels[t.dataset.field] || '저장되었습니다.', t.checked && t.dataset.field === 'blocker' ? 'warning' : 'success', 1800);
      drawAfterChange();
    }
  }

  DHC.views.checklist = { render, focusItem };
})();
