# CLAUDE.md

本文件为 Claude Code 在此仓库工作时的指引。请先读完再开始任何任务。

## 项目概述

**任务管理器 (Todo App)** — 浏览器端任务管理示例应用，使用 React 18 + TypeScript + Vite 构建。设计原则与功能范围定义在 `.specify/memory/constitution.md` 与 `specs/001-todo-app/spec.md`。

## 技术栈

- **运行时**: TypeScript 5 (strict mode), React 18
- **构建**: Vite 5
- **样式**: Tailwind CSS 3（设计令牌在 `tailwind.config.ts` 与 `src/styles/tokens.css`）
- **校验**: zod（运行时 schema）
- **存储**: 浏览器 localStorage（键 `todo-app:tasks:v1`，schema version 2）
- **测试**: Vitest + @testing-library/react (单元/集成)，Playwright (E2E)
- **质量**: ESLint + Prettier + TypeScript strict + husky/lint-staged

## 常用命令

```bash
npm run dev              # 启动开发服务器 (http://localhost:5173)
npm run build            # 类型检查 + 生产构建
npm run preview          # 预览生产构建
npm run test             # Vitest 单元 + 集成
npm run test:watch       # 监听模式
npm run test:coverage    # 含覆盖率 (≥80% lines)
npm run e2e              # Playwright E2E (需先 npx playwright install)
npm run lint             # ESLint (--max-warnings 0)
npm run format:check     # Prettier 检查
npm run format:write     # Prettier 格式化
npm run typecheck        # tsc --noEmit
```

PR / 合并闸门：`lint && typecheck && test && build` 全绿；覆盖率不低于阈值。

## 项目结构

```
src/
├── components/                    # 共享设计系统（Button/Input/Modal/Toast/EmptyState/PriorityBadge/DueDateChip/FilterTabs）
├── features/tasks/
│   ├── components/                # TaskForm/TaskList/TaskItem/TaskDetail/ConfirmDialog
│   ├── hooks/useTasks.ts          # 业务 hook + useSyncExternalStore
│   ├── observability/             # Reporter 接口 + ConsoleReporter + Context
│   ├── repository/                # TaskRepository 接口 + LocalStorageTaskRepository
│   ├── sorting.ts                 # 双重排序 + 逾期状态计算
│   ├── types.ts                   # Task / Priority / CreateTaskInput / UpdateTaskInput
│   └── validation.ts              # zod schema
├── i18n/zh-CN.ts                  # 中央化中文文案
├── App.tsx                        # 左右分栏布局 + view 状态机
└── main.tsx
tests/{unit,integration,e2e}/      # 三层测试金字塔
specs/001-todo-app/                # speckit 设计文档（spec/plan/tasks/data-model/contracts/...）
.specify/memory/constitution.md    # 项目章程（4 大原则 + 治理）
```

## 关键约定

### 代码风格

- **不写默认注释**：只在 WHY 非显然时加注释（隐藏约束、绕过 bug、反直觉行为）。
- **函数 ≤40 行**：ESLint 复杂度上限 12。
- **命名**：标识符必须描述性强；公共 API 不用缩写。
- **错误处理**：仅在系统边界（用户输入、外部 API）校验；内部代码信任类型。
- **禁止死代码**：未使用 import、变量、注释掉的代码不允许。

### 数据模型（v2）

Task 字段：`id` / `title` (1–200 字符) / `description` (≤10,000 字符) / `completed` / `priority` (`low|medium|high`，默认 `medium`) / `dueDate` (`YYYY-MM-DD` 或 `null`) / `createdAt`。

排序规则：`priority (high > medium > low) → createdAt DESC`。

### 状态管理

- 单一 hook `useTasks`，使用 `useSyncExternalStore` 订阅 LocalStorageTaskRepository。
- App 层 view 状态机：`{ type: 'create' } | { type: 'detail', id } | { type: 'edit', id }`。
- 不引入 Redux/Zustand；MVP 范围内 hook 模式已足够。

### 跨标签页同步

LocalStorageTaskRepository 在 `window.storage` 事件触发时通知订阅者；本标签页写操作通过显式 `notify()` 通知。useSyncExternalStore 自动重新读取。

### 可观测性

`useReporter()` 暴露 `event(name, payload)` 与 `error(err, context?)`。默认实现 `ConsoleReporter` 输出结构化 JSON。

**隐私红线**：Reporter 调用**严禁**包含任务 `title` 或 `description` 正文，仅传 `taskId` + 操作类型。

### 测试

- TDD：先写测试 → 看失败 → 实现 → 看通过。
- 三层金字塔：单元（纯逻辑）→ 集成（hook + RTL）→ E2E（Playwright）。
- 覆盖率：行 ≥80%（CI 强制失败）。
- E2E 使用 `data-testid` 钩子，定义在 `specs/001-todo-app/contracts/ui-contracts.md`。

### 提交规范

Conventional Commits：`feat:` / `fix:` / `refactor:` / `test:` / `docs:` / `chore:`。提交信息描述"为什么"而非"做什么"。

## speckit 工作流

设计文档在 `specs/001-todo-app/`。变更流程：

1. `/speckit-clarify` — 澄清需求 → 更新 `spec.md`
2. `/speckit-plan` — 重新规划 → 更新 `plan.md` / `research.md` / `data-model.md` / `contracts/` / `quickstart.md`
3. `/speckit-tasks` — 重新生成 `tasks.md`
4. `/speckit-implement` — 执行实施

修改章程需通过 `/speckit-constitution`。

## 章程摘要（4 大原则）

1. **代码质量** — ESLint + Prettier + TS strict + 同行评审；函数 ≤40 行；DRY
2. **测试标准** — TDD；三层金字塔；≥80% 覆盖率；bug 修复必带回归测试
3. **UX 一致性** — Tailwind 设计令牌单一来源；WCAG 2.1 AA；集中 i18n
4. **性能要求** — 初始 JS gzip ≤200KB；API p95 <200ms；60fps 动画；PR 性能基准

详见 `.specify/memory/constitution.md`。

## 工作目录注意

- **Windows + bash**：使用 Unix 风格路径与命令（`/dev/null` 而非 `NUL`，正斜杠）。
- **非 git 仓库**：避免 `git` 命令除非用户明确要求初始化。
- **dev 服务器可能正在后台运行**：修改源码后会自动热重载。
