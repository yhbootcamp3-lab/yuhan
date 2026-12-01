/* 여러 화면에서 공유하는 사용자 액션 (상태 변경, N/A 처리/승인, 프로젝트 정보 수정 등) */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, ui, store, logic } = DHC;
  const esc = U.esc;
  const APPROVER_KEY = 'dhc:approver';

  const getApprover = () => { try { return localStorage.getItem(APPROVER_KEY) || ''; } catch (e) { return ''; } };
  const setApprover = (v) => { try { localStorage.setItem(APPROVER_KEY, v); } catch (e) { /* 무시 */ } };

  /** 상태 변경. N/A 선택 시 사유 입력 모달을 띄운다. onDone(item) */
  function setStatus(pid, it, status, onDone) {
    if (!it || it.status === status) return;
    if (!logic.isApplicable(it)) {
      ui.toast('미적용 조건부 항목입니다. 먼저 "이 프로젝트에 적용"으로 변경하세요.', 'info');
      return;
    }
    if (status === 'na') return naModal(pid, it, onDone);
    if (store.updateItem(pid, it.id, { status })) onDone && onDone(it);
  }

  function naModal(pid, it, onDone) {
    ui.openModal({
      title: '해당 없음(N/A) 처리',
      confirmText: 'N/A로 변경',
      body: `
        <p class="seed-dialog__description dhc-dialog-text"><b>${esc(it.title)}</b> 항목을 이 프로젝트에서 해당 없음으로 처리합니다.</p>
        ${it.required ? ui.callout({ tone: 'warning', iconName: 'alert', title: '필수 항목입니다.', desc: 'N/A 처리 후 관리자 승인이 완료되어야 판정에서 해결된 항목으로 인정됩니다.' }) : ''}
        ${ui.field({ label: 'N/A 사유', required: true, control: ui.textInput({ attrs: 'name="reason" maxlength="300" autofocus', value: it.naReason || '', placeholder: '이 항목이 해당되지 않는 이유를 입력하세요', multiline: true, rows: 3 }) })}`,
      onConfirm: (form, { setError }) => {
        const reason = form.elements.reason.value.trim();
        if (!reason) {
          setError('N/A 사유를 입력해 주세요.');
          form.elements.reason.focus();
          return false;
        }
        if (!store.updateItem(pid, it.id, { status: 'na', naReason: reason })) return false;
        ui.toast(it.required ? 'N/A로 변경되었습니다. 관리자 승인이 필요합니다.' : 'N/A로 변경되었습니다.', it.required ? 'warning' : 'success');
        onDone && onDone(it);
      },
    });
  }

  function approveNa(pid, it, onDone) {
    ui.openModal({
      title: '필수 항목 N/A 승인',
      confirmText: '승인',
      size: 'modal-sm',
      body: `
        <p class="seed-dialog__description dhc-dialog-text"><b>${esc(it.title)}</b></p>
        ${ui.callout({ tone: 'neutral', title: 'N/A 사유', desc: esc(it.naReason || '(사유 없음)') })}
        ${ui.field({ label: '승인자', required: true, control: ui.textInput({ attrs: 'name="by" maxlength="40" autofocus', value: getApprover(), placeholder: '승인자 이름' }) })}`,
      onConfirm: (form, { setError }) => {
        const by = form.elements.by.value.trim();
        if (!by) { setError('승인자 이름을 입력해 주세요.'); return false; }
        setApprover(by);
        if (!store.updateItem(pid, it.id, { naApproval: { by, at: U.nowIso() } })) return false;
        ui.toast('N/A 항목이 승인되었습니다.');
        onDone && onDone(it);
      },
    });
  }

  async function revokeNa(pid, it, onDone) {
    const ok = await ui.confirmDialog({ title: 'N/A 승인 취소', message: `<b>${esc(it.title)}</b> 항목의 N/A 승인을 취소합니다. 승인 전까지 판정에서 미해결로 처리됩니다.`, confirmText: '승인 취소', danger: true });
    if (!ok) return;
    if (store.updateItem(pid, it.id, { naApproval: null })) {
      ui.toast('N/A 승인이 취소되었습니다.', 'info');
      onDone && onDone(it);
    }
  }

  function editProject(p, onDone) {
    ui.openModal({
      title: '프로젝트 정보 수정',
      confirmText: '저장',
      body: ui.projectFormBody(p),
      onConfirm: (form, { setError }) => {
        const data = ui.readProjectForm(form);
        if (!data.name) { setError('프로젝트명을 입력해 주세요.'); return false; }
        if (!store.updateProject(p.id, data)) return false;
        ui.toast('프로젝트 정보가 저장되었습니다.');
        onDone && onDone();
      },
    });
  }

  /** 조건부 항목 적용 여부 일괄 설정 */
  function conditionalSettings(p, onDone) {
    const conds = p.items.filter((i) => i.conditional);
    if (!conds.length) {
      ui.toast('이 프로젝트에는 조건부 항목이 없습니다.', 'info');
      return;
    }
    const groups = p.categories.map((c) => {
      const list = conds.filter((i) => i.categoryId === c.id);
      if (!list.length) return '';
      return `<div class="cond-group"><div class="cond-cat"><span class="cat-code sm">${esc(c.code)}</span>${esc(c.name)}</div>
        ${list.map((i) => ui.checkbox({ attrs: `name="${esc(i.id)}"`, checked: logic.isApplicable(i), label: `${esc(i.title)} ${ui.reqTag(i.required)}` })).join('')}</div>`;
    }).join('');
    ui.openModal({
      title: '조건부 항목 적용 설정',
      confirmText: '적용',
      size: 'modal-lg',
      body: `<p class="seed-dialog__description dhc-dialog-text">프로젝트 특성에 따라 적용 여부를 선택하세요. 체크를 해제한 항목은 진행률과 판정 계산에서 제외됩니다.</p>${groups}`,
      onConfirm: (form) => {
        const map = {};
        conds.forEach((i) => { map[i.id] = form.elements[i.id].checked; });
        if (!store.setApplicability(p.id, map)) return false;
        ui.toast('조건부 항목 적용 여부가 저장되었습니다.');
        onDone && onDone();
      },
    });
  }

  DHC.actions = { setStatus, naModal, approveNa, revokeNa, editProject, conditionalSettings };
})();
