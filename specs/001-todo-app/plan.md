# Implementation Plan: Todo App v2 (任务管理器)

**Branch**: `001-todo-app` | **Date**: 2026-07-05 (v2) | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-todo-app/spec.md`

> **v2 摘要**：在 v1 MVP 基础上引入(a)左右分栏布局，(b)优先级 `priority`，(c)计划完成日期 `dueDate`，(d)任务编辑，(e)三态筛选，(f)跨标签页同步，(g)错误与关键事件上报。

## Summary

构建一个生产级浏览器端任务管理器。在 v1 的 5 项基础能力（创建/列表/详情/完成切换/删除）之上扩展为左右分栏布局（左侧列表、右侧表单+详情）、为任务新增 `priority`（low/medium/high）与 `dueDate`（YYYY-MM-DD）字段、新增编辑能力与三态筛选、监听 `storage` 事件实现跨标签页实时同步，并接入结构化错误与关键用户旅程上报（不含正文，保护隐私）。技术栈保持 React 18 + TypeScript + Vite + Tailwind；新增 `useSyncExternalStore` 用于外部存储订阅。

## Technical Context

**Language/Version**: TypeScript 5.x（strict mode 开启）

**Primary Dependencies**:
- React 18（含 `useSyncExternalStore` hook，对应跨标签页同步 FR-034..036）
- Vite 5（构建与开发服务器）
- Tailwind CSS（设计令牌；通过响应式断点 `md:` 实现左右布局降级，对应 FR-040/041）
- zod（运行时校验，覆盖新增 priority/dueDate）
- 原生 `crypto.randomUUID()` 生成 id；原生 `<input type="date">` 日期选择器

**Storage**: 浏览器 localStorage（结构化 JSON 序列化，schema v2 兼容 v1）；通过 `TaskRepository` 接口抽象；订阅基于 `window.storage` 事件。

**Testing**:
- Vitest + React Testing Library（单元 + 集成测试）
- Playwright（端到端测试，新增跨标签页双上下文场景）
- 覆盖率阈值 ≥80%（CI 强制）

**Target Platform**: 现代桌面与移动浏览器（Chrome、Firefox、Safari、Edge 最近 2 年版本）。视口断点 768px。

**Project Type**: Web Application（SPA）

**Performance Goals**:
- 初始 JS bundle gzip ≤200KB（沿用 v1 实测 64.44KB，新功能不应使总量翻倍）
- 1,000 任务下 p95 交互延迟 <100ms（SC-004）
- 列表虚拟化（react-window）启用后维持 60fps 滚动
- Lighthouse 性能分 ≥90

**Constraints**:
- 单用户、纯客户端（离线可用）
- WCAG 2.1 AA：左右布局必须保留键盘 Tab 顺序与焦点可见性
- 上报内容不得包含任务正文（FR-039）

**Scale/Scope**:
- 8 个用户故事（5 v1 + US6 编辑、US7 筛选、US8 布局+新字段）
- 单一实体 `Task`（扩展 2 个字段）
- 双栏布局，移动端降级单列

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. 代码质量 (Code Quality)

- ✅ 沿用 ESLint + Prettier + TS strict
- ✅ 新增 zod schema 必须覆盖 priority/dueDate，避免类型与运行时校验脱节
- ✅ 布局重构必须保持函数 ≤40 行、组件单一职责
- ⚠ 通过：无违规

### II. 测试标准 (Testing Standards)

- ✅ 沿用三层金字塔 + ≥80% 覆盖率
- ✅ 新增场景必须含：编辑流程、三态筛选切换、优先级与日期边界、跨标签页 storage 事件
- ✅ E2E 新增跨标签页双 context 测试（Playwright multi-page）
- ⚠ 通过：无违规

### III. 用户体验一致性 (UX Consistency)

- ✅ Tailwind 响应式断点统一控制左右布局降级
- ✅ 共享组件库扩展 `PriorityBadge`、`DueDateChip`，纳入设计系统
- ✅ 优先级配色纳入 design tokens：`priority.low`/`priority.medium`/`priority.high`
- ✅ 移动端单列布局必须保留所有功能（不得因为降级而隐藏创建/编辑入口）
- ⚠ 通过：无违规

### IV. 性能要求 (Performance Requirements)

- ✅ 沿用 Vite 代码分割（详情/编辑面板 `React.lazy` 懒加载）
- ✅ 列表虚拟化阈值保持 100 条（react-window）
- ✅ `useSyncExternalStore` 避免不必要的 re-render（仅在 storage 事件触发时刷新）
- ⚠ 通过：无违规

### 安全与数据完整性

- ✅ priority/dueDate 经 zod 校验后入库，拒绝非法枚举值与畸形日期字符串
- ✅ 上报 Reporter 注入式设计，便于切换 console / Sentry / 自实现
- ✅ 上报内容过滤 title/description，仅含 taskId 与事件类型（FR-039）
- ⚠ 通过：无违规

### 开发工作流

- ✅ 沿用 Conventional Commits、rebase、PR 模板
- ⚠ 通过：无违规

## Project Structure

### Documentation (this feature)

```text
specs/001-todo-app/
├── spec.md              # v2 (含 Clarifications + US6/US7/US8)
├── plan.md              # 本文件（v2）
├── research.md          # v2（新增布局/同步/上报研究）
├── data-model.md        # v2（priority + dueDate 字段）
├── quickstart.md        # v2（新增布局、筛选、编辑、跨标签页验证）
├── contracts/
│   ├── ui-contracts.md  # v2（左右布局、PriorityBadge、DueDateChip）
│   └── storage-repo.md  # v2（subscribe + CreateTaskInput 扩展）
└── tasks.md             # 由 /speckit-tasks 重新生成
```

### Source Code (repository root)

```text
src/
├── components/               # 共享设计系统
│   ├── Button.tsx
│   ├── Input.tsx             # TextInput + TextArea + DateInput + SelectInput
│   ├── Modal.tsx
│   ├── Toast.tsx
│   ├── EmptyState.tsx
│   ├── PriorityBadge.tsx     # 新：优先级颜色徽章
│   ├── DueDateChip.tsx       # 新：日期标签（含逾期标记）
│   └── FilterTabs.tsx        # 新：全部 / 未完成 / 已完成 切换
├── features/tasks/
│   ├── components/
│   │   ├── TaskList.tsx      # 左侧列表面板
│   │   ├── TaskItem.tsx      # 含 priority + dueDate 显示
│   │   ├── TaskForm.tsx      # 共用创建/编辑表单（含 priority + dueDate 字段）
│   │   ├── TaskDetail.tsx    # 详情视图（含编辑入口）
│   │   └── ConfirmDialog.tsx
│   ├── hooks/
│   │   └── useTasks.ts       # 扩展 updateTask + subscribe
│   ├── repository/
│   │   ├── TaskRepository.ts # 新增 subscribe(listener)
│   │   ├── LocalStorageTaskRepository.ts  # 监听 window storage 事件
│   │   └── errors.ts
│   ├── observability/
│   │   └── reporter.ts       # 新：Reporter 接口 + ConsoleReporter 实现
│   ├── types.ts              # Task + CreateTaskInput + UpdateTaskInput 扩展
│   └── validation.ts         # zod schema 扩展
├── i18n/zh-CN.ts             # 新增 priority / dueDate / filter 文案
├── App.tsx                   # 左右分栏布局编排
├── main.tsx
└── styles/tokens.css         # 新增 priority 颜色令牌

tests/
├── unit/features/tasks/
│   ├── validation.test.ts        # 扩展 priority/dueDate 边界
│   └── reporter.test.ts          # 新
├── integration/features/tasks/
│   ├── LocalStorageTaskRepository.test.ts   # 扩展 subscribe
│   ├── useTasks.test.ts
│   └── App.test.tsx              # 扩展编辑/筛选/布局
└── e2e/
    ├── create-task.spec.ts
    ├── list-tasks.spec.ts
    ├── toggle-complete.spec.ts
    ├── view-detail.spec.ts
    ├── delete-task.spec.ts
    ├── edit-task.spec.ts          # 新
    ├── filter-tasks.spec.ts       # 新
    ├── priority-due-date.spec.ts  # 新
    └── cross-tab-sync.spec.ts     # 新（多 context）
```

**Structure Decision**: 在 v1 模块化结构上扩展。新增 `observability/` 子目录隔离 Reporter；UI 共享组件补充 3 个新组件（PriorityBadge、DueDateChip、FilterTabs）；`Input.tsx` 升级为多形态（text/textarea/date/select）统一组件。

## Complexity Tracking

> 无章程违规需要豁免，本表为空。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 无 | — | — |
