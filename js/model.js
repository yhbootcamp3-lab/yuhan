/* 데이터 모델 정의 및 생성/검증 함수 (순수 함수, 저장소와 무관)
 *
 * AppData   { version, template: Template, projects: Project[] }
 * Template  { name, updatedAt, categories: [{ id, code, name, items: [{ id, title, description, required, conditional }] }] }
 * Project   { id, name, description, designer, createdAt, updatedAt,
 *             categories: [{ id, code, name }],          // 생성 시점 템플릿의 스냅샷
 *             items: ProjectItem[], adminNotes: AdminNote[] }
 * ProjectItem { id, templateItemId, categoryId, title, description,
 *             required, conditional, applicable,          // 조건부 항목의 프로젝트 적용 여부
 *             status: 'todo' | 'done' | 'na',
 *             assignee, memo, link,
 *             naReason, naApproval: null | { by, at },    // 필수 항목 N/A 승인
 *             blocker, unresolved,                        // 차단 사항 / 미확정 사항 플래그
 *             updatedAt }
 * AdminNote { id, author, text, createdAt }
 */
(function () {
  'use strict';
  const DHC = window.DHC;
  const { U } = DHC;
  const STATUSES = ['done', 'todo', 'na'];

  function newItem(categoryId, t) {
    return {
      id: U.uid('it'),
      templateItemId: t.id || null,
      categoryId,
      title: t.title,
      description: t.description || '',
      required: !!t.required,
      conditional: !!t.conditional,
      applicable: true,
      status: 'todo',
      assignee: '',
      memo: '',
      link: '',
      naReason: '',
      naApproval: null,
      blocker: false,
      unresolved: false,
      updatedAt: null,
    };
  }

  function buildProject(template, info) {
    const now = U.nowIso();
    const categories = template.categories.map((c) => ({ id: c.id, code: c.code, name: c.name }));
    const items = [];
    template.categories.forEach((c) => (c.items || []).forEach((t) => items.push(newItem(c.id, t))));
    return {
      id: U.uid('prj'),
      name: String(info.name || '').trim(),
      description: String(info.description || '').trim(),
      designer: String(info.designer || '').trim(),
      createdAt: now,
      updatedAt: now,
      categories,
      items,
      adminNotes: [],
    };
  }

  function normalizeItem(it) {
    const base = {
      templateItemId: null, description: '', required: false, conditional: false, applicable: true,
      assignee: '', memo: '', link: '', naReason: '', naApproval: null, blocker: false, unresolved: false, updatedAt: null,
    };
    const out = Object.assign(base, it);
    out.status = STATUSES.includes(it.status) ? it.status : 'todo';
    return out;
  }

  function normalizeProject(p) {
    const now = U.nowIso();
    return Object.assign({ description: '', designer: '', createdAt: now, updatedAt: now }, p, {
      items: p.items.map(normalizeItem),
      categories: p.categories.map((c) => ({ id: c.id, code: c.code || '', name: c.name || '' })),
      adminNotes: Array.isArray(p.adminNotes) ? p.adminNotes : [],
    });
  }

  function isValidTemplate(t) {
    return !!t && Array.isArray(t.categories) &&
      t.categories.every((c) => c && c.id && typeof c.name === 'string' && Array.isArray(c.items) &&
        c.items.every((i) => i && typeof i.title === 'string'));
  }
  function isValidProject(p) {
    return !!p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string' &&
      Array.isArray(p.items) && Array.isArray(p.categories) &&
      p.items.every((i) => i && typeof i.id === 'string' && typeof i.categoryId === 'string');
  }
  function isValidData(d) {
    return !!d && typeof d === 'object' && Array.isArray(d.projects) && isValidTemplate(d.template) && d.projects.every(isValidProject);
  }

  DHC.model = { STATUSES, newItem, buildProject, normalizeItem, normalizeProject, isValidTemplate, isValidProject, isValidData };
})();
