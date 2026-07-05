# Storage Repository Contract v2: Todo App

**Date**: 2026-07-05 (v2)
**Status**: Phase 1 Output
**Purpose**: 定义 v2 任务持久化与跨标签页订阅契约。

---

## 接口定义（v2）

```typescript
import type { Task, CreateTaskInput, UpdateTaskInput } from '../types';

export interface TaskRepository {
  list(): Promise<Task[]>;
  get(id: string): Promise<Task | null>;
  create(input: CreateTaskInput): Promise<Task>;
  update(id: string, patch: UpdateTaskInput): Promise<Task>;
  delete(id: string): Promise<void>;

  /** v2 新增：跨标签页同步订阅 */
  subscribe(listener: () => void): () => void;
}
```

### v2 输入类型扩展

```typescript
export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: Priority;          // 缺省 'medium'
  dueDate?: string | null;      // YYYY-MM-DD or null
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: Priority;
  dueDate?: string | null;
}
```

---

## 方法契约

### `list(): Promise<Task[]>`

- 返回所有任务，**v2 排序**：`priority DESC (high>medium>low)` → `createdAt DESC`
- 空存储返回 `[]`
- 存储不可读 → `RepositoryError { code: 'STORAGE_UNAVAILABLE' }`

### `get(id): Promise<Task | null>`

- 找到 → 返回 Task；未找到 → `null`
- 空字符串/非字符串 id → `RepositoryError { code: 'INVALID_ID' }`

### `create(input): Promise<Task>`

- 自动生成 `id`（`crypto.randomUUID()`）与 `createdAt`（`new Date().toISOString()`）
- 默认 `completed: false`，`priority: input.priority ?? 'medium'`，`dueDate: input.dueDate ?? null`
- 持久化后**触发本地订阅**通知（与 v1 行为一致）
- 写入失败 → `RepositoryError { code: 'STORAGE_WRITE_FAILED' }`

### `update(id, patch): Promise<Task>`

- 浅合并 patch；保留 `id` 与 `createdAt` 不变
- 未找到 → `RepositoryError { code: 'NOT_FOUND' }`
- 写入失败 → `STORAGE_WRITE_FAILED`

### `delete(id): Promise<void>`

- 删除后通知订阅者
- 未找到 → 静默成功（幂等）

### `subscribe(listener): () => void` （v2 新增）

- 注册监听器，返回取消订阅函数
- 触发时机：
  - **本标签页**写操作（create/update/delete）后
  - **其他标签页**通过 `window.storage` 事件修改了 `todo-app:tasks:v1` 时（FR-034..036）
- 监听器必须被多次调用安全（无副作用去重由订阅者负责）

---

## 错误类型（沿用 v1）

```typescript
export type RepositoryErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_WRITE_FAILED'
  | 'NOT_FOUND'
  | 'INVALID_ID';
```

---

## 默认实现：LocalStorageTaskRepository（v2）

### 存储键（保持 v1 不变）

```
todo-app:tasks:v1
```

### 数据形态（v2 schema）

```typescript
interface StorageSchemaV2 {
  version: 2;
  tasks: Task[];
}
```

### 迁移（v1 → v2）

读取时若 schema `version === 1` 或缺少 `priority`/`dueDate` 字段：

```typescript
function migrate(raw: unknown): StorageSchemaV2 {
  // 检测 v1：version === 1 或 tasks 中存在缺字段任务
  // 升级：每条任务补 priority: 'medium', dueDate: null
  // 写回 localStorage（升级到 version: 2）
}
```

### 跨标签页事件处理

```typescript
class LocalStorageTaskRepository implements TaskRepository {
  private listeners = new Set<() => void>();

  constructor(storage: Storage = localStorage, key = STORAGE_KEY) {
    this.storage = storage;
    this.key = key;
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === this.key) this.notify();
      });
    }
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private notify() {
    this.listeners.forEach((l) => l());
  }

  // 在 create/update/delete 写入成功后调用 this.notify()
}
```

**关键不变量**：
- `storage` 事件不会在本标签页的写操作中触发（浏览器规范），因此本标签页的 notify 必须由本类显式调用
- 多次连续 `storage` 事件应触发多次 notify（订阅者负责去抖）

### 与 React 集成（useSyncExternalStore）

```typescript
import { useSyncExternalStore } from 'react';

function useTasks() {
  const repo = useRepo();
  const tasks = useSyncExternalStore(
    repo.subscribe,
    () => snapshotCache,  // 同步快照
  );
  // ...
}
```

`useSyncExternalStore` 调用 `getSnapshot` 必须返回**引用稳定**的对象（同一份数据返回同一引用），否则会触发无限渲染循环。实现需缓存上次读取结果并在 storage 事件触发后失效缓存。

---

## 业务层调用示例（v2）

```typescript
// 编辑任务
async function handleEdit(id: string, patch: UpdateTaskInput) {
  try {
    const updated = await repo.update(id, patch);
    reporter.event('task.updated', {
      taskId: id,
      fields: Object.keys(patch),
    });
    showToast('任务已更新', 'success');
  } catch (err) {
    if (err instanceof RepositoryError && err.code === 'NOT_FOUND') {
      showToast('任务已被其他标签页删除', 'error');
      navigateBackToList();
    } else {
      showToast('更新失败', 'error');
    }
    reporter.error(err, { taskId: id });
  }
}
```

---

## 与规格的可追溯性

| 规格 FR | 仓储方法 / 行为 |
|---|---|
| FR-001 (创建) | `create()` |
| FR-007..010 (列表) | `list()` |
| FR-011..012 (完成切换) | `update(id, { completed })` |
| FR-014..016 (详情) | `get(id)` |
| FR-017..020 (删除) | `delete()` |
| FR-022 (持久化) | localStorage |
| **FR-034..036** (跨标签页同步) | `subscribe()` + `storage` 事件 |
| **FR-045..046** (priority) | `CreateTaskInput.priority` + `update` |
| **FR-048..049** (dueDate) | `CreateTaskInput.dueDate` + `update` |
| **FR-051** (排序) | `list()` 内部排序逻辑 |
| **v1 → v2 迁移** | `migrate()` |
