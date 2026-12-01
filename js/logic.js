/* 진행률 계산 및 개발 전달 자동 판정 로직 (순수 함수)
 *
 * 판정 규칙
 *  NOT_REVIEWED : 모든 항목이 초기 상태(미완료, 플래그 없음) — 검수 시작 전
 *  BLOCKED      : 필수 항목 미완료 / 필수 N/A 미승인 / 차단 사항 존재 중 하나라도 해당
 *  CONDITIONAL  : BLOCKED 조건 없음 + (선택 항목 미완료 또는 미확정 사항 존재)
 *  READY        : 위 조건 모두 충족 (필수·선택 전부 처리, 차단·미확정 없음)
 *
 * 공통: 조건부 항목 중 "미적용"으로 설정된 항목은 모든 계산에서 제외한다.
 */
(function () {
  'use strict';
  const DHC = window.DHC;

  const STATUS_META = {
    done: { label: '완료', tone: 'green' },
    todo: { label: '미완료', tone: 'red' },
    na: { label: 'N/A', long: '해당 없음', tone: 'gray' },
  };

  const VERDICT = { READY: 'READY', CONDITIONAL: 'CONDITIONAL', BLOCKED: 'BLOCKED', NOT_REVIEWED: 'NOT_REVIEWED' };
  const VERDICT_META = {
    READY: {
      label: 'READY', ko: '개발 전달 가능', tone: 'green',
      desc: '모든 필수·선택 항목이 처리되었고 차단 사항과 미확정 사항이 없습니다. 개발팀에 바로 전달할 수 있습니다.',
    },
    CONDITIONAL: {
      label: 'CONDITIONAL', ko: '조건부 전달 가능', tone: 'orange',
      desc: '필수 항목은 모두 충족했지만 미완료 선택 항목 또는 미확정 사항이 남아 있습니다. 남은 사항을 함께 공유한 뒤 전달하세요.',
    },
    BLOCKED: {
      label: 'BLOCKED', ko: '전달 보류', tone: 'red',
      desc: '필수 항목 누락, 승인되지 않은 필수 N/A, 또는 개발 진행을 막는 차단 사항이 있어 전달을 보류해야 합니다.',
    },
    NOT_REVIEWED: {
      label: 'NOT REVIEWED', ko: '검수 전', tone: 'gray',
      desc: '아직 검수가 시작되지 않았습니다. 체크리스트에서 항목 상태를 변경하면 자동 판정이 시작됩니다.',
    },
  };

  const isApplicable = (it) => !it.conditional || it.applicable !== false;
  const isNaPending = (it) => it.status === 'na' && !!it.required && !it.naApproval;
  const isBlockerActive = (it) => !!it.blocker && it.status !== 'done';
  const isUnresolved = (it) => !!it.unresolved;
  /** 누락 항목: 미완료 / 필수 N/A 승인 대기 / 차단 / 미확정 중 하나라도 해당하는 적용 항목 */
  const isMissing = (it) => isApplicable(it) && (it.status === 'todo' || isNaPending(it) || isBlockerActive(it) || isUnresolved(it));
  const isReviewed = (project) => (project.items || []).some((it) => it.status !== 'todo' || it.blocker || it.unresolved);

  /** 항목이 누락 목록에 오른 이유 */
  function missingReasons(it) {
    const r = [];
    if (it.status === 'todo') r.push({ key: 'todo', label: '미완료', tone: 'red' });
    if (isNaPending(it)) r.push({ key: 'naPending', label: 'N/A 승인 대기', tone: 'orange' });
    if (isBlockerActive(it)) r.push({ key: 'blocker', label: '차단', tone: 'red' });
    if (isUnresolved(it)) r.push({ key: 'unresolved', label: '미확정', tone: 'orange' });
    return r;
  }

  function computeStats(project) {
    const all = project.items || [];
    const items = all.filter(isApplicable);
    const s = {
      total: items.length, excluded: all.length - items.length,
      done: 0, todo: 0, na: 0, naPending: 0,
      reqTotal: 0, reqResolved: 0, reqMissing: 0,
      optTotal: 0, optResolved: 0, optMissing: 0,
      blockers: 0, unresolved: 0, missing: 0,
    };
    for (const it of items) {
      s[it.status] = (s[it.status] || 0) + 1;
      if (it.required) {
        s.reqTotal++;
        if (it.status === 'todo') s.reqMissing++;
        else if (!isNaPending(it)) s.reqResolved++;
      } else {
        s.optTotal++;
        if (it.status === 'todo') s.optMissing++;
        else s.optResolved++;
      }
      if (isNaPending(it)) s.naPending++;
      if (isBlockerActive(it)) s.blockers++;
      if (isUnresolved(it)) s.unresolved++;
      if (isMissing(it)) s.missing++;
    }
    // 전체 완료율 = (완료 + N/A) / 적용 항목 수
    s.completionRate = s.total ? (s.done + s.na) / s.total : 0;
    // 필수 완료율 = (필수 완료 + 승인된 필수 N/A) / 적용 필수 항목 수
    s.requiredRate = s.reqTotal ? s.reqResolved / s.reqTotal : 1;
    s.reviewed = isReviewed(project);
    return s;
  }

  function categoryStats(project) {
    const map = {};
    (project.categories || []).forEach((c) => {
      map[c.id] = { total: 0, done: 0, todo: 0, na: 0, excluded: 0, missing: 0, rate: 0 };
    });
    (project.items || []).forEach((it) => {
      const m = map[it.categoryId];
      if (!m) return;
      if (!isApplicable(it)) { m.excluded++; return; }
      m.total++;
      m[it.status]++;
      if (isMissing(it)) m.missing++;
    });
    Object.values(map).forEach((m) => { m.rate = m.total ? (m.done + m.na) / m.total : 0; });
    return map;
  }

  function computeVerdict(project) {
    const s = computeStats(project);
    const checks = [
      { key: 'required', level: 'block', label: '모든 필수 항목 완료', ok: s.reqMissing === 0, detail: s.reqMissing ? `필수 미완료 ${s.reqMissing}건` : `필수 ${s.reqTotal}건 충족` },
      { key: 'naApproval', level: 'block', label: '필수 N/A 항목 승인 완료', ok: s.naPending === 0, detail: s.naPending ? `승인 대기 ${s.naPending}건` : '승인 대기 없음' },
      { key: 'blockers', level: 'block', label: '차단 사항 없음', ok: s.blockers === 0, detail: s.blockers ? `차단 사항 ${s.blockers}건` : '차단 사항 없음' },
      { key: 'optional', level: 'cond', label: '선택 항목 모두 처리', ok: s.optMissing === 0, detail: s.optMissing ? `선택 미완료 ${s.optMissing}건` : `선택 ${s.optTotal}건 처리` },
      { key: 'unresolved', level: 'cond', label: '미확정 사항 없음', ok: s.unresolved === 0, detail: s.unresolved ? `미확정 ${s.unresolved}건` : '미확정 사항 없음' },
    ];
    let code;
    if (!s.reviewed || s.total === 0) code = VERDICT.NOT_REVIEWED;
    else if (checks.some((c) => c.level === 'block' && !c.ok)) code = VERDICT.BLOCKED;
    else if (checks.some((c) => !c.ok)) code = VERDICT.CONDITIONAL;
    else code = VERDICT.READY;
    return { code, meta: VERDICT_META[code], checks, stats: s };
  }

  DHC.logic = {
    STATUS_META, VERDICT, VERDICT_META,
    isApplicable, isNaPending, isBlockerActive, isUnresolved, isMissing, isReviewed, missingReasons,
    computeStats, categoryStats, computeVerdict,
  };
})();
