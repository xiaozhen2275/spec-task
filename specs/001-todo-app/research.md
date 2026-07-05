# Phase 0 Research v2: Todo App (任务管理器)

**Date**: 2026-07-05 (v2)
**Status**: Complete
**Purpose**: 记录 v2 范围内的新技术决策（左右布局、新字段、跨标签页同步、可观测性、扩展校验）。

---

## 1. 左右分栏布局方案

### Decision: CSS Grid + Tailwind 响应式断点

**Rationale**:
- 桌面（≥768px）：`grid-cols-[minmax(280px,2fr)_3fr]`，左侧列表固定较小列宽
- 移动端（<768px）：`grid-cols-1`，单列堆叠，列表在上、面板在下
- 无需 JavaScript 监听视口；纯 CSS 实现，性能最优
- 焦点顺序：HTML 自然 Tab 流，从列表到面板，符合 WCAG 2.4.3

**Alternatives considered**:

| 备选 | 否决理由 |
|---|---|
| Flexbox + JS 监听 | 需引入 `matchMedia` hook，复杂度无收益 |
| CSS Columns | 无法精确控制列宽与最小宽度 |
| Drawer/抽屉模式 | 移动端体验好但桌面端非"左右分布"，违反用户明确要求 |

### 路由与右侧面板内容

- 无选中任务 → 右侧显示创建表单
- 选中任务（点击列表项标题）→ 右侧显示详情视图
- 进入编辑模式 → 右侧显示编辑表单（替换详情）
- 移动端：上述状态在单列堆叠中保持，详情/编辑出现在列表下方

不引入 React Router（v1 已决定）。状态机式管理：`view: 'create' | { type: 'detail', id } | { type: 'edit', id }`。

---

## 2. 优先级与计划完成日期设计

### Decision: 优先级 `low|medium|high` 默认 `medium`；日期 `YYYY-MM-DD` 可选

**Rationale**:
- 三档优先级是任务管理工具的行业惯例（Todoist、Things、TickTick 均采用）
- 默认 `medium`：避免新任务一律为 `low` 的"隐形默认"问题，又不强制用户每次选择
- 日期仅精确到日：与"截止时间"语义一致，避开 datetime-local 的时区复杂度

**实现要点**:
- 优先级选择器：使用 `<select>` 而非 radio button（节省横向空间，符合左右布局约束）
- 日期选择器：原生 `<input type="date">`，自动获得浏览器本地化日历
- 逾期标记：`dueDate < today && !completed` → 红色背景的"逾期"chip

**校验规则（zod）**:
```typescript
priority: z.enum(['low', 'medium', 'high']).default('medium'),
dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
```

**Alternatives considered**:

| 备选 | 否决理由 |
|---|---|
| 数字优先级 1-5 | 表达过度，UI 难以呈现 5 档差异 |
| P0-P3 紧急程度 | 工单系统风格，与"待办"语义不符 |
| datetime-local | v1 未提及提醒功能，过设；时区处理复杂 |

---

## 3. 跨标签页实时同步

### Decision: `useSyncExternalStore` + `window.storage` 事件

**Rationale**:
- React 18 原生 `useSyncExternalStore` 专为外部存储订阅设计，避免 tearing
- `storage` 事件只在**其他**标签页触发（浏览器规范），天然满足 FR-036（不重复渲染）
- 同一标签页内的写操作仍走 React state，与 v1 一致

**实现要点**:
```typescript
class LocalStorageTaskRepository implements TaskRepository {
  private listeners = new Set<() => void>();

  constructor() {
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) this.emit();  // 通知订阅者
    });
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  // getSnapshot 由 useSyncExternalStore 调用，返回当前数据快照
}
```

**冲突解决策略**:
- 以最新 `storage` 事件为准（last-write-wins）
- 当前正在查看/编辑的任务被其他标签页删除时（FR-035）：
  - `storage` 事件触发 → 数据重新加载 → 当前选中 id 不再存在 → 自动返回列表 + Toast 提示

**Alternatives considered**:

| 备选 | 否决理由 |
|---|---|
| BroadcastChannel API | 与 `storage` 事件重复，无额外收益；Safari 旧版本支持差 |
| 轮询 localStorage | 性能差、延迟高 |
| IndexedDB + 跨标签锁 | v1 localStorage 已足够，迁移成本高 |

---

## 4. 可观测性（Reporter）设计

### Decision: 注入式 Reporter 接口 + 默认 ConsoleReporter

**Rationale**:
- 接口注入便于未来切换到 Sentry / Datadog / 自实现，无需改业务代码
- 默认 `ConsoleReporter` 在浏览器 console 输出结构化 JSON，便于本地调试
- 业务代码通过 React Context 或模块级 singleton 获取 Reporter，不耦合具体实现

**接口定义**:
```typescript
interface Reporter {
  error(error: Error, context?: Record<string, unknown>): void;
  event(name: string, payload: Record<string, unknown>): void;
}
```

**隐私保护**（FR-039）:
- 业务调用 Reporter 时只传 `taskId` 与操作类型，**不传** `title` / `description`
- Reporter 接口注释明确禁止接受正文内容；review checklist 增加此项

**事件清单（v2）**:
- `task.created { taskId, priority, hasDueDate }`
- `task.updated { taskId, fields: ('title'|'description'|'priority'|'dueDate'|'completed')[] }`
- `task.deleted { taskId }`
- `task.completed { taskId }` / `task.uncompleted { taskId }`
- `error.repository { code, taskId? }`
- `error.uncaught { message, stack }`

**Alternatives considered**:

| 备选 | 否决理由 |
|---|---|
| Sentry SDK 直接调用 | 与第三方耦合；隐私策略需在 SDK 层面再过一层 |
| 仅 console.log | 缺乏结构化，难以后续扩展 |
| OpenTelemetry Web | 对示例项目过重 |

---

## 5. 任务编辑的 UI 复用

### Decision: TaskForm 共用创建/编辑模式

**Rationale**:
- 创建与编辑的字段集合几乎一致（仅 id/createdAt 不能修改）
- 单一组件 + `mode: 'create' | 'edit'` prop 避免重复代码（DRY 原则）
- 编辑模式预填现有值；保存时调用 `repo.update(id, patch)`

**字段约束（编辑模式）**:
- 不可修改：`id`、`createdAt`
- 可修改：`title`（必填，沿用 V-001..V-002）、`description`、`priority`、`dueDate`、`completed`

---

## 6. 三态筛选实现

### Decision: 派生状态 + URL fragment 可选

**Rationale**:
- 筛选状态派生自 `(tasks, filter)` 元组，不持久化（FR-033）
- 切换筛选只更新本地 state，无网络请求
- 列表保持稳定排序（priority → createdAt DESC）

**实现**:
```typescript
const visible = tasks
  .filter((t) => filter === 'all' ? true : filter === 'pending' ? !t.completed : t.completed)
  .sort(byPriorityThenCreatedDesc);
```

---

## 7. 数据迁移（v1 → v2）

### Decision: schema version 检测 + 自动填充新字段

**Rationale**:
- v1 已发布的 localStorage 数据需平滑升级
- v2 schema `version: 2`，但兼容读取 `version: 1`：
  - 读取时若 `version === 1`，给每条任务补 `priority: 'medium'` 与 `dueDate: null`
  - 写入时升级到 `version: 2`

**迁移代码骨架**:
```typescript
function migrate(old: unknown): StorageSchema {
  if (isV1Schema(old)) {
    return {
      version: 2,
      tasks: old.tasks.map((t) => ({ ...t, priority: 'medium', dueDate: null })),
    };
  }
  return EMPTY_V2_SCHEMA;
}
```

---

## 8. 待解决问题

无未解决项。所有 v2 决策已收敛。

---

## 参考资料

- React 18 useSyncExternalStore: https://react.dev/reference/react/useSyncExternalStore
- Web Storage API storage event: https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event
- WCAG 2.4.3 Focus Order: https://www.w3.org/WAI/WCAG21/Understanding/focus-order
- v1 plan.md（已存档于 git 历史）
