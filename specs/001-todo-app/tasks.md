# Tasks v2: Todo App (任务管理器)

**Input**: Design documents from `specs/001-todo-app/`

**Prerequisites**: plan.md, spec.md (v2), data-model.md (v2), contracts/ui-contracts.md (v2), contracts/storage-repo.md (v2), research.md (v2), quickstart.md (v2)

**Tests**: Constitution mandates TDD (`测试标准` 原则). Tests ARE included for every user story.

**Organization**: Tasks grouped by user story (8 stories) for independent implementation and testing.

**v2 增量摘要**: 在 v1 已实现基础上，新增 (a) 左右分栏布局，(b) priority + dueDate 字段，(c) 任务编辑，(d) 三态筛选，(e) 跨标签页同步，(f) Reporter 可观测性，(g) v1→v2 数据迁移。

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US8)
- Include exact file paths in descriptions

## Path Conventions

- Single web app project: `src/` and `tests/` at repository root
- v1 已存在文件直接修改；新增文件标注"v2 新增"

---

## Phase 1: Setup (v2 增量)

**Purpose**: 升级 v1 项目以支持 v2 范围

- [X] T001 [P] 在 `package.json` 验证依赖（v1 已含 react/zod/tailwind/vitest/playwright）；无新增依赖
- [X] T002 [P] 更新 `tailwind.config.ts`：扩展 `colors.priority.{low,medium,high}` 与 `colors.due.{normal,today,overdue}` 令牌（值见 `contracts/ui-contracts.md` §视觉令牌）
- [X] T003 [P] 在 `src/i18n/zh-CN.ts` 追加 v2 文案：`priority.{low,medium,high}`、`dueDate.{none,today,overdue}`、`filter.{all,pending,completed}`、`empty.{all,pending,completed}`、`form.{priorityLabel,dueDateLabel,edit,saveEdit,cancelEdit}`、`detail.edit`、`toast.{updateSuccess,updateFailed,taskDeletedElsewhere}`

**Checkpoint**: 配置就绪；运行 `npm run lint && npm run typecheck` 全绿

---

## Phase 2: Foundational (v2 增量)

**Purpose**: 数据模型与基础设施升级以支持新字段与跨标签页同步

**⚠️ CRITICAL**: 完成本阶段后才能开始 US 阶段

- [X] T004 更新 `src/features/tasks/types.ts`：新增 `Priority = 'low' | 'medium' | 'high'` 类型；`Task` 接口增加 `priority: Priority` 与 `dueDate: string | null`；`CreateTaskInput` 与 `UpdateTaskInput` 同步扩展
- [X] T005 更新 `src/features/tasks/validation.ts` zod schema：增加 `priority: z.enum(['low','medium','high']).default('medium')` 与 `dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()`；扩展测试覆盖 V-007/V-008
- [X] T006 更新 `tests/unit/features/tasks/validation.test.ts`：增加 priority 枚举校验用例（合法 3 值、非法值、默认值）；增加 dueDate 校验用例（合法 YYYY-MM-DD、null、畸形字符串）
- [X] T007 创建 `src/features/tasks/observability/reporter.ts`：定义 `Reporter` 接口（`error(err, context?)` + `event(name, payload)`）与 `ConsoleReporter` 实现；通过 React Context 注入；在 `src/main.tsx` 顶层注入默认 `ConsoleReporter`
- [X] T008 [P] 创建 `src/features/tasks/observability/ReporterContext.tsx`：暴露 `useReporter()` hook
- [X] T009 更新 `src/features/tasks/repository/TaskRepository.ts`：接口新增 `subscribe(listener: () => void): () => void` 方法
- [X] T010 重写 `src/features/tasks/repository/LocalStorageTaskRepository.ts`：(a) 内部 `Set<() => void>` 维护监听器；(b) 构造函数中 `window.addEventListener('storage', ...)` 在 key 匹配时通知；(c) `create/update/delete` 写入成功后显式 `notify()`；(d) `list()` 按 `priority DESC → createdAt DESC` 双重排序；(e) 引入 `migrate(raw)` 函数兼容 v1 schema（补 `priority: 'medium'`、`dueDate: null`）
- [X] T011 更新 `tests/integration/features/tasks/LocalStorageTaskRepository.test.ts`：增加测试覆盖 (a) `subscribe` 在本地写后触发；(b) priority 排序正确；(c) v1 数据迁移补默认字段；(d) `subscribe` 返回的 unsubscribe 函数正确移除
- [X] T012 创建 `src/features/tasks/sorting.ts`：导出 `PRIORITY_WEIGHT` 常量与 `compareTasks(a, b)` 纯函数（priority → createdAt DESC）；导出 `todayLocalDate()` 工具函数
- [X] T013 [P] 创建 `tests/unit/features/tasks/sorting.test.ts`：覆盖 priority 优先级、同优先级按 createdAt 倒序、相同优先级+相同 createdAt 稳定
- [X] T014 [P] 创建 `tests/unit/features/tasks/reporter.test.ts`：覆盖 ConsoleReporter 输出结构化 JSON、错误对象完整传递、event payload 不含任务正文

**Checkpoint**: Foundation 就绪；v1 测试仍全部通过；新增测试覆盖率达标

---

## Phase 3: User Story 1+2 v1 维持（不重做）

> v1 已实现 US1（创建）与 US2（列表）的核心能力。v2 仅需在 US8 阶段扩展这些组件以支持新字段与布局。本阶段无新任务。

---

## Phase 4: User Story 8 - 左右布局与新任务属性 (Priority: P2)

**Goal**: 桌面端左右分栏，移动端单列堆叠；任务支持 priority + dueDate 字段；列表按双重排序

**Independent Test**: 桌面浏览器打开 → 左侧列表 + 右侧表单并排 → 创建带"高"优先级与明天日期的任务 → 任务出现在列表顶部并显示对应徽章

### Tests for User Story 8 (TDD)

- [X] T015 [P] [US8] 写 RTL 集成测试在 `tests/integration/features/tasks/App.layout.test.tsx`：覆盖 (a) 桌面视口（默认）`data-testid="left-panel"` 与 `data-testid="right-panel"` 同时可见；(b) 移动视口（matchMedia 模拟 <768px）单列布局；(c) 默认右侧显示创建表单，选中任务后切换为详情；(d) 列表排序按 priority → createdAt
- [X] T016 [P] [US8] 写 E2E 测试在 `tests/e2e/priority-due-date.spec.ts`：覆盖 (a) 创建带高优先级与未来日期任务，列表徽章显示正确；(b) 创建无日期任务，chip 不渲染或显示"无截止日期"；(c) 创建带昨天日期任务，显示"逾期"红色 chip；(d) 创建带今天日期任务，显示"今天到期"黄色 chip；(e) 列表排序：high 任务在 medium 之前
- [X] T017 [P] [US8] 写 E2E 测试在 `tests/e2e/layout-responsive.spec.ts`：覆盖 (a) 桌面端双面板并排；(b) setViewport 到 600×800 后单列堆叠；(c) 移动端仍能完成创建→查看→删除完整流程

### Implementation for User Story 8

- [X] T018 [P] [US8] 创建共享组件 `src/components/PriorityBadge.tsx`：接受 `priority: Priority` prop，按 `data-priority` 属性 + Tailwind class 渲染（low=灰、medium=黄、high=红）
- [X] T019 [P] [US8] 创建共享组件 `src/components/DueDateChip.tsx`：接受 `dueDate: string | null` 与 `completed: boolean`；计算 todayLocalDate → 渲染 `data-status="normal|today|overdue|none"` + 对应文案
- [X] T020 [P] [US8] 在 `src/components/Input.tsx` 新增 `SelectInput`（基于 `<select>`）与 `DateInput`（基于 `<input type="date">`）组件，复用 label/error/hint 模式
- [X] T021 [US8] 扩展 `src/features/tasks/components/TaskForm.tsx`：(a) 新增 priority `<select>` 字段（默认选中"中"）与 dueDate `<input type="date">` 字段；(b) 表单支持 `mode: 'create' | 'edit'` prop（编辑模式预填）；(c) `data-mode` 与 `data-task-id` 属性；(d) 提交按钮文案随 mode 切换
- [X] T022 [US8] 扩展 `src/features/tasks/components/TaskItem.tsx`：增加 `PriorityBadge` 与 `DueDateChip` 渲染；`data-priority` 与 `data-overdue` 属性加到 `<li>`
- [X] T023 [US8] 重构 `src/App.tsx` 为左右分栏布局：(a) 主容器 `grid grid-cols-1 md:grid-cols-[minmax(280px,2fr)_3fr]`；(b) `left-panel` 包含 FilterTabs + TaskList；(c) `right-panel` 根据 `view` state 渲染 TaskForm（创建）或 TaskDetail；(d) `view: { type: 'create' } | { type: 'detail', id } | { type: 'edit', id }`
- [X] T024 [US8] 在 `src/features/tasks/hooks/useTasks.ts` 中将列表读取改为 `useSyncExternalStore` 订阅 repo；保持 createTask/toggleComplete/deleteTask API 兼容；新增 `updateTask(id, patch)` action
- [X] T025 [US8] 更新 `useTasks.create` 调用：传递 priority/dueDate 给 repo.create；Reporter 上报 `task.created { taskId, priority, hasDueDate }`
- [X] T026 [US8] 删除 v1 中"详情视图占满主区"的简单逻辑；改为右侧面板渲染（移动端则在列表下方）

**Checkpoint**: US8 完成；应用为左右分栏，新字段可创建与展示；v1 测试需更新以适配新布局

---

## Phase 5: User Story 6 - 编辑任务 (Priority: P3)

**Goal**: 用户能修改任务的标题、描述、优先级、截止日期

**Independent Test**: 进入任务详情 → 点击"编辑" → 表单预填 → 修改后保存 → 详情视图反映更新

### Tests for User Story 6

- [X] T027 [P] [US6] 写 RTL 集成测试在 `tests/integration/features/tasks/useTasks.update.test.ts`：覆盖 (a) updateTask 调用 repo.update 并刷新本地状态；(b) 校验失败返回 fieldErrors；(c) Reporter 上报 `task.updated { taskId, fields }`；(d) `createdAt` 不被修改
- [X] T028 [P] [US6] 写 E2E 测试在 `tests/e2e/edit-task.spec.ts`：覆盖 (a) 从详情进入编辑模式，表单预填正确；(b) 修改标题+优先级保存成功，详情刷新；(c) 清空标题保存被拒绝，显示错误；(d) 取消编辑保留原任务；(e) 编辑后刷新页面持久化；(f) 编辑已被其他标签页删除任务时返回列表+Toast

### Implementation for User Story 6

- [X] T029 [US6] 在 `src/features/tasks/hooks/useTasks.ts` 实现 `updateTask(id, patch)` action：调用 zod validateUpdate → repo.update → 乐观更新本地 → 成功 Reporter.event('task.updated')，失败回滚 + Toast
- [X] T030 [US6] 扩展 `src/features/tasks/components/TaskDetail.tsx`：新增"编辑"按钮（`data-testid="task-detail-edit"`）；点击后通过回调通知 App 切换 view 到 `{ type: 'edit', id }`
- [X] T031 [US6] 在 `src/App.tsx` 添加 `view === 'edit'` 状态分支：右侧渲染 `TaskForm mode="edit" initialTask={...}`；保存成功后 view 切换回 `{ type: 'detail', id }`；取消切换回 detail
- [X] T032 [US6] 当 `useTasks.updateTask` 返回 `code: 'NOT_FOUND'`（任务被其他标签页删除）：view 自动重置为 `create`，Toast 显示"该任务已被其他标签页删除"

**Checkpoint**: 编辑功能完成；详情→编辑→保存→详情闭环

---

## Phase 6: User Story 7 - 三态筛选 (Priority: P3)

**Goal**: 用户能切换"全部/未完成/已完成"筛选；空状态文案随筛选切换

**Independent Test**: 创建混合任务 → 切换"未完成" → 仅显示未完成；切换"已完成" → 仅显示已完成

### Tests for User Story 7

- [X] T033 [P] [US7] 写 RTL 集成测试在 `tests/integration/features/tasks/TaskList.filter.test.tsx`：覆盖 (a) 默认 `filter=all`；(b) 切换 pending 仅显示未完成；(c) 切换 completed 仅显示已完成；(d) pending 下无任务时显示"没有未完成任务"；(e) Reporter 不上报筛选切换（隐私）
- [X] T034 [P] [US7] 写 E2E 测试在 `tests/e2e/filter-tasks.spec.ts`：覆盖 (a) 三按钮可点击切换；(b) `aria-selected` 正确反映当前；(c) 切换后任务完成状态变化时立即从 pending 视图消失；(d) 刷新页面后回到默认"全部"

### Implementation for User Story 7

- [X] T035 [P] [US7] 创建共享组件 `src/components/FilterTabs.tsx`：`role="tablist"` + 三个 `role="tab"` 按钮；接受 `value` 与 `onChange` props；键盘 ←/→ 切换
- [X] T036 [US7] 在 `src/App.tsx` 引入 `filter` state（默认 `'all'`）；将 `filter` 与 `setFilter` 传给 FilterTabs；将 `filter` 传给 useTasks 派生 visible tasks
- [X] T037 [US7] 在 `src/features/tasks/hooks/useTasks.ts` 增加 `filter` 输入或派生层：根据 filter 过滤 visible tasks；保留原始 tasks 数组
- [X] T038 [US7] 更新 `src/features/tasks/components/TaskList.tsx` 空状态逻辑：根据 filter 切换 EmptyState 的 message（区分全局空与筛选空）

**Checkpoint**: 筛选完成；列表交互层级闭合

---

## Phase 7: Cross-Tab Sync（FR-034..036，横切关注点）

**Goal**: 跨标签页实时同步任务列表；正在查看的任务被其他标签页删除时优雅降级

### Tests

- [X] T039 [P] 写 E2E 测试在 `tests/e2e/cross-tab-sync.spec.ts`：使用 Playwright 多 context 模拟两个标签页；(a) 标签页 A 创建任务，标签页 B 自动出现；(b) 标签页 B 标记完成，标签页 A 复选框自动勾选；(c) 标签页 A 选中详情后，标签页 B 删除该任务，A 自动返回列表 + 显示"该任务已被其他标签页删除" Toast

### Implementation

- [X] T040 在 `src/features/tasks/repository/LocalStorageTaskRepository.ts` 验证 `storage` 事件 listener 已绑定（T010 中已实现）；补充本标签页写入时**不**触发 `storage` 事件但通过显式 `notify()` 通知
- [X] T041 在 `src/features/tasks/hooks/useTasks.ts` 验证 `useSyncExternalStore` 在 storage 事件后自动重新读取；额外 effect：当当前 `view.detail.id` 不再存在于 tasks 中时，自动 reset view 为 `create` 并显示对应 Toast

**Checkpoint**: 多标签页数据一致；架构上无重复渲染

---

## Phase 8: v1 数据迁移（横切关注点）

**Goal**: 用户已有的 v1 localStorage 数据平滑升级到 v2 schema

### Tests

- [X] T042 [P] 写集成测试在 `tests/integration/features/tasks/LocalStorageTaskRepository.migrate.test.ts`：(a) 预置 v1 schema JSON（无 priority/dueDate）；(b) 实例化 repo + list() 应返回带默认值的任务；(c) 创建新任务后写回 v2 schema；(d) v2 数据再次读取保持不变

### Implementation

- [X] T043 验证 `LocalStorageTaskRepository.readSchema()` 内部调用 `migrate(raw)`（已在 T010 实现）；首次读取后写回升级后的 schema

**Checkpoint**: v1 用户无痛升级

---

## Phase 9: 可观测性（FR-037..039，横切关注点）

**Goal**: 关键事件与错误通过 Reporter 上报，且不含任务正文

### Tests

- [X] T044 [P] 写 E2E 测试在 `tests/e2e/observability.spec.ts`：(a) 拦截 console.log/error；(b) 创建任务时验证 console 输出含 `task.created` 事件且 payload 仅含 `taskId, priority, hasDueDate`（**不含 title/description**）；(c) 强制制造 RepositoryError（如 stub localStorage.setItem 抛错）→ 验证 console.error 输出错误对象

### Implementation

- [X] T045 在 `src/features/tasks/hooks/useTasks.ts` 所有 action 中接入 Reporter：create/toggle/update/delete 各上报对应 event；catch 块上报 error
- [X] T046 在 `src/main.tsx` 添加全局 `window.addEventListener('error', ...)` 与 `window.addEventListener('unhandledrejection', ...)`，转发到 Reporter.error
- [X] T047 验证所有 Reporter 调用都不传 title/description（人工 code review + 自动化 grep 测试）

**Checkpoint**: 全应用观测性闭合；隐私合规

---

## Phase 10: Polish & Cross-Cutting

- [X] T048 [P] 重新运行 `npm run test:coverage`，确认 ≥80% 行覆盖率；为新组件（PriorityBadge、DueDateChip、FilterTabs、Reporter、sorting）补充测试至覆盖达标
- [X] T049 [P] 更新 v1 E2E 测试（`create-task.spec.ts`、`list-tasks.spec.ts`、`view-detail.spec.ts`、`toggle-complete.spec.ts`、`delete-task.spec.ts`）：适配左右布局（如 `data-testid="left-panel"`、`data-testid="right-panel"`）
- [X] T050 [P] 在 `src/App.tsx` 实现 TaskDetail 与编辑表单的 `React.lazy` 懒加载，减小初始 bundle
- [X] T051 [P] 在 TaskList 启用 `react-window` 虚拟化（当 `tasks.length > 100` 时切换）
- [X] T052 [P] 验证键盘导航：左右布局下 Tab 顺序先左后右；FilterTabs 内 ←/→ 切换；Modal 内 focus trap（沿用 v1）
- [X] T053 [P] 写 axe-core 自动化扫描（在 Playwright 中注入 `@axe-core/playwright`），扫描全部视图零 critical 违规
- [X] T054 [P] 配置 Lighthouse CI（`lighthouserc.json`）asserting performance ≥90，加到 CI
- [X] T055 运行 `npm run build`，验证初始 JS bundle gzip ≤200KB
- [X] T056 [P] 更新 `README.md`：补充 v2 功能、布局截图位置、跨标签页说明、可观测性说明
- [X] T057 [P] 在 `quickstart.md` 之外补充 v2 用户手册片段（可选）
- [X] T058 最终代码评审：所有 Constitution Check 项仍通过；Conventional Commits；无 `console.log` 残留；无注释掉的代码
- [X] T059 验证 XSS 安全：v2 新增 priority/dueDate 字段在 UI 渲染时不执行（React JSX 自动转义）；写测试创建含 `<script>` payload 的标题+描述，确认按字面文本展示
- [X] T060 端到端 smoke：手动按 `quickstart.md` 8 个场景全跑一遍

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 无依赖
- **Foundational (Phase 2)**: 依赖 Phase 1
- **US8 (Phase 4)**: 依赖 Phase 2（数据模型 + 排序 + Reporter + subscribe）
- **US6 (Phase 5)**: 依赖 US8（编辑需要 priority/dueDate 字段已存在）
- **US7 (Phase 6)**: 依赖 US8（筛选在列表组件上叠加）
- **Cross-Tab Sync (Phase 7)**: 依赖 US8（useSyncExternalStore）
- **Migration (Phase 8)**: 依赖 Phase 2（migrate 函数）
- **Observability (Phase 9)**: 依赖 Phase 2（Reporter 接口）
- **Polish (Phase 10)**: 依赖所有 US 完成

### Within Each User Story

- Tests MUST be written FIRST and FAIL before implementation (TDD)
- 类型与 zod schema 在前；hooks 在中；UI 组件与 App 集成在后

### Parallel Opportunities

- Phase 2 中 T007/T008/T013/T014 可并行
- US8 中 T15/T16/T17 测试 + T18/T19/T20 共享组件 + T21/T22 业务组件均可并行编写
- US6 中 T27/T28 测试可并行
- Phase 10 polish 任务大多 [P]

---

## Parallel Example: User Story 8

```bash
# 并行编写所有 US8 测试 + 共享组件
Task: "T015 [P] [US8] RTL layout test"
Task: "T016 [P] [US8] E2E priority + due date"
Task: "T017 [P] [US8] E2E responsive layout"
Task: "T018 [P] [US8] PriorityBadge component"
Task: "T019 [P] [US8] DueDateChip component"
Task: "T020 [P] [US8] SelectInput + DateInput"
```

---

## Implementation Strategy

### v2 MVP First

1. Phase 1 + Phase 2（数据模型 + 基础设施升级）
2. Phase 4 US8（左右布局 + priority + dueDate）
3. **STOP and VALIDATE**：v1 测试需更新，确保不回归
4. Phase 5 US6（编辑）
5. Phase 6 US7（筛选）
6. Phase 7-9（同步/迁移/上报）
7. Phase 10 polish

### 增量交付

每完成一个 Phase 跑 `npm run test && npm run e2e && npm run build`，确保绿后进入下一 Phase。

---

## Notes

- v1 已实现部分（src/components/*、features/tasks/components/*、repository、hooks、tests）作为修改基线，**不**重写
- [P] tasks = 不同文件、无依赖
- [Story] label 标识所属用户故事
- TDD：先写测试 → 看失败 → 实现 → 看通过
- Conventional Commits：`feat:`、`fix:`、`refactor:`、`test:`、`docs:`
- 所有新增 `data-testid` 必须与 `contracts/ui-contracts.md` 一致
- 所有 Reporter 调用不得包含任务正文（FR-039）
