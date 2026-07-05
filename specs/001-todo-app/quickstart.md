# Quickstart v2: Todo App (任务管理器)

**Date**: 2026-07-05 (v2)
**Status**: Phase 1 Output
**Purpose**: 验证 v2 全部功能（左右布局、新字段、编辑、筛选、跨标签页同步、上报）的端到端运行步骤。

---

## 前置条件

| 工具 | 版本要求 | 用途 |
|---|---|---|
| Node.js | ≥18.17（推荐 20 LTS） | 包管理与运行时 |
| npm | ≥9 | 包管理器 |
| 现代浏览器 | 最近 2 年版本的 Chrome / Firefox / Safari / Edge | 运行与调试；优先级颜色与日期选择器需现代浏览器 |

> 不需要：数据库、后端服务、Docker、云账号。

---

## 1. 安装与启动

```bash
npm install
npm run dev
```

打开 http://localhost:5173 —— v2 启动后应看到：
- **桌面端**：左右分栏布局（左侧任务列表，右侧创建表单）
- **移动端**（视口 < 768px）：单列堆叠

---

## 2. 构建生产版本

```bash
npm run build
npm run preview
```

**预期**：`dist/` 生成；初始 JS bundle gzip ≤200KB（v1 实测 64.44KB，v2 增量不应超过 30%）。

---

## 3. 运行测试

### 3.1 单元 + 集成（Vitest）

```bash
npm run test
npm run test:coverage
```

**预期**：覆盖率 ≥80%（行/函数）。

### 3.2 端到端（Playwright）

```bash
npx playwright install
npm run e2e
```

**预期**：10 个 spec 文件全部通过（v1 的 5 个 + v2 新增 5 个：edit-task、filter-tasks、priority-due-date、cross-tab-sync、layout-responsive）。

---

## 4. 代码质量检查

```bash
npm run lint
npm run format:check
npm run typecheck
```

---

## 5. 人工验证核心场景（v2 扩展）

### 5.1 左右布局（桌面端）

1. 在桌面浏览器（≥768px）打开应用

**预期**：
- 左侧任务列表区域 + 右侧表单/详情区域并排
- 两区域各自独立滚动
- 缩窄窗口至 <768px → 自动切换为单列堆叠

### 5.2 创建任务（含优先级与日期）

1. 在右侧表单输入：
   - 标题："高优先级任务"
   - 描述："明天前完成"
   - 优先级：高
   - 截止日期：选择明天
2. 点击"创建任务"

**预期**：
- 任务出现在左侧列表**最顶部**（high 优先级 + 最新创建）
- 列表项显示红色 "高" 徽章 + 黄色 "今天到期"/未来日期 chip
- Toast"任务已创建"

### 5.3 优先级与排序

1. 创建多个不同优先级的任务

**预期**：列表顺序为 `high → medium → low`，同优先级内按创建时间倒序。

### 5.4 编辑任务（US6）

1. 点击列表项标题 → 进入详情视图（右侧面板切换）
2. 点击"编辑"按钮 → 表单进入编辑模式（预填现有值）
3. 修改标题与优先级，点击"保存修改"

**预期**：
- 返回详情视图，显示更新内容
- 列表中该项的 PriorityBadge 同步更新
- Toast"任务已更新"

### 5.5 三态筛选（US7）

1. 创建 3 个任务，标记其中 1 个为完成
2. 点击"未完成"筛选

**预期**：列表仅显示 2 个未完成任务。
3. 点击"已完成"筛选 → 仅显示 1 个已完成任务
4. 点击"全部" → 显示全部 3 个

### 5.6 跨标签页同步（US8 关联 FR-034..036）

1. 在浏览器中打开两个标签页：A 与 B（同一 URL）
2. 在 A 中创建一个任务

**预期**：
- A 标签页：任务出现
- B 标签页：**无需刷新**，任务自动出现在列表中（通过 storage 事件）

3. 在 B 中标记任务为完成

**预期**：A 中复选框自动勾选（如选中该项详情）

4. 在 A 中选中该任务查看详情，然后在 B 中删除该任务

**预期**：A 标签页自动返回列表 + 显示 Toast"该任务已被其他标签页删除"。

### 5.7 逾期与今天到期标记

1. 创建一个任务，截止日期选**昨天**
2. 创建一个任务，截止日期选**今天**

**预期**：
- 昨天的任务显示红色"逾期"chip
- 今天的任务显示黄色"今天到期"chip
- 已完成任务的 chip 不再显示逾期/今天颜色（按 normal 显示）

### 5.8 移动端响应式

1. 在 DevTools 中切换到移动设备模拟（< 768px）

**预期**：
- 单列堆叠：列表在上，详情/表单在下
- 所有功能仍可用（创建、编辑、删除、筛选）

---

## 6. 可观测性验证

打开浏览器 DevTools Console。

**预期**：
- 创建任务时，console 输出结构化 JSON：`{ event: 'task.created', taskId, priority, hasDueDate }`
- 触发 RepositoryError 时，console.error 输出错误对象
- **不应**看到任何任务 `title` 或 `description` 正文（隐私保护 FR-039）

---

## 7. 性能验证

```bash
npm run lighthouse    # 如已配置
```

**预期指标**：
- Performance ≥90
- 初始 JS bundle gzip ≤200KB
- LCP <2s（本地环境）
- 1,000 任务下 p95 交互延迟 <100ms

---

## 8. 故障排查（v2 增量）

| 症状 | 可能原因 | 解决 |
|---|---|---|
| 优先级徽章颜色不对 | Tailwind 配置中未定义 `priority.*` tokens | 检查 `tailwind.config.ts` |
| 日期选择器无样式 | 浏览器过旧 | 升级到 Chrome 90+ / Firefox 90+ |
| 跨标签页不同步 | `storage` 事件未监听 | 检查 `LocalStorageTaskRepository` 构造函数中是否绑定 listener；隐私模式下可能禁用 |
| 列表排序错误 | `compareTasks` 实现遗漏 priority 比较 | 检查 PRIORITY_WEIGHT 与 compareTasks |
| v1 数据丢失 | 迁移函数未正确执行 | 检查 `migrate()` 在读取时是否调用；浏览器 console 应有迁移日志 |
| 重复渲染/卡顿 | `useSyncExternalStore` 快照引用不稳定 | 缓存上次读取结果，仅在 storage 事件后失效 |

---

## 9. 与契约的对应

- UI 契约: [contracts/ui-contracts.md](./contracts/ui-contracts.md)
- 持久化契约: [contracts/storage-repo.md](./contracts/storage-repo.md)
- 数据模型: [data-model.md](./data-model.md)
- 研究决策: [research.md](./research.md)

实施细节在 `/speckit-tasks` 后于 `tasks.md` 与代码仓库中确定。
