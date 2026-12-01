/* 데이터 백업 및 복원 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  let root;

  function render(container) {
    root = container;
    draw();
    root.onclick = onClick;
    root.onchange = onChange;
  }

  function draw() {
    const raw = store.rawData() || '';
    const kb = ((raw.length * 2) / 1024).toFixed(1);
    const projects = store.getProjects();
    const saved = store.lastSavedAt();
    root.innerHTML = `
      <div class="page-head"><div><h1>백업 및 복원</h1><p class="page-sub">모든 데이터는 이 브라우저의 로컬 저장소(localStorage)에 저장됩니다. 브라우저 데이터를 지우거나 다른 기기에서 사용하려면 백업 파일을 활용하세요.</p></div></div>
      <div class="data-grid">
        <section class="panel">
          <div class="panel-head"><h2>${icon('download', 18)} 백업</h2></div>
          <p class="muted">프로젝트 ${projects.length}개와 체크리스트 템플릿을 JSON 파일로 내려받습니다.</p>
          <dl class="kv"><div><dt>프로젝트</dt><dd>${projects.length}개</dd></div><div><dt>저장 용량</dt><dd>약 ${kb} KB</dd></div><div><dt>마지막 저장</dt><dd>${saved ? U.fmtDateTime(saved.toISOString()) : '이번 세션 저장 없음'}</dd></div></dl>
          <button type="button" class="${ui.btn('brandSolid')}" data-act="export">${ui.bi('download')}백업 파일 다운로드</button>
        </section>
        <section class="panel">
          <div class="panel-head"><h2>${icon('upload', 18)} 복원</h2></div>
          <p class="muted">백업 JSON 파일을 선택하세요. 복원 방식을 확인한 뒤 적용됩니다.</p>
          <div class="radio-list">
            ${ui.radio({ attrs: 'name="mode" value="merge"', checked: true, label: '<b>병합</b>', desc: '현재 데이터 유지, 같은 ID의 프로젝트만 덮어쓰고 나머지는 추가 (템플릿 유지)' })}
            ${ui.radio({ attrs: 'name="mode" value="replace"', label: '<b>전체 교체</b>', desc: '현재 프로젝트와 템플릿을 모두 백업 내용으로 교체' })}
          </div>
          <label class="${ui.btn('neutralWeak')}">${ui.bi('upload')}백업 파일 선택<input type="file" accept=".json,application/json" hidden data-role="file"></label>
        </section>
        <section class="panel panel-danger">
          <div class="panel-head"><h2>${icon('alert', 18)} 데이터 초기화</h2></div>
          <p class="muted">모든 프로젝트와 템플릿 변경 사항을 삭제하고 초기 상태로 되돌립니다. 되돌릴 수 없으니 먼저 백업하세요.</p>
          <button type="button" class="${ui.btn('criticalSolid')}" data-act="reset">${ui.bi('trash')}전체 데이터 초기화</button>
        </section>
      </div>`;
  }

  async function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (!a) return;
    if (a.dataset.act === 'export') {
      ui.download(`design-handoff-backup-${U.fileStamp()}.json`, store.exportData());
      ui.toast('백업 파일을 다운로드했습니다.');
    } else if (a.dataset.act === 'reset') {
      const n = store.getProjects().length;
      const ok = await ui.confirmDialog({ title: '전체 데이터 초기화', message: `프로젝트 <b>${n}개</b>와 템플릿 변경 사항이 모두 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`, confirmText: '모두 삭제', danger: true });
      if (ok && store.resetAll()) { ui.toast('데이터를 초기화했습니다.'); draw(); }
    }
  }

  async function onChange(e) {
    const input = e.target.closest('[data-role=file]');
    if (!input || !input.files[0]) return;
    const file = input.files[0];
    input.value = '';
    const mode = root.querySelector('input[name=mode]:checked').value;
    let text;
    try { text = await file.text(); } catch (err) { ui.toast('파일을 읽지 못했습니다.', 'error'); return; }
    let preview;
    try {
      const d = JSON.parse(text);
      if (!DHC.model.isValidData(d)) throw new Error();
      preview = d;
    } catch (err) {
      ui.toast('올바른 Design Handoff Checker 백업 파일이 아닙니다.', 'error');
      return;
    }
    const ok = await ui.confirmDialog({
      title: mode === 'replace' ? '전체 교체 복원' : '병합 복원',
      message: `<b>${esc(file.name)}</b><br>프로젝트 ${preview.projects.length}개${preview.exportedAt ? ` · 백업 시각 ${U.fmtDateTime(preview.exportedAt)}` : ''}<br><br>${mode === 'replace' ? '현재 데이터가 모두 교체됩니다. 계속하시겠습니까?' : '현재 데이터에 병합합니다. 같은 ID의 프로젝트는 덮어씁니다.'}`,
      confirmText: '복원',
      danger: mode === 'replace',
    });
    if (!ok) return;
    try {
      const res = store.importData(text, mode);
      ui.toast(`프로젝트 ${res.count}개를 복원했습니다.`);
      draw();
    } catch (err) {
      ui.toast(err.message, 'error');
    }
  }

  DHC.views.data = { render };
})();
