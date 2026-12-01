/* 앱 셸: 해시 라우터, 사이드바, 저장 상태 표시, 부팅(로딩/오류 상태) */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic, views } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  const viewEl = document.getElementById('view');
  const sidebarEl = document.getElementById('sidebar');
  const saveEl = document.getElementById('saveStatus');

  const ROUTES = [
    [/^#?\/?$/, 'dashboard'],
    [/^#\/project\/([^/]+)\/?$/, 'checklist'],
    [/^#\/project\/([^/]+)\/missing$/, 'missing'],
    [/^#\/project\/([^/]+)\/verdict$/, 'verdict'],
    [/^#\/project\/([^/]+)\/report$/, 'report'],
    [/^#\/templates$/, 'templates'],
    [/^#\/data$/, 'data'],
  ];
  const TITLES = { dashboard: '프로젝트 대시보드', checklist: '체크리스트', missing: '누락 항목', verdict: '최종 판정', report: '개발 전달 리포트', templates: '템플릿 관리', data: '백업 및 복원' };

  let current = { name: null, params: {}, hash: null };

  function parse() {
    const h = location.hash || '#/';
    const path = h.split('?')[0];
    for (const [re, name] of ROUTES) {
      const m = path.match(re);
      if (m) return { name, params: { id: m[1] ? decodeURIComponent(m[1]) : undefined }, hash: h };
    }
    return { name: 'notfound', params: {}, hash: h };
  }

  function resetHandlers() {
    ['onclick', 'oninput', 'onchange', 'onkeydown', 'onsubmit'].forEach((k) => { viewEl[k] = null; });
  }

  function render() {
    U.flushAll();
    const next = parse();
    const routeChanged = next.hash !== current.hash;
    current = next;
    closeSidebar();
    renderSidebar();
    resetHandlers();

    if (current.name === 'notfound') {
      return renderError({ title: '페이지를 찾을 수 없습니다', message: '주소가 올바른지 확인해 주세요.' });
    }
    const p = current.params.id ? store.getProject(current.params.id) : null;
    if (current.params.id && !p) {
      return renderError({ title: '프로젝트를 찾을 수 없습니다', message: '삭제되었거나 잘못된 주소입니다.' });
    }
    try {
      views[current.name].render(viewEl, current.params);
    } catch (e) {
      console.error(e);
      renderError({ title: '화면을 표시하는 중 오류가 발생했습니다', message: esc(e.message || String(e)), retry: true });
    }
    document.title = `${p ? `${p.name} · ` : ''}${TITLES[current.name] || ''} | Design Handoff Checker`;
    if (routeChanged) {
      window.scrollTo(0, 0);
      viewEl.focus({ preventScroll: true });
    }
  }

  function renderError({ title, message, retry }) {
    viewEl.innerHTML = ui.emptyState({
      iconName: 'alert', tone: 'empty-error', title, desc: message,
      actions: `${retry ? `<button type="button" class="${ui.btn('neutralWeak')}" data-act="retry">${ui.bi('refresh')}다시 시도</button>` : ''}<a class="${ui.btn('brandSolid')}" href="#/">대시보드로 이동</a>`,
    });
    viewEl.onclick = (e) => { if (e.target.closest('[data-act=retry]')) render(); };
  }

  /* ---------- 사이드바 (SEED Side Navigation) ---------- */
  function navLink(href, ic, label, active, extra = '', prefixHtml = '') {
    const cur = active ? 'data-current' : '';
    const prefix = prefixHtml || icon(ic, 20, 'seed-side-navigation-menu-item__prefixIcon');
    return `<a class="seed-side-navigation-menu-item__root dhc-nav-item" href="${href}" ${cur} ${active ? 'aria-current="page"' : ''}>${prefix.replace('<svg class="', `<svg ${cur} class="`)}<span class="seed-side-navigation-menu-item__label" ${cur}>${label}</span>${extra}</a>`;
  }
  const group = (label, inner) => `<div class="seed-side-navigation__group">${label ? `<div class="seed-side-navigation__groupLabel dhc-nav-label">${label}</div>` : ''}${inner}</div>`;

  function renderSidebar() {
    if (!store.isReady()) return;
    const name = current.name;
    const p = current.params.id ? store.getProject(current.params.id) : null;
    let projNav = '';
    if (p) {
      const v = logic.computeVerdict(p);
      const base = `#/project/${encodeURIComponent(p.id)}`;
      projNav = group(`<span class="dhc-nav-project">${ui.verdictDot(v.code)}<span title="${esc(p.name)}">${esc(p.name)}</span></span>`, `
        ${navLink(base, 'list', '체크리스트', name === 'checklist', `<span class="nav-meta">${U.pct(v.stats.completionRate)}</span>`)}
        ${navLink(`${base}/missing`, 'alert', '누락 항목', name === 'missing', v.stats.missing ? ui.count(v.stats.missing, 'critical') : '')}
        ${navLink(`${base}/verdict`, 'shield', '최종 판정', name === 'verdict')}
        ${navLink(`${base}/report`, 'file', '개발 전달 리포트', name === 'report')}`);
    }
    const recent = store.getProjects().slice(0, 5);
    const recentNav = !p && recent.length ? group('최근 프로젝트', recent.map((rp) => {
      const v = logic.computeVerdict(rp);
      return navLink(`#/project/${encodeURIComponent(rp.id)}`, '', esc(rp.name), false, '', `<span class="seed-side-navigation-menu-item__prefixIcon dhc-nav-dot">${ui.verdictDot(v.code)}</span>`);
    }).join('')) : '';

    sidebarEl.innerHTML = `
      <div class="seed-side-navigation__header">
        <a class="brand" href="#/">
          <span class="brand-mark">${icon('check', 16)}</span>
          <span><span class="brand-name">Design Handoff</span><span class="brand-sub">Checker</span></span>
        </a>
      </div>
      <nav class="seed-side-navigation__content" aria-label="주 메뉴">
        ${group('', navLink('#/', 'grid', '프로젝트 대시보드', name === 'dashboard', `<span class="nav-meta">${store.getProjects().length}</span>`))}
        ${projNav}${recentNav}
        ${group('관리', `${navLink('#/templates', 'layers', '템플릿 관리', name === 'templates')}${navLink('#/data', 'database', '백업 및 복원', name === 'data')}`)}
      </nav>`;
  }

  /* ---------- 저장 상태 표시 ---------- */
  let saveFlashTimer;
  function showSaved(at) {
    saveEl.className = 'save-status saved flash';
    saveEl.innerHTML = `${icon('checkCircle', 14)}<span>자동 저장됨 · ${U.fmtTime(at)}</span>`;
    clearTimeout(saveFlashTimer);
    saveFlashTimer = setTimeout(() => saveEl.classList.remove('flash'), 900);
  }
  function showSaveError(err) {
    saveEl.className = 'save-status error';
    saveEl.innerHTML = `${icon('xCircle', 14)}<span>저장 실패</span>`;
    const quota = err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message || ''));
    ui.toast(quota ? '저장 공간이 부족하여 저장하지 못했습니다. 백업 후 불필요한 프로젝트를 정리해 주세요.' : '데이터를 저장하지 못했습니다. 브라우저 저장소 설정을 확인해 주세요.', 'error');
  }

  /* ---------- 모바일 사이드바 ---------- */
  function openSidebar() { document.body.classList.add('sidebar-open'); }
  function closeSidebar() { document.body.classList.remove('sidebar-open'); }

  /* ---------- 부팅 ---------- */
  function bootError(err) {
    viewEl.innerHTML = `<div class="boot-error">${ui.emptyState({
      iconName: 'alert', tone: 'empty-error',
      title: '데이터를 불러오지 못했습니다',
      desc: `${esc(err.message || String(err))}<br>원본 데이터를 내려받아 보관한 뒤, 백업 파일로 복원하거나 데이터를 초기화할 수 있습니다.`,
      actions: `<button type="button" class="${ui.btn('neutralWeak')}" data-act="raw">${ui.bi('download')}원본 데이터 다운로드</button>
        <label class="${ui.btn('neutralWeak')}">${ui.bi('upload')}백업 파일로 복원<input type="file" accept=".json,application/json" hidden data-act="restore"></label>
        <button type="button" class="${ui.btn('criticalSolid')}" data-act="reset">데이터 초기화</button>`,
    })}</div>`;
    viewEl.onclick = async (e) => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'raw') {
        ui.download(`dhc-raw-${U.fileStamp()}.json`, store.rawData() || '', 'application/json');
      } else if (a.dataset.act === 'reset') {
        const ok = await ui.confirmDialog({ title: '데이터 초기화', message: '저장된 모든 데이터를 삭제하고 초기 상태로 시작합니다. 되돌릴 수 없습니다.', confirmText: '초기화', danger: true });
        if (ok && store.resetAll()) start();
      }
    };
    viewEl.onchange = async (e) => {
      const input = e.target.closest('[data-act=restore]');
      if (!input || !input.files[0]) return;
      try {
        const res = store.importData(await input.files[0].text(), 'replace');
        ui.toast(`백업에서 프로젝트 ${res.count}개를 복원했습니다.`);
        start();
      } catch (err) {
        ui.toast(err.message, 'error');
      }
      input.value = '';
    };
  }

  let started = false;
  function start() {
    resetHandlers();
    if (!started) {
      started = true;
      store.subscribe((type, payload) => {
        if (type === 'saved') showSaved(payload);
        if (type === 'error') showSaveError(payload);
        if (type === 'change') renderSidebar();
      });
      window.addEventListener('hashchange', render);
    }
    render();
  }

  function boot() {
    viewEl.innerHTML = ui.loadingSkeleton();
    document.getElementById('menuBtn').addEventListener('click', openSidebar);
    document.getElementById('scrim').addEventListener('click', closeSidebar);
    window.addEventListener('beforeunload', () => U.flushAll());
    window.addEventListener('error', (e) => {
      console.error(e.error || e.message);
      ui.toast('예기치 않은 오류가 발생했습니다. 화면을 새로고침해 주세요.', 'error');
    });
    // 짧은 로딩 상태 표시 후 데이터 로드
    setTimeout(() => {
      try {
        store.init();
      } catch (e) {
        console.error(e);
        return bootError(e);
      }
      start();
    }, 200);
  }

  DHC.app = {
    refresh: render,
    refreshChrome: renderSidebar,
    navigate(hash) {
      if (location.hash === hash) render();
      else location.hash = hash;
    },
  };

  boot();
})();
