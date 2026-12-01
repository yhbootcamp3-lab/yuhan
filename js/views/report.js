/* 개발 전달 리포트 (인쇄/PDF, Markdown 복사, JSON 내보내기) */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic, actions } = DHC;
  const esc = U.esc;
  const icon = ui.icon;

  let root, pid;
  const project = () => store.getProject(pid);

  function render(container, params) {
    root = container;
    pid = params.id;
    draw();
    root.onclick = onClick;
  }

  function collect(p) {
    const v = logic.computeVerdict(p);
    const items = p.items.filter(logic.isApplicable);
    const cat = (it) => p.categories.find((c) => c.id === it.categoryId) || { code: '?', name: '' };
    return {
      v, cat,
      cs: logic.categoryStats(p),
      reqMissing: items.filter((i) => i.required && i.status === 'todo'),
      naPending: items.filter(logic.isNaPending),
      blockers: items.filter(logic.isBlockerActive),
      optMissing: items.filter((i) => !i.required && i.status === 'todo'),
      unresolved: items.filter(logic.isUnresolved),
      naItems: items.filter((i) => i.status === 'na'),
      memos: items.filter((i) => i.memo || U.safeUrl(i.link)),
      excluded: p.items.filter((i) => !logic.isApplicable(i)),
    };
  }

  function table(rows, cols) {
    if (!rows.length) return '<p class="r-none">해당 없음</p>';
    return `<table class="r-table"><thead><tr>${cols.map((c) => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function draw() {
    const p = project();
    if (!p) return DHC.app.refresh();
    const d = collect(p);
    const { v, cat } = d;
    const s = v.stats;
    const catCell = (it) => `${esc(cat(it).code)}. ${esc(cat(it).name)}`;
    const baseCols = [['카테고리', catCell], ['항목', (it) => `<b>${esc(it.title)}</b>`], ['구분', (it) => (it.required ? '필수' : '선택')], ['담당자', (it) => esc(it.assignee || '-')], ['메모', (it) => esc(it.memo || '-')]];

    root.innerHTML = `
      ${ui.projectHeader(p, v, 'report')}
      <div class="toolbar no-print">
        <button type="button" class="${ui.btn('brandSolid')}" data-act="print">${ui.bi('printer')}PDF 출력 / 인쇄</button>
        <button type="button" class="${ui.btn('neutralWeak')}" data-act="copy-md">${ui.bi('clipboard')}Markdown 복사</button>
        <button type="button" class="${ui.btn('neutralWeak')}" data-act="download-md">${ui.bi('download')}Markdown 저장</button>
        <button type="button" class="${ui.btn('neutralWeak')}" data-act="export-json">${ui.bi('download')}프로젝트 JSON</button>
        <span class="muted small">인쇄 대화상자에서 ‘PDF로 저장’을 선택하면 PDF로 저장됩니다.</span>
      </div>

      <article class="report" id="report">
        <header class="r-head">
          <div class="r-kicker">DESIGN HANDOFF REPORT · 개발 전달 리포트</div>
          <h1>${esc(p.name)}</h1>
          ${p.description ? `<p class="r-desc">${esc(p.description)}</p>` : ''}
          <dl class="r-meta">
            <div><dt>담당 디자이너</dt><dd>${esc(p.designer || '-')}</dd></div>
            <div><dt>생성일</dt><dd>${U.fmtDate(p.createdAt)}</dd></div>
            <div><dt>최종 수정</dt><dd>${U.fmtDateTime(p.updatedAt)}</dd></div>
            <div><dt>리포트 생성</dt><dd>${U.fmtDateTime(new Date().toISOString())}</dd></div>
          </dl>
        </header>

        <section class="r-verdict v-${v.meta.tone}">
          <div><div class="r-v-label">${v.meta.label}</div><div class="r-v-ko">${v.meta.ko}</div></div>
          <p>${v.meta.desc}</p>
        </section>

        <section class="r-section">
          <h2>1. 검수 요약</h2>
          <div class="r-metrics">
            <div><span>전체 완료율</span><b>${U.pct(s.completionRate)}</b></div>
            <div><span>필수 항목 완료율</span><b>${U.pct(s.requiredRate)}</b></div>
            <div><span>완료</span><b>${s.done}</b></div>
            <div><span>미완료</span><b>${s.todo}</b></div>
            <div><span>N/A</span><b>${s.na}</b></div>
            <div><span>필수 누락</span><b>${s.reqMissing}</b></div>
            <div><span>차단 사항</span><b>${s.blockers}</b></div>
            <div><span>미확정 사항</span><b>${s.unresolved}</b></div>
          </div>
          <ul class="r-checks">${v.checks.map((c) => `<li class="${c.ok ? 'ok' : c.level === 'block' ? 'fail' : 'warn'}">${c.ok ? '✔' : c.level === 'block' ? '✖' : '!'} ${c.label} — ${c.detail}</li>`).join('')}</ul>
        </section>

        <section class="r-section">
          <h2>2. 카테고리별 현황</h2>
          ${table(p.categories, [
            ['카테고리', (c) => `${esc(c.code)}. ${esc(c.name)}`],
            ['적용 항목', (c) => d.cs[c.id].total],
            ['완료', (c) => d.cs[c.id].done],
            ['미완료', (c) => d.cs[c.id].todo],
            ['N/A', (c) => d.cs[c.id].na],
            ['완료율', (c) => (d.cs[c.id].total ? U.pct(d.cs[c.id].rate) : '-')],
          ])}
        </section>

        <section class="r-section">
          <h2>3. 차단 사항 <span class="r-count">${d.blockers.length}</span></h2>
          ${table(d.blockers, baseCols)}
        </section>
        <section class="r-section">
          <h2>4. 필수 항목 누락 <span class="r-count">${d.reqMissing.length}</span></h2>
          ${table(d.reqMissing, baseCols)}
        </section>
        <section class="r-section">
          <h2>5. 미확정 사항 <span class="r-count">${d.unresolved.length}</span></h2>
          ${table(d.unresolved, baseCols)}
        </section>
        <section class="r-section">
          <h2>6. 선택 항목 미완료 <span class="r-count">${d.optMissing.length}</span></h2>
          ${table(d.optMissing, baseCols)}
        </section>
        <section class="r-section">
          <h2>7. N/A 처리 항목 <span class="r-count">${d.naItems.length}</span></h2>
          ${table(d.naItems, [
            ['카테고리', catCell],
            ['항목', (it) => `<b>${esc(it.title)}</b>`],
            ['구분', (it) => (it.required ? '필수' : '선택')],
            ['사유', (it) => esc(it.naReason || '-')],
            ['승인', (it) => (!it.required ? '불필요' : it.naApproval ? `${esc(it.naApproval.by)} (${U.fmtDate(it.naApproval.at)})` : '<span class="r-warn">승인 대기</span>')],
          ])}
        </section>
        <section class="r-section">
          <h2>8. 개발 참고 메모 및 링크 <span class="r-count">${d.memos.length}</span></h2>
          ${table(d.memos, [
            ['카테고리', catCell],
            ['항목', (it) => `<b>${esc(it.title)}</b>`],
            ['상태', (it) => logic.STATUS_META[it.status].label],
            ['메모', (it) => esc(it.memo || '-')],
            ['링크', (it) => (U.safeUrl(it.link) ? `<a href="${esc(U.safeUrl(it.link))}" target="_blank" rel="noopener noreferrer">${esc(it.link)}</a>` : '-')],
          ])}
        </section>
        ${d.excluded.length ? `<section class="r-section"><h2>9. 미적용 조건부 항목 <span class="r-count">${d.excluded.length}</span></h2><p class="r-text">${d.excluded.map((it) => `${esc(cat(it).code)}. ${esc(it.title)}`).join(' · ')}</p></section>` : ''}
        <section class="r-section">
          <h2>${d.excluded.length ? 10 : 9}. 관리자 의견 <span class="r-count">${p.adminNotes.length}</span></h2>
          ${p.adminNotes.length ? p.adminNotes.map((n) => `<div class="r-note"><b>${esc(n.author)}</b> <span>${U.fmtDateTime(n.createdAt)}</span><p>${esc(n.text)}</p></div>`).join('') : '<p class="r-none">등록된 의견 없음</p>'}
        </section>
        <footer class="r-foot">Generated by Design Handoff Checker · ${U.fmtDateTime(new Date().toISOString())}</footer>
      </article>`;
  }

  function markdown(p) {
    const d = collect(p);
    const { v, cat } = d;
    const s = v.stats;
    const line = (it) => `- [${cat(it).code}] ${it.title} (${it.required ? '필수' : '선택'})${it.assignee ? ` · 담당: ${it.assignee}` : ''}${it.memo ? ` · 메모: ${it.memo.replace(/\n/g, ' ')}` : ''}`;
    const sec = (title, list, fn = line) => `\n## ${title} (${list.length})\n${list.length ? list.map(fn).join('\n') : '- 없음'}\n`;
    return `# 개발 전달 리포트 — ${p.name}

${p.description ? `> ${p.description}\n\n` : ''}- 담당 디자이너: ${p.designer || '-'}
- 생성일: ${U.fmtDate(p.createdAt)} / 최종 수정: ${U.fmtDateTime(p.updatedAt)}
- 리포트 생성: ${U.fmtDateTime(new Date().toISOString())}

## 최종 판정: ${v.meta.label} (${v.meta.ko})
${v.meta.desc}

| 지표 | 값 |
|---|---|
| 전체 완료율 | ${U.pct(s.completionRate)} |
| 필수 항목 완료율 | ${U.pct(s.requiredRate)} |
| 완료 / 미완료 / N/A | ${s.done} / ${s.todo} / ${s.na} |
| 필수 누락 | ${s.reqMissing} |
| 차단 사항 | ${s.blockers} |
| 미확정 사항 | ${s.unresolved} |

${v.checks.map((c) => `- ${c.ok ? '✅' : c.level === 'block' ? '⛔' : '⚠️'} ${c.label} — ${c.detail}`).join('\n')}

## 카테고리별 현황
| 카테고리 | 적용 | 완료 | 미완료 | N/A | 완료율 |
|---|---|---|---|---|---|
${p.categories.map((c) => { const m = d.cs[c.id]; return `| ${c.code}. ${c.name} | ${m.total} | ${m.done} | ${m.todo} | ${m.na} | ${m.total ? U.pct(m.rate) : '-'} |`; }).join('\n')}
${sec('차단 사항', d.blockers)}${sec('필수 항목 누락', d.reqMissing)}${sec('미확정 사항', d.unresolved)}${sec('선택 항목 미완료', d.optMissing)}${sec('N/A 처리 항목', d.naItems, (it) => `- [${cat(it).code}] ${it.title} — 사유: ${it.naReason || '-'}${it.required ? ` · 승인: ${it.naApproval ? it.naApproval.by : '대기'}` : ''}`)}${sec('개발 참고 메모 및 링크', d.memos, (it) => `- [${cat(it).code}] ${it.title}${it.memo ? ` — ${it.memo.replace(/\n/g, ' ')}` : ''}${U.safeUrl(it.link) ? ` (${it.link})` : ''}`)}${sec('관리자 의견', p.adminNotes, (n) => `- **${n.author}** (${U.fmtDateTime(n.createdAt)}): ${n.text.replace(/\n/g, ' ')}`)}`;
  }

  const fileBase = (p) => `개발전달리포트_${p.name.replace(/[\\/:*?"<>|\s]+/g, '_')}_${U.fileStamp()}`;

  async function onClick(e) {
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const p = project();
    switch (a.dataset.act) {
      case 'print': {
        const prev = document.title;
        document.title = fileBase(p);
        const restore = () => { document.title = prev; window.removeEventListener('afterprint', restore); };
        window.addEventListener('afterprint', restore);
        window.print();
        setTimeout(restore, 1000);
        break;
      }
      case 'copy-md': {
        const ok = await ui.copyText(markdown(p));
        ui.toast(ok ? 'Markdown 리포트를 클립보드에 복사했습니다.' : '클립보드에 복사하지 못했습니다. "Markdown 저장"을 이용해 주세요.', ok ? 'success' : 'error');
        break;
      }
      case 'download-md':
        ui.download(`${fileBase(p)}.md`, markdown(p), 'text/markdown');
        ui.toast('Markdown 파일을 저장했습니다.');
        break;
      case 'export-json':
        ui.download(`project_${p.name.replace(/[\\/:*?"<>|\s]+/g, '_')}_${U.fileStamp()}.json`, JSON.stringify({ app: 'design-handoff-checker', exportedAt: U.nowIso(), version: 1, template: store.getTemplate(), projects: [p] }, null, 2));
        ui.toast('프로젝트 JSON을 내보냈습니다. 백업 및 복원 화면에서 병합 복원할 수 있습니다.');
        break;
      case 'edit-project': actions.editProject(p, draw); break;
      default: break;
    }
  }

  DHC.views.report = { render, markdown };
})();
