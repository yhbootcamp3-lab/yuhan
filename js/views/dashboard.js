/* 화면 1. 프로젝트 대시보드 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  const st = { q: '', filter: 'all', sort: 'updated' };
  let root;

  const FILTERS = [
    ['all', '전체'],
    ['reviewing', '검수 중'],
    ['READY', '전달 가능'],
    ['CONDITIONAL', '조건부'],
    ['BLOCKED', '전달 보류'],
    ['NOT_REVIEWED', '검수 전'],
  ];

  function render(container) {
    root = container;
    draw();
    root.onclick = onClick;
    root.oninput = onInput;
    root.onchange = onChange;
    root.onkeydown = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open]')) {
        e.preventDefault();
        location.hash = `#/project/${encodeURIComponent(e.target.dataset.open)}`;
      }
    };
  }

  function rowsData() {
    return store.getProjects().map((p) => ({ p, v: logic.computeVerdict(p) }));
  }
  const isReviewing = (r) => r.v.code === 'CONDITIONAL' || r.v.code === 'BLOCKED';

  function draw() {
    const rows = rowsData();
    const c = {
      total: rows.length,
      reviewing: rows.filter(isReviewing).length,
      ready: rows.filter((r) => r.v.code === 'READY').length,
      blocked: rows.filter((r) => r.v.code === 'BLOCKED').length,
      notReviewed: rows.filter((r) => r.v.code === 'NOT_REVIEWED').length,
    };
    const stat = (key, label, val, tone, sub, ic) => `
      <button class="stat ${tone} ${st.filter === key ? 'active' : ''}" data-act="filter" data-value="${key}" aria-pressed="${st.filter === key}">
        <span class="stat-top"><span class="stat-label">${label}</span><span class="stat-ic">${icon(ic, 16)}</span></span>
        <span class="stat-val">${val}</span><span class="stat-sub">${sub}</span>
      </button>`;

    root.innerHTML = `
      <div class="page-head">
        <div><h1>프로젝트 대시보드</h1><p class="page-sub">디자인 산출물을 개발팀에 전달하기 전, 프로젝트별 검수 현황과 전달 가능 여부를 확인하세요.</p></div>
        <div class="page-actions"><button type="button" class="${ui.btn('brandSolid', 'medium')}" data-act="new">${ui.bi('plus')}새 프로젝트</button></div>
      </div>
      <div class="stat-grid">
        ${stat('all', '전체 프로젝트', c.total, 'neutral', `검수 전 ${c.notReviewed}개`, 'folder')}
        ${stat('reviewing', '검수 중', c.reviewing, 'orange', '조건부 + 보류 상태', 'clock')}
        ${stat('READY', '전달 가능', c.ready, 'green', 'READY', 'checkCircle')}
        ${stat('BLOCKED', '전달 보류', c.blocked, 'red', 'BLOCKED', 'xCircle')}
      </div>
      ${rows.length ? `${toolbar()}<div id="projList">${list(rows)}</div>` : ui.emptyState({
        iconName: 'folder',
        title: '아직 프로젝트가 없습니다',
        desc: '새 프로젝트를 만들면 9개 카테고리의 기본 검수 템플릿이 자동으로 적용됩니다.',
        actions: `<button type="button" class="${ui.btn('brandSolid', 'medium')}" data-act="new">${ui.bi('plus')}새 프로젝트 만들기</button><button type="button" class="${ui.btn('neutralWeak', 'medium')}" data-act="sample">${ui.bi('sparkle')}샘플 프로젝트로 둘러보기</button>`,
      })}`;
  }

  function toolbar() {
    return `<div class="toolbar">
      ${ui.textInput({ attrs: 'type="search" data-role="q" aria-label="프로젝트 검색"', value: st.q, placeholder: '프로젝트명, 설명, 디자이너 검색', prefix: icon('search', 16), cls: 'search' })}
      ${ui.chipTabs(FILTERS, st.filter, 'filter', { label: '판정 필터' })}
      <div class="spacer"></div>
      ${ui.textInput({ attrs: 'data-role="sort" aria-label="정렬"', cls: 'select-input', select: `
        <option value="updated" ${st.sort === 'updated' ? 'selected' : ''}>최근 수정순</option>
        <option value="created" ${st.sort === 'created' ? 'selected' : ''}>최근 생성순</option>
        <option value="name" ${st.sort === 'name' ? 'selected' : ''}>이름순</option>
        <option value="progress" ${st.sort === 'progress' ? 'selected' : ''}>완료율 낮은순</option>` })}
    </div>`;
  }

  function list(rows) {
    const q = st.q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (q && ![r.p.name, r.p.description, r.p.designer].some((x) => (x || '').toLowerCase().includes(q))) return false;
      if (st.filter === 'all') return true;
      if (st.filter === 'reviewing') return isReviewing(r);
      return r.v.code === st.filter;
    });
    const sorters = {
      updated: (a, b) => (b.p.updatedAt || '').localeCompare(a.p.updatedAt || ''),
      created: (a, b) => (b.p.createdAt || '').localeCompare(a.p.createdAt || ''),
      name: (a, b) => a.p.name.localeCompare(b.p.name, 'ko'),
      progress: (a, b) => a.v.stats.completionRate - b.v.stats.completionRate,
    };
    out = out.slice().sort(sorters[st.sort]);
    if (!out.length) {
      return ui.emptyState({ iconName: 'search', title: '조건에 맞는 프로젝트가 없습니다', desc: '검색어나 필터를 변경해 보세요.', actions: `<button type="button" class="${ui.btn('neutralWeak')}" data-act="clear">필터 초기화</button>` });
    }
    return `<div class="ptable" role="table" aria-label="프로젝트 목록">
      <div class="ptable-head" role="row">
        <span role="columnheader">프로젝트</span><span role="columnheader">담당 디자이너</span><span role="columnheader">생성일</span><span role="columnheader">최종 수정</span>
        <span role="columnheader">전체 완료율</span><span role="columnheader">필수 완료율</span><span role="columnheader">누락</span><span role="columnheader">판정</span><span role="columnheader"><span class="sr-only">작업</span></span>
      </div>
      ${out.map(row).join('')}
    </div>`;
  }

  function row({ p, v }) {
    const s = v.stats;
    return `<div class="ptable-row" role="row" tabindex="0" data-open="${esc(p.id)}" aria-label="${esc(p.name)} 열기">
      <div class="pt-name" role="cell"><b>${esc(p.name)}</b><span>${esc(p.description || '설명 없음')}</span></div>
      <div class="pt-cell" role="cell" data-label="담당 디자이너">${esc(p.designer || '-')}</div>
      <div class="pt-cell muted" role="cell" data-label="생성일">${U.fmtDate(p.createdAt)}</div>
      <div class="pt-cell muted" role="cell" data-label="최종 수정">${U.fmtDateTime(p.updatedAt)}</div>
      <div class="pt-cell pt-prog" role="cell" data-label="전체 완료율">${ui.progress(s.completionRate, { size: 'sm' })}<span>${U.pct(s.completionRate)}</span></div>
      <div class="pt-cell pt-prog" role="cell" data-label="필수 완료율">${ui.progress(s.requiredRate, { size: 'sm' })}<span>${U.pct(s.requiredRate)}</span></div>
      <div class="pt-cell" role="cell" data-label="누락">${s.missing ? ui.count(s.missing, 'critical') : ui.badge('0', 'positive', 'weak')}</div>
      <div class="pt-cell" role="cell" data-label="판정">${ui.verdictBadge(v.code, 'sm')}</div>
      <div class="pt-actions" role="cell">
        ${ui.iconBtn('copy', `data-act="duplicate" data-id="${esc(p.id)}"`, { label: `${p.name} 복제` })}
        ${ui.iconBtn('trash', `data-act="delete" data-id="${esc(p.id)}"`, { label: `${p.name} 삭제`, danger: true })}
      </div>
    </div>`;
  }

  function redrawList() {
    const el = root.querySelector('#projList');
    if (el) el.innerHTML = list(rowsData());
  }

  async function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      if (act === 'new') return newProject();
      if (act === 'sample') {
        const p = store.createSampleProject();
        if (p) { ui.toast('샘플 프로젝트를 만들었습니다.'); location.hash = `#/project/${encodeURIComponent(p.id)}`; }
        return;
      }
      if (act === 'filter') { st.filter = a.dataset.value; return draw(); }
      if (act === 'clear') { st.q = ''; st.filter = 'all'; return draw(); }
      if (act === 'duplicate') return duplicate(store.getProject(a.dataset.id));
      if (act === 'delete') return remove(store.getProject(a.dataset.id));
      return;
    }
    const row = e.target.closest('[data-open]');
    if (row) location.hash = `#/project/${encodeURIComponent(row.dataset.open)}`;
  }

  function onInput(e) {
    if (e.target.matches('[data-role=q]')) { st.q = e.target.value; redrawList(); }
  }
  function onChange(e) {
    if (e.target.matches('[data-role=sort]')) { st.sort = e.target.value; redrawList(); }
  }

  function newProject() {
    const tpl = store.getTemplate();
    const n = tpl.categories.reduce((a, c) => a + c.items.length, 0);
    ui.openModal({
      title: '새 프로젝트',
      confirmText: '프로젝트 만들기',
      body: `${ui.projectFormBody()}${ui.callout({ tone: 'informative', iconName: 'layers', desc: `기본 템플릿(<b>${tpl.categories.length}개 카테고리 · ${n}개 항목</b>)이 자동 적용됩니다.` })}`,
      onConfirm: (form, { setError }) => {
        const data = ui.readProjectForm(form);
        if (!data.name) { setError('프로젝트명을 입력해 주세요.'); form.elements.name.focus(); return false; }
        const p = store.createProject(data);
        if (!p) return false;
        ui.toast(`'${p.name}' 프로젝트를 만들었습니다.`);
        location.hash = `#/project/${encodeURIComponent(p.id)}`;
      },
    });
  }

  function duplicate(p) {
    if (!p) return;
    ui.openModal({
      title: '프로젝트 복제',
      confirmText: '복제',
      body: `${ui.field({ label: '새 프로젝트명', required: true, control: ui.textInput({ attrs: 'name="name" maxlength="80" autofocus', value: `${p.name} (사본)` }) })}
        ${ui.checkbox({ attrs: 'name="reset"', label: '검수 상태 초기화', desc: '상태, N/A, 차단·미확정 표시, 관리자 의견을 초기화하고 담당자·메모·링크는 유지합니다.' })}`,
      onConfirm: (form, { setError }) => {
        const name = form.elements.name.value.trim();
        if (!name) { setError('프로젝트명을 입력해 주세요.'); return false; }
        const copy = store.duplicateProject(p.id, { name, reset: form.elements.reset.checked });
        if (!copy) return false;
        ui.toast(`'${copy.name}' 프로젝트로 복제했습니다.`);
        draw();
      },
    });
  }

  async function remove(p) {
    if (!p) return;
    const ok = await ui.confirmDialog({
      title: '프로젝트 삭제',
      message: `<b>${esc(p.name)}</b> 프로젝트를 삭제하시겠습니까?<br>체크리스트, 메모, 관리자 의견이 모두 삭제되며 되돌릴 수 없습니다.`,
      confirmText: '삭제',
      danger: true,
    });
    if (!ok) return;
    if (store.deleteProject(p.id)) {
      ui.toast('프로젝트를 삭제했습니다.');
      draw();
    }
  }

  DHC.views.dashboard = { render };
})();
