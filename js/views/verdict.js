/* 화면 4. 최종 판정 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic, actions } = DHC;
  const esc = U.esc;
  const icon = ui.icon;
  const AUTHOR_KEY = 'dhc:noteAuthor';

  let root, pid;
  const project = () => store.getProject(pid);

  function render(container, params) {
    root = container;
    pid = params.id;
    draw();
    root.onclick = onClick;
  }

  function metric(label, value, tone = '', sub = '') {
    return `<div class="metric ${tone}"><div class="metric-label">${label}</div><div class="metric-val">${value}</div>${sub ? `<div class="metric-sub">${sub}</div>` : ''}</div>`;
  }

  function issueList(title, items, tone, extra) {
    if (!items.length) return '';
    const p = project();
    const catOf = (it) => p.categories.find((c) => c.id === it.categoryId) || { code: '?' };
    return `<div class="issue-group"><div class="issue-title tone-${tone}">${title}${ui.count(items.length, tone === 'red' ? 'critical' : 'warning')}</div>
      ${items.map((it) => `<div class="issue" data-item="${esc(it.id)}">
        <span class="cat-code sm">${esc(catOf(it).code)}</span>
        <button type="button" class="link-btn" data-act="open-item">${esc(it.title)}</button>
        ${ui.reqTag(it.required)}
        ${it.assignee ? `<span class="muted small">${icon('user', 12)} ${esc(it.assignee)}</span>` : ''}
        <span class="spacer"></span>
        ${extra ? extra(it) : ''}
      </div>`).join('')}</div>`;
  }

  function draw() {
    const p = project();
    if (!p) return DHC.app.refresh();
    const v = logic.computeVerdict(p);
    const s = v.stats;
    const m = v.meta;
    const cs = logic.categoryStats(p);
    const items = p.items.filter(logic.isApplicable);
    let author = '';
    try { author = localStorage.getItem(AUTHOR_KEY) || ''; } catch (e) { /* 무시 */ }

    const reqMissing = items.filter((i) => i.required && i.status === 'todo');
    const naPending = items.filter(logic.isNaPending);
    const blockers = items.filter(logic.isBlockerActive);
    const optMissing = items.filter((i) => !i.required && i.status === 'todo');
    const unresolved = items.filter(logic.isUnresolved);

    const checkRows = v.checks.map((c) => `
      <li class="rule ${c.ok ? 'ok' : c.level === 'block' ? 'fail' : 'warn'}">
        <span class="rule-ic">${icon(c.ok ? 'checkCircle' : c.level === 'block' ? 'xCircle' : 'alert', 18)}</span>
        <span class="rule-label">${c.label}<small>${c.level === 'block' ? '미충족 시 BLOCKED' : '미충족 시 CONDITIONAL'}</small></span>
        <span class="rule-detail">${c.detail}</span>
      </li>`).join('');

    root.innerHTML = `
      ${ui.projectHeader(p, v, 'verdict')}
      <section class="verdict-hero v-${m.tone}">
        <div class="vh-main">
          <div class="vh-kicker">${icon('shield', 16)} 개발 전달 자동 판정</div>
          <div class="vh-label">${m.label}</div>
          <div class="vh-ko">${m.ko}</div>
          <p class="vh-desc">${m.desc}</p>
          <div class="vh-note">${icon('info', 14)} 판정은 체크리스트 데이터로 자동 계산되며 수동으로 변경할 수 없습니다. · 계산 시각 ${U.fmtDateTime(new Date().toISOString())}</div>
        </div>
        <ul class="rules" aria-label="판정 조건">${s.reviewed ? checkRows : `<li class="rule muted-rule"><span class="rule-ic">${icon('clock', 18)}</span><span class="rule-label">검수가 시작되면 조건별 충족 여부가 표시됩니다.</span></li>${checkRows}`}</ul>
      </section>

      <div class="metric-grid">
        ${metric('전체 완료율', U.pct(s.completionRate), '', ui.progress(s.completionRate))}
        ${metric('필수 항목 완료율', U.pct(s.requiredRate), '', ui.progress(s.requiredRate))}
        ${metric('완료 항목', s.done, 'tone-green', `적용 항목 ${s.total}개 중`)}
        ${metric('미완료 항목', s.todo, s.todo ? 'tone-red' : '', `필수 ${s.reqMissing} · 선택 ${s.optMissing}`)}
        ${metric('N/A 항목', s.na, 'tone-gray', `승인 대기 ${s.naPending}`)}
        ${metric('필수 누락', s.reqMissing, s.reqMissing ? 'tone-red' : '', '필수 미완료 항목')}
        ${metric('차단 사항', s.blockers, s.blockers ? 'tone-red' : '', '개발 진행 차단')}
        ${metric('미확정 사항', s.unresolved, s.unresolved ? 'tone-orange' : '', '비차단 확인 필요')}
      </div>

      <div class="two-col">
        <section class="panel">
          <div class="panel-head"><h2>해결이 필요한 사항</h2><a class="${ui.btn('ghost', 'xsmall')}" href="#/project/${encodeURIComponent(p.id)}/missing">누락 항목 전체 보기 ${icon('chevronRight', 14, 'seed-suffix-icon')}</a></div>
          ${reqMissing.length + naPending.length + blockers.length + optMissing.length + unresolved.length === 0
            ? ui.emptyState({ iconName: 'checkCircle', tone: 'empty-success compact', title: '해결이 필요한 사항이 없습니다' })
            : `${issueList('필수 항목 미완료', reqMissing, 'red')}
               ${issueList('필수 N/A 승인 대기', naPending, 'orange', () => `<button type="button" class="${ui.btn('brandSolid', 'xsmall')}" data-act="approve-na">승인</button>`)}
               ${issueList('차단 사항', blockers, 'red')}
               ${issueList('선택 항목 미완료', optMissing, 'orange')}
               ${issueList('미확정 사항', unresolved, 'orange')}`}
        </section>
        <section class="panel">
          <div class="panel-head"><h2>카테고리별 완료율</h2></div>
          <div class="cat-bars">${p.categories.map((c) => {
            const x = cs[c.id];
            return `<div class="cat-bar"><span class="cat-code sm">${esc(c.code)}</span><span class="cb-name">${esc(c.name)}</span>${ui.progress(x.rate, { size: 'sm', tone: x.total === 0 ? 'gray' : undefined })}<span class="cb-val">${x.total ? U.pct(x.rate) : '-'}</span><span class="cb-sub">${x.done + x.na}/${x.total}</span></div>`;
          }).join('')}</div>
        </section>
      </div>

      <section class="panel">
        <div class="panel-head"><h2>관리자 의견</h2><span class="muted small">판정 결과는 변경되지 않으며, 리포트에 함께 표시됩니다.</span></div>
        <div class="notes">
          ${p.adminNotes.length ? p.adminNotes.slice().reverse().map((n) => `
            <div class="note" data-note="${esc(n.id)}">
              <div class="note-head"><b>${esc(n.author)}</b><span class="muted small">${U.fmtDateTime(n.createdAt)}</span>${ui.iconBtn('trash', 'data-act="delete-note"', { label: '의견 삭제', danger: true })}</div>
              <div class="note-text">${esc(n.text)}</div>
            </div>`).join('') : '<p class="muted small notes-empty">등록된 관리자 의견이 없습니다.</p>'}
        </div>
        <form class="note-form" data-role="note-form">
          ${ui.textInput({ attrs: 'name="author" maxlength="40" aria-label="작성자"', value: author, placeholder: '작성자' })}
          ${ui.textInput({ attrs: 'name="text" maxlength="1000" aria-label="의견 내용"', placeholder: '전달 조건, 후속 조치, 검토 의견 등을 남겨주세요', multiline: true, rows: 2 })}
          <button type="submit" class="${ui.btn('brandSolid', 'medium')}">${ui.bi('message')}의견 등록</button>
        </form>
      </section>

      <details class="panel rules-ref">
        <summary>판정 규칙 보기</summary>
        <div class="rules-ref-body">
          <div>${ui.verdictBadge('READY', 'sm')} 모든 필수 항목 완료 · 필수 N/A 승인 완료 · 차단 사항 없음 · 미해결 선택 항목 및 미확정 사항 없음</div>
          <div>${ui.verdictBadge('CONDITIONAL', 'sm')} 필수 조건은 모두 충족했으나 선택 항목 미완료 또는 비차단 미확정 사항 존재</div>
          <div>${ui.verdictBadge('BLOCKED', 'sm')} 필수 항목 미완료, 필수 N/A 미승인, 차단 사항 중 하나라도 존재</div>
          <div>${ui.verdictBadge('NOT_REVIEWED', 'sm')} 모든 항목이 초기 상태(검수 시작 전)</div>
          <p class="muted small">조건부 항목 중 미적용으로 설정된 항목은 계산에서 제외됩니다. 완료율은 (완료 + N/A) / 적용 항목 수, 필수 완료율은 (필수 완료 + 승인된 필수 N/A) / 적용 필수 항목 수입니다.</p>
        </div>
      </details>`;

    root.querySelector('[data-role=note-form]').onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const text = f.elements.text.value.trim();
      const by = f.elements.author.value.trim();
      if (!text) { ui.toast('의견 내용을 입력해 주세요.', 'warning'); f.elements.text.focus(); return; }
      try { localStorage.setItem(AUTHOR_KEY, by); } catch (err) { /* 무시 */ }
      if (store.addAdminNote(pid, { author: by, text })) { ui.toast('관리자 의견을 등록했습니다.'); draw(); }
    };
  }

  async function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (!a || !root.contains(a)) return;
    const p = project();
    const row = a.closest('[data-item]');
    const it = row ? p.items.find((i) => i.id === row.dataset.item) : null;
    switch (a.dataset.act) {
      case 'open-item': DHC.views.checklist.focusItem(pid, it.id); break;
      case 'approve-na': actions.approveNa(pid, it, draw); break;
      case 'edit-project': actions.editProject(p, draw); break;
      case 'delete-note': {
        const nid = a.closest('[data-note]').dataset.note;
        const ok = await ui.confirmDialog({ title: '의견 삭제', message: '이 관리자 의견을 삭제하시겠습니까?', confirmText: '삭제', danger: true });
        if (ok && store.deleteAdminNote(pid, nid)) { ui.toast('의견을 삭제했습니다.'); draw(); }
        break;
      }
      default: break;
    }
  }

  DHC.views.verdict = { render };
})();
