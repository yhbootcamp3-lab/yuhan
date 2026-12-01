/* 저장소: localStorage 기반 영속화 + CRUD + 백업/복원 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U, model } = DHC;
  const KEY = 'dhc:data:v1';

  let state = null;
  let lastSavedAt = null;
  const listeners = new Set();

  function emit(type, payload) {
    listeners.forEach((fn) => {
      try { fn(type, payload); } catch (e) { console.error(e); }
    });
  }
  function defaultState() {
    return { version: 1, template: U.clone(DHC.DEFAULT_TEMPLATE), projects: [] };
  }
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      lastSavedAt = new Date();
      emit('saved', lastSavedAt);
      return true;
    } catch (e) {
      console.error('[store] save failed', e);
      emit('error', e);
      return false;
    }
  }
  function commit() {
    const ok = persist();
    emit('change');
    return ok;
  }
  function req(cond, msg) {
    if (!cond) throw new Error(msg);
  }

  const store = {
    KEY,
    /** 저장된 데이터를 불러온다. 손상된 경우 예외를 던진다. */
    init() {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        state = defaultState();
        persist();
        return;
      }
      let parsed;
      try { parsed = JSON.parse(raw); } catch (e) { throw new Error('저장된 데이터를 읽을 수 없습니다 (JSON 형식 오류).'); }
      if (!model.isValidData(parsed)) throw new Error('저장된 데이터의 형식이 올바르지 않습니다.');
      state = { version: 1, template: parsed.template, projects: parsed.projects.map(model.normalizeProject) };
    },
    isReady: () => !!state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    lastSavedAt: () => lastSavedAt,
    rawData: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } },

    /* ---------- 프로젝트 ---------- */
    getProjects: () => state.projects,
    getProject: (id) => state.projects.find((p) => p.id === id) || null,

    createProject(info) {
      req(info && String(info.name || '').trim(), '프로젝트명을 입력해 주세요.');
      const p = model.buildProject(state.template, info);
      state.projects.unshift(p);
      return commit() ? p : null;
    },
    updateProject(id, patch) {
      const p = store.getProject(id);
      req(p, '프로젝트를 찾을 수 없습니다.');
      ['name', 'description', 'designer'].forEach((k) => {
        if (k in patch) p[k] = String(patch[k] || '').trim();
      });
      p.updatedAt = U.nowIso();
      return commit();
    },
    deleteProject(id) {
      const idx = state.projects.findIndex((p) => p.id === id);
      req(idx >= 0, '프로젝트를 찾을 수 없습니다.');
      state.projects.splice(idx, 1);
      return commit();
    },
    duplicateProject(id, { name, reset } = {}) {
      const src = store.getProject(id);
      req(src, '프로젝트를 찾을 수 없습니다.');
      const now = U.nowIso();
      const copy = U.clone(src);
      copy.id = U.uid('prj');
      copy.name = String(name || `${src.name} (사본)`).trim();
      copy.createdAt = now;
      copy.updatedAt = now;
      copy.items.forEach((it) => {
        it.id = U.uid('it');
        if (reset) {
          Object.assign(it, { status: 'todo', naReason: '', naApproval: null, blocker: false, unresolved: false, updatedAt: null });
        }
      });
      if (reset) copy.adminNotes = [];
      else copy.adminNotes.forEach((n) => { n.id = U.uid('note'); });
      const idx = state.projects.findIndex((p) => p.id === id);
      state.projects.splice(idx + 1, 0, copy);
      return commit() ? copy : null;
    },

    /* ---------- 체크 항목 ---------- */
    updateItem(pid, iid, patch) {
      const p = store.getProject(pid);
      req(p, '프로젝트를 찾을 수 없습니다.');
      const it = p.items.find((i) => i.id === iid);
      req(it, '항목을 찾을 수 없습니다.');
      const prev = it.status;
      Object.assign(it, patch);
      if ('status' in patch && patch.status !== prev) {
        if (patch.status === 'done') it.blocker = false; // 완료된 항목은 더 이상 개발을 막지 않는다
        if (patch.status !== 'na' || prev !== 'na') it.naApproval = null; // 상태가 바뀌면 N/A 승인 초기화
      }
      const now = U.nowIso();
      it.updatedAt = now;
      p.updatedAt = now;
      return commit();
    },
    /** 조건부 항목 적용 여부 일괄 변경: { itemId: boolean } */
    setApplicability(pid, map) {
      const p = store.getProject(pid);
      req(p, '프로젝트를 찾을 수 없습니다.');
      const now = U.nowIso();
      p.items.forEach((it) => {
        if (it.id in map && it.applicable !== map[it.id]) {
          it.applicable = !!map[it.id];
          it.updatedAt = now;
        }
      });
      p.updatedAt = now;
      return commit();
    },

    /* ---------- 관리자 의견 ---------- */
    addAdminNote(pid, { author, text }) {
      const p = store.getProject(pid);
      req(p, '프로젝트를 찾을 수 없습니다.');
      req(String(text || '').trim(), '의견 내용을 입력해 주세요.');
      p.adminNotes.push({ id: U.uid('note'), author: String(author || '').trim() || '관리자', text: String(text).trim(), createdAt: U.nowIso() });
      p.updatedAt = U.nowIso();
      return commit();
    },
    deleteAdminNote(pid, nid) {
      const p = store.getProject(pid);
      req(p, '프로젝트를 찾을 수 없습니다.');
      p.adminNotes = p.adminNotes.filter((n) => n.id !== nid);
      p.updatedAt = U.nowIso();
      return commit();
    },

    /* ---------- 템플릿 ---------- */
    getTemplate: () => U.clone(state.template),
    saveTemplate(tpl) {
      req(model.isValidTemplate(tpl), '템플릿 형식이 올바르지 않습니다.');
      state.template = U.clone(tpl);
      state.template.updatedAt = U.nowIso();
      return commit();
    },
    resetTemplate() {
      state.template = U.clone(DHC.DEFAULT_TEMPLATE);
      return commit();
    },

    /* ---------- 백업 / 복원 ---------- */
    exportData() {
      return JSON.stringify({ app: 'design-handoff-checker', exportedAt: U.nowIso(), version: 1, template: state.template, projects: state.projects }, null, 2);
    },
    /** mode: 'replace' (전체 교체) | 'merge' (같은 ID는 덮어쓰고 나머지는 추가, 템플릿 유지) */
    importData(text, mode = 'replace') {
      let data;
      try { data = JSON.parse(text); } catch (e) { throw new Error('JSON 파일을 읽을 수 없습니다.'); }
      if (!model.isValidData(data)) throw new Error('Design Handoff Checker 백업 파일 형식이 아닙니다.');
      const projects = data.projects.map(model.normalizeProject);
      if (mode === 'merge' && state) {
        projects.forEach((p) => {
          const idx = state.projects.findIndex((x) => x.id === p.id);
          if (idx >= 0) state.projects[idx] = p;
          else state.projects.push(p);
        });
      } else {
        state = { version: 1, template: data.template, projects };
      }
      if (!commit()) throw new Error('복원한 데이터를 저장하지 못했습니다.');
      return { count: projects.length };
    },
    resetAll() {
      state = defaultState();
      return commit();
    },

    /* ---------- 샘플 데이터 ---------- */
    createSampleProject() {
      const p = model.buildProject(state.template, {
        name: '모바일 뱅킹 앱 리뉴얼 (샘플)',
        description: '계좌 조회·이체 화면 리뉴얼 2차 개발 전달분',
        designer: '김디자인',
      });
      const people = ['김디자인', '박기획', '이개발'];
      const codeOf = (it) => (p.categories.find((c) => c.id === it.categoryId) || {}).code;
      p.items.forEach((it, i) => {
        const code = codeOf(it);
        if (['A', 'B', 'E', 'G', 'I'].includes(code)) it.status = 'done';
        else it.status = i % 3 === 0 ? 'todo' : 'done';
        if (it.status === 'todo') it.assignee = people[i % people.length];
      });
      const set = (tid, patch) => {
        const it = p.items.find((x) => x.templateItemId === tid);
        if (it) Object.assign(it, patch);
      };
      set('D4', { status: 'todo', blocker: true, assignee: '박기획', memo: '오류 코드별 안내 문구 기획 확정 필요' });
      set('G5', { status: 'na', naReason: '시스템 기본 폰트만 사용하므로 별도 폰트 파일 불필요' });
      set('F4', { applicable: false });
      set('F5', { applicable: false });
      set('H6', { status: 'done', unresolved: true, memo: '이체 한도 정책이 아직 미확정' });
      set('A1', { link: 'https://www.figma.com/' });
      p.items.forEach((it) => { if (it.status !== 'todo' || it.blocker) it.updatedAt = p.createdAt; });
      p.adminNotes.push({ id: U.uid('note'), author: 'PM', text: '오류 상태 문구 확정 후 재검수 예정입니다.', createdAt: U.nowIso() });
      state.projects.unshift(p);
      return commit() ? p : null;
    },
  };

  DHC.store = store;
})();
