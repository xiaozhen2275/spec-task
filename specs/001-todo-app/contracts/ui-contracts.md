# UI Contracts v2: Todo App (任务管理器)

**Date**: 2026-07-05 (v2)
**Status**: Phase 1 Output
**Purpose**: 定义 v2 用户界面组件（含左右布局、优先级、日期、编辑、筛选）的可视与可交互契约。

---

## 视图清单（v2）

| 视图 | 用户故事 | 容器位置 | 说明 |
|---|---|---|---|
| 创建任务表单 | US1 | 右侧面板（默认） | 标题/描述/优先级/日期 |
| 任务列表 | US2 | **左侧面板** | 含 PriorityBadge + DueDateChip |
| 任务详情 | US4 | 右侧面板（选中时） | 完整字段 + 编辑入口 |
| 编辑任务表单 | US6 | 右侧面板（编辑模式） | 复用 TaskForm，预填现有值 |
| 三态筛选 | US7 | 列表上方 | 全部 / 未完成 / 已完成 |
| 删除确认 | US5 | 模态框 | 沿用 v1 |
| Toast 通知 | 全局 | 浮层 | 沿用 v1 |
| 空状态 | US2 | 列表区域 | 区分全局空与筛选空 |

---

## 0. 整体布局（v2 新增）

### 桌面端（视口 ≥ 768px）

```text
┌────────────────────────────────────────────────────────────┐
│  任务管理器 (header)                                       │
├──────────────────────┬─────────────────────────────────────┤
│                      │                                     │
│  左侧：任务列表      │  右侧：创建表单 / 详情 / 编辑       │
│  ┌────────────────┐  │  ┌─────────────────────────────┐    │
│  │ [全部][未完][已完]│ │  │  标题:  ___________         │    │
│  │ ─────────────  │  │  │  描述:  ___________         │    │
│  │ □ 任务 A  [H]  │  │  │  优先级: [中 ▼]             │    │
│  │   2026-07-10   │  │  │  截止日期: [____-__-__ ]    │    │
│  │ □ 任务 B  [M]  │  │  │                             │    │
│  │ ☑ 任务 C  [L]  │  │  │  [创建任务] [清空]          │    │
│  └────────────────┘  │  └─────────────────────────────┘    │
│                      │                                     │
└──────────────────────┴─────────────────────────────────────┘
```

### 移动端（视口 < 768px）

```text
┌─────────────────────┐
│  任务管理器         │
├─────────────────────┤
│  [全部][未完][已完] │
│  □ 任务 A  [H]      │
│  □ 任务 B  [M]      │
│  ☑ 任务 C  [L]      │
├─────────────────────┤
│  右侧面板（堆叠在下）│
│  标题: ___________  │
│  优先级: [中 ▼]     │
│  截止: [____-__-__] │
│  [创建任务]         │
└─────────────────────┘
```

### 实现契约

- 容器使用 Tailwind `grid` + 响应式断点：`grid-cols-1 md:grid-cols-[minmax(280px,2fr)_3fr]`
- 两个面板均为可滚动（`overflow-y-auto`），各自独立滚动条
- Tab 顺序：先列表内容（按视觉顺序），后右侧面板
- 在移动端：列表在上，面板在下；面板顶部应有"返回列表"快速跳转锚点（仅移动端可见）

### 数据属性

```html
<main data-testid="app-main" class="grid grid-cols-1 md:grid-cols-[...]">
  <section data-testid="left-panel" aria-label="任务列表">
    <!-- FilterTabs + TaskList -->
  </section>
  <section data-testid="right-panel" aria-label="任务详情或创建">
    <!-- TaskForm / TaskDetail / 编辑模式 -->
  </section>
</main>
```

---

## 1. 创建/编辑任务表单 (TaskForm)

> v1 §1 升级：增加优先级选择 + 日期选择 + 编辑模式预填

### 可见元素

| 元素 | 类型 | 必填 | 标签 / placeholder |
|---|---|---|---|
| 标题输入框 | `<input type="text">` | 是 | label "标题"，placeholder "输入任务标题（必填）" |
| 描述输入框 | `<textarea>` | 否 | label "描述"，placeholder "输入任务描述（可选）" |
| 优先级选择 | `<select>` | 否（默认中） | label "优先级"，选项 低/中/高 |
| 计划完成日期 | `<input type="date">` | 否 | label "截止日期" |
| 提交按钮 | `<button type="submit">` | — | 创建模式："创建任务"；编辑模式："保存修改" |
| 重置/取消按钮 | `<button>` | — | 创建模式："清空"；编辑模式："取消" |

### 行为契约（创建模式）

| 用户动作 | 系统响应 |
|---|---|
| 提交有效输入（标题非空） | 调用 `createTask(input)`；priority 默认 medium；dueDate 可空 |
| 不选择优先级 | 后端补 `'medium'`；表单可显示默认选中"中" |
| 不选择日期 | `dueDate: null`；不在 UI 显示日期 chip |
| 选择过去日期 | 不阻止；列表中以"逾期"chip 标记 |
| 提交空标题 | 同 v1（错误提示） |

### 行为契约（编辑模式）

| 用户动作 | 系统响应 |
|---|---|
| 进入编辑 | 右侧面板从详情视图切换为表单；表单预填现有值（title/description/priority/dueDate） |
| 取消 | 返回详情视图，不修改原任务 |
| 保存（标题非空） | 调用 `repo.update(id, patch)`；详情视图刷新；Toast "任务已更新" |
| 保存（标题空） | 表单内联错误，不提交 |
| 保存失败（任务已被其他标签页删除） | Toast "任务不存在"；返回列表 |

### 数据属性（编辑模式额外）

```html
<form data-testid="task-form" data-mode="edit" data-task-id="{id}">
  <!-- ... -->
  <select data-testid="task-priority-select" name="priority">
    <option value="low">低</option>
    <option value="medium" selected>中</option>
    <option value="high">高</option>
  </select>
  <input data-testid="task-due-date-input" type="date" name="dueDate" />
</form>
```

---

## 2. 任务列表 (TaskList)

> v1 §2 升级：增加 PriorityBadge + DueDateChip + 排序

### 排序规则（FR-051）

`priority (high > medium > low) → createdAt DESC`

筛选（FR-029..032）+ 排序合并应用。

### TaskItem 可见元素（v2 扩展）

| 元素 | 说明 |
|---|---|
| 完成复选框 | 同 v1 |
| 标题文本 | 完成时 `line-through` |
| **PriorityBadge** | 显示优先级颜色徽章（H/M/L） |
| **DueDateChip** | 显示日期或"无截止日期"；逾期红色、今天到期黄色 |
| 删除按钮 | 同 v1 |
| 创建时间 | 同 v1 |

### 数据属性（v2 扩展）

```html
<li data-testid="task-item" data-task-id="{id}" data-completed="false" data-priority="high" data-overdue="false">
  <input data-testid="task-checkbox" type="checkbox" />
  <a data-testid="task-title-link">{title}</a>
  <span data-testid="task-priority-badge" data-priority="high">高</span>
  <span data-testid="task-due-date-chip" data-status="normal|today|overdue|none">2026-07-10</span>
  <button data-testid="task-delete-button">删除</button>
  <time data-testid="task-created-at" datetime="{iso}">{display}</time>
</li>
```

---

## 3. 任务详情 (TaskDetail)

> v1 §3 升级：增加优先级、日期展示与编辑入口

### 可见元素（v2 扩展）

| 元素 | 说明 |
|---|---|
| 标题 `<h2>` | 同 v1 |
| 完成状态徽章 | 同 v1 |
| **优先级徽章** | 同列表 PriorityBadge |
| **截止日期标签** | 显示日期 + 逾期/今天到期标记 |
| 描述 `<p>` | 同 v1 |
| 创建时间 `<time>` | 同 v1 |
| **编辑按钮** | "编辑" → 进入编辑模式 |
| 完成切换按钮 | 同 v1 |
| 删除按钮 | 同 v1 |
| 返回列表按钮 | 同 v1（移动端为"返回列表"） |

### 数据属性（v2 扩展）

```html
<article data-testid="task-detail" data-task-id="{id}">
  <h2 data-testid="task-detail-title">{title}</h2>
  <span data-testid="task-detail-status">{status}</span>
  <span data-testid="task-detail-priority" data-priority="{priority}">{label}</span>
  <span data-testid="task-detail-due-date" data-status="...">{date or "无截止日期"}</span>
  <p data-testid="task-detail-description">{description or "无描述"}</p>
  <time data-testid="task-detail-created-at" datetime="{iso}">{display}</time>
  <button data-testid="task-detail-edit">编辑</button>
  <button data-testid="task-detail-toggle">{toggleLabel}</button>
  <button data-testid="task-detail-delete">删除</button>
  <button data-testid="task-detail-back">返回列表</button>
</article>
```

---

## 4. 三态筛选 (FilterTabs)

### 可见元素

| 标签 | 数据属性 | 默认选中 |
|---|---|---|
| 全部 | `data-testid="filter-all"` | ✅ |
| 未完成 | `data-testid="filter-pending"` | |
| 已完成 | `data-testid="filter-completed"` | |

### 行为契约

- 切换筛选立即重新渲染列表（无网络请求）
- 当前筛选下无任务 → 显示对应空状态文案：
  - `filter-pending`： "没有未完成任务"
  - `filter-completed`： "没有已完成任务"
  - `filter-all`： "还没有任务，开始创建你的第一个任务吧"
- 筛选状态仅本会话内有效，刷新后回到"全部"

### 可访问性

- 容器 `<div role="tablist">`
- 每个 tab `<button role="tab" aria-selected="true|false">`
- 键盘 ←/→ 在 tabs 间切换

```html
<div data-testid="filter-tabs" role="tablist" aria-label="任务筛选">
  <button role="tab" data-testid="filter-all" aria-selected="true">全部</button>
  <button role="tab" data-testid="filter-pending" aria-selected="false">未完成</button>
  <button role="tab" data-testid="filter-completed" aria-selected="false">已完成</button>
</div>
```

---

## 5. 删除确认对话框 (ConfirmDialog)

沿用 v1 契约（无变更）。见 v1 git 历史或下方原文。

---

## 6. Toast 通知

沿用 v1 契约。新增文案键：
- `toast.updateSuccess` = "任务已更新"
- `toast.updateFailed` = "更新失败"
- `toast.taskDeletedElsewhere` = "该任务已被其他标签页删除"
- `filter.all` / `filter.pending` / `filter.completed`
- `priority.low` = "低", `priority.medium` = "中", `priority.high` = "高"
- `dueDate.none` = "无截止日期"
- `dueDate.overdue` = "逾期"
- `dueDate.today` = "今天到期"

---

## 7. 空状态 (EmptyState)

沿用 v1 组件，但接受 `message` prop 根据当前筛选动态切换文案（见 §4 行为契约）。

---

## 8. PriorityBadge 组件（v2 新增）

| priority | 颜色（Tailwind class） | 文本 |
|---|---|---|
| `low` | `bg-gray-100 text-gray-700` | "低" |
| `medium` | `bg-yellow-100 text-yellow-800` | "中" |
| `high` | `bg-red-100 text-red-800` | "高" |

所有组合保证 ≥4.5:1 对比度（WCAG AA）。

```html
<span data-testid="task-priority-badge" data-priority="high"
      class="rounded px-1.5 py-0.5 text-xs font-medium">高</span>
```

---

## 9. DueDateChip 组件（v2 新增）

| 状态 | 颜色 | 显示文本 |
|---|---|---|
| `none` (dueDate null) | 不渲染 | 不显示（或在详情中显示"无截止日期"） |
| `overdue` (dueDate < today && !completed) | `bg-red-600 text-white` | "{date} 逾期" |
| `today` (dueDate === today && !completed) | `bg-yellow-500 text-white` | "今天到期" |
| `normal` (future or completed) | `bg-gray-100 text-gray-700` | "{date}" |

```html
<span data-testid="task-due-date-chip" data-status="overdue"
      class="rounded px-1.5 py-0.5 text-xs">2026-07-01 逾期</span>
```

---

## 共享视觉令牌（v2 扩展）

| Token | 值 | 用途 |
|---|---|---|
| `color.priority.low` | `bg-gray-100 text-gray-700` | 低优先级徽章 |
| `color.priority.medium` | `bg-yellow-100 text-yellow-800` | 中优先级徽章 |
| `color.priority.high` | `bg-red-100 text-red-800` | 高优先级徽章 |
| `color.due.normal` | `bg-gray-100 text-gray-700` | 普通日期 |
| `color.due.today` | `bg-yellow-500 text-white` | 今天到期 |
| `color.due.overdue` | `bg-red-600 text-white` | 逾期 |
| `breakpoint.md` | `768px` | 左右布局触发断点 |

---

## 与规格的可追溯性

| 规格 FR / 用户故事 | UI 契约对应 |
|---|---|
| US1, US6 | TaskForm（双模式） |
| US2, US7 | TaskList + FilterTabs + EmptyState |
| US3 | TaskItem 复选框 + TaskDetail 切换按钮 |
| US4, US6 | TaskDetail + TaskForm 编辑模式 |
| US5 | ConfirmDialog |
| US8 §1-4 (布局) | 整体布局 §0 |
| FR-040, FR-041 | §0 响应式 |
| FR-045..047 (priority) | PriorityBadge + Select |
| FR-048..050 (dueDate) | DueDateChip + DateInput |
| FR-051 (排序) | TaskList 排序规则 |
| FR-029..033 (筛选) | FilterTabs |
| FR-034..036 (跨标签页) | App 层 useSyncExternalStore（非 UI 契约，见 storage-repo.md） |
