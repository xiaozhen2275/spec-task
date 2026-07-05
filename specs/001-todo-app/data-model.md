# Data Model v2: Todo App (任务管理器)

**Date**: 2026-07-05 (v2)
**Status**: Phase 1 Output
**Source**: [spec.md](./spec.md) → [plan.md](./plan.md)

---

## 实体: Task (任务)

### 字段定义（v2）

| 字段 | 类型 | 必填 | 约束 | 说明 |
|---|---|---|---|---|
| `id` | `string` (UUID v4) | 是 | 全局唯一 | 由系统创建时生成；不可变 |
| `title` | `string` | 是 | 1–200 字符；非空白 | 任务标题，去除首尾空白后存储 |
| `description` | `string` | 否 | 0–10,000 字符；可为空字符串 | 任务详细描述 |
| `completed` | `boolean` | 是 | `true` / `false` | 默认 `false`；可双向切换 |
| `priority` | `'low' \| 'medium' \| 'high'` | 是 | 枚举三值 | **v2 新增**；默认 `'medium'` |
| `dueDate` | `string \| null` | 否 | `YYYY-MM-DD` 或 `null` | **v2 新增**；ISO 8601 日期；无默认值 |
| `createdAt` | `string` (ISO 8601 datetime) | 是 | 由系统生成；不可变 | 创建时间（UTC） |

### TypeScript 类型

```typescript
export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;     // YYYY-MM-DD or null
  createdAt: string;          // ISO 8601 datetime
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: Priority;        // defaults to 'medium'
  dueDate?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: Priority;
  dueDate?: string | null;
}
```

### 校验规则

| 规则 ID | 字段 | 规则 | 失败行为 |
|---|---|---|---|
| V-001 | `title` | 非空且 `trim().length >= 1` | 拒绝创建，返回"标题不能为空" |
| V-002 | `title` | `trim().length <= 200` | 拒绝创建，返回"标题不能超过 200 字符" |
| V-003 | `description` | `length <= 10_000` | 拒绝创建，返回"描述不能超过 10,000 字符" |
| V-004 | `id` | 创建时由 `crypto.randomUUID()` 生成 | 用户不可指定 |
| V-005 | `completed` | 创建时默认为 `false` | 用户不可在创建时指定 |
| V-006 | `createdAt` | 创建时由 `new Date().toISOString()` 生成 | 用户不可指定 |
| **V-007** | `priority` | 必须为 `'low' \| 'medium' \| 'high'`；缺省 `'medium'` | zod 拒绝非法枚举值 |
| **V-008** | `dueDate` | 必须匹配 `^\d{4}-\d{2}-\d{2}$` 或 `null`；不可设为未来不可达日期（运行时不阻止，仅 UI 标记） | zod 拒绝畸形日期字符串 |

### 状态转换 (completed 字段)

```text
                    ┌─────────────┐
   create ───────►  │  pending    │
                    │ completed=  │
                    │   false     │
                    └──────┬──────┘
                           │
                  toggle   │   toggle
                ◄──────────┴──────────►
                    ┌─────────────┐
                    │  completed  │
                    └─────────────┘
```

`priority` 与 `dueDate` 无状态机，可任意修改。

---

## 持久化 Schema (v2)

存储于 `localStorage` 键 `todo-app:tasks:v1`（键名保持不变，schema 内部 version 升级）。

```typescript
type StorageSchemaV2 = {
  version: 2;
  tasks: Task[];
};
```

### 默认值

```json
{ "version": 2, "tasks": [] }
```

### 迁移策略（v1 → v2）

```typescript
function migrate(raw: unknown): StorageSchemaV2 {
  if (isV2(raw)) return raw;
  if (isV1(raw)) {
    return {
      version: 2,
      tasks: raw.tasks.map((t) => ({
        ...t,
        priority: 'medium' as const,  // 补默认值
        dueDate: null,
      })),
    };
  }
  return { version: 2, tasks: [] };
}
```

---

## 派生数据与排序

### 列表排序（v2 新规则，FR-051）

```text
1. priority:        high > medium > low
2. createdAt (DESC): 在同优先级内，最新创建的在前
```

```typescript
const PRIORITY_WEIGHT: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function compareTasks(a: Task, b: Task): number {
  const byPriority = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
  if (byPriority !== 0) return byPriority;
  return b.createdAt.localeCompare(a.createdAt);
}
```

### 派生标记（仅 UI 计算，不入库）

- **逾期 (overdue)**: `dueDate !== null && dueDate < todayLocalDate && !completed`
  - UI 在列表项与详情中以红色 `DueDateChip` 显示
- **今天到期**: `dueDate === todayLocalDate && !completed`
  - UI 以黄色 `DueDateChip` 显示

`todayLocalDate` 由用户本地时区计算 `new Date().toISOString().slice(0, 10)`（注意：toISOString 返回 UTC，需用本地日期拼接，详见实现）。

---

## 实体关系

单一实体，无外键、无关联。

```text
┌────────────────────────────┐
│           Task             │
├────────────────────────────┤
│ id (PK)                    │
│ title                      │
│ description                │
│ completed                  │
│ priority (low/medium/high) │
│ dueDate (YYYY-MM-DD|null)  │
│ createdAt                  │
└────────────────────────────┘
```

未来扩展（不在 v2 范围）：
- `tags?: string[]` — 标签
- `parentId?: string` — 子任务
- `reminderAt?: string` — 提醒时间
- `userId?: string` — 多用户支持

---

## 安全考虑

- 所有字段经 React JSX 自动 HTML 转义（沿用 v1）
- priority/dueDate 经 zod 校验后入库，拒绝非法枚举值与畸形日期字符串
- localStorage 数据明文存储；本应用不涉及 PII
- Reporter 上报内容**不含** `title`/`description` 正文（仅 `taskId` 与事件类型）

---

## 与规格的可追溯性

| 规格 FR | 数据模型对应 |
|---|---|
| FR-001 (创建含标题+描述) | `title`、`description` 字段 |
| FR-002 / V-001 | 校验规则 V-001 |
| FR-003 / V-002 | 校验规则 V-002 |
| FR-004 | `completed` 默认 `false` |
| FR-005 | 校验规则 V-004、V-006 |
| FR-011, FR-012 (完成双向切换) | 状态转换 |
| FR-022 (持久化) | StorageSchemaV2 + localStorage |
| **FR-045** (priority 字段) | **V-007** |
| **FR-048** (dueDate 字段) | **V-008** |
| **FR-051** (双重排序) | 派生排序规则 |
| FR-022 + v1→v2 平滑升级 | 迁移策略 |
